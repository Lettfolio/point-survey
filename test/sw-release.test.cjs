// Release path: a phone has the current release installed, then a new release ships with a new sibling file
// and a new sw.js, while the phone's check for the new sw.js fails (patchy signal). The app must still open
// online and offline, and then update cleanly once the check gets through.   node test/sw-release.test.cjs
const { chromium, devices, isWebKit } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const { execSync, spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const repo = path.resolve(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-sw-')), dir = path.join(tmp, 'app'), block = path.join(tmp, 'block');
const PORT = 8140 + Math.floor(Math.random() * 50), URL = `http://127.0.0.1:${PORT}/`;
execSync(`mkdir -p ${dir} && cp -r ${repo}/*.js ${repo}/*.html ${repo}/*.json ${repo}/*.css ${repo}/*.png ${repo}/vendor ${dir}/`);
fs.writeFileSync(path.join(tmp, 'serve.py'), `import http.server, socketserver, sys, os
class S(http.server.ThreadingHTTPServer):
    def server_bind(self): # without the look-up of this machine's name, which can take a Mac half a minute
        socketserver.TCPServer.server_bind(self); self.server_name, self.server_port = self.server_address[:2]
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0].endswith('sw.js') and os.path.exists(${JSON.stringify(block)}):
            self.send_response(503); self.end_headers(); return
        return super().do_GET()
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def log_message(self, *a): pass
os.chdir(sys.argv[2]); S(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
`);
const serve = () => spawn('python3', [path.join(tmp, 'serve.py'), String(PORT), dir], { stdio: 'ignore' });
let srv = serve();
// v58.1: waits until the test server answers (up) or refuses (down), for the offline check that takes it away
const serverUp = async up => { for (let i = 0; i < 100; i++) { const ans = await new Promise(r => require('http').get(URL, res => { res.resume(); r(true); }).on('error', () => r(false))); if (ans === up) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(`the test server did not ${up ? 'start' : 'stop'}`); };
let fails = 0; const ok = (n, c, g) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : '  got: ' + JSON.stringify(g)}`); if (!c) fails++; };
// v58.1: waits up to 15 s for the app to draw (WebKit in CI can take longer than a fixed pause to start the service worker for a new tab offline);
// what the tab shows instead is kept in seen, for the failure line
let seen = '';
const booted = pg => pg.waitForFunction(() => !!document.querySelector('.hello, .top'), null, { timeout: 15000 }).then(() => true,
  async () => { seen = await pg.evaluate(() => `${location.href} | ${document.title} | ${(document.body?.innerText || '').replace(/\s+/g, ' ').slice(0, 160)} | sw ${!!navigator.serviceWorker?.controller}`).catch(e => `${pg.url()} | ${String(e).slice(0, 160)}`); return false; });
(async () => {
  await serverUp(true);
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'] });
  let pg = await ctx.newPage();
  await pg.goto(URL); await pg.waitForFunction(() => navigator.serviceWorker.controller || new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r)), null, { timeout: 30000 }).catch(() => {});
  await pg.reload(); await pg.waitForTimeout(1500);
  ok('current release installs', await pg.evaluate(() => !!navigator.serviceWorker.controller));
  // the next release: a new sibling file and a bumped sw.js
  fs.writeFileSync(`${dir}/extra.js`, 'window.__extra = "next";\n');
  fs.writeFileSync(`${dir}/app.js`, `import './extra.js';\n` + fs.readFileSync(`${dir}/app.js`, 'utf8').replace(/const RELEASE = '[^']+'/, "const RELEASE = 'ps-next'"));
  const sw0 = fs.readFileSync(`${dir}/sw.js`, 'utf8'), sw1 = sw0.replace(/const VERSION = '[^']+'/, "const VERSION = 'ps-next'").replace("'./app.js',", "'./app.js', './extra.js',");
  if (!/'ps-next'/.test(sw1) || !sw1.includes("'./extra.js'")) { console.log('FAIL  could not edit sw.js for the next release (VERSION or FILES changed shape)'); await b.close(); srv.kill(); process.exit(1); }
  fs.writeFileSync(`${dir}/sw.js`, sw1);
  fs.writeFileSync(block, '1');
  await pg.close(); pg = await ctx.newPage(); await pg.goto(URL); await pg.waitForTimeout(2500);
  ok('opens online while the update check fails', await booted(pg), seen);
  // v58.1: no signal is the server taken away: nothing answers, so only the service worker can open the app. Playwright's offline switch
  // (ctx.setOffline) failed a brand-new tab's first navigation in WebKit in every CI run of this round ("WebKit encountered an internal error",
  // the page left on about:blank: 2d6dbbd, 93fd65c, ee7f4f3), even with the tab opened before going offline; a reload of an open tab (the last
  // check below) passes with it. Counted in every browser
  srv.kill(); await serverUp(false);
  let gotoErr = ''; await pg.close(); pg = await ctx.newPage(); await pg.goto(URL).catch(e => { gotoErr = String(e.message || e).split('\n')[0].slice(0, 200); }); await pg.waitForTimeout(2500);
  ok('opens offline after that', await booted(pg), seen); if (gotoErr) console.log('DIAG offline new tab: ' + gotoErr);
  fs.rmSync(block, { force: true }); srv = serve(); await serverUp(true);
  await pg.close(); pg = await ctx.newPage(); await pg.goto(URL); await pg.waitForTimeout(3000); await pg.reload(); await pg.waitForTimeout(2000);
  ok('the new release arrives whole', (await pg.evaluate(() => window.__extra || 'none')) === 'next');
  await ctx.setOffline(true); await pg.reload().catch(() => {}); await pg.waitForTimeout(2000);
  ok('the new release opens offline', await booted(pg), seen);
  await b.close(); srv.kill(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.kill(); process.exit(1); });

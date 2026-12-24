// Release path: a phone has the current release installed, then a new release ships with a new sibling file
// and a new sw.js, while the phone's check for the new sw.js fails (patchy signal). The app must still open
// online and offline, and then update cleanly once the check gets through.   node test/sw-release.test.cjs
const { chromium, devices, isWebKit } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const { execSync, spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const repo = path.resolve(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-sw-')), dir = path.join(tmp, 'app'), block = path.join(tmp, 'block');
const PORT = 8140 + Math.floor(Math.random() * 50), URL = `http://127.0.0.1:${PORT}/`;
execSync(`mkdir -p ${dir} && cp -r ${repo}/*.js ${repo}/*.html ${repo}/*.json ${repo}/*.css ${repo}/*.png ${repo}/vendor ${dir}/`);
fs.writeFileSync(path.join(tmp, 'serve.py'), `import http.server, sys, os
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0].endswith('sw.js') and os.path.exists(${JSON.stringify(block)}):
            self.send_response(503); self.end_headers(); return
        return super().do_GET()
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def log_message(self, *a): pass
os.chdir(sys.argv[2]); http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
`);
const srv = spawn('python3', [path.join(tmp, 'serve.py'), String(PORT), dir], { stdio: 'ignore' });
let fails = 0; const ok = (n, c, g) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : '  got: ' + JSON.stringify(g)}`); if (!c) fails++; };
// v58.1: waits up to 15 s for the app to draw (WebKit in CI can take longer than a fixed pause to start the service worker for a new tab offline);
// what the tab shows instead is kept in seen, for the failure line
let seen = '';
const booted = pg => pg.waitForFunction(() => !!document.querySelector('.hello, .top'), null, { timeout: 15000 }).then(() => true,
  async () => { seen = await pg.evaluate(() => `${location.href} | ${document.title} | ${(document.body?.innerText || '').replace(/\s+/g, ' ').slice(0, 160)} | sw ${!!navigator.serviceWorker?.controller}`).catch(e => `${pg.url()} | ${String(e).slice(0, 160)}`); return false; });
(async () => {
  await new Promise(r => setTimeout(r, 800));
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
  // v58.1: the new tab is opened (blank) just before the connection drops, then the app is opened in it offline. Created while offline, WebKit's
  // blank page failed its first navigation in CI with "WebKit encountered an internal error" before the service worker was asked (93fd65c);
  // a phone going offline with the browser already running is the same case for the app
  const next = await ctx.newPage(); await ctx.setOffline(true);
  let gotoErr = ''; await pg.close(); pg = next; await pg.goto(URL).catch(e => { gotoErr = String(e.message || e).split('\n')[0].slice(0, 200); }); await pg.waitForTimeout(2500);
  // counted in every browser (review on PR 56): if CI's WebKit can't open a brand-new tab offline, that shows as a failure and is listed in test/README.md
  ok('opens offline after that', await booted(pg), seen); if (gotoErr) console.log('DIAG offline new tab: ' + gotoErr);
  await ctx.setOffline(false); fs.rmSync(block, { force: true });
  await pg.close(); pg = await ctx.newPage(); await pg.goto(URL); await pg.waitForTimeout(3000); await pg.reload(); await pg.waitForTimeout(2000);
  ok('the new release arrives whole', (await pg.evaluate(() => window.__extra || 'none')) === 'next');
  await ctx.setOffline(true); await pg.reload().catch(() => {}); await pg.waitForTimeout(2000);
  ok('the new release opens offline', await booted(pg), seen);
  await b.close(); srv.kill(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.kill(); process.exit(1); });

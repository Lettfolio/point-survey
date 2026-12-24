// v29 checks: focus staging, blur crossfades, swiping between photos. Emulated iPhone 14, demo property.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/v29.test.cjs
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
let b;
(async () => {
  b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.dismiss());
  await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(2000);
  const pid = await pg.evaluate(() => location.hash.split('/')[2]);
  const go = async t => { await pg.goto(`${U}#/p/${pid}/${t}`); await pg.waitForTimeout(700); };
  const viewerId = () => pg.evaluate(() => { const s = document.querySelector('dialog[open] img.full')?.src; return s; });
  const count = () => pg.evaluate(() => document.querySelector('dialog[open] .vcount')?.textContent);

  // stage the focus: pop-ups rise over a blurred backdrop
  await go('photos');
  await pg.click('.gallery img[data-view]');
  await pg.waitForSelector('dialog[open] img.full');
  ok('backdrop blurs the screen behind', await pg.evaluate(() => /blur/.test(getComputedStyle(document.querySelector('dialog[open]'), '::backdrop').backdropFilter || getComputedStyle(document.querySelector('dialog[open]'), '::backdrop').webkitBackdropFilter || '')));
  ok('viewer shows its place in the photos', /^1 \/ \d+$/.test(await count() || ''), await count());

  // swipe left for the next photo
  // the viewer zooms up from the thumbnail: measure the photo once it has landed (v55 opens it sooner, so it was measured mid-zoom)
  await pg.waitForFunction(() => new Promise(r => { const i = document.querySelector('dialog[open] img.full'), y = i.getBoundingClientRect().y; setTimeout(() => r(Math.abs(i.getBoundingClientRect().y - y) < 0.5), 80); }));
  const box = await (await pg.$('dialog[open] img.full')).boundingBox();
  const swipe = async (from, to) => { await pg.mouse.move(box.x + box.width * from, box.y + box.height / 2); await pg.mouse.down(); await pg.mouse.move(box.x + box.width * to, box.y + box.height / 2 + 3, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(400); };
  const first = await viewerId();
  await swipe(0.8, 0.2);
  ok('swiping left shows the next photo', /^2 \//.test(await count() || '') && (await viewerId()) !== first, await count());
  ok('only one viewer is open after a swipe', (await pg.$$('dialog[open]')).length === 1);
  await swipe(0.2, 0.8);
  ok('swiping right goes back', /^1 \//.test(await count() || ''), await count());

  // rubber band past the first photo: it stretches a little, then springs back and stays on photo 1
  await pg.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2); await pg.mouse.down();
  await pg.mouse.move(box.x + box.width * 0.95, box.y + box.height / 2 + 2, { steps: 8 });
  const pulled = await pg.evaluate(() => parseFloat((document.querySelector('dialog[open] img.full').style.transform.match(/-?[\d.]+/) || [0])[0]));
  ok('pulling past the first photo stretches less than the finger moves', pulled > 5 && pulled <= 60, pulled);
  await pg.mouse.up(); await pg.waitForTimeout(500);
  ok('it springs back and stays on the first photo', /^1 \//.test(await count() || '') && !(await pg.evaluate(() => document.querySelector('dialog[open] img.full').style.transform)), await count());

  // arrow keys also move between photos
  await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(300);
  ok('arrow key moves to the next photo', /^2 \//.test(await count() || ''), await count());
  await pg.click('dialog[open] .mclose');

  // walkthrough: before the photo is taken, the shutter is the one green button and nothing is faded
  await go('walk'); await pg.click('main.walk a.btn.primary'); await pg.waitForTimeout(700);
  const wf = await pg.evaluate(() => { const f = document.querySelector('.walkfs.wfocus'); if (!f) return null; return { lib: getComputedStyle(document.querySelector('#wlib')).opacity, cam: getComputedStyle(document.querySelector('#wcamb')).opacity }; });
  ok('walkthrough: the shutter leads and nothing looks switched off (v38)', wf && +wf.lib === 1 && +wf.cam === 1, wf);

  // sync icon crossfades only when its state changes (no sync set up here, so check the CSS hook)
  ok('blur crossfade style is in place', await pg.evaluate(() => [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.name === 'ps-blurin'); } catch { return false; } })));

  // reduced motion: swipe still works, without the slide
  await pg.emulateMedia({ reducedMotion: 'reduce' });
  await go('photos'); await pg.click('.gallery img[data-view]'); await pg.waitForSelector('dialog[open] img.full');
  await swipe(0.8, 0.2);
  ok('swipe works with reduced motion on', /^2 \//.test(await count() || ''), await count());

  ok('no page errors during the run', !errs.length, errs);
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed');
  process.exit(fails ? 1 : 0);
})().catch(async e => { console.error(e); await b?.close(); process.exit(1); });

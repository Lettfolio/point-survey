// v28 checks: photos from the library can be put on a room's required shots, on an emulated iPhone 14.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/v28.test.cjs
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
  const photos = () => pg.evaluate(async pid => { const { db } = await import('/db.js'); return (await db.byProp('photos', pid)).map(p => ({ id: p.id, roomId: p.roomId, stage: p.stage, prompt: p.prompt })); }, pid);
  const jpg = async () => Buffer.from((await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#6a8'; x.fillRect(0, 0, 800, 600); return c.toDataURL('image/jpeg', .8); })).split(',')[1], 'base64');

  // the exterior room, with its prompted photos cleared so its shots are missing
  const rid = await pg.evaluate(async pid => { const { db } = await import('/db.js'); const r = (await db.byProp('rooms', pid)).find(r => r.type === 'external'); for (const p of (await db.byProp('photos', pid)).filter(p => p.roomId === r.id)) await db.del('photos', p.id); return r.id; }, pid);
  await go('r/' + rid);
  const stage = await pg.evaluate(() => document.querySelector('.seg button.on')?.dataset.stage);

  // add two photos from the library: a labelling sheet opens with the missing shots first
  const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#lib')]);
  const f = await jpg(); await fc.setFiles([{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: f }, { name: 'b.jpg', mimeType: 'image/jpeg', buffer: f }]);
  await pg.waitForSelector('dialog .lablist', { timeout: 8000 }).catch(() => {});
  const rows = await pg.$$('dialog select[data-lp]');
  ok('library photos open a labelling sheet, one row each', rows.length === 2, rows.length);
  ok('missing shots are listed first', await pg.evaluate(() => document.querySelector('dialog select[data-lp] optgroup').label === 'Still needed' && document.querySelector('dialog select[data-lp] optgroup').children.length > 3));
  await rows[0].selectOption('Front elevation');
  ok('a picked shot is marked on the other photo', await pg.evaluate(() => [...document.querySelectorAll('dialog select[data-lp]')[1].options].some(o => /Front elevation \(picked\)/.test(o.textContent))));
  await pg.click('#labsave'); await pg.waitForTimeout(800);
  let ps = (await photos()).filter(p => p.roomId === rid);
  ok('labelled photo is saved on its shot', ps.filter(p => p.prompt === 'Front elevation').length === 1 && ps.filter(p => !p.prompt).length === 1, ps);
  ok('labelled shot no longer shows as missing', !(await pg.$('.shoot[data-prompt="Front elevation"]')));

  // the one left as an extra: Label button and the viewer's Shot dropdown
  ok('room offers to label the extra photo', !!(await pg.$('#labelph')));
  await pg.click('#unlab img[data-view]'); await pg.waitForSelector('#shotp');
  await pg.selectOption('#shotp', 'Rear elevation'); await pg.click('dialog .mclose'); await pg.waitForTimeout(800);
  ps = (await photos()).filter(p => p.roomId === rid);
  ok('viewer dropdown puts a photo on a shot', ps.some(p => p.prompt === 'Rear elevation'), ps);

  // press, hold and drag an extra onto a missing shot
  const [fc2] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#lib')]);
  await fc2.setFiles([{ name: 'c.jpg', mimeType: 'image/jpeg', buffer: f }]);
  await pg.waitForSelector('#labskip', { timeout: 8000 }); await pg.click('#labskip'); await pg.waitForTimeout(400);
  await pg.evaluate(() => document.querySelector('#unlab').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(200);
  const src = await (await pg.$('#unlab img[data-drag]')).boundingBox();
  await pg.mouse.move(src.x + 20, src.y + 20); await pg.mouse.down(); await pg.waitForTimeout(450);
  ok('holding a photo picks it up', !!(await pg.$('.dragghost')));
  // the shot is above the screen: hold near the top edge until the page scrolls it into view
  await pg.mouse.move(src.x + 20, 60, { steps: 6 });
  await pg.waitForFunction(() => { const r = document.querySelector('.shoot[data-prompt="Roof (front)"]').getBoundingClientRect(); return r.top > 120; }, null, { timeout: 4000 }).catch(() => {});
  const dst = await (await pg.$('.shoot[data-prompt="Roof (front)"]')).boundingBox();
  await pg.mouse.move(dst.x + dst.width / 2, dst.y + dst.height / 2, { steps: 4 });
  ok('drop target lights up with a solid outline', await pg.evaluate(() => { const t = document.querySelector('.shoot.dropon'); return !!t && getComputedStyle(t).outlineStyle === 'solid'; }));
  ok('a second press during a drag adds no second ghost', await pg.evaluate(() => { const i = document.querySelector('#unlab img[data-drag]'); i.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: false, pointerId: 9, clientX: 30, clientY: 30 })); return new Promise(r => setTimeout(() => r(document.querySelectorAll('.dragghost').length === 1), 450)); }));
  await pg.mouse.up(); await pg.waitForTimeout(800);
  ps = (await photos()).filter(p => p.roomId === rid);
  ok('dragged photo lands on the shot', ps.some(p => p.prompt === 'Roof (front)'), ps);
  ok('the drop does not open the viewer', !(await pg.$('dialog[open]')));

  // a quick tap on an extra still opens the viewer (no drag)
  const [fc3] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#lib')]);
  await fc3.setFiles([{ name: 'd.jpg', mimeType: 'image/jpeg', buffer: f }]);
  await pg.waitForSelector('#labskip', { timeout: 8000 }); await pg.click('#labskip'); await pg.waitForTimeout(400);
  await pg.click('#unlab img[data-view]'); 
  ok('tapping an extra still opens it', !!(await pg.waitForSelector('dialog[open] #shotp', { timeout: 2000 }).catch(() => null)));

  ok('no page errors during the run', !errs.length, errs);
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed');
  process.exit(fails ? 1 : 0);
})().catch(async e => { console.error(e); await b?.close(); process.exit(1); });

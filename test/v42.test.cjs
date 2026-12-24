// v42: the backup reminder lives in Settings; the Settings icon on Home carries a red dot while a backup is due
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? ''))); if (!c) fails++; };
let b;
(async () => {
  b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 14'] }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(U); await pg.waitForSelector('a[href="#/settings"]');
  ok('nothing to lose: no dot on Settings', await pg.locator('.icon-btn.todo').count() === 0);
  await pg.click('#demo'); await pg.waitForFunction(() => /#\/p\//.test(location.hash), null, { timeout: 30000 });
  await pg.goto(U + '#/'); await pg.waitForSelector('.icon-btn.todo'); await pg.waitForTimeout(700);
  const set = pg.locator('a.icon-btn[href="#/settings"]');
  ok('with data and no backup: red dot on the Settings icon, named for screen readers', /todo/.test(await set.getAttribute('class')) && /backup is due/.test(await set.getAttribute('aria-label')));
  const dot = await set.evaluate(e => { const c = getComputedStyle(e, '::after'); return { w: c.width, bg: c.backgroundColor }; });
  ok('the dot is drawn red', dot.w === '10px' && dot.bg === 'rgb(240, 68, 56)', dot);
  ok('Home no longer shows the backup banner', !/Back up this phone/.test(await pg.locator('main').innerText()));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-home.png' });
  await set.click(); await pg.waitForSelector('#bkdue');
  ok('Settings shows the reminder above Back up now', /Back up this phone\. No backup yet/.test(await pg.locator('#bkdue').innerText()) && await pg.locator(':is(h2, h3) .dot').count() === 1);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-settings.png' });
  // a backup made yesterday clears both
  await pg.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); }); await new Promise(r => { const t = db.transaction('settings', 'readwrite'); t.objectStore('settings').put({ id: 'lastBackup', at: new Date(Date.now() - 864e5).toISOString() }); t.oncomplete = r; }); });
  await pg.reload(); await pg.waitForSelector('#exp');
  ok('after a recent backup Settings has no reminder', await pg.locator('#bkdue').count() === 0 && await pg.locator(':is(h2, h3) .dot').count() === 0);
  await pg.goto(U + '#/'); await pg.waitForSelector('a[href="#/settings"]'); await pg.waitForTimeout(300);
  ok('and the dot is gone from the Settings icon', await pg.locator('.icon-btn.todo').count() === 0 && await set.getAttribute('aria-label') === 'Settings');
  // a backup older than 3 days brings it back, with its date
  await pg.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); }); await new Promise(r => { const t = db.transaction('settings', 'readwrite'); t.objectStore('settings').put({ id: 'lastBackup', at: new Date(Date.now() - 5 * 864e5).toISOString() }); t.oncomplete = r; }); });
  await pg.reload(); await pg.waitForSelector('.icon-btn.todo'); await pg.goto(U + '#/settings'); await pg.waitForSelector('#bkdue');
  ok('an old backup brings the dot and reminder back with the date', /Last backup \d/.test(await pg.locator('#bkdue').innerText()));
  ok('no page errors', !errs.length, errs);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.message); await b?.close(); process.exit(1); });

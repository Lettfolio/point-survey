// In-app LiDAR scanner checks, with the iPhone app's RoomScan plugin faked. Emulated iPhone 14, demo property.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/lidar.test.cjs
const { chromium, devices } = require('playwright');
const U = process.env.URL || 'http://localhost:8123/';
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
let b;
(async () => {
  b = await chromium.launch();
  // in the browser: no LiDAR buttons
  {
    const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' }); const pg = await ctx.newPage();
    await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(1500);
    const pid = await pg.evaluate(() => location.hash.split('/')[2]);
    await pg.goto(`${U}#/p/${pid}/rooms`); await pg.waitForTimeout(700); await pg.locator('a[href*="/r/"]').first().click(); await pg.waitForTimeout(700);
    ok('no LiDAR button in the web app', await pg.locator('#lidarroom').count() === 0);
    await ctx.close();
  }
  // in the iPhone app: an L-shaped 4.2 x 3.1 m room (1 m x 1 m corner out), turned 20 degrees, 1 door, 2 windows
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.dismiss());
  await pg.addInitScript(() => {
    const rot = ([x, z]) => { const t = 20 * Math.PI / 180; return [x * Math.cos(t) - z * Math.sin(t) + 2, x * Math.sin(t) + z * Math.cos(t) - 1]; };
    const poly = [[0, 0], [4.2, 0], [4.2, 2.1], [3.2, 2.1], [3.2, 3.1], [0, 3.1]].map(rot);
    const walls = poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; return { x1: p[0], z1: p[1], x2: q[0], z2: q[1], height: 2.47 }; });
    window.__previewed = null;
    window.Capacitor = { isNativePlatform: () => true, convertFileSrc: p => p, Plugins: { RoomScan: {
      isSupported: async () => ({ supported: true }),
      scanRoom: async () => ({ walls, floor: poly, height: 2.47, doors: [{}], windows: [{}, {}], openings: [], objects: [], usdzPath: '/icon-192.png' }),
      preview: async ({ path }) => { window.__previewed = path; } } } };
  });
  await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(1500);
  const pid = await pg.evaluate(() => location.hash.split('/')[2]);
  await pg.goto(`${U}#/p/${pid}/rooms`); await pg.waitForTimeout(700); await pg.locator('a[href*="/r/"]').first().click(); await pg.waitForTimeout(700);
  ok('room screen shows Scan with LiDAR', await pg.locator('#lidarroom').count() === 1);
  const before = await pg.inputValue('input[name=length]');
  await pg.click('#lidarroom'); await pg.waitForSelector('.toast.act', { timeout: 10000 });
  ok('scan goes straight into the room', /Sizes added to/.test(await pg.locator('.toast').innerText()), await pg.locator('.toast').innerText());
  const v = async n => pg.inputValue(`input[name=${n}]`);
  ok('length and width from the scan', (await v('length')) === '4.20' && (await v('width')) === '3.10', [await v('length'), await v('width')]);
  ok('height from the scan', (await v('height')) === '2.47', await v('height'));
  ok('L-shape gives the real floor area', (await v('areaOverride')) === '12.0', await v('areaOverride'));
  ok('doors and windows counted', (await v('doors')) === '1' && (await v('windows')) === '2', [await v('doors'), await v('windows')]);
  await pg.click('.toast.act button'); await pg.waitForTimeout(700);
  ok('Undo puts the old sizes back', (await v('length')) === before, [await v('length'), before]);
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.waitForTimeout(1200);
  ok('Plan tab offers a LiDAR scan for the floor', /Scan a room with LiDAR/.test(await pg.locator('#lidarscan').innerText().catch(() => '')));
  await pg.click('[data-scprev]'); await pg.waitForTimeout(300);
  ok('saved scan opens in the 3D viewer', (await pg.evaluate(() => window.__previewed)) === '/icon-192.png');
  ok('no page errors', !errs.length, errs);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.message); await b?.close(); process.exit(1); });

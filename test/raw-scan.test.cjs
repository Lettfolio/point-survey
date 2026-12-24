// A raw LiDAR mesh as LiDAR scanning apps export: no named parts, small triangles, one group per storey.
// Checks the floor is found from upward surfaces, walls split rooms at doorways, both storeys land on their floors,
// and the scan viewer's storey buttons, cut-away and measuring work.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/raw-scan.test.cjs
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const fs = require('fs'), os = require('os'), path = require('path');
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };

// Each storey: a 6 x 4 m box split by a 10 cm wall from x = 3.5 to 3.6 with a 0.8 m doorway, so rooms of 3.5 x 4 and 2.4 x 4 m.
// Floors face up, ceilings face down, walls stand upright; everything in 10 cm squares, as a LiDAR mesh is.
function rawGlb() {
  const st = 0.1, storeys = [];
  for (const [s, y0, H] of [[0, -1.2, 2.8], [1, 1.85, 2.6]]) {
    const P = [];
    const quad = (p, q, r, t) => P.push(...p, ...q, ...r, ...p, ...r, ...t);
    const grid = (nu, nv, at, flip) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); flip ? quad(a, d, c, b) : quad(a, b, c, d); } };
    grid(35, 40, (i, j) => [i * st, y0, j * st], true); grid(24, 40, (i, j) => [3.6 + i * st, y0, j * st], true); // floors, facing up
    grid(1, 8, (i, j) => [3.5 + i * st, y0, 1.5 + j * st], true);       // the floor through the doorway
    if (s === 1) grid(12, 14, (i, j) => [6.5 + i * st, y0, j * st], true); // upstairs, a 1.2 x 1.4 m bit of floor (a stair landing): too small to be a room
    grid(60, 40, (i, j) => [i * st, y0 + H, j * st], false);            // ceiling, facing down
    const nh = Math.round(H / st);
    grid(60, nh, (i, j) => [i * st, y0 + j * st * H / (nh * st), 0], false); grid(60, nh, (i, j) => [i * st, y0 + j * st * H / (nh * st), 4], true);
    grid(40, nh, (i, j) => [0, y0 + j * st * H / (nh * st), i * st], true); grid(40, nh, (i, j) => [6, y0 + j * st * H / (nh * st), i * st], false);
    // the dividing wall's two faces, with a doorway from z = 1.5 to 2.3 up to 2 m
    for (const x of [3.5, 3.6]) for (let i = 0; i < 40; i++) for (let j = 0; j < nh; j++) { const z = i * st, y = j * st * H / (nh * st); if (z >= 1.5 && z < 2.3 && y < 2.0) continue; quad([x, y0 + y, z], [x, y0 + y, z + st], [x, y0 + y + st * H / (nh * st), z + st], [x, y0 + y + st * H / (nh * st), z]); }
    storeys.push(new Float32Array(P));
  }
  const bin = Buffer.concat(storeys.map(a => Buffer.from(a.buffer)));
  let off = 0; const views = [], accessors = [], meshes = [], nodes = [];
  storeys.forEach((a, i) => {
    views.push({ buffer: 0, byteOffset: off, byteLength: a.byteLength, target: 34962 }); off += a.byteLength;
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let k = 0; k < a.length; k++) { mn[k % 3] = Math.min(mn[k % 3], a[k]); mx[k % 3] = Math.max(mx[k % 3], a[k]); }
    accessors.push({ bufferView: i, componentType: 5126, count: a.length / 3, type: 'VEC3', min: mn, max: mx });
    meshes.push({ primitives: [{ attributes: { POSITION: i }, material: 0 }] });
    nodes.push({ mesh: i });
  });
  // Some apps call them "Story 0"; other apps say "Floor 1", which must not make the walls inside count as floor
  nodes.push({ name: 'Story 0', children: [0] }, { name: 'Floor 1', children: [1] }, { children: [2, 3] });
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [4] }], nodes, meshes, materials: [{ pbrMetallicRoughness: { baseColorFactor: [.8, .8, .8, 1] }, doubleSided: true }], accessors, bufferViews: views, buffers: [{ byteLength: bin.length }] };
  let jb = Buffer.from(JSON.stringify(json)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 0x20)]);
  const h = Buffer.alloc(12); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + jb.length + 8 + bin.length, 8);
  const c = (len, type) => { const x = Buffer.alloc(8); x.writeUInt32LE(len, 0); x.writeUInt32LE(type, 4); return x; };
  return Buffer.concat([h, c(jb.length, 0x4E4F534A), jb, c(bin.length, 0x004E4942), bin]);
}
// every scan goes through the review sheet: tick every room, then use the sizes
const useSizes = async pg => { await pg.waitForSelector('#srok', { timeout: 30000 }); for (const c of await pg.locator('[data-sr]').all()) await c.check(); await pg.click('#srok'); };
let b;
(async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ps-')), 'house.glb'); fs.writeFileSync(file, rawGlb());
  b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.dismiss());
  await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(1500);
  const pid = await pg.evaluate(() => location.hash.split('/')[2]);
  // upstairs keeps only the two bedrooms, so the small bit of landing floor matches no room
  const gone = await pg.evaluate(async pid => { const db = await new Promise((r, j) => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
    const all = await new Promise((r, j) => { const q = db.transaction('rooms').objectStore('rooms').getAll(); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
    const del = all.filter(x => x.propertyId === pid && x.floor === 'First' && !/^Bedroom/.test(x.name));
    await new Promise((r, j) => { const tx = db.transaction('rooms', 'readwrite'); for (const x of del) tx.objectStore('rooms').delete(x.id); tx.oncomplete = r; tx.onerror = tx.onabort = () => j(tx.error); });
    return del.length; }, pid);
  if (!gone) throw new Error('setup: no upstairs rooms to clear');
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.reload(); await pg.waitForSelector('#addscan');
  const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#addscan')]); await fc.setFiles(file);
  await useSizes(pg); await pg.waitForSelector('.toast.act', { timeout: 30000 });
  const t = await pg.locator('.toast').innerText();
  ok('raw two-storey scan read on two floors', /across 2 floors/.test(t), t);
  ok('a small bit of floor is left out, not added as a room', /1 small bit left out/.test(t), t);
  const rooms = await pg.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); }); return new Promise(r => { const q = db.transaction('rooms').objectStore('rooms').getAll(); q.onsuccess = () => r(q.result.filter(x => x.sizeSrc === 'scan').map(x => ({ f: x.floor, d: [+x.length, +x.width].sort((p, q) => q - p), h: +x.height }))); }); });
  // within one 5 cm grid cell
  const near = (f, want) => { const got = rooms.filter(r => r.f === f).map(r => r.d).sort((p, q) => q[1] - p[1]); return got.length === want.length && got.every((d, i) => Math.abs(d[0] - want[i][0]) <= .051 && Math.abs(d[1] - want[i][1]) <= .051); };
  ok('ground floor split at the doorway into 4.0 x 3.5 and 4.0 x 2.4 m', near('Ground', [[4, 3.5], [4, 2.4]]), rooms);
  ok('first floor the same, from its own floor level', near('First', [[4, 3.5], [4, 2.4]]), rooms);
  ok('heights from each storey (2.8 m and 2.6 m)', rooms.filter(r => r.f === 'Ground').every(r => Math.abs(r.h - 2.8) < .06) && rooms.filter(r => r.f === 'First').every(r => Math.abs(r.h - 2.6) < .06), rooms);
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.waitForTimeout(1000);
  ok('scanned rooms drawn in their traced shape on the plan', await pg.locator('svg.plan polygon').count() >= 2, await pg.locator('svg.plan polygon').count());
  const shape = await pg.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); }); return new Promise(r => { const q = db.transaction('rooms').objectStore('rooms').getAll(); q.onsuccess = () => r(q.result.filter(x => x.scan?.raw).map(x => ({ n: x.scan.shape.length, perim: x.scan.perim, L: +x.length, W: +x.width }))); }); });
  ok('outline traced as a rectangle (4 corners) with its real perimeter', shape.length === 4 && shape.every(x => x.n === 4 && Math.abs(x.perim - 2 * (x.L + x.W)) < .25), shape);
  const rid = await pg.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); }); return new Promise(r => { const q = db.transaction('rooms').objectStore('rooms').getAll(); q.onsuccess = () => r(q.result.find(x => x.scan?.raw)?.id); }); });
  await pg.goto(`${U}#/p/${pid}/r/${rid}`); await pg.waitForTimeout(900);
  const dt = await pg.locator('#dimout').innerText().catch(() => '');
  ok('room sizes say they come from the scanned shape', /Scanned shape/.test(dt) && /perimeter/.test(dt), dt);
  // the viewer
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.waitForTimeout(800);
  await pg.click('a[href*="/scan/"]'); await pg.waitForSelector('#v3scanbar:not([hidden])', { timeout: 15000 }); await pg.waitForTimeout(1500);
  ok('scan viewer has All, Ground and First buttons', (await pg.locator('#v3st button').allInnerTexts()).join(',') === 'All,Ground,First', await pg.locator('#v3st button').allInnerTexts());
  await pg.click('#v3st button:nth-child(2)'); await pg.waitForTimeout(800);
  const cut = +(await pg.inputValue('#v3cut'));
  ok('one storey opens cut away below its ceiling', cut > 30 && cut < 95, cut);
  await pg.click('#v3meas'); const c = await pg.locator('canvas').boundingBox();
  const pts = [[.5, .5], [.42, .48], [.58, .52], [.5, .4], [.46, .56], [.55, .45]]; let said = '';
  for (const [x, y] of pts) { await pg.mouse.click(c.x + c.width * x, c.y + c.height * y); await pg.waitForTimeout(250); said = await pg.locator('#v3sheet').innerText().catch(() => ''); if (/\d\.\d\d m/.test(said)) break; }
  ok('tap two points to measure between them', /\d\.\d\d m/.test(said), said);
  await pg.screenshot({ path: process.env.SHOT || '/tmp/raw-scan.png' });
  ok('no page errors', !errs.length, errs);
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
})().catch(async e => { console.error(e); await b?.close(); process.exit(1); });

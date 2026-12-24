// Scan file checks: a generated glTF with named Floor, Wall, Door and Window parts, uploaded on a room.
// Emulated iPhone 14, demo property.   cd point-survey && python3 -m http.server 8123 &   then   node test/scan-file.test.cjs
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const fs = require('fs'), os = require('os'), path = require('path');
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };

// a 4.0 x 3.0 m room, 2.5 m high: walls 10 cm thick outside the floor, a 0.8 x 2.0 m door and a 1.2 x 1.2 m window
function gltf() {
  const boxes = [
    ['Floor0', [0, 0, 0], [4, 0, 3]],
    ['Wall0', [-.1, 0, -.1], [4.1, 2.5, 0]], ['Wall1', [-.1, 0, 3], [4.1, 2.5, 3.1]],
    ['Wall2', [-.1, 0, -.1], [0, 2.5, 3.1]], ['Wall3', [4, 0, -.1], [4.1, 2.5, 3.1]],
    ['Door0', [1, 0, -.12], [1.8, 2, .02]], ['Window0', [3.98, .9, 1], [4.12, 2.1, 2.2]],
  ];
  const pos = [], idx = [], meshes = [], nodes = [], acc = [], views = [];
  const F = [[0, 1, 2, 0, 2, 3], [4, 6, 5, 4, 7, 6], [0, 4, 5, 0, 5, 1], [1, 5, 6, 1, 6, 2], [2, 6, 7, 2, 7, 3], [3, 7, 4, 3, 4, 0]].flat();
  let pOff = 0, iOff = 0;
  const pb = [], ib = [];
  boxes.forEach(([name, a, b], n) => {
    const v = [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], a[1], b[2]], [a[0], a[1], b[2]], [a[0], b[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]];
    const P = Buffer.alloc(8 * 12); v.forEach((p, i) => p.forEach((c, j) => P.writeFloatLE(c, i * 12 + j * 4)));
    const I = Buffer.alloc(36 * 2); F.forEach((x, i) => I.writeUInt16LE(x, i * 2));
    pb.push(P); ib.push(I);
    views.push({ buffer: 0, byteOffset: pOff, byteLength: P.length }); pOff += P.length;
    acc.push({ bufferView: views.length - 1, componentType: 5126, count: 8, type: 'VEC3', min: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], max: [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])] });
    meshes.push({ primitives: [{ attributes: { POSITION: acc.length - 1 }, indices: null }] });
    nodes.push({ name, mesh: n });
  });
  const pAll = Buffer.concat(pb);
  boxes.forEach((_, n) => { views.push({ buffer: 0, byteOffset: pAll.length + n * 72, byteLength: 72 }); acc.push({ bufferView: views.length - 1, componentType: 5123, count: 36, type: 'SCALAR' }); meshes[n].primitives[0].indices = acc.length - 1; });
  const buf = Buffer.concat([pAll, ...ib]);
  return JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, accessors: acc, bufferViews: views,
    buffers: [{ byteLength: buf.length, uri: 'data:application/octet-stream;base64,' + buf.toString('base64') }] });
}
// every scan goes through the review sheet: tick every room, then use the sizes
const useSizes = async pg => { await pg.waitForSelector('#srok', { timeout: 30000 }); for (const c of await pg.locator('[data-sr]').all()) await c.check(); await pg.click('#srok'); };
let b;
(async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ps-')), 'Front reception.gltf'); fs.writeFileSync(file, gltf());
  b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.dismiss());
  await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(1500);
  const pid = await pg.evaluate(() => location.hash.split('/')[2]);
  await pg.goto(`${U}#/p/${pid}/rooms`); await pg.waitForTimeout(700); await pg.locator('a[href*="/r/"]').first().click(); await pg.waitForTimeout(700);
  const src = await pg.evaluate(async () => (await Promise.all(['app.js', 'data.js', 'index.html', 'privacy.html', 'styles.css'].map(f => fetch(f).then(r => r.text())))).join('\n'));
  ok('v51: no other scanning app is named', src.length > 1e5 && !/polycam|scaniverse|magicplan|matterport/i.test(src));
  await pg.click('details.tools > summary'); const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#scanroom')]);
  await fc.setFiles(file); await useSizes(pg); await pg.waitForSelector('.toast.act', { timeout: 20000 });
  const v = async n => pg.inputValue(`input[name=${n}]`);
  ok('room sized from the scan file', (await v('length')) === '4.00' && (await v('width')) === '3.00', [await v('length'), await v('width')]);
  const dimTxt = await pg.locator('#dimout').innerText();
  ok('exact wall area less the door and window (32.0 m²)', /walls 32(\.0)? m²/.test(dimTxt), dimTxt);
  ok('skirting less the door (13.2 m) with the scan tag', /skirting 13\.2 m/.test(dimTxt) && /Scanned: less doors and windows/.test(dimTxt), dimTxt);
  ok('doors and windows counted', (await v('doors')) === '1' && (await v('windows')) === '1', [await v('doors'), await v('windows')]);
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.waitForTimeout(1200);
  ok('door and window drawn on the plan', await pg.locator('svg.plan line.pdoor').count() === 1 && await pg.locator('svg.plan line.pwin').count() === 1, [await pg.locator('svg.plan line.pdoor').count(), await pg.locator('svg.plan line.pwin').count()]);
  await pg.goto(`${U}#/p/${pid}/print/plan`); await pg.waitForTimeout(1200);
  const plan = await pg.locator('article.print').innerText();
  ok('floor plan PDF of a partly scanned house: "Room layout and sizes" (v54: "Measured floor plan" only when every room is scanned), floor plans and room sizes', /Room layout and sizes/.test(plan) && !/Measured floor plan/.test(plan) && /Room sizes/.test(plan) && /Total internal floor area/.test(plan) && await pg.locator('article.print svg.plan').count() >= 1, plan.slice(0, 300));
  const scanRows = await pg.locator('article.print table.wt tbody tr').evaluateAll(rs => rs.filter(r => r.children[4]?.textContent.trim() === 'Scan').map(r => r.firstElementChild.textContent.trim()));
  ok('plan PDF says which rooms were scanned', /1 of \d+\s*rooms measured by scan/.test(plan) && scanRows.length === 1, scanRows);
  ok('door and window schedule in mm, with the sill', /Door 1\s+800 × 2000/.test(plan) && /Window 1\s+1200 × 1200\s+900/.test(plan), plan.slice(plan.indexOf('Doors and windows'), plan.indexOf('Doors and windows') + 300));
  await pg.screenshot({ path: process.env.SHOT || '/tmp/plan-pdf.png', fullPage: true });
  await pg.goto(`${U}#/p/${pid}/print/builder`); await pg.waitForTimeout(1200);
  ok('builder pack has the door and window schedule', /Doors and windows/.test(await pg.locator('article.print').innerText()));
  await pg.goto(`${U}#/p/${pid}/3d`); await pg.waitForTimeout(2500);
  ok('3D view builds with the scanned door and window as gaps', await pg.locator('canvas').count() >= 1 && !errs.length, errs);
  if (process.env.SHOT3D) { await pg.click('#v3walls'); await pg.click('#v3f [data-f="Ground"]').catch(() => {}); await pg.waitForTimeout(900); await pg.screenshot({ path: process.env.SHOT3D }); }
  // a save that fails part-way leaves the room as it was, the scan unlinked, and no "Sizes added" message
  await pg.goto(`${U}#/p/${pid}/rooms`); await pg.waitForTimeout(700); await pg.locator('a[href*="/r/"]').nth(1).click(); await pg.waitForTimeout(700);
  const len0 = await v('length'), dlg = [];
  pg.removeAllListeners('dialog'); pg.on('dialog', d => { dlg.push(d.message()); d.dismiss(); });
  await pg.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a) { if (this.name === 'rooms') throw new Error('disk full'); return put.apply(this, a); }; });
  await pg.click('details.tools > summary'); const [fc2] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#scanroom')]); await fc2.setFiles(file); await useSizes(pg); await pg.waitForTimeout(3000);
  const t2 = await pg.locator('.toast').allInnerTexts();
  const links = await pg.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); }); return new Promise(r => { const q = db.transaction('scans').objectStore('scans').getAll(); q.onsuccess = () => r(q.result.map(x => (x.links || []).length)); }); });
  ok('failed save: told so, room unchanged, scan not linked, no success message', dlg.some(m => /Could not save/.test(m)) && (await v('length')) === len0 && !t2.some(x => /Sizes added|Scan linked/.test(x)) && links.filter(n => n).length === 1, { dlg, len0, now: await v('length'), t2, links });
  ok('no page errors', !errs.length, errs);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.message); await b?.close(); process.exit(1); });

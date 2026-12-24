// In-app LiDAR scanner checks, with the iPhone app's RoomScan plugin faked. Emulated iPhone 14, demo property.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/lidar.test.cjs
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
// every scan goes through the review sheet: tick every room, then use the sizes
const useSizes = async pg => { await pg.waitForSelector('#srok', { timeout: 30000 }); for (const c of await pg.locator('[data-sr]').all()) await c.check(); await pg.click('#srok'); };
let b;
// a binary glTF like the iPhone app's 3D capture: one textured square, KHR_materials_unlit, the photo embedded as the texture
// a whole room the way a LiDAR mesh comes out: floor, ceiling and four walls in 20 cm triangles (4.2 m x 3.4 m, 2.4 m high)
function roomMesh() {
  const P = [], I = [], grid = (o, u, v, nu, nv) => { const b = P.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(o[0] + u[0] * i + v[0] * j, o[1] + u[1] * i + v[1] * j, o[2] + u[2] * i + v[2] * j);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; I.push(a, a + 1, c + 1, a, c + 1, c); } };
  const L = 4.2, W = 3.4, H = 2.4, s = 0.2, n = x => Math.round(x / s);
  grid([0, 0, 0], [0, 0, s], [s, 0, 0], n(W), n(L)); grid([0, H, 0], [s, 0, 0], [0, 0, s], n(L), n(W));
  grid([0, 0, 0], [s, 0, 0], [0, s, 0], n(L), n(H)); grid([0, 0, W], [s, 0, 0], [0, s, 0], n(L), n(H));
  grid([0, 0, 0], [0, 0, s], [0, s, 0], n(W), n(H)); grid([L, 0, 0], [0, 0, s], [0, s, 0], n(W), n(H));
  return { P, I, max: [L, H, W] };
}
// the app's own capture with many photos: the room's mesh cut into 14 parts, each with its own picture and material
function manyGlb() {
  const img = require('fs').readFileSync(require('path').join(__dirname, '..', 'icon-512.png')), m = roomMesh(), nv = m.P.length / 3, N = 14, per = Math.floor(m.I.length / 3 / N) * 3;
  const pos = Buffer.from(new Float32Array(m.P).buffer), uv = Buffer.from(new Float32Array(nv * 2).map((_, k) => { const v = m.P[(k >> 1) * 3 + (k & 1 ? 2 : 0)] + m.P[(k >> 1) * 3 + 1]; return v - Math.floor(v); }).buffer);
  const parts = [], views = []; let off = 0; const add = (d, target) => { const padN = (4 - d.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: d.length, ...(target ? { target } : {}) }); parts.push(d, Buffer.alloc(padN)); off += d.length + padN; return views.length - 1; };
  add(pos, 34962); add(uv, 34962);
  const accessors = [{ bufferView: 0, componentType: 5126, count: nv, type: 'VEC3', min: [0, 0, 0], max: m.max }, { bufferView: 1, componentType: 5126, count: nv, type: 'VEC2' }], prims = [], images = [], textures = [], materials = [];
  for (let i = 0; i < N; i++) {
    const ix = m.I.slice(i * per, i === N - 1 ? m.I.length : (i + 1) * per), v = add(Buffer.from(new Uint32Array(ix).buffer), 34963);
    accessors.push({ bufferView: v, componentType: 5125, count: ix.length, type: 'SCALAR' });
    images.push({ bufferView: add(img), mimeType: 'image/png' }); textures.push({ source: i, sampler: 0 });
    materials.push({ doubleSided: true, extensions: { KHR_materials_unlit: {} }, pbrMetallicRoughness: { baseColorTexture: { index: i }, metallicFactor: 0, roughnessFactor: 1 } });
    prims.push({ attributes: { POSITION: 0, TEXCOORD_0: 1 }, indices: accessors.length - 1, material: i });
  }
  const bin = Buffer.concat(parts);
  const json = { asset: { version: '2.0', generator: 'Point Survey 3D capture' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: '3D capture' }], extensionsUsed: ['KHR_materials_unlit'], meshes: [{ primitives: prims }], materials, textures, images,
    samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], accessors, buffers: [{ byteLength: bin.length }], bufferViews: views };
  let jb = Buffer.from(JSON.stringify(json)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 0x20)]);
  const h = Buffer.alloc(12); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + jb.length + 8 + bin.length, 8);
  const c = (len, type) => { const x = Buffer.alloc(8); x.writeUInt32LE(len, 0); x.writeUInt32LE(type, 4); return x; };
  return Buffer.concat([h, c(jb.length, 0x4E4F534A), jb, c(bin.length, 0x004E4942), bin]);
}
function captureGlb(room) {
  const img = require('fs').readFileSync(require('path').join(__dirname, '..', 'icon-192.png'));
  const m = room ? roomMesh() : { P: [0, 0, 0, 2, 0, 0, 2, 2.4, 0, 0, 2.4, 0], I: [0, 1, 2, 0, 2, 3], max: [2, 2.4, 0] }, nv = m.P.length / 3;
  const pos = Buffer.from(new Float32Array(m.P).buffer), uv = Buffer.from(new Float32Array(nv * 2).fill(0.5).buffer), idx = Buffer.from(new Uint32Array(m.I).buffer);
  const parts = [], views = []; let off = 0;
  for (const [d, target] of [[pos, 34962], [uv, 34962], [idx, 34963], [img]]) { const padN = (4 - d.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: d.length, ...(target ? { target } : {}) }); parts.push(d, Buffer.alloc(padN)); off += d.length + padN; }
  const bin = Buffer.concat(parts);
  const json = { asset: { version: '2.0', generator: 'Point Survey 3D capture' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], extensionsUsed: ['KHR_materials_unlit'],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, indices: 2, material: 0 }] }],
    materials: [{ doubleSided: true, extensions: { KHR_materials_unlit: {} }, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 1 } }],
    textures: [{ source: 0, sampler: 0 }], images: [{ bufferView: 3, mimeType: 'image/png' }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: nv, type: 'VEC3', min: [0, 0, 0], max: m.max }, { bufferView: 1, componentType: 5126, count: nv, type: 'VEC2' }, { bufferView: 2, componentType: 5125, count: m.I.length, type: 'SCALAR' }],
    buffers: [{ byteLength: bin.length }], bufferViews: views };
  let jb = Buffer.from(JSON.stringify(json)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 0x20)]);
  const h = Buffer.alloc(12); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + jb.length + 8 + bin.length, 8);
  const c = (len, type) => { const x = Buffer.alloc(8); x.writeUInt32LE(len, 0); x.writeUInt32LE(type, 4); return x; };
  return Buffer.concat([h, c(jb.length, 0x4E4F534A), jb, c(bin.length, 0x004E4942), bin]);
}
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
      scanRoom: async () => {
        const at = (a, b, w, h) => { const [x1, z1] = rot(a), [x2, z2] = rot(b); return { x1, z1, x2, z2, width: w, height: h }; };
        return { walls, floor: poly, height: 2.47, doors: [at([1, 0], [1.8, 0], .8, 2)], windows: [at([4.2, .5], [4.2, 1.7], 1.2, 1), at([1, 3.1], [2.2, 3.1], 1.2, 1)], openings: [], objects: [], usdzPath: '/icon-192.png' };
      },
      preview: async ({ path }) => { window.__previewed = path; },
      captureModel: async () => ({ glbPath: window.__manyCapture ? '/capture-many.glb' : window.__roomCapture ? '/capture-room.glb' : '/capture-test.glb', triangles: 2, photos: 1 }),
      // whole house, turned 15 degrees: bedroom 4 x 3.5 with a bed, bathroom 2 x 2.2 with a toilet beside it, and one room upstairs
      scanHouse: async () => {
        const t = 15 * Math.PI / 180, R = ([x, z]) => [x * Math.cos(t) - z * Math.sin(t) + 5, x * Math.sin(t) + z * Math.cos(t) + 3];
        const box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]].map(R);
        const room = (poly, y, extra) => ({ floor: poly, floorY: y, height: 2.45, walls: poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; return { x1: p[0], z1: p[1], x2: q[0], z2: q[1] }; }), doors: [{}], windows: [{}], objects: [], label: '', ...extra });
        if (window.__basement) return { rooms: [room(box(0, 0, 3.8, 3.2), 0, { label: 'livingRoom' }), room(box(0, 0, 4.4, 2.6), -2.6, {})] };
        return { usdzPath: '/icon-192.png', rooms: [
          room(box(0, 0, 4, 3.5), 0, { objects: [{ category: 'bed' }] }),
          room([[4, 0], [6, 0], [6, 1.7], [5.5, 1.7], [5.5, 2.2], [4, 2.2]].map(R), 0.02, { objects: [{ category: 'toilet' }], windows: [] }), // L-shaped bathroom
          room(box(0, 0, 3.5, 3), 2.7, { label: 'bedroom' }),
        ] };
      } } } };
  });
  await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(1500);
  const pid = await pg.evaluate(() => location.hash.split('/')[2]);
  await pg.goto(`${U}#/p/${pid}/rooms`); await pg.waitForTimeout(700); await pg.locator('a[href*="/r/"]').first().click(); await pg.waitForTimeout(700);
  ok('room screen shows Scan with LiDAR', await pg.locator('#lidarroom').count() === 1);
  const before = await pg.inputValue('input[name=length]');
  await pg.click('#lidarroom'); await useSizes(pg); await pg.waitForSelector('.toast.act', { timeout: 10000 });
  ok('scan goes straight into the room', /Sizes added to/.test(await pg.locator('.toast').innerText()), await pg.locator('.toast').innerText());
  const v = async n => pg.inputValue(`input[name=${n}]`);
  ok('length and width from the scan', (await v('length')) === '4.20' && (await v('width')) === '3.10', [await v('length'), await v('width')]);
  ok('height from the scan', (await v('height')) === '2.47', await v('height'));
  ok('L-shape gives the real floor area', (await v('areaOverride')) === '12.0', await v('areaOverride'));
  ok('doors and windows counted', (await v('doors')) === '1' && (await v('windows')) === '2', [await v('doors'), await v('windows')]);
  const dimTxt = await pg.locator('#dimout').innerText();
  ok('exact wall area from the scan, less 1 door and 2 windows', /walls 32\.1 m²/.test(dimTxt), dimTxt);
  ok('skirting length from the scan, less the door', /skirting 13\.8 m/.test(dimTxt) && /Scanned/.test(dimTxt), dimTxt);
  const sr = await pg.evaluate(() => new Promise(res => { const q = indexedDB.open('point-survey'); q.onsuccess = () => { const g = q.result.transaction('rooms').objectStore('rooms').getAll(); g.onsuccess = () => res(g.result.find(r => r.scan)); }; }));
  ok('room keeps the scanned L-shape, door and windows for the plan', sr?.scan?.shape?.length === 6 && sr.scan.doors.length === 1 && sr.scan.windows.length === 2, sr?.scan);
  ok('shape sits inside the room rectangle', sr?.scan?.shape?.every(([x, y]) => x > -.02 && y > -.02 && x < 4.22 && y < 3.12), sr?.scan?.shape);
  await pg.fill('input[name=length]', '4.5'); await pg.dispatchEvent('input[name=length]', 'input'); await pg.waitForTimeout(200);
  ok('typing a new length drops back to the estimate', !/Scanned/.test(await pg.locator('#dimout').innerText()), await pg.locator('#dimout').innerText());
  await pg.fill('input[name=height]', '2.6'); await pg.dispatchEvent('input[name=height]', 'input'); await pg.waitForTimeout(200);
  ok('changing the height also drops back to the estimate', !/Scanned/.test(await pg.locator('#dimout').innerText()), await pg.locator('#dimout').innerText());
  await pg.fill('input[name=height]', '2.47'); await pg.dispatchEvent('input[name=height]', 'input');
  await pg.fill('input[name=length]', '4.20'); await pg.dispatchEvent('input[name=length]', 'input');
  await pg.click('.toast.act button'); await pg.waitForTimeout(700);
  ok('Undo puts the old sizes back', (await v('length')) === before, [await v('length'), before]);
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.waitForTimeout(1200);
  ok('Plan tab offers a LiDAR scan for the floor', /Scan one room/.test(await pg.locator('#lidarscan').innerText().catch(() => '')));
  await pg.click('[data-scprev]'); await pg.waitForTimeout(300);
  ok('saved scan opens in the 3D viewer', (await pg.evaluate(() => window.__previewed)) === '/icon-192.png');
  ok('Plan tab offers a whole-house LiDAR scan', /whole house/.test(await pg.locator('#lidarhouse').innerText().catch(() => '')));
  const roomsNow = () => pg.evaluate(() => new Promise(res => { const q = indexedDB.open('point-survey'); q.onsuccess = () => { const g = q.result.transaction('rooms').objectStore('rooms').getAll(); g.onsuccess = () => res(g.result); }; }).then(a => a.map(r => ({ id: r.id, name: r.name, type: r.type, floor: r.floor, length: r.length, width: r.width, px: r.px, py: r.py, doors: r.doors, windows: r.windows }))));
  const n0 = (await roomsNow()).length;
  await pg.click('#lidarhouse'); await useSizes(pg); await pg.waitForSelector('.toast.act', { timeout: 10000 });
  const t = await pg.locator('.toast').innerText();
  ok('house scan reports rooms across 2 floors', /House scan:.*across 2 floors/.test(t), t);
  const all = await roomsNow(), up = all.filter(r => r.floor === 'First');
  const bath = all.find(r => r.floor === 'Ground' && r.length === '2.00' && r.width === '2.20'), bed = all.find(r => r.floor === 'Ground' && r.length === '4.00' && r.width === '3.50');
  ok('ground-floor rooms sized square to the house', !!bath && !!bed, all.filter(r => r.floor === 'Ground').map(r => [r.name, r.length, r.width]));
  ok('rooms keep their real places on the plan', bed && bath && Math.abs(bath.px - bed.px - 4) < .02 && Math.abs(bath.py - bed.py) < .02, [bed, bath]);
  ok('upstairs room goes on the First floor, 3.5 x 3', up.some(r => [r.length, r.width].sort().join() === '3.00,3.50'), up);
  ok('room types from what is in them (bed, toilet)', bed?.type === 'bedroom' && bath?.type === 'bathroom', [bed, bath]);
  const polys = await pg.locator('svg.plan .proom polygon').evaluateAll(a => a.map(p => p.getAttribute('points').trim().split(/\s+/).length));
  ok('scanned rooms drawn in their real shape on the plan (L-shaped bathroom has 6 corners)', polys.length >= 2 && polys.includes(6), polys);
  ok('doors and windows per room', bath && bath.doors === '1' && bath.windows === '0', bath);
  await pg.click('.toast.act button'); await pg.waitForTimeout(800);
  ok('one Undo reverses the whole house', (await roomsNow()).length === n0, [(await roomsNow()).length, n0]);
  // started on the ground floor, then went down to the cellar: the cellar goes on Basement, not Ground
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.waitForTimeout(1000); await pg.evaluate(() => { window.__basement = true; });
  await pg.click('#lidarhouse'); await useSizes(pg); await pg.waitForSelector('.toast.act', { timeout: 10000 }); await pg.waitForTimeout(300);
  const after = await roomsNow();
  ok('a storey below the starting floor goes on Basement', after.some(r => r.floor === 'Basement' && [r.length, r.width].sort().join() === '2.60,4.40') && after.some(r => r.floor === 'Ground' && [r.length, r.width].sort().join() === '3.20,3.80'), after.filter(r => r.floor === 'Basement' || /scanned/.test(r.name)));
  await pg.goto(`${U}#/p/${pid}/3d`); await pg.waitForTimeout(2500);
  ok('3D view builds scanned rooms in their real shape without errors', await pg.locator('canvas').count() >= 1 && !errs.length, errs);
  if (process.env.SHOT3D) { await pg.click('#v3walls').catch(() => {}); await pg.waitForTimeout(800); await pg.screenshot({ path: process.env.SHOT3D }); }
  // photo-real 3D model: a textured quad laid out the way the iPhone app writes it (unlit material, photo as texture)
  await pg.route('**/capture-test.glb', r => r.fulfill({ body: captureGlb(), contentType: 'model/gltf-binary' }));
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.waitForSelector('#capmodel');
  await pg.click('#capmodel'); await pg.waitForFunction(() => location.hash.includes('/scan/'), null, { timeout: 10000 }); await pg.waitForTimeout(2500);
  ok('captured 3D model opens in the 3D viewer', await pg.locator('canvas').count() === 1 && await pg.locator('#v3msg').isHidden() && !errs.length, [await pg.locator('#v3msg').innerText().catch(() => ''), errs]);
  const cap = await pg.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); }); return new Promise(r => { const q = db.transaction('scans').objectStore('scans').getAll(); q.onsuccess = () => { const s = q.result.find(x => x.capture); r(s && { name: s.name, size: s.blob.size, roomId: s.roomId }); }; }); });
  ok('3D model kept with the property, not tied to a room', cap && /^3D model .*\.glb$/.test(cap.name) && cap.size > 1000 && !cap.roomId, cap);
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.waitForSelector('#capmodel');
  const capCard = pg.locator('.card.scan', { hasText: '3D model' }), capBtns = await capCard.locator('[data-sclink], [data-scread]').allInnerTexts();
  ok('3D model listed once, with a button to read its sizes later (v40) and no room to change yet', await capCard.count() === 1 && capBtns.length === 1 && /Read sizes from this model/.test(capBtns[0]) && await capCard.locator('[data-scread]').count() === 0, capBtns);
  // a capture that shows a whole room: its size is offered for review, and nothing changes until it is accepted
  await pg.route('**/capture-room.glb', r => r.fulfill({ body: captureGlb(true), contentType: 'model/gltf-binary' }));
  const roomList = () => pg.evaluate(async pid => { const db = await new Promise(r => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); }); return new Promise(r => { const q = db.transaction('rooms').objectStore('rooms').getAll(); q.onsuccess = () => r(q.result.filter(x => x.propertyId === pid).map(x => ({ name: x.name, length: x.length, width: x.width }))); }); }, pid);
  const roomsBefore = await roomList();
  await pg.evaluate(() => { window.__roomCapture = true; });
  await pg.click('#capmodel'); await pg.waitForFunction(() => /Check the scan sizes/.test(document.querySelector('dialog[open]')?.innerText || ''), null, { timeout: 20000 });
  const sheet = await pg.locator('dialog[open]').last().innerText();
  ok('a captured room is measured and shown for review', /4\.[12]\d?/.test(sheet) && /3\.[34]\d?/.test(sheet), sheet.slice(0, 400));
  ok('nothing is changed roomsBefore the review is accepted', JSON.stringify(await roomList()) === JSON.stringify(roomsBefore));
  // a capture with many photos (a real one keeps up to 150): the viewer loads the shape first and each picture at a size a phone can hold
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  await pg.route('**/capture-many.glb', r => r.fulfill({ body: manyGlb(), contentType: 'model/gltf-binary' }));
  await pg.goto(`${U}#/p/${pid}/plan`); await pg.waitForSelector('#capmodel');
  await pg.evaluate(() => { window.__roomCapture = false; window.__manyCapture = true; window.PS_SCAN_MB = 4; delete document.documentElement.dataset.scanTex; });
  await pg.click('#capmodel'); await pg.waitForFunction(() => /Check the scan sizes/.test(document.querySelector('dialog[open]')?.innerText || ''), null, { timeout: 20000 });
  ok('measuring a model does not load its pictures', await pg.evaluate(() => !document.documentElement.dataset.scanTex));
  const manyId = await pg.evaluate(async () => { const db = await new Promise(r => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); }); return new Promise(r => { const q = db.transaction('scans').objectStore('scans').getAll(); q.onsuccess = () => r(q.result.filter(x => x.capture).sort((a, b) => b.blob.size - a.blob.size)[0]?.id); }); });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  await pg.goto(`${U}#/p/${pid}/scan/${manyId}`); await pg.evaluate(() => { window.PS_SCAN_MB = 4; }); await pg.waitForFunction(() => document.documentElement.dataset.scanTex, null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(1500);
  const tex = await pg.evaluate(() => document.documentElement.dataset.scanTex || '');
  ok('a model with many photos opens with every picture, each made smaller to fit the memory allowed (512px pictures, 4 MB)', /^14 pictures, \d+px at most$/.test(tex) && +tex.match(/(\d+)px/)[1] > 100 && +tex.match(/(\d+)px/)[1] < 400 && await pg.locator('canvas').count() === 1 && await pg.locator('#v3msg').isHidden(), [tex, await pg.locator('#v3msg').innerText().catch(() => '')]);
  if (process.env.SHOTMANY) await pg.screenshot({ path: process.env.SHOTMANY });
  ok('no page errors', !errs.length, errs);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.message); await b?.close(); process.exit(1); });

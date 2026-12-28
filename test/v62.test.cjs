// v62: standing in the middle of a room in the 3D view and in a 3D scan, rooms that overlap
// drawn as one tidy house, and a gap between Overview's to-do list and its figures.
//   test/run-all.sh v62      or      python3 -m http.server 8123 &   then   node test/v62.test.cjs   (SHOTS=dir keeps screenshots)
// Emulated iPhone 14, service workers blocked. The view says where you stand, in metres, in #v3c's data-at ("x,y,z"); it has none from outside.
process.env.PS_FOLDS = 'shut';
const { phone, Cloud, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0, checks = 0; const ok = (n, c, x) => { checks++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 900))); if (!c) fails++; };
const part = async (n, f) => { if (process.env.ONLY && !n.startsWith(process.env.ONLY)) return; try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 700)); } };

// A scan as a phone's LiDAR gives it: no names, 10 cm squares. rooms: [x0, z0, x1, z1]; walls: [x0, z0, x1, z1, from, to]; boxes (furniture): [x0, z0, x1, z1, height]
const quads = () => { const P = []; return { P, q: (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d) }; };
function storey({ P, q }, y, H, rooms, walls, boxes = []) {
  const s = .1, flat = (x0, z0, x1, z1, y, up) => { for (let i = 0; i < Math.round((x1 - x0) / s); i++) for (let j = 0; j < Math.round((z1 - z0) / s); j++) { const x = x0 + i * s, z = z0 + j * s, a = [x, y, z], b = [x + s, y, z], c = [x + s, y, z + s], d = [x, y, z + s]; up ? q(a, d, c, b) : q(a, b, c, d); } };
  const wall = (x0, z0, x1, z1, a = 0, b = H) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / s), m = Math.round((b - a) / s), at = (i, j) => [x0 + (x1 - x0) * i / n, y + a + (b - a) * j / m, z0 + (z1 - z0) * i / n]; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) q(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); };
  for (const [x0, z0, x1, z1] of rooms) { flat(x0, z0, x1, z1, y, true); flat(x0, z0, x1, z1, y + H, false); }
  for (const w of walls) wall(...w);
  for (const [x0, z0, x1, z1, h] of boxes) { flat(x0, z0, x1, z1, y + h, true); wall(x0, z0, x1, z0, 0, h); wall(x1, z0, x1, z1, 0, h); wall(x1, z1, x0, z1, 0, h); wall(x0, z1, x0, z0, 0, h); }
}
function glb(parts, scale = 1) { // parts: [name, numbers]
  const arrs = parts.map(([, p]) => Float32Array.from(p, v => v * scale)), bin = Buffer.concat(arrs.map(a => Buffer.from(a.buffer))); let off = 0;
  const ext = (a, f) => [0, 1, 2].map(k => { let m = a[k]; for (let i = k; i < a.length; i += 3) m = f(m, a[i]); return m; });
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [parts.length * 2] }], materials: [{ pbrMetallicRoughness: { baseColorFactor: [.75, .78, .8, 1], metallicFactor: 0 }, doubleSided: true }], buffers: [{ byteLength: bin.length }],
    bufferViews: arrs.map(a => { const v = { buffer: 0, byteOffset: off, byteLength: a.byteLength, target: 34962 }; off += a.byteLength; return v; }),
    accessors: arrs.map((a, i) => ({ bufferView: i, componentType: 5126, count: a.length / 3, type: 'VEC3', min: ext(a, Math.min), max: ext(a, Math.max) })),
    meshes: arrs.map((_, i) => ({ primitives: [{ attributes: { POSITION: i }, material: 0 }] })),
    nodes: [...parts.map((_, i) => ({ mesh: i })), ...parts.map(([n], i) => ({ ...(n ? { name: n } : {}), children: [i] })), { children: parts.map((_, i) => parts.length + i) }] };
  let jb = Buffer.from(JSON.stringify(json)); jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 32)]);
  const u = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32LE(x, i * 4)); return b; };
  return Buffer.concat([u(0x46546C67, 2, 28 + jb.length + bin.length), u(jb.length, 0x4E4F534A), jb, u(bin.length, 0x004E4942), bin]);
}
// two rooms, 3.5 x 4 m and 2.4 x 4 m, with a doorway between them; a bed in the first and a wardrobe taller than the eye in the second
const HOUSE = (g, y, H) => storey(g, y, H, [[0, 0, 3.5, 4], [3.6, 0, 6, 4], [3.5, 1.5, 3.6, 2.3]],
  [[0, 0, 6, 0], [6, 0, 6, 4], [6, 4, 0, 4], [0, 4, 0, 0], ...[3.5, 3.6].flatMap(x => [[x, 0, x, 1.5], [x, 2.3, x, 4], [x, 1.5, x, 2.3, 2, H]])], [[.1, .2, 1.6, 2.2, .5]]);
const ROOM = (scale, h = 2.5) => { const g = quads(); storey(g, .4, h, [[1, 1, 5, 4]], [[1, 1, 5, 1], [5, 1, 5, 4], [5, 4, 1, 4], [1, 4, 1, 1, 0, h]], [[1.2, 1.2, 3.2, 2.8, .5]]); return glb([['', g.P]], scale); };
const TWO = () => { const a = quads(), b = quads(); HOUSE(a, -1.2, 2.8); HOUSE(b, 1.85, 2.6); return glb([['Story 0', a.P], ['Story 1', b.P]]); };

(async () => {
  const A = await phone(new Cloud(), 'A'), pg = A.pg; pg.setDefaultTimeout(20000);
  // window.__late(ms) holds back every frame, the one already asked for too, as a busy phone (or a slow test machine) does: v64
  await A.ctx.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let till = 0; window.__late = ms => { till = Date.now() + ms; };
    window.requestAnimationFrame = f => { const go = t => { const d = till - Date.now(); d > 0 ? setTimeout(() => raf(go), d) : f(t); }; return raf(go); }; });
  const until = async (f, ms = 12000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(80); } while (Date.now() - t < ms); return v; };
  const shot = async n => { if (process.env.SHOTS) { await nap(400); await pg.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
  const at0 = async () => { const v = await pg.locator('#v3c').getAttribute('data-at'); return v ? v.split(',').map(Number) : null; }, near = (v, w, d = .15) => !!v && v.every((x, i) => Math.abs(x - w[i]) <= d);
  const stand = async w => { await until(async () => near(await at0(), w)); return at0(); }, btn = n => pg.locator(`#${n}`), says = async s => (await pg.locator(s).innerText()).replace(/\s+/g, ' ').trim();
  const scan = async (id, buf, links = []) => { await A.run(async ([id, b, links], { db }) => { await db.put('scans', { id, propertyId: 'p1', capture: true, name: id + '.glb', floor: 'Ground', links, created: '2026-12-20T10:00:00.000Z', blob: new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'model/gltf-binary' }) }); }, [id, buf.toString('base64'), links]);
    await A.load(`p/p1/scan/${id}`); await pg.waitForSelector('#v3scanbar:not([hidden])'); await nap(300); };
  // where a point of the model is on the screen, from the view that scanTools' frame() sets for that box
  const tapAt = async (lo, hi, p) => { const [x, y] = await pg.evaluate(async ([lo, hi, p]) => { const T = await import('/vendor/three-bundle.js'), e = document.querySelector('#v3c canvas').getBoundingClientRect(), c = lo.map((v, i) => (v + hi[i]) / 2), r = Math.max(hi[0] - lo[0], hi[2] - lo[2], 3), m = new T.PerspectiveCamera(45, e.width / e.height, .1, 500);
    m.position.set(c[0] + r * .85, c[1] + r * 1.4, c[2] + r * 1.15); m.lookAt(c[0], c[1] - r * .25, c[2]); m.updateMatrixWorld(true); const v = new T.Vector3(...p).project(m); return [e.left + (v.x + 1) / 2 * e.width, e.top + (1 - v.y) / 2 * e.height]; }, [lo, hi, p]); await pg.mouse.click(x, y); };
  await A.put('properties', prop({ address: '9 Cobden Street' }));

  // ---------- 1: a scan of one room ----------
  await part('1 a scan of one room', async () => {
    await scan('one', ROOM(1)); ok('1 the button is there, and nothing is changed until it is pressed', await btn('v3in').isVisible() && await says('#v3in') === 'Centre in room' && !await at0() && !await btn('v3next').isVisible()); await shot('1-outside');
    await pg.fill('#v3cut', '60'); await btn('v3in').click(); let v = await stand([3, 1.9, 2.5]); ok('1 one press stands you in the middle, 1.5 m off the floor (not off the bed)', near(v, [3, 1.9, 2.5]), v); await shot('1-inside');
    ok('1 the ceiling is back while you are inside, and the button says how to leave', await pg.inputValue('#v3cut') === '100' && await says('#v3in') === 'Step outside' && await btn('v3next').isVisible());
    const c = await pg.locator('#v3c canvas').boundingBox(), pic = () => pg.locator('#v3c canvas').screenshot(), p0 = await pic(); await pg.mouse.move(c.x + 200, c.y + 250); await pg.mouse.down(); await pg.mouse.move(c.x + 60, c.y + 250, { steps: 6 }); await pg.mouse.up(); await nap(900); const p1 = await pic();
    ok('1 a drag looks round from the same spot', !p0.equals(p1) && near(await at0(), [3, 1.9, 2.5]), await at0()); await shot('1-looked');
    await btn('v3meas').click(); await pg.mouse.click(c.x + c.width * .5, c.y + c.height * .5); await until(async () => /second point/.test(await says('#v3sheet'))); await pg.mouse.click(c.x + c.width * .3, c.y + c.height * .5); await until(async () => /\d\.\d\d m/.test(await says('#v3sheet')));
    ok('1 measuring works from inside', /\d\.\d\d m/.test(await says('#v3sheet')) && near(await at0(), [3, 1.9, 2.5]), await says('#v3sheet')); await btn('v3meas').click();
    await btn('v3in').click(); ok('1 Step outside puts back the view and the cut-away', !await at0() && await pg.inputValue('#v3cut') === '60' && await says('#v3in') === 'Centre in room'); await shot('1-out-again');
    await scan('cm', ROOM(100)); await btn('v3in').click(); v = await stand([3, 1.9, 2.5]); ok('1 the same for a file in centimetres', near(v, [3, 1.9, 2.5]), v);
    await scan('cmlow', ROOM(100, 1.4)); await btn('v3in').click(); v = await stand([3, 1.9, 2.5]); ok('1 and for a scan in centimetres that only reached 1.4 m up', near(v, [3, 1.9, 2.5]), v);
    // 6 x 3 m: small enough to be taken for one room, and it holds two
    const g = quads(); storey(g, 0, 2.5, [[0, 0, 4, 3], [4, 0, 6, 3]], [[0, 0, 6, 0], [6, 0, 6, 3], [6, 3, 0, 3], [0, 3, 0, 0], [4, 0, 4, 3]]); await scan('two', glb([['', g.P]])); await btn('v3in').click(); v = await stand([2, 1.5, 1.5]); const first = near(v, [2, 1.5, 1.5], .2);
    await btn('v3next').click(); await tapAt([0, 0, 0], [6, 2.5, 3], [5, 0, 1.2]); v = await stand([5, 1.5, 1.5]); ok('1 two rooms in a small scan: Another room gets you to the second', first && near(v, [5, 1.5, 1.5], .2), v);
  });

  // ---------- 2: a scan of a house ----------
  await part('2 a scan of a house', async () => {
    await scan('house', TWO(), ['a', 'b']); await pg.click('#v3st button:nth-child(2)'); await nap(300); const lo = [0, -1.2, 0], hi = [6, 1.6, 4], cut = await pg.inputValue('#v3cut');
    await btn('v3in').click(); ok('2 in a house it asks for the room', /Tap the floor of the room/.test(await says('#v3sheet')) && await says('#v3in') === 'Cancel' && !await at0()); await shot('2-asks');
    await btn('v3in').click(); ok('2 Cancel leaves it as it was', !await btn('v3sheet').isVisible() && await says('#v3in') === 'Centre in room' && await pg.inputValue('#v3cut') === cut);
    await btn('v3in').click(); await tapAt(lo, hi, [2.2, -1.2, 3.2]); let v = await stand([1.75, .3, 2]); ok('2 a tap in the first room: its middle, not the house\'s', near(v, [1.75, .3, 2], .2), v); await shot('2-first');
    await btn('v3next').click(); ok('2 Another room goes back out to pick', /Tap the floor/.test(await says('#v3sheet'))); await tapAt(lo, hi, [4.4, -1.2, 1]); v = await stand([4.8, .3, 2]); ok('2 and the second room', near(v, [4.8, .3, 2], .2), v); await shot('2-second');
    // v64: a tap that comes before the view from outside is drawn used to be aimed with the view from inside the room, and found nothing (WebKit on CI, 28 Dec)
    await btn('v3next').click(); await tapAt(lo, hi, [2.2, -1.2, 3.2]); await stand([1.75, .3, 2]); await pg.evaluate(() => document.getElementById('v3next').addEventListener('click', () => window.__late(900), { once: true, capture: true }));
    await btn('v3next').click(); await tapAt(lo, hi, [4.4, -1.2, 1]); v = await stand([4.8, .3, 2]); ok('2 a tap before the new view is drawn still finds the room', near(v, [4.8, .3, 2], .2), v);
    await pg.click('#v3st button:nth-child(3)'); await nap(300); ok('2 choosing a storey steps outside', !await at0() && await says('#v3in') === 'Centre in room');
    await btn('v3in').click(); await tapAt([0, 1.85, 0], [6, 4.45, 4], [2.2, 1.85, 3.2]); v = await stand([1.75, 3.35, 2]); ok('2 upstairs, at eye height above its own floor', near(v, [1.75, 3.35, 2], .2), v);
    await pg.click('#v3st button:nth-child(1)'); await nap(300); await btn('v3in').click(); await tapAt([0, -1.2, 0], [6, 4.45, 4], [4.6, 1.85, 2.6]); v = await stand([4.8, 3.35, 2]); ok('2 with All shown, the top storey\'s rooms are open to tap', near(v, [4.8, 3.35, 2], .2), v);
  });

  // ---------- 3: the 3D view built from the sizes ----------
  await part('3 the 3D view', async () => {
    const L = { raw: true, L: '5', W: '5', shape: [[0, 0], [5, 0], [5, 2], [2, 2], [2, 5], [0, 5]], perim: 20, walls: 4 };
    await A.put('rooms', room({ id: 'r1', name: 'Front', length: '4', width: '3', px: 0, py: 0 })); await A.load('p/p1/3d'); await pg.waitForSelector('#v3msg', { state: 'hidden' });
    await btn('v3in').click(); let v = await stand([2, 1.44, 1.5]); ok('3 one room: straight to its middle', near(v, [2, 1.44, 1.5]) && /^Front/.test(await says('.v3d h1')), v); await shot('3-front');
    await A.put('rooms', room({ id: 'r2', name: 'Kitchen', type: 'kitchen', length: '3', width: '2', px: 4, py: 0, order: 1 })); await A.put('rooms', room({ id: 'r3', name: 'Bedroom', type: 'bedroom', floor: 'First', length: '5', width: '5', px: 0, py: 0, order: 2, sizeSrc: 'scan', scan: L }));
    await A.load('p/p1/3d'); await pg.waitForSelector('#v3msg', { state: 'hidden' }); await btn('v3in').click(); ok('3 more rooms: it lists them by name', (await pg.locator('.v3rooms button').allInnerTexts()).join() === 'Front,Kitchen,Bedroom', await pg.locator('.v3rooms button').allInnerTexts()); await shot('3-list');
    await pg.click('.v3rooms button:nth-child(2)'); v = await stand([5.5, 1.44, 1]); ok('3 the kitchen', near(v, [5.5, 1.44, 1]), v); ok('3 the walls and stack buttons wait outside', !await btn('v3walls').isVisible() && !await btn('v3x').isVisible() && await btn('v3next').isVisible()); await shot('3-kitchen');
    await btn('v3next').click(); await pg.click('.v3rooms button:nth-child(3)'); await until(async () => (await at0())?.[1] > 5); v = await at0(); const [x, , z] = v; ok('3 an L-shaped room: you stand inside it', x > .3 && z > .3 && ((x < 4.7 && z < 1.7) || (x < 1.7 && z < 4.7)), v); await shot('3-L');
    await pg.click('#v3f [data-f=Ground]'); ok('3 choosing a floor steps outside', !await at0() && await btn('v3walls').isVisible() && await says('#v3in') === 'Centre in room');
  });

  // ---------- 4: Overview's gap ----------
  await part('4 the gap on Overview', async () => {
    const gap = () => pg.evaluate(() => { const a = document.querySelector('#todo, .allgood').getBoundingClientRect(), b = document.getElementById('ovstats').getBoundingClientRect(); return { gap: b.top - a.bottom, next: document.querySelector('#todo, .allgood').nextElementSibling.id }; });
    let seen = false; for (const status of ['viewing', 'offer', 'accepted', 'works', 'let']) { await A.patch('properties', 'p1', { status }); await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', desc: 'Skim', unit: 'item', qty: 1, qtyMode: 'manual', rate: 500, trade: 'Plasterer', status: 'planned', created: '2026-10-01T00:00:00.000Z' });
      await A.load('p/p1'); await pg.waitForSelector('#ovstats'); await nap(300); const g = await gap(); if (g.next === 'ovstats') { seen = true; ok(`4 ${status}: the figures are right under the list, with a gap`, g.gap >= 12 && g.gap <= 20, g); await shot('4-' + status); } }
    ok('4 (a screen with nothing between the two was seen)', seen);
  });

  // ---------- 5: rooms that overlap are drawn as one tidy house (sizes and places as a real survey left them) ----------
  const HAND = [['Kitchen', 'kitchen', 'Ground', 2.09, 4.33, .15, 0], ['Dining', 'living', 'Ground', 3.2, 3.84, 2.2, 0], ['Living', 'living', 'Ground', 3.65, 4.29, 1.8, 3.35], ['Hall', 'hall', 'Ground', 1.65, 3.3, .15, 4.35],
    ['Bathroom', 'bathroom', 'First', 1.65, 2.64, 0, 0], ['Bed 1', 'bedroom', 'First', 3.75, 3.79, 1.6, 0], ['Bed 2', 'bedroom', 'First', 3.4, 4.28, 1.95, 3.95], ['Box room', 'bedroom', 'First', 1.94, 2.17, 0, 5.35], ['Landing', 'landing', 'First', 1.95, 2.6, 0, 2.65]];
  const WHOLE = { raw: true, L: '12.29', W: '8.88', walls: 120, perim: 49, shape: [[12.293, 8.869], [8.052, 8.875], [7.017, 8.876], [7.016, 7.804], [6.455, 7.805], [6.454, 7.306], [5.234, 7.307], [5.236, 8.83], [.886, 8.836], [.884, 7.866], [.004, 7.867], [0, 5.249], [1.06, 5.248], [1.054, .922], [1.639, .921], [2.529, .1], [3.202, 0], [4.551, .895], [5.225, .894], [5.227, 2.06], [8.006, 2.056], [8.016, 3.479], [12.286, 3.473]] };
  const ONE = { raw: true, L: '5.77', W: '4.05', walls: 44, perim: 19, shape: [[.189, 0], [5.77, .064], [5.732, 4.05], [.133, 3.986]] };
  const tidy = list => A.run(async list => { const T = await import('/vendor/three-bundle.js'), { tidyRooms } = await import('/app.js'), res = tidyRooms(T, list), out = { segs: res.segs };
    for (const x of list) { const v = res.get(x.id); out[x.id] = { polys: v.polys, area: v.area, mid: v.mid, fill: v.fill, runs: x.o.map((_, i) => v.runs(i)) }; } return out; }, list);
  const box = ([n, , , l, w, x, y]) => ({ id: n, o: [[x, y], [x + l, y], [x + l, y + w], [x, y + w]] }), hit = (P, x, z) => P.some(q => { let v = false; q.forEach(([ax, az], i) => { const [bx, bz] = q[(i + 1) % q.length]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) v = !v; }); return v; });
  // walls drawn through a room's floor, or two walls lying side by side: metres of each
  const faults = (list, R) => { let through = 0, twice = 0, shared = 0; const S = []; for (let i = 0; i < R.segs.length; i += 4) S.push(R.segs.slice(i, i + 4));
    S.forEach(([x1, z1, x2, z2], i) => { const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / .05)), step = Math.hypot(x2 - x1, z2 - z1) / n, ux = (x2 - x1) / n / step, uz = (z2 - z1) / n / step;
      for (let k = 0; k < n; k++) { const x = x1 + (x2 - x1) * (k + .5) / n, z = z1 + (z2 - z1) * (k + .5) / n; if (list.some(r => [1, -1].every(s => hit(R[r.id].polys, x + s * .02 * -uz, z + s * .02 * ux) && hit(R[r.id].polys, x + s * .1 * -uz, z + s * .1 * ux)))) through += step;
        if (S.some(([a, b, c, d], j) => { if (j <= i) return false; const l = Math.hypot(c - a, d - b), vx = (c - a) / l, vz = (d - b) / l, t = (x - a) * vx + (z - b) * vz; return Math.abs(vx * uz - vz * ux) < .1 && t > 0 && t < l && Math.abs((x - a) * vz - (z - b) * vx) < .19; })) twice += step; } });
    for (let x = -1; x < 14; x += .05) for (let z = -1; z < 10; z += .05) if (list.filter(r => hit(R[r.id].polys, x + .013, z + .017)).length > 1) shared += .0025; return { through: +through.toFixed(2), twice: +twice.toFixed(2), shared: +shared.toFixed(2) }; };
  await part('5 overlapping rooms', async () => {
    for (const f of ['Ground', 'First']) { const list = HAND.filter(r => r[2] === f).map(box), R = await tidy(list), v = faults(list, R); ok(`5 ${f}: no floor is shared, no wall runs through a room or doubles another`, v.through < .1 && v.twice < .1 && v.shared < .03, v);
      ok(`5 ${f}: the smallest room keeps all its floor, and nobody loses more than a quarter`, list.every(r => R[r.id].area > .75 * (r.o[1][0] - r.o[0][0]) * (r.o[2][1] - r.o[1][1])) && Math.abs(R[f === 'Ground' ? 'Hall' : 'Box room'].area - (f === 'Ground' ? 5.445 : 4.21)) < .02, list.map(r => [r.id, R[r.id].area])); }
    const at = (o, x, z) => o.map(([a, b]) => [a + x, b + z]), scans = [{ id: 'whole', o: at(WHOLE.shape, .75, -.8) }, { id: 'one', o: at(ONE.shape, 1.85, .9) }], R = await tidy(scans), v = faults(scans, R);
    ok('5 a room scanned alone over a scan of the whole floor: cut to the house\'s outline, and the two share no floor', v.through < .1 && v.twice < .1 && v.shared < .03, v);
    const touch = [box(['a', 0, 0, 3, 3, 0, 0]), box(['b', 0, 0, 4, 3, 3, 0])], Q = await tidy(touch); ok('5 rooms that already fit: every wall once, floors untouched', faults(touch, Q).twice === 0 && Math.abs(Q.a.area - 9) < .001 && Math.abs(Q.b.area - 12) < .001 && !Q.a.fill.length && !Q.b.fill.length, Q);
    const apart = [box(['a', 0, 0, 3, 3, 0, 0]), box(['b', 0, 0, 4, 3, 3.15, 0])], G = await tidy(apart); ok('5 a 15 cm gap between two rooms is one wall, as thick as the gap', G.b.fill.length === 1 && Math.abs(G.b.fill[0][4] - .23) < .001, G.b.fill);
    // a door found in only one of the two rooms still goes through the wall they share, whichever room's wall is drawn
    const through = await A.run(async () => { const T = await import('/vendor/three-bundle.js'), { tidyRooms, scanWalls } = await import('/app.js'), wm = new T.MeshBasicMaterial({ side: T.DoubleSide }), out = {}, B = (x, l) => [[x, 0], [x + l, 0], [x + l, 3], [x, 3]];
      for (const who of ['a', 'b', 'none']) { const list = [{ id: 'a', o: B(0, 3), ops: who === 'a' ? [{ q: [3, 1, 3, 1.8], sill: 0, top: 2 }] : [] }, { id: 'b', o: B(3.15, 4), ops: who === 'b' ? [{ q: [3.15, 1, 3.15, 1.8], sill: 0, top: 2 }] : [] }], R = tidyRooms(T, list), ms = [...R.values()].flatMap(Z => scanWalls(T, Z, 2.5, 2.5, wm));
        ms.forEach(m => m.updateMatrixWorld()); const hits = (y, z) => new T.Raycaster(new T.Vector3(2, y, z), new T.Vector3(1, 0, 0), 0, 2).intersectObjects(ms).length > 0; out[who] = [hits(1, 1.4), hits(2.2, 1.4), hits(1, .5), hits(1, 2.4)]; }
      return out; });
    ok('5 a door on record in either room goes through the shared wall, with wall above and beside it', ['a', 'b'].every(k => !through[k][0] && through[k].slice(1).every(Boolean)) && through.none.every(Boolean), through);
    // on the screen, and nothing saved
    for (const id of ['r1', 'r2', 'r3']) await A.run(async (id, { db }) => { await db.del('rooms', id); }, id).catch(() => {});
    const rec = HAND.map(([name, type, floor, l, w, px, py], i) => room({ id: 'h' + i, name, type, floor, length: String(l), width: String(w), px, py, order: i })); for (const r of rec) await A.put('rooms', r); const was = JSON.stringify((await A.all('rooms')).map(r => [r.id, r.length, r.width, r.px, r.py]));
    await A.load('p/p1/3d'); await pg.waitForSelector('#v3msg', { state: 'hidden' }); await shot('5-all'); await pg.click('#v3f [data-f=Ground]'); await shot('5-ground'); await btn('v3walls').click(); await shot('5-full'); await btn('v3walls').click(); await pg.click('#v3f [data-f=First]'); await shot('5-first');
    await btn('v3in').click(); await pg.click('.v3rooms button:has-text("Bed 1")'); await until(at0); const p = await at0(); ok('5 standing in a trimmed room: the middle of what is left', near(p, [3.65, p[1], 1.9], .3), p); await shot('5-inside');
    ok('5 no size or place was changed', JSON.stringify((await A.all('rooms')).map(r => [r.id, r.length, r.width, r.px, r.py])) === was);
    await A.put('properties', prop({ id: 'p2', address: '2 Scan Road' })); await A.put('rooms', room({ id: 'w1', propertyId: 'p2', name: 'Whole', length: '12.29', width: '8.88', height: '2.6', areaOverride: '77.1', px: .75, py: -.8, sizeSrc: 'scan', scan: WHOLE })); await A.put('rooms', room({ id: 'w2', propertyId: 'p2', name: 'Front', length: '5.77', width: '4.05', height: '2.6', px: 1.85, py: .9, order: 1, sizeSrc: 'scan', scan: ONE }));
    await A.load('p/p2/3d'); await pg.waitForSelector('#v3msg', { state: 'hidden' }); await shot('5-scans');
  });
  ok('no page errors', !A.errs.length, A.errs); await close();
  console.log(fails ? `\n${fails} of ${checks} check(s) failed` : `\nAll ${checks} checks passed`); process.exit(fails ? 1 : 0);
})().catch(async e => { console.error(e); await close(); process.exit(1); });

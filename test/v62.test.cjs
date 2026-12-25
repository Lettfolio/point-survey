// v62: standing in the middle of a room in the 3D view and in a 3D scan, and a gap between Overview's to-do list and its figures.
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
const ROOM = scale => { const g = quads(); storey(g, .4, 2.5, [[1, 1, 5, 4]], [[1, 1, 5, 1], [5, 1, 5, 4], [5, 4, 1, 4], [1, 4, 1, 1, 0, 2.5]], [[1.2, 1.2, 3.2, 2.8, .5]]); return glb([['', g.P]], scale); };
const TWO = () => { const a = quads(), b = quads(); HOUSE(a, -1.2, 2.8); HOUSE(b, 1.85, 2.6); return glb([['Story 0', a.P], ['Story 1', b.P]]); };

(async () => {
  const A = await phone(new Cloud(), 'A'), pg = A.pg; pg.setDefaultTimeout(20000);
  const until = async (f, ms = 12000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(80); } while (Date.now() - t < ms); return v; };
  const shot = async n => { if (process.env.SHOTS) { await nap(400); await pg.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
  const at = async () => { const v = await pg.locator('#v3c').getAttribute('data-at'); return v ? v.split(',').map(Number) : null; }, near = (v, w, d = .15) => !!v && v.every((x, i) => Math.abs(x - w[i]) <= d);
  const stand = async w => { await until(async () => near(await at(), w)); return at(); }, btn = n => pg.locator(`#${n}`), says = async s => (await pg.locator(s).innerText()).replace(/\s+/g, ' ').trim();
  const scan = async (id, buf, links = []) => { await A.run(async ([id, b, links], { db }) => { await db.put('scans', { id, propertyId: 'p1', capture: true, name: id + '.glb', floor: 'Ground', links, created: '2026-12-20T10:00:00.000Z', blob: new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'model/gltf-binary' }) }); }, [id, buf.toString('base64'), links]);
    await A.load(`p/p1/scan/${id}`); await pg.waitForSelector('#v3scanbar:not([hidden])'); await nap(300); };
  // where a point of the model is on the screen, from the view that scanTools' frame() sets for that box
  const tapAt = async (lo, hi, p) => { const [x, y] = await pg.evaluate(async ([lo, hi, p]) => { const T = await import('/vendor/three-bundle.js'), e = document.querySelector('#v3c canvas').getBoundingClientRect(), c = lo.map((v, i) => (v + hi[i]) / 2), r = Math.max(hi[0] - lo[0], hi[2] - lo[2], 3), m = new T.PerspectiveCamera(45, e.width / e.height, .1, 500);
    m.position.set(c[0] + r * .85, c[1] + r * 1.4, c[2] + r * 1.15); m.lookAt(c[0], c[1] - r * .25, c[2]); m.updateMatrixWorld(true); const v = new T.Vector3(...p).project(m); return [e.left + (v.x + 1) / 2 * e.width, e.top + (1 - v.y) / 2 * e.height]; }, [lo, hi, p]); await pg.mouse.click(x, y); };
  await A.put('properties', prop({ address: '9 Cobden Street' }));

  // ---------- 1: a scan of one room ----------
  await part('1 a scan of one room', async () => {
    await scan('one', ROOM(1)); ok('1 the button is there, and nothing is changed until it is pressed', await btn('v3in').isVisible() && await says('#v3in') === 'Centre in room' && !await at() && !await btn('v3next').isVisible()); await shot('1-outside');
    await pg.fill('#v3cut', '60'); await btn('v3in').click(); let v = await stand([3, 1.9, 2.5]); ok('1 one press stands you in the middle, 1.5 m off the floor (not off the bed)', near(v, [3, 1.9, 2.5]), v); await shot('1-inside');
    ok('1 the ceiling is back while you are inside, and the button says how to leave', await pg.inputValue('#v3cut') === '100' && await says('#v3in') === 'Step outside' && !await btn('v3next').isVisible());
    const c = await pg.locator('#v3c canvas').boundingBox(), pic = () => pg.locator('#v3c canvas').screenshot(), p0 = await pic(); await pg.mouse.move(c.x + 200, c.y + 250); await pg.mouse.down(); await pg.mouse.move(c.x + 60, c.y + 250, { steps: 6 }); await pg.mouse.up(); await nap(900); const p1 = await pic();
    ok('1 a drag looks round from the same spot', !p0.equals(p1) && near(await at(), [3, 1.9, 2.5]), await at()); await shot('1-looked');
    await btn('v3meas').click(); await pg.mouse.click(c.x + c.width * .5, c.y + c.height * .5); await until(async () => /second point/.test(await says('#v3sheet'))); await pg.mouse.click(c.x + c.width * .3, c.y + c.height * .5); await until(async () => /\d\.\d\d m/.test(await says('#v3sheet')));
    ok('1 measuring works from inside', /\d\.\d\d m/.test(await says('#v3sheet')) && near(await at(), [3, 1.9, 2.5]), await says('#v3sheet')); await btn('v3meas').click();
    await btn('v3in').click(); ok('1 Step outside puts back the view and the cut-away', !await at() && await pg.inputValue('#v3cut') === '60' && await says('#v3in') === 'Centre in room'); await shot('1-out-again');
    await scan('cm', ROOM(100)); await btn('v3in').click(); v = await stand([3, 1.9, 2.5]); ok('1 the same for a file in centimetres', near(v, [3, 1.9, 2.5]), v);
  });

  // ---------- 2: a scan of a house ----------
  await part('2 a scan of a house', async () => {
    await scan('house', TWO(), ['a', 'b']); await pg.click('#v3st button:nth-child(2)'); await nap(300); const lo = [0, -1.2, 0], hi = [6, 1.6, 4], cut = await pg.inputValue('#v3cut');
    await btn('v3in').click(); ok('2 in a house it asks for the room', /Tap the floor of the room/.test(await says('#v3sheet')) && await says('#v3in') === 'Cancel' && !await at()); await shot('2-asks');
    await btn('v3in').click(); ok('2 Cancel leaves it as it was', !await btn('v3sheet').isVisible() && await says('#v3in') === 'Centre in room' && await pg.inputValue('#v3cut') === cut);
    await btn('v3in').click(); await tapAt(lo, hi, [2.2, -1.2, 3.2]); let v = await stand([1.75, .3, 2]); ok('2 a tap in the first room: its middle, not the house\'s', near(v, [1.75, .3, 2], .2), v); await shot('2-first');
    await btn('v3next').click(); ok('2 Another room goes back out to pick', /Tap the floor/.test(await says('#v3sheet'))); await tapAt(lo, hi, [4.4, -1.2, 1]); v = await stand([4.8, .3, 2]); ok('2 and the second room', near(v, [4.8, .3, 2], .2), v); await shot('2-second');
    await pg.click('#v3st button:nth-child(3)'); await nap(300); ok('2 choosing a storey steps outside', !await at() && await says('#v3in') === 'Centre in room');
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
    await btn('v3next').click(); await pg.click('.v3rooms button:nth-child(3)'); await until(async () => (await at())?.[1] > 5); v = await at(); const [x, , z] = v; ok('3 an L-shaped room: you stand inside it', x > .3 && z > .3 && ((x < 4.7 && z < 1.7) || (x < 1.7 && z < 4.7)), v); await shot('3-L');
    await pg.click('#v3f [data-f=Ground]'); ok('3 choosing a floor steps outside', !await at() && await btn('v3walls').isVisible() && await says('#v3in') === 'Centre in room');
  });

  // ---------- 4: Overview's gap ----------
  await part('4 the gap on Overview', async () => {
    const gap = () => pg.evaluate(() => { const a = document.querySelector('#todo, .allgood').getBoundingClientRect(), b = document.getElementById('ovstats').getBoundingClientRect(); return { gap: b.top - a.bottom, next: document.querySelector('#todo, .allgood').nextElementSibling.id }; });
    let seen = false; for (const status of ['viewing', 'offer', 'accepted', 'works', 'let']) { await A.patch('properties', 'p1', { status }); await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', desc: 'Skim', unit: 'item', qty: 1, qtyMode: 'manual', rate: 500, trade: 'Plasterer', status: 'planned', created: '2026-10-01T00:00:00.000Z' });
      await A.load('p/p1'); await pg.waitForSelector('#ovstats'); await nap(300); const g = await gap(); if (g.next === 'ovstats') { seen = true; ok(`4 ${status}: the figures are right under the list, with a gap`, g.gap >= 12 && g.gap <= 20, g); await shot('4-' + status); } }
    ok('4 (a screen with nothing between the two was seen)', seen);
  });
  ok('no page errors', !A.errs.length, A.errs); await close();
  console.log(fails ? `\n${fails} of ${checks} check(s) failed` : `\nAll ${checks} checks passed`); process.exit(fails ? 1 : 0);
})().catch(async e => { console.error(e); await close(); process.exit(1); });

// v39 "money and deadlines": part-priced quotes, works lines with no size, the deposit deadline, deleted offers, 3D captures of two
// floors or part of a room, scan heights, rotated scans, payments before a builder, and the smaller money and typing fixes.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/v39.test.cjs
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
const seen = [], c = new Cloud(); // never signed in to: it only makes sure nothing leaves this machine
const work = o => ({ id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'Sill', unit: 'item', qty: 1, rate: 100, status: 'planned', qtyMode: 'manual', trade: 'Builder', created: '2026-01-02T00:00:00.000Z', ...o });
const day = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
async function solo(p = {}, rooms = [room()], works = []) {
  const A = await phone(c); seen.push(A); await A.put('properties', prop(p)); for (const r of rooms) await A.put('rooms', r); for (const w of works) await A.put('works', w);
  A.text = async s => (await A.pg.locator(s).count()) ? (await A.pg.locator(s).first().innerText()).replace(/\s+/g, ' ') : '';
  A.click = s => A.pg.locator(s).first().evaluate(e => e.click()); A.go2 = async h => { await A.go(h); await A.pg.reload(); await nap(700); };
  A.left = async () => +((await A.text('#dealout .stats')).match(/£([\d,]+) left in after/)?.[1] || '-1').replace(/,/g, ''); // cash out reads as -1
  return A;
}
const part = async (name, f) => { let A; try { A = await f(); } catch (e) { ok(`${name}: ran to the end`, false, String(e.message || e).split('\n')[0]); } await (A || seen.at(-1))?.ctx.close().catch(() => {}); };

// A mesh like the app's own capture writes: one node, "3D capture". Each box is [x0, x1, z0, z1, floor height, room height, options].
function capture(boxes, extra = []) {
  const P = [], st = .1, q = (a, b, c, d, up) => up ? P.push(...a, ...d, ...c, ...a, ...c, ...b) : P.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const [x0, x1, z0, z1, y, h, f = {}] of boxes) { const nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), W = f.walls ?? 'nswe', ny = f.tall ? 1 : Math.round(h / st), dy = h / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = x0 + i * st, Z = z0 + j * st, at = Y => [[X, Y, Z], [X + st, Y, Z], [X + st, Y, Z + st], [X, Y, Z + st]]; if (!f.nofloor) q(...at(y), true); if (!f.noceil && !f.hole?.(X, Z)) q(...at(y + h), false); }
    for (let k = 0; k < ny; k++) { const Y = y + k * dy, T = Y + dy, sx = f.tall ? nx * st : st, sz = f.tall ? nz * st : st;
      for (let i = 0; i < (f.tall ? 1 : nx); i++) for (const [z, w] of [[z0, 'n'], [z1, 's']]) if (W.includes(w)) { const X = x0 + i * st; q([X, Y, z], [X + sx, Y, z], [X + sx, T, z], [X, T, z]); }
      for (let j = 0; j < (f.tall ? 1 : nz); j++) for (const [x, w] of [[x0, 'w'], [x1, 'e']]) if (W.includes(w)) { const Z = z0 + j * st; q([x, Y, Z], [x, Y, Z + sz], [x, T, Z + sz], [x, T, Z]); } } }
  const a = new Float32Array(P), bin = Buffer.from(a.buffer), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; a.forEach((v, i) => { mn[i % 3] = Math.min(mn[i % 3], v); mx[i % 3] = Math.max(mx[i % 3], v); });
  let jb = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: '3D capture' }], meshes: [{ name: '3D capture', primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ bufferView: 0, componentType: 5126, count: a.length / 3, type: 'VEC3', min: mn, max: mx }], bufferViews: [{ buffer: 0, byteLength: bin.length }], buffers: [{ byteLength: bin.length }] }));
  jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 0x20)]);
  const h = Buffer.alloc(20); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jb.length + bin.length, 8); h.writeUInt32LE(jb.length, 12); h.writeUInt32LE(0x4E4F534A, 16);
  const e = Buffer.alloc(8); e.writeUInt32LE(bin.length, 0); e.writeUInt32LE(0x004E4942, 4); return Buffer.concat([h, jb, e, bin]);
}
// tap the capture button with a pretend scanner that hands back this mesh, and stop at the review sheet
async function captured(boxes, rooms) {
  const A = await solo({}, rooms); await A.pg.route('**/cap.glb', r => r.fulfill({ body: capture(boxes), contentType: 'model/gltf-binary' }));
  await A.pg.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, convertFileSrc: p => p, Plugins: { RoomScan: { isSupported: async () => ({ supported: true }), captureModel: async () => ({ glbPath: '/cap.glb', triangles: 1, photos: 1 }), addListener: () => ({ remove() {} }) } } }; });
  await A.go2('p/p1/plan'); await A.pg.waitForSelector('#capmodel'); A.hint = await A.text('#scans'); await A.click('#capmodel'); await A.pg.waitForSelector('#srok', { timeout: 30000 });
  A.sheet = await A.text('dialog[open]'); A.ticks = await A.pg.locator('[data-sr]').evaluateAll(a => a.map(x => x.checked));
  A.use = async () => { for (const x of await A.pg.locator('[data-sr]').all()) await x.check(); await A.click('#srok'); await A.pg.waitForSelector('.toast.act'); await nap(300); return A.all('rooms'); };
  return A;
}
const near = (a, b, t = .03) => Math.abs(a - b) <= t;

(async () => {
  // ---- ACC2-1, ACC2-5: a builder who has priced only some of the work
  await part('part-priced quote', async () => {
    const works = [work({ rate: 5000, desc: 'Kitchen' }), work({ id: 'w2', roomId: null, rate: 25000, desc: 'Rewire and roof' })], deal = { gdv: 160000, rent: 1100, target: 40000 };
    const A = await solo({ price: 80000, deal }, [room({ length: '4', width: '3', type: 'kitchen' })], works); await A.go('p/p1/deal'); const was = await A.left();
    const quote = b => A.patch('properties', 'p1', { contractor: 'b', builders: [{ id: 'b', name: 'Bob', quote: {}, ...b }] });
    await quote({ quote: { r1: 5200 } }); await A.go2('p/p1/deal');
    let left = await A.left(), v = await A.text('.verdict');
    ok('choosing a builder who priced one room moves cash left in by the £200 they differ (plus contingency), not £25,000', near(left - was, 220, 2), { was, left });
    ok('the Deal says what it includes', /Includes £25,000 of work your builder hasn't priced, at our estimate/.test(await A.text('#wnote')), await A.text('#wnote'));
    ok('and holds the verdict at MAYBE, saying why', /^MAYBE/.test(v) && /£25,000 of work isn't priced by your builder/.test(v), v);
    ok('the works figure on offer is the one used (£33,220)', /Chosen builder \+ contingency \(£33,220\)/.test(await A.text('[data-d=worksSource]')), await A.text('[data-d=worksSource]'));
    await A.go('p/p1/builders'); await A.pg.evaluate(() => { const d = document.querySelector('details[data-fold=cmp]'); if (d) d.open = true; }); let t = await A.text('.cmpq'); // v55: with a builder chosen, Comparison is a row that opens
    ok('like for like adds back the section they never priced', /Left out, at our estimate £25,000 1 line/.test(t) && /Like for like £30,000 £30,200/.test(t), t);
    await quote({ lines: { w1: { p: 5000, s: 'inc' }, w2: { p: '', s: 'exc' } } }); await A.go2('p/p1/deal'); v = await A.text('.verdict');
    ok('an excluded line counts at our estimate too', near(await A.left(), was, 1) && /^MAYBE/.test(v) && /Includes £25,000/.test(await A.text('#wnote')), [await A.left(), v]);
    await quote({ trades: { Builder: 30000 }, lines: { w2: { p: '', s: 'exc' } } }); await A.go2('p/p1/deal'); ok('and one excluded from a price by trade', /Includes £25,000/.test(await A.text('#wnote')), await A.text('#wnote'));
    await quote({ lump: 30000 }); await A.go2('p/p1/deal'); v = await A.text('.verdict');
    ok('a full price: GO, with no caveat', /^GO/.test(v) && near(await A.left(), was, 1) && !await A.pg.locator('#gapnote').count(), v);
    await quote({ quote: { r1: 5200 } }); await A.patch('properties', 'p1', { payments: [{ id: 'y', date: day(-1), amount: 5200, desc: 'Kitchen', builderId: 'b' }], deal: { ...deal, worksSource: 'actual' } }); await A.go2('p/p1/deal');
    ok('"actual spend plus what\'s left" also counts work still to do that nobody has priced', /Includes £25,000/.test(await A.text('#wnote')) && /^MAYBE/.test(await A.text('.verdict')), await A.text('#wnote'));
    await A.patch('works', 'w2', { status: 'done' }); await A.go2('p/p1/deal'); ok('but not once that work is marked done', !await A.pg.locator('#gapnote').count(), await A.text('#wnote')); return A; });

  // ---- ACC2-2: a re-roof picked from the list has no size until one is typed
  await part('re-roof', async () => {
    const ext = room({ id: 'x', name: 'Exterior', type: 'external', floor: 'External' }), A = await solo({ price: 60000, deal: { gdv: 160000, rent: 1100, target: 60000 } }, [room({ length: '4', width: '3' }), ext], [work({ id: 'roof', roomId: 'x', key: 'roof', desc: 'Roof repairs', rate: 1500 })]);
    await A.go('p/p1/r/x'); await A.pg.selectOption('#addwork', 'reroof'); await nap(800);
    const w = (await A.all('works')).find(x => x.key === 'reroof'); ok('a re-roof from the list goes in with no quantity', !+w.qty, w.qty); ok('and the line says so, not "1 m²"', /No size yet @ £95/.test(await A.text(`[data-wid="${w.id}"]`)), await A.text(`[data-wid="${w.id}"]`));
    await A.go('p/p1/works'); ok('Works counts it as having no size', /1 works line has no size yet.*Tap to type it in Exterior/.test(await A.text('#unsized')), await A.text('#unsized'));
    ok('and does not offer to delete the roof repairs', !await A.pg.locator('#dedupe').count(), await A.text('.callout.r'));
    await A.go('p/p1/deal'); ok('the verdict is held at MAYBE', /^MAYBE.*1 works line has no size yet/.test(await A.text('.verdict')), await A.text('.verdict'));
    ok('and so is every What if row', !/\bGO\b/.test(await A.text('.whatif')) && /MAYBE/.test(await A.text('.whatif')), await A.text('.whatif'));
    await A.patch('works', w.id, { qty: 1 }); await A.go2('p/p1/works'); ok('nor does a 1 m² re-roof from an older version', !await A.pg.locator('#dedupe').count(), await A.text('.callout.r'));
    await A.patch('works', w.id, { qty: 45 }); await A.go2('p/p1/works'); ok('with a real 45 m² the repairs are offered as a duplicate', /1 item is counted twice \(£1,500\)/.test(await A.text('.callout.r')) && !await A.pg.locator('#unsized').count(), await A.text('.callout.r'));
    for (const k of ['flatroof', 'castgut', 'repoint', 'render']) { await A.go('p/p1/r/x'); await A.pg.selectOption('#addwork', k); await nap(500); } await A.go('p/p1/r/r1'); await A.pg.selectOption('#addwork', 'tiling'); await nap(500);
    const blank = (await A.all('works')).filter(x => ['flatroof', 'castgut', 'repoint', 'render', 'tiling'].includes(x.key)); ok('flat roof, gutter, repointing, render and tiling the same', blank.length === 5 && blank.every(x => !+x.qty), blank.map(x => [x.key, x.qty]));
    await A.go('p/p1/r/x'); await A.click('[data-cel=gutters][data-cv=replace]'); await nap(700); ok('the condition button still gives its usual size, and fills a blank one', +(await A.all('works')).find(x => x.key === 'castgut').qty === 20); return A; });

  // ---- ACC2-4, ACC2-14: 30 days beginning with the day the deposit was received; the cap to the penny
  await part('deposit', async () => {
    const ten = (n, o = {}) => ({ status: 'let', tenancy: { rent: 800, deposit: 923.07, depReceived: day(n), docs: {}, ...o } }), A = await solo(ten(-29)), dmy = n => new Date(day(n)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    await A.go('p/p1/let'); const co = () => A.pg.locator('.callout', { hasText: 'Protect the deposit' }).evaluate(e => [e.className, e.textContent.trim()]);
    let r = await co(); ok('received 29 days ago: today is the last day, not yet overdue', / a\b/.test(r[0]) && r[1].includes(`by ${dmy(0)}`), r);
    await A.patch('properties', 'p1', ten(-30)); await A.go2('p/p1/let'); r = await co(); ok('received 30 days ago: overdue', / r\b/.test(r[0]) && r[1].includes(`by ${dmy(-1)}`), r);
    ok('a deposit at exactly the cap (£923.07) is not flagged', !/over the 5-week cap/.test(await A.text('#tab')), await A.text('.callout'));
    await A.patch('properties', 'p1', ten(-1, { deposit: 923.08 })); await A.go2('p/p1/let'); ok('a penny over is', /Deposit £923\.08 is over the 5-week cap of £923\.07/.test(await A.text('#tab')), (await A.text('#tab')).slice(0, 300));
    await A.pg.evaluate(() => { navigator.canShare = () => true; navigator.share = async x => { window.__ics = await x.files[0].text(); }; }); await A.go('p/p1/overview'); await A.click('#ics'); await nap(500);
    const ics = await A.pg.evaluate(() => window.__ics || ''), at = ics.match(/DTSTART;VALUE=DATE:(\d+)[^]*?SUMMARY:([^\r\n]*)/g)?.find(x => /protect the deposit/.test(x)) || ''; ok('the calendar entry is on the same day', at.includes(day(28).replace(/-/g, '')), at.slice(-200)); return A; });

  // ---- UX2-2: deleting the offer the price came from
  await part('offers', async () => {
    const A = await solo({ status: 'offer', asking: 95000, deal: { gdv: 160000, rent: 1000 } }); await A.go('p/p1/deal');
    const add = async n => { await A.pg.fill('#offf [name=amount]', String(n)); await A.click('#offf button'); await nap(500); }, del = async n => { await A.pg.locator('#offers tr', { hasText: n }).locator('[data-odel]').evaluate(e => e.click()); await nap(600); }, price = async () => +(await A.get('properties', 'p1')).price || 0, accept = async n => { await A.pg.locator('#offers tr', { hasText: n }).locator('select').selectOption('accepted'); await nap(500); };
    // v50: an offer only becomes the price once it is accepted
    await add(82000); await accept('£82,000'); await add(8800); ok('setup: an offer that is only made is not the price', await price() === 82000, await price()); await accept('£8,800'); ok('setup: the last one accepted is', await price() === 8800, await price());
    await del('£8,800'); ok('deleting it goes back to the one accepted before', await price() === 82000 && /Offer deleted\. The deal now uses £82,000/.test(await A.text('.toast')), [await price(), await A.text('.toast')]);
    await A.click('.toast button'); await nap(600); ok('Undo puts the offer and the price back', await price() === 8800 && (await A.get('properties', 'p1')).offers.length === 2, await price());
    await del('£82,000'); ok('deleting another offer leaves the price', await price() === 8800 && /still uses £8,800/.test(await A.text('.toast')), [await price(), await A.text('.toast')]);
    await del('£8,800'); ok('deleting the only one goes back to the asking price, and says so', await price() === 0 && /now uses the asking price, £95,000/.test(await A.text('.toast')) && await A.pg.locator('#onasking').count() === 1, [await price(), await A.text('.toast')]);
    const O = [{ id: 'o1', amount: 80000, date: day(-9), status: 'accepted', note: '' }, { id: 'o2', amount: 80000, date: day(-5), status: 'made', note: '' }];
    await A.patch('properties', 'p1', { price: 80000, offers: O }); await A.go2('p/p1/deal'); await A.pg.locator('#offers tr[data-id=o2] [data-odel]').evaluate(e => e.click()); await nap(500); ok('once an offer is accepted the price stays', await price() === 80000, await price());
    await A.patch('properties', 'p1', { status: 'accepted', price: 80000, offers: [{ ...O[1] }] }); await A.go2('p/p1/deal'); await A.pg.locator('#offers [data-odel]').evaluate(e => e.click()); await nap(500); ok('and past the offer stage', await price() === 80000, await price()); return A; });

  // ---- ACC2-3: two floors in one 3D capture
  const front = room({ name: 'Front reception' });
  await part('two floors', async () => {
    const A = await captured([[0, 4, 0, 3.5, 0, 2.4], [0, 4, 0, 3.5, 2.7, 2.3]], [front]);
    ok('one capture of two floors is offered as two storeys', /Ground floor/i.test(A.sheet) && /First floor/i.test(A.sheet) && A.ticks.length === 2, A.sheet);
    ok('with each height on the sheet', /Height 2\.4\d m.*Height 2\.3\d m/.test(A.sheet), A.sheet);
    const R = await A.use(), g = R.find(r => r.id === 'r1'), f = R.find(r => r.floor === 'First'); ok('the ground floor room is 2.40 m high, not 5 m, and the one above 2.30 m on the First floor', near(+g.height, 2.4) && near(+g.length, 4) && f && near(+f.height, 2.3), R.map(r => [r.floor, r.length, r.width, r.height]));
    await A.click('.toast button'); await nap(700); const back = await A.all('rooms'); ok('one Undo takes both floors off', back.length === 1 && !back[0].length, back); return A; });
  await part('split-level', async () => { // the back is lower on both floors, and the outside walls run through both in one piece
    const A = await captured([[0, 4, 0, 3.5, 0, 5, { tall: 1, walls: 'nw', nofloor: 1, noceil: 1 }], [0, 4, 0, 3.5, 0, 2.4, { walls: 'se' }], [0, 4, 3.6, 6.6, 0, 2, {}], [0, 4, 0, 3.5, 2.7, 2.3, { walls: 'se' }], [0, 4, 3.6, 6.6, 2.3, 2.5]], [front]);
    ok('an upper floor that steps down at the back: two rooms on each storey', A.ticks.length === 4, A.sheet); const h = [...A.sheet.matchAll(/Height (\d\.\d\d) m/g)].map(m => +m[1]).sort(); ok('each measured to its own ceiling', h.length === 4 && [2, 2.3, 2.4, 2.5].every((x, i) => near(h[i], x)), h); return A; });
  await part('one tall room', async () => { const A = await captured([[0, 4, 0, 3.5, 0, 4.2]], [front]); ok('one tall room is not split', A.ticks.length === 1 && /Height 4\.2\d m/.test(A.sheet) && !/another floor/.test(A.sheet), A.sheet); return A; });
  await part('unread floor', async () => { const A = await captured([[0, 4, 0, 3.5, 0, 2.4], [0, 1, 0, 1, 2.7, 2.3], [1.5, 2.5, 0, 1, 2.7, 2.3], [3, 4, 0, 1, 2.7, 2.3]], [front]); ok('a second level too small to measure is mentioned, and not measured through', A.ticks.length === 1 && /another floor level/.test(A.sheet) && /Height 2\.4\d m/.test(A.sheet), A.sheet); return A; });

  // ---- ACC2-11: a shaft in the ceiling (a loft hatch, the stairs) doesn't raise the height
  await part('height', async () => { const inHole = (x, z) => x > 1.45 && x < 2.45 && z > .95 && z < 1.95, A = await captured([[0, 4, 0, 3.5, 0, 2.4, { hole: inHole }], [1.5, 2.5, 1, 2, 2.4, .7, { nofloor: 1 }]], [front]);
    ok('height is floor to ceiling, not to the top of a shaft', /Height 2\.4\d m/.test(A.sheet), A.sheet); return A; });

  // ---- ACC2-12: part of a room
  await part('part of a room', async () => { const A = await captured([[0, 4, 0, 1.8, 0, 2.4, { walls: 'nw', noceil: 1 }]], [front]);
    ok('a capture with an open side is not ticked, and says why', A.ticks.join() === 'false' && /One side has no wall in the scan/.test(A.sheet), [A.ticks, A.sheet]); ok('the hint no longer says a capture has no sizes', !/still come from the LiDAR scans/.test(A.hint) && /reads the room sizes/.test(A.hint)); return A; });

  // ---- ACC2-7: turning a scanned room
  await part('rotate', async () => {
    const A = await solo({}, [room({ length: '5.00', width: '4.00', height: '2.40', areaOverride: '16.0', areaSrc: 'scan', sizeSrc: 'scan', sizeOk: true, doors: '1', windows: '1', px: 0, py: 0, scan: { L: '5.00', W: '4.00', H: '2.40', walls: 31.2, perim: 15.4, shape: [[0, 0], [5, 0], [5, 2], [3, 2], [3, 4], [0, 4]], doors: [[0, 1, 0, 1.8]], windows: [[1, 0, 2.2, 0]], dsz: [[.76, 1.98]], wsz: [[1.2, 1.2, .9]] } })]);
    const q = () => A.pg.evaluate(async () => { const { dims } = await import('./app.js'), { db } = await import('./db.js'), d = dims(await db.get('rooms', 'r1')); return [d.L, d.W, +d.walls.toFixed(1), d.perim, d.scanned]; });
    await A.go('p/p1/plan'); const turn = async () => { if (!await A.pg.locator('#rot').count()) { const b = await A.pg.locator('.proom').boundingBox(); await A.pg.mouse.click(b.x + b.width / 4, b.y + b.height / 4); await nap(500); } await A.click('#rot'); await nap(600); };
    const shape0 = (await A.get('rooms', 'r1')).scan.shape; await turn(); let r = await q(); ok('rotating a scanned room keeps its walls and skirting', r.join() === '4,5,31.2,15.4,true', r);
    ok('and its shape on the plan, inside its box', await A.pg.locator('svg.plan polygon').count() === 1 && (await A.get('rooms', 'r1')).scan.shape.every(([x, y]) => x >= 0 && x <= 4 && y >= 0 && y <= 5), (await A.get('rooms', 'r1')).scan?.shape);
    for (let i = 0; i < 3; i++) await turn(); ok('four turns bring it back as it was', JSON.stringify((await A.get('rooms', 'r1')).scan.shape) === JSON.stringify(shape0), (await A.get('rooms', 'r1')).scan.shape); return A; });

  // ---- ACC2-8: paid before the builder was added
  await part('early payment', async () => {
    const A = await solo({ builders: [{ id: 'b', name: 'Bob', lump: 10000, quote: {} }], contractor: 'b', payments: [{ id: 'y', date: day(-9), amount: 1500, desc: 'deposit', builderId: null }], contract: { stages: [], retentionPct: 5, retentionMonths: 3, variations: [], handover: {} } });
    await A.go('p/p1/builders'); await A.click('#ststd'); await nap(600); ok('a payment with no builder counts towards the stages', /Paid so far £1,500 of £10,000/.test(await A.text('#ctr')) && /1,500 already paid to Bob outside the stages/.test(await A.text('#ctr')), (await A.text('#ctr')).slice(0, 400));
    const due = await A.pg.locator('[data-spay]').evaluateAll(a => a.reduce((t, x) => t + +x.dataset.amt, 0)); ok('so the stages ask for £8,000, not £9,500, before the £500 retention', due === 8000, due); return A; });

  // ---- ACC2-10: as many windows, doors and radiators as the room has
  await part('counts', async () => { const A = await solo({}, [room({ type: 'bedroom', windows: '2', doors: '2', rads: '3' }), room({ id: 'r2', type: 'bedroom', name: 'Back', order: 1 })]); await A.go('p/p1/r/r1');
    for (const e of ['window', 'joinery', 'heating']) { await A.click(`[data-cel=${e}][data-cv=replace]`); await nap(700); } await A.go('p/p1/r/r2'); await A.click('[data-cel=window][data-cv=replace]'); await nap(700);
    const W = await A.all('works'), n = (k, r) => +W.find(w => w.key === k && w.roomId === r)?.qty; ok('Replace uses the room\'s counts: 2 windows, 2 doors, 3 radiators', [n('window', 'r1'), n('door', 'r1'), n('rad', 'r1')].join() === '2,2,3', W.map(w => [w.key, w.qty])); ok('and one when the room has no count', n('window', 'r2') === 1, n('window', 'r2')); return A; });

  // ---- ACC2-6: portfolio net cash
  await part('portfolio', async () => { const let1 = { status: 'let', price: 92000, tenancy: { rent: 1000, docs: {} } }, A = await solo({ ...let1, deal: {} }); await A.put('properties', prop({ ...let1, id: 'p2', address: 'Two', deal: { gdv: 160000 } })); await A.pg.evaluate(() => localStorage.setItem('ps-homeview', 'numbers')); await A.go2('');
    const t = await A.text('.stats:not(#pftot)'), net = await A.pg.locator('.pfrow[href*="p2"]').innerText(); const m = t.match(/£([\d,]+) net cash a month, leaving out 1 without an end value/); ok('net cash a month leaves out a let with no end value, and says so', m && net.replace(/\s+/g, ' ').includes(`£${m[1]} net a month`), [t, net]);
    await A.patch('properties', 'p1', { refi: { loan: 100000, rate: 6 } }); await A.go2(''); ok('a real mortgage is enough for its own net; with no value it stays out of the totals, by name (v49)', /leaving out 1 without an end value/.test(await A.text('.stats:not(#pftot)')) && /Left out of value, debt and profit/.test(await A.text('#pfout')) && /£[\d,]+ net a month/.test((await A.pg.locator('.pfrow[href*="p1"]').innerText()).replace(/\s+/g, ' ')), await A.text('.stats:not(#pftot)')); return A; });

  // ---- ACC2-15: typing slips
  await part('typed sizes', async () => { const A = await solo(); const want = [['3 65', 3.65], ['3m 65', 3.65], ['3m65', 3.65], ['3.65', 3.65], ['3,65', 3.65], ['3.65 m', 3.65], ['3.', 3], ['3 6', 1.07], ['12-2', 0], ['3.65 x 3', 0], ['3.6 or so', 0], ['365cm', 0]];
    const got = await A.pg.evaluate(async v => { const m = await import('./app.js'); return v.map(x => m.dims({ length: x, width: '3' }).L); }, want.map(x => x[0])), bad = want.map((x, i) => [...x, got[i]]).filter(x => Math.abs(x[1] - x[2]) > .001); ok('"3 65" and "3m 65" are 3.65, and leftover text is never cut off', !bad.length, bad);
    await A.go('p/p1/r/r1'); await A.pg.fill('#rf [name=length]', '12-2'); await nap(200); ok('and the room says it can\'t read it', /Can't read that length/.test(await A.text('#dimout')), await A.text('#dimout')); return A; });

  // ---- ACC2-16: a renewed certificate
  await part('certificate', async () => { const A = await solo({ compliance: { gsc: { s: 'done', date: day(-370), expiry: day(-5) } } }); await A.go('p/p1/checks'); const set = async (f, v) => { await A.pg.fill(`[data-c=gsc] [data-f=${f}]`, v); await A.pg.dispatchEvent(`[data-c=gsc] [data-f=${f}]`, 'change'); await nap(400); };
    await set('date', day(-10)); let v = (await A.get('properties', 'p1')).compliance.gsc; ok('a newer issue date clears the old expiry', v.expiry === '' && /^Due /.test(await A.text('[data-c=gsc] .cert-due')), [v, await A.text('[data-c=gsc] .cert-due')]);
    await set('expiry', day(100)); await set('date', day(-12)); v = (await A.get('properties', 'p1')).compliance.gsc; ok('an expiry typed for this certificate survives a date corrected backwards', v.expiry === day(100), v); return A; });

  const errs = seen.flatMap(p => p.errs).filter(e => !/Transition was skipped/.test(e)); ok('no page errors during the run', !errs.length, errs); ok('nothing left this machine', !c.stray.length, c.stray);
  await close(); console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
})().catch(async e => { console.error(e); await close(); process.exit(1); });

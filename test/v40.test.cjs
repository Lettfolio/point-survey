// v40 "data safety": a delete from another phone against work added since, a screen whose property has gone, erasing with unsent changes or
// mid-sync, a record that won't save, Settings and scan Undo against newer changes, reading a capture's sizes later, unsafe ids in a backup,
// what a deleted property leaves in the cloud, and crafted plan positions and scan files.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/v40.test.cjs   (add words to run only the sections with them in the name)
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)?.slice(0, 700)}`); if (!cond) fails++; };
const seen = [], ph = async (c, n) => { const x = await phone(c, n); seen.push([c, x]); return x; };
const work = o => ({ id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'Sill', unit: 'item', qty: 1, rate: 100, status: 'planned', qtyMode: 'manual', created: '2026-01-02T00:00:00.000Z', ...o });
async function pair(o = {}) {
  const c = new Cloud(), A = await ph(c, 'A'), B = await ph(c, 'B');
  await A.put('properties', prop(o.prop)); await A.put('rooms', room(o.room)); await A.signIn(); await B.signIn(); await A.sync(); await B.sync();
  return { c, A, B, settle: async () => { for (const x of [A, B, A, B]) await x.sync(); }, end: async () => { await A.ctx.close(); await B.ctx.close(); } };
}
const del = x => x.run(async (_, { db }) => db.delProp('p1'));
const ids = async (x, ...ss) => { const o = {}; for (const s of ss) o[s] = (await x.all(s)).map(y => y.id).sort().join(); return o; };
const answers = (A, word) => { A.word = word; /* v56: the app's own dialogs take the word too */ A.pg.removeAllListeners('dialog'); A.pg.on('dialog', d => { A.dialogs.push(d.message()); return d.accept(d.type() === 'prompt' ? word : undefined); }); };
const press = (A, s) => A.pg.locator(s).first().evaluate(e => e.click());
const put = (A, js) => A.pg.evaluate(js); // breaks or mends IndexedDB's put
const failPut = when => `(() => { const p = window.__put ||= IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, ...a) { if (${when}) throw new DOMException('full', 'QuotaExceededError'); return p.call(this, v, ...a); }; })()`;
// the capture and scan files of the older suites
const between = (file, from, to) => { const s = fs.readFileSync(path.join(__dirname, file), 'utf8'); return s.slice(s.indexOf(from), s.indexOf(to)); };
const captureGlb = new Function('require', '__dirname', between('lidar.test.cjs', 'function roomMesh', '(async () =>') + ';return captureGlb;')(require, __dirname);
const capture = async A => {
  await A.ctx.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, convertFileSrc: p => p, Plugins: { RoomScan: { isSupported: async () => ({ supported: true }), deleteScans: async () => ({}), captureModel: async () => ({ glbPath: '/capture-room.glb', triangles: 9, photos: 3 }) } } }; });
  await A.pg.route('**/capture-room.glb', r => r.fulfill({ body: captureGlb(true), contentType: 'model/gltf-binary' })); await A.pg.reload(); await nap(500);
};
const useSizes = async A => { await A.pg.waitForSelector('#srok', { timeout: 30000 }); for (const x of await A.pg.locator('[data-sr]').all()) await x.check(); await A.pg.click('#srok'); await A.pg.waitForSelector('.toast.act', { timeout: 10000 }); await nap(300); };
// a .glb with one mesh node called `name`: P positions, I triangle corners
function glb(name, P, I) {
  let mx = [0, 0, 0]; for (let i = 0; i < P.length; i++) mx[i % 3] = Math.max(mx[i % 3], P[i]);
  const pos = Buffer.from(new Float32Array(P).buffer), idx = Buffer.from(new Uint32Array(I).buffer), bin = Buffer.concat([pos, idx]);
  let j = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name }], meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }], buffers: [{ byteLength: bin.length }],
    accessors: [{ bufferView: 0, componentType: 5126, count: P.length / 3, type: 'VEC3', min: [0, 0, 0], max: mx }, { bufferView: 1, componentType: 5125, count: I.length, type: 'SCALAR' }], bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.length }, { buffer: 0, byteOffset: pos.length, byteLength: idx.length }] }));
  j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(20), b = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + bin.length, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16); b.writeUInt32LE(bin.length, 0); b.writeUInt32LE(0x4e4942, 4);
  return Buffer.concat([h, j, b, bin]);
}
// a plain 4.2 x 3.4 x 2.4 m room in squares of `s` metres, facing in
function fineRoom(s) {
  const P = [], I = [], grid = (o, u, v, nu, nv) => { const b = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) for (let k = 0; k < 3; k++) P.push(o[k] + u[k] * i + v[k] * j);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; I.push(a, a + 1, c + 1, a, c + 1, c); } };
  const L = 4.2, W = 3.4, H = 2.4, n = x => Math.round(x / s), X = [L / n(L), 0, 0], Y = [0, H / n(H), 0], Z = [0, 0, W / n(W)];
  grid([0, 0, 0], Z, X, n(W), n(L)); grid([0, H, 0], X, Z, n(L), n(W)); grid([0, 0, 0], X, Y, n(L), n(H)); grid([0, 0, W], X, Y, n(L), n(H)); grid([0, 0, 0], Z, Y, n(W), n(H)); grid([L, 0, 0], Z, Y, n(W), n(H));
  return [P, I];
}
const pick = async (A, sel, name, buffer, mimeType = 'application/octet-stream') => { const [fc] = await Promise.all([A.pg.waitForEvent('filechooser'), press(A, sel)]); const f = path.join(fs.mkdtempSync(path.join(require('os').tmpdir(), 'ps-')), name); fs.writeFileSync(f, buffer); await fc.setFiles(f); };
const dialogText = async (A, re, ms) => { try { await A.pg.waitForFunction(re => new RegExp(re).test(document.querySelector('dialog[open]')?.innerText || ''), re, { timeout: ms }); } catch { /* reported by the check */ } return Promise.race([A.pg.evaluate(() => document.querySelector('dialog[open]')?.innerText || ''), nap(3000).then(() => 'the page is locked up')]); };

const S = {
  // ---- INT2-1: a property deleted on one phone while another is still surveying it
  async 'delete against later work'() {
    { const { c, A, B, settle, end } = await pair(); B.offline = true; await del(A); await A.sync(); await nap(400);
      await B.photo({ id: 'phNew', propertyId: 'p1', roomId: 'r1' }); await B.run(async (_, { db }) => db.put('voice', { id: 'v1', propertyId: 'p1', created: new Date().toISOString(), ext: 'm4a', blob: new Blob(['x'], { type: 'audio/mp4' }) })); await B.put('rooms', room({ id: 'rNew', name: 'Loft' })); await B.put('scans', { id: 's1', propertyId: 'p1', name: 'old.glb', created: '2026-01-01T00:00:00.000Z' });
      B.offline = false; await settle(); await settle();
      const want = JSON.stringify({ properties: 'p1', rooms: 'r1,rNew', photos: 'phNew', voice: 'v1' }), a = await ids(A, 'properties', 'rooms', 'photos', 'voice'), b = await ids(B, 'properties', 'rooms', 'photos', 'voice');
      ok('work added after the delete brings the property back, whole, on both phones', JSON.stringify(a) === want && JSON.stringify(b) === want, [a, b]);
      ok('its photo file is in the cloud, and the scan is still on the phone', c.files.has('u-dan/phNew.jpg') && c.files.has('u-dan/v1.m4a') && (await B.all('scans')).length === 1 && !c.row('photos', 'phNew')?.deleted, [...c.files.keys()]); await end(); }
    { const { A, B, settle, end } = await pair(); await del(A); await A.sync(); await nap(30); await B.run(async (_, { db }) => db.put('scans', { id: 's1', propertyId: 'p1', name: 'new.glb', created: new Date().toISOString() })); await settle();
      ok('a scan made after the delete keeps the property too', (await B.all('scans')).length === 1 && (await B.all('properties')).length === 1 && (await A.all('rooms')).length === 1, [await ids(A, 'properties', 'rooms'), await ids(B, 'properties', 'scans')]); await end(); }
    { const { c, A, B, settle, end } = await pair(); B.offline = true; await B.photo({ id: 'phOld', propertyId: 'p1', roomId: 'r1' }); await nap(400); await del(A); await A.sync(); B.offline = false;
      let refused = true; c.badFile = null; const answer = c.answer.bind(c); c.answer = (r, p) => refused && /storage/.test(r.request().url()) && r.request().method() === 'POST' ? r.fulfill({ status: 500, headers: { 'access-control-allow-origin': '*' }, body: '{}' }) : answer(r, p);
      await B.sync(); ok('a photo from before the delete stays on the phone while its file won\'t upload', (await B.all('photos')).length === 1, await ids(B, 'photos'));
      refused = false; await B.sync(); await settle(); ok('once uploaded it goes with the property, and the file and its last copy are in the cloud', !(await B.all('photos')).length && !(await B.all('properties')).length && c.files.has('u-dan/phOld.jpg') && c.row('photos', 'phOld')?.data?.roomId === 'r1', [await ids(B, 'photos', 'properties'), [...c.files.keys()], c.row('photos', 'phOld')]); await end(); }
    { const { c, B, A, end } = await pair(); await del(A); await A.sync(); await B.sync(); await B.photo({ id: 'phLate', propertyId: 'p1', roomId: 'r1' }); await B.sync(); await B.sync();
      ok('a photo saved just after the property went is not left where nobody can see it', (await B.all('properties')).length === 1 && (await B.all('rooms')).length === 1 && c.row('properties', 'p1').deleted === false, await ids(B, 'properties', 'rooms', 'photos')); await end(); }
  },
  async 'delete held while Undo shows'() {
    const { c, A, end } = await pair(); await A.put('properties', prop({ id: 'p2', address: '2 Other' })); await A.sync(); await A.go('p/p1/edit'); answers(A, 'Test'); await press(A, '#delp'); await nap(900);
    await A.pg.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); }); await nap(1500); await A.sync();
    ok('an app switch does not send the delete while Undo is on screen', c.row('properties', 'p1').deleted === false && await A.pg.locator('.toast button').count() === 1, c.row('properties', 'p1'));
    await A.patch('properties', 'p2', { notes: 'another save' }); await A.sync(); ok('nor does another save, which does upload', c.row('properties', 'p1').deleted === false && c.row('rooms', 'r1').deleted === false && c.row('properties', 'p2').data.notes === 'another save', c.row('properties', 'p1'));
    await nap(33500); await A.idle(); await nap(1500); await A.idle(); ok('and it goes up by itself once Undo has gone', c.row('properties', 'p1').deleted === true && c.row('rooms', 'r1').deleted === true, c.row('properties', 'p1')); await end();
  },
  // ---- INT2-2: a screen whose property was deleted on another phone
  async 'screen of a deleted property'() {
    for (const [hash, field, what] of [['p/p1/overview', '#qn', 'Quick notes'], ['p/p1/r/r1', '#rf [name=notes]', 'a room note']]) {
      const { c, A, B, settle, end } = await pair(); await A.put('properties', prop({ id: 'p2', address: '2 Other' })); await A.sync(); await B.sync();
      await B.go(hash); await B.pg.evaluate(s => { for (let d = document.querySelector(s); d; d = d.parentElement) if (d.tagName === 'DETAILS') d.open = true; }, field); await B.pg.focus(field);
      await del(A); await A.sync(); await nap(5500); await A.patch('properties', 'p2', { notes: 'x' }); await A.sync(); await B.sync(); await nap(500);
      const t = await B.pg.innerText('body'), url = B.pg.url(); if (await B.pg.locator(field).count()) { await B.pg.fill(field, 'still typing'); await B.pg.evaluate(() => document.activeElement.blur()); await nap(500); }
      ok(`typing ${what}: the phone says it was deleted on another device and leaves the screen`, /deleted on another device/.test(t) && !/#\/p\//.test(url), [t.slice(0, 200), url]);
      await settle(); const n = [await ids(A, 'properties', 'rooms'), await ids(B, 'properties', 'rooms')]; ok(`typing ${what}: no empty property or stray room comes back`, n.every(x => x.properties === 'p2' && !x.rooms) && c.row('rooms', 'r1').deleted, n); await end(); }
    { const { A, B, end } = await pair(); await B.go('p/p1/r/r1'); await del(A); await A.sync(); await B.pg.evaluate(() => { window.addEventListener('sync-changed', e => e.stopImmediatePropagation(), true); }); await B.run(async (_, { db }) => { for (const [s, id] of [['rooms', 'r1'], ['properties', 'p1']]) await db.del(s, id, { sync: true }); });
      await B.pg.fill('#rf [name=notes]', 'too late'); await B.pg.dispatchEvent('#rf [name=notes]', 'change'); await nap(700);
      ok('a save that gets in first is refused, with the same message', !(await B.all('rooms')).length && /deleted on another device/.test(await B.pg.innerText('body')), await B.all('rooms')); await end(); }
  },
  // ---- INT2-3, INT2-4: Erase this phone
  async 'erase'() {
    { const { A, B, end } = await pair(); await A.pg.evaluate(() => Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })); await A.go('settings'); await A.patch('rooms', 'r1', { length: '4.44' }); await A.photo({ id: 'phU', propertyId: 'p1' });
      answers(A, 'no'); await press(A, '#erase'); await nap(500); ok('offline: Erase warns that 2 changes have not uploaded', /2 changes haven't uploaded yet and will be lost/.test(A.dialogs.join(' ')), A.dialogs); await end(); }
    const c = new Cloud(); for (let i = 0; i < 190; i++) c.write('u-dan', { store: 'rooms', id: 'q' + i, property_id: 'p1', data: room({ id: 'q' + i }), deleted: false }); c.write('u-dan', { store: 'properties', id: 'p1', property_id: 'p1', data: prop({ tenancy: { tenants: 'Ann Tenant' } }), deleted: false });
    const left = []; let during = 0;
    for (let k = 0; k < 8; k++) { const A = await ph(c, 'A'); answers(A, 'ERASE'); await A.go('settings'); await A.run(async (_, { S }) => { S.signIn('dan@test.invalid', 'password1').catch(() => {}); }); await A.pg.waitForSelector('#signout'); await nap(40 + k * 25);
      if (await A.run(async (_, { S }) => S.state.running)) during++; await Promise.all([A.pg.waitForEvent('load', { timeout: 15000 }).catch(() => {}), press(A, '#erase')]); await nap(600); left.push((await A.all('rooms')).length + (await A.all('properties')).length); await A.ctx.close(); }
    ok(`erasing while a sync is running (${during} of 8 tries) leaves nothing behind`, during > 0 && left.every(n => !n), left);
    { const A = await ph(new Cloud()); await A.put('properties', prop()); await A.go('settings'); answers(A, 'ERASE'); await A.pg.evaluate(() => { IDBObjectStore.prototype.clear = () => { throw new DOMException('no', 'UnknownError'); }; IDBFactory.prototype.deleteDatabase = () => { const q = {}; setTimeout(() => q.onblocked?.(), 10); return q; }; });
      await press(A, '#erase'); await nap(1200); ok('if the phone would not empty, it says so instead of looking done', /could not be fully erased/.test(A.dialogs.join(' ')), A.dialogs); await A.ctx.close(); }
  },
  // ---- INT2-5, INT2-9: a record that can't be saved, and a read that fails
  async 'record that will not save'() {
    const { c, A, B, end } = await pair(); await put(B, failPut("this.name === 'photos' && v.id === 'phBig' || this.name === 'works' && v.id === 'wBig'"));
    await A.photo({ id: 'phBig', propertyId: 'p1', roomId: 'r1' }); await A.sync(); await A.put('works', work({ id: 'wBig' })); await A.sync(); await nap(20); await A.patch('rooms', 'r1', { length: '9.99' }); await A.put('works', work({ id: 'wLate' })); await A.sync();
    const s = await B.sync(); ok('the records after it still arrive', (await B.get('rooms', 'r1')).length === '9.99' && (await ids(B, 'works')).works === 'wLate', [s, await ids(B, 'works')]);
    ok('the photo is counted as missing and the phone says it is out of storage', s.missing === 1 && /out of storage/.test(s.error || ''), s);
    await put(B, 'IDBObjectStore.prototype.put = window.__put'); await nap(5500); const e = await B.sync(true); ok('with room again, both arrive', (await ids(B, 'works', 'photos')).works === 'wBig,wLate' && (await B.all('photos')).length === 1 && !e.error && !e.missing, [e, await ids(B, 'works', 'photos')]);
    await B.pg.evaluate(() => { const t = IDBDatabase.prototype.transaction; let n = 1; IDBDatabase.prototype.transaction = function (s, m) { if (n && m === 'readonly' && [].concat(s)[0] === 'outbox') { n = 0; throw new DOMException('Internal error', 'UnknownError'); } return t.apply(this, arguments); }; });
    await B.run(async (_, { S }) => { await S.syncNow().catch(() => {}); }); await A.patch('rooms', 'r1', { notes: 'after' }); await A.sync(); await B.run(async (_, { S }) => { await Promise.race([S.syncNow(true), new Promise(r => setTimeout(r, 2500))]); }); await nap(1500);
    ok('one failed read does not stop sync until the app is reopened', (await B.get('rooms', 'r1')).notes === 'after' && !(await B.run(async (_, { S }) => S.state.running)), await B.get('rooms', 'r1')); await end();
  },
  // ---- INT2-6: Settings left open
  async 'settings'() {
    const { A, B, end } = await pair(); for (const x of [A, B]) { await x.go('settings'); await x.pg.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); }
    const type = async (x, n, v) => { await x.pg.fill(`#sf [name=${n}]`, v); await x.pg.dispatchEvent(`#sf [name=${n}]`, 'change'); await nap(300); };
    await B.pg.focus('#sf [name=preparer]'); await type(A, 'r_roof', '777'); await type(A, 'contact', '0151'); await A.sync(); await B.sync(); await type(B, 'preparer', 'Dan'); await B.sync(); await A.sync();
    const r = [], p = []; for (const x of [A, B]) { r.push((await x.get('settings', 'rates')).values.roof); p.push((await x.get('settings', 'prefs')).values); }
    ok('typing a name keeps the newer rate and contact from the other phone', r.every(v => v === 777) && p.every(v => v.contact === '0151' && v.preparer === 'Dan'), [r, p]);
    const flag = await B.pg.evaluate(() => document.querySelector('#sf input[type=checkbox]').name); await B.go(''); await B.go('settings'); const was = await B.pg.isChecked(`#sf [name=${flag}]`); await press(B, `#sf [name=${flag}]`); await nap(300); const d1 = (await B.get('settings', 'prefs')).values.deal[flag.slice(2)]; await press(B, `#sf [name=${flag}]`); await nap(300);
    ok('a tick box saves both ways', d1 === !was && (await B.get('settings', 'prefs')).values.deal[flag.slice(2)] === was, [was, d1]); await end();
  },
  // ---- INT2-7, UX2-4: Undo on a scan
  async 'scan undo'() {
    const { A, B, end } = await pair({ room: { length: '3', width: '3', height: '2.5' } }); await capture(A); await A.go('p/p1/plan'); await A.pg.click('#capmodel'); await useSizes(A); const on = await A.get('rooms', 'r1');
    await A.sync(); await B.sync(); await B.patch('rooms', 'r1', { name: 'Renamed', notes: 'damp by window', cond: { walls: 'replace' }, height: '2.61' }); await B.sync(); await A.sync();
    await A.pg.evaluate(() => { location.hash = '#/p/p1/r/r1'; }); await nap(700); ok('looking at the room keeps the Undo', await A.pg.locator('.toast.act button').count() === 1);
    if (!await A.pg.locator('.toast.act button').count()) return end();
    await press(A, '.toast.act button'); await nap(700); await A.sync(); await B.sync();
    for (const x of [A, B]) { const r = await x.get('rooms', 'r1'); ok(`Undo on phone ${x.name}: the scan's size goes, what was changed since stays`, on.length !== '3' && r.length === '3' && r.width === '3' && !r.scan && r.name === 'Renamed' && r.notes === 'damp by window' && r.cond?.walls === 'replace' && r.height === '2.61', r); }
    await end();
    // a room the scan added
    const C = await ph(new Cloud()); await C.put('properties', prop()); await capture(C); const cap = async () => { await C.go('p/p1/plan'); await C.pg.click('#capmodel'); await useSizes(C); };
    await cap(); let r = (await C.all('rooms'))[0]; await press(C, '.toast.act button'); await nap(600); ok('Undo takes away a room the scan added', r && !(await C.all('rooms')).length, await C.all('rooms'));
    await cap(); r = (await C.all('rooms'))[0]; await C.photo({ id: 'phx', propertyId: 'p1', roomId: r.id }); await press(C, '.toast.act button'); await nap(600); const k = (await C.all('rooms'))[0]; ok('but not once it has a photo: only its size goes', k?.id === r.id && !k.length && !k.scan, k);
    await C.pg.evaluate(() => { location.hash = '#/'; }); await nap(500); ok('leaving the property still clears an Undo', await C.pg.locator('.toast.act').count() === 0); await C.ctx.close();
  },
  // ---- INT2-8
  async 'failed undo'() {
    const A = await ph(new Cloud()); await A.put('properties', prop()); await A.put('rooms', room()); await A.go('p/p1/edit'); answers(A, 'Test'); await press(A, '#delp'); await nap(800);
    await put(A, failPut("this.name !== 'settings'")); await press(A, '.toast button'); await nap(500); const again = await A.pg.locator('.toast button').count(); await put(A, 'IDBObjectStore.prototype.put = window.__put'); if (again) { await press(A, '.toast button'); await nap(600); }
    ok('an Undo that could not be saved can be tapped again', again === 1 && (await A.all('properties')).length === 1 && (await A.all('rooms')).length === 1, [again, await ids(A, 'properties', 'rooms')]); await A.ctx.close();
  },
  // ---- INT2-10, UX2-5: a capture whose sizes were turned down
  async 'capture read again'() {
    const A = await ph(new Cloud()); await A.put('properties', prop()); await A.put('rooms', room()); await capture(A); await A.go('p/p1/plan'); await A.pg.click('#capmodel'); await A.pg.waitForSelector('#srno', { timeout: 30000 }); await A.pg.click('#srno'); await nap(700);
    const b = A.pg.locator('.card.scan .btn', { hasText: 'Read sizes from this model' }), n = await b.count(); ok('after "Don\'t use these sizes" the card offers to read them again', n === 1, await A.pg.locator('.card.scan .btn').allInnerTexts()); if (!n) return A.ctx.close();
    await A.pg.setViewportSize({ width: 320, height: 640 }); const g = await A.pg.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, h: Math.min(...[...document.querySelectorAll('.card.scan .btn')].map(x => x.offsetHeight)) })); ok('the card fits 320px with 44px buttons', g.over <= 0 && g.h >= 44, g); await A.pg.setViewportSize({ width: 390, height: 664 });
    await b.click(); await useSizes(A); const r = await A.get('rooms', 'r1'); ok('and the saved model still gives them', Math.abs(r.length - 4.2) < .06 && Math.abs(r.width - 3.4) < .06, r);
    await nap(300); const t = await A.pg.locator('.card.scan .btn').allInnerTexts(); ok('a linked capture has the same buttons as other scans', t.some(x => /Link again/.test(x)) && t.some(x => /Change room/.test(x)), t); await A.ctx.close();
  },
  // ---- SEC2-1: ids and file types that go into storage addresses
  async 'unsafe ids'() {
    // v65: each sync also asks for the account's pricing links (and from v66 its signing links), always with these same addresses, so nothing from a backup can be in it
    const LINKS = /^https:\/\/[a-z]+\.supabase\.co\/rest\/v1\/(ps_links|ps_signs)\?select=[a-z_,]+&order=created_at\.asc&limit=1000$/;
    const c = new Cloud(), A = await ph(c), out = []; A.ctx.on('request', r => { if (/supabase\.co/.test(r.url()) && !/\/auth\/|\/ps_records/.test(r.url()) && !(r.method() === 'GET' && LINKS.test(r.url())) && r.method() !== 'OPTIONS') out.push([r.url().replace(/^https:\/\/[^/]+/, ''), r.headers()['content-type']]); });
    await A.signIn(); const up = '/../../../../../..', jpg = 'data:text/html;base64,' + Buffer.from('x').toString('base64'), at = { propertyId: 'p1', created: '2026-01-01T00:00:00Z' };
    const data = { app: 'point-survey', version: 1, exported: '2026-12-01', properties: [prop()], rooms: [room(), room({ id: '../r' }), room({ id: 'r3', propertyId: 'p1?x=1' }), room({ id: ['a', 'b'] })], utilities: [{ id: 'p1:gasmeter', propertyId: 'p1', type: 'gasmeter', roomId: '', location: 'Hall' }],
      voice: [{ id: 'v1', ...at, ext: up + '/rest/v1/some_table?x=', blob: jpg }, { id: 'v2', ...at, ext: 'webm', blob: jpg }], photos: [{ id: 'q' + up + '/rest/v1/rpc/f?x=', ...at, stage: 'before', prompt: '', blob: jpg }, { id: 'ph1', ...at, stage: 'before', prompt: '', blob: jpg }] };
    answers(A); await A.go('settings'); await pick(A, '#imp', 'b.json', JSON.stringify(data)); await A.pg.waitForSelector('#rsmiss'); await A.pg.click('#rsmiss'); await nap(900); await A.sync();
    ok('nothing in a backup can send a request outside the photo store', out.length >= 2 && out.every(([u]) => /^\/storage\/v1\/object\/ps-photos\/u-dan\/[\w%.-]+$/.test(u)), out);
    ok('uploads say they are a picture or a sound, whatever the backup says', out.length >= 2 && out.every(([, t]) => /^(image\/jpeg|audio\/[\w-]+)$/.test(t)), out);
    ok('the rest is restored', JSON.stringify(await ids(A, 'properties', 'rooms', 'utilities', 'photos', 'voice')) === JSON.stringify({ properties: 'p1', rooms: 'r1', utilities: 'p1:gasmeter', photos: 'ph1', voice: 'v2' }), await ids(A, 'properties', 'rooms', 'utilities', 'photos', 'voice'));
    ok('and it says 5 items were skipped', /5 items were skipped/.test(A.dialogs.join(' ')), A.dialogs);
    // one that is already on the phone, or in the cloud, from an older version
    out.length = 0; await A.pg.evaluate(up => new Promise(res => { const q = indexedDB.open('point-survey'); q.onsuccess = () => { const t = q.result.transaction(['photos', 'outbox'], 'readwrite'), id = 'z' + up + '/rest/v1/rpc/g?x='; t.objectStore('photos').put({ id, propertyId: 'p1', created: '2026-01-01T00:00:00Z', stage: 'before', blob: new Blob(['{}'], { type: 'application/json' }) }); t.objectStore('outbox').put({ key: 'photos:' + id, store: 'photos', id, deleted: false, at: '2026-01-01T00:00:00Z' }); t.oncomplete = () => { q.result.close(); res(); }; }; }), up);
    c.write('u-dan', { store: 'voice', id: 'v9', property_id: 'p1', data: { id: 'v9', propertyId: 'p1', created: 'x', ext: up + '/rest/v1/h?x=' }, deleted: false }); await A.sync(); ok('nor can one already on the phone or in the cloud', out.length >= 2 && out.every(([u, t]) => u.startsWith('/storage/v1/object/') && !u.includes('/rest/') && (!t || t === 'image/jpeg')), out);
    await A.ctx.close();
  },
  // ---- SEC2-3: people in a deleted property
  async 'people in a deleted property'() {
    const c = new Cloud(), A = await ph(c); await A.signIn(); await A.put('properties', prop({ agent: 'Ann Agent 07700900001', access: 'call Bob 07700900002', tenancy: { tenants: 'Jane' }, purchase: { contacts: [{ id: 'c1', name: 'Sol Icitor' }], qs: [] }, builders: [{ id: 'b1', name: 'Bill Builder', contact: '07700900004', lump: 5000 }] }));
    await A.sync(); await del(A); await A.sync(); const d = c.row('properties', 'p1').data, t = JSON.stringify(d); ok('the cloud copy has no agent, access note, builder phone, tenant or solicitor', !/07700|Ann Agent|Jane|Sol Icitor/.test(t), t); ok('and keeps the builder\'s price', d.builders?.[0]?.lump === 5000 && d.builders[0].name === 'Bill Builder', t);
    const p = fs.readFileSync(path.join(__dirname, '..', 'privacy.html'), 'utf8'); ok('the privacy page names what goes and what stays', /Removed from the cloud<\/b>[^<]*the agent, the access and keys note, builders' phone numbers and emails/.test(p) && /Kept in the cloud<\/b>[^<]*builders' names/.test(p)); await A.ctx.close();
  },
  // ---- SEC2-4: a crafted plan position
  async 'plan position'() {
    const c = new Cloud(), A = await ph(c); c.write('u-dan', { store: 'properties', id: 'p1', property_id: 'p1', data: prop(), deleted: false }); c.write('u-dan', { store: 'rooms', id: 'r1', property_id: 'p1', data: room({ length: '4', width: '3', px: 1e5, py: 2.5 }), deleted: false }); await A.signIn(); await A.sync();
    const r = await A.get('rooms', 'r1'); ok('a position 100 km away arrives as "not placed"', r.px === null && r.py === 2.5, r);
    await A.pg.evaluate(() => new Promise(res => { const q = indexedDB.open('point-survey'); q.onsuccess = () => { const t = q.result.transaction('rooms', 'readwrite'); t.objectStore('rooms').put({ id: 'r1', propertyId: 'p1', name: 'Front', type: 'living', floor: 'Ground', length: '4', width: '3', px: 1e5, py: 0 }); t.oncomplete = () => { q.result.close(); res(); }; }; }));
    await A.go('p/p1/plan'); await nap(600); const n = await A.pg.locator('svg.plan .grid line').count(); ok('and one already on the phone does not fill the plan with lines', n > 0 && n < 100, n); await A.ctx.close();
  },
  // ---- SEC2-5: crafted scan files, and a real-sized one
  async 'scan files'() {
    let A = await ph(new Cloud()); await A.put('properties', prop()); await A.put('rooms', room()); await A.go('p/p1/plan');
    // every triangle with its own corners, as the big exports are
    const [V, C] = fineRoom(.0121), P = C.flatMap(i => [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]]), I = C.map((_, i) => i), real = glb('mesh', P, I); let t0 = Date.now(); await pick(A, '#addscan', 'house.glb', real); let t = await dialogText(A, 'Check the scan sizes', 90000);
    ok(`a ${(real.length / 1048576).toFixed(0)} MB scan of ${Math.round(I.length / 3000)},000 triangles still reads`, I.length / 3 > 85e4 && /4\.[12]\d × 3\.[34]\d/.test(t), [I.length / 3, t.slice(0, 300)]); console.log(`      (${Date.now() - t0} ms)`); await A.ctx.close();
    A = await ph(new Cloud()); await A.put('properties', prop()); await A.go('p/p1/plan');
    // one zip entry of zeros listed many times over, 4,000 MB in all
    const raw = zlib.deflateRawSync(Buffer.alloc(100 * 1048576)), lh = Buffer.alloc(30), cds = []; lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8);
    for (let i = 0; i < 40; i++) { const nm = Buffer.from(`a${i}.bin`), h = Buffer.alloc(46); h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(8, 10); h.writeUInt32LE(raw.length, 20); h.writeUInt16LE(nm.length, 28); cds.push(h, nm); }
    const cd = Buffer.concat(cds), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(40, 10); e.writeUInt32LE(30 + raw.length, 16);
    await pick(A, '#addscan', 'bomb.zip', Buffer.concat([lh, raw, cd, e])); t = await dialogText(A, "Couldn't read", 60000); ok('a zip that unpacks to 4,000 MB is given up on, and it says why', /too big or too detailed/.test(t), t); await A.pg.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    const many = []; for (let i = 0; i < 20000; i++) many.push(0, 2, 1); t0 = Date.now(); await pick(A, '#addscan', 'slow.glb', glb('Floor', [0, 0, 0, 115, 0, 0, 0, 0, 115], many)); t = await dialogText(A, "Couldn't read", 25000);
    ok('a small file of 20,000 huge triangles does not lock up the app', /too big or too detailed/.test(t), [t, Date.now() - t0]); await Promise.race([A.ctx.close(), nap(3000)]);
  },
};
(async () => {
  const want = process.argv.slice(2);
  for (const [n, f] of Object.entries(S)) if (!want.length || want.some(w => n.includes(w))) try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.message); }
  const errs = seen.flatMap(([, x]) => x.errs).filter(e => !/reading 'update'/.test(e)); // the test browser has no service worker to update when the app comes back
  ok('no page errors', !errs.length, errs); ok('nothing tried to reach an outside service', !seen.some(([c]) => c.stray.length), seen.flatMap(([c]) => c.stray));
  await Promise.race([close(), nap(5000)]); console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
})();

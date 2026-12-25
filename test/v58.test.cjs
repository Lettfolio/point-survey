// v58: the CTO's v57 verdict, 15 items: every High, and every Medium that is lost data, wrong money, false evidence or a wrong legal statement.
//   test/run-all.sh v58      or      python3 -m http.server 8123 &   then   node test/v58.test.cjs   (ONLY=3 runs the parts whose names start with 3)
// Emulated iPhone 14, service workers blocked, Supabase answered by mock-supabase.cjs. Folds stay as the app draws them (PS_FOLDS=shut).
// Each part waits for the state it reads, never a fixed time. "Old records" parts use records shaped as v57 saved them.
process.env.PS_FOLDS = 'shut';
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
const fs = require('fs'), os = require('os'), path = require('path');
let fails = 0, checks = 0; const ok = (n, c, x) => { checks++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 1200))); if (!c) fails++; };
const U0 = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// at: the phone's clock, held at that moment ('2027-02-01T10:00:00')
async function app(name = 'A', { cloud = new Cloud(), init, at } = {}) {
  const A = await phone(cloud, name); const pg = A.pg; A.cloud = cloud; pg.setDefaultTimeout(20000);
  if (init) await A.ctx.addInitScript(init);
  if (at) await pg.clock.setFixedTime(new Date(at));
  if (init || at) { await pg.reload(); await pg.waitForSelector('main'); }
  A.clock = t => pg.clock.setFixedTime(new Date(t));
  A.open = async (h, sel) => { await pg.goto(U0 + '#/' + h); await pg.reload(); await pg.waitForSelector(sel || (/^p\/\w+\/print/.test(h) ? 'article.print' : /^p\//.test(h) ? '#tab > :not([hidden])' : 'main > *')); await A.still(); };
  // the screen has stopped changing: the same text twice running (a tab draws in stages)
  A.still = async () => { let was = null; for (let i = 0; i < 60; i++) { const t = await pg.evaluate(() => document.body.innerText); if (t === was && t.trim()) return; was = t; await nap(80); } };
  A.text = async (s = 'body') => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  A.all$ = async (s = 'body') => (await pg.locator(s).first().evaluate(e => e.textContent)).replace(/\s+/g, ' '); // what is folded away too
  A.prop = (id = 'p1') => A.get('properties', id);
  A.until = async (f, ms = 15000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(60); } while (Date.now() - t < ms); return v; };
  A.demo = async () => { await pg.goto(U0); await pg.waitForSelector('#demo'); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/'), null, { timeout: 60000 }); await pg.waitForSelector('#tab > :not([hidden])'); await A.still(); return (await A.all('properties'))[0].id; };
  A.openAll = () => pg.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
  // the figures side of the Properties screen (it needs two houses: the second is only a viewing, so it is in no total)
  A.folio = async sel => { await A.put('properties', prop({ id: 'pz', address: 'Zed House', status: 'viewing', price: '', deal: {} })); await pg.evaluate(() => localStorage.setItem('ps-homeview', 'numbers')); await A.open('', sel); };
  A.restore = async (file, how) => { await A.open('settings', '#imp'); const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#imp')]); await fc.setFiles(file); await pg.click(how); };
  return A;
}
const part = async (n, f) => { if (process.env.ONLY && !n.startsWith(process.env.ONLY)) return; try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 700)); } };
const d2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`, day = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const gbpAll = t => (t.match(/£[\d,]+/g) || []).map(x => +x.replace(/[£,]/g, ''));
const num0 = x => +String(x || '').replace(/[£,]/g, '') || 0;
const ago = n => new Date(Date.now() - n * 864e5).toISOString();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ps58-')), jpg = 'data:image/jpeg;base64,' + Buffer.from('not much of a picture, but bytes').toString('base64');

(async () => {
  const t0 = Date.now();
  const age = (A, n) => A.run(async (at, { db }) => { const t = await db.get('settings', 'fileTrash'); t.items = t.items.map(x => ({ ...x, at })); await db.put('settings', t); }, ago(n));
  const cnt = async A => (await A.all('photos')).length, pics = c => [...c.files.keys()].filter(k => /\/ph\d/.test(k)).length;
  // a phone that didn't get its files: what it asked for and was told, printed as DIAG lines (run-all.sh shows them). WebKit only runs in CI, so this is the evidence
  const watch = N => { N.net = []; const t = Date.now(), note = (r, w) => N.net.push(`${Date.now() - t} ${r.method()} ${decodeURIComponent(r.url()).replace(/^.*supabase\.co/, '').slice(0, 90)} ${w}`); N.pg.on('requestfailed', r => note(r, 'FAILED ' + r.failure()?.errorText)); N.pg.on('requestfinished', async r => note(r, (await r.response().catch(() => null))?.status())); };
  const why = async (N, n) => { const say = (k, v) => console.log(`DIAG  ${n} ${k}: ${JSON.stringify(v)?.slice(0, 1800)}`), at = await N.idle(); say('sync said', [N.said, at]); say('page errors', N.errs);
    say('waiting files', await N.run(async (_, { db }) => ((await db.get('settings', 'fileRetry'))?.items || []).map(x => `${x.id} n${x.n}`))); say('records here', [await N.all('properties').then(l => l.length), await N.all('rooms').then(l => l.length)]);
    say('can it save a photo', await N.run(async (_, { db }) => { try { await db.put('photos', { id: 'diag', propertyId: 'zz', blob: new Blob(['x'], { type: 'image/jpeg' }) }, { sync: true }); const ok = (await db.get('photos', 'diag'))?.blob instanceof Blob; await db.del('photos', 'diag', { sync: true }); return ok; } catch (e) { return `${e.name}: ${e.message}`; } }));
    say('requests that failed', N.net.filter(x => !/ 20\d$/.test(x)).slice(0, 12)); say('requests', [N.net.length, N.net.slice(0, 6), N.net.slice(-6)]); await nap(5000); say('5 s later', await cnt(N)); say('after one more sync', [await N.sync(true), await cnt(N)]); };
  // two phones, one house with n photos; A deletes it, B kept working on it (or not: keep = false)
  const pair = async (n, keep = true) => {
    const c = new Cloud(), A = await app('A', { cloud: c }), B = await app('B', { cloud: c }); await A.put('properties', prop()); await A.put('rooms', room());
    for (let i = 0; i < n; i++) await A.photo({ id: 'ph' + i, propertyId: 'p1', roomId: 'r1' });
    await A.signIn(); await B.signIn(); await A.sync(); await B.sync();
    B.offline = true; // B hasn't heard of the delete, nor sent its own edit, until A's delete is in the cloud: B's automatic sync going first is another case (its edit wins, and nothing is deleted)
    // B goes on working a moment later, not in the same instant: on a busy machine the clock a phone works out from the server's answers can be a fraction of a second out
    await A.run(async (_, { db }) => { await db.delProp('p1'); }); if (keep) await nap(1500); if (keep) await B.patch('properties', 'p1', { notes: 'still working on this one' });
    await A.sync(); await A.sync(); await B.idle(); B.offline = false; return { c, A, B, end: async () => { await A.ctx.close(); await B.ctx.close(); } };
  };

  // ---------- Group 1: lost data ----------
  await part('1a the 30-day clean-up keeps the photos of a house another phone kept', async () => {
    const { c, A, B, end } = await pair(20); await B.sync(); await B.sync(); const before = pics(c);
    ok('1a (set up) B kept the house, and its 40 files are in the cloud', before === 40 && !c.row('properties', 'p1').deleted && await cnt(B) === 20, [before, await cnt(B)]);
    await age(A, 31); let once = 0; await A.ctx.route(/authenticated.*ph\d+\.jpg/, r => !once++ ? r.abort('connectionreset') : r.fallback());
    await A.sync(); await A.sync(true); await B.sync(true);
    ok('1a after 31 days, with one download dropped, all 40 files are still in the cloud', pics(c) === 40, pics(c));
    const N = await app('N', { cloud: c }); watch(N); N.said = [await N.signIn(), await N.sync(true)]; const got = await cnt(N); if (got !== 20) await why(N, '1a new phone'); ok('1a and a new phone gets all 20 photos', got === 20, got);
    ok('1a the live photos are off the clean-up list', !((await A.get('settings', 'fileTrash'))?.items || []).length, (await A.get('settings', 'fileTrash'))?.items?.length);
    ok('1a no page errors', !A.errs.length && !B.errs.length, [A.errs, B.errs]); await N.ctx.close(); await end();
  });
  await part('1b no answer, or an unclear one, deletes nothing', async () => {
    const { c, A, end } = await pair(3, false); await age(A, 31);
    const says = [['no signal', r => r.abort('internetdisconnected')], ['a server error', r => r.fulfill({ status: 500, body: '{}' })], ['a Wi-Fi log-in page', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html>Log in</html>' })],
      ['something that is not a list', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"message":"ok"}' })], ['rows that do not say whether they are deleted', r => r.fulfill({ status: 200, contentType: 'application/json', body: '[{"store":"photos","id":"ph0"},{"store":"photos","id":"ph1"},{"store":"photos","id":"ph2"}]' })],
      ['other records than the ones asked about', r => r.fulfill({ status: 200, contentType: 'application/json', body: '[{"store":"photos","id":"zz","deleted":true}]' })], ['an account the cloud shows no records to', r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' })]];
    for (const [what, f] of says) {
      let asked = 0; const h = r => { if (r.request().method() !== 'GET') return r.fallback(); const u = decodeURIComponent(r.request().url()); if (/id=in\./.test(u) || asked && /limit=1(&|$)/.test(u)) { asked++; return f(r); } return r.fallback(); };
      await A.ctx.route(/ps_records/, h); await A.sync(); await A.ctx.unroute(/ps_records/, h);
      ok(`1b ${what}: nothing deleted, and the list is kept for next time`, asked > 0 && pics(c) === 6 && (await A.get('settings', 'fileTrash')).items.length === 3, [asked, pics(c), (await A.get('settings', 'fileTrash')).items.length]);
    }
    await A.sync(); ok('1b once the cloud says they are deleted, they go and the list empties', pics(c) === 0 && !(await A.get('settings', 'fileTrash')).items.length, pics(c)); await end();
  });
  await part('1c a phone offline for the whole 30 days', async () => {
    const { c, A, B, end } = await pair(4); B.offline = true; await age(A, 31); await A.sync();
    ok('1c nobody has kept it as far as the cloud knows: the files go', pics(c) === 0, pics(c));
    B.offline = false; await B.sync(true); await B.sync(true); await B.sync(true);
    ok('1c B comes back with the house and all its photos go up again', pics(c) === 8 && !c.row('properties', 'p1').deleted && [0, 1, 2, 3].every(i => !c.row('photos', 'ph' + i).deleted), pics(c));
    const N = await app('N', { cloud: c }); await N.signIn(); await N.sync(true); ok('1c and reach a new phone', await cnt(N) === 4, await cnt(N)); await N.ctx.close(); await end();
  });
  await part('1d files another phone had already cleared (v57) go up again with the house', async () => {
    const { c, A, B, end } = await pair(4); await B.sync(); await B.sync(); for (const k of [...c.files.keys()]) if (/ph[01]/.test(k)) c.files.delete(k); // as v57's clean-up left it: rows live, files gone
    await A.run(async (_, { db }) => { for (const x of await db.all('photos')) await db.del('photos', x.id, { sync: true }); });
    const p = c.row('properties', 'p1'); c.write('u-dan', { ...p, deleted: true, data: { ...p.data, deletedAt: ago(1) } }); // deleted once more elsewhere, and B edits it after
    await B.patch('properties', 'p1', { notes: 'kept again' }); await B.sync(); await B.sync();
    ok('1d B brings the house back, and the two cleared photos are in the cloud again', pics(c) === 8, [...c.files.keys()]); await end();
  });
  await part('1e a real delete, two phones at once, and a list of 1,000', async () => {
    const { c, A, B, end } = await pair(2, false); await B.sync(); await A.run(async (n, { db }) => { const items = (await db.get('settings', 'fileTrash')).items; for (let i = 0; i < n; i++) items.push({ store: 'photos', id: 'old' + i, files: [`u-dan/old${i}.jpg`, `u-dan/old${i}_t.jpg`], at: new Date(Date.now() - 40 * 864e5).toISOString() }); await db.put('settings', { id: 'fileTrash', items }); }, 1000);
    for (let i = 0; i < 1000; i++) { c.write('u-dan', { store: 'photos', id: 'old' + i, property_id: 'gone', data: null, deleted: i !== 7 }); c.files.set(`u-dan/old${i}.jpg`, Buffer.from('x')); c.files.set(`u-dan/old${i}_t.jpg`, Buffer.from('x')); }
    c.rows.delete(c.key('u-dan', 'photos', 'old8')); // no row at all any more
    await age(A, 31); await B.put('settings', await A.get('settings', 'fileTrash')); let most = 0, bodies = 0; await A.ctx.route(/storage\/v1\/object\/ps-photos$/, r => { if (r.request().method() === 'DELETE') { bodies++; most = Math.max(most, r.request().postDataJSON().prefixes.length); } return r.fallback(); });
    await Promise.all([A.sync(), B.sync()]); const left = [...c.files.keys()].filter(k => /old/.test(k));
    ok('1e 998 deleted photos go; the one that is live, and the one the answer leaves out, keep their two files each', left.length === 4 && left.every(k => /old[78][._]/.test(k)), left.slice(0, 9));
    ok('1e a photo deleted for real is still purged', pics(c) === 0, pics(c)); ok('1e in batches the storage service takes (300 files or fewer at a time)', bodies >= 10 && most <= 300, [bodies, most]);
    const lists = [await A.get('settings', 'fileTrash'), await B.get('settings', 'fileTrash')].map(t => t.items.map(x => x.id).join()); ok('1e both lists are empty but for the one there was no answer about', lists.every(l => l === 'old8'), lists); await end();
  });
  // v58.1 (independent check 1): the photo's row says deleted, but its house is alive
  await part('1f a house that came back without its photos keeps their files', async () => {
    const c = new Cloud(), A = await app('A', { cloud: c }), B = await app('B', { cloud: c }); await A.put('properties', prop()); await A.put('rooms', room()); for (let i = 0; i < 5; i++) await A.photo({ id: 'ph' + i, propertyId: 'p1', roomId: 'r1' });
    await A.signIn(); await A.sync(); c.badFile = { re: /ph\d/, status: 500 }; await B.signIn(); await B.sync(); const none = await cnt(B); // B has the house, and none of its photos would download
    B.offline = true; await A.run(async (_, { db }) => { await db.delProp('p1'); }); await B.patch('properties', 'p1', { notes: 'keep' }); await A.sync(); await A.sync(); await B.idle(); B.offline = false; await B.sync(); await B.sync(); await A.sync();
    ok('1f (set up) the house is alive and its photos are still down as deleted', none === 0 && !c.row('properties', 'p1').deleted && [0, 1, 2, 3, 4].every(i => c.row('photos', 'ph' + i).deleted) && pics(c) === 10, [none, pics(c)]);
    await age(A, 31); await A.sync(); ok('1f after 31 days the clean-up leaves their files, and keeps them on its list', pics(c) === 10 && (await A.get('settings', 'fileTrash')).items.length === 5, [pics(c), (await A.get('settings', 'fileTrash')).items.length]);
    c.badFile = null; await B.sync(true); await B.sync(true); await A.sync(true); const N = await app('N', { cloud: c }); await N.signIn(); await N.sync(true); const all = [await cnt(A), await cnt(B), await cnt(N)];
    ok('1f once they download, both phones and a new one have all 5', all.every(n => n === 5) && pics(c) === 10, [all, pics(c)]); await A.sync(); ok('1f and then they come off the list', !(await A.get('settings', 'fileTrash')).items.length); await N.ctx.close(); await A.ctx.close(); await B.ctx.close();
  });
  await part('1g no signal part way through bringing a house back', async () => {
    const c = new Cloud(), A = await app('A', { cloud: c }), B = await app('B', { cloud: c }); await A.put('properties', prop()); await A.put('rooms', room()); for (let i = 0; i < 10; i++) await A.photo({ id: 'ph' + i, propertyId: 'p1', roomId: 'r1' }); await A.signIn(); await B.signIn(); await A.sync(); await B.sync();
    B.offline = true; await A.run(async (_, { db }) => { await db.delProp('p1'); }); await B.patch('properties', 'p1', { notes: 'keep' }); await A.sync(); await A.sync();
    const p = c.row('properties', 'p1'); await A.until(async () => Date.now() - Date.parse(p.updated_at) > 5600); await A.put('properties', prop({ id: 'p2', address: 'Other' })); await A.sync(); await age(A, 31); // A's bookmark is well past the delete
    let n = 0; B.offline = false; c.before = async (k, w, ph) => { if (ph.name === 'B' && k === 'row' && /^photos/.test(w) && !n++) B.offline = true; }; await B.sync(); c.before = null; // the files are up, the photos' rows aren't
    ok('1g (set up) the house is back, its files are up, and its photos are still down as deleted', B.offline && !c.row('properties', 'p1').deleted && c.row('photos', 'ph9').deleted && pics(c) === 20, pics(c));
    await A.sync(); ok('1g the clean-up on the other phone leaves all 20 files', pics(c) === 20, pics(c));
    B.offline = false; for (let i = 0; i < 3; i++) await B.sync(true); await A.sync(true); const N = await app('N', { cloud: c }); await N.signIn(); await N.sync(true); ok('1g B carries on, and a new phone gets all 10', await cnt(N) === 10 && pics(c) === 20, [await cnt(N), pics(c)]); await N.ctx.close(); await A.ctx.close(); await B.ctx.close();
  });
  // WebKit can lose a photo's bytes when its record is written back with the Blob it was read with (seen in WebKitGTK under memory pressure), and can hold up a
  // request that carries a stored Blob. Neither can be forced on demand, so this checks the cause: no stored Blob is ever written back or sent
  await part('1i a photo is never written back, or sent, as the stored Blob itself', async () => {
    const c = new Cloud(), A = await app('A', { cloud: c, init: () => {
      const read = new WeakSet(), parts = x => ['blob', 'thumb'].map(k => x?.[k]).filter(b => b instanceof Blob), tag = v => (Array.isArray(v) ? v : [v]).forEach(x => parts(x).forEach(b => read.add(b))); window.__back = [];
      for (const k of ['get', 'getAll']) for (const T of [IDBObjectStore, IDBIndex]) { const f = T.prototype[k]; T.prototype[k] = function (...a) { const r = f.apply(this, a); r.addEventListener('success', () => tag(r.result)); return r; }; }
      const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (o, ...a) { if (parts(o).some(b => read.has(b))) window.__back.push(this.name); return put.call(this, o, ...a); };
      const go = window.fetch; window.fetch = (u, o) => { if (o?.body instanceof Blob) window.__back.push('sent ' + u); return go(u, o); }; } });
    await A.put('properties', prop()); await A.put('rooms', room()); await A.photo({ id: 'ph0', propertyId: 'p1', roomId: 'r1' }); const back = () => A.pg.evaluate(() => window.__back.splice(0)), whole = () => A.run(async (_, { db }) => { const x = await db.get('photos', 'ph0'); return [(await x.blob.arrayBuffer()).byteLength === x.blob.size && x.blob.size > 100, x.thumb.size > 100, x.blob.type]; });
    for (const [what, f] of [['sent up', () => A.signIn().then(() => A.sync())], ['a flag changed', () => A.run(async (_, { db }) => { await db.patch('photos', 'ph0', { uploaded: false }); })], ['a caption typed', () => A.run(async (_, { db }) => { await db.update('photos', 'ph0', x => ({ ...x, caption: 'Damp' })); })], ['moved with its room', () => A.run(async (_, { db }) => { await db.batch([['photos', { id: 'ph0' }, x => ({ ...x, roomId: null })]]); })],
      ['put back whole', () => A.run(async (_, { db }) => { await db.put('photos', await db.get('photos', 'ph0')); })], ['another account signs in', () => A.run(async (_, { db }) => { await db.patch('photos', 'ph0', { uploaded: true }); await db.unlink(); })]]) {
      await f(); const b = await back(), w = await whole(); ok(`1i ${what}: a fresh copy, and the photo is whole`, !b.length && w[0] && w[1] && w[2] === 'image/jpeg', [b, w]); }
    const x = await A.get('photos', 'ph0'); ok('1i and each change was saved', x.caption === 'Damp' && x.roomId === null && !x.uploaded && pics(c) === 2, x);
    const said = await A.run(async (_, { db }) => { const f = Blob.prototype.arrayBuffer; Blob.prototype.arrayBuffer = () => Promise.reject(new DOMException('gone', 'NotFoundError')); try { await db.update('photos', 'ph0', x => ({ ...x, caption: 'Other' })); return 'saved'; } catch (e) { return e.message; } finally { Blob.prototype.arrayBuffer = f; } });
    ok('1i a photo that can\'t be read: said, and nothing is changed', /can't be read just now, so nothing was changed/.test(said) && (await A.get('photos', 'ph0')).caption === 'Damp' && (await whole())[0], said); await A.ctx.close();
  });
  await part('1h part of the answer missing, or the question refused', async () => {
    const { c, A, end } = await pair(3, false); await age(A, 31); const J = b => ({ status: 200, contentType: 'application/json', body: JSON.stringify(b) }), P = (l, w = 'p1') => l.map(i => ({ store: 'photos', id: 'ph' + i, deleted: true, ...(w === undefined ? {} : { with: w }) })), left = async () => [pics(c), (await A.get('settings', 'fileTrash')).items.length];
    const ask = async (photos, house) => { let n = 0; const h = r => { const u = decodeURIComponent(r.request().url()); if (r.request().method() !== 'GET' || !/id=in\./.test(u)) return r.fallback(); n++; const f = /store=eq\.properties/.test(u) ? house : photos; return f ? r.fulfill(f) : r.fallback(); }; await A.ctx.route(/ps_records/, h); await A.sync(); await A.ctx.unroute(/ps_records/, h); return n; };
    for (const [what, a, b] of [['the question is refused (400)', { status: 400, contentType: 'application/json', body: '{"code":"PGRST100"}' }], ['no row for the house', null, J([])], ['the question about the house is refused', null, { status: 400, contentType: 'application/json', body: '{}' }], ['the house without saying if it is deleted', null, J([{ store: 'properties', id: 'p1' }])], ['photos that don\'t say which house they went with', J(P([0, 1, 2]).map(({ with: _, ...r }) => r))], ['the house is alive', null, J([{ store: 'properties', id: 'p1', deleted: false }])], ['no rows at all', J([])]]) {
      const n = await ask(a, b), l = await left(); ok(`1h ${what}: nothing deleted, and the list is kept`, n > 0 && l[0] === 6 && l[1] === 3, [n, l]); }
    await ask(J(P([0, 2]))); let l = await left(); ok('1h one photo left out of an answer about the others: only its files stay', l[0] === 2 && l[1] === 1 && c.files.has('u-dan/ph1.jpg'), [l, [...c.files.keys()]]);
    await ask(); l = await left(); ok('1h asked again, and told it is deleted with its house: it goes', l[0] === 0 && l[1] === 0, l); await end();
  });

  await part('2 a damaged photo does not stop a restore', async () => {
    const A = await app(), pg = A.pg, F = n => path.join(tmp, n);
    await A.put('properties', prop()); await A.put('rooms', room()); for (let i = 0; i < 12; i++) await A.photo({ id: 'pb' + d2(i), propertyId: 'p1', roomId: 'r1' });
    await A.open('settings', '#exp'); await pg.click('#exp'); await pg.waitForSelector('#shareb'); const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#shareb')]);
    const lines = fs.readFileSync(await dl.path(), 'utf8').split('\n'), at = i => lines.findIndex(l => l.includes(`"id":"pb${d2(i)}"`));
    const hurt = (k, i) => { const L = [...lines], o = JSON.parse(L[at(i)]); o.r[k] = o.r[k].slice(0, 60) + '!' + o.r[k].slice(61); L[at(i)] = JSON.stringify(o); return L; };
    const go = async (name, L) => { fs.writeFileSync(F(name), L.join('\n')); const B = await app('B'); await B.restore(F(name), '#rsmiss'); await B.pg.waitForFunction(() => location.hash === '#/'); await B.until(async () => (await B.all('photos')).length >= 11, 4000); return B; };
    let B = await go('one.json', hurt('blob', 4)); await B.until(() => B.dialogs.length, 4000);
    ok('2 one damaged photo of 12: the other 11 come back', await cnt(B) === 11, [await cnt(B), B.dialogs]);
    ok('2 and it says so: 11 photos restored, 1 item skipped as damaged, no "Restore failed"', B.dialogs.some(d => /Restored 11 photos/.test(d) && /1 item was skipped/.test(d) && /damaged/.test(d)) && !B.dialogs.some(d => /Restore failed|stops short/.test(d)), B.dialogs);
    await B.restore(F('one.json'), '#rsmiss'); await B.pg.waitForFunction(() => location.hash === '#/'); ok('2 a second run adds nothing twice', await cnt(B) === 11 && (await B.all('rooms')).length === 1, await cnt(B)); await B.ctx.close();
    B = await go('thumb.json', hurt('thumb', 4)); const p4 = await B.until(() => B.run(async (_, { db }) => { const x = await db.get('photos', 'pb04'); return x && [x.blob instanceof Blob, x.thumb instanceof Blob]; }));
    ok('2 a damaged thumbnail alone keeps the photo, with a new thumbnail', await cnt(B) === 12 && p4 && p4[0] && p4[1] && !B.dialogs.length, [await cnt(B), p4, B.dialogs]); await B.ctx.close();
    { const L = [...lines], i = at(11); L[i] = L[i].slice(0, 80); B = await go('last.json', L); await B.until(() => B.dialogs.length, 4000); ok('2 the last record cut in half: 11 back, counted once, not called a file that stops short', await cnt(B) === 11 && B.dialogs.length === 1 && /1 item was skipped/.test(B.dialogs[0]), B.dialogs); await B.ctx.close(); }
    { // the phone fills up at the sixth photo
      fs.writeFileSync(F('full.json'), lines.join('\n')); B = await app('B', { init: () => { let n = 0; const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (o, ...a) { if (this.name === 'photos' && localStorage.getItem('test-room') !== '1' && ++n > 5) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return put.call(this, o, ...a); }; } });
      await B.restore(F('full.json'), '#rsmiss'); await B.until(() => B.dialogs.length); const say = B.dialogs.join(' ');
      ok('2 a full phone says what came back and how to carry on', /ran out of space/.test(say) && /Restored 5 photos and 2 other items/.test(say) && /Add only what's missing/.test(say), say);
      await B.pg.evaluate(() => localStorage.setItem('test-room', '1')); /* kept through a reload: WebKit loads the page afresh when goto is given the address it is already on, and the stand-in for a full phone started again at five photos (10 of 12 back) */ await B.pg.click('[href="#/settings"]').catch(() => {}); await B.pg.goto(U0 + '#/settings'); await B.pg.waitForSelector('#imp'); const [fc] = await Promise.all([B.pg.waitForEvent('filechooser'), B.pg.click('#imp')]); await fc.setFiles(F('full.json')); await B.pg.click('#rsmiss');
      await B.until(async () => await cnt(B) === 12); ok('2 and the same file carries on once there is room', await cnt(B) === 12, await cnt(B)); await B.ctx.close(); }
    await A.ctx.close();
  });

  // ---------- Group 2: wrong money ----------
  const SWAP = o => prop({ status: 'works', price: 95000, budget: 22000, builders: [{ id: 'old', name: 'Old Co', lump: 18000 }, { id: 'new', name: 'New Co', lump: 15000 }], contractor: 'new', payments: [{ id: 'y1', date: day(-20), amount: 8000, desc: 'Stage 1', builderId: 'old' }], ...o, deal: { gdv: 150000, rent: 900, ...o?.deal } });
  const RC = o => ({ id: 'rc1', propertyId: 'p1', date: day(-10), amount: 1200, desc: 'Materials', cat: 'materials', created: '2026-01-05T00:00:00.000Z', ...o });
  const line = o => ({ id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'All works', unit: 'item', qty: 1, rate: 20000, qtyMode: 'manual', status: 'planned', created: '2026-01-02T00:00:00.000Z', ...o });
  const bigOf = A => A.text('#wbudget > span'), headOf = A => A.text('#wbudget .bline[data-bl=head]'), dealWorks = async A => { await A.open('p/p1/deal', '#dealout'); await A.openAll(); return A.pg.locator('[data-d=worksSource] option:checked').innerText(); };
  await part('3a one works figure after a change of builder', async () => {
    const A = await app(); await A.put('properties', SWAP()); await A.put('rooms', room()); await A.put('works', line({ rate: 14000 })); await A.put('receipts', RC());
    const got = {}; for (const t of ['works', 'overview', 'costs']) { await A.open('p/p1/' + t, '#wbudget'); got[t] = [await bigOf(A), await headOf(A).catch(() => ''), await A.text('#tab')]; }
    // 15,000 + 10% + 8,000 paid to Old Co
    ok('3a Works, Overview and Costs all show £24,500', Object.values(got).every(g => g[0] === '£24,500'), Object.values(got).map(g => g[0]));
    ok('3a all three say £2,500 over the £22,000 budget, and none says under', Object.values(got).every(g => g[1] === '£2,500 over the £22,000 budget.' && !/under the £22,000|under budget/.test(g[2])), Object.values(got).map(g => g[1]));
    ok('3a the headline says what it is', /contract with 10% contingency, plus £8,000 paid to Old Co/.test(got.works[2]), got.works[2].slice(0, 300));
    ok('3a Costs folds the other lines under "How we got here"', await (async () => { await A.open('p/p1/costs', '#wbudget'); return A.pg.locator('#wbudget details.bhow:not([open])').count(); })() === 1);
    const d = await dealWorks(A); ok('3a Deal uses £24,500 too', /£24,500/.test(d), d);
    await A.open('p/p1/print/refi'); ok('3a and the refinance pack', /Works figure in the deal summary .{0,90}£24,500/.test(await A.text()), (await A.text()).match(/Works budget and forecast.{0,400}/)?.[0]);
    ok('3a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('3b the demo says one thing at the top and the bottom of Works', async () => {
    const A = await app(), id = await A.demo(); await A.open(`p/${id}/works`, '#wbudget'); const tile = await bigOf(A), head = await headOf(A), bar = await A.all$('.wbar');
    ok('3b the bar shows the tile\'s figure', bar.includes(tile), [tile, bar]); const w = /over/.test(head) ? 'over' : 'under', by = head.match(/£[\d,]+/)[0];
    ok('3b with the same verdict and amount', new RegExp(`${w} budget by ${by}`).test(bar) && !new RegExp(w === 'over' ? 'under budget' : 'over budget').test(bar), [head, bar]); await A.ctx.close();
  });
  await part('3c a finished job shows what it cost', async () => {
    const A = await app(), done = o => SWAP({ contract: { stages: [], retentionPct: 0, pcDate: day(-3) }, payments: [{ id: 'y1', date: day(-20), amount: 15000, desc: 'All', builderId: 'new' }], ...o }); await A.put('rooms', room()); await A.put('works', line({ rate: 14000, status: 'done' })); await A.put('receipts', RC());
    for (const [n, o] of [['completion dated', {}], ['let', { status: 'let', contract: undefined }]]) { await A.put('properties', done(o)); for (const t of ['works', 'costs']) { await A.open('p/p1/' + t, '#wbudget'); const x = await A.text('#wbudget'); ok(`3c ${n}, ${t}: £16,200 paid, no contingency`, await bigOf(A) === '£16,200' && /what the works cost/.test(x) && !/contingency/.test(x), x); }
      const d = await dealWorks(A); ok(`3c ${n}: Deal uses it too`, /£16,200/.test(d), d); }
    await A.put('properties', done({ contract: { stages: [], retentionPct: 0, pcDate: day(9) } })); await A.open('p/p1/works', '#wbudget'); ok('3c a completion date still to come is not finished', /10% contingency/.test(await A.text('#wbudget')) && await bigOf(A) === '£16,500', await A.text('#wbudget')); await A.ctx.close();
  });
  await part('3d the verdict follows, and other cases', async () => {
    const A = await app(), go = async (o, sel = '#dealout') => { await A.put('properties', SWAP(o)); await A.open('p/p1/deal', sel); return A.text('.vbadge'); }; await A.put('rooms', room()); await A.put('works', line({ rate: 14000 }));
    // money left in is judged against a target between the two figures: £16,500 of works meets it, £24,500 doesn't
    await A.put('properties', SWAP({ payments: [] })); await A.open('p/p1/deal', '#dealout'); const lt = gbpAll(await A.text('#dealout')); 
    const tgt = lt[0] + 2000;
    const a = await go({ payments: [], deal: { target: tgt, minNet: 0 } }), b = await go({ deal: { target: tgt, minNet: 0 } }); ok('3d a deal that said GO on £16,500 says MAYBE once £8,000 to the last builder counts', a === 'GO' && b === 'MAYBE', [a, b, lt.slice(0, 6)]);
    const fig = async (o, rc) => { await A.put('properties', SWAP(o)); await A.open('p/p1/works', '#wbudget'); return [await bigOf(A), await A.text('#wbudget')]; };
    let x = await fig({ builders: [{ id: 'o1', name: 'One', lump: 9000 }, { id: 'old', name: 'Old Co', lump: 18000 }, { id: 'new', name: 'New Co', lump: 15000 }], payments: [{ id: 'y1', date: day(-20), amount: 8000, builderId: 'old' }, { id: 'y2', date: day(-40), amount: 1000, builderId: 'o1' }, { id: 'y3', date: day(9), amount: 700, builderId: 'old' }] });
    ok('3d three builders in a row: both earlier ones count, a payment dated ahead to one doesn\'t', x[0] === '£25,500' && /£9,000 paid to/.test(x[1]) && /One/.test(x[1]) && /Old Co/.test(x[1]), x);
    x = await fig({ budget: '' }); ok('3d no budget typed: the figure, and no verdict', x[0] === '£24,500' && !/budget/.test(x[1]), x);
    await A.put('receipts', RC({ amount: 5000 })); x = await fig(); ok('3d never less than spent plus still owed: 8,000 + 5,000 + 15,000', x[0] === '£28,000' && /spent so far, plus what is still owed/.test(x[1]), x);
    await A.put('settings', { id: 'prefs', values: { contingency: 0 } }); await A.put('receipts', RC()); x = await fig(); ok('3d contingency 0%', x[0] === '£24,200' && !/contingency/.test(x[1].replace(/How we got here.*/, '')), x); await A.put('settings', { id: 'prefs', values: { contingency: 10 } });
    await go({ deal: { worksSource: 'manual', worksManual: 17000 } }, '#contractlow'); const c = await A.text('#contractlow'); ok('3d a typed works figure stands, and the warning counts everything agreed and spent', /come to £24,200; this deal uses your £17,000/.test(c) && /£24,500 with contingency/.test(c), c);
    await A.ctx.close();
  });
  await part('3e a saved scenario does not move', async () => {
    const A = await app(); await A.put('rooms', room()); await A.put('works', line({ rate: 14000 }));
    const scen = { id: 's1', name: 'Before', saved: day(-9), price: 95000, asking: '', deal: { gdv: 150000, rent: 900, target: 60000, minNet: 0 }, works: 16500, worksIs: "builder's price with contingency", prefsDeal: {}, refi: null, tenancy: null, actuals: {} };
    await A.put('properties', SWAP({ scenarios: [scen], owned: true })); await A.open('p/p1/deal', '#dealout'); await A.openAll(); const r = await A.text('[data-sid=s1]');
    ok('3e saved on £16,500: still £16,500 and still GO', /works £16,500/.test(r) && /\bGO\b/.test(r), r); ok('3e and nothing written to it', JSON.stringify((await A.prop()).scenarios) === JSON.stringify([scen])); await A.ctx.close();
  });

  // the contract of £39,030 with £2,530 agreed after three stages were paid (surveyor H1), without the demo: 0% materials first, then 20/20/23/12/25
  const ST = [['m', 'Materials ordered (against supplier invoices)', 0, 'none'], ['a', 'Strip-out complete', 20, 'strip'], ['b', 'First fix complete', 25, 'first'], ['c', 'Plastered', 28, 'plaster'], ['d', 'Second fix complete', 14, 'second'], ['e', 'Practical completion', 13, 'end']];
  const JOB = o => prop({ status: 'works', price: 95000, builders: [{ id: 'b1', name: 'Bob', lump: 36500 }], contractor: 'b1', ...o, contract: { retentionPct: 5, retentionMonths: 6, stages: ST.map(([id, name, pct, upTo]) => ({ id, name, pct, upTo })), ...o?.contract } });
  const paidJob = (ids, o = {}) => { const st = ST.map(([id, name, pct, upTo]) => ({ id, name, pct, upTo, ...(ids.includes(id) ? { payId: 'p' + id } : {}) })); return JOB({ payments: ids.map((id, i) => ({ id: 'p' + id, date: day(-20 + i), amount: Math.round(36500 * ST.find(x => x[0] === id)[2] / 100), desc: id, builderId: 'b1', stageId: id })), ...o, contract: { stages: st, ...o.contract } }); };
  const EXTRA = (amount = 2530, x = {}) => ({ variations: [{ id: 'v1', desc: 'Extra', amount, status: 'agreed', date: day(-1), ...x }] });
  // what the Builders tab shows: stage id to its amount, and the next payment
  const stages = async A => { await A.open('p/p1/builders', '#ctr'); await A.openAll(); return A.pg.evaluate(() => { const n = t => +t.replace(/[^\d.-]/g, '') || 0; return { rows: Object.fromEntries([...document.querySelectorAll('#ctr [data-st]')].map(e => [e.dataset.st, n(e.querySelector('.stage-row b').textContent)])), text: Object.fromEntries([...document.querySelectorAll('#ctr [data-st]')].map(e => [e.dataset.st, e.textContent.replace(/\s+/g, ' ')])), next: n(document.querySelector('#tab .stat:nth-child(2) span')?.textContent || ''), stats: [...document.querySelectorAll('#tab .stats .stat')].map(e => e.innerText.replace(/\s+/g, ' ')) }; }); };
  const nextOf = s => gbpAll(s.stats.find(x => /next payment/.test(x)) || '')[0], total = (s, ret) => Object.values(s.rows).reduce((t, x) => t + x, 0) + ret;
  await part('4a an extra agreed after stages are paid is in the next payment', async () => {
    const A = await app(); await A.put('rooms', room()); await A.put('properties', paidJob(['a', 'b', 'c'], { contract: EXTRA() })); let s = await stages(A);
    // sum 39,030, retention 1,952. Paid 26,645. d: 14% = 5,464 plus the 1,847 the three paid stages fell short by
    ok('4a the next payment is £7,311, not £5,464', nextOf(s) === 7311 && s.rows.d === 7311, [s.rows, s.stats]); ok('4a and it says why', /plus £1,847 not covered by the stages already paid/.test(s.text.d), s.text.d);
    ok('4a paid, due and retention add up to the £39,030 contract', total(s, 1952) === 39030, [s.rows, total(s, 1952)]); ok('4a the optional materials stage shows £0 and nothing else', s.rows.m === 0 && !/not covered|Mark/.test(s.text.m) && /Optional/.test(s.text.m), s.text.m);
    await A.open('p/p1/print/contract'); const t = await A.text('#stagest'); ok('4a the agreement agrees: £7,311, and no money left out of the stages', /£7,311/.test(t) && !/Not in a stage/.test(t), t);
    const mid = JSON.parse(JSON.stringify(paidJob(['a', 'b'], { contract: EXTRA() }))); mid.contract.stages.splice(3, 0, mid.contract.stages.shift()); await A.put('properties', mid); s = await stages(A);
    ok('4a the 0% stage in the middle of the list: the next real stage still carries it', total(s, 1952) === 39030 && s.rows.m === 0 && /not covered by the stages/.test(s.text.c), s);
    const end = JSON.parse(JSON.stringify(paidJob(['a']))); end.contract.stages.push(end.contract.stages.shift()); await A.put('properties', end); s = await stages(A); ok('4a the 0% stage last: retention still comes off the last real stage', total(s, 1825) === 36500 && s.rows.e === 4745 - 1825, s.rows);
    await A.put('properties', paidJob(['a', 'b', 'c'], { contract: EXTRA(-2000) })); s = await stages(A); ok('4a an omission comes off the next payment', total(s, 1725) === 34500 && nextOf(s) < 4830, s.rows);
    const mp = JSON.parse(JSON.stringify(paidJob(['a', 'b'], { contract: EXTRA() }))); mp.payments.push({ id: 'pm', date: day(-2), amount: 1500, desc: 'Kitchen units', builderId: 'b1', stageId: 'm' }); mp.contract.stages[0].payId = 'pm'; await A.put('properties', mp); s = await stages(A); ok('4a a 0% stage that has been paid counts once', total(s, 1952) === 39030 && s.rows.m === 1500, s.rows);
    await A.put('properties', paidJob(['a', 'b', 'c', 'd', 'e'], { contract: EXTRA() })); s = await stages(A); ok('4a every stage paid, then an extra: the "still to pay" line, and no stage offers it', s.stats.some(x => /still to pay/.test(x)) && s.rows.m === 0, s.stats);
    const amt = JOB({ contract: { stages: [{ id: 'x', name: 'Start', amount: 10000 }, { id: 'y', name: 'End', amount: 26500 }], ...EXTRA() } }); await A.put('properties', amt); await A.open('p/p1/print/contract'); const at = await A.text('#stagest'); ok('4a stages typed as amounts keep their amounts, and the extra has its own line', /£10,000/.test(at) && /Not in a stage yet To be agreed £2,530/.test(at), at);
    const rel = paidJob(['a', 'b', 'c', 'd', 'e'], { contract: { pcDate: day(-1) } }); rel.payments.find(x => x.id === 'pe').amount = 2920; rel.payments.push({ id: 'pr', date: day(0), amount: 1825, desc: 'Retention released', builderId: 'b1' }); rel.contract.retPayId = 'pr'; await A.put('properties', rel); await A.open('p/p1/builders', '#ctr'); const rt = await A.text('#tab'); ok('4a retention already released: nothing more to pay', /all stages paid/.test(rt) && /£36,500 of £36,500/.test(rt), rt.slice(0, 900));
    ok('4a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('4b the pay warning and the valuation follow the agreement', async () => {
    const A = await app(), pg = A.pg; await A.put('rooms', room()); const W = [['strip', 3000], ['rewire', 3000], ['paint', 4000]];
    const put = async (prog, o = {}) => { for (const [i, [key, p]] of W.entries()) await A.put('works', line({ id: 'w' + i, key, rate: p, status: prog[i] === 100 ? 'done' : 'planned', prog: prog[i] }));
      await A.put('properties', prop({ status: 'works', price: 95000, builders: [{ id: 'b1', name: 'Bob', lines: Object.fromEntries(W.map(([, p], i) => ['w' + i, { p }])) }], contractor: 'b1', ...o, contract: { retentionPct: 5, retentionMonths: 6, stages: [{ id: 's1', name: 'Strip-out complete', upTo: 'strip', pct: 30 }, { id: 's2', name: 'First fix complete', upTo: 'first', pct: 30 }, { id: 's3', name: 'Practical completion', upTo: 'end', pct: 40 }], ...o.contract } })); };
    const pay = async id => { await A.open('p/p1/builders', '#ctr'); await A.openAll(); A.dialogs.length = 0; const n = (await A.prop()).payments?.length || 0; await pg.click(`[data-spay=${id}]`); await A.until(async () => A.dialogs.length || ((await A.prop()).payments?.length || 0) > n); return ((await A.prop()).payments?.length || 0) - n; };
    await put([100, 0, 0]); ok('4b strip-out all done and paid at its £3,000: no warning', await pay('s1') === 1 && !A.dialogs.length, A.dialogs);
    await put([100, 0, 0]); await A.open('p/p1/print/valuation', '#valsum'); let v = await A.text('#valsum'); ok('4b the valuation says the same £3,000 is due, with no retention held yet', /Due on this valuation £3,000/.test(v) && /held from the last stage only\) £0/.test(v), v);
    await put([100, 100, 100]); await A.open('p/p1/print/valuation', '#valsum'); v = await A.text('#valsum'); ok('4b all done: £500 retention is held, £9,500 due', /−£500/.test(v) && /Due on this valuation £9,500/.test(v), v);
    await put([100, 50, 0], { payments: [{ id: 'p1', date: day(-3), amount: 3000, desc: 's1', builderId: 'b1', stageId: 's1' }], contract: { stages: [{ id: 's1', name: 'Strip-out complete', upTo: 'strip', pct: 30, payId: 'p1' }, { id: 's2', name: 'First fix complete', upTo: 'first', pct: 30 }, { id: 's3', name: 'Practical completion', upTo: 'end', pct: 40 }] } });
    A.yes = false; ok('4b half the first fix done: paying all of it asks, with the real shortfall of £1,500', await pay('s2') === 0 && A.dialogs.some(d => /Pay more than the work done\?/.test(d) && /£1,500 more than the work done/.test(d)) && !A.dialogs.some(d => /after retention/.test(d)), A.dialogs); await A.ctx.close();
  });
  await part('4c the demo, from the schedule', async () => {
    const A = await app(), pg = A.pg, id = await A.demo(); await A.open(`p/${id}/builders`); await A.openAll(); await pg.click('#stsched'); await A.until(async () => (await A.prop(id)).contract?.stages?.length); const p = await A.prop(id);
    const sum = 36500; p.payments = []; for (const st of p.contract.stages.filter(s => s.pct > 0).slice(0, 3)) { p.payments.push({ id: 'pp' + st.id, date: day(-5), amount: Math.round(sum * st.pct / 100), desc: st.name, builderId: p.contractor, stageId: st.id }); st.payId = 'pp' + st.id; } p.contract.variations = EXTRA().variations; await A.put('properties', p);
    await A.open(`p/${id}/print/contract`); const t = await A.text('#stagest'); ok('4c the demo with £2,530 agreed after three stages: every pound is in a stage', !/Not in a stage/.test(t) && /£39,030/.test(t), t); await A.ctx.close();
  });

  await part('5 the new mortgage will not repay the bridge', async () => {
    const A = await app(); await A.put('rooms', room()); await A.put('rooms', room({ id: 'r2', propertyId: 'p2' }));
    // bought on a bridge at £150,000 (£112,500 lent), and a rent of £500 that holds the new mortgage down
    const S = o => prop({ status: 'bought', price: 150000, ...o, deal: { gdv: 180000, rent: 500, bridgeLtv: 75, worksSource: 'manual', worksManual: 10000, bridgeWorks: 0, ...o?.deal } });
    await A.put('properties', S()); await A.open('p/p1/deal', '#dealout'); const has = await A.pg.locator('#refishort').count(), t = has ? await A.text('#refishort') : ''; const [gap, need] = gbpAll(t);
    const ln = await A.pg.locator('#dealwork').evaluate(e => e.textContent.replace(/\s+/g, ' ')); ok('5 Deal says in red how much less the new mortgage is, and what must be found', has === 1 && /The new mortgage is £[\d,]+ less than the bridge\. You'd need about £[\d,]+ more on the day \(the gap, interest and costs\)\./.test(t) && gap === 37966 && need > gap, [t, ln.slice(0, 500)]);
    await A.put('properties', S({ id: 'p2', address: '2 Good Road', price: 80000, deal: { gdv: 180000, rent: 1400 } })); await A.folio('#pfnow'); let f = await A.text('#pfnow'); const back = await A.pg.locator('[data-refi=back]').count() ? gbpAll(await A.text('[data-refi=back]'))[0] : 0, find = await A.pg.locator('[data-refi=find]').count() ? gbpAll(await A.text('[data-refi=find]'))[0] : 0;
    ok('5 Portfolio: what comes back and what must be found are two figures, never netted', back > 0 && find === need && /back at refinance/.test(f) && /to find at refinance/.test(f), [f, need]);
    await A.open('p/p2/deal', '#dealout'); ok('5 a refinance that gives money back has no red line', await A.pg.locator('#refishort').count() === 0);
    await A.put('properties', S({ deal: { gdv: '' } })); await A.open('p/p1/deal', '#dealout'); ok('5 no end value yet: no line', await A.pg.locator('#refishort').count() === 0);
    await A.put('properties', S({ refi: { loan: 74534, valuation: 180000, date: day(-2) } })); await A.open('p/p1/deal', '#dealout'); ok('5 a refinance already recorded: no line about one to come', await A.pg.locator('#refishort').count() === 0);
    ok('5 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('6a England or Wales: asked, not guessed', async () => {
    const A = await app(), pg = A.pg, q = () => pg.locator('#countryq').count(); await A.put('rooms', room()); const CH = o => prop({ status: 'bought', price: 220000, postcode: 'CH7 1AA', deal: { gdv: 260000, rent: 1200, fund: 'btl' }, ...o });
    const tax = async () => { await A.open('p/p1/deal', '#dealf'); return [await A.pg.locator('#taxname').evaluate(e => e.textContent), await A.pg.locator('#sdltauto').evaluate(e => e.textContent)]; };
    await A.put('properties', CH()); let x = await tax(); ok('6a a saved CH7 house keeps its SDLT (£12,900), and Deal asks', x[0] === 'SDLT' && x[1] === '£12,900' && await q() === 1 && /Is this house in Wales or England\? It changes the tax and the letting rules\./.test(await A.text('#countryq')), x);
    ok('6a opening it changes nothing', (await A.prop()).deal.wales === undefined);
    await A.open('p/p1/let', '#tenf'); ok('6a Tenancy asks too, with England\'s list until then', await q() === 1 && await pg.locator('#walesnote').count() === 0);
    await A.open('p/p1/edit', 'form [name=postcode]'); ok('6a and Edit property', await pg.locator('#countryhint').isVisible() && await pg.locator('[name=country]').inputValue() === '');
    await pg.selectOption('[name=country]', 'wales'); await pg.click('form .btn.primary.big'); await A.until(async () => (await A.prop()).deal.wales === true); ok('6a the answer is kept where the tick has always been, and the rest of the deal stays', (d => d.wales === true && d.gdv === 260000 && d.fund === 'btl')((await A.prop()).deal), (await A.prop()).deal);
    x = await tax(); ok('6a Wales: LTT of £12,400, and no more question', x[0] === 'LTT' && x[1] === '£12,400' && await q() === 0, x); await A.open('p/p1/let', '#tenf'); ok('6a Tenancy shows the Welsh list', await pg.locator('#walesnote').count() === 1 && await q() === 0);
    await A.put('properties', CH()); await A.open('p/p1/deal', '#countryq'); await pg.click('[data-country=england]'); await pg.waitForSelector('#countryq', { state: 'detached' }); ok('6a answered England in one tap', (await A.prop()).deal.wales === false);
    ok('6a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('6b which postcodes ask', async () => {
    const A = await app(), pg = A.pg; await A.open('new', 'form [name=postcode]'); const asks = async pc => { await pg.fill('[name=postcode]', pc); return pg.locator('#countryhint').isVisible(); };
    const yes = ['CH5 1AA', 'CH8 7AA', 'SY15 6AA', 'SY25 6AA', 'SY16 1AA', 'CH1 4AA', 'CH4 8AA', 'SY10 7AA', 'SY13 3AA', 'SY14 7AA', 'SY21 7AA', 'SY22 6AA', 'HR2 0AA', 'HR3 5AA', 'HR5 3AA', 'NP16 5AA', 'NP25 3AA', 'LD7 1AA', 'LD8 2AA', 'LL13 0AA', 'LL14 5AA', 'GL16 8AA', 'ch7 1aa', 'CH71AA', '  ch7  ', 'SY23'], no = ['', 'L13 8BP', 'CH2 1AA', 'CH41 1AA', 'CH65 1AA', 'SY1 1AA', 'SY2 5AA', 'HR1 1AA', 'HR4 9AA', 'CF10 1AA', 'LL30 1AA', 'SA1 1AA', 'NP20 1AA', 'LD1 5AA', 'GL1 1AA', 'M1 1AA'];
    const bad = []; for (const p of yes) if (!await asks(p)) bad.push(p); for (const p of no) if (await asks(p)) bad.push('not ' + p); ok(`6b ${yes.length} border and Welsh districts ask, ${no.length} others don't, however they are typed`, !bad.length, bad);
    await pg.fill('[name=address]', '3 Border Row'); await pg.fill('[name=postcode]', 'sy21 7aa'); await pg.selectOption('[name=country]', 'wales'); ok('6b answering hides the question', !await pg.locator('#countryhint').isVisible()); await pg.click('form .btn.primary.big'); const p = await A.until(async () => (await A.all('properties'))[0]); ok('6b a new house keeps the answer', p.deal?.wales === true, p.deal); await A.ctx.close();
  });
  await part('6c after answering', async () => {
    const A = await app(), pg = A.pg, q = async () => { await A.open('p/p1/deal', '#dealf'); return pg.locator('#countryq').count(); }; await A.put('rooms', room());
    const move = async pc => { await A.open('p/p1/edit', 'form [name=postcode]'); await pg.fill('[name=postcode]', pc); await pg.click('form .btn.primary.big'); await A.until(async () => (await A.prop()).postcode === pc); };
    await A.put('properties', prop({ postcode: 'CH7 1AA', deal: { wales: true, gdv: 150000 } })); ok('6c a house answered with the v57 tick is not asked', await q() === 0); // no letters stored with it
    await move('CH5 2AB'); ok('6c another postcode with the same letters: still not asked', await q() === 0 && (await A.prop()).deal.wales === true);
    await move('L13 8BP'); ok('6c other letters that say something else: asked again, the answer kept until then', await q() === 1 && (await A.prop()).deal.wales === true);
    await A.open('p/p1/edit', 'form [name=postcode]'); ok('6c Edit property asks again as well', await pg.locator('#countryhint').isVisible()); await A.open('p/p1/deal', '#countryq'); await pg.click('[data-country=england]'); await pg.waitForSelector('#countryq', { state: 'detached' });
    await move('M1 1AA'); ok('6c moved again to letters that agree with the answer: not asked', await q() === 0);
    await A.put('properties', prop({ postcode: 'SY21 7AA', price: 100000, deal: { wales: true, walesPc: 'SY', gdv: 150000, rent: 700 }, scenarios: [{ id: 's1', name: 'Old', saved: day(-9), price: 90000, asking: '', deal: { gdv: 140000, rent: 650 }, works: 5000, prefsDeal: {} }] }));
    await A.open('p/p1/deal', '#dealf'); await A.openAll(); await pg.click('[data-suse=s1]'); await A.until(async () => +(await A.prop()).price === 90000); ok('6c using a scenario saved before the answer keeps the answer', (await A.prop()).deal.wales === true && +(await A.prop()).deal.gdv === 140000, (await A.prop()).deal); await A.ctx.close();
  });
  await part('7a fund why', async () => {
    const A = await app(); // nothing surveyed: the cash deal is held at MAYBE, and so would the bridge be
    const P = o => prop({ status: 'viewing', price: 60000, ...o, deal: { fund: 'cash', gdv: 130000, rent: 900, worksSource: 'manual', worksManual: 10000, target: 40000, minNet: 50, minRoi: 5, ...o?.deal } }); await A.put('properties', P()); await A.open('p/p1/deal', '#dealout'); let v = await A.text('.vbadge');
    ok('7a an unsurveyed cash deal no longer says "on a bridge… GO"', v === 'MAYBE' && await A.pg.locator('#fundwhy').count() === 0, [v, await A.pg.locator('#fundwhy').allInnerTexts()]);
    await A.put('properties', P({ deal: { target: 0, minNet: 5000 } })); await A.open('p/p1/deal', '#dealout'); ok('7a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('7b a house still in works counts at today\'s value', async () => {
    const A = await app(); await A.put('rooms', room());
    const H = o => prop({ status: 'works', price: 60000, ...o, deal: { fund: 'cash', gdv: 95000, rent: 700, ...o?.deal } }); const worth = async o => { await A.put('properties', H(o)); await A.folio('#pftot'); return A.text('#pftot'); };
    let t = await worth(); ok('7b cash house bought at £60,000, end value £95,000: counts as £60,000', /£60,000/.test(t) && !/£95,000/.test(t.replace(/after the works.*/i, '')), t.slice(0, 500));
    await A.open('p/p1/deal', '#dealf'); await A.openAll(); ok('7b "Value today" can be typed for a cash house', await A.pg.locator('#vnow').count() === 1 && /Until the works are finished/.test(await A.all$('#vnowbox')));
    t = await worth({ valueNow: 72000 }); ok('7b and is used', /£72,000/.test(t), t.slice(0, 300)); t = await worth({ deal: { fund: 'btl' } }); ok('7b a mortgage from day one the same', /£60,000/.test(t) && !/£95,000/.test(t.replace(/after the works.*/i, '')), t.slice(0, 300));
    t = await worth({ status: 'let' }); ok('7b once let, the end value', /£95,000/.test(t), t.slice(0, 300)); t = await worth({ status: 'bought', contract: { pcDate: day(-2) } }); ok('7b once the works are finished, the end value', /£95,000/.test(t), t.slice(0, 300)); t = await worth({ owned: true, status: 'works' }); ok('7b a house you already owned keeps the value typed for it', /£95,000/.test(t), t.slice(0, 300));
    await A.ctx.close();
  });
  await part('7c cash before refinance, on screen and in the spreadsheet', async () => {
    const A = await app(), pg = A.pg; await A.put('rooms', room()); await A.put('properties', prop({ status: 'bought', price: 80000, deal: { gdv: 180000, rent: 1400 } })); await A.folio('#pfnow'); const t = await A.text('#pfnow');
    ok('7c the tile says "cash this needs before refinance"', /£[\d,]+ cash this needs before refinance/i.test(t) && !/cash in now/i.test(t), t); await A.openAll();
    const [dl] = await Promise.all([pg.waitForEvent('download'), pg.locator('#pfcsv').click()]); const f = path.join(tmp, 'pf.csv'); await dl.saveAs(f); const L = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/), cells = l => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(x => x.replace(/,$/, '').replace(/^"|"$/g, '')), h = cells(L[0]), r = cells(L[1]), g = n => r[h.indexOf(n)];
    ok('7c and so does the spreadsheet, with what comes back', num0(g('Cash this needs before refinance £')) === gbpAll(t)[0] && g('Cash in now £') === '' && num0(g('Back at refinance £')) === gbpAll(t)[1] && g('To find at refinance £') === '', [h.slice(-9), r.slice(-9), t]); await A.ctx.close();
  });

  // ---------- Group 3: false evidence ----------
  const LET = (ten, inv, o = {}) => prop({ created: '2026-05-01T10:00:00.000Z', status: 'let', price: 90000, tenancy: ten, ...(inv ? { inv } : {}), ...o });
  const DEP = o => ({ tenants: 'Sam Obi', start: '2026-12-14', rent: 850, deposit: 980.76, scheme: 'DPS', depRef: 'R1', depReceived: '2026-12-10', depProtected: '2026-12-18', docs: {}, ...o }); // due by 8 Jan 2027
  const homeRows = async A => { await A.open('', 'main'); return A.pg.evaluate(() => [...document.querySelectorAll('.todo-row')].map(e => ({ t: e.innerText.replace(/\s+/g, ' '), bad: e.classList.contains('bad') })).filter(x => /deposit|prescribed/i.test(x.t))); };
  const docSet = async (A, k, f, v) => { const l = A.pg.locator(`[data-docrow=${k}] [data-f=${f}]`); await (f === 'how' ? l.selectOption(v) : l.fill(v)); await l.dispatchEvent('change'); };
  await part('8 prescribed information stays on the list until it is served', async () => {
    const A = await app('A', { at: '2027-02-01T10:00:00' }), pg = A.pg; await A.put('rooms', room()); await A.put('properties', LET(DEP())); let h = await homeRows(A);
    ok('8 on 1 Feb, Home has a red row: not recorded as served, and the deadline', h.length === 1 && h[0].bad && /Prescribed information not recorded as served/.test(h[0].t) && /deadline was 8 Jan 2027/.test(h[0].t), h);
    await A.open('p/p1/let', '#tenf'); let t = await A.text('#tab'); ok('8 Tenancy says so, with what England\'s tenant can claim', /Prescribed information not recorded as served\. The deadline was 8 Jan 2027/.test(t) && /one to three times the deposit/.test(t), t.slice(0, 700));
    await A.clock('2026-12-20T10:00:00'); h = await homeRows(A); ok('8 before the deadline it is amber, with the date', h.length === 1 && !h[0].bad && /still to serve/.test(h[0].t) && /8 Jan 2027/.test(h[0].t), h);
    await A.open('p/p1/let', '#tenf'); t = await A.text('#tab'); ok('8 and Tenancy: Deposit protected. Prescribed information still to serve by 8 Jan 2027', /Deposit protected\. Prescribed information still to serve by 8 Jan 2027/.test(t), t.slice(0, 500));
    await A.put('properties', LET(DEP({ docs: { pi: true }, docsAt: { pi: { date: '2026-12-20', how: 'email' } } }))); h = await homeRows(A); ok('8 served on time: the row goes', !h.length, h);
    await A.put('properties', LET(DEP({ docs: { pi: true } }))); await A.clock('2027-02-01T10:00:00'); h = await homeRows(A); ok('8 ticked with no date: amber, date not recorded', h.length === 1 && !h[0].bad && /no date/i.test(h[0].t), h);
    await A.put('properties', LET(DEP({ depReceived: '' }))); h = await homeRows(A); ok('8 no date received: amber, and it asks for the date', h.length === 1 && !h[0].bad && /received/.test(h[0].t), h);
    await A.put('properties', LET(DEP({ deposit: '' }))); h = await homeRows(A); ok('8 no deposit: nothing', !h.length, h);
    await A.put('properties', LET({ docs: {} }, null, { pastTen: [{ ...DEP(), id: 'o1', endedAt: '2027-01-20', deleteAfter: '2033-01-20' }] })); h = await homeRows(A); ok('8 a past tenancy is not chased', !h.length, h);
    await A.put('properties', LET(DEP(), null, { postcode: 'CF10 1AA' })); await A.open('p/p1/let', '#tenf'); t = await A.text('#tab'); ok('8 Wales: take advice, with no multiple', /Prescribed information not recorded as served/.test(t) && /may be able to claim compensation\. Take advice/.test(t) && !/three times/.test(t), t.slice(0, 700));
    ok('8 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('8b in the calendar until both are done', async () => {
    const A = await app('A', { at: '2026-12-20T10:00:00' }), pg = A.pg; await A.put('rooms', room()); const evs = async ten => { await A.put('properties', LET(ten, null, { viewDate: '2026-12-28' })); await A.open('p/p1/overview', '#tab'); await A.openAll(); const b = pg.locator('#ics'); const [dl] = await Promise.all([pg.waitForEvent('download'), b.click()]); const f = path.join(tmp, 'd' + Math.random().toString(36).slice(2) + '.ics'); await dl.saveAs(f); return fs.readFileSync(f, 'utf8').replace(/\r\n /g, '').split(/\r?\n/).filter(l => /^SUMMARY/.test(l) && /prescribed/i.test(l)); };
    let e = await evs(DEP()); ok('8b protected, not served: the last day is still in the calendar', e.length === 1 && /serve/.test(e[0]) && !/to protect the deposit/.test(e[0]), e); e = await evs(DEP({ docs: { pi: true }, docsAt: { pi: { date: '2026-12-19' } } })); ok('8b served: gone', !e.length, e); await A.ctx.close();
  });
  await part('9 which day the prescribed information was served', async () => {
    const A = await app('A', { at: '2027-02-10T10:00:00' }), pg = A.pg, pi = async () => ((await A.prop()).tenancy.docsAt || {}).pi, tick = async () => { await pg.click('[data-doc=pi]'); await pg.waitForSelector('#choose'); }; await A.put('rooms', room()); await A.put('properties', LET(DEP())); await A.open('p/p1/let', '#tenf');
    await tick(); const opts = await pg.locator('#choose button').allInnerTexts(); ok('9 ticking it asks the day: when protected, today, another day; none is the default', opts.length === 4 && /protected, 18 Dec 2026/.test(opts[0]) && /Today, 10 Feb 2027/.test(opts[1]) && /Another day/.test(opts[2]) && await pg.locator('#choose .primary').count() === 0, opts);
    ok('9 nothing is saved until a day is picked', !(await pi()) && !(await A.prop()).tenancy.docs.pi); await pg.click('#choose [data-choose=""]'); await pg.waitForSelector('#choose', { state: 'detached' }); ok('9 Cancel leaves it unticked', !await pg.locator('[data-doc=pi]').isChecked() && !(await pi()));
    await tick(); await pg.click('[data-choose=today]'); await A.until(pi); ok('9 today is saved as today, and reads as late', (await pi()).date === '2027-02-10' && !!await A.until(async () => /served late/.test(await A.text('#tab'))), await pi());
    await pg.click('[data-doc=pi]'); await A.until(async () => !(await A.prop()).tenancy.docs.pi); await A.still(); await tick(); ok('9 unticked and ticked again: it asks again, the old date doesn\'t come back', await pg.locator('#choose').count() === 1); await pg.click('[data-choose=prot]'); await A.until(pi); await A.still(); ok('9 the day it was protected, chosen: saved, and not asked about', (await pi()).date === '2026-12-18' && await pg.locator('#piask').count() === 0, await pi());
    await A.put('properties', LET(DEP({ depProtected: '' }))); await A.open('p/p1/let', '#tenf'); await tick(); const two = await pg.locator('#choose button').allInnerTexts(); ok('9 not protected yet: two days to choose from', two.length === 3 && !/protected/.test(two.join()), two); await pg.click('#choose [data-choose=""]');
    // as v57 saved it: the protection date, filled in without asking
    const old = LET(DEP({ docs: { pi: true }, docsAt: { pi: { date: '2026-12-18', how: 'email' } } })); await A.put('properties', old); await A.open('p/p1/let', '#tenf'); ok('9 a date v57 filled in: asked about once, and not changed', /This date was filled in by the app\. Is it the day you served it\?/.test(await A.text('#piask')) && (await pi()).date === '2026-12-18');
    await pg.click('#piask [data-pi=yes]'); await pg.waitForSelector('#piask', { state: 'detached' }); await A.open('p/p1/let', '#tenf'); ok('9 Yes: not asked again, same date', await pg.locator('#piask').count() === 0 && (await pi()).date === '2026-12-18' && (await pi()).how === 'email', await pi());
    await A.put('properties', old); await A.open('p/p1/let', '#tenf'); await pg.click('#piask [data-pi=no]'); await pg.waitForSelector('#choose'); await pg.click('[data-choose=today]'); await A.until(async () => (await pi()).date === '2027-02-10'); await A.still(); ok('9 Change asks which day', (await pi()).date === '2027-02-10' && await pg.locator('#piask').count() === 0);
    ok('9 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  const ITEMS = { r1: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean' }] }, LOCKED = '2026-12-14T12:00:00.000Z';
  const LOCK = (ten, x = {}) => ({ date: '2026-12-14', lockedAt: LOCKED, rooms: ITEMS, lock: { at: LOCKED, date: '2026-12-14', rooms: [{ id: 'r1', name: 'Front', items: ITEMS.r1 }], photos: [], ten: { tenants: ten.tenants, start: ten.start, deposit: ten.deposit }, rec: { 'd.gsc': 'Yes' }, ...x } });
  const GAS = o => DEP({ docs: { gsc: true, pi: true }, docsAt: { gsc: { date: '2026-12-20', how: 'email' }, pi: { date: '2026-12-19', how: 'email' } }, ...o });
  const given = async (A, k) => { await A.open('p/p1/print/inventory', '#invten'); return A.text(`[data-given=${k}]`); };
  await part('10a "given on" is sealed with the lock', async () => {
    const A = await app('A', { at: '2026-12-21T10:00:00' }), pg = A.pg; await A.put('rooms', room({ name: 'Front' })); await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1', stage: 'after', created: '2026-12-14T09:00:00.000Z' }); await A.put('properties', LET(GAS(), { date: '2026-12-14', rooms: ITEMS })); await A.open('p/p1/inventory', '#invlock'); await pg.click('#invlock'); await A.until(async () => (await A.prop()).inv.lock?.at);
    const L0 = JSON.stringify((await A.prop()).inv.lock); await A.clock('2027-02-10T10:00:00'); await A.open('p/p1/let', '#tenf'); await docSet(A, 'gsc', 'date', '2026-12-10'); await A.until(async () => (await A.prop()).tenancy.docsAt.gsc.date === '2026-12-10'); await A.still(); await docSet(A, 'gsc', 'how', 'hand'); await A.until(async () => (await A.prop()).tenancy.docsAt.gsc.how === 'hand');
    const g = await given(A, 'gsc'); ok('10a the PDF keeps 20 Dec 2026 by email, with the dated change under it', /20 Dec 2026/.test(g) && /by email/.test(g) && /Changed 10 Feb 2027: now 10 Dec 2026, by hand/.test(g), g); const t = await A.text('#invcorr'); ok('10a one change in the addendum, was and now', /Gas safety certificate/.test(t) && /20 Dec 2026/.test(t) && /10 Dec 2026/.test(t) && (await A.prop()).inv.corr.length === 1, [t, (await A.prop()).inv.corr]);
    ok('10a the locked record itself is untouched', JSON.stringify((await A.prop()).inv.lock) === L0); ok('10a and says the dates are as locked', !/not sealed/.test(await A.text('article.print')));
    // ticked after the lock
    await A.open('p/p1/let', '#tenf'); A.yes = false; await pg.click('[data-doc=epc]'); await pg.waitForSelector('#choose'); A.yes = true; await pg.click('[data-choose=today]'); await A.until(async () => (await A.prop()).tenancy.docs.epc); const e = await given(A, 'epc'); ok('10a a paper ticked after the lock prints its date and how', /Changed 10 Feb 2027: given 10 Feb 2027 by email/.test(e), e);
    ok('10a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('10b records locked before v58', async () => {
    const A = await app('A', { at: '2027-02-10T10:00:00' }), pg = A.pg; await A.put('rooms', room({ name: 'Front' })); const T = GAS(); await A.put('properties', LET(T, LOCK(T))); const b0 = JSON.stringify(await A.prop());
    let g = await given(A, 'gsc'); await A.open('p/p1/let', '#tenf'); await A.open('p/p1/inventory', '#tab'); ok('10b opens as before, and opening it writes nothing', /20 Dec 2026/.test(g) && JSON.stringify(await A.prop()) === b0, g); await given(A, 'gsc'); ok('10b the PDF says those dates were not sealed', /dates the papers were given were not sealed when this record was locked; they are shown as recorded now/i.test(await A.text('article.print')));
    await A.open('p/p1/let', '#tenf'); await docSet(A, 'gsc', 'date', '2026-12-10'); await A.until(async () => (await A.prop()).tenancy.docsAt.gsc.date === '2026-12-10'); g = await given(A, 'gsc'); const x = await A.text('article.print'); ok('10b the first change is kept with what it replaced', /20 Dec 2026/.test(g) && /Changed 10 Feb 2027: now 10 Dec 2026/.test(g) && !/shown as recorded now/.test(x), g); ok('10b nothing is written into the old lock', JSON.stringify((await A.prop()).inv.lock) === JSON.stringify(LOCK(T).lock));
    // ended: the past record reprints the same
    const p = await A.prop(); await A.put('properties', { ...p, tenancy: { docs: {} }, inv: null, pastTen: [{ ...p.tenancy, id: 'o1', endedAt: '2027-02-09', deleteAfter: '2033-02-09', inv: p.inv }] }); await A.open('p/p1/print/inventory/o1', '#invten'); g = await A.text('[data-given=gsc]'); ok('10b a past tenancy reprints it the same', /20 Dec 2026/.test(g) && /now 10 Dec 2026/.test(g), g); ok('10b no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('10c two phones change the same date offline', async () => {
    const c = new Cloud(), A = await app('A', { cloud: c }), B = await app('B', { cloud: c }); await A.put('rooms', room({ name: 'Front' })); const T = GAS(); await A.put('properties', LET(T, LOCK(T, { docs: { gsc: { date: '2026-12-20', how: 'email' } } }))); await A.signIn(); await B.signIn(); await A.sync(); await B.sync();
    for (const [X, d] of [[A, '2026-12-10'], [B, '2026-12-11']]) { await X.open('p/p1/let', '#tenf'); await docSet(X, 'gsc', 'date', d); await X.until(async () => (await X.prop()).tenancy.docsAt.gsc.date === d); }
    await A.sync(); await B.sync(); await A.sync(); const C = (await A.prop()).inv.corr; ok('10c both corrections are kept, on both phones', C.length === 2 && C.every(x => /2026-12-20/.test(x.from)) && (await B.prop()).inv.corr.length === 2, C); const g = await given(A, 'gsc'); ok('10c and the original date still prints', /20 Dec 2026/.test(g) && /10 Dec 2026/.test(g) && /11 Dec 2026/.test(g), g); await A.ctx.close(); await B.ctx.close();
  });
  const draw = async pg => { await pg.waitForSelector('.signpad canvas'); await pg.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const c = document.querySelector('.signpad canvas'), b = c.getBoundingClientRect(), fire = (t, [x, y]) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: b.left + x * b.width, clientY: b.top + y * b.height }));
    const l = [[.1, .6], [.25, .2], [.35, .7], [.5, .25], [.62, .65], [.85, .35]]; fire('pointerdown', l[0]); for (let i = 1; i < l.length; i++) for (let k = 1; k <= 8; k++) fire('pointermove', [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 8]); fire('pointerup', l.at(-1)); }); };
  const nSigns = async (A, out) => { const i = (await A.prop()).inv; return ((out ? i.out : i.lock)?.signs || []).length; };
  const signAs = async (A, name, say) => { const pg = A.pg, out = !!say; await A.open('p/p1/inventory', '#tab'); if (out) await pg.click('[data-im=out]'); await pg.waitForSelector('[data-sign=tenant]'); const n = await nSigns(A, out); await pg.click('[data-sign=tenant]'); await pg.waitForSelector('#signf'); await pg.fill('#signf [name=name]', name); await draw(pg); if (say) await pg.check(`#signf [name=say][value=${say}]`); await pg.click('#signf .primary'); await pg.waitForSelector('#signf', { state: 'detached' }); await A.until(async () => await nSigns(A, out) > n); return (await A.prop()).tenancy.depEnd?.s || ''; };
  const TWO = (names = 'Sam Obi, Jo Lee', o = {}) => { const T = DEP({ tenants: names, start: '2026-06-01', depReceived: '2026-06-01', depProtected: '2026-06-05', docs: { pi: true }, docsAt: { pi: { date: '2026-06-06', how: 'email' } }, ...o.ten }); return LET(T, { ...LOCK(T), out: { date: '2026-12-23', items: {}, ...o.out } }); };
  const endBox = async A => { await A.open('p/p1/let', '#depend'); return A.text('#depend'); };
  await part('11a joint tenants at check-out', async () => {
    const A = await app('A', { at: '2026-12-24T10:00:00' }), pg = A.pg; await A.put('rooms', room({ name: 'Front' })); await A.put('properties', TWO());
    ok('11a Jo does not agree: Disputed', await signAs(A, 'Jo Lee', 'seen') === 'disputed'); ok('11a then Sam agrees: still Disputed', await signAs(A, 'Sam Obi', 'agree') === 'disputed'); let h = await homeRows(A); ok('11a and Home gives no date to return the deposit by', !h.some(x => /Return the deposit/.test(x.t)), h);
    ok('11a Jo signs again and agrees: all agreed', await signAs(A, 'Jo Lee', 'agree') === 'agreed');
    await A.put('properties', TWO()); ok('11a one of two agrees: still Proposed', await signAs(A, 'Sam Obi', 'agree') === ''); ok('11a it says 1 of 2 agreed', /1 of 2 agreed/.test(await endBox(A)), await endBox(A)); ok('11a the same person signing twice is still one', await signAs(A, 'sam obi ', 'agree') === '');
    ok('11a "doesn\'t want to say" counts as neither', await signAs(A, 'Jo Lee', 'none') === '' && /1 of 2 agreed/.test(await endBox(A))); ok('11a both agree: Agreed', await signAs(A, 'Jo Lee', 'agree') === 'agreed'); h = await homeRows(A); ok('11a and the date to return it by is on Home', h.some(x => /Return the deposit/.test(x.t)), h);
    await A.put('properties', TWO('Sam Obi & Jo Lee and Ali Khan')); await signAs(A, 'Sam Obi', 'agree'); ok('11a three tenants need three', await signAs(A, 'Jo Lee', 'agree') === '' && /2 of 3 agreed/.test(await endBox(A)) && await signAs(A, 'Ali Khan', 'agree') === 'agreed');
    await A.put('properties', TWO('Sam Obi')); ok('11a one tenant: one is enough', await signAs(A, 'Sam Obi', 'agree') === 'agreed');
    await A.put('properties', TWO(undefined, { out: { signs: [{ id: 's1', at: '2026-12-23T10:00:00.000Z', role: 'tenant', name: 'Jo Lee', say: 'seen', img: '', off: '2026-12-23T11:00:00.000Z' }] } })); await signAs(A, 'Sam Obi', 'agree'); ok('11a a signature from before the check-out was changed does not count', await signAs(A, 'Jo Lee', 'agree') === 'agreed');
    ok('11a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('11b marked Agreed while one does not agree', async () => {
    const A = await app('A', { at: '2026-12-24T10:00:00' }), pg = A.pg; await A.put('rooms', room({ name: 'Front' })); const S = (id, name, say, h) => ({ id, at: `2026-12-24T0${h}:00:00.000Z`, role: 'tenant', name, say, img: '' });
    const old = () => TWO(undefined, { ten: { depEnd: { s: 'agreed', on: '2026-12-24', signed: 'agree' } }, out: { signs: [S('s1', 'Jo Lee', 'seen', 8), S('s2', 'Sam Obi', 'agree', 9)] } }); await A.put('properties', old()); const b0 = JSON.stringify(await A.prop());
    let h = await homeRows(A); ok('11b as v57 saved it: Home warns in place of the return date', h.length === 1 && /Marked agreed, but Jo Lee signed .do not agree. on 24 Dec/.test(h[0].t) && /Check before returning or deducting/.test(h[0].t) && !/return it by/i.test(h[0].t), h);
    let t = await endBox(A); ok('11b so does Tenancy, and nothing was changed', /Marked agreed, but Jo Lee signed/.test(t) && !/Return the deposit by/.test(t) && JSON.stringify(await A.prop()) === b0, t);
    await pg.click('[data-depfix=disputed]'); await A.until(async () => (await A.prop()).tenancy.depEnd.s === 'disputed'); ok('11b "Set to disputed"', true); A.dialogs.length = 0;
    await A.put('properties', old()); await endBox(A); await pg.click('[data-depfix=keep]'); await A.until(async () => (await A.prop()).tenancy.depEnd.kept); await A.still(); t = await endBox(A); ok('11b "Keep as agreed": the date comes back and it is not asked again', /Return the deposit by/.test(t) && !/Marked agreed, but/.test(t), t);
    await A.put('properties', TWO(undefined, { ten: { depEnd: { s: 'disputed', on: '2026-12-24' } }, out: { signs: [S('s1', 'Jo Lee', 'seen', 8), S('s2', 'Sam Obi', 'agree', 9)] } })); await endBox(A); await pg.selectOption('[data-de=s]', 'agreed'); const asked = await A.until(async () => pg.locator('dialog[open] input, dialog[open] textarea').count()); ok('11b setting Agreed by hand asks first', asked && (await A.prop()).tenancy.depEnd.s === 'disputed'); ok('11b no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('11c the check-in is signed when everyone has', async () => {
    const A = await app('A', { at: '2026-12-24T10:00:00' }); await A.put('rooms', room({ name: 'Front' })); await A.put('properties', TWO(undefined, { out: { date: '' } })); const tick = async () => !!(await A.prop()).tenancy.docs.inv; await signAs(A, 'Sam Obi'); const one = await tick(); await A.open('p/p1/let', '#tenf'); const t = await A.text('.tenchk');
    ok('11c one of two: not ticked, and it says 1 of 2 signed', !one && /1 of 2 signed/.test(t), [one, t]); await signAs(A, 'Jo Lee'); ok('11c both: ticked', await tick()); await A.ctx.close();
  });
  await part('12 edited inspections say so', async () => {
    const A = await app('A', { at: '2027-02-10T10:00:00' }), pg = A.pg; await A.put('rooms', room({ name: 'Front' })); await A.put('properties', LET(DEP({ inspections: [{ id: 'old', date: '2027-01-05', who: 'Dan', notes: 'As v57 saved it', rooms: [] }] }))); await A.open('p/p1/print/inspection/old'); let t = await A.text('article.print'); ok('12 an inspection from before prints as it did', !/Recorded|last changed/.test(t) && /5 Jan 2027/.test(t), t);
    await A.open('p/p1/let', '#inspadd'); await pg.click('#inspadd'); await pg.waitForSelector('#inspf'); await A.openAll(); await pg.fill('#inspf [name=notes]', 'Clean'); await pg.fill('[data-ir=r1]', 'Small leak under the sink'); await pg.check('[data-idef=r1]'); await pg.click('#inspf .primary'); const x = await A.until(async () => (await A.prop()).tenancy.inspections.find(y => y.id !== 'old'));
    await A.open('p/p1/print/inspection/' + x.id); t = await A.text('article.print'); ok('12 a new one says when it was recorded', /Recorded 10 Feb 2027/.test(t) && !/last changed/.test(t), t.slice(0, 500));
    const edit = async (id, txt) => { await A.open('p/p1/let', `[data-insp="${id}"]`); await pg.click(`[data-insp="${id}"] [data-iedit]`); await pg.waitForSelector('#inspf'); await pg.fill('#inspf [name=notes]', txt); await pg.click('#inspf .primary'); await A.until(async () => (await A.prop()).tenancy.inspections.find(y => y.id === id)?.notes === txt); await A.open('p/p1/print/inspection/' + id); return A.text('article.print'); };
    await A.clock('2027-02-14T10:00:00'); t = await edit(x.id, 'Clean, bin store broken'); ok('12 edited: Recorded 10 Feb 2027, last changed 14 Feb 2027', /Recorded 10 Feb 2027, last changed 14 Feb 2027/.test(t), t.slice(0, 500)); t = await edit('old', 'Changed since'); ok('12 an old one edited says when, with no recorded date made up', /Last changed 14 Feb 2027/.test(t) && !/Recorded/.test(t), t.slice(0, 500));
    await A.open('p/p1/let', `[data-insp="${x.id}"]`); await pg.click(`[data-insp="${x.id}"] [data-idel]`); await A.until(async () => !(await A.prop()).tenancy.inspections.some(y => y.id === x.id)); const D = (await A.prop()).defects; await A.open('p/p1/defects', '#tab'); await A.openAll(); ok('12 the defect it raised stays, "from an inspection since deleted"', D.length === 1 && /from an inspection since deleted/i.test(await A.text('#tab')), await A.text('#tab')); ok('12 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  // ---------- Group 4: wrong statements, and papers that contradict each other ----------
  await part('13a every legal sentence has a source', async () => {
    // every piece of text in a script: quoted strings, and what a template prints around its ${}. Comments and regular expressions are stepped over
    const texts = src => { const out = []; let i = 0, line = 1; const nl = s => { for (const c of s) if (c === '\n') line++; };
      const code = end => { let prev = ''; while (i < src.length) { const c = src[i], two = src.slice(i, i + 2);
        if (c === '\n') { line++; i++; continue; } if (/\s/.test(c)) { i++; continue; }
        if (two === '//') { while (i < src.length && src[i] !== '\n') i++; continue; } if (two === '/*') { const e = src.indexOf('*/', i + 2) + 2; nl(src.slice(i, e)); i = e; continue; }
        if (c === end) { i++; return; } if (c === '{') { i++; code('}'); prev = '}'; continue; }
        if (c === "'" || c === '"') { const l = line; let j = i + 1, s = ''; while (src[j] !== c) { if (src[j] === '\\') { s += src[j + 1]; j += 2; } else s += src[j++]; } i = j + 1; out.push({ line: l, s }); prev = '"'; continue; }
        if (c === '`') { const l = line; let s = ''; i++; while (src[i] !== '`') { if (src[i] === '\\') { s += src[i + 1]; i += 2; } else if (src.slice(i, i + 2) === '${') { i += 2; s += '…'; code('}'); } else { if (src[i] === '\n') line++; s += src[i++]; } } i++; out.push({ line: l, s }); prev = '"'; continue; }
        if (c === '/' && (/[(,=:[!&|?{};+\-*%<>~^]/.test(prev) || !prev || /\b(return|typeof|case)$/.test(src.slice(Math.max(0, i - 8), i).trimEnd()))) { let j = i + 1, set = false; while (src[j] !== '/' || set) { if (src[j] === '\\') j++; else if (src[j] === '[') set = true; else if (src[j] === ']') set = false; j++; } j++; while (/[a-z]/.test(src[j])) j++; i = j; prev = '"'; continue; }
        prev = c; i++; } };
      code(''); return out; };
    const { LEGAL = {} } = await import('data:text/javascript;base64,' + Buffer.from(read('data.js')).toString('base64')), L = Object.entries(LEGAL);
    ok('13a each entry has a country, a source address and the day it was read', L.length > 10 && L.every(([, x]) => /England|Wales/.test(x.country) && x.says && x.source?.length && x.source.every(u => /^https:\/\/www\.(gov\.uk|gov\.wales|legislation\.gov\.uk|hse\.gov\.uk)\//.test(u)) && /^20\d\d-\d\d-\d\d$/.test(x.read) && x.words?.length), L.map(([k]) => k));
    // the same words used for things that aren't law: the builder, works, your own dates and notes, and the app itself. Add to this only what no tenant, council or court could hold anybody to
    const NOT_LAW = ['a backup is due', 'more, not due yet', 'Certificates and deposits due', 'How far the rent must exceed', 'Must fix', 'class="cert-due', '.cert-due', 'cert-due …', 'Mark each one fine, issue or not applicable', "the app works out when it's due", '… fine', 'Fine', 'Renewal due', ', was due …', 'Overdue: was due …', 'Due …', 'Works due to finish', 'completion due ', 'Due later, not counted above', '<th>Due</th>',
      '(fine if nothing is needed)', 'the month its work is due to finish', 'must be replaced by contractor quotations', 'name="due"', 'Next inspection due', 'due …', 'Rent due day', '<b class="warn">Due</b>', 'so due …', 'paid or due', '… more due', 'Due', 'the … due before retention', "it isn't due until", 'falls due when the client has seen that stage finished', 'of a stage falling due', 'days after it falls due', 'Paid and due', 'Due when', 'text or email is fine', 'Due on this valuation', 'Nothing is due:', 'is still down as due to', '· … due later', 'Due later, not in the total'];
    const src = texts(read('app.js')).concat(texts(read('data.js').split('export const LEGAL')[0])), trig = src.filter(x => /\b(must|due|deadline|fine|penalty)\b/i.test(x.s)), has = (s, w) => w.trim().includes(' ') || /[<"=.]/.test(w) ? s.includes(w) : s.trim() === w.trim(), words = L.flatMap(([, x]) => x.words || []);
    const loose = trig.filter(x => { let s = x.s; for (const w of [...words, ...NOT_LAW].sort((a, b) => b.length - a.length)) if (has(s, w)) s = s.trim() === w.trim() ? '' : s.split(w).join(' '); return /\b(must|due|deadline|fine|penalty)\b/i.test(s.replace(/class="[^"]*"|id="[^"]*"/g, '')); });
    ok('13a no "must", "due", "deadline", "fine" or "penalty" in the app without an entry', trig.length > 40 && !loose.length, loose.map(x => `${x.line}: ${x.s.replace(/\s+/g, ' ').match(/.{0,80}\b(must|due|deadline|fine|penalty)\b.{0,60}/i)?.[0]}`));
    ok('13a and no entry for words the app no longer uses', words.length > 10 && words.every(w => src.some(x => x.s.includes(w))), words.filter(w => !src.some(x => x.s.includes(w))));
  });
  await part('13b the words explained, by country', async () => {
    const A = await app('A', { at: '2026-12-24T10:00:00' }), pg = A.pg; await A.put('rooms', room()); await A.put('properties', LET(DEP({ docs: {} }))); await A.open('p/p1/let', '#tenf'); const g = async k => { await pg.locator(`[data-gl=${k}]`).first().evaluate(e => e.click()); await pg.waitForSelector('dialog.gloss'); const t = await A.text('dialog.gloss'); await pg.evaluate(() => document.querySelector('dialog.gloss').close()); await pg.waitForSelector('dialog.gloss', { state: 'detached' }); return t; };
    let t = await g('statement'); ok('13b written terms: England before it is signed or agreed, Wales within 14 days', /before the tenancy is signed or agreed/.test(t) && /within 14 days of the occupation date/.test(t) && !/before or when the tenancy starts/.test(t), t); t = await g('protection'); ok('13b deposit: one to three times is England\'s; Wales says take advice', /in England.{0,40}one to three times/.test(t) && /In Wales, take advice/.test(t), t);
    A.yes = false; await pg.click('[data-doc=statement]'); await pg.waitForSelector('#choose'); const o = await pg.locator('#choose button').allInnerTexts(); ok('13b England: "on the start date" is offered as late, after "before it was agreed"', /Before it was agreed/.test(o[0]) && /start date.*\(late\)/.test(o[1]), o); await A.ctx.close();
  });
  await part('13c Wales: the electrical report has 14 days', async () => {
    const A = await app('A', { at: '2027-01-20T10:00:00' }), pg = A.pg; await A.put('rooms', room()); const W = (c = {}) => LET(DEP({ docs: { eicr: true, gsc: true }, docsAt: { eicr: { date: '', how: 'email' }, gsc: { date: '', how: 'email' } } }), null, { postcode: 'CF10 1AA', compliance: { eicr: { s: 'done', date: '2026-11-01', ...c } } }); await A.put('properties', W());
    const set = async (k, d) => { await A.open('p/p1/let', '#tenf'); A.dialogs.length = 0; await docSet(A, k, 'date', d); await A.until(async () => (await A.prop()).tenancy.docsAt[k].date === d); return A.dialogs.join(' | '); };
    let q = await set('eicr', '2026-12-24'); ok('13c given 10 days after the start: no question', !q, q); q = await set('eicr', '2026-12-28'); ok('13c after the 14 days it asks, with the date it was due by', /more than 14 days after the occupation date/.test(q) && /27 Dec 2026/.test(q) && !/due before/.test(q), q);
    await A.put('properties', W({ date: '2027-01-05' })); q = await set('eicr', '2027-01-15'); ok('13c inspected during the contract: 14 days from the inspection', !q, q); q = await set('gsc', '2026-12-24'); ok('13c the gas record is still asked about', /due before/.test(q), q); await A.ctx.close();
  });
  await part('13d Wales: alarms and lists', async () => {
    const A = await app(), pg = A.pg; await A.put('rooms', room({ floor: 'Ground' })); await A.put('properties', LET(DEP(), null, { postcode: 'CF10 1AA' })); const al = async (...l) => { await A.put('utilities', { id: 'p1:alarms', propertyId: 'p1', type: 'alarms', alarms: l.map((type, i) => ({ id: 'a' + i, type, place: 'Hall', floor: 'Ground', mains: true })) }); await A.open('p/p1/utilities', 'main'); return pg.locator('#almains').count(); };
    ok('13d a heat alarm alone doesn\'t do for a storey', await al('heat') === 1 && /interlinked smoke alarm/.test(await A.all$('#almains')) && !/smoke or heat/.test(await A.all$('#almains'))); ok('13d a mains, linked smoke alarm does', await al('smoke') === 0);
    await A.open('p/p1/checks/certs', '#certs'); let t = await A.all$('#tab'); ok('13d the Welsh list has no How to Rent or information sheet, and its own alarm row', !/How to Rent|information sheet/i.test(t) && /CO alarm in each room with a gas, oil or solid-fuel appliance \(check GOV\.WALES\)/.test(t), t.match(/.{80}CO alarm.{80}/)?.[0]);
    await A.put('properties', LET(DEP())); await A.open('p/p1/checks/certs', '#certs'); t = await A.all$('#tab'); ok('13d England\'s is as it was', /How to Rent/.test(t) && /CO alarm by fixed combustion appliances/.test(t)); ok('13d no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('14a one set of contract terms on every paper', async () => {
    const A = await app(), pg = A.pg, id = await A.demo(), dp = await A.prop(id); ok('14a the demo starts with no contract saved, or none with stages', !dp.contract?.stages?.length, dp.contract); const all = async m => { await A.open(`p/${id}/print/${m}`); return A.text('article.print'); };
    const months = t => [...t.matchAll(/(\d+) months after practical completion/g)].map(x => x[1]), pack = await all('builder'), snag = await all('snags'), con = await all('contract'); ok('14a pack, snag list and agreement all say 6 months', months(pack).join() === '6' && months(con).length > 0 && [...months(snag), ...months(con)].every(m => m === '6'), [months(pack), months(snag), months(con)]);
    const st = pack.match(/as a share of the contract sum: ([^.]*)\./)?.[1]; ok('14a no 10% deposit up front in the pack', st && !/Deposit on start/.test(pack), st); await A.open(`p/${id}/builders`, '#ctr'); await A.openAll(); ok('14a Builders says 6 months', /for 6 months/.test(await A.all$('#ctr'))); await pg.click('#stsched'); await A.until(async () => (await A.prop(id)).contract?.stages?.length); const S = (await A.prop(id)).contract.stages.filter(x => +x.pct > 0).map(x => `${x.name} ${x.pct}%`).join(', ');
    ok('14a and the pack\'s stages are the ones the Builders tab sets', st === S, [st, S]);
    await A.put('rooms', room()); await A.put('properties', prop({ status: 'works', contract: { stages: [], retentionPct: 5 }, builders: [{ id: 'b1', name: 'Bob', lump: 9000 }], contractor: 'b1' })); await A.put('snags', { id: 'sn1', propertyId: 'p1', desc: 'Scuff', rag: 'g', status: 'open', created: ago(1) }); const o = []; for (const m of ['builder', 'snags', 'contract']) { await A.open('p/p1/print/' + m); o.push(...months(await A.text('article.print'))); } ok('14a an old contract with no period still prints 3 on all of them', o.length >= 3 && o.every(m => m === '3'), o);
    await A.open('p/p1/print/builder'); ok('14a nothing priced: the stages are to be agreed, as in the agreement', /the stages to be agreed/.test(await A.text('article.print'))); ok('14a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('14b the asbestos warning is in the pack', async () => {
    const A = await app(), W = /Possible asbestos\. Do not drill, sand or strip until the survey result is in\./g, n = async () => { await A.open('p/p1/print/builder'); return ((await A.text('article.print')).match(W) || []).length; }; await A.put('properties', prop()); await A.put('rooms', room({ notes: 'artex ceiling' })); await A.put('works', line({ key: 'ceilpb', desc: 'Overboard and skim ceiling', roomId: 'r1' }));
    ok('14b an artex ceiling in a room note: at the top, and beside that room', await n() === 2 && await A.pg.locator('#asbtop').count() === 1); await A.put('works', line({ id: 'wa', key: 'asbsurvey', desc: 'Asbestos survey', status: 'planned' })); ok('14b a survey only planned is not a result: it stays', await n() === 2);
    await A.put('works', line({ id: 'wa', key: 'asbsurvey', desc: 'Asbestos survey', status: 'done' })); ok('14b survey done: it goes', await n() === 0); await A.del?.('works', 'wa'); await A.run(async (_, { db }) => db.del('works', 'wa')); await A.put('rooms', room({ notes: 'nice room' })); ok('14b nothing mentioned: nothing said', await n() === 0);
    await A.put('works', line({ key: 'other', desc: 'Remove asbestos board', roomId: 'r1' })); ok('14b a works line that names it counts', await n() === 2); ok('14b no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('15a the focused control is never under a bar', async () => {
    const A = await app(), pg = A.pg, id = await A.demo(), r1 = (await A.all('rooms')).find(r => r.propertyId === id).id;
    for (const h of [`p/${id}/works`, `p/${id}/checks`, `p/${id}/r/${r1}`]) for (const key of ['Tab', 'Shift+Tab']) { await A.open(h, h.includes('/r/') ? '.cnd' : undefined); await A.openAll(); const n = h.endsWith('works') || h.endsWith('checks') ? 70 : 40, bad = []; let seen = 0; if (key !== 'Tab') await pg.evaluate(() => { const L = [...document.querySelectorAll('main button, main a, main input, main select')].filter(e => e.offsetParent); L[Math.min(L.length - 1, 90)].focus(); });
      for (let i = 0; i < n; i++) { await pg.keyboard.press(key); const b = await pg.evaluate(async () => { let y = -1; for (let k = 0; k < 30 && y !== scrollY; k++) { y = scrollY; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
        const e = document.activeElement; if (!e || e === document.body || e.closest('.top, .bnav, .wbar, .rbar, .tabs')) return null; const q = e.getBoundingClientRect(); if (!q.height) return null; const top = Math.max(0, ...[...document.querySelectorAll('.top')].map(x => x.getBoundingClientRect().bottom)), bot = Math.min(innerHeight, ...[...document.querySelectorAll('.bnav, .wbar, .rbar')].filter(x => x.offsetHeight).map(x => x.getBoundingClientRect().top));
        return { hid: q.top >= bot - 1 || q.bottom <= top + 1 || q.height < bot - top - 30 && (q.top < top - 3 || q.bottom > bot + 3), what: e.tagName + '.' + e.className + '#' + e.id + '|' + e.name + '|' + e.type + ' ' + (e.getAttribute('aria-label') || e.textContent || e.name || '').trim().slice(0, 30), t: Math.round(q.top), b: Math.round(q.bottom), top, bot }; }); if (b) { seen++; if (b.hid) bad.push(b); } }
      ok(`15a ${h.split('/').slice(2).join('/').replace(r1, 'room')}, ${key}: ${n} presses, none hidden`, seen > 15 && !bad.length, [seen, bad.slice(0, 6)]); }
    await A.ctx.close();
  });
  await part('15b a room size that can\'t be read', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop()); await A.put('rooms', room()); await A.open('p/p1/r/r1', '.cnd'); await A.openAll(); const at = k => pg.locator(`#rf [name=${k}]`).evaluate(e => [e.getAttribute('aria-invalid'), e.getAttribute('aria-describedby')]), live = () => pg.locator('#live').textContent();
    await pg.fill('#rf [name=length]', 'abc'); const a = await at('length'); ok('15b "abc" in Length: the box is marked, and points to the message', a[0] === 'true' && !!a[1] && /Can't read that length/.test(await A.text('#' + a[1])), a); ok('15b the message is read out', !!await A.until(async () => /Can't read that length/.test(await live())), await live()); ok('15b Width is not marked', (await at('width'))[0] === null);
    await pg.fill('#rf [name=length]', '3.71'); ok('15b put right: the mark goes', (await at('length')).every(x => x === null), await at('length')); ok('15b no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  // ---------- The independent check of v58 ----------
  await part('16a a tick taken off and put back never replaces the signed date', async () => {
    const A = await app('A', { at: '2027-02-10T10:00:00' }), pg = A.pg, C = { gsc: { s: 'done', date: '2026-11-01' } }, SEAL = { docs: { gsc: { date: '2026-12-20', how: 'email' } } }; await A.put('rooms', room({ name: 'Front' }));
    const start = async (sealed, ten = GAS()) => { await A.put('properties', LET(ten, LOCK(ten, sealed ? SEAL : {}), { compliance: C })); await A.open('p/p1/let', '#tenf'); }, corr = async () => (await A.prop()).inv.corr || [];
    const off = async () => { await pg.click('[data-doc=gsc]'); await A.until(async () => !(await A.prop()).tenancy.docs.gsc); await A.still(); }, on = async ch => { await pg.click('[data-doc=gsc]'); await pg.waitForSelector('#choose'); await pg.click(`[data-choose=${ch}]`); await A.until(async () => (await A.prop()).tenancy.docs.gsc); await A.still(); };
    const paper = async () => [await given(A, 'gsc'), await A.pg.locator('#invcorr').count() ? await A.text('#invcorr') : '', await A.pg.locator('[data-drift="doc.gsc"]').count()];
    for (const [n, sealed] of [['locked by v57', false], ['locked by v58', true]]) {
      await start(sealed); await off(); let [g, add] = await paper(); ok(`16a ${n}, unticked: the original date stays, and the change keeps the date it had`, /20 Dec 2026/.test(g) && /not ticked/.test(g) && /20 Dec 2026/.test(add), [g, add]);
      await start(sealed); await off(); await on('start'); const [g1, add1, all1] = await paper(); ok(`16a ${n}, ticked again within two minutes with another day: 20 Dec stays the original, with the change and its date`, /20 Dec 2026 ?Yes, by email|20 Dec 2026.*by email/.test(g1) && /Changed 10 Feb 2027: now 14 Dec 2026/.test(g1) && /20 Dec 2026/.test(add1) && /14 Dec 2026/.test(add1) && !all1 && (await corr()).length === 1, [g1, add1, await corr()]);
      await start(sealed); await off(); await pg.click('[data-doc=gsc]'); await pg.waitForSelector('#choose'); await pg.click('[data-choose=other]'); await A.until(async () => (await A.prop()).tenancy.docs.gsc); await A.still(); await docSet(A, 'gsc', 'date', '2026-12-20'); await A.until(async () => (await A.prop()).tenancy.docsAt.gsc.date === '2026-12-20'); await A.still();
      const [g2] = await paper(); ok(`16a ${n}, the same day typed back in: nothing is listed`, !(await corr()).length && /20 Dec 2026/.test(g2) && !/Changed/.test(g2), [await corr(), g2]);
      await start(sealed); await off(); await A.run(async () => { const d = Date.now; Date.now = () => d() + 18e4; }); await on('start'); const [g3, add3, all3] = await paper(); ok(`16a ${n}, ticked again later: both changes are listed, and 20 Dec is still the original`, /20 Dec 2026/.test(g3) && /not ticked.*Changed 10 Feb 2027: given 14 Dec 2026/.test(g3) && /20 Dec 2026/.test(add3) && /14 Dec 2026/.test(add3) && !all3 && (await corr()).length === 2, [g3, add3]);
    }
    const nd = GAS({ docsAt: { pi: { date: '2026-12-19', how: 'email' } } }); await start(false, nd); await off(); await on('start'); const g = await given(A, 'gsc'); ok('16a ticked with no date when it was locked: the day added since is listed as a change, not printed as the original', /Changed 10 Feb 2027: now 14 Dec 2026/.test(g) && (g.match(/14 Dec 2026/g) || []).length === 1, g);
    ok('16a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('16b only the people named can make it Agreed', async () => {
    const A = await app('A', { at: '2026-12-24T10:00:00' }); await A.put('rooms', room({ name: 'Front' })); const seq = async (names, L) => { await A.put('properties', TWO(names)); let r; for (const [n, s] of L) r = await signAs(A, n, s); return r; };
    ok('16b Sam signing twice, spelt two ways, is not Sam and Jo', await seq(undefined, [['Sam Obi', 'agree'], ['Samuel Obi', 'agree']]) === ''); let t = await endBox(A); ok('16b it says 1 of 2, and which signature matches nobody', /1 of 2 agreed/.test(t) && /“Samuel Obi” doesn't match a name on this tenancy/.test(t), t); ok('16b then Jo signs: Agreed', await signAs(A, 'Jo Lee', 'agree') === 'agreed');
    ok('16b "Jo Lee" then "J. Lee": still Proposed', await seq(undefined, [['Jo Lee', 'agree'], ['J. Lee', 'agree']]) === ''); ok('16b Kim replaced Jo: Sam and Jo signing leaves Kim to sign', await seq('Sam Obi, Kim Roe', [['Sam Obi', 'agree'], ['Jo Lee', 'agree']]) === '' && await signAs(A, 'Kim Roe', 'agree') === 'agreed');
    ok('16b "do not agree" counts from anyone', await seq('Sam Obi, Kim Roe', [['Jo Lee', 'seen'], ['Sam Obi', 'agree'], ['Kim Roe', 'agree']]) === 'disputed'); ok('16b first names alone still match', await seq('Sam & Jo', [['Sam Obi', 'agree'], ['Jo Lee', 'agree']]) === 'agreed'); ok('16b one tenant, signing as somebody else: as before', await seq('Sam Obi', [['Samuel Obi', 'agree']]) === 'agreed');
    ok('16b "Mr and Mrs Obi" signed by Ada and Ben: Proposed, to be set by hand', await seq('Mr and Mrs Obi', [['Ada Obi', 'agree'], ['Ben Obi', 'agree']]) === '' && /choose Agreed above/.test(await endBox(A)), await endBox(A));
    await A.put('properties', TWO(undefined, { out: { date: '' } })); await signAs(A, 'Jo Lee'); await signAs(A, 'J. Lee'); const inv = (await A.prop()).tenancy.docs.inv; await A.open('p/p1/let', '#tenf'); t = await A.text('.tenchk'); ok('16b check-in: Jo twice does not tick "signed by the tenant"', !inv && /1 of 2 signed/.test(t), [inv, t]); ok('16b no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('16c the valuation never releases the retention for an extra still to do', async () => {
    const A = await app(); await A.put('rooms', room()); await A.put('works', line({ status: 'done', prog: 100 })); const S5 = [['s1', 'Strip', 30, 6000], ['s2', 'First fix', 30, 6000], ['s3', 'Second fix', 25, 5000], ['s4', 'Finish', 15, 2000]];
    const val = async (variations, paid = 4) => { await A.put('properties', prop({ status: 'works', price: 95000, builders: [{ id: 'b1', name: 'Bob', lump: 20000 }], contractor: 'b1', payments: S5.slice(0, paid).map(([id, desc, , amount], i) => ({ id: 'p' + id, date: day(-20 + i), amount, desc, builderId: 'b1', stageId: id })), contract: { retentionPct: 5, retentionMonths: 6, variations, stages: S5.map(([id, name, pct], i) => ({ id, name, pct, ...(i < paid ? { payId: 'p' + id } : {}) })) } })); await A.open('p/p1/print/valuation', '#valsum'); return A.text('#valsum'); };
    const X = (amount, x = {}) => ({ id: 'v' + amount, desc: 'Extra', amount, status: 'agreed', date: day(-1), ...x }); let t = await val([X(3000)]); ok('16c £3,000 agreed, not started, every stage paid: £1,000 held and £0 due', /−£1,000/.test(t) && /Due on this valuation £0/.test(t), t);
    t = await val([X(3000, { done: true })]); ok('16c once it is done: £3,000 more, less 5% of it', /−£1,150/.test(t) && /Due on this valuation £2,850/.test(t), t); t = await val([X(-5000)], 3); ok('16c work taken off lowers what can be due at once: 15,000 less £750, less £17,000 paid', /Paid ahead of the work £2,750/.test(t), t); t = await val([], 3); ok('16c no extras: the last stage, £2,000', /Due on this valuation £2,000/.test(t), t); await A.ctx.close();
  });
  await part('17a no builder chosen: never less than what is spent', async () => {
    const A = await app(); await A.put('rooms', room()); await A.put('works', line({ rate: 18000 })); const H = o => prop({ status: 'works', price: 95000, budget: 22000, deal: { gdv: 150000, rent: 900 }, ...o });
    for (const [amt, over] of [[26000, '£4,000'], [45000, '£23,000']]) { await A.put('receipts', RC({ amount: amt })); await A.put('properties', H()); const fig = '£' + amt.toLocaleString('en-GB'), got = []; for (const t of ['works', 'overview', 'costs']) { await A.open('p/p1/' + t, '#wbudget'); got.push([await bigOf(A), await headOf(A)]); }
      ok(`17a estimate £19,800, receipts ${fig}: Works, Overview and Costs show ${fig}, ${over} over the £22,000 budget`, got.every(g => g[0] === fig && g[1] === `${over} over the £22,000 budget.`), got);
      await A.open('p/p1/works', '#wbudget'); const bar = await A.all$('.wbar'); ok(`17a and the bar at the bottom of Works`, bar.includes(fig) && /over budget/.test(bar), bar);
      await A.open('p/p1/deal', '#dealout'); await A.openAll(); const o = await A.text('#overspent'); ok('17a Deal uses it, and says so', o.startsWith(`${fig} is already spent`), o); await A.open('p/p1/print/refi'); ok('17a so does the refinance pack', new RegExp(`Works figure in the deal summary \\(what is spent so far\\) ${fig}`).test(await A.text()), (await A.text()).match(/Works figure.{0,100}/)?.[0]); }
    await A.put('properties', H({ deal: { gdv: 150000, rent: 900, worksSource: 'budget' } })); await A.open('p/p1/deal', '#dealout'); ok('17a the budget picked by hand is no lower than what is spent either', /£45,000 is already spent, more than the £22,000 budget/.test(await A.all$('#overspent')));
    await A.put('receipts', RC({ amount: 5000 })); await A.put('properties', H()); await A.open('p/p1/works', '#wbudget'); ok('17a £5,000 spent of a £19,800 estimate: the estimate, as before', await bigOf(A) === '£19,800' && await headOf(A) === '£2,200 under the £22,000 budget.', [await bigOf(A), await headOf(A)]); await A.open('p/p1/deal', '#dealout'); ok('17a and nothing said on Deal', await A.pg.locator('#overspent').count() === 0); ok('17a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('17b a mortgage that covers the bridge but not its interest and costs', async () => {
    const A = await app(); await A.put('rooms', room()); const S = o => prop({ status: 'bought', price: 100000, deal: { fund: 'bridge', gdv: 104000, rent: 1400, bridgeLtv: 75, bridgeRate: 1, months: 3, bridgeFee: 0, bridgeCosts: 0, bridgeExit: 0, refiLtv: 75, refiCosts: 1000, worksSource: 'manual', worksManual: 10000, ...o } });
    await A.put('properties', S()); await A.open('p/p1/deal', '#dealout'); const t = await A.text('#refishort'); ok('17b £78,000 against a £75,000 bridge, £2,250 interest and £1,000 of costs: £250 to find', /pays off the bridge, but not all its interest and costs\. You'd need about £250 more on the day\./.test(t), t);
    await A.folio('#pfnow'); const f = await A.text('[data-refi=find]'); ok('17b the same figure as Portfolio', gbpAll(f)[0] === 250, f); await A.put('properties', S({ gdv: 120000 })); await A.open('p/p1/deal', '#dealout'); ok('17b a mortgage that covers all of it: no line', await A.pg.locator('#refishort').count() === 0); const none = S({ gdv: 3000, refiCosts: 9000 }); none.deal.fund = 'cashrefi'; await A.put('properties', none); await A.open('p/p1/deal', '#dealout'); ok('17b bought with cash, then refinanced: no bridge to pay off, so no line', await A.pg.locator('#refishort').count() === 0, await A.text('#dealout')); await A.ctx.close();
  });
  await part('17c a stage paid out of order, then an extra', async () => {
    const A = await app(); await A.put('rooms', room()); const S4 = [['s1', 'Strip', 30], ['s2', 'First fix', 30], ['s3', 'Second fix', 25], ['s4', 'Finish', 15]];
    const go = async (paid, amount, stagePaid = 6000) => { await A.put('properties', prop({ status: 'works', price: 95000, builders: [{ id: 'b1', name: 'Bob', lump: 20000 }], contractor: 'b1', payments: paid.map((id, i) => ({ id: 'p' + id, date: day(-9 + i), amount: id === 's4' ? 2000 : stagePaid, desc: id, builderId: 'b1', stageId: id })), contract: { retentionPct: 5, retentionMonths: 6, variations: [{ id: 'v1', desc: 'E', amount, status: 'agreed', date: day(-1) }], stages: S4.map(([id, name, pct]) => ({ id, name, pct, ...(paid.includes(id) ? { payId: 'p' + id } : {}) })) } })); await A.open('p/p1/builders', '#ctr'); await A.openAll(); return A.pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-spay]')].map(b => [b.dataset.spay, +b.dataset.amt]))); };
    const sum = o => Object.values(o).reduce((t, v) => t + v, 0); let r = await go(['s2'], 3000); ok('17c stage 2 paid first, then £3,000 more: the £15,850 left is all in a stage, the £900 on the one after it', sum(r) === 15850 && r.s1 === 6900 && r.s3 === 6650, r);
    r = await go(['s1', 's2'], 3000); ok('17c with stage 1 paid as well, stage 3 carries both', sum(r) === 9850 && r.s3 === 7550, r); r = await go(['s2'], -5000); ok('17c £5,000 taken off instead: what was overpaid comes off the next stage', sum(r) === 15000 - 750 - 6000 && r.s1 === 4500 && r.s3 === 2250, r);
    r = await go(['s2', 's3', 's4'], 3000); ok('17c every later stage paid: it goes on the one left', sum(r) === 23000 - 1150 - 14000, r); r = await go(['s2', 's3', 's4'], -5000); ok('17c or comes off it', sum(r) === 15000 - 750 - 14000, r); await A.ctx.close();
  });
  await part('17d the lender\'s summary says what the works figure is', async () => {
    const A = await app(); await A.put('rooms', room()); await A.put('works', line({ rate: 14000 })); const lab = async (o, rc) => { await A.put('receipts', RC({ amount: rc })); await A.put('properties', SWAP(o)); await A.open('p/p1/print/deal', '#dsworks'); return A.text('#dsworks'); };
    let t = await lab({ payments: [] }, 0); ok('17d the contract alone: builder\'s price', /£16,500 ?works, builder's price$/i.test(t), t); t = await lab({}, 0); ok('17d with money paid to the last builder: it says so', /£24,500/.test(t) && /last builder was paid/.test(t), t); t = await lab({}, 5000); ok('17d when receipts take it past that: spent and still owed', /£28,000 ?works, spent and still owed/i.test(t), t); await A.ctx.close();
  });
  await part('17e paying a finished stage: only rounding goes unasked', async () => {
    const A = await app(), pg = A.pg; await A.put('rooms', room()); await A.put('works', line({ id: 'w1', key: 'strip', desc: 'Strip out', phase: 'strip', rate: 5450, prog: 100, status: 'done' })); await A.put('works', line({ id: 'w2', desc: 'Kitchen', phase: 'second', rate: 14550 }));
    const pay = async pct => { await A.put('properties', prop({ status: 'works', price: 95000, builders: [{ id: 'b1', name: 'Bob', lines: { w1: { p: 5450 }, w2: { p: 14550 } } }], contractor: 'b1', contract: { retentionPct: 5, retentionMonths: 6, stages: [{ id: 's1', name: 'Strip-out complete', upTo: 'strip', pct }, { id: 's2', name: 'Practical completion', upTo: 'end', pct: 100 - pct }] } })); await A.open('p/p1/builders', '#ctr'); await A.openAll(); A.dialogs.length = 0; A.yes = false; await pg.click('[data-spay=s1]'); await A.until(async () => A.dialogs.length || (await A.prop()).payments?.length, 4000); A.yes = true; return A.dialogs.join(' '); };
    let d = await pay(27.5); ok('17e £5,500 for £5,450 of work, all done: not asked', !d, d); d = await pay(30); ok('17e £6,000 for it: asked, £550 more than the work done', /£550 more than the work done/.test(d), d); await A.ctx.close();
  });
  await part('17f Wales: no number of days for a deposit to go back', async () => {
    const A = await app('A', { at: '2026-12-24T10:00:00' }), pg = A.pg; await A.put('rooms', room({ name: 'Front' })); const T = o => { const p = TWO('Sam Obi', { ten: { depEnd: { s: 'agreed', on: '2026-12-20' } } }); return { ...p, viewDate: '2026-12-28', ...o }; };
    const ics = async () => { await A.open('p/p1/overview', '#tab'); await A.openAll(); const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#ics')]), f = path.join(tmp, 'w' + Math.random().toString(36).slice(2) + '.ics'); await dl.saveAs(f); return fs.readFileSync(f, 'utf8').replace(/\r\n /g, '').split(/\r?\n/).filter(l => /^SUMMARY.*Return the deposit/.test(l)).join(); };
    const see = async () => [await endBox(A), (await homeRows(A)).map(x => x.t).join(' '), await ics()]; await A.put('properties', T({ postcode: 'CF10 1AA' })); let s = await see(); ok('17f Wales: Tenancy, Home and the calendar say to check GOV.WALES, with no 10 days and no GOV.UK', s.every(t => /Return the deposit/.test(t) && /GOV\.WALES/.test(t) && !/10 days|30 Dec|GOV\.UK/.test(t)), s);
    await A.put('properties', T()); s = await see(); ok('17f England: 10 days, as before', /by 30 Dec 2026: 10 days from agreement/.test(s[0]) && /return it by 30 Dec 2026/.test(s[1]) && /10 days from agreement/.test(s[2]), s); await A.ctx.close();
  });
  await part('17g the price paid is not a recorded value', async () => {
    const A = await app(); await A.put('rooms', room()); const go = async o => { await A.put('properties', prop({ status: 'works', price: 60000, ...o, deal: { fund: 'cash', gdv: 95000, rent: 700, ...o?.deal } })); await A.folio('#pftot'); return Promise.all(['#pfplan', '#pfatprice'].map(async s => await A.pg.locator(s).count() ? A.text(s) : '')); };
    let r = await go(); ok('17g a cash house in works with only its price is named: counted at the price paid, no value recorded', !r[0] && /Counted at the price paid.*no value is recorded: 1 Test Street/.test(r[1]), r); r = await go({ valueNow: 72000 }); ok('17g "Value today" typed: not named', !r[0] && !r[1], r); r = await go({ deal: { fund: 'btl' } }); ok('17g on a mortgage not recorded yet: named among the planned ones', /1 Test Street/.test(r[0]) && !r[1], r); r = await go({ deal: { fund: 'bridge' } }); ok('17g on a bridge: as before', !r[0] && !r[1], r); await A.ctx.close();
  });

  // ---------- Saved data: a phone still on v57, and records it saved ----------
  await part('S a phone still on v57 loses nothing, and neither does v58', async () => {
    const c = new Cloud(), A = await app('A', { cloud: c }), B = await app('B', { cloud: c }), T = GAS({ inspections: [{ id: 'old', date: ago(9).slice(0, 10), who: 'Dan', notes: 'v57', rooms: [] }], depEnd: { s: 'agreed', on: '2027-01-02', ref: 'Z' } }), base = LET(T, LOCK(T), { postcode: 'CH7 1AA', deal: { gdv: 1, rent: 850 }, defects: [{ id: 'd1', roomId: 'r1', desc: 'Leak', sev: 2, created: ago(9) }], contract: { stages: [], retentionPct: 5 } });
    await A.put('rooms', room({ name: 'Front' })); await A.put('properties', base); await A.signIn(); await B.signIn(); await A.sync(); await B.sync();
    // each shape v58 adds, on one phone; on the other, a v57 edit to the same part of the record
    const a = await A.prop(), t = a.tenancy; await A.patch('properties', 'p1', { deal: { ...a.deal, wales: true, walesPc: 'CH' }, defects: [{ ...a.defects[0], inspGone: '2027-01-02' }], inv: { ...a.inv, lock: { ...a.inv.lock, docs: { gsc: { date: '2026-12-20', how: 'email' } } }, corr: [{ id: 'k1', at: ago(0), f: 'doc', k: 'd.gsc', from: 'a', to: 'b' }] },
      tenancy: { ...t, docsAt: { ...t.docsAt, pi: { ...t.docsAt.pi, asked: 1 } }, depEnd: { ...t.depEnd, kept: 40 }, inspections: [{ ...t.inspections[0], changed: ago(0) }, { id: 'new', date: ago(1).slice(0, 10), rec: ago(1), who: 'Dan', notes: '', rooms: [] }] } });
    const b = await B.prop(), u = b.tenancy; await B.patch('properties', 'p1', { deal: { ...b.deal, rent: 900 }, defects: [{ ...b.defects[0], sev: 3 }], inv: { ...b.inv, corr: [{ id: 'k2', at: ago(0), f: 'date', from: 'x', to: 'y' }] }, tenancy: { ...u, docsAt: { ...u.docsAt, pi: { ...u.docsAt.pi, how: 'post' } }, depEnd: { ...u.depEnd, ref: 'Y' }, inspections: [{ ...u.inspections[0], notes: 'B' }] }, contract: { ...b.contract, retentionPct: 3 } });
    await A.sync(); await B.sync(); await A.sync(); for (const [n, X] of [['A', A], ['B', B]]) { const p = await X.prop(), y = p.tenancy, I = id => y.inspections.find(x => x.id === id) || {};
      ok(`S phone ${n}: what v58 added is all there`, p.deal.wales === true && p.deal.walesPc === 'CH' && p.defects[0].inspGone === '2027-01-02' && p.inv.lock.docs?.gsc?.date === '2026-12-20' && !!y.docsAt.pi.asked && y.depEnd.kept === 40 && !!I('old').changed && !!I('new').rec, p);
      ok(`S phone ${n}: and what v57 changed beside it`, p.deal.rent === 900 && p.defects[0].sev === 3 && y.docsAt.pi.how === 'post' && y.depEnd.ref === 'Y' && I('old').notes === 'B' && p.contract.retentionPct === 3 && !('retentionMonths' in p.contract) && p.inv.corr.map(x => x.id).sort().join() === 'k1,k2', p); }
    await A.ctx.close(); await B.ctx.close();
  });
  await part('S records v57 saved open unchanged', async () => {
    const A = await app(), T = GAS({ inspections: [{ id: 'old', date: ago(9).slice(0, 10), who: 'Dan', notes: 'v57', rooms: [] }], depEnd: { s: 'agreed', on: '2027-01-02', ref: 'Z' } }); await A.put('rooms', room({ name: 'Front', px: 0, py: 0 }) /* placed on the plan already: the plan places a new room once, as v57 did */); await A.put('works', line()); await A.put('properties', LET(T, LOCK(T), { postcode: 'CH7 1AA', defects: [{ id: 'd1', roomId: 'r1', desc: 'Leak', sev: 2, created: ago(9) }], builders: [{ id: 'b1', name: 'Bob', lump: 9000 }], contractor: 'b1', contract: { stages: [{ id: 's1', name: 'First', pct: 50 }], retentionPct: 5, variations: [] } }));
    const snap = async () => JSON.stringify([await A.all('properties'), await A.all('rooms'), await A.all('works')]), was = await snap(), moved = [];
    for (const h of ['', 'p/p1', 'p/p1/deal', 'p/p1/works', 'p/p1/builders', 'p/p1/checks', 'p/p1/let', 'p/p1/inventory', 'p/p1/defects', 'p/p1/edit', 'p/p1/print/builder', 'p/p1/print/snags', 'p/p1/print/contract', 'p/p1/print/inventory', 'p/p1/print/inspection/old', 'settings']) { await A.open(h, h ? h.endsWith('edit') || h === 'settings' ? 'main' : undefined : 'main'); const n = await snap(); if (n !== was) { const i = [...n].findIndex((x, j) => x !== was[j]); moved.push(h, was.slice(i - 80, i + 160), n.slice(i - 80, i + 160)); break; } }
    ok('S sixteen screens and papers opened: nothing in the records moved', !moved.length, moved); ok('S no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await close(); fs.rmSync(tmp, { recursive: true, force: true }); console.log(`\n${checks - fails} of ${checks} passed in ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(fails ? 1 : 0);
})();

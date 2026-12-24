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
  // two phones, one house with n photos; A deletes it, B kept working on it (or not: keep = false)
  const pair = async (n, keep = true) => {
    const c = new Cloud(), A = await app('A', { cloud: c }), B = await app('B', { cloud: c }); await A.put('properties', prop()); await A.put('rooms', room());
    for (let i = 0; i < n; i++) await A.photo({ id: 'ph' + i, propertyId: 'p1', roomId: 'r1' });
    await A.signIn(); await B.signIn(); await A.sync(); await B.sync();
    await A.run(async (_, { db }) => { await db.delProp('p1'); }); if (keep) await B.patch('properties', 'p1', { notes: 'still working on this one' });
    await A.sync(); await A.sync(); return { c, A, B, end: async () => { await A.ctx.close(); await B.ctx.close(); } };
  };

  // ---------- Group 1: lost data ----------
  await part('1a the 30-day clean-up keeps the photos of a house another phone kept', async () => {
    const { c, A, B, end } = await pair(20); await B.sync(); await B.sync(); const before = pics(c);
    ok('1a (set up) B kept the house, and its 40 files are in the cloud', before === 40 && !c.row('properties', 'p1').deleted && await cnt(B) === 20, [before, await cnt(B)]);
    await age(A, 31); let once = 0; await A.ctx.route(/authenticated.*ph\d+\.jpg/, r => !once++ ? r.abort('connectionreset') : r.fallback());
    await A.sync(); await A.sync(true); await B.sync(true);
    ok('1a after 31 days, with one download dropped, all 40 files are still in the cloud', pics(c) === 40, pics(c));
    const N = await app('N', { cloud: c }); await N.signIn(); await N.sync(true); ok('1a and a new phone gets all 20 photos', await cnt(N) === 20, await cnt(N));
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
    ok('1e 999 deleted photos go, the one that is live keeps its two files', left.length === 2 && left.every(k => /old7[._]/.test(k)), left.slice(0, 9));
    ok('1e a photo deleted for real is still purged', pics(c) === 0, pics(c)); ok('1e in batches the storage service takes (300 files or fewer at a time)', bodies >= 10 && most <= 300, [bodies, most]);
    ok('1e both lists are empty', !(await A.get('settings', 'fileTrash')).items.length && !(await B.get('settings', 'fileTrash')).items.length); await end();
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
      fs.writeFileSync(F('full.json'), lines.join('\n')); B = await app('B', { init: () => { let n = 0; const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (o, ...a) { if (this.name === 'photos' && window.__full !== false && ++n > 5) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); return put.call(this, o, ...a); }; } });
      await B.restore(F('full.json'), '#rsmiss'); await B.until(() => B.dialogs.length); const say = B.dialogs.join(' ');
      ok('2 a full phone says what came back and how to carry on', /ran out of space/.test(say) && /Restored 5 photos and 2 other items/.test(say) && /Add only what's missing/.test(say), say);
      await B.pg.evaluate(() => { window.__full = false; }); await B.pg.click('[href="#/settings"]').catch(() => {}); await B.pg.goto(U0 + '#/settings'); await B.pg.waitForSelector('#imp'); const [fc] = await Promise.all([B.pg.waitForEvent('filechooser'), B.pg.click('#imp')]); await fc.setFiles(F('full.json')); await B.pg.click('#rsmiss');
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
  // NEXT
  await close(); fs.rmSync(tmp, { recursive: true, force: true }); console.log(`\n${checks - fails} of ${checks} passed in ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(fails ? 1 : 0);
})();

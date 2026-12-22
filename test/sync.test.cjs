// v37 "don't lose anything", sync half: two phones on one pretend account (test/mock-supabase.cjs), and a second account on one phone.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/sync.test.cjs
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
const seen = [], ph = async (c, n) => { const x = await phone(c, n); seen.push([c, x]); return x; };
// two phones signed in to the same account, both holding property p1 with room r1
async function pair(o = {}) {
  const c = new Cloud(), A = await ph(c, 'A'), B = await ph(c, 'B');
  await A.put('properties', prop(o.prop)); await A.put('rooms', room(o.room)); for (const w of o.works || []) await A.put('works', w);
  await A.signIn(); await B.signIn(); await A.sync();
  return { c, A, B, settle: async () => { for (const x of [A, B, A, B]) await x.sync(); }, end: async () => { await A.ctx.close(); await B.ctx.close(); } };
}
const work = o => ({ id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'Sill', unit: 'item', qty: 1, rate: 100, status: 'planned', qtyMode: 'manual', created: '2026-01-02T00:00:00.000Z', ...o });
(async () => {
  // ---- INT-2, INT-12: a screen left open must not put old values back
  { const { A, B, end } = await pair({ prop: { agent: 'old agent' }, room: { length: '3', width: '3', notes: 'old' }, works: [work()] });
    await B.go('p/p1/r/r1'); await B.pg.focus('#rf [name=notes]'); /* mid-typing, so the screen isn't redrawn */ await A.patch('rooms', 'r1', { length: '4.25', cond: { walls: 'replace' } }); await A.patch('works', 'w1', { status: 'done', rate: 250 }); await A.sync(); await B.sync();
    await B.pg.fill('#rf [name=notes]', 'typed on B'); await B.pg.dispatchEvent('#rf [name=notes]', 'change'); await nap(400);
    const r = await B.get('rooms', 'r1'); ok('open room: a note typed after a sync keeps the size and condition that arrived', r.notes === 'typed on B' && r.length === '4.25' && r.cond?.walls === 'replace', r);
    await A.go('p/p1/edit'); await A.pg.focus('#pf [name=notes]'); await B.patch('properties', 'p1', { agent: 'new agent', status: 'bought' }); await B.sync(); await A.sync();
    await A.pg.fill('#pf [name=notes]', 'from the form'); await A.pg.click('#pf button.primary'); await nap(500);
    const p = await A.get('properties', 'p1'); ok('Edit property: saving writes only what was changed on the form', p.agent === 'new agent' && p.status === 'bought' && p.notes === 'from the form', p);
    await end(); }
  { const { A, B, end } = await pair({ works: [work()] });
    await B.go('p/p1/r/r1'); await B.pg.click('[data-wid=w1] summary'); const f = B.pg.locator('[data-wid=w1] [data-f=desc]'); await f.focus(); await A.patch('works', 'w1', { status: 'done', rate: 250 }); await A.sync(); await B.sync();
    await f.fill('Sill in oak'); await f.dispatchEvent('change'); await nap(400);
    const w = await B.get('works', 'w1'); ok('open works item: a new description keeps the price and status that arrived', w.desc === 'Sill in oak' && w.status === 'done' && w.rate === 250, w); await end(); }

  // ---- INT-3: both phones made the same record before ever syncing
  { const c = new Cloud(), A = await ph(c, 'A'), B = await ph(c, 'B');
    await A.put('properties', prop({ agent: 'on A', payments: [{ id: 'pA', amount: 3000 }] })); await nap(20); await B.put('properties', prop({ notes: 'on B', payments: [{ id: 'pB', amount: 50 }] }));
    await A.signIn(); await B.signIn(); await A.sync(); await B.sync();
    for (const x of [A, B]) { const p = await x.get('properties', 'p1'); ok(`no agreed copy: phone ${x.name} has both sides`, p.agent === 'on A' && p.notes === 'on B' && p.payments?.length === 2, p); }
    await A.run(async (_, { db }) => { const p = await db.get('properties', 'p1'); delete p.agent; p.payments = p.payments.filter(x => x.id !== 'pB'); await db.put('properties', p); });
    await A.sync(); await B.sync(); const p = await B.get('properties', 'p1'); ok('with an agreed copy, a cleared field and a deleted payment still go', !p.agent && p.payments.length === 1, p);
    await A.ctx.close(); await B.ctx.close(); }

  // ---- INT-4: another phone writes between this one's pull and its push
  { const { c, A, B, settle, end } = await pair(); await A.patch('properties', 'p1', { agent: 'A edit' });
    let done; c.before = async (kind, what, p) => { if (p !== A || what !== 'properties:p1' || done) return; done = true; const r = c.row('properties', 'p1'); c.write('u-dan', { ...r, data: { ...r.data, price: 90000, payments: [{ id: 'x', amount: 3000 }], updatedAt: new Date().toISOString() } }); };
    await A.sync(); const d = c.row('properties', 'p1').data; ok('a write that lands mid-push is merged, not overwritten', done && d.agent === 'A edit' && d.price === 90000 && d.payments?.length === 1, d);
    ok('the stale write was refused by the version check', c.log.some(l => l[0] === 'A' && l[1] === 'PATCH missed'), c.log.slice(-6)); await settle();
    const a = await A.get('properties', 'p1'), b = await B.get('properties', 'p1'); ok('both phones end the same', [a, b].every(x => x.agent === 'A edit' && x.price === 90000 && x.payments.length === 1), { a, b });
    c.before = null; await A.put('rooms', room({ id: 'r2', name: 'New room' })); const s = await A.sync(); ok('a new record still uploads', c.row('rooms', 'r2') && !s.error && !s.pending, s);
    let n = 0; c.before = async (kind, what, p) => { if (p === A && what === 'rooms:r1') { n++; c.write('u-dan', { ...c.row('rooms', 'r1'), data: { ...c.row('rooms', 'r1').data, length: String(n) } }); } };
    await A.patch('rooms', 'r1', { notes: 'keep me' }); const t = await A.sync(); ok('a record that never stops changing gives up, stays queued and says so', n >= 5 && t.pending === 1 && /Another device/.test(t.error || ''), { n, t });
    c.before = null; await A.sync(); ok('and goes up on the next sync', c.row('rooms', 'r1').data.notes === 'keep me', c.row('rooms', 'r1')); await end(); }

  // ---- INT-6, INT-7: a photo that won't download
  for (const status of [500, 400]) { const { c, A, B, end } = await pair(); await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1' }); await A.sync(); c.badFile = { re: /ph1\.jpg/, status };
    await B.patch('rooms', 'r1', { notes: 'B note' }); const s = await B.sync();
    ok(`photo download ${status}: the rest still syncs, and it is counted as missing`, c.row('rooms', 'r1').data.notes === 'B note' && !s.pending && s.missing === 1 && !(await B.all('photos')).length, s);
    await B.go('settings'); await B.pg.waitForSelector('#syncbox .kv'); ok(`photo download ${status}: Settings says so`, /Not downloaded\s*1 photo or voice note/.test(await B.pg.innerText('#syncbox')), await B.pg.innerText('#syncbox'));
    if (status === 500) { for (let i = 0; i < 4; i++) await B.sync(); const f = (await B.get('settings', 'fileRetry')).items[0]; ok('it backs off between tries', f.n === 2 && f.next - Date.now() > 60000, f); }
    c.badFile = null; await B.pg.click('#syncnow'); await nap(600); const e = await B.idle(); ok(`photo download ${status}: Sync now fetches it`, (await B.all('photos')).length === 1 && !e.missing, e); await end(); }

  // ---- INT-8: delete against edit
  const parts = async x => [(await x.all('properties')).length, (await x.all('rooms')).length, (await x.all('works')).length, (await x.all('photos')).length];
  const del = x => x.run(async (_, { db }) => db.delProp('p1'));
  { const { c, A, B, settle, end } = await pair({ works: [work()] }); await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1' }); await A.sync(); await B.sync();
    await del(A); await nap(30); await B.patch('properties', 'p1', { notes: 'later edit on B' }); await settle();
    ok('deleted on A, property edited later on B: it comes back whole on both', String(await parts(A)) === '1,1,1,1' && String(await parts(B)) === '1,1,1,1' && (await A.get('properties', 'p1')).notes === 'later edit on B', [await parts(A), await parts(B)]);
    await B.patch('properties', 'p1', { notes: 'older edit' }); await nap(30); await del(A); await settle();
    ok('edited on B, then deleted on A: it stays deleted on both, with nothing left behind', String(await parts(A)) === '0,0,0,0' && String(await parts(B)) === '0,0,0,0', [await parts(A), await parts(B)]);
    ok('the last copy is kept in the cloud', c.row('rooms', 'r1').deleted && c.row('rooms', 'r1').data.name === 'Front' && c.row('properties', 'p1').data.address === '1 Test Street', c.row('rooms', 'r1')); await end(); }
  { const { c, A, B, settle, end } = await pair(); await del(A); await nap(30); await B.patch('rooms', 'r1', { notes: 'room note after the delete' }); await settle();
    ok('property deleted, one of its rooms edited later: no orphan room: it all comes back on both, with the note (v40)', String(await parts(A)) === '1,1,0,0' && String(await parts(B)) === '1,1,0,0' && (await A.get('rooms', 'r1')).notes === 'room note after the delete' && !c.row('properties', 'p1').deleted && !c.row('rooms', 'r1').deleted && c.row('rooms', 'r1').data.notes === 'room note after the delete', [await parts(A), await parts(B), c.row('rooms', 'r1')]); await end(); }
  { const { A, B, settle, end } = await pair(); await A.run(async (_, { db }) => db.del('rooms', 'r1')); await nap(30); await B.patch('rooms', 'r1', { notes: 'later' }); await B.sync(); await settle();
    ok('room deleted on A, edited later on B: the edit survives on both', (await A.get('rooms', 'r1'))?.notes === 'later' && (await B.get('rooms', 'r1'))?.notes === 'later', await A.all('rooms')); await end(); }

  // ---- INT-9: Replace with the backup, through Settings
  { const { c, A, B, settle, end } = await pair({ room: { notes: 'as backed up' } }); const data = { app: 'point-survey', version: 1, exported: new Date().toISOString(), properties: [await A.get('properties', 'p1')], rooms: [await A.get('rooms', 'r1')] };
    await nap(30); await B.patch('rooms', 'r1', { notes: 'later edit on B' }); await B.sync(); await A.sync();
    await A.go('settings'); const [fc] = await Promise.all([A.pg.waitForEvent('filechooser'), A.pg.click('#imp')]); await fc.setFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
    await A.pg.waitForSelector('#rsall'); ok('the dialog says other devices change too', /other devices change to it too/.test(await A.pg.innerText('dialog')), await A.pg.innerText('dialog'));
    await A.pg.click('#rsall'); await nap(600); await settle();
    ok('Replace with the backup wins on both phones and in the cloud', (await A.get('rooms', 'r1')).notes === 'as backed up' && (await B.get('rooms', 'r1')).notes === 'as backed up' && c.row('rooms', 'r1').data.notes === 'as backed up', [await A.get('rooms', 'r1'), await B.get('rooms', 'r1')]); await end(); }

  // ---- SEC-3, INT-19: someone else signs in on this phone
  { const c = new Cloud(), A = await ph(c, 'A'); await A.put('properties', prop()); await A.put('rooms', room()); await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1' }); await A.signIn('dan'); await A.sync();
    c.write('u-sam', { store: 'properties', id: 'p9', data: prop({ id: 'p9', address: '9 Sam Road' }), deleted: false });
    await A.run(async (_, { S }) => S.signOut()); await A.patch('rooms', 'r1', { notes: 'not uploaded' });
    const sams = () => [...c.rows.values()].filter(r => r.owner === 'u-sam' && r.id !== 'p9').length + [...c.files.keys()].filter(f => f.startsWith('u-sam')).length;
    const login = async () => { await A.go('settings'); await A.pg.waitForSelector('#syncbox input[name=email]'); await A.pg.fill('#syncbox [name=email]', 'sam@test.invalid'); await A.pg.fill('#syncbox [name=password]', 'password1'); await A.pg.locator('#syncbox form button').first().click(); await A.pg.waitForSelector('#acsep'); };
    await login(); const t = await A.pg.innerText('dialog'); ok('a different account is asked about first, naming the last one and what would be lost', /holds data from dan@test\.invalid/.test(t) && /1 change hasn't uploaded/.test(t), t);
    ok('nothing goes up while the question is open', !sams()); await A.pg.setViewportSize({ width: 320, height: 640 });
    const box = await A.pg.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, dlg: document.querySelector('dialog').scrollWidth - document.querySelector('dialog').clientWidth, h: ['acsep', 'acadd', 'accan'].map(i => document.getElementById(i).offsetHeight) }));
    ok('the question fits a 320px phone with 44px buttons', box.over <= 0 && box.dlg <= 0 && box.h.every(h => h >= 44), box); await A.pg.setViewportSize({ width: 390, height: 664 });
    await A.pg.click('#accan'); await nap(500); ok('Cancel: not signed in, nothing uploaded, data still here', !sams() && !(await A.run(async (_, { S }) => S.state.user)) && (await A.all('properties')).length === 1 && /Nothing was uploaded/.test(await A.pg.innerText('#syncbox')), sams());
    await login(); await A.pg.click('#acsep'); await nap(900); await A.idle(); const ps = await A.all('properties');
    ok('Keep it separate: this phone is emptied, then loads the new account', !sams() && ps.length === 1 && ps[0].id === 'p9' && !(await A.all('rooms')).length && !(await A.all('photos')).length, ps);
    ok("the first account's cloud is untouched", !c.row('properties', 'p1').deleted && !c.row('rooms', 'r1').deleted && c.files.has('u-dan/ph1.jpg')); await A.ctx.close(); }
  { const c = new Cloud(), A = await ph(c, 'A'); await A.put('properties', prop()); await A.photo({ id: 'ph1', propertyId: 'p1' }); await A.signIn('dan'); await A.sync(); await A.run(async (_, { S }) => S.signOut());
    const how = await A.run(async (_, { S }) => { const r = await S.signIn('sam@test.invalid', 'password1', async () => 'add'); return r; }); await A.idle();
    ok('Add it to this account: data and photo file go to the new account', c.row('properties', 'p1', 'u-sam') && c.files.has('u-sam/ph1.jpg'), how); await A.run(async (_, { S }) => S.signOut());
    let asked = false; await A.run(async (_, { S }) => { await S.signIn('sam@test.invalid', 'password1', async () => { throw new Error('asked'); }); }).catch(() => { asked = true; }); ok('the same account signing back in is not asked', !asked); await A.ctx.close(); }

  ok('no page errors', !seen.some(([, x]) => x.errs.length), seen.flatMap(([, x]) => x.errs));
  ok('nothing tried to reach an outside service', !seen.some(([c]) => c.stray.length), seen.flatMap(([c]) => c.stray));
  await close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.stack); await close(); process.exit(1); });

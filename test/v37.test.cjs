// v37 "don't lose anything", this phone: a dropped or outdated database connection, text still being typed when the app is hidden,
// Undo for rooms, builders and Purchase items, and what is kept when a room or builder goes.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/v37.test.cjs
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
const seen = [], c = new Cloud(); // never signed in to: it only makes sure nothing leaves this machine
async function solo(p = {}) {
  const A = await phone(c); seen.push(A);
  await A.pg.addInitScript(() => { const open = IDBFactory.prototype.open; window.__dbs = []; IDBFactory.prototype.open = function (...a) { if (window.__noopen) throw new DOMException('Internal error opening backing store', 'UnknownError'); const r = open.apply(this, a); r.addEventListener('success', () => window.__dbs.push(r.result)); return r; }; });
  await A.pg.reload(); await nap(300); await A.put('properties', prop(p)); await A.put('rooms', room());
  A.bar = async () => (await A.pg.locator('#saveerr').count()) ? A.pg.innerText('#saveerr') : ''; A.click = s => A.pg.locator(s).first().evaluate(e => e.click()); A.undo = async () => { await A.pg.locator('button', { hasText: /^Undo$/ }).first().evaluate(e => e.click()); await nap(600); };
  A.text = async s => (await A.pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  return A;
}
const work = o => ({ id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'Sill', unit: 'item', qty: 1, rate: 100, status: 'planned', qtyMode: 'manual', created: '2026-01-02T00:00:00.000Z', ...o });
(async () => {
  // ---- INT-1: the database connection
  { const A = await solo(); await A.go('p/p1/r/r1'); await A.pg.evaluate(() => window.__dbs.forEach(d => d.close()));
    await A.pg.fill('#rf [name=length]', '4.2'); await A.pg.dispatchEvent('#rf [name=length]', 'change'); await nap(500);
    ok('dropped connection: the size typed next is saved on a fresh one', (await A.get('rooms', 'r1')).length === '4.2' && !(await A.bar()), [await A.get('rooms', 'r1'), await A.bar()]);
    await A.pg.evaluate(() => { window.__noopen = true; window.__dbs.forEach(d => d.close()); });
    await A.pg.fill('#rf [name=length]', '4.4'); await A.pg.dispatchEvent('#rf [name=length]', 'change'); await nap(500); ok('database won\'t open at all: the red Not saved bar shows', /Not saved/.test(await A.bar()), await A.bar());
    await A.pg.evaluate(() => { location.hash = '#/p/p1/rooms'; }); await nap(500); const t = await A.text('#app'); ok('and the error screen doesn\'t say the data is safe', /couldn't open/.test(t) && /was not saved/.test(t) && !/Your data is safe/.test(t), t); await A.ctx.close(); }
  { const A = await solo(); await A.go('p/p1/edit');
    await A.pg.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw new DOMException('full', 'QuotaExceededError'); }; });
    await A.pg.fill('#pf [name=address]', '9 Retry Road'); await A.click('#pf [type=submit], #pf button.primary'); await nap(500);
    ok('Edit property: a failed save shows Not saved', /Not saved/.test(await A.bar()), await A.bar());
    await A.pg.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
    await A.click('#pf [type=submit], #pf button.primary'); await nap(600);
    ok('and tapping Save again saves the same change', (await A.get('properties', 'p1')).address === '9 Retry Road', (await A.get('properties', 'p1')).address); await A.ctx.close(); }
  { const A = await solo({ status: 'accepted' }); await A.go('p/p1/edit');
    await A.pg.fill('#pf [name=address]', '3 Accepted Road'); await A.click('#pf [type=submit], #pf button.primary'); await nap(600);
    const p = await A.get('properties', 'p1'); ok('Edit property: an address change on an accepted property does not start the purchase clock', p.address === '3 Accepted Road' && !p.purchase?.ms?.accepted?.date, [p.address, p.purchase]); await A.ctx.close(); }
  { const A = await solo(); await A.go('p/p1/r/r1'); const p2 = await A.ctx.newPage(); await p2.goto(U + 'manifest.json');
    await p2.evaluate(() => new Promise((r, j) => { const q = indexedDB.open('point-survey', 99); q.onsuccess = () => { q.result.close(); r(); }; q.onerror = () => j(q.error); }));
    await A.pg.fill('#rf [name=length]', '4.2'); await A.pg.dispatchEvent('#rf [name=length]', 'change'); await nap(500); await A.pg.setViewportSize({ width: 320, height: 640 });
    ok('a newer version has the database: it says to reload', /Reload to finish the update/.test(await A.bar()), await A.bar());
    const g = await A.pg.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, h: [...document.querySelectorAll('#saveerr button')].map(b => [b.offsetWidth, b.offsetHeight]) })); ok('the bar fits 320px with 44px buttons', g.over <= 0 && g.h.length === 2 && g.h.every(x => x[0] >= 44 && x[1] >= 44), g); await A.ctx.close(); }

  // ---- INT-10: hidden while a field is part-typed
  { const A = await solo({ status: 'let', tenancy: { docs: {} }, deal: {} }); await A.put('works', work());
    const hide = async () => { await A.pg.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.visibilityState; }); await nap(400); };
    await A.go('p/p1/r/r1'); await A.pg.click('[data-wid=w1] summary'); await A.pg.fill('[data-wid=w1] [data-f=spec]', 'dictated spec'); await hide(); ok('hidden mid-typing: works spec', (await A.get('works', 'w1')).spec === 'dictated spec');
    await A.go('p/p1/let'); await A.pg.fill('#tenf [data-t=tenants]', 'Jane'); await hide(); ok('hidden mid-typing: tenant name', (await A.get('properties', 'p1')).tenancy?.tenants === 'Jane');
    await A.go('p/p1/deal'); await A.pg.fill('[data-d=reservation]', '777'); await hide(); ok('hidden mid-typing: deal figure', +(await A.get('properties', 'p1')).deal?.reservation === 777); await A.ctx.close(); }

  // ---- INT-5: deleting a room
  { const A = await solo({ defects: [{ id: 'd1', element: 'Damp', roomId: 'r1', desc: 'x', sev: 2, photoId: 'pd' }], builders: [{ id: 'b1', name: 'Joe', quote: {}, lines: { w1: { p: 900, s: 'inc' }, w3: { p: 50, s: 'inc' } } }], contractor: 'b1' });
    for (const w of [work({ desc: 'Done job', rate: 900, status: 'done' }), work({ id: 'w2', desc: 'Only an idea' }), work({ id: 'w3', desc: 'House job', roomId: null })]) await A.put('works', w);
    await A.put('receipts', { id: 'rc', propertyId: 'p1', roomId: 'r1', amount: 120, date: '2026-12-01', cat: 'materials', supplier: 'Screwfix', photoId: 'pr' }); await A.put('snags', { id: 's1', propertyId: 'p1', roomId: 'r1', desc: 'Chipped sill', status: 'open', rag: 'r', photoId: 'ps', created: '2026-01-03T00:00:00.000Z' });
    for (const o of [{ id: 'pr', stage: 'receipt' }, { id: 'pd', defectId: 'd1' }, { id: 'ps', snagId: 's1' }, { id: 'plain' }]) await A.photo({ propertyId: 'p1', roomId: 'r1', ...o });
    const snap = async () => { const o = {}; for (const s of ['properties', 'rooms', 'works', 'photos', 'receipts', 'snags']) o[s] = (await A.all(s)).map(({ updatedAt, blob, thumb, ...x }) => x).sort((a, b) => a.id < b.id ? -1 : 1); return o; }, sort = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v);
    const before = await snap(); A.yes = false; await A.go('p/p1/r/r1'); await A.click('#delroom'); await nap(400); ok('delete room: No changes nothing', sort(await snap()) === sort(before)); A.yes = true; A.dialogs.length = 0;
    await A.click('#delroom'); await nap(900); const after = await snap(), d = A.dialogs[0] || '';
    ok('the question names what goes and what stays', /1 photo and 1 planned works item/.test(d) && /Kept under Whole house: 1 works item .*3 photos/s.test(d), d);
    ok('receipt, snag and defect photos stay; the room\'s own photo goes', String(after.photos.map(x => x.id)) === 'pd,pr,ps' && after.photos.every(x => x.roomId === null), after.photos);
    ok('done and priced work stays, labelled; the unpriced idea goes', after.works.map(w => w.desc).join() === 'Done job (Front),House job', after.works);
    ok('a receipt, a snag and a defect stay without the room', !after.rooms.length && after.receipts[0].roomId === null && after.snags[0].roomId === null && after.properties[0].defects[0].roomId === null, after);
    await A.undo(); const back = await snap(); ok('Undo puts the room and everything in it back', sort(back) === sort(before), { back, before });
    const size = await A.run(async (_, { db }) => (await db.get('photos', 'plain')).blob.size); ok('with its photo file', size > 0, size);
    await A.go('p/p1/r/r1'); await A.click('#delroom'); await nap(900); await A.go('p/p1/costs'); ok('the receipt still shows in Costs', /Screwfix/.test(await A.text('#app'))); await A.go('p/p1/snags'); ok('the snag still shows in Snags', /Chipped sill/.test(await A.text('#app'))); await A.ctx.close(); }

  { const A = await solo({ builders: [{ id: 'b2', name: 'Per room', quote: { r1: 1200 } }] }); await A.put('works', work()); await A.go('p/p1/r/r1'); await A.click('#delroom'); await nap(900); const b = async () => (await A.get('properties', 'p1')).builders[0].quote;
    ok('one price for the room: its works stay and the price moves to Whole house', (await A.all('works'))[0]?.roomId === null && JSON.stringify(await b()) === '{"house":1200}', await b()); await A.undo(); ok('and Undo puts the price back on the room', JSON.stringify(await b()) === '{"r1":1200}', await b()); await A.ctx.close(); }

  // ---- INT-23: removing a builder
  { const A = await solo({ contractor: 'b1', builders: [{ id: 'b1', name: 'Joe <b>', lump: 5000, quote: {} }, { id: 'b2', name: 'Unpaid', lump: 1, quote: {} }], payments: [{ id: 'x', amount: 500, date: '2026-12-01', desc: 'Deposit', builderId: 'b1' }] });
    const rm = async n => { await A.go('p/p1/builders'); await A.pg.evaluate(n => [...document.querySelectorAll('[data-bact]')].filter(b => b.dataset.bact !== 'choose')[n].click(), n); await nap(600); };
    await rm(1); ok('a builder never paid goes without a question', !A.dialogs.length && (await A.get('properties', 'p1')).builders.length === 1, A.dialogs); await A.undo(); ok('and Undo brings them back', (await A.get('properties', 'p1')).builders.length === 2);
    await rm(0); let p = await A.get('properties', 'p1'); ok('a paid one asks first, and the payment is kept', /£500 you paid them stays/.test(A.dialogs[0] || '') && p.payments.length === 1 && p.contractor == null, [A.dialogs, p]);
    ok('the payment is labelled in Payments', /Deposit Joe <b> \(removed\)/.test(await A.text('#app')), await A.text('#app'));
    await A.undo(); p = await A.get('properties', 'p1'); ok('Undo restores the builder, their price and that they were chosen', p.contractor === 'b1' && p.builders[0].lump === 5000 && !p.payments[0].builderName, p);
    await rm(0); await A.go('p/p1/costs'); ok('and in Costs', /Joe <b> \(removed\)/.test(await A.text('#app')), await A.text('#app')); await A.ctx.close(); }

  // ---- UX-4: the Purchase tab
  { const A = await solo({ status: 'accepted', purchase: { contacts: [{ id: 'c1', role: 'Solicitor', name: 'Sue' }], before: [{ id: 'k1', text: 'Damp survey', fee: '' }], qs: [{ id: 'q1', text: 'Who owns the wall?' }], ms: {} } }); await A.go('p/p1/buy');
    ok('the contact form is folded away', !(await A.pg.isVisible('#bconf')) && (await A.pg.locator('.addcon > summary').boundingBox()).height >= 44);
    for (const [list, what] of [['contacts', 'Contact'], ['before', 'Check'], ['qs', 'Question']]) { const n = async () => (await A.get('properties', 'p1')).purchase[list].length; await A.click(`[data-del=${list}]`); await nap(500); const gone = await n(), t = await A.pg.locator('body').innerText(); await A.undo(); ok(`${what} deleted, then Undo`, gone === 0 && t.includes(what + ' deleted') && await n() === 1, [gone, await n()]); }
    await A.click('[data-del=contacts]'); await nap(400); await A.patch('properties', 'p1', { agent: 'changed since' }); await A.undo(); const p = await A.get('properties', 'p1'); ok('Undo keeps what changed in between', p.agent === 'changed since' && p.purchase.contacts.length === 1, p);
    await A.pg.click('.addcon > summary'); await A.pg.fill('#bconf [name=name]', 'Bob'); await A.pg.click('#bconf button'); await nap(400); ok('a contact can still be added', (await A.get('properties', 'p1')).purchase.contacts.length === 2);
    await A.pg.setViewportSize({ width: 320, height: 640 }); await A.pg.click('.addcon > summary'); const g = await A.pg.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, font: Math.min(...[...document.querySelectorAll('#bconf input, #bconf select')].map(e => parseFloat(getComputedStyle(e).fontSize))) })); ok('it fits 320px, fields at 16px', g.over <= 0 && g.font >= 16, g); await A.ctx.close(); }

  // ---- INT-18: a property goes in one step
  { const A = await solo(); await A.put('works', work()); await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1' }); await A.run(async (_, { db }) => db.delProp('p1')); const n = []; for (const s of ['properties', 'rooms', 'works', 'photos']) n.push((await A.all(s)).length); ok('deleting a property leaves nothing behind', String(n) === '0,0,0,0', n); await A.ctx.close(); }

  ok('no page errors', !seen.some(x => x.errs.length), seen.flatMap(x => x.errs)); ok('nothing tried to leave this machine', !c.stray.length && !c.log.length, c.stray);
  await close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.stack); await close(); process.exit(1); });

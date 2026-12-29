// v66: signing links for tenants. The app's side (Inventory tab), the tenant's page (sign.html), and what a hostile or odd reply can do.
//   test/run-all.sh v66      or      python3 -m http.server 8123 &   then   node test/v66.test.cjs   (SHOTS=dir keeps screenshots)
// The cloud is the mock's. The real database's rules are checked by test/links-db.sh.
const { phone, Cloud, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 900))); if (!c) fails++; };
const part = async (n, f) => { try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 900)); } };
const until = async (f, ms = 12000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(80); } while (Date.now() - t < ms); return v; };
const LOCK = '2026-12-01T10:00:00.000Z', PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const house = (o = {}) => prop({ address: '9 Cobden Street', postcode: 'L6 6AB', status: 'let', access: 'KEYSAFE 4417', notes: 'SECRETNOTE', tenancy: { tenants: 'Sam Obi, Ana Diaz', start: '2026-12-01', deposit: 900, scheme: 'TDS', rent: 7777, phone: '07700900111', keysN: '3', docs: { gsc: true } },
  inv: { date: '2026-12-01', rooms: {}, lockedAt: LOCK, out: { date: '', items: {} }, corr: [{ id: 'c1', at: '2026-12-03T10:00:00.000Z', f: 'c', from: 'Good', to: 'Fair', itemId: 'i1', item: 'Walls', roomId: 'r1', why: 'Missed a mark' }, { id: 'c2', at: '2026-12-03T10:00:00.000Z', f: 'tc', roomId: 'r1', from: '', to: 'OTHERCOMMENT' }],
    lock: { at: LOCK, address: '9 Cobden Street', postcode: 'L6 6AB', who: { company: 'Point PM', contact: '0151 000 0000' }, date: '2026-12-01', ten: { tenants: 'Sam Obi, Ana Diaz', start: '2026-12-01', deposit: 900, scheme: 'TDS', keysN: '3' }, rec: { 'm.gasmeter': '1234\n2026-12-01', 'd.gsc': 'Yes', 'c.gsc': '2026-11-01' }, docs: { gsc: { date: '2026-11-30', how: 'email' } }, alarms: [],
      rooms: [{ id: 'r1', name: 'Front <b>room</b>', type: 'living', items: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean', n: 'Small <i>mark</i>' }, { id: 'i2', name: 'Carpet', c: 'New', cl: 'Clean' }] }, { id: 'r2', name: 'Kitchen', type: 'kitchen', items: [{ id: 'i3', name: 'Hob', c: 'Good' }] }],
      photos: [{ id: 'ph1', roomId: 'r1', stage: 'after', caption: 'Mark by door', created: LOCK }, { id: 'gone', roomId: 'r2', stage: 'after', created: LOCK }] } }, ...o });

(async () => {
  const cloud = new Cloud(), A = await phone(cloud, 'A'), pg = A.pg; pg.setDefaultTimeout(20000);
  const shot = async (p, n) => { if (process.env.SHOTS) { await nap(400); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png`, fullPage: true }); } };
  const text = async (p, s) => (await p.locator(s).allInnerTexts()).join(' | ').replace(/\s+/g, ' ').trim(), dlg = 'dialog.modal', inv = async () => (await A.get('properties', 'p1')).inv;
  const open = async () => { await A.load('p/p1/inventory'); await pg.waitForSelector('#invhead'); }, link = n => [...cloud.signs.values()].find(l => l.signer === n);
  const url = l => pg.url().split('#')[0].replace(/[^/]*$/, '') + 'sign.html#' + l.token;
  const draw = async q => { const c = q.locator('.pad canvas'); await c.scrollIntoViewIfNeeded(); await nap(200); const b = await c.boundingBox(); await q.mouse.move(b.x + 30, b.y + 60); await q.mouse.down(); for (const [x, y] of [[80, 110], [120, 50], [180, 120], [240, 60]]) await q.mouse.move(b.x + x, b.y + y, { steps: 5 }); await q.mouse.up(); };
  const make = async n => { await open(); await pg.click(`[data-slnew="${n}"]`); await pg.click('#lkgo'); await pg.waitForSelector('#lkurl'); };
  await A.put('properties', house()); await A.put('rooms', room({ name: 'Front' })); await A.put('rooms', room({ id: 'r2', name: 'Kitchen', type: 'kitchen' })); await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1', stage: 'after', caption: 'Mark by door' });

  await part('1 making one', async () => {
    await open(); ok('1 a button for each tenant', await pg.locator('[data-slnew]').count() === 2); await pg.click('[data-slnew="Sam Obi"]'); ok('1 signed out, it says to sign in', /Sign in first/.test(await text(pg, dlg))); await pg.click('.mclose');
    await A.signIn(); await open(); await shot(pg, '1-tab'); await pg.click('[data-slnew="Sam Obi"]'); await pg.waitForSelector('#lkgo'); const T = await text(pg, dlg); await shot(pg, '1-make');
    ok('1 it says what they will and won\'t see', /They will see:.*2 areas with every note, 1 photo with captions, 1 correction/.test(T) && /They won't see: the rent/.test(T), T); ok('1 and that a photo is not on this phone', /1 photo in the record isn't on this phone/.test(T), T);
    await pg.click('#lkgo'); await pg.waitForSelector('#lkurl'); const l = link('Sam Obi'), u = await pg.inputValue('#lkurl'); await shot(pg, '1-share'); ok('1 the address ends in the token, after a #', u.endsWith(`/sign.html#${l.token}`) && /^[A-Za-z0-9_-]{43}$/.test(l.token), u);
    const S = JSON.stringify(l.pack); ok('1 nothing private is in it', !/SECRETNOTE|KEYSAFE|4417|7777|07700900111|OTHERCOMMENT/.test(S), S); ok('1 the record is, as locked, with the correction', l.pack.rooms[0].items[0].c === 'Good' && l.pack.rooms[0].items[0].fix[0].to === 'Fair' && l.pack.corr.length === 1 && l.pack.gone === 1 && l.pack.photos.length === 1 && /1234 on 1 Dec 2026/.test(S), l.pack);
    await pg.click('.mclose'); ok('1 the tab says it is not opened yet', /Sam Obi's link: made .*Not opened yet/.test(await text(pg, '[data-slst]')), await text(pg, '[data-slst]'));
  });

  let Q, q;
  await part('2 the tenant\'s page', async () => {
    Q = await phone(cloud, 'Q'); q = Q.pg; q.setDefaultTimeout(15000); await q.goto(url(link('Sam Obi'))); await q.waitForSelector('#send'); await until(() => q.locator('.ph img').count()); await shot(q, '2-page'); const T = await text(q, 'main');
    ok('2 it shows the record', /Check-in inventory from Point PM/.test(T) && /9 Cobden Street, L6 6AB/.test(T) && /Sam Obi, Ana Diaz/.test(T) && /£900 protected with TDS/.test(T) && /1234 on 1 Dec 2026/.test(T) && /Yes, 30 Nov 2026, by email/.test(T) && /Condition corrected 3 December 2026: Fair/.test(T) && /Missed a mark/.test(T), T);
    ok('2 what was typed shows as text, never as HTML', /Front <b>room<\/b>/.test(T) && /Small <i>mark<\/i>/.test(T) && !await q.locator('h2 b, .items i').count()); ok('2 it says a photo is missing', /1 photo in the record could not be included/.test(T)); ok('2 its owner sees it was opened', !!link('Sam Obi').opened_at);
    await q.locator('[data-room=r1] textarea').fill('The mark is bigger\nthan it says'); await q.fill('#end textarea', 'Thanks'); await q.click('#send'); ok('2 no signature: it says so', /Sign in the box/.test(await text(q, '#serr')) && !link('Sam Obi').signed_at);
    await q.reload(); await q.waitForSelector('#send'); ok('2 comments are still there after a reload', /bigger/.test(await q.locator('[data-room=r1] textarea').inputValue()) && await q.inputValue('#end input') === 'Sam Obi');
    await q.fill('#end input', ' '); await draw(q); await q.click('#send'); ok('2 no name: it says so', /full name/.test(await text(q, '#serr'))); await q.fill('#end input', 'Sam Obi'); await shot(q, '2-end');
    for (const w of [320, 390]) { await q.setViewportSize({ width: w, height: 700 }); ok(`2 it fits a screen ${w} wide`, await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
    const small = await q.evaluate(() => [...document.querySelectorAll('button, input, textarea')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.outerHTML.slice(0, 80))); ok('2 everything to tap is big enough', !small.length, small);
  });

  await part('3 the record changes while they read, then they sign', async () => {
    await A.run(async (_, { db }) => { const p = await db.get('properties', 'p1'); p.inv.corr.push({ id: 'c3', at: '2026-12-04T10:00:00.000Z', f: 'cl', from: 'Clean', to: 'Dirty', itemId: 'i2', item: 'Carpet', roomId: 'r1' }); await db.put('properties', p); }); await open(); ok('3 it says they have the earlier one', await pg.locator('[data-slold]').count() === 1);
    await pg.click('[data-sl=update]'); await pg.click('#lkgo'); await until(() => link('Sam Obi').pack.corr.length === 2); await until(async () => !await pg.locator('[data-slold]').count()); await until(() => link('Sam Obi').photos.size === 1); ok('3 updated, on the same link', !await pg.locator('[data-slold]').count() && link('Sam Obi').photos.has(link('Sam Obi').pack.photos[0].n));
    await q.click('#send'); await q.click('dialog .go'); await until(async () => /has been updated/.test(await text(q, 'dialog'))); ok('3 a signature for the old one is not taken: they read the new one', /has been updated/.test(await text(q, 'dialog')) && !link('Sam Obi').signed_at && /corrected 4 December 2026: Dirty/.test(await text(q, 'main'))); await q.click('dialog .go'); ok('3 with their comments kept', /bigger/.test(await q.locator('[data-room=r1] textarea').inputValue()));
    await draw(q); Q.offline = true; await q.click('#send'); ok('3 it asks first', /2 comments go with your signature/.test(await text(q, 'dialog'))); await q.click('dialog .go'); await until(async () => /Not sent/.test(await text(q, '#serr'))); ok('3 no signal: not sent, and it says so', !link('Sam Obi').signed_at); Q.offline = false;
    cloud.loseAnswer = true; await q.click('#send'); await q.click('dialog .go'); await until(async () => /Not sent/.test(await text(q, '#serr')) && !!link('Sam Obi').signed_at && !await q.isDisabled('#send')); await q.click('#send'); await q.click('dialog .go'); await until(async () => /Thank you/.test(await text(q, 'dialog')));
    ok('3 signed, and an answer lost on the way does not make it look like somebody else', /Thank you\. Your signature and 2 comments/.test(await text(q, 'dialog')), await text(q, 'dialog')); await q.click('dialog .go'); await shot(q, '3-signed'); await q.reload(); await q.waitForSelector('#signed'); ok('3 after that it can only be read', !await q.locator('#send, textarea').count() && /Signed on/.test(await text(q, '#signed')));
    ok('3 it went nowhere but our own cloud, with no page errors', !cloud.stray.length && !Q.errs.length, [cloud.stray, Q.errs]);
  });

  await part('4 looking it through', async () => {
    await A.load('p/p1/overview'); await A.sync(); await until(async () => /Sam Obi signed the check-in inventory/.test(await text(pg, '#app'))); ok('4 Overview says so', /Sam Obi signed the check-in inventory/.test(await text(pg, '#app'))); ok('4 nothing has changed by itself', !(await inv()).lock.signs);
    // v69: with nothing overdue it is the house's next step, on Overview and on Home, and is said once
    const was = await A.get('properties', 'p1'), dt = '2026-11-30', d1 = { date: dt, how: 'email' }; await A.put('properties', { ...was, compliance: Object.fromEntries(['gsc', 'eicr', 'epc'].map(k => [k, { s: 'done', date: dt, rating: 'C' }]).concat([['prs', { s: 'na' }]])), tenancy: { ...was.tenancy, rtr: dt, rtrs: [{ name: 'Sam Obi', on: dt }, { name: 'Ana Diaz', on: dt }], depReceived: '2026-12-01', depProtected: '2026-12-02', docs: { statement: true, gsc: true, eicr: true, epc: true, pi: true, info: true }, docsAt: { pi: d1, info: d1, gsc: d1, eicr: d1, epc: d1 } } });
    await A.load('p/p1/overview'); await pg.waitForSelector('#nextstep'); const card = await text(pg, '#nextstep'); ok('4 it is the next step', /Save the signed inventory Sam Obi signed it/.test(card), card); ok('4 and not listed again', !/signed the check-in inventory/.test(await text(pg, '#app'))); await A.load(''); await pg.waitForSelector('.card.prop'); ok('4 Home says it too', /Save the signed inventory/.test(await text(pg, '.nxline')), await text(pg, '.nxline')); await A.put('properties', was);
    await open(); await shot(pg, '4-tab'); ok('4 signed: it can\'t be updated any more', !await pg.locator('[data-sl=update]').count()); await pg.click('[data-sl=read]'); await pg.waitForSelector('#slsave'); const T = await text(pg, dlg); await shot(pg, '4-look'); ok('4 the name, the signature and the comments', /Sam Obi has signed/.test(T) && /The mark is bigger/.test(T) && /General Thanks/.test(T) && await pg.locator(`${dlg} .signimg`).count() === 1 && !await pg.locator('#slodd').count(), T);
    await pg.click('#slcancel'); ok('4 decide later: still waiting', !(await inv()).lock.signs && await pg.locator('[data-sl=read]').count() === 1); await pg.click('[data-sl=read]'); await pg.click('#slsave'); await until(async () => (await inv()).lock.signs?.length); const i = await inv(), s = i.lock.signs[0], l = link('Sam Obi');
    ok('4 it is in the locked record, with the server\'s time and what they saw', s.name === 'Sam Obi' && s.role === 'tenant' && s.via === 'link' && s.at === new Date(l.signed_at).toISOString() && s.seen === new Date(l.pack_at).toISOString(), s); ok('4 the comments are in the addendum, and the entries are as they were', i.corr.filter(x => x.f === 'tc').length === 3 && i.lock.rooms[0].items[0].c === 'Good' && i.corr.some(x => x.roomId === 'r1' && /bigger/.test(x.to)), i.corr);
    ok('4 not ticked as signed while Ana has not', !(await A.get('properties', 'p1')).tenancy.docs.inv); await until(async () => /is saved above/.test(await text(pg, '#signlinks'))); ok('4 it says it is saved', /Sam Obi's signature is saved above/.test(await text(pg, '#signlinks')) && !await pg.locator('[data-sl=read]').count());
    await A.load('p/p1/print/inventory'); await pg.waitForSelector('.print .sign'); const D = await text(pg, '.print'); ok('4 the PDF says how it was signed', /signed from a private link, on the record as it stood on/.test(D) && /The mark is bigger/.test(D), D.slice(-1500));
    await A.sync(); const B = await phone(cloud, 'B'); await B.signIn(); await B.sync(); await B.load('p/p1/inventory'); await B.pg.waitForSelector('#signlinks'); ok('4 the other phone has it, and nothing waiting', (await B.get('properties', 'p1')).inv.lock.signs.length === 1 && !await B.pg.locator('[data-sl=read]').count()); await B.ctx.close();
  });

  await part('5 a hostile or odd reply', async () => {
    await make('Ana Diaz'); await pg.click('.mclose'); const l = link('Ana Diaz'), bad = '<img src=x onerror="window.__bad=1">'; l.signed_at = cloud.now();
    for (const [n, r] of [['nothing', null], ['a list', []], ['no signature', { name: 'Ana Diaz' }], ['an SVG', { name: 'Ana Diaz', img: 'data:image/svg+xml;base64,QUJD' }], ['a broken-out picture', { name: 'Ana Diaz', img: PNG + '" onload="window.__bad=1' }], ['a huge one', { name: 'Ana Diaz', img: 'data:image/png;base64,' + 'A'.repeat(40000) }], ['no name', { img: PNG }]]) {
      l.reply = r; await A.sync(); await open(); await pg.click('[data-sl=read]'); await pg.waitForSelector('#slsave'); ok(`5 ${n}: it can't be saved`, await pg.isDisabled('#slsave') && /can't be read/.test(await text(pg, dlg))); await pg.click('#slcancel'); }
    l.reply = { name: 'Eve ' + bad, img: PNG, comments: [{ r: 'r1', t: bad }, { r: 'r1', t: 'twice' }, { r: '__proto__', t: 'nowhere' }, { r: 'r2', t: 5 }, null, 'x', { r: { a: 1 }, t: 'z'.repeat(5000) }] }; await open(); await pg.click('[data-sl=read]'); await pg.waitForSelector('#slsave'); const T = await text(pg, dlg);
    ok('5 markup is shown as text', T.includes('Eve <img src=x') && !await pg.locator(`${dlg} img:not(.signimg)`).count(), T); ok('5 a name that isn\'t on the tenancy is queried', /isn't a name on this tenancy/.test(await text(pg, '#slodd'))); await shot(pg, '5-odd'); await pg.click('#slsave'); await until(async () => (await inv()).lock.signs.length === 2);
    const i = await inv(), C = i.corr.filter(x => x.id.startsWith('k' + l.id)); ok('5 one comment a room, the rest as general, cut to length', C.length === 3 && C.filter(x => x.roomId === 'r1').length === 1 && C.every(x => x.to.length <= 1000), C); ok('5 Eve is not counted as Ana', !(await A.get('properties', 'p1')).tenancy.docs.inv);
    await open(); await A.load('p/p1/print/inventory'); await pg.waitForSelector('.print .sign'); ok('5 nothing ran', !await pg.evaluate(() => window.__bad) && !A.errs.length, A.errs);
  });

  await part('6 closing links', async () => {
    await open(); await pg.locator(`[data-slink="${link('Ana Diaz').id}"] [data-sl=off]`).click(); await until(() => !link('Ana Diaz')); ok('6 turned off, after asking; what was saved stays', !link('Ana Diaz') && /Turn off the link for Ana Diaz/.test(A.dialogs.at(-1)) && (await inv()).lock.signs.length === 2);
    for (const h of ['', '#x', '#' + 'Z'.repeat(43)]) { await q.goto('about:blank'); await q.goto(pg.url().split('#')[0] + 'sign.html' + h); await until(async () => /has closed/.test(await text(q, 'main'))); ok(`6 a wrong token (${h.length}) opens nothing`, /has closed/.test(await text(q, 'main'))); }
    const s = link('Sam Obi'); s.created_at = new Date(Date.now() - 36e5).toISOString(); await A.sync(); ok('6 signed and saved: kept while they can still read it', !!link('Sam Obi')); s.expires_at = new Date(Date.now() - 1000).toISOString(); await A.sync(); ok('6 and tidied away once it has run out', !link('Sam Obi'));
    cloud.signs = null; await A.put('properties', house({ id: 'p2' })); await A.load('p/p2/inventory'); await pg.click('[data-slnew="Sam Obi"]'); await pg.click('#lkgo'); await until(async () => /switched on/.test(await text(pg, '#lkerr'))); ok('6 before the cloud has them, it says so', /Signing links aren't switched on/.test(await text(pg, '#lkerr'))); ok('6 and sync carries on without them', !(await A.sync()).error);
  });

  await part('7 the tenancy ends first, one tenant, an old lock', async () => {
    const cl = new Cloud(), C = await phone(cl, 'C'), p = C.pg, L = () => [...cl.signs.values()][0]; p.setDefaultTimeout(20000); const h = house(); h.tenancy.tenants = 'Sam Obi'; h.inv.lock.ten.tenants = 'Sam Obi'; delete h.inv.lock.rec; await C.put('properties', h); await C.put('rooms', room()); await C.signIn();
    const tab = async () => { await C.load('p/p1/inventory'); await p.waitForSelector('#invhead'); }; await tab(); await p.click('[data-slnew="Sam Obi"]'); await p.click('#lkgo'); await p.waitForSelector('#lkurl'); await p.click('.mclose'); ok('7 an older lock keeps its readings from when the link is made', !!(await C.get('properties', 'p1')).inv.lock.recAt);
    Object.assign(L(), { created_at: new Date(Date.now() - 36e5).toISOString(), signed_at: cl.now(), reply: { name: 'Sam Obi', img: PNG, comments: [{ r: 'r1', t: 'Late one' }] } }); await C.sync();
    await C.load('p/p1/let'); await p.click('#tenendb'); await until(async () => (await C.get('properties', 'p1')).pastTen?.length); ok('7 ending the tenancy says a signature is waiting', C.dialogs.some(x => /Sam Obi signed the check-in from a link, and it isn't saved yet/.test(x)), C.dialogs); await C.sync(); ok('7 it is not thrown away', !!L());
    await tab(); ok('7 the tab says it is for a past tenancy', /signed a past tenancy's check-in/.test(await text(p, '#tab'))); await p.click('[data-sl=read]'); await p.click('#slsave'); await until(async () => (await C.get('properties', 'p1')).pastTen[0].inv.lock.signs?.length); const x = await C.get('properties', 'p1'); ok('7 and it is saved there', x.pastTen[0].inv.lock.signs[0].name === 'Sam Obi' && x.pastTen[0].inv.corr.some(y => y.to === 'Late one') && !x.inv?.lock, x.pastTen[0].inv.corr);
    // one tenant on the tenancy: signing ticks "inventory signed"
    const cl2 = new Cloud(), E = await phone(cl2, 'E'), e = E.pg; e.setDefaultTimeout(20000); const h2 = house(); h2.tenancy.tenants = 'Sam Obi'; await E.put('properties', h2); await E.put('rooms', room()); await E.signIn(); await E.load('p/p1/inventory'); await e.click('[data-slnew="Sam Obi"]'); await e.click('#lkgo'); await e.waitForSelector('#lkurl'); await e.click('.mclose');
    const l2 = [...cl2.signs.values()][0]; l2.signed_at = cl2.now(); l2.reply = { name: 'sam obi', img: PNG }; await E.sync(); await E.load('p/p1/inventory'); await e.click('[data-sl=read]'); await e.click('#slsave'); await until(async () => (await E.get('properties', 'p1')).tenancy.docs.inv); ok('7 everyone has signed: it is ticked on Tenancy', (await E.get('properties', 'p1')).tenancy.docs.inv === true);
    await E.run(async (_, { db }) => { await db.del('properties', 'p1'); }); l2.created_at = new Date(Date.now() - 36e5).toISOString(); await E.sync(); await E.sync(); ok('7 the house is deleted: the link goes', !cl2.signs.size); ok('7 no page errors', !C.errs.length && !E.errs.length, [C.errs, E.errs]);
  });

  await part('8 a link made or turned off while a sync is reading the list', async () => {
    const F = await phone(new Cloud(), 'F'); await F.put('properties', house()); await F.signIn();
    const got = await F.run(async (LOCK, { S }) => {
      const real = window.fetch, during = async f => { // f runs once the sync has the cloud's list in hand and before it is stored
        let on, go, held = false; const here = new Promise(r => { on = r; }), gate = new Promise(r => { go = r; });
        window.fetch = async (u, o) => { const r = await real(u, o); if (!held && /ps_signs\?.*order=/.test(String(u))) { held = true; on(); await gate; } return r; };
        const p = S.syncNow(); await here; const x = await f(); go(); await p; window.fetch = real; return [x, (await S.signLinks.get()).map(l => l.id)]; };
      const [l, made] = await during(() => S.signLinks.make({ property_id: 'p1', lock: LOCK, signer: 'Sam Obi', pack: {}, mark: '' }, [])), [, off] = await during(() => S.signLinks.close(l.id)); return { id: l.id, made, off };
    }, LOCK);
    const kept = await F.run(async (LOCK, { db, S }) => { // and one made while the sync is storing it
      const real = db.get; let on, go, held = false; const here = new Promise(r => { on = r; }), gate = new Promise(r => { go = r; });
      db.get = async function (s, id) { const x = await real.call(db, s, id); if (!held && s === 'settings' && id === 'signs') { held = true; on(); await gate; } return x; };
      const p = S.syncNow(); await here; const m = S.signLinks.make({ property_id: 'p1', lock: LOCK, signer: 'Ana Diaz', pack: {}, mark: '' }, []); await Promise.race([m, new Promise(r => setTimeout(r, 800))]); go(); const l = await m; await p; db.get = real; return (await S.signLinks.get()).some(x => x.id === l.id); }, LOCK);
    ok('8 one made while the list is being stored stays too', kept);
    ok('8 the new link stays in the list', got.made.join() === got.id, got); ok('8 and one turned off does not come back', !got.off.length, got);
  });

  await part('9 somebody else signed first', async () => {
    const cl = new Cloud(), G = await phone(cl, 'G'); await G.signIn(); const l = await G.run((LOCK, { S }) => S.signLinks.make({ property_id: 'p1', lock: LOCK, signer: 'Sam Obi', pack: { signer: 'Sam Obi', address: '9 Cobden Street', locked: LOCK, rooms: [], photos: [] }, mark: '' }, []), LOCK);
    const H = await phone(cl, 'H'), h = H.pg, kept = () => h.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('pss:')).length); await h.goto(url(l)); await h.waitForSelector('#send'); await h.fill('#end textarea', 'Mine'); ok('9 what is typed is kept on the phone', await kept() === 1); await draw(h);
    // the record changes while they read, in a browser that keeps nothing
    await h.evaluate(() => { localStorage.clear(); window.__set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('refused'); }; }); await h.fill('#end textarea', 'Still mine'); cl.signs.get(l.id).pack_at = new Date(Date.now() + 1000).toISOString();
    await h.click('#send'); await h.click('dialog .go'); await until(async () => /has been updated/.test(await text(h, 'dialog'))); ok('9 the record changed: the comments are still there, as it says', await h.inputValue('#end textarea') === 'Still mine'); await h.click('dialog .go');
    await h.evaluate(() => { Storage.prototype.setItem = window.__set; }); await h.fill('#end textarea', 'Mine'); await draw(h);
    Object.assign(cl.signs.get(l.id), { signed_at: cl.now(), reply: { name: 'Sam Obi', img: PNG, key: 'x'.repeat(32) } }); await h.click('#send'); await h.click('dialog .go'); await until(async () => /Already signed/.test(await text(h, 'dialog')));
    ok('9 it says so, and that nothing was sent', /what you typed was not sent/.test(await text(h, 'dialog'))); ok('9 and what was typed is not left behind', await kept() === 0);
  });

  await close(); console.log(fails ? `${fails} failed` : 'all passed'); process.exit(fails ? 1 : 0);
})();

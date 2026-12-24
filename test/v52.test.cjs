// v52 "signed records can't be changed by another phone, one bad record can't close the app, and sign-in asks for the code"
const { Cloud, phone, prop, room, nap, close, readBackup } = require('./mock-supabase.cjs');
const fs = require('fs');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? ''))); if (!c) fails++; };
const U0 = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`), seen = [];
const csv = t => { const R = [[]]; let c = '', q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else if (x === '"') q = true; else if (x === ',') { R.at(-1).push(c); c = ''; } else if (x === '\n') { R.at(-1).push(c.replace(/\r$/, '')); c = ''; R.push([]); } else c += x; } R.at(-1).push(c); return R; };
async function app(name = 'A', cloud = new Cloud()) {
  const A = await phone(cloud, name); seen.push([cloud, A]); const pg = A.pg; pg.setDefaultTimeout(8000);
  A.open = async (h, sel) => { await pg.goto(U0 + '#/' + h); await pg.reload(); await pg.waitForSelector(sel || (/^p\/\w+\/print/.test(h) ? 'article.print' : /^p\//.test(h) ? '#tab > :not([hidden])' : 'main')); };
  A.text = async s => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  A.prop = (id = 'p1') => A.get('properties', id);
  A.until = async (f, ms = 6000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(60); } while (Date.now() - t < ms); return v; };
  A.sees = (s, re) => A.until(async () => re.test(await A.text(s).catch(() => '')));
  A.set = async (s, v) => { const l = pg.locator(s).first(); if (await l.evaluate(e => e.tagName) === 'SELECT') await l.selectOption(v); else { await l.fill(v); await l.blur(); } };
  A.hash = h => A.until(async () => await pg.evaluate(() => location.hash) === h);
  A.at = () => pg.evaluate(() => location.hash);
  A.wide = () => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  A.jpg = async () => Buffer.from(await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; const x = c.getContext('2d'); x.fillStyle = '#48a'; x.fillRect(0, 0, 60, 40); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
  A.pick = async sel => { const n = (await A.all('photos')).length, fc = pg.waitForEvent('filechooser'); await pg.locator(sel).first().click(); await (await fc).setFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await A.jpg() }); return A.until(async () => (await A.all('photos')).length > n); };
  A.file = async sel => { const [d] = await Promise.all([pg.waitForEvent('download'), pg.locator(sel).first().click()]); const raw = fs.readFileSync(await d.path(), 'utf8'); return { name: d.suggestedFilename(), raw, rows: raw[0] === '\ufeff' ? csv(raw.slice(1)) : csv(raw) }; };
  A.draw = async (lines = [[[.1, .6], [.25, .2], [.35, .7], [.5, .25], [.62, .65], [.85, .35]]]) => { await pg.waitForSelector('.signpad canvas'); await pg.evaluate(async L => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const c = document.querySelector('.signpad canvas'), b = c.getBoundingClientRect(), fire = (t, [x, y]) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: b.left + x * b.width, clientY: b.top + y * b.height }));
    for (const l of L) { fire('pointerdown', l[0]); for (let i = 1; i < l.length; i++) for (let k = 1; k <= 8; k++) fire('pointermove', [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 8]); fire('pointerup', l.at(-1)); } }, lines); };
  A.sign = async (sel, who, why) => { await pg.locator(sel).first().click(); await pg.waitForSelector('#signf'); await pg.fill('#signf [name=name]', who); if (why) await pg.fill('#signf [name=why]', why); await A.draw(); if (await pg.locator('#signf [name=say]').count() && !await pg.locator('#signf [name=say]:checked').count()) await pg.check('#signf [name=say][value=none]'); await pg.click('#signf .primary'); await pg.waitForSelector('#signf', { state: 'detached' }); };
  return A;
}
const part = async (n, f) => { if (process.env.ONLY && !n.startsWith(process.env.ONLY)) return; try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 600)); } };
const d2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`, day = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const TEN = { tenants: 'Sam Obi', start: day(-20), rent: 800, deposit: 900, scheme: 'DPS', depRef: 'R1', depReceived: day(-20), depProtected: day(-15), docs: {} };
const inv = () => ({ date: day(-20), rooms: { r1: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean' }, { id: 'i2', name: 'Floor', c: 'Good', cl: 'Clean' }] }, out: { date: '', items: {} } });
const letP = o => prop({ status: 'let', tenancy: TEN, inv: inv(), ...o });

const lock = async A => { await A.open('p/p1/inventory', '#invlock'); await A.pg.click('#invlock'); await A.pg.waitForSelector('#invfix'); };
const pdf = async (A, w) => { await A.open('p/p1/print/' + w); return A.text('article.print'); };
const put1 = async (A, o) => { await A.put('properties', letP(o)); await A.put('rooms', room()); await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1', stage: 'after', caption: 'clean wall', created: new Date(Date.now() - 20 * 864e5).toISOString() }); }; // v54: taken on the check-in day, so locking doesn't ask about late photos
const two = async o => { const c = new Cloud(), A = await app('A', c), B = await app('B', c); await put1(A, o); await A.signIn(); await A.sync(); await B.signIn(); await B.sync(); return { c, A, B }; };
const settle = async (A, B) => { for (let i = 0; i < 3; i++) { await A.sync(); await B.sync(); } };
const shut = async (...L) => { for (const A of L) await A.ctx.close(); };
const outOpen = async A => { await A.open('p/p1/inventory', '#invhead'); await A.pg.click('[data-im=out]'); await A.pg.waitForSelector('[data-oc=i1]', { state: 'attached' }); await A.pg.evaluate(() => { document.querySelector('details.invroom').open = true; }); };
const restore = async (A, data, how) => { await A.open('settings', '#imp'); const fc = A.pg.waitForEvent('filechooser'); await A.pg.click('#imp'); await (await fc).setFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)) }); await A.pg.waitForSelector(how); A.dialogs.length = 0; await A.pg.click(how); await A.hash('#/'); await nap(400); };
const J = JSON.stringify;
(async () => {
  await part('1 locked twice', async () => {
    for (const [n, who] of [['the signed one stands though the other is earlier', 'late'], ['the signed one stands', 'early'], ['neither signed: the earlier stands', '']]) {
      const { A, B } = await two(); A.offline = B.offline = true;
      const bad = async () => { const p = await B.prop(); p.inv.rooms.r1[0].c = 'Poor'; p.inv.rooms.r1[0].n = 'Large hole'; await B.put('properties', p); await lock(B); };
      if (who === 'late') { await bad(); await nap(30); } await lock(A); if (who) await A.sign('[data-sign=tenant]', 'Sam Obi'); if (who !== 'late') { await nap(30); await bad(); }
      const mine = (await A.prop()).inv.lock; A.offline = B.offline = false; await settle(A, B);
      const a = (await A.prop()).inv, b = (await B.prop()).inv;
      ok(`1 ${n}, whole and the same on both phones`, J(a.lock.rooms) === J(mine.rooms) && a.lock.at === mine.at && a.lockedAt === mine.at && J(a.lock) === J(b.lock) && a.lock.rooms[0].items[0].c === 'Good' && (a.lock.signs || []).length === (who ? 1 : 0), [mine.at, a.lock, b.lock]);
      ok(`1 the other copy is kept (${who || 'unsigned'})`, a.lockAlt?.length === 1 && a.lockAlt[0].rooms[0].items[0].n === 'Large hole' && J(a.lockAlt) === J(b.lockAlt), a.lockAlt);
      const t = await pdf(B, 'inventory'); ok(`1 the PDF prints the one that stands and lists what differs (${who || 'unsigned'})`, /Walls Good Clean/.test(t) && /Also locked on another phone/.test(t) && /Walls Good, Clean Poor, Clean, Large hole/.test(t) && (!who || /signed on the phone/.test(t)), t.slice(-900));
      if (who === 'early') { await B.open('p/p1/inventory', '#invalt'); ok('1 and the screen says so', /locked on two phones/.test(await B.text('#invalt'))); }
      await shut(A, B);
    }
  });
  await part('2 check-out changed after signing', async () => {
    const { A, B } = await two(); await lock(A); await outOpen(A); await A.set('[data-oh=date]', day(0)); await A.pg.click('[data-osame]'); await A.until(async () => (await A.prop()).inv.out.items.i2); await A.sync(); await B.sync();
    await outOpen(B); B.offline = true; await A.sign('[data-sign=tenant]', 'Sam Obi'); await A.sync();
    const rec = (await A.prop()).inv.out.rec; ok('2 signing copies the entries, date, address and landlord', rec.items.i1.c === 'Good' && rec.date === day(0) && rec.address === '1 Test Street' && !!rec.who && (await A.prop()).inv.out.signs[0].rec === rec.at, rec);
    await B.pg.selectOption('[data-oc=i1]', 'Poor'); await B.set('[data-on=i1]', 'Hole in wall'); await B.set('[data-och=i1]', '350'); await B.until(async () => +(await B.prop()).inv.out.items.i1.charge === 350); B.offline = false; await settle(B, A);
    for (const P of [A, B]) { const t = await pdf(P, 'checkout'), top = t.split('Changed after signing')[0]; ok(`2 phone ${P.name}: the report is what was signed`, !/Hole in wall|350/.test(top) && /£0 proposed deductions/.test(top) && /Sam Obi signed when the proposed deductions were £0/.test(top), top);
      ok(`2 phone ${P.name}: and the change is listed after it`, /Changed after signing/.test(t) && /Walls Good, Clean Poor, Clean, Hole in wall, charge £350/.test(t), t.slice(-600)); }
    await outOpen(A); ok('2 the screen shows what was signed, and what came in since', /1 thing was changed after this was signed: Walls/.test(await A.text('#outstray')) && await A.pg.inputValue('[data-oc=i1]') === 'Good');
    await A.pg.click('#ochange'); await A.pg.waitForSelector('#ochange', { state: 'detached' }); ok('2 Change the check-out takes it in', await A.until(async () => await A.pg.inputValue('[data-oc=i1]') === 'Poor') && (await A.prop()).inv.out.rec === null);
    // signed elsewhere while this screen is open and has already synced: refused, not entered
    await A.sync(); await B.sync(); await outOpen(B); await A.sign('[data-sign=tenant]', 'Sam Obi'); await A.sync();
    await B.run(async (_, { db }) => { window.__r = 0; const p = await db.get('properties', 'p1'); return p.id; }); await B.sync(); const was = J((await B.prop()).inv.out.items);
    if (await B.pg.locator('[data-oc=i2]').isEnabled().catch(() => false)) await B.pg.selectOption('[data-oc=i2]', 'Poor').catch(() => {}); await nap(500);
    ok('2 an open screen takes nothing more once it is signed', J((await B.prop()).inv.out.items) === was && await B.pg.locator('[data-oc=i2]').isDisabled(), (await B.prop()).inv.out.items);
    await shut(A, B);
  });
  await part('3 signed on two phones', async () => {
    const { A, B } = await two(); await lock(A); await A.sync(); await B.sync(); A.offline = B.offline = true;
    await outOpen(A); await A.pg.click('[data-osame]'); await A.until(async () => (await A.prop()).inv.out.items.i2); await A.sign('[data-sign=tenant]', 'Sam Obi'); await nap(30);
    await outOpen(B); await B.pg.selectOption('[data-oc=i1]', 'Poor'); await B.set('[data-och=i1]', '80'); await B.until(async () => +(await B.prop()).inv.out.items.i1?.charge === 80); await B.sign('[data-sign=landlord]', 'Dan P');
    A.offline = B.offline = false; await settle(A, B); const a = (await A.prop()).inv.out, b = (await B.prop()).inv.out;
    ok('3 the first copy signed stands whole, the other is kept, on both', a.rec.items.i1.c === 'Good' && a.recAlt?.length === 1 && a.recAlt[0].items.i1.c === 'Poor' && a.signs.length === 2 && J(a.rec) === J(b.rec) && J(a.recAlt) === J(b.recAlt), [a, b]);
    const t = await pdf(A, 'checkout'); ok('3 the report says who signed which', /Dan P signed when the proposed deductions were £80, on a second phone that held a different copy/.test(t) && /A copy signed on another phone .* differs here/.test(t), t.slice(-900)); await shut(A, B);
    // changed on one phone while the other added a signature to the same copy: that signature keeps what it was given for
    const C = await two(); await lock(C.A); await outOpen(C.A); await C.A.pg.click('[data-osame]'); await C.A.until(async () => (await C.A.prop()).inv.out.items.i2); await C.A.sign('[data-sign=tenant]', 'Sam Obi'); await C.A.sync(); await C.B.sync(); C.A.offline = C.B.offline = true;
    await outOpen(C.A); await C.A.pg.click('#ochange'); await C.A.pg.waitForSelector('#ochange', { state: 'detached' }); await outOpen(C.B); await C.B.sign('[data-sign=landlord]', 'Dan P'); C.A.offline = C.B.offline = false; await settle(C.A, C.B);
    const o = (await C.A.prop()).inv.out; ok('3 a signature still standing keeps its copy', o.signs.filter(x => !x.off).length === 1 && !!o.rec?.items && o.signs.find(x => !x.off).rec === o.rec.at, o); await shut(C.A, C.B);
  });
  await part('4 address and landlord', async () => {
    const A = await app(); await put1(A); await A.run(async (_, { db }) => db.put('settings', { id: 'prefs', values: { company: 'First Lettings', contact: '0151 111' } })); await lock(A); await A.sign('[data-sign=tenant]', 'Sam Obi'); await outOpen(A); await A.pg.click('[data-osame]'); await A.until(async () => (await A.prop()).inv.out.items.i2); await A.sign('[data-sign=tenant]', 'Sam Obi');
    let t = await pdf(A, 'inventory'); ok('4 nothing to note while nothing has changed', !/now reads/.test(t) && !/Addendum/.test(t), t.slice(-500));
    await A.patch('properties', 'p1', { address: '99 Other Road' }); await A.run(async (_, { db }) => db.put('settings', { id: 'prefs', values: { company: 'Second Ltd', contact: '0151 222' } }));
    for (const w of ['inventory', 'checkout']) { t = await pdf(A, w); const [top] = t.split(/Addendum|Changed after signing/); ok(`4 the signed ${w} keeps its address and landlord, and notes the change`, /FIRST LETTINGS/i.test(top) && /1 Test Street/.test(top) && !/99 Other Road|Second Ltd|0151 222/i.test(top) && /address on the property now reads 99 Other Road/.test(t) && /landlord or agent now reads Second Ltd · 0151 222/.test(t), t); }
    ok('4 the footer too', /1 Test Street/.test(await A.text('.pfoot')) && /First Lettings/.test(await A.text('.pfoot'))); await shut(A);
  });
  await part('5 photos', async () => {
    for (const first of ['A', 'B']) { const { c, A, B } = await two(); B.offline = true; await lock(A); await A.sign('[data-sign=tenant]', 'Sam Obi');
      if (first === 'A') await A.sync(); await B.run(async (_, { db }) => { await db.del('photos', 'ph1'); }); B.offline = false; await settle(B, A);
      const has = async P => P.run(async (_, { db }) => (await db.get('photos', 'ph1'))?.blob?.size > 0);
      ok(`5 a photo in the signed record survives a delete on the other phone (${first} synced first)`, await has(A) && await has(B) && c.row('photos', 'ph1').deleted === false, [await has(A), await has(B), c.row('photos', 'ph1')]);
      if (first === 'B') { const t = await pdf(B, 'inventory'); ok('5 and prints', !/not on this phone|not downloaded/.test(t)); } await shut(A, B); }
    const { c, A, B } = await two(); await B.run(async (_, { db }) => { await db.del('photos', 'ph1'); }); await settle(B, A); ok('5 any other photo is still deleted everywhere', !await A.get('photos', 'ph1') && c.row('photos', 'ph1').deleted === true); await shut(A, B);
  });
  await part('6 restore', async () => {
    const A = await app(); await put1(A); await A.open('settings', '#exp'); await A.pg.click('#exp'); await A.pg.waitForSelector('#shareb'); const old = readBackup((await A.file('#shareb')).raw);
    await lock(A); await A.sign('[data-sign=tenant]', 'Sam Obi'); const inv0 = J((await A.prop()).inv), size = () => A.run(async (_, { db }) => (await db.get('photos', 'ph1')).blob.size), s0 = await size();
    await A.open('settings', '#exp'); await A.pg.click('#exp'); await A.pg.waitForSelector('#shareb'); const now = readBackup((await A.file('#shareb')).raw);
    old.properties[0].notes = 'from the backup'; old.properties[0].address = '1 Test St'; await restore(A, old, '#rsall'); let p = await A.prop();
    ok('6 a backup from before the lock leaves the signed inventory', J(p.inv) === inv0 && p.notes === 'from the backup' && p.address === '1 Test St', p.inv); ok('6 and says what it kept', A.dialogs.some(d => /kept as they are on this phone, not replaced, for: 1 Test Street/.test(d)), A.dialogs);
    now.properties[0].inv.lock.rooms[0].items[0].c = 'Poor'; now.photos[0].blob = 'data:image/jpeg;base64,' + (await A.jpg()).toString('base64'); await restore(A, now, '#rsall'); p = await A.prop(); ok('6 an edited backup changes neither the record nor its photo', J(p.inv) === inv0 && await size() === s0, [await size(), s0]);
    // tenancy ended since the backup
    await A.open('p/p1/let', '#tenendb'); await A.pg.click('#tenendb'); await A.until(async () => (await A.prop()).pastTen?.length); await restore(A, now, '#rsall'); p = await A.prop(); ok('6 a tenancy ended since stays ended, with its record', p.pastTen.length === 1 && p.pastTen[0].inv.lock.rooms[0].items[0].c === 'Good' && !p.inv && !p.tenancy.tenants, p);
    await shut(A); const B = await app('B'); now.properties[0].inv.lock.rooms[0].items[0].c = 'Good'; await restore(B, now, '#rsall'); ok('6 a new phone still gets the whole backup', J((await B.prop()).inv) === inv0 && !B.dialogs.some(d => /kept as they are/.test(d)), B.dialogs); await shut(B);
  });
  await part('7 ended here, worked on there', async () => {
    const { A, B } = await two(); await lock(A); await A.sync(); await B.sync(); B.offline = true; await A.open('p/p1/let', '#tenendb'); await A.pg.click('#tenendb'); await A.until(async () => (await A.prop()).pastTen?.length); await A.sync();
    await B.open('p/p1/inventory', '#invhead'); await B.sign('[data-sign=tenant]', 'Sam Obi'); B.offline = false; await settle(B, A);
    for (const P of [A, B]) { const p = await P.prop(); ok(`7 phone ${P.name}: still ended, and the late signature is in the past record`, !p.inv?.lock && !p.inv?.lockedAt && p.pastTen.length === 1 && p.pastTen[0].inv.lock.signs?.length === 1, p); } await shut(A, B);
  });
  await part('8 damaged records', async () => {
    const A = await app(), back = props => ({ app: 'point-survey', properties: props });
    await A.put('properties', prop({ id: 'good', address: '2 Good Street', status: 'viewing' })); await A.put('properties', prop({ id: 'good2', address: '3 Good Street', status: 'let', tenancy: TEN }));
    const bad = { evil1: { status: 'accepted', purchase: { ms: null } }, evil2: { payments: [null], builders: [null], defects: [null, 3], contract: { variations: [null] } }, evil3: { payments: 'x', builders: 7, defects: {}, purchase: 'no', tenancy: [], compliance: 4, checks: 'x', inv: 'x', deal: 2 }, evil4: { address: 'A'.repeat(300000) }, evil5: { inv: { lockedAt: '2026-01-01T00:00:00.000Z', lock: { at: '2026-01-01T00:00:00.000Z' }, rooms: null, out: { items: null, signs: [null] } }, status: 'let' }, evil6: { address: 5 }, evil7: { status: 'let', pastTen: [{ id: 't1', endedAt: '2026-05-01', inv: 'x' }, { id: 't2', endedAt: '2026-06-01', inv: 5, snap: 'x' }, { id: 't3', endedAt: '2026-07-01', docs: 'x', snap: { photos: 'x', rooms: [null], utils: 4, who: 'x', compliance: 3 } }] } };
    await restore(A, back(Object.entries(bad).map(([id, o]) => ({ id, address: id, status: 'works', created: '2026-12-01T00:00:00Z', ...o }))), '#rsmiss');
    await A.open('', '.card.prop'); ok('8 Home opens with all of them', await A.pg.locator('.card.prop').count() === 9, await A.text('#app').catch(() => ''));
    for (const id of Object.keys(bad)) for (const h of ['', '/builders', '/costs', '/defects', '/buy', '/deal', '/let', '/inventory', '/checks', '/edit']) { const t = await A.pg.evaluate(async u => { document.getElementById('app').innerHTML = ''; location.hash = u; for (let i = 0; i < 100 && !document.querySelector('#app main, #app .pad'); i++) await new Promise(r => setTimeout(r, 30)); await new Promise(r => setTimeout(r, 30)); return document.getElementById('app').innerText; }, `#/p/${id}${h}`); if (t.length < 60 || /couldn't open/.test(t)) ok(`8 ${id}${h} opens`, false, t.slice(0, 300) || 'blank'); }
    ok('8 every screen looked at', true); await A.open('', '.card.prop'); await A.pg.click('[data-hv=numbers]'); await A.pg.waitForSelector('.pfrow'); ok('8 and so do the portfolio numbers', await A.pg.locator('.pfrow').count() === 9);
    // one that got in before v52, straight into the database
    await A.pg.evaluate(async () => { const { db } = await import('./db.js'); await db.put('properties', { id: 'old1', address: '9 Bad St', status: 'accepted', created: '2026-12-02T00:00:00Z', purchase: { ms: null }, payments: [null] }); });
    await A.open('', '.pfrow'); ok('8 a damaged one already here is named, and left out of the numbers', /9 Bad St/.test(await A.text('#pfbad')) && await A.pg.locator('.pfrow').count() === 9); await A.pg.click('[data-hv=cards]'); await A.pg.waitForSelector('.prop-bad');
    ok('8 on Home it has a card of its own', await A.pg.locator('.prop-bad').count() === 1 && await A.pg.locator('.card.prop').count() === 9 && /can't be shown/.test(await A.text('.prop-bad')));
    await A.open('p/old1', '.pad'); ok('8 its own screen offers Settings and Edit', await A.pg.locator('a[href="#/settings"]').count() === 1 && await A.pg.locator('a[href="#/p/old1/edit"]').count() === 1);
    await A.open('', '.prop-bad'); await A.pg.click('[data-baddel]'); await A.pg.waitForSelector('.prop-bad', { state: 'detached' }); ok('8 and can be deleted from Home', !await A.prop('old1') && await A.sees('.toast', /Property deleted/)); await shut(A);
  });
  await part('9 names every object has', async () => {
    const A = await app(); const p = letP(); p.inv.rooms.r1[0].id = '__PROTO__'; const raw = J({ app: 'point-survey', properties: [p, prop({ id: 'p2', address: 'Two', trade: 'constructor', status: 'constructor' })], rooms: [room({ id: 'constructor' }), room()], works: [{ id: 'w1', propertyId: 'p2', trade: '__proto__', desc: 'x', unit: 'item', qty: 1, rate: 5, qtyMode: 'manual', created: '2026-12-01T00:00:00Z' }] }).replace(/__PROTO__/g, '__proto__').replace('"checks":{}', '"checks":{"__proto__":{"c":"Poor"}}');
    await restore(A, raw, '#rsmiss'); ok('9 an item or room with such an id is refused', !await A.prop('p1') && !await A.get('rooms', 'constructor') && !!await A.get('rooms', 'r1'));
    const w = await A.get('works', 'w1'); ok('9 a trade or status with such a name is blanked', w.trade === '' && (await A.prop('p2')).status === '', w); await A.open('p/p2/works'); ok('9 and opening Works leaves every other object alone', await A.pg.evaluate(() => !('cost' in {}) && !('lab' in {}) && !('c' in {}))); await shut(A);
  });
  await part('10 sign-in code', async () => {
    const c = new Cloud(); c.mfa['u-dan'] = '123456'; const A = await app('A', c); await put1(A); const auth = P => P.get('settings', 'auth');
    const form = async (P = A) => { await P.open('settings', '#authf'); await P.pg.fill('#authf [name=email]', 'dan@test.invalid'); await P.pg.fill('#authf [name=password]', 'password1'); await P.pg.click('#authf .primary'); };
    await A.open('settings', '#authf'); await A.pg.fill('#authf [name=email]', 'half@typed'); await A.sync(); ok('10 a sync in the background leaves a half-typed sign-in alone', await A.pg.inputValue('#authf [name=email]') === 'half@typed');
    await form(); await A.pg.waitForSelector('#codef'); ok('10 the password alone signs nobody in', !(await auth(A)) && c.rows.size === 0); await A.pg.click('#codecan'); ok('10 Cancel leaves it signed out, and ends the half sign-in', await A.sees('#autherr', /Not signed in/) && !(await auth(A)) && c.log.some(x => x[1] === 'logout'));
    await form(); await A.pg.fill('#codef input', '000000'); await A.pg.click('#codef .primary'); ok('10 a wrong code asks again, saying why', await A.sees('#codeerr', /isn't right/) && !(await auth(A)));
    ok('10 the box suits a phone', await A.pg.evaluate(() => { const i = document.querySelector('#codef input'); return i.inputMode === 'numeric' && i.autocomplete === 'one-time-code' && parseFloat(getComputedStyle(i).fontSize) >= 16; }));
    await A.pg.fill('#codef input', '123 456'); await A.pg.click('#codef .primary'); await A.pg.waitForSelector('#signout'); await A.idle(); const a = (await auth(A)).value; ok('10 the right one does, typed with a space', a.refresh === '2-u-dan' && a.apps.length === 0 && !await A.pg.locator('#second').count() && !!await A.until(() => c.row('properties', 'p1')), [a, c.log]);
    // a phone signed in before v52, with the password only: it finds out when its sign-in is next renewed
    const B = await app('B', c); await B.run(async (_, { db }) => { await db.put('settings', { id: 'auth', value: { access: 'u-dan', refresh: 'r-u-dan', exp: 0, user: { id: 'u-dan', email: 'dan@test.invalid' } } }); });
    await B.open('settings', '#syncbox'); await B.sync(); await B.pg.waitForSelector('#secondgo'); await B.open('', '.hello'); ok('10 a phone on the password alone keeps syncing and has a dot on Settings', await B.pg.locator('.icon-btn.todo').count() === 1 && !!await B.prop());
    await B.open('settings', '#secondgo'); await B.pg.click('#secondgo'); await B.pg.fill('#codef input', '123456'); await B.pg.click('#codef .primary'); await B.pg.waitForSelector('#second', { state: 'detached' }); const b = (await auth(B)).value; ok('10 and is put right with one code, no password', b.refresh === '2-u-dan' && b.user.email === 'dan@test.invalid', b);
    await B.run(async (_, { db }) => { const x = await db.get('settings', 'auth'); await db.put('settings', { id: 'auth', value: { ...x.value, exp: 0 } }); }); await B.sync(); ok('10 it stays confirmed when renewed', (await auth(B)).value.apps.length === 0 && !await B.run(async (_, { S }) => S.state.second));
    ok('10 signed out before the code is given: nothing is said to be confirmed', await B.run(async (_, { db, S }) => { await db.del('settings', 'auth'); return await S.secondStep(async () => '123456') === false; }));
    const D = await app('D', new Cloud()); await form(D); await D.pg.waitForSelector('#signout'); ok('10 an account with no authenticator app is asked for nothing', !await D.pg.locator('#second').count()); await shut(A, B, D);
  });
  for (const [c, A] of seen) { if (A.errs.length) ok(`no page errors on ${A.name}`, false, A.errs); if (c.stray.length) ok('nothing left this machine', false, c.stray); }
  await close(); console.log(fails ? `\n${fails} failed` : '\nAll passed'); process.exit(fails ? 1 : 0);
})();

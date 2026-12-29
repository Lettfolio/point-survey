// v44 "the letting record as evidence": the locked check-in and its corrections, past tenancies that open again, what the inventory PDF prints,
// EXIF dates, late deposits, one due list on Home, the way to the certificates, a one-page repair report, same as check-in
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? ''))); if (!c) fails++; };
const seen = [], z = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, day = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const dmy = s => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), iso = n => new Date(Date.now() + n * 864e5).toISOString(), rx = s => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const it = (id, name, o = {}) => ({ id, name, ...o }), let_ = o => prop({ status: 'let', tenancy: { tenants: 'Jordan Test', start: day(-200), rent: 800, docs: {} }, compliance: { gsc: { date: day(-10) }, eicr: { date: day(-10) }, epc: { date: day(-10) } }, ...o });
const items = () => [it('i1', 'Walls', { c: 'Fair', cl: 'Clean' }), it('i2', 'Ceiling', { c: 'Good', cl: 'Clean', n: 'Small crack' }), it('i3', 'Skirting')];
// an APP1 Exif segment holding only DateTimeOriginal, little- or big-endian, put into a real JPEG after its start marker
function withExif(jpg, when, le = true) {
  const t = Buffer.alloc(64), u16 = (v, o) => le ? t.writeUInt16LE(v, o) : t.writeUInt16BE(v, o), u32 = (v, o) => le ? t.writeUInt32LE(v, o) : t.writeUInt32BE(v, o);
  t.write(le ? 'II' : 'MM', 0); u16(42, 2); u32(8, 4); u16(1, 8); u16(0x8769, 10); u16(4, 12); u32(1, 14); u32(26, 18); u32(0, 22);
  u16(1, 26); u16(0x9003, 28); u16(2, 30); u32(20, 32); u32(44, 36); u32(0, 40); t.write(when + '\0', 44, 'latin1');
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), t]), head = Buffer.from([0xFF, 0xE1, 0, 0]); head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpg.subarray(0, 2), head, body, jpg.subarray(2)]);
}
async function app(name = 'A', cloud = new Cloud()) {
  const A = await phone(cloud, name); seen.push([cloud, A]); const pg = A.pg;
  A.open = async (h, sel) => { await pg.goto(U0 + '#/' + h); await pg.reload(); await pg.waitForSelector(sel || (/print/.test(h) ? 'article.print' : /^p\//.test(h) ? '#tab > *' : '.hello')); };
  A.text = async s => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  A.prop = () => A.get('properties', 'p1');
  A.until = async (f, ms = 6000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(60); } while (Date.now() - t < ms); return v; }; // wait for something to be true in the data
  A.set = async (s, v) => { const l = pg.locator(s).first(); if (await l.evaluate(e => e.tagName) === 'SELECT') await l.selectOption(v); else { await l.fill(v); await l.blur(); } };
  A.fix = async () => { await pg.click('#invfix'); await pg.waitForSelector('text=Finish corrections'); await pg.locator('.invroom').first().evaluate(e => { e.open = true; }); };
  A.jpg = async () => Buffer.from(await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; const x = c.getContext('2d'); x.fillStyle = '#48a'; x.fillRect(0, 0, 60, 40); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
  A.pick = async (sel, files) => { const n = (await A.all('photos')).length, fc = pg.waitForEvent('filechooser'); await pg.locator(sel).first().click(); await (await fc).setFiles(files); await A.until(async () => (await A.all('photos')).length >= n + [].concat(files).length); };
  A.setup = async (p = {}, o = {}) => { await A.put('properties', let_(p)); for (const r of o.rooms || [room({ id: 'r1', name: 'Lounge' })]) await A.put('rooms', r); for (const u of o.utils || []) await A.put('utilities', { propertyId: 'p1', ...u }); for (const x of o.photos || []) await A.photo({ propertyId: 'p1', roomId: 'r1', stage: 'after', ...x }); for (const w of o.works || []) await A.put('works', w); };
  return A;
}
const U0 = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
const shot = async (A, n) => { if (process.env.SHOT) await A.pg.screenshot({ path: `${process.env.SHOT}-${n}.png`, fullPage: true }); };
// each part runs even if one before it stops short, so a crash can't hide the rest
const part = async (n, f) => { try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.message.slice(0, 400)); } };
(async () => {
  await part('1 lock', async () => {
    const A = await app(), pg = A.pg;
    await A.setup({ inv: { date: day(-3), rooms: { r1: items() }, out: { date: '', items: {} } } }, { photos: [{ id: 'ph1', caption: 'Lounge wall', created: iso(-3) }, { id: 'phd', caption: 'Leaking basin', defectId: 'd1', created: iso(-3) }] });
    await A.open('p/p1/inventory', '#invlock'); A.yes = false; await pg.click('#invlock');
    ok('1 locking asks first, and says what is blank', /1 of 3 items have nothing recorded/.test(A.dialogs[0] || '') && /can't be unlocked/.test(A.dialogs[0]) && !(await A.prop()).inv.lockedAt, A.dialogs);
    A.yes = true; await pg.click('#invlock'); await pg.waitForSelector('#invfix'); let p = await A.prop();
    ok('1 the lock holds its own copy of the items and photos', p.inv.lock?.rooms[0].items.length === 3 && p.inv.lock.photos.map(x => x.id).join() === 'ph1' && p.inv.lock.at === p.inv.lockedAt, p.inv);
    let t = await A.text('#tab'); ok('1 there is no Unlock, and nothing says it can never change', !/unlock/i.test(t) && !/can't be changed now/.test(t) && /Correct a mistake/.test(t) && await pg.locator('[data-c=i1]').isDisabled(), t.slice(0, 500)); await shot(A, 'locked');
    const was = JSON.stringify(p.inv.lock);
    await A.fix(); await A.set('[data-c=i1]', 'Good'); await A.until(async () => (await A.prop()).inv.corr?.length === 1);
    await A.set('[data-n=i2]', 'Long crack'); await A.until(async () => (await A.prop()).inv.corr?.length === 2); await A.set('[data-ih=date]', day(-2)); await A.until(async () => (await A.prop()).inv.corr?.length === 3);
    await pg.fill('.invadd [name=name]', 'Curtain pole'); await pg.click('.invadd button'); p = await A.until(async () => { const q = await A.prop(); return q.inv.corr.length === 4 && q; });
    ok('1 a correction is dated and says what changed', p.inv.corr[0].from === 'Fair' && p.inv.corr[0].to === 'Good' && p.inv.corr[0].item === 'Walls' && Date.now() - Date.parse(p.inv.corr[0].at) < 60000 && p.inv.corr[3].f === 'item', p.inv.corr);
    ok('1 the locked copy has not moved', JSON.stringify(p.inv.lock) === was); await pg.waitForFunction(() => /Curtain pole/.test(document.querySelector('#corrs').innerText)); await shot(A, 'corrections');
    await A.pick('[data-iph=r1]', { name: 'b.jpg', mimeType: 'image/jpeg', buffer: await A.jpg() });
    await A.open('p/p1/print/inventory'); await shot(A, 'pdf'); t = await A.text('article.print');
    ok('1 the PDF keeps the locked entry and shows the correction under it', /Walls Fair Corrected .*?: Good Clean/.test(t), t.match(/Walls.{0,90}/)?.[0]);
    const C = await A.text('#invcorr'); ok('1 the addendum lists every correction', /Walls Condition Fair Good/.test(C) && /Ceiling Notes Small crack Long crack/.test(C) && /Curtain pole Item added/.test(C) && /Check-in date/.test(C), C);
    ok('1 the header still gives the locked check-in date', rx('Check-in ' + dmy(day(-3))).test(await A.text('.phead')));
    ok('1 a photo added later is kept apart, with its date', await pg.locator('#invlate figure').count() === 1 && rx(`added after check-in, ${dmy(day(0))}`).test(await A.text('#invlate')) && await pg.locator('.inv-room figure').count() === 1, await A.text('#invadd'));
    ok('13 a defect photo is not in the check-in inventory', !/Leaking basin/.test(t));
    await A.open('p/p1/photos', 'img[data-view=ph1]'); await pg.click('img[data-view=ph1]'); await pg.waitForSelector('#pheld');
    ok('1 a photo in the locked check-in has no Delete, and its labels are fixed', await pg.locator('#pdel').count() === 0 && await pg.locator('#stg').isDisabled() && await pg.locator('#cap').isDisabled()); await pg.keyboard.press('Escape');
    // the room goes: the locked record and its photo stay
    await A.open('p/p1/r/r1', 'form details'); await pg.locator('#delroom').evaluate(e => { e.closest('details').open = true; e.click(); }); await A.until(async () => !(await A.get('rooms', 'r1')));
    ok('1 deleting the room keeps the photo', !!await A.get('photos', 'ph1')); await A.open('p/p1/print/inventory'); t = await A.text('article.print'); ok('1 and the room is still in the locked record', /Lounge.*Walls Fair/.test(t) && await pg.locator('.inv-room figure img').count() === 1, t.slice(0, 200));
    await A.ctx.close();
  });
  await part('1 walkthrough and old locks', async () => {
    const A = await app(), pg = A.pg, lockedAt = iso(-5);
    await A.setup({ inv: { date: day(-6), lockedAt, rooms: { r1: items() }, out: { date: '', items: {} } } }, { photos: [{ id: 'old', prompt: 'Overall from door', created: iso(-6) }, { id: 'new', caption: 'Later one', created: iso(-1) }] });
    await A.open('p/p1/print/inventory'); let t = await A.text('article.print');
    ok('1 one locked before v44 still prints, with photos added since kept apart', /Walls Fair/.test(t) && await pg.locator('.inv-room figure').count() === 1 && /Later one/.test(await A.text('#invlate')), t.slice(0, 300));
    ok('3 a photo from before v44 keeps the plain date it was added', rx(`Overall from door · ${dmy(iso(-6))}`).test(t) && !/(taken|added) \d/.test(await A.text('.inv-room .pcap')), await A.text('.inv-room .pcap'));
    await A.open('p/p1/inventory', '#invfix'); ok('1 and it has no Unlock either', await pg.locator('#invunlock').count() === 0);
    await A.fix(); await A.set('[data-cl=i1]', 'Dirty'); const p = await A.until(async () => { const q = await A.prop(); return q.inv.corr?.length && q; });
    ok('1 its first correction leaves the locked entry as it was', p.inv.rooms.r1[0].cl === 'Clean' && p.inv.lock.rooms[0].items[0].cl === 'Clean' && p.inv.lock.at === lockedAt && p.inv.corr[0].to === 'Dirty', p.inv);
    const pr = await pg.evaluate(async () => (await import('/data.js')).ROOM_TYPES.living.prompts[0]); await A.patch('photos', 'old', { prompt: pr });
    await A.open('p/p1/walk', '#wstage'); await pg.click('#wstage [data-v=after]'); await pg.waitForSelector('#wstage [data-v=after].on'); await pg.click('.wroomc'); await pg.waitForSelector('#wcam'); ok('1 (setup) the walkthrough offers a retake of the locked photo', /Retake/.test(await A.text('.walk')));
    await A.pick('#wcam', { name: 'c.jpg', mimeType: 'image/jpeg', buffer: await A.jpg() }); await pg.waitForSelector('.toast'); ok('1 Retake in the walkthrough keeps a locked photo', !!await A.get('photos', 'old') && (await A.all('photos')).length === 3);
    await A.ctx.close();
  });
  await part('1 two phones', async () => {
    const c = new Cloud(), A = await app('A', c), B = await app('B', c); await A.setup({ inv: { date: day(-3), rooms: { r1: items() }, out: { date: '', items: {} } } }); await A.signIn(); await A.sync(); await B.signIn(); await B.sync();
    await B.open('p/p1/inventory', '#invlock'); B.offline = true; await B.pg.locator('.invroom').first().evaluate(e => { e.open = true; }); await B.set('[data-c=i1]', 'New'); await B.until(async () => (await B.prop()).inv.rooms.r1[0].c === 'New');
    await A.open('p/p1/inventory', '#invlock'); await A.pg.click('#invlock'); await A.pg.waitForSelector('#invfix'); await A.sync(); B.offline = false; for (const x of [B, A, B]) await x.sync();
    const a = await A.prop(), b = await B.prop(); ok('1 an edit made on another phone before it heard of the lock does not get into the locked record', a.inv.lock.rooms[0].items[0].c === 'Fair' && b.inv.lock?.rooms[0].items[0].c === 'Fair', [a.inv, b.inv]);
    await A.open('p/p1/inventory', '#invfix'); ok('1 and the screen says so', /1 item was changed on another phone after the lock: Walls \(New/.test(await A.text('#invstray')));
    await A.open('p/p1/print/inventory'); ok('1 the PDF prints the locked entry', /Walls Fair/.test(await A.text('article.print')));
    await A.ctx.close(); await B.ctx.close();
  });
  await part('2 past tenancies', async () => {
    const c = new Cloud(), A = await app('A', c), pg = A.pg, out = { date: day(0), items: { i1: { c: 'Poor', cl: 'Dirty', n: 'Scuffed', charge: 140 } } };
    await A.setup({ inv: { date: day(-200), rooms: { r1: items() }, out: { date: '', items: {} } }, tenancy: { tenants: 'Jordan Test', start: day(-200), rent: 800, deposit: 800, depReceived: day(-200), depProtected: day(-199), docs: { keys: true, alarms: true } } },
      { photos: [{ id: 'in1', caption: 'Jordan sofa', created: iso(-200) }], utils: [{ id: 'p1:gasmeter', type: 'gasmeter', location: 'Hall', reading: '04999', readings: [{ id: 'm1', label: 'Check-in', reading: '04512', date: day(-200) }, { id: 'm2', label: 'Check-out', reading: '04999', date: day(0) }] }] });
    await A.open('p/p1/inventory', '#invlock'); await pg.click('#invlock'); await pg.waitForSelector('#invfix'); await A.run(async (out, { db }) => { const p = await db.get('properties', 'p1'); p.inv.out = out; await db.put('properties', p); }, out);
    await A.photo({ id: 'late1', propertyId: 'p1', roomId: 'r1', stage: 'after', caption: 'Late one' }); await A.photo({ id: 'out1', propertyId: 'p1', roomId: 'r1', stage: 'checkout', caption: 'Scuffed wall' });
    A.chooseAnswer = 'old'; // v61: a check-in photo added on the end day, after the lock, is asked about; this one is Jordan's
    await A.open('p/p1/let', '#tenendb'); await pg.click('#tenendb'); const p = await A.until(async () => { const q = await A.prop(); return q.pastTen?.length && q; }), x = p.pastTen[0];
    ok('2 ended: the record keeps its photos, readings and rooms, and its delete date', x.snap?.photos.map(y => y.id).sort().join() === 'in1,late1,out1' && x.snap.utils[0].readings.length === 2 && x.deleteAfter > day(2000) && !p.inv && !p.tenancy.tenants, x);
    await pg.waitForSelector('[data-pt] a'); await shot(A, 'past');
    // what happens to the property afterwards must not change it
    await A.patch('rooms', 'r1', { name: 'Renamed' }); await A.patch('photos', 'in1', { caption: 'Changed', stage: 'before' }); await A.patch('properties', 'p1', { address: '2 Other Road' }); await A.run(async (_, { db }) => { const u = await db.get('utilities', 'p1:gasmeter'); u.readings = []; await db.put('utilities', u); });
    await A.open('p/p1/let', '[data-pt] a'); await pg.click('[data-pt] a:has-text("Inventory")'); await pg.waitForSelector('#pastnote'); let t = await A.text('article.print');
    ok('2 the old inventory opens from the card, as it was', /Jordan Test/.test(t) && /1 Test Street/.test(t) && /Lounge/.test(t) && /Walls Fair/.test(t) && /Jordan sofa/.test(t) && /04512/.test(t) && !/Renamed|Changed/.test(t) && await pg.locator('.inv-room figure img').count() === 1 && /Late one/.test(await A.text('#invlate')), t.slice(0, 900));
    await A.open('p/p1/let', '[data-pt] a'); await pg.click('[data-pt] a:has-text("Check-out report")'); await pg.waitForSelector('#pastnote'); t = await A.text('article.print');
    ok('2 and so does the check-out report', /Poor, Dirty/.test(t) && /£140/.test(t) && /04999/.test(t) && /Scuffed wall/.test(t) && !/signed check-in/.test(t), t.slice(0, 700)); await shot(A, 'pastout');
    await A.open('p/p1/photos', 'img[data-view=in1]'); await pg.click('img[data-view=in1]'); await pg.waitForSelector('.vwrap'); ok('2 its photos cannot be deleted while the record is kept', await pg.locator('#pdel').count() === 0 && /past tenancy \(Jordan Test/.test(await A.text('#pheld')));
    // a backup and restore, and the cloud
    await A.signIn(); await A.sync(); const json = JSON.stringify(await A.prop());
    await A.open('settings', '#exp'); await pg.click('#exp'); await pg.waitForSelector('#shareb'); await pg.evaluate(() => { navigator.canShare = () => true; navigator.share = async x => { window.__bk = await x.files[0].text(); }; }); await pg.click('#shareb'); await pg.waitForFunction(() => window.__bk);
    const B = await app('B'); await B.open('settings', '#imp'); const fc = B.pg.waitForEvent('filechooser'); await B.pg.click('#imp'); await (await fc).setFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(await pg.evaluate(() => window.__bk)) }); await B.pg.click('#rsmiss'); await B.until(() => B.get('photos', 'out1'));
    const strip = s => { const { updatedAt, ...o } = JSON.parse(s); return JSON.stringify(o); }; ok('2 the record comes through a backup and restore whole', strip(JSON.stringify(await B.prop())) === strip(json)); await B.open(`p/p1/print/inventory/${x.id}`); ok('2 and prints there, photo included', await B.pg.locator('.inv-room figure img').count() === 1 && /Walls Fair/.test(await B.text('article.print')));
    const C = await app('C', c); await C.signIn(); await C.sync(); ok('2 and through sync', strip(JSON.stringify(await C.prop())) === strip(json));
    await A.run(async (_, { db }) => { await db.delProp('p1'); }); await A.sync(); const row = c.row('properties', 'p1'); ok("2 a deleted property's cloud copy has none of it", row.deleted && !/Jordan|04512|Walls|in1/.test(JSON.stringify(row.data)) && !row.data.pastTen, row);
    // Delete record
    await C.ctx.close(); await B.open('p/p1/let', '[data-ptdel]'); await B.pg.click('[data-ptdel]'); await B.until(async () => !(await B.prop()).pastTen.length); ok('2 Delete record still works, names the date, and frees the photos', !/Jordan/.test(JSON.stringify(await B.prop())) && /keep-until date is/.test(B.dialogs.join()));
    await B.open('p/p1/photos', 'img[data-view=in1]'); await B.pg.click('img[data-view=in1]'); await B.pg.waitForSelector('#pdel'); ok('2 then they can be deleted', true);
    await A.ctx.close(); await B.ctx.close();
  });
  await part('2 the next tenancy', async () => {
    const A = await app(), pg = A.pg;
    await A.setup({ inv: { date: day(-1), rooms: { r1: items() }, out: { date: '', items: {} } } }, { photos: [{ id: 'j1', caption: 'Jordan sofa' }, { id: 'j2', stage: 'checkout', caption: 'Jordan out' }], utils: [{ id: 'p1:gasmeter', type: 'gasmeter', location: 'Hall', readings: [{ label: 'Check-in', reading: '04512', date: day(0) }, { label: 'Check-out', reading: '04999', date: day(0) }] }] });
    await A.open('p/p1/let', '#tenendb'); await pg.click('#tenendb'); await A.until(async () => (await A.prop()).pastTen?.length);
    await A.open('p/p1/print/inventory'); let t = await A.text('article.print'); ok('13 the next check-in starts without the last tenant\'s photos or readings, even from the same day', !/Jordan|04512/.test(t) && await pg.locator('figure').count() === 0, t.slice(0, 600));
    await A.photo({ id: 'k1', propertyId: 'p1', roomId: 'r1', stage: 'after', caption: 'Kim sofa' }); await A.open('p/p1/utilities', '[data-ut=gasmeter]'); ok('13 the old readings stay in the history, marked', /past tenancy/i.test(await pg.locator('[data-ut=gasmeter]').first().evaluate(e => e.textContent)));
    await pg.click('[data-ut=gasmeter] summary'); await pg.selectOption('[data-ut=gasmeter] .mlabel', 'Check-in'); await pg.fill('[data-ut=gasmeter] .mval', '05001'); await pg.click('[data-ut=gasmeter] [data-madd]'); await A.until(async () => (await A.get('utilities', 'p1:gasmeter')).readings.length === 3);
    await A.open('p/p1/print/inventory'); t = await A.text('article.print'); ok('13 its own photos and readings print', /Kim sofa/.test(t) && /05001/.test(t) && !/04512|Jordan/.test(t));
    // ended before v44: no copy of the photos or readings
    await A.put('properties', let_({ tenancy: { docs: {} }, invFrom: undefined, pastTen: [{ id: 'old', tenants: 'Old Tenant', start: day(-500), endedAt: day(-100), deleteAfter: day(2000), inv: { date: day(-500), lockedAt: iso(-500), rooms: { r1: items(), r9: [it('q', 'Hatch', { c: 'Good' })] }, out: { items: {} } } }, { id: 'nl', tenants: 'Never Locked', start: day(-900), endedAt: day(-600), deleteAfter: day(1500), inv: { date: day(-900), rooms: { r1: items() } } }, { id: 'none', tenants: 'Bare', endedAt: day(-90), deleteAfter: day(2000), inv: null }] })); await A.patch('photos', 'k1', { created: iso(-400) });
    await A.open('p/p1/let', '[data-pt=old] a'); ok('2 ended before v44: says the photos and readings were not kept', /not kept/.test(await A.text('[data-pt=old]')) && /no inventory/.test(await A.text('[data-pt=none]')) && await pg.locator('[data-pt=none] a').count() === 0);
    await pg.click('[data-pt=old] a'); await pg.waitForSelector('#pastnote'); t = await A.text('article.print'); ok('2 and what was kept still opens', /not kept with it/.test(t) && /Walls Fair/.test(t) && /Hatch Good/.test(t) && !/No photographs for this area/.test(t), t.slice(0, 500));
    await A.open('p/p1/let', '[data-pt=nl] a'); await pg.click('[data-pt=nl] a'); await pg.waitForSelector('#pastnote'); t = await A.text('article.print'); ok('2 one never locked opens too', /Walls Fair/.test(t) && /Photographs not kept/.test(t) && !/record locked/.test(t), t.slice(0, 500));
    await A.open('p/p1/print/inventory'); ok('13 its photos stay out of the next check-in too', !/Kim sofa/.test(await A.text('article.print')));
    await A.ctx.close();
  });
  await part('3 PDF content', async () => {
    const A = await app(), pg = A.pg; await A.setup({ inv: { date: day(0), rooms: { r1: items() }, out: { items: {} } } });
    await A.open('p/p1/print/inventory'); let row = async s => (await pg.locator('article.print tr', { hasText: s }).allInnerTexts()).map(x => x.trim().replace(/\s+/g, ' ')).join('|');
    ok('3 nothing ticked: nothing claimed', !/Yes/.test(await A.text('article.print')));
    A.chooseAnswer = 'start'; // v58: a tick after the tenancy started asks which day; these take the start date
    await A.open('p/p1/let', '[data-doc=keys]'); for (const k of ['keys', 'alarms', 'epc', 'pi']) { if (k === 'pi') A.chooseAnswer = 'today'; /* v58: the prescribed information asks which day it was served, and the start date isn't offered */ await pg.locator(`[data-doc=${k}]`).check(); await A.until(async () => (await A.prop()).tenancy.docs[k]); await nap(150); }
    await A.open('p/p1/print/inventory'); ok('3 keys, alarms and documents print from what is ticked', /Yes/.test(await row('Keys handed over')) && /Yes/.test(await row('CO alarms tested')) && /Yes/.test(await row('Energy performance')) && /Yes/.test(await row('prescribed information')) && !/Yes/.test(await row('Gas safety certificate')), await A.text('article.print'));
    const jpg = await A.jpg(), f = (name, buffer) => ({ name, mimeType: 'image/jpeg', buffer });
    await A.open('p/p1/inventory', '.invroom'); await pg.locator('.invroom').first().evaluate(e => { e.open = true; });
    await A.pick('[data-iph=r1]', [f('le.jpg', withExif(jpg, '2026:11:20 10:15:00')), f('be.jpg', withExif(jpg, '2025:03:04 23:59:58', false)), f('none.jpg', jpg), f('bad.jpg', withExif(jpg, '0000:00:00 00:00:00'))]);
    const ph = (await A.all('photos')).map(x => x.taken).sort(); ok('3 the date taken is read from the file and saved on the photo', JSON.stringify(ph) === JSON.stringify(['', '', '2025-03-04T23:59:58', '2026-11-20T10:15:00']), ph);
    await A.open('p/p1/print/inventory'); const t = await A.text('.inv-room .pgrid'); ok('3 the PDF prints the date taken, and "added" only when there is none', /taken 20 Nov 2026,? (at )?10:15/.test(t) && /taken 4 Mar 2025/.test(t) && (t.match(new RegExp(`added ${dmy(day(0))}`, 'g')) || []).length === 2, t); await shot(A, 'dates');
    const r = await pg.evaluate(async ([a, b]) => { const { exifTaken } = await import('/app.js'), u = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer; const full = u(a), out = [exifTaken(u(b)), exifTaken(new ArrayBuffer(0)), exifTaken(new ArrayBuffer(3))]; let threw = 0; for (let n = 0; n < Math.min(full.byteLength, 140); n++) try { exifTaken(full.slice(0, n)); } catch { threw++; } return [exifTaken(full), ...out, threw]; }, [withExif(jpg, '2026:11:20 10:15:00').toString('base64'), jpg.toString('base64')]);
    ok('3 the reader never fails on a file with no EXIF, or cut short anywhere', JSON.stringify(r) === JSON.stringify(['2026-11-20T10:15:00', '', '', '', 0]), r);
    // no EXIF, but the file itself is dated
    const fs = require('fs'), dir = fs.mkdtempSync(require('os').tmpdir() + '/ps44-'), file = dir + '/old.jpg'; fs.writeFileSync(file, jpg); const at = new Date(2026, 9, 5, 9, 30); fs.utimesSync(file, at, at);
    await A.open('p/p1/inventory', '.invroom'); await pg.locator('.invroom').first().evaluate(e => { e.open = true; }); await A.pick('[data-iph=r1]', file); fs.rmSync(dir, { recursive: true }); await A.open('p/p1/print/inventory'); ok("3 no EXIF: the file's own date, marked as that", /taken 5 Oct 2026,? (at )?09:30 \(file date\)/.test(await A.text('.inv-room .pgrid')), await A.text('.inv-room .pgrid'));
    await A.ctx.close();
  });
  await part('4 and 5 due list', async () => {
    const A = await app(), pg = A.pg, /* v71: and the papers ticked as given, as a missing one is now listed */ given = { statement: true, gsc: true, eicr: true, epc: true }, /* v59: with a right to rent check, and certificates from before the start, as each of those is now tracked too */ ten = (r, p) => ({ tenants: 'T', start: day(-40), rtr: day(-45), rent: 1000, deposit: 1000, depReceived: day(r), ...(p ? { depProtected: day(p) } : {}), docs: { ...given } }), cert = { gsc: { date: day(-50) }, eicr: { date: day(-50) }, epc: { date: day(-10) } };
    const P = (id, address, o) => A.put('properties', let_({ id, address, compliance: cert, tenancy: { docs: {} }, ...o }));
    await P('late', '1 Late Road', { tenancy: ten(-40, -5) }); await P('over', '2 Over Road', { tenancy: ten(-33) }); await P('good', '3 Good Road', { tenancy: { ...ten(-40, -39), docs: { ...given, pi: true }, docsAt: { pi: { date: day(-39), how: 'email' } } } }); /* v58: protected and served, else it stays on the list */ await P('soon', '4 Soon Road', { tenancy: ten(-10) });
    await P('none', '5 Bare Road', { compliance: { eicr: { s: 'na' } } }); await P('gas', '6 Gas Road', { compliance: { ...cert, gsc: { date: day(-400) } } }); await P('view', '7 View Road', { status: 'viewing', compliance: {} }); for (let i = 0; i < 6; i++) await P('s' + i, `Upcoming ${i} Road`, { compliance: { ...cert, gsc: { date: day(-340 + i) } } });
    await A.open('', '#due'); const rows = async () => (await pg.locator('#due a').allInnerTexts()).map(x => x.replace(/\s+/g, ' ')); let r = await rows();
    ok('4 a missed deposit deadline is on Home', r.some(x => /Deposit not protected · 2 Over Road/.test(x) && x.includes(dmy(day(-4)))), r);
    ok('4 one protected late stays, with both dates', r.some(x => /Deposit protected late · 1 Late Road/.test(x) && x.includes(dmy(day(-5))) && x.includes(dmy(day(-11)))), r);
    ok('4 one protected in time is not listed', !r.some(x => /3 Good/.test(x)));
    ok('5 a let with no certificates recorded is listed; N/A and a viewing are not', r.some(x => /No gas safety or EPC record · 5 Bare Road/.test(x)) && !r.some(x => /7 View/.test(x)), r);
    const bad = await pg.$$eval('#due a', a => a.map(e => e.classList.contains('bad'))); ok('5 everything overdue comes first and shows', bad.filter(Boolean).length === 4 && bad.slice(0, 4).every(Boolean) && r.some(x => /Gas safety certificate · 6 Gas Road/.test(x)), r); await shot(A, 'home');
    /* v54: the let houses not on the landlord register add one line between them, at the end */ ok('5 only what is not due yet is folded', /Show 5 more, not due yet/.test(await A.text('#duemore')) && r.length === 7, r); await pg.click('#duemore'); r = await rows(); ok('5 and one tap shows it', r.length === 12 && /^Landlord register · \d+ let houses/.test(r.at(-1)) && await pg.locator('#duemore').count() === 0, r);
    ok('5 each row goes where it is fixed', await pg.$$eval('#due a', a => a.every(e => /Deposit/.test(e.innerText) ? /\/let$/.test(e.hash) : /\/checks\/certs$/.test(e.hash))));
    await A.patch('properties', 'over', { compliance: {} }); await A.patch('properties', 'over', { compliance: { gsc: { date: day(-400) } } }); await A.open('p/over/overview', '#todo'); /* v69: the longest overdue is said once, on the Next step card above the list */ const card = await A.text('#nextstep'), td = (await pg.locator('#todo a').allInnerTexts()).map(x => x.replace(/\s+/g, ' '));
    ok('5 on the Overview the overdue ones come before the rest, not behind Show all', /Deposit overdue/.test(td[0]) && /Gas safety certificate Overdue: was due/.test(card) && td.slice(0, 3).some(x => /No EICR or EPC record/.test(x)), [card, td]);
    await A.open('p/late/let', '#tenf'); const c = await A.text('.callout.r'); ok('4 the Tenancy tab says it was late, with both dates', /protected late/.test(c) && c.includes(dmy(day(-5))) && c.includes(dmy(day(-11))), c);
    await A.set('[data-t=depProtected]', day(-39)); await pg.waitForFunction(() => !/protected late/.test(document.querySelector('#tab').innerText)); ok('4 and stops once the date is put right', true);
    await A.ctx.close();
  });
  await part('6 certificates', async () => {
    const A = await app(), pg = A.pg; await A.setup({ compliance: { gsc: { date: day(-400) } } }); await A.open('p/p1/let', '.certlink'); await shot(A, 'let'); const t = await A.text('.certlink'); ok('6 the Tenancy tab shows the certificates', /Gas safety: overdue/.test(t) && /EICR: not recorded/.test(t), t);
    await pg.click('.certlink'); await pg.waitForSelector('#certs'); await pg.waitForFunction(() => scrollY > 500); await nap(500); await shot(A, 'certs');
    const y = await pg.evaluate(() => [document.querySelector('#certs').getBoundingClientRect().top, Math.max(...[...document.querySelectorAll('.top, .tabs')].map(e => e.getBoundingClientRect().bottom)), document.querySelector('[data-c=gsc]').getBoundingClientRect().bottom, innerHeight]);
    ok('6 one tap lands on them, clear of the bars', y[0] >= y[1] - 1 && y[0] < 260 && y[2] < y[3], y); await pg.fill('[data-c=gsc] [data-f=date]', day(-1)); await pg.locator('[data-c=gsc] [data-f=date]').blur(); await A.until(async () => (await A.prop()).compliance.gsc.date === day(-1)); ok('6 and they can be filled in there', !/Overdue/.test(await A.text('[data-c=gsc]')));
    await A.ctx.close();
  });
  await part('7 repair report', async () => {
    const A = await app(), pg = A.pg, d = (id, desc, o) => ({ id, element: 'Plumbing and drainage', roomId: 'r1', desc, sev: 3, created: iso(-1), ...o });
    await A.setup({ defects: [d('d1', 'Leaking basin trap', { photoId: 'pd', workIds: ['w1'] }), d('d2', 'Other fault', { sev: 1 })] }, { photos: [{ id: 'pd', caption: 'Basin', defectId: 'd1' }], works: [{ id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'Replace trap', unit: 'item', qtyMode: 'manual', qty: 1, rate: 85, trade: 'Plumber', status: 'planned', defectId: 'd1', created: iso(-1) }, { id: 'w2', propertyId: 'p1', key: 'custom', desc: 'Rewire', unit: 'item', qtyMode: 'manual', qty: 1, rate: 4000, status: 'planned', created: iso(-1) }] });
    await A.open('p/p1/defects', '[data-did=d1]'); await pg.click('[data-did=d1] a:has-text("Repair report")'); await pg.waitForSelector('article.print'); const t = await A.text('article.print'); await shot(A, 'repair');
    ok('7 one defect: address, date, where, what, rating, photo, work and cost', /1 Test Street/.test(t) && t.includes(dmy(iso(-1))) && /Lounge/.test(t) && /Leaking basin trap/.test(t) && /Urgent/.test(t) && /Replace trap Plumber £85/.test(t) && await pg.locator('article.print img').count() === 1, t);
    ok('7 and nothing else', !/Other fault|Rewire|m²|contingency/i.test(t)); const pdf = await pg.pdf({ format: 'A4' }); ok('7 on one page', (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length === 1);
    await A.open('p/p1/print/repair/d2'); ok('7 with no work linked it says so', /No work has been listed/.test(await A.text('article.print')));
    await A.ctx.close();
  });
  await part('8 same as check-in', async () => {
    const A = await app(), pg = A.pg; await A.setup({ inv: { date: day(-30), lockedAt: iso(-30), rooms: { r1: items() }, out: { date: day(0), items: { i1: { c: 'Poor', cl: 'Dirty', charge: 50 } } } } });
    await A.open('p/p1/inventory', '[data-im=out]'); await pg.click('[data-im=out]'); await pg.waitForSelector('[data-osame=r1]', { state: 'attached' }); await pg.locator('.invroom').first().evaluate(e => { e.open = true; }); await pg.click('[data-osame=r1]'); const p = await A.until(async () => { const q = await A.prop(); return q.inv.out.items.i2 && q; });
    ok('8 fills only what has not been checked, and leaves what check-in never recorded', p.inv.out.items.i2.c === 'Good' && p.inv.out.items.i2.cl === 'Clean' && p.inv.out.items.i1.c === 'Poor' && !p.inv.out.items.i3, p.inv.out); await pg.waitForFunction(() => !document.querySelector('[data-osame]')); await shot(A, 'out');
    ok('box text is 16px or more', await pg.$$eval('input, select', a => a.filter(e => e.offsetParent && !/checkbox|radio/.test(e.type)).every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)));
    await pg.setViewportSize({ width: 320, height: 640 }); await nap(200); ok('nothing spills at 320px', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await A.ctx.close();
  });
  const errs = seen.flatMap(([, x]) => x.errs), stray = seen.flatMap(([c]) => c.stray); ok('no page errors, and nothing left this machine', !errs.length && !stray.length, [errs, stray]);
  await close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.stack); await close(); process.exit(1); });

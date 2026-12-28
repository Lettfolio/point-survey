// v65: pricing links for builders. The app's side (Builders tab), the builder's page (quote.html), and what a hostile or odd reply can do.
//   test/run-all.sh v65      or      python3 -m http.server 8123 &   then   node test/v65.test.cjs   (SHOTS=dir keeps screenshots)
// The cloud is the mock's. Who may do what in the real database is checked by test/links-db.sh.
const { phone, Cloud, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 900))); if (!c) fails++; };
const part = async (n, f) => { try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 900)); } };
const until = async (f, ms = 12000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(80); } while (Date.now() - t < ms); return v; };
const work = (id, key, o = {}) => ({ id, propertyId: 'p1', key, desc: key, unit: 'item', qty: 1, qtyMode: 'manual', rate: 500, status: 'planned', trade: 'Builder', roomId: null, created: '2026-01-01T00:00:00.000Z', ...o });

(async () => {
  const cloud = new Cloud(), A = await phone(cloud, 'A'), pg = A.pg; pg.setDefaultTimeout(20000);
  const shot = async (p, n) => { if (process.env.SHOTS) { await nap(400); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png`, fullPage: true }); } };
  const text = async (p, s) => (await p.locator(s).allInnerTexts()).join(' | ').replace(/\s+/g, ' ').trim(), b1 = async () => (await A.get('properties', 'p1')).builders.find(b => b.id === 'b1');
  const open = async () => { await A.load('p/p1/builders'); await pg.waitForSelector('details.bq'); if (!await pg.locator('details.bq[data-bid="b1"][open]').count()) await pg.click('details.bq[data-bid="b1"] > summary'); };
  const dlg = 'dialog.modal', link = () => [...cloud.links.values()].find(l => l.builder_id === 'b1');
  await A.put('settings', { id: 'prefs', values: { company: 'Point PM', preparer: 'Dan', contact: '0151 000 0000, dan@test.invalid' } });
  await A.put('properties', prop({ address: '9 Cobden Street', postcode: 'L6 6AB', access: 'KEYSAFE 4417', notes: 'SECRETNOTE', quoteBy: '2027-01-15', budget: 31234, defects: [{ id: 'd1', element: 'Roof', desc: 'Slipped slates', sev: 3, notes: 'SECRETNOTE', cost: 987 }],
    builders: [{ id: 'b1', name: 'Builder 1', quote: { r1: 777 } }, { id: 'b2', name: 'RIVALCO', lump: 28888 }] }));
  await A.put('rooms', room({ length: 4, width: 3, notes: 'SECRETNOTE' })); await A.put('works', work('w1', 'rewire', { desc: 'Full rewire <b>now</b>', spec: 'To BS 7671', rate: 4321 })); await A.put('works', work('w2', 'skimw', { desc: 'Skim walls', roomId: 'r1', unit: 'm²', qty: 20, rate: 13 }));
  await A.put('works', work('w3', 'door', { desc: 'New door', roomId: 'r1', unit: 'each', qty: 2 })); await A.put('works', work('w4', 'x', { desc: 'DONEWORK', status: 'done' })); await A.put('works', work('w5', 'paint', { desc: 'Paint', roomId: 'r1' }));
  await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1', stage: 'viewing', caption: 'SECRETNOTE' }); await A.photo({ id: 'ph2', propertyId: 'p1', roomId: 'r1', stage: 'receipt' });

  await part('1 making one', async () => {
    await open(); await pg.click('[data-lk=new]'); ok('1 signed out, it says to sign in', /Sign in first/.test(await text(pg, dlg))); await pg.click('.mclose');
    await A.signIn(); await open(); await pg.click('[data-bid=b1] [data-lk=new]'); await pg.waitForSelector('#lkgo'); const T = await text(pg, dlg); await shot(pg, '1-make');
    ok('1 it says what they will and won\'t see', /They will see: the address, 4 lines/.test(T) && /1 problem you logged/.test(T) && /They won't see: your estimate or budget, other quotes, access and key details/.test(T) && /Include 1 room photo/.test(T), T);
    await pg.click('#lkgo'); await pg.waitForSelector('#lkurl'); const url = await pg.inputValue('#lkurl'), l = link(); await shot(pg, '1-share');
    ok('1 the address ends in the token, after a #', new RegExp(`/quote\\.html#${l.token}$`).test(url) && /^[A-Za-z0-9_-]{43}$/.test(l.token), url);
    const S = JSON.stringify(l.pack); ok('1 nothing private is in it', !/SECRETNOTE|KEYSAFE|4417|31234|RIVALCO|28888|4321|987|DONEWORK|"rate"|777/.test(S), S);
    ok('1 the lines, sizes, spec and one photo are', l.pack.lines.length === 4 && l.pack.lines[0].spec === 'To BS 7671' && l.pack.lines.some(x => x.qty === '20.00' || x.qty === '20') && l.photos.size === 1 && l.pack.photos.length === 1 && l.pack.rooms[0].size.startsWith('4'), l.pack);
    ok('1 it lasts 30 days', Math.abs(Date.parse(l.expires_at) - Date.now() - 30 * 864e5) < 6e4); await pg.click('.mclose'); await pg.waitForSelector('[data-lkst]'); ok('1 the card says it is not opened yet', /Not opened yet/.test(await text(pg, '[data-lkst]'))); await shot(pg, '1-card');
  });

  let Q, q; const url = () => pg.url().split('#')[0].replace(/[^/]*$/, '') + 'quote.html#' + link().token;
  await part('2 the builder\'s page', async () => {
    Q = await phone(cloud, 'Q'); q = Q.pg; q.setDefaultTimeout(15000); await q.goto(url()); await q.waitForSelector('.line'); await until(() => q.locator('.ph img').count()); await shot(q, '2-page');
    const T = await text(q, 'main'); ok('2 it shows the job, who asks and by when', /9 Cobden Street, L6 6AB/.test(T) && /Point PM, Dan would like your price/.test(T) && /15 January 2027/.test(T) && /Slipped slates|1 problem found/.test(T), T);
    ok('2 what was typed shows as text, never as HTML', /Full rewire <b>now<\/b>/.test(T) && !await q.locator('.what b b').count()); ok('2 no prices of ours', !/4,?321|28,?888|31,?234/.test(T));
    ok('2 its owner sees it was opened', !!link().opened_at); ok('2 the phone number can be rung', await q.locator('a[href="tel:01510000000"]').count() === 1 && await q.locator('a[href="mailto:dan@test.invalid"]').count() === 1);
    await q.click('#send'); ok('2 nothing priced: it says so', /Price at least one line/.test(await text(q, '#serr')));
    await q.fill('[data-line=w1]', '4,200'); await q.fill('[data-line=w2]', '12.5.0'); await q.locator('[data-line=w2]').blur(); ok('2 a figure it can\'t read is queried, not guessed', /Type one figure/.test(await text(q, '[data-id=w2] .err'))); await q.click('#send'); ok('2 and stops the send', /another look/.test(await text(q, '#serr')) && !link().replies);
    await q.fill('[data-line=w2]', '£300'); ok('2 the rate is worked out', /£15 per m²/.test(await text(q, '[data-id=w2] .per')), await text(q, '[data-id=w2]')); await q.selectOption('[data-id=w2] select', 'ps'); await q.selectOption('[data-id=w3] select', 'exc');
    await q.click('text=Add a line'); await q.fill('[aria-label="Extra 1: what it is"]', 'Skip permit'); await q.fill('[aria-label="Extra 1: price"]', '60'); await q.locator('[data-id=w1] .link').click(); await q.fill('[data-id=w1] textarea', 'Needs a new board');
    ok('2 the total adds up', /£4,560/.test(await text(q, '#total')) && /1 line to go/.test(await text(q, '#total')), await text(q, '#total'));
    await q.reload(); await q.waitForSelector('.line'); ok('2 what was typed is still there after a reload', await q.inputValue('[data-line=w1]') === '4,200' && /£4,560/.test(await text(q, '#total')) && await q.inputValue('[data-id=w1] textarea') === 'Needs a new board');
    await q.click('#send'); ok('2 it asks for a name', /Add your name/.test(await text(q, '#serr'))); await q.fill('[autocomplete=organization]', 'Harker & Sons'); await q.fill('[autocomplete=tel]', '07700 900456'); await q.fill('main .two input >> nth=0', '6'); await q.fill('input[type=date]', '2027-02-01');
    Q.offline = true; await q.click('#send'); await q.waitForSelector('dialog'); ok('2 the line with no price is named first', /1 line has no price/.test(await text(q, 'dialog')) && /Paint/.test(await text(q, 'dialog'))); await shot(q, '2-gap'); await q.click('dialog .go'); await until(async () => /Not sent/.test(await text(q, '#serr')));
    ok('2 no signal: not sent, and it says it is safe', /Not sent.*safe on this phone/.test(await text(q, '#serr')) && !link().replies); Q.offline = false; await q.click('#send'); await q.click('dialog .go'); await until(() => link().replies); await until(async () => /Prices sent/.test(await text(q, 'dialog'))); await shot(q, '2-sent'); await q.click('dialog .go'); ok('2 sent', /were sent on/.test(await text(q, '#sent')));
    for (const w of [320, 390]) { await q.setViewportSize({ width: w, height: 700 }); ok(`2 it fits a screen ${w} wide`, await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }
    const small = await q.evaluate(() => [...document.querySelectorAll('button, input:not([type=radio]), select, summary')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.outerHTML.slice(0, 80))); ok('2 everything to tap is big enough', !small.length, small);
    ok('2 it went nowhere but our own cloud', !cloud.stray.length, cloud.stray); ok('2 no page errors', !Q.errs.length, Q.errs);
  });

  await part('3 looking through the prices', async () => {
    await A.load('p/p1/overview'); await A.sync(); /* v69: said on the Next step card */ await until(async () => /Look through the prices from Builder 1/.test(await text(pg, '#nextstep'))); ok('3 Overview says prices are in', /Look through the prices from Builder 1/.test(await text(pg, '#nextstep')), await text(pg, '#nextstep'));
    ok('3 nothing has changed by itself', (await b1()).quote.r1 === 777 && !(await b1()).lines); await open(); ok('3 the card says so too', /Their prices are in/.test(await text(pg, '.linkbox')), await text(pg, '.linkbox')); await shot(pg, '3-card');
    await pg.click('[data-lk=read]'); await pg.waitForSelector('#rapply'); const T = await text(pg, dlg); await shot(pg, '3-review');
    ok('3 the review shows who, weeks, start, notes and what is unpriced', /Harker & Sons, 07700 900456/.test(T) && /1 Feb 2027/.test(T) && /Needs a new board/.test(T) && /Skip permit/.test(T) && /Paint/.test(T), T); ok('3 and the total', /3 lines, £4,500\./.test(T), T);
    await pg.click('#rcancel'); ok('3 decide later: still waiting', !(await b1()).link && /Their prices are in/.test(await text(pg, '.linkbox')));
    await pg.click('[data-lk=read]'); await pg.click('#rapply'); await until(async () => (await b1()).link); const b = await b1();
    ok('3 the lines are in, with the guess and the one left out', b.lines.w1.p === 4200 && b.lines.w2.p === 300 && b.lines.w2.s === 'ps' && b.lines.w3.s === 'exc' && !b.lines.w5, b); ok('3 the name, number and weeks fill what was blank', b.name === 'Harker & Sons' && b.contact === '07700 900456' && b.weeks === 6 && /Needs a new board/.test(b.notes) && /Skip permit £60/.test(b.notes), b);
    ok('3 the old room price is gone', !b.quote.r1); ok('3 no longer waiting', !await pg.locator('[data-lk=read]').count()); await pg.click('.toast button'); await until(async () => !(await b1()).link); ok('3 Undo puts all of it back', (await b1()).quote.r1 === 777 && (await b1()).name === 'Builder 1' && !(await b1()).lines?.w1, await b1());
  });

  await part('4 one price for the whole job', async () => {
    await q.setViewportSize({ width: 390, height: 844 }); await q.click('text=One price for it all'); await q.fill('#lump', '9500'); await q.selectOption('[aria-label="Your prices are"], .f select', '20'); await shot(q, '4-lump'); await q.click('#send'); await until(() => link().replies === 2);
    ok('4 only what is left out goes with it', link().reply.lump === 9500 && link().reply.lines.every(x => !x.p) && !link().reply.extras.length, link().reply); await A.sync(); await open(); await pg.click('[data-lk=read]'); await pg.waitForSelector('#rapply'); const T = await text(pg, dlg); ok('4 the total has the VAT', /One price for the whole job/.test(T) && /£11,400/.test(T), T);
    await pg.click('#rapply'); await until(async () => (await b1()).link?.n === 2); const b = await b1(); ok('4 it is their lump sum, plus VAT', b.lump === 9500 && b.vat === '20' && b.lines.w3.s === 'exc', b); await pg.waitForTimeout(300); ok('4 the card shows £11,400', /£11,400/.test(await text(pg, '[data-bid=b1] > summary')));
  });

  await part('5 a hostile or odd reply', async () => {
    const l = link(); l.reply = { mode: 'lines', lines: [{ id: 'w1', p: -5 }, { id: 'w2', p: 1e99, n: '<img src=x onerror="window.__bad=1">' }, { id: '__proto__', p: 5 }, { id: 'gone', p: 40, d: '<svg onload="window.__bad=1">' }, { id: 'w3', p: 80, q: '9', d: 'New door' }, { id: 'w3', p: 9999 }, null, 'x', { id: { a: 1 }, p: 3 }, { id: 'w5', p: '12' }],
      extras: [{ d: '<script>window.__bad=1</script>', p: 10 }, { d: 5 }], vat: '900', weeks: 'x', start: '9999-99-99', name: '<img src=x onerror="window.__bad=1">', contact: ['a'], notes: { a: 1 } }; l.replies = 3;
    await A.sync(); await open(); await pg.click('[data-lk=read]'); await pg.waitForSelector('#rapply'); const T = await text(pg, dlg); ok('5 only the one good price is offered', /1 line, £80\./.test(T) && /They priced a quantity of 9, yours is now 2/.test(T) && /not in your works any more/.test(T), T);
    ok('5 markup is shown as text', /<img src=x/.test(T) && !await pg.locator(`${dlg} img, ${dlg} script`).count()); await pg.click('#rapply'); await until(async () => (await b1()).link?.n === 3); const b = await b1(); ok('5 and saved as text, with nothing odd', b.lines.w3.p === 80 && !b.lines.w1 && b.vat === '' && b.lump === '' && !Object.keys(b.lines).includes('gone'), b); await open(); ok('5 nothing ran', !await pg.evaluate(() => window.__bad));
    for (const r of [null, [], 'x', 5, { lines: 5, extras: 'x' }]) { l.reply = r; l.replies++; await A.sync(); await open(); await pg.click('[data-lk=read]'); await pg.waitForSelector('#rapply'); ok(`5 a reply of ${JSON.stringify(r)} offers nothing`, await pg.isDisabled('#rapply')); await pg.click('#rskip'); await until(async () => (await b1()).link.n === l.replies); }
    ok('5 leaving one out changes no price', (await b1()).lines.w3.p === 80);
  });

  await part('6 the works change, and the link is updated', async () => {
    await open(); ok('6 nothing to say while they are the same', !await pg.locator('[data-lkold]').count()); await A.put('works', work('w6', 'gutter', { desc: 'New gutter' })); await open(); ok('6 it says the builder has the old list', await pg.locator('[data-lkold]').count() === 1); const was = link().token, ns = [...link().photos.keys()];
    await pg.click('[data-lk=update]'); await pg.click('#lkgo'); await until(() => link().pack.lines.length === 5); await until(async () => !await pg.locator('[data-lkold]').count()); ok('6 the same link has the new line', link().token === was && !await pg.locator('[data-lkold]').count()); await until(() => link().photos.size === 1); ok('6 and one copy of the photo', link().photos.size === 1 && link().pack.photos[0].n === [...link().photos.keys()][0], ns);
    await q.goto('about:blank'); await q.goto(url()); await q.waitForSelector('[data-id=w6]'); ok('6 what the builder typed is still there', await q.evaluate(() => document.querySelector('#lump').value) === '9500');
  });

  await part('7 a link that has closed', async () => {
    await open(); await pg.click('[data-lk=off]'); await until(() => !link()); ok('7 turned off, after asking', !link() && /Turn off/.test(A.dialogs.at(-1)), A.dialogs); await q.click('#send'); const d = q.locator('dialog .go'); await nap(300); if (await d.count()) await d.first().click(); await until(async () => /has closed/.test(await text(q, 'main'))); ok('7 the builder is told, and nothing is sent', /This link has closed/.test(await text(q, 'main')));
    for (const h of ['', '#x', '#' + 'Z'.repeat(43)]) { await q.goto('about:blank'); await q.goto(pg.url().split('#')[0] + 'quote.html' + h); await until(async () => /has closed/.test(await text(q, 'main'))); ok(`7 a wrong token (${h.length}) opens nothing`, /has closed/.test(await text(q, 'main'))); }
    ok('7 no page errors', !Q.errs.length, Q.errs);
  });

  await part('8 what goes wrong', async () => {
    cloud.badPhoto = true; await open(); await pg.click('[data-bid=b1] [data-lk=new]'); await pg.click('#lkgo'); await until(async () => (await text(pg, '#lkerr')) !== ''); ok('8 a photo that won\'t go: no half-made link is left', !link(), [...cloud.links.values()]); cloud.badPhoto = false; await pg.click('#lkgo'); await pg.waitForSelector('#lkurl'); await pg.click('.mclose');
    const B = await phone(cloud, 'B'); await B.signIn(); ok('8 the other phone has the link too', (await B.get('settings', 'links')).items[0].token === link().token);
    await A.run(async (_, { db }) => { const p = await db.get('properties', 'p1'); p.builders = p.builders.filter(b => b.id !== 'b1'); await db.put('properties', p); }); await A.sync(); ok('8 the builder is removed: a link just made is left for now', !!link()); link().created_at = new Date(Date.now() - 36e5).toISOString(); await A.sync(); ok('8 and tidied away after ten minutes', !link());
    cloud.links = null; await A.run(async (_, { db }) => { const p = await db.get('properties', 'p1'); p.builders.push({ id: 'b1', name: 'New' }); await db.put('properties', p); }); await open(); await pg.click('[data-bid=b1] [data-lk=new]'); await pg.click('#lkgo'); await until(async () => /switched on/.test(await text(pg, '#lkerr'))); ok('8 before the cloud has them, it says so', /aren't switched on/.test(await text(pg, '#lkerr')), await text(pg, '#lkerr'));
    ok('8 and sync carries on without them', !(await A.sync()).error); ok('8 no page errors', !A.errs.length, A.errs); await B.ctx.close();
  });

  await part('9 faults on this phone, and a deleted house', async () => {
    const cl = new Cloud(), C = await phone(cl, 'C'), p = C.pg, L = () => [...cl.links.values()][0], c1 = async () => (await C.get('properties', 'p1')).builders[0]; p.setDefaultTimeout(20000);
    await C.put('properties', prop({ address: '9 Cobden Street', postcode: 'L6 6AB', worksStart: '2027-02-01', builders: [{ id: 'b1', name: 'Ace', lines: { w1: { p: 100, s: 'inc' } } }] })); await C.put('works', work('w1', 'x', { desc: 'New door' }));
    await C.signIn(); const tab = async () => { await C.load('p/p1/builders'); await p.click('details.bq > summary'); }; await tab(); await p.click('[data-lk=new]'); await p.click('#lkgo'); await p.waitForSelector('#lkurl'); await p.click('.mclose');
    await tab(); const same = await p.locator('[data-lkold]').count(); await C.patch('properties', 'p1', { worksStart: '2027-03-01' }); await tab(); ok('9 a new start date: it says the builder sees the old one', !same && await p.locator('[data-lkold]').count() === 1, same);
    await C.patch('properties', 'p1', { worksStart: '2027-02-01', address: '11 Cobden Street' }); await tab(); ok('9 and a new address', await p.locator('[data-lkold]').count() === 1);
    L().reply = { mode: 'lines', lines: [{ id: 'w1', p: 900 }], extras: [{ d: 'Skip', p: 60 }], name: 'Ace' }; L().replies = 1; await C.sync(); await tab(); await p.click('[data-lk=read]'); await p.click('[data-ra]');
    // the phone won't save the house: nothing of theirs may come in with the next thing typed
    await p.evaluate(() => { const O = IDBObjectStore.prototype.put; window.__put = () => { IDBObjectStore.prototype.put = O; }; IDBObjectStore.prototype.put = function (...a) { if (this.name === 'properties') throw new DOMException('full', 'QuotaExceededError'); return O.apply(this, a); }; });
    await p.click('#rapply'); await until(async () => !await p.locator('#rapply').count()); await until(async () => (await C.all('works')).length === 1); await p.evaluate(() => window.__put()); for (const d of await p.locator('dialog[open] .mclose').all()) await d.click();
    await p.fill('[data-bf=weeks]', '7'); await p.locator('[data-bf=weeks]').blur(); await until(async () => String((await c1()).weeks) === '7'); const b = await c1(); ok('9 prices that could not be saved do not come in later unseen', String(b.weeks) === '7' && b.lines.w1.p === 100 && !b.link && (await C.all('works')).length === 1, b);
    await tab(); ok('9 and they are still waiting to be looked through', await p.locator('[data-lk=read]').count() === 1);
    // the list of links can't be read: the house still opens
    const noList = `(() => { const O = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (k) { if (k === 'links') throw new DOMException('damaged', 'UnknownError'); return O.call(this, k); }; })()`; await p.evaluate(noList);
    await p.evaluate(() => { location.hash = '#/p/p1/overview'; }); await until(async () => /11 Cobden Street/.test(await text(p, '#app')) && !await p.locator('[data-lkst]').count() && await p.locator('#tab').innerText().then(t => /Still to do/i.test(t))); ok('9 the Overview opens without the list of links', /Still to do/i.test(await text(p, '#tab')), await text(p, '#tab'));
    await p.evaluate(() => { location.hash = '#/p/p1/builders'; }); await until(() => p.locator('details.bq').count()); ok('9 and so does Builders', await p.locator('details.bq').count() === 1);
    // a unit that is missing on the builder's page
    L().pack.lines[0].qty = '4'; L().pack.lines[0].q = 4; delete L().pack.lines[0].unit; const D = await phone(cl, 'D'); await D.pg.goto(p.url().split('#')[0].replace(/[^/]*$/, '') + 'quote.html#' + L().token); await D.pg.fill('[data-line=w1]', '80'); ok('9 a line with no unit has no "per undefined"', (await text(D.pg, '[data-id=w1] .per')) === '', await text(D.pg, '[data-id=w1]')); await D.ctx.close();
    L().created_at = new Date(Date.now() - 36e5).toISOString(); await C.load('p/p1/overview'); await C.run(async (_, { db }) => { await db.delProp('p1', 0); }); await C.sync(); ok('9 the house is deleted: the link, its copy and the prices go from the cloud', !cl.links.size, [...cl.links.values()]); await C.ctx.close();
  });
  await close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
})();

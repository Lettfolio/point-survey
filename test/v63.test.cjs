// v63: the house summary and the second opinion.
//   test/run-all.sh v63      or      python3 -m http.server 8123 &   then   node test/v63.test.cjs   (SHOTS=dir keeps screenshots)
// The AI service is the mock's (cloud.ai): these check what the app sends it, and what the app does with a good, a bad and a hostile answer. They don't call the real one.
const { phone, Cloud, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0, checks = 0; const ok = (n, c, x) => { checks++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 900))); if (!c) fails++; };
const part = async (n, f) => { if (process.env.ONLY && !n.startsWith(process.env.ONLY)) return; try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 700)); } };
const until = async (f, ms = 12000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(80); } while (Date.now() - t < ms); return v; };

const HOUSE = () => prop({ address: '9 Cobden Street, Liverpool', postcode: 'L6 6AB', status: 'viewing', price: 80000, age: 'pre1919', htype: 'mid', agent: 'Reeds Bright', notes: 'Agent Reeds Bright says vacant. Ring 07700 900123 or jo@example.com. Or 0044 7700 900123, 00447700900123, +44 (0)7700 900123, 07700.900123, +1 212 555 0123. L6 6AB is a quiet area. Cobden Street side wall leans.',
  quickNotes: 'Mrs Okafor next door is friendly. See https://example.com/listing/9-cobden', tenancy: { tenants: 'Marta Zielinska and Tom Birch' }, purchase: { contacts: [{ id: 'k1', role: 'Solicitor', name: 'Priya Anand', firm: 'Anand Law' }] },
  deal: { fund: 'bridge', gdv: 130000, rent: 850 }, checks: { 'Structure|Pointing condition': { s: 'issue', note: 'Marta Zielinska says it leaks' }, 'Services|Boiler age and make noted': { s: 'issue' } },
  defects: [{ id: 'd1', element: 'Damp', desc: 'Wet wall by bay', sev: 2, cause: 'unknown', roomId: 'r1' }, { id: 'd2', element: 'Stairs', desc: 'Loose handrail', sev: 3 }],
  builders: [{ id: 'b1', name: 'Harker & Sons Ltd', contact: '07700 900456', quote: { r1: 900 }, lines: { w1: { s: 'exc' } } }, { id: 'b2', name: 'Vale Homes', lump: 9000, lines: { w1: { s: 'exc' } } }] });
const work = (id, key, o = {}) => ({ id, propertyId: 'p1', key, desc: key, unit: 'item', qty: 1, qtyMode: 'manual', rate: 500, status: 'planned', trade: 'Builder', roomId: null, created: '2026-01-01T00:00:00.000Z', ...o });
const R1 = () => room({ id: 'r1', name: 'Front room', length: 4, width: 3, notes: 'Damp on the bay wall. Harker & Sons looked at it.', cond: { walls: 'replace' }, damp: [{ id: 'm1', wall: 'Bay', h: '30', v: '28%' }] });
const fill = async A => { await A.put('properties', HOUSE()); await A.put('rooms', R1()); await A.put('rooms', room({ id: 'r2', name: 'Kitchen', type: 'kitchen', order: 1, notes: 'No damp, mould or cracks.' }));
  await A.put('works', work('w1', 'rewire', { desc: 'Full rewire including new consumer unit', rate: 4200 })); await A.put('works', work('w2', 'skimw', { desc: 'Skim walls', rate: 300, roomId: 'r1' })); await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1', stage: 'viewing', caption: 'Damp stain by the bay' }); };
const said = async (pg, s) => (await pg.locator(s).allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());

(async () => {
  const cloud = new Cloud(), A = await phone(cloud, 'A'), pg = A.pg; pg.setDefaultTimeout(20000);
  const shot = async n => { if (process.env.SHOTS) { await nap(500); await pg.screenshot({ path: `${process.env.SHOTS}/${n}.png`, fullPage: true }); } };
  const look = () => said(pg, '#blook [data-look] span'), brief = async () => { const p = await A.get('properties', 'p1'); return p.brief ? JSON.parse(p.brief) : null; };
  const open = async () => { await A.load('p/p1/brief'); await pg.waitForSelector('#brief'); };
  const id = (F, re) => F.find(f => re.test(f.text))?.id || 'none';
  await fill(A);

  await part('1 the second opinion, with no signal and no sign-in', async () => {
    A.offline = true; await A.load('p/p1/overview'); await pg.waitForSelector('#briefcard'); ok('1 the card is on Overview and says how many gaps', /House summary/.test((await said(pg, '#briefcard'))[0]) && /\d likely gaps found/.test((await said(pg, '#briefcard'))[0]), await said(pg, '#briefcard')); await shot('1-overview');
    await pg.click('#briefcard'); await pg.waitForSelector('#brief'); const L = await look(), T = L.join('\n'); await shot('1-second-opinion');
    ok('1 damp in a room with no damp work', /Damp noted in Front room, but no damp work is in the works\./.test(T), L); ok('1 "No damp, mould or cracks" is not damp', !/Kitchen/.test(T) && !/Mould|Cracks/.test(T), L);
    ok('1 a check marked as a problem with no work', /“Pointing condition” is marked as a problem/.test(T) && /“Boiler age and make noted”/.test(T), L);
    ok('1 a problem with no known cause, and one with no price', /cause isn't known yet for “Damp: Wet wall by bay”/.test(T) && /“Stairs: Loose handrail” is logged as a problem, but has no price/.test(T), L);
    ok('1 asbestos before a rewire', /no asbestos test or survey/.test(T), L); ok('1 a quote that leaves out the rewire, by name, at your own estimate', /Harker & Sons Ltd's quote leaves out “Full rewire including new consumer unit”: £4,200 at your own estimate/.test(T) && /Vale Homes's quote leaves out “Full rewire/.test(T), L);
    ok('1 an end value with no sales behind it', /end value of £130,000 has no comparable sales/.test(T), L);
    ok('1 every line opens a screen of this house', (await pg.$$eval('#blook a', a => a.map(x => x.getAttribute('href')))).every(h => /^#\/p\/p1\/(r\/r1|checks|defects|works|builders|deal)$/.test(h)));
    await pg.click('#bgo'); await until(async () => /No signal|Sign in|connection/i.test((await said(pg, 'dialog.modal')).join(' '))); ok("1 writing one without a sign-in says why it can't", /Couldn't write the summary/.test((await said(pg, 'dialog.modal')).join(' ')), await said(pg, 'dialog.modal')); await pg.click('dialog .mclose');
    ok('1 and nothing was sent or saved', !cloud.asked.length && !await brief()); A.offline = false;
  });

  await part('2 the gaps go once they are answered', async () => {
    await A.put('works', work('w3', 'damp', { roomId: 'r2' })); await open(); ok('2 damp work in another room is no answer', /Front room, but no damp work is in the works there/.test((await look()).join('\n')), await look());
    await A.patch('works', 'w3', { roomId: 'r1' }); await A.put('works', work('w4', 'asbsurvey', { desc: 'Asbestos survey' })); await A.put('works', work('w5', 'boiler', { desc: 'Boiler' })); await A.put('works', work('w6', 'repoint', { desc: 'Repoint' }));
    await A.patch('properties', 'p1', { contractor: 'b2', comps: [{ id: 'c1', address: 'x', price: 125000 }], defects: [], builders: [{ id: 'b1', name: 'Harker & Sons Ltd', lines: { w1: { s: 'exc' } }, quote: { r1: 900 } }, { id: 'b2', name: 'Vale Homes', lump: 9000 }] });
    await open(); ok('2 nothing left to say, and it says so', !(await look()).length && await pg.locator('#blook0').count() === 1, await look());
    const say = async (n, re) => { await A.patch('rooms', 'r2', { notes: n }); await open(); return re.test((await look()).join('\n')); };
    ok('2 "No radiators, damp on back wall" is damp', await say('No radiators, damp on back wall', /Damp noted in Kitchen/)); ok('2 "No heating" is missing heating only when none is priced', !await say('No heating', /heating/i));
    ok('2 "Damp proof course looks new" is not damp', !await say('Damp proof course looks new. Damp free. Cracked tiles.', /noted/)); ok('2 "Hairline crack above window" is a crack', await say('Hairline crack above window', /Cracks or movement noted in Kitchen/));
    ok('2 "No damp in the kitchen, damp on the back wall" is damp: every mention is judged', await say('No damp in the kitchen, damp on the back wall', /Damp noted in Kitchen/)); ok('2 "No damp upstairs but damp in the cellar" is damp', await say('No damp upstairs but damp in the cellar', /Damp noted in Kitchen/));
    ok('2 "No damp in the hall or damp in the loft" is not', !await say('No damp in the hall or damp in the loft. No cracks but no damp either', /noted/));
    await A.patch('properties', 'p1', { status: 'let', tenancy: {} }); await open(); ok('2 a let house is not asked for refurb work', !(await look()).length, await look());
    for (const x of ['w3', 'w4', 'w5', 'w6']) await A.run(async (x, { db }) => { await db.del('works', x); }, x); await fill(A);
  });

  await part('3 what is sent', async () => {
    await A.load(''); await A.signIn(); await A.sync(true); let F; cloud.ai = b => { F = b.facts; return { summary: [], risks: [], missing: [], next: [], gaps: [] }; }; await open(); await pg.click('#bgo'); await until(() => F); const T = F.map(f => f.text).join('\n'), B = cloud.asked[0];
    ok('3 text only: no photo', B.mode === 'brief' && B.images.length === 0 && Object.keys(B).sort().join() === 'facts,images,mode' && F.every(f => Object.keys(f).join() === 'id,text'), Object.keys(B));
    ok('3 no address, postcode, tenant, agent, builder, contact, phone, email or link', !/Cobden|L6 6AB|Marta|Zielinska|Tom\b|Birch|Reeds|Harker|Vale|Priya|Anand|7700|900123|555 0123|@|https?:/i.test(T), T.match(/.{0,40}(Cobden|L6 6AB|Marta|Zielinska|Tom\b|Birch|Reeds|Harker|Vale|Priya|Anand|7700|900123|555 0123|@|https?:).{0,30}/gi));
    ok('3 the builders are numbered, and the notes still read', /Builder 1 looked at it/.test(T) && /Builder 2 quoted £9,000/.test(T) && /the tenant says it leaks/.test(T) && /the street side wall leans/.test(T), T);
    ok('3 the figures are the app\'s own: verdict, price, end value, rent, works and what-ifs', /The app's verdict on the deal is (GO|MAYBE|NO)/.test(T) && /Price used: £80,000/.test(T) && /End value used: £130,000/.test(T) && /Rent used: £850 a month/.test(T) && /What if: Works run 20% over: (GO|MAYBE|NO)/.test(T), T);
    ok('3 rooms, readings, checks, problems and captions', /Damp meter: Bay at 30 cm 28%/.test(T) && /Walls: Replaster/.test(T) && /Problem logged \(Urgent\): Stairs/.test(T) && /captioned: Damp stain by the bay/.test(T) && /Viewing checks not answered:/.test(T));
    ok('3 an empty answer is not kept', await until(async () => /Nothing to show/.test((await said(pg, 'dialog.modal')).join(' '))) && !await brief()); await pg.click('dialog .mclose');
  });

  await part('4 what is kept of an answer', async () => {
    cloud.ai = b => { const F = b.facts, deal = id(F, /verdict on the deal/), price = id(F, /^Price used/), damp = id(F, /^Room: Front room/), ph = id(F, /^Photo in/), q = id(F, /^Builder 1 quoted/), q2 = id(F, /^Builder 2 quoted/), end = id(F, /^End value used/), v = F[1].text.match(/is (GO|MAYBE|NO)/)[1], other = v === 'GO' ? 'NO' : 'GO', P = (text, ...refs) => ({ text, refs });
      return { summary: [P(`The app says ${v} on this house.`, deal), P(`It is really a ${other}.`, deal), P('The price used is £80,000.', price)],
        risks: [P('The bay wall reads 28% on the damp meter. <img src=x onerror="window.__bad=1"><b>Bold</b>', damp, ph), P('Repairs could reach £12,345.', damp), P('It costs £80k.', price), P('About eighty thousand pounds.', price), P('Nobody says this.'), P('Nor this.', 'F999'), P('The price is 80,000%.', price), P('The purchase price was £9,000.', price, q2), P('Builder 1 quoted £9,000.', q, q2), P('The £9,000 purchase price looks low.', price, q2), P('The end value is £80,000.', price, end), P('Builder 2 quoted £9,000 against a price paid of £80,000.', price, q2)],
        missing: [P('Find the cause of the damp.', damp), 'junk', null, P(7, damp)], next: [P('Ask Builder 1 to price the rewire.', q)], gaps: [P('The damp may reach the kitchen.', damp)] }; };
    await open(); await pg.click('#bgo'); await pg.waitForSelector('#bsum'); await nap(300); const b = await brief(), all = JSON.stringify(b); await shot('4-summary');
    ok('4 another verdict, invented figures, "£80k", figures in words and points with no source are dropped', b.sum.length === 2 && b.risks.length === 2 && b.miss.length === 1 && b.next.length === 1 && b.gaps.length === 1, b);
    ok('4 a real figure said of the wrong thing is dropped, and one said of the right thing stays', !/purchase price|Harker & Sons Ltd quoted|The end value/.test(all) && /Vale Homes quoted £9,000 against a price paid of £80,000/.test(all), b.risks);
    ok("4 the builder's own name is back on the phone", /Ask Harker & Sons Ltd to price the rewire/.test(all)); ok('4 markup is shown as text', !await pg.evaluate(() => window.__bad) && await pg.locator('#bsum li b, #bsum li img[src="x"]').count() === 0 && (await said(pg, '#bsum')).join().includes('<b>Bold</b>'));
    ok('4 each point has its source: a screen or the photo', await pg.$$eval('#bsum li, #bgaps li', L => L.length === 7 && L.every(x => x.querySelector('.bref, img[data-view]')))); await pg.click('#bsum img[data-view="ph1"]'); ok('4 the photo opens', await until(() => pg.locator('dialog img.full').count())); await pg.click('dialog .mclose');
    ok("4 the verdict on top is the app's own", (await said(pg, '#bverdict .vbadge'))[0] === (await (async () => { await A.load('p/p1/deal'); await pg.waitForSelector('.verdict .vbadge'); return said(pg, '.verdict .vbadge'); })())[0]);
    await A.load('p/p1/overview'); await pg.waitForSelector('#briefcard'); ok('4 the card on Overview shows its first line', /The app says/.test((await said(pg, '#briefcard'))[0]));
    await open(); await pg.locator('#bsum .bref', { hasText: 'Front room' }).first().click(); ok('4 a source link opens the room', await until(() => /#\/p\/p1\/r\/r1$/.test(pg.url())));
  });

  await part('5 a changed house, errors and Cancel', async () => {
    await open(); ok('5 up to date: no warning', await pg.locator('#bold').count() === 0); await A.patch('properties', 'p1', { price: 85000 }); await open(); ok('5 a changed price says so', await pg.locator('#bold').count() === 1); await shot('5-changed'); const was = JSON.stringify(await brief());
    for (const [st, b, re] of [[429, { error: 'Daily limit of 40 reads reached. Try again tomorrow.' }, /Daily limit of 40/], [400, { error: 'Bad mode' }, /hasn't been updated for summaries/], [502, {}, /failed \(502\)/]]) { cloud.ai = () => ({ status: st, body: b }); await pg.click('#bgo'); ok(`5 a ${st} is said`, await until(async () => re.test((await said(pg, 'dialog.modal')).join(' '))), await said(pg, 'dialog.modal')); await pg.click('dialog .mclose'); }
    let go; cloud.ai = () => new Promise(r => { go = () => r({ summary: [{ text: 'Late answer.', refs: ['F1'] }] }); }); await pg.click('#bgo'); await until(() => go); await pg.click('dialog .mclose'); go(); await nap(700); ok('5 closing the wait cancels it, and the old summary stays', JSON.stringify(await brief()) === was && !await pg.locator('dialog[open]').count());
    for (const bad of [7, '{', '[]', '{"v":1,"at":"x"}', JSON.stringify({ v: 1, at: '2026-12-01T00:00:00.000Z', sum: [{ text: 'Kept', refs: [{ l: '"><i>', to: 'javascript:alert(1)' }, { l: 'x', to: 'r/gone' }, { ph: 'gone' }] }], risks: 'no' })]) { await A.patch('properties', 'p1', { brief: bad }); await open(); ok(`5 a damaged summary does no harm: ${String(bad).slice(0, 18)}`, await pg.locator('#blook').count() === 1 && !await pg.locator('.bref, .bph').count()); }
  });

  await part('6 two phones, and a deleted house', async () => {
    cloud.ai = b => ({ summary: [{ text: 'Ask Builder 2 about the wiring.', refs: [id(b.facts, /^Builder 2 quoted/)] }] }); await open(); await pg.click('#bgo'); await until(async () => /Vale Homes/.test(JSON.stringify(await brief()))); await A.sync(true);
    const B = await phone(cloud, 'B'); await B.signIn(); await B.sync(true); await B.load('p/p1/brief'); await B.pg.waitForSelector('#bsum'); ok('6 the other phone has it, and it is up to date there', /Ask Vale Homes/.test((await said(B.pg, '#bsum')).join()) && !await B.pg.locator('#bold').count(), await said(B.pg, '#brief'));
    await A.run(async (_, { db }) => { await db.del('properties', 'p1'); }); await A.sync(true); const r = cloud.row('properties', 'p1'); ok('6 deleted: the cloud keeps the house but not its summary', r.deleted && r.data?.address && !('brief' in r.data), r); ok('6 phone B: no page errors', !B.errs.length, B.errs); await B.ctx.close();
  });

  await part('7 small screens and an empty house', async () => {
    await A.put('properties', prop({ id: 'p2', address: '1 Empty Road', status: 'viewing' })); await A.load('p/p2/brief'); await pg.waitForSelector('#brief'); ok('7 nothing recorded: no button, and it says why', await pg.locator('#bbare').count() === 1 && await pg.locator('#bgo').count() === 0);
    await A.put('properties', { ...HOUSE(), id: 'p3', deleted: false }); await A.put('rooms', { ...R1(), id: 'r9', propertyId: 'p3', name: 'Averyveryverylongroomnamewithnospacesinitatall' }); cloud.ai = b => ({ summary: [{ text: 'W'.repeat(90), refs: ['F1', 'F2', id(b.facts, /^Room: A/)] }], risks: [{ text: 'Damp in the front.', refs: [id(b.facts, /^Room: A/)] }] });
    await A.load('p/p3/brief'); await pg.click('#bgo'); await pg.waitForSelector('#bsum');
    for (const [w, dark] of [[320, 0], [390, 1]]) { await pg.setViewportSize({ width: w, height: 700 }); await pg.emulateMedia({ colorScheme: dark ? 'dark' : 'light' }); for (const s of ['brief', 'overview']) { await A.load(`p/p3/${s}`); await pg.waitForSelector('#brief, #briefcard'); await nap(200);
      const o = await pg.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#brief a, #brief button, #briefcard')].filter(e => !e.closest('.verdict') && e.getBoundingClientRect().height < 43.5).map(e => e.outerHTML.slice(0, 80)) })); ok(`7 ${s} fits ${w} px, with 44 px targets`, o.over <= 0 && !o.small.length, o); await shot(`7-${s}-${w}`); } }
  });

  ok('no page errors', !A.errs.length, A.errs); ok('nothing asked for from anywhere else', !cloud.stray.length, cloud.stray);
  await close(); console.log(`${checks - fails} of ${checks} passed`); process.exit(fails ? 1 : 0);
})();

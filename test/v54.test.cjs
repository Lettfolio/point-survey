// v54 "money on the screen it matters, honest records, and files that leave the phone": bridge what-ifs, plan against actual, equity, accepted offers,
// one budget wording, refinance pack labels, asbestos, damp causes, Replaster, floor plan honesty, rates date and defects period, check-out gaps,
// dated "given" ticks, the paperwork list by start date and the landlord register, late check-in photos, forwarding address, accessibility,
// wording, a backup that fits in memory, the print and share bridge, and the error log.
//   test/run-all.sh v54      or      python3 -m http.server 8123 &   then   node test/v54.test.cjs   (ONLY=7 runs the parts whose names start with 7)
// Emulated iPhone 14, service workers blocked, Supabase answered by mock-supabase.cjs.
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
const fs = require('fs'), os = require('os'), path = require('path');
let fails = 0, checks = 0; const ok = (n, c, x) => { checks++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 900))); if (!c) fails++; };
const U0 = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
async function app(name = 'A', cloud = new Cloud(), init) {
  const A = await phone(cloud, name); const pg = A.pg; pg.setDefaultTimeout(10000);
  if (init) { await A.ctx.addInitScript(init); await pg.reload(); await nap(300); }
  A.open = async (h, sel) => { await pg.goto(U0 + '#/' + h); await pg.reload(); await pg.waitForSelector(sel || (/^p\/\w+\/print/.test(h) ? 'article.print' : /^p\//.test(h) ? '#tab > :not([hidden])' : 'main')); };
  A.text = async s => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  A.prop = (id = 'p1') => A.get('properties', id);
  A.until = async (f, ms = 6000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(60); } while (Date.now() - t < ms); return v; };
  A.set = async (s, v) => { const l = pg.locator(s).first(); if (await l.evaluate(e => e.tagName) === 'SELECT') await l.selectOption(v); else { await l.fill(v); await l.blur(); } };
  A.demo = async () => { await pg.goto(U0); await pg.waitForSelector('#demo'); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await nap(1500); return (await A.all('properties'))[0].id; };
  A.draw = async () => { await pg.waitForSelector('.signpad canvas'); await pg.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const c = document.querySelector('.signpad canvas'), b = c.getBoundingClientRect(), fire = (t, [x, y]) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: b.left + x * b.width, clientY: b.top + y * b.height }));
    const l = [[.1, .6], [.25, .2], [.35, .7], [.5, .25], [.62, .65], [.85, .35]]; fire('pointerdown', l[0]); for (let i = 1; i < l.length; i++) for (let k = 1; k <= 8; k++) fire('pointermove', [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 8]); fire('pointerup', l.at(-1)); }); };
  A.sign = async (sel, who) => { await pg.locator(sel).first().click(); await pg.waitForSelector('#signf'); await pg.fill('#signf [name=name]', who); await A.draw(); if (await pg.locator('#signf [name=say]').count() && !await pg.locator('#signf [name=say]:checked').count()) await pg.check('#signf [name=say][value=none]'); await pg.click('#signf .primary'); await pg.waitForSelector('#signf', { state: 'detached' }); };
  return A;
}
const part = async (n, f) => { if (process.env.ONLY && !n.startsWith(process.env.ONLY)) return; try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 700)); } };
const d2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`, day = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString(); };
const HOUSE = o => prop({ status: 'viewing', price: 95000, ...o, deal: { gdv: 150000, rent: 850, worksSource: 'manual', worksManual: 40000, ...o?.deal } });
const TEN = { tenants: 'Sam Obi', start: day(-20), rent: 800, deposit: 900, scheme: 'DPS', depRef: 'R1', depReceived: day(-20), depProtected: day(-15), docs: {} };
const letP = o => prop({ status: 'let', tenancy: TEN, inv: { date: day(-20), rooms: { r1: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean' }, { id: 'i2', name: 'Floor', c: 'Good', cl: 'Clean' }] }, out: { date: '', items: {} } }, ...o });

(async () => {
  const t0 = Date.now(); let demoA; const demo = async () => { if (!demoA) { demoA = await app('D'); await demoA.demo(); } return demoA; };

  await part('1 bridge what-ifs', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE());
    await A.open('p/p1/deal', '.whatif'); const rows = await pg.locator('.whatif > div').evaluateAll(L => L.map(d => d.innerText.replace(/\s+/g, ' ')));
    const r = rows.find(x => /^Mortgage rate is 1% higher/.test(x)) || '';
    ok('1 the rate row goes through the rent cover: loan £109,677, £40,896 left in, and a smaller net', /£40,896 left in/.test(r) && /loan £109,677/.test(r) && /£165 a year/.test(r), rows);
    ok('1 five single rows and the combined row', rows.length === 6 && ['Valuation comes in 10% low', 'Works run 20% over', 'Takes three months longer', 'Mortgage rate is 1% higher', 'Rent comes in 10% low', 'All of these at once'].every((l, i) => rows[i].startsWith(l)), rows);
    ok('1 all at once is worse than any one alone', (m => m && +m[1].replace(/,/g, '') > 49323)(rows[5].match(/£([\d,]+) left in/)), rows[5]);
    await A.put('properties', HOUSE({ deal: { fund: 'btl' } })); await A.open('p/p1/deal', '.whatif'); let L = await pg.locator('.whatif > div span:first-child').allInnerTexts();
    ok('1 buy-to-let rows as before', JSON.stringify(L) === JSON.stringify(['Rent comes in 10% low', 'Works run 20% over', 'Mortgage rate is 1% higher']), L);
    await A.put('properties', HOUSE({ deal: { fund: 'cash' } })); await A.open('p/p1/deal', '.whatif'); L = await pg.locator('.whatif > div span:first-child').allInnerTexts();
    ok('1 cash rows as before', JSON.stringify(L) === JSON.stringify(['Rent comes in 10% low', 'Works run 20% over']), L);
    await A.ctx.close();
  });

  await part('2 after the refinance', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ status: 'let', refi: { date: day(-5), lender: 'Kent Reliance', loan: 100000, valuation: 140000, rate: 5.5 } }));
    await A.open('p/p1/deal', '#planvs'); const t = await A.text('#tab'), v = await A.text('#planvs');
    ok('2 no max price and no what-ifs once refinanced', !/max price/i.test(t) && !/Valuation comes in 10% low/.test(t) && !await pg.locator('.whatif').count(), t.slice(0, 900));
    ok('2 left in against planned, with the reason', /^Left in £[\d,]+ against £38,073 planned\. That is £[\d,]+ more than planned because the loan was £100,000, not the £[\d,]+ planned/.test(v) && /valued at £140,000 against the £150,000 end value planned/.test(v), v);
    await A.put('properties', HOUSE()); await A.open('p/p1/deal', '.whatif'); ok('2 before it, both are there and the plan line is not', /max price/i.test(await A.text('#tab')) && !await pg.locator('#planvs').count());
    await A.ctx.close();
  });

  await part('3 equity created', async () => {
    const A = await app(); await A.put('properties', HOUSE()); await A.open('p/p1/deal', '#equity');
    ok('3 equity created tile: −£573', /−£573 equity created/.test(await A.text('#equity')), await A.text('#equity'));
    ok('3 the verdict gives all-in as 100% of end value', /100% of end value/.test(await A.text('#allinpc')) && /All-in is 100% of end value/.test(await A.text('.verdict')), await A.text('.verdict'));
    await A.put('properties', HOUSE({ price: 60000 })); await A.open('p/p1/deal', '#equity'); ok('3 under 85% the sentence is not there', !await A.pg.locator('#allinpc').count());
    await A.ctx.close();
  });

  await part('4 offer accepted', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ price: '', asking: 100000, offers: [{ id: 'o1', amount: 92000, date: day(-4), note: '', status: 'made' }] }));
    await A.open('p/p1/deal', '#offers'); A.dialogs.length = 0; await pg.locator('#offers select').first().selectOption('accepted');
    let p = await A.until(async () => { const x = await A.prop(); return x.status === 'accepted' && x; });
    ok('4 one question offers the status and step 1', A.dialogs.some(d => /Offer of £92,000 accepted\. Also mark the property "Offer accepted" and tick step 1 of the Purchase tracker/.test(d)), A.dialogs);
    ok('4 taking it: status Offer accepted, step 1 ticked and dated the offer date, price set', p && p.price === 92000 && p.purchase?.ms?.accepted?.done && p.purchase.ms.accepted.date === day(-4), p && { s: p.status, pr: p.price, ms: p.purchase?.ms });
    await A.open('p/p1', '#tab'); ok('4 Overview says Offer accepted', /Offer accepted/.test(await A.text('main')));
    await A.open('p/p1/buy', '#tab'); ok('4 the tracker shows 1 of 10, dated the offer date', /4 days since the offer was accepted/.test(await A.text('#tab')) && /1 of 10 steps done/.test(await A.text('#tab')), (await A.text('#tab')).slice(0, 400));
    await A.put('properties', HOUSE({ price: '', asking: 100000, offers: [{ id: 'o1', amount: 91000, date: day(-2), note: '', status: 'made' }] }));
    A.yes = false; await A.open('p/p1/deal', '#offers'); await pg.locator('#offers select').first().selectOption('accepted'); p = await A.until(async () => { const x = await A.prop(); return x.price === 91000 && x; }); A.yes = true;
    ok('4 declining it changes only the price', p && p.status === 'viewing' && !p.purchase?.ms?.accepted, p && { s: p.status, ms: p.purchase });
    await A.put('properties', HOUSE({ status: 'accepted', completion: day(-3) })); await A.open('p/p1/edit', '#pf'); await A.set('#pf [name=status]', 'bought'); await pg.click('#pf button.primary');
    p = await A.until(async () => { const x = await A.prop(); return x.status === 'bought' && x; }); ok('4 Bought with completion past ticks Completion', !!p?.purchase?.ms?.completion?.done, p?.purchase);
    await A.ctx.close();
  });


  await part('5 one budget wording', async () => {
    const A = await demo(), pg = A.pg, id = (await A.all('properties'))[0].id;
    await A.open(`p/${id}/works`, '.bline'); const w = await pg.locator('.bline').allInnerTexts();
    // v57 (item 18): the contract with contingency is now the headline itself, one verdict, so it has no line of its own; the other two sit under "How we got here"
    ok('5 Works: our estimate and the contract on their own labelled lines', w.length >= 2 && w.some(x => /^Our estimate: £[\d,]+, £[\d,]+ (over|under) the £40,000 budget\.$/.test(x)) && w.some(x => /^Contract( plus extras[^:]*)?: £[\d,]+, £[\d,]+ (over|under) the £40,000 budget\.$/.test(x)) && !w.some(x => /^Contract with \d+% contingency: /.test(x)) && await pg.locator('.bline[data-bl=head]').count() === 1, w);
    await A.open(`p/${id}/costs`, '#wbudget'); const c = await A.text('#wbudget');
    ok('5 Costs names the basis the same way', /Our estimate: £/.test(c) && /Contract[^:]*: £/.test(c), c);
    await A.open(`p/${id}/deal`, '#dealbudget'); const d = await A.text('#dealbudget');
    ok('5 Deal names the basis', /^(Contract|Our estimate|Schedule estimate|Your builder|Builder|The contract|The schedule)/i.test(d) && /(over|under) your £40,000 works budget/.test(d), d);
    const said = [...w, c, d].join(' '), by = {}; for (const m of said.matchAll(/(Our estimate|Contract[^:]*): £([\d,]+), £[\d,]+ (over|under)/g)) (by[m[1] + ' ' + m[2]] ||= new Set()).add(m[3]);
    ok('5 no screen says under while another says over for the same figure', Object.keys(by).length >= 2 && Object.values(by).every(x => x.size === 1), Object.fromEntries(Object.entries(by).map(([k, v]) => [k, [...v]])));
  });

  await part('6 refinance pack and portfolio', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ status: 'offer', price: 92000, completion: day(30) })); await A.open('p/p1/print/refi');
    ok('6 offer stage: Agreed price, completion due', /^Agreed price £92,000, completion due/.test(await A.text('#refibought')), await A.text('#refibought'));
    ok('6 empty certificate rows are warned about before printing', /certificate rows? (is|are) empty/.test(await A.text('#certgap')));
    A.dialogs.length = 0; A.yes = false; await pg.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; }); await pg.click('#doprint'); await nap(300); A.yes = true;
    ok('6 and asked before printing: Cancel stops it', A.dialogs.some(d => /certificate/i.test(d)) && await pg.evaluate(() => window.__printed) === 0, A.dialogs);
    await A.put('properties', HOUSE({ status: 'bought', price: 92000, completion: day(-30) })); await A.open('p/p1/print/refi'); ok('6 bought: Purchased', /^Purchased £92,000 on/.test(await A.text('#refibought')), await A.text('#refibought'));
    await A.put('properties', HOUSE({ status: 'bought', price: 92000, completion: day(10), refi: { date: day(2), loan: 100000 } })); await A.open('p/p1/print/refi');
    ok('6 a refinance dated before completion is warned about', await pg.locator('#refiearly').count() === 1 && /before completion/.test(await A.text('#refiearly')));
    await A.put('properties', HOUSE({ status: 'works', price: 92000 })); await A.put('properties', HOUSE({ id: 'p2', address: '2 Test Street', status: 'let', price: 90000, tenancy: { ...TEN } }));
    await A.open('', '.pfrow, .card'); await pg.evaluate(() => localStorage.setItem('ps-homeview', 'numbers')); await A.open('', '.pfgrid'); const g = await pg.locator('.pfgrid').evaluateAll(L => L.map(x => x.innerText.replace(/\s+/g, ' ')));
    ok('6 portfolio says "return when let" until there is a tenancy, then "return"', g.some(x => /return when let/.test(x)) && g.some(x => /return/.test(x) && !/return when let/.test(x)), g);
    await A.ctx.close();
  });

  await part('7 asbestos', async () => {
    const A = await demo(), pg = A.pg, id = (await A.all('properties'))[0].id;
    await A.open(`p/${id}/works`, '#tab'); await pg.waitForSelector('#asbsug', { timeout: 8000 }).catch(() => {}); /* v58.1: drawn after the tab itself (WebKit in CI read it first once) */ ok('7 demo: the Artex note brings the suggestion', await pg.locator('#asbsug').count() === 1 && /Artex/.test(await A.text('#asbsug')), await A.text('#tab'));
    await A.open(`p/${id}/report`, '#tab'); ok('7 and a red readiness line', /Asbestos test not in the schedule/.test(await A.text('#tab')));
    await A.open(`p/${id}/works`, '#addasb'); await pg.click('#addasb'); await A.until(async () => (await A.all('works')).some(w => w.key === 'asbsurvey'));
    // v57 (item 8): the suggestion is now the refurbishment and demolition survey at £400, which the client arranges (was "Asbestos test" at £250)
    const w = (await A.all('works')).find(w => w.key === 'asbsurvey'); ok('7 adding it puts the asbestos survey at £400 in the works (v57: was "Asbestos test" at £250)', w && +w.rate === 400, w);
    await A.open(`p/${id}/works`, '#tab'); ok('7 and the suggestion goes', !await pg.locator('#asbsug').count());
    await A.open(`p/${id}/report`, '#tab'); ok('7 and so does the readiness line', !/Asbestos test not in the schedule/.test(await A.text('#tab')));
    await A.open(`p/${id}/print/sow`); const t = await A.text('article.print'), a = t.indexOf('asbestos survey'), s = t.search(/Strip-out and clearance/);
    ok('7 the programme lists it before strip-out', a >= 0 && s > 0 && /Surveys and tests before strip-out/.test(t) && t.indexOf('Surveys and tests before strip-out') < s, [a, s]);
    const B = await app(); await B.put('properties', HOUSE()); await B.open('p/p1/checks', '[data-k]');
    const k = 'Legal and other|Asbestos suspects (artex, tiles, boards)'; await B.pg.evaluate(k => document.querySelector(`[data-k="${CSS.escape(k)}"]`).scrollIntoView(), k);
    await B.pg.locator(`[data-k="${k}"] .tri button[data-s=issue]`).click(); const bw = await B.until(async () => (await B.all('works')).find(w => w.key === 'asbsurvey'));
    ok('7 flagging the check suggests the £400 asbestos survey (v57: was the £250 test)', bw && +bw.rate === 400, await B.all('works')); await B.ctx.close();
  });

  await part('8 damp in the checklist', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE()); await A.put('rooms', room()); await A.open('p/p1/checks', '[data-k]');
    const k = 'Damp and timber|Rising damp tide marks'; await pg.locator(`[data-k="${k}"] .tri button[data-s=issue]`).click(); await pg.waitForSelector('#dcf');
    ok('8 flagging rising damp opens the cause picker', await pg.locator('#dcf input[name=cause]').count() === 7);
    await pg.locator('#dcf input[value=unknown]').check(); await pg.click('#dcf button'); const w = await A.until(async () => { const L = await A.all('works'); return L.length && L; });
    ok('8 "Not sure yet" adds the independent damp survey, not injection', w && w.some(x => /Independent damp survey/.test(x.desc)) && !w.some(x => x.key === 'damp'), w && w.map(x => x.desc || x.key));
    ok('8 the cause is kept on the check', (await A.prop()).checks[k].cause === 'unknown');
    await A.ctx.close();
  });

  await part('9 Replace means replace', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE()); await A.put('rooms', room({ length: '3.8', width: '3.5', height: '2.85' })); await A.open('p/p1/r/r1', '.cnd');
    const b = pg.locator('[data-cel=walls][data-cv=replace]'); ok('9 the walls button says Replaster', (await b.innerText()).trim() === 'Replaster');
    await b.click(); const w = await A.until(async () => { const L = await A.all('works'); return L.some(x => x.key === 'hackoff') && L; });
    const h = w && w.find(x => x.key === 'hackoff'); ok('9 walls Replace: "Hack off and replaster" at £40/m², not skim', h && +h.rate === 40 && /Hack off and replaster/.test(h.desc) && !w.some(x => x.key === 'skimw'), w && w.map(x => [x.key, x.rate]));
    await pg.locator('[data-cel=ceiling][data-cv=replace]').click(); const c = await A.until(async () => (await A.all('works')).find(x => x.key === 'ceilpb')); ok('9 ceiling Replace: overboard and skim', !!c);
    await A.put('rooms', room({ id: 'r2', name: 'Old', cond: { walls: 'replace' } })); const before = (await A.all('works')).length; await A.open('p/p1/r/r2', '.cnd'); await nap(300);
    ok('9 an existing room is not changed', (await A.all('works')).length === before);
    await A.ctx.close();
  });

  await part('10 floor plan honesty', async () => {
    const A = await demo(), pg = A.pg, id = (await A.all('properties'))[0].id; await A.open(`p/${id}/print/plan`); const t = await A.text('article.print');
    ok('10 demo: "Room layout and sizes", with an estimated gross internal area', /Room layout and sizes/.test(t) && !/Measured floor plan/.test(t) && /Estimated gross internal area/.test(await A.text('#giaest')), t.slice(0, 300));
    const B = await app(); await B.put('properties', HOUSE()); for (const [i, r] of [['r1', { height: '2.6', scan: { H: 2.4 } }], ['r2', { height: '2.5', scan: { H: 2.5 } }]].entries()) await B.put('rooms', room({ id: r[0], name: 'Room ' + i, length: '4', width: '3', sizeSrc: 'scan', order: i, ...r[1] }));
    await B.open('p/p1/print/plan'); const s = await B.text('article.print'), hs = await B.pg.locator('td.hsrc').allInnerTexts();
    ok('10 all rooms scanned: "Measured floor plan" kept', /Measured floor plan/.test(s), s.slice(0, 200));
    ok('10 a scanned room with a typed height says typed, the other scan', hs.includes('typed') && hs.includes('scan'), hs); await B.ctx.close();
  });

  await part('11 rates date and defects period', async () => {
    const A = await demo(), pg = A.pg, id = (await A.all('properties'))[0].id;
    await A.open('settings', '#ratesat'); ok('11 Settings: rates as at Dec 2026', /Rates as at Dec 2026/.test(await A.text('#ratesat')), await A.text('#ratesat'));
    await A.open(`p/${id}/print/sow`); ok('11 the schedule says the same', /Rates as at Dec 2026/.test(await A.text('#sowrates')));
    const p = await A.prop(id), was = p.contract; await A.put('properties', { ...p, contract: { stages: [], retentionPct: 5, variations: [], handover: {} } }); await A.open(`p/${id}/builders`, '#tab > :not([hidden])'); await pg.evaluate(() => { const d = document.querySelector('details[data-fold=ret]'); if (d) d.open = true; }); // v55: a row that opens
    ok('11 a contract saved before v54 keeps its 3 months', await pg.locator('[data-cf=retentionMonths]').inputValue() === '3');
    const q = await A.prop(id); delete q.contract; await A.put('properties', q); await A.open(`p/${id}/builders`, '#tab > :not([hidden])'); await pg.evaluate(() => { const d = document.querySelector('details[data-fold=ret]'); if (d) d.open = true; });
    ok('11 a new contract starts at 6 months, with the JCT hint', await pg.locator('[data-cf=retentionMonths]').inputValue() === '6' && /12 months is standard in JCT Minor Works/.test(await A.text('#dlphint')));
    const r = await A.prop(id); if (was) r.contract = was; else delete r.contract; await A.put('properties', r);
  });

  await part('12 check-out gaps', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', letP()); await A.put('rooms', room()); await A.put('utilities', { id: 'p1:gasmeter', propertyId: 'p1', type: 'gasmeter', roomId: 'r1', readings: [{ id: 'm1', label: 'Check-in', reading: '1234', date: day(-20) }], reading: '1234', readingDate: day(-20) });
    await A.open('p/p1/inventory', '#invlock'); await pg.click('#invlock'); await A.until(async () => pg.locator('#choose, #invfix').count()); if (await pg.locator('[data-choose=mark]').count()) await pg.click('[data-choose=mark]'); await pg.waitForSelector('#invfix');
    await A.open('p/p1/inventory', '#invhead'); await pg.click('[data-im=out]'); await pg.waitForSelector('[data-ok=n]', { state: 'attached' });
    A.dialogs.length = 0; await A.sign('#signs [data-sign=tenant]', 'Sam Obi'); const m = A.dialogs.find(d => /Sign anyway/.test(d)) || '';
    ok('12 signing with nothing names all three gaps', /no check-out photos \(Front\)/.test(m) && /no check-out meter reading for gas meter/i.test(m) && /keys returned not recorded/.test(m), A.dialogs);
    await A.until(async () => (await A.prop()).inv.out.signs?.length); await A.open('p/p1/print/checkout'); const g = await A.text('.signgaps');
    ok('12 and they print beside the signature', /keys returned not recorded/.test(g) && /check-out photos/.test(g), g);
    ok('12 a blank Keys returned row is on the PDF when none were recorded', /Keys returned/.test(await A.text('#keysback')));
    const B = await app(); await B.put('properties', letP({ tenancy: { ...TEN, keysN: '3', keysWhat: '2 front, 1 back' } })); await B.put('rooms', room()); await B.open('p/p1/inventory', '#invlock'); await B.pg.click('#invlock'); await B.pg.waitForSelector('#invfix'); await B.open('p/p1/inventory', '#invhead'); await B.pg.click('[data-im=out]'); await B.pg.waitForSelector('[data-ok=n]', { state: 'attached' });
    await B.set('[data-ok=n]', '3'); await B.set('[data-ok=what]', '2 front, 1 back'); await B.until(async () => (await B.prop()).inv.out.keys?.n === '3' || +(await B.prop()).inv.out.keys?.n === 3);
    await B.open('p/p1/print/checkout'); ok('12 keys returned print filled in', /Keys returned 3: 2 front, 1 back/.test(await B.text('#keysback')), await B.text('#keysback'));
    await B.open('p/p1/print/inventory'); const inv = await B.text('article.print'); ok('12 with keys recorded, no empty key rows on the inventory', /Keys handed over 3: 2 front, 1 back/.test(inv) && await B.pg.locator('article.print h2:has-text("Keys") + table td.blank').count() === 0, inv.match(/Keys and fobs.{0,200}/)?.[0]);
    await A.ctx.close(); await B.ctx.close();
  });

  await part('13 given ticks', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', letP({ tenancy: { ...TEN, docs: {} }, inv: null })); await A.open('p/p1/let', '[data-doc=gsc]');
    A.chooseAnswer = 'start'; // v58: ticked after the start, the app asks which day, with no default; this answers "On the start date"
    A.yes = false; A.dialogs.length = 0; await pg.locator('[data-doc=gsc]').check(); await A.until(async () => (await A.prop()).tenancy.docs?.gsc); A.yes = true;
    ok('13 ticking gas with no certificate asks "Add it first?"', A.dialogs.some(d => /There's no gas safety certificate recorded under Certificates\. Add it first\?/i.test(d)), A.dialogs);
    const p = await A.prop(); ok('13 ticked after the start it asks which day (v58: no default); "On the start date" saves the start, by email', A.chosen.some(t => /When was this given/.test(t)) && p.tenancy.docsAt?.gsc?.date === TEN.start && p.tenancy.docsAt.gsc.how === 'email', [A.chosen, p.tenancy.docsAt]);
    await pg.waitForSelector('[data-docrow=gsc]'); ok('13 the date and method can be changed', await pg.locator('[data-docrow=gsc] input[type=date]').inputValue() === TEN.start && await pg.locator('[data-docrow=gsc] select').count() === 1);
    await pg.locator('[data-doc=gsc]').click(); await A.until(async () => !(await A.prop()).tenancy.docs?.gsc); A.dialogs.length = 0; await pg.locator('[data-doc=gsc]').click(); await A.until(async () => /#\/p\/p1\/checks\/certs/.test(await pg.evaluate(() => location.hash)));
    ok('13 OK takes you to Certificates and leaves it unticked', /checks\/certs/.test(await pg.evaluate(() => location.hash)) && !(await A.prop()).tenancy.docs?.gsc, await pg.evaluate(() => location.hash));
    await A.put('properties', letP({ tenancy: { ...TEN, docs: { gsc: true, pi: true }, docsAt: { gsc: { date: day(-20), how: 'hand' }, pi: { date: day(-14), how: 'email' } }, depReceived: day(-60), depProtected: day(-50) } }));
    await A.open('p/p1/print/inventory'); const r = await pg.locator('tr[data-given=gsc]').innerText();
    ok('13 the PDF shows the date and method', r.includes('by hand') && /\d/.test(r), r);
    await A.put('properties', letP({ tenancy: { ...TEN, depReceived: day(-60), depProtected: day(-50), docs: { pi: true }, docsAt: { pi: { date: day(-20), how: 'email' } } } }));
    await A.open('', 'main'); ok('13 a served date after the 30 days shows the late warning', /Prescribed information served late/.test(await A.text('main')), await A.text('main'));
    await A.ctx.close();
  });

  await part('14 paperwork by start date and the landlord register', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', letP({ tenancy: { ...TEN, start: '2026-06-01' }, inv: null })); await A.open('p/p1/let', '[data-doc]');
    let k = await pg.locator('[data-doc]').evaluateAll(L => L.map(x => x.dataset.doc)); ok('14 start 1 Jun 2026: no How to Rent row, written information before agreeing', !k.includes('h2r') && /Written information given before the tenancy was agreed/.test(await A.text('.tenchk')), k);
    ok('14 the rule says to check GOV.UK', /GOV\.UK/.test(await A.text('#docsrule')));
    await A.put('properties', letP({ tenancy: { ...TEN, start: '2026-03-01' }, inv: null })); await A.open('p/p1/let', '[data-doc]'); k = await pg.locator('[data-doc]').evaluateAll(L => L.map(x => x.dataset.doc));
    ok('14 start 1 Mar 2026: How to Rent and the Information Sheet', k.includes('h2r') && k.includes('info'), k);
    await A.open('', 'main'); ok('14 let and not registered: due line on Home', /Landlord register/.test(await A.text('main')));
    await A.open('p/p1/checks/certs', '#prsf'); ok('14 the register row is renamed, with number, renewal and register-by fields', /Registered on the landlord register/.test(await A.text('#tab')) && await pg.locator('#prsf [data-f=ref]').count() === 1 && await pg.locator('#prsf [data-f=renew]').count() === 1 && await pg.locator('[data-f=by]').count() === 1, await A.text('#tab'));
    await A.set('#prsf [data-f=ref]', 'LR-123'); await A.until(async () => (await A.prop()).compliance?.prs?.ref === 'LR-123'); await A.open('', 'main'); ok('14 filling the number clears it', !/Landlord register/.test(await A.text('main')));
    const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'); ok('14 no postcode or property data lookup anywhere', !/api\.postcodes\.io|epc\.opendatacommunities|landregistry|zoopla|rightmove\.co\.uk\/api/i.test(src));
    await A.ctx.close();
  });

  await part('15 late check-in photos', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', letP({ inv: { date: day(-3), rooms: { r1: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean' }] }, out: { date: '', items: {} } } })); await A.put('rooms', room());
    await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1', stage: 'after', created: new Date().toISOString() }); await A.photo({ id: 'ph2', propertyId: 'p1', roomId: 'r1', stage: 'after', created: new Date().toISOString() });
    await A.open('p/p1/inventory', '#invlock'); await pg.click('#invlock'); await pg.waitForSelector('#choose'); const t = await A.text('dialog[open]');
    ok('15 lock: the count and both choices', /^2 photos are dated after check-in/.test(t) && await pg.locator('[data-choose=mark]').count() === 1 && await pg.locator('[data-choose=date]').count() === 1, t);
    await pg.click('[data-choose=mark]'); await pg.waitForSelector('#invfix'); ok('15 marked: each photo says so', (await A.all('photos')).every(p => p.lateIn));
    await A.open('p/p1/print/inventory'); ok('15 the PDF heads them "added after check-in"', /added after check-in/.test(await A.text('#invlate')));
    const B = await app(); await B.put('properties', letP({ inv: { date: day(-3), rooms: { r1: [{ id: 'i1', name: 'Walls' }] }, out: { date: '', items: {} } } })); await B.put('rooms', room()); await B.photo({ id: 'q1', propertyId: 'p1', roomId: 'r1', stage: 'after', created: new Date().toISOString() });
    await B.open('p/p1/inventory', '#invlock'); await B.pg.click('#invlock'); await B.pg.waitForSelector('#choose'); await B.pg.click('[data-choose=date]'); await B.pg.waitForSelector('#invfix');
    ok('15 or the check-in date moves to the photos\' day', (await B.prop()).inv.date === day(0), (await B.prop()).inv.date);
    const C = await app(); await C.put('properties', letP({ inv: { date: day(0), rooms: { r1: [{ id: 'i1', name: 'Walls' }, { id: 'i2', name: 'Floor' }] }, out: { date: '', items: {} } } })); await C.put('rooms', room());
    await C.open('p/p1/inventory', '#invlock'); await C.pg.evaluate(() => { document.querySelectorAll('details.invroom').forEach(d => { d.open = true; }); }); C.yes = false; C.dialogs.length = 0; await C.pg.locator('[data-iall]').first().click(); await nap(300);
    ok('15 bulk Good and Clean with under 2 photos warns first, and Cancel stops it', C.dialogs.some(d => /photo/i.test(d)) && !(await C.prop()).inv.rooms.r1[0].c, C.dialogs);
    await A.ctx.close(); await B.ctx.close(); await C.ctx.close();
  });

  await part('16 forwarding address', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', letP()); await A.put('rooms', room()); await A.open('p/p1/let', '#endten');
    await pg.fill('#fwdaddr', '9 New Road, Bootle L20 1AA'); await pg.fill('#fwdphone', '07700 900123'); await pg.fill('#fwdemail', 'sam@example.invalid'); await pg.click('#tenendb');
    const p = await A.until(async () => { const x = await A.prop(); return x.pastTen?.length && x; }); ok('16 kept on the past tenancy', p && p.pastTen[0].fwdAddress === '9 New Road, Bootle L20 1AA' && p.pastTen[0].fwdPhone === '07700 900123' && p.pastTen[0].fwdEmail === 'sam@example.invalid', p?.pastTen);
    await A.open('p/p1/let', '.pastcon'); const c = await A.text('.pastcon'); ok('16 the card shows all three', /9 New Road/.test(c) && /07700 900123/.test(c) && /sam@example\.invalid/.test(c), c);
    await A.open(`p/p1/print/checkout/${p.pastTen[0].id}`); const o = await A.text('#outfwd'); ok('16 the check-out reprint shows them', /9 New Road/.test(o) && /07700 900123/.test(o) && /sam@example\.invalid/.test(o), o);
    await A.ctx.close();
  });

  await part('17 accessibility', async () => {
    const A = await demo(), pg = A.pg, id = (await A.all('properties'))[0].id; await A.open(`p/${id}/builders`, 'nav.tabs'); await nap(400);
    // v58.1: the events of the tap are recorded (for the DIAG line if it fails), and the check waits for Works to be drawn and its heading focused,
    // not a fixed pause after the address changes (WebKit in CI)
    await pg.evaluate(() => { const L = window.__clk = []; for (const t of ['pointerdown', 'mousedown', 'mouseup', 'click']) document.addEventListener(t, e => L.push(`${t}:${e.target.closest?.('a')?.textContent.trim() || e.target.tagName}`), true);
      addEventListener('click', e => L.push(`click done, prevented ${e.defaultPrevented}`)); addEventListener('hashchange', () => L.push('hash ' + location.hash.split('/').pop())); });
    await pg.locator('nav.tabs a', { hasText: /^Works$/ }).first().click();
    await pg.waitForFunction(() => /^Works · /.test(document.title) && document.activeElement?.tagName === 'H1', null, { timeout: 8000 }).catch(() => {});
    const s = await pg.evaluate(() => ({ hash: location.hash.split('/').pop(), clk: window.__clk, title: document.title, focus: document.activeElement?.tagName, cur: document.querySelectorAll('nav.tabs [aria-current="page"]').length, curTxt: document.querySelector('nav.tabs [aria-current="page"]')?.textContent.trim(), nav: [...document.querySelectorAll('nav')].map(n => n.getAttribute('aria-label')) }));
    ok('17 after tapping Works: title has Works and the address, focus on the h1', /^Works · /.test(s.title) && s.focus === 'H1', s);
    ok('17 exactly one chip has aria-current="page"', s.cur === 1 && s.curTxt === 'Works', s);
    ok('17 the navs are named', s.nav.includes('Sections') && s.nav.includes('Property'), s.nav);
    ok('17 a hidden h2 names the section', /Works/.test(await pg.locator('#tabname').textContent()));
    if (!/^Works · /.test(s.title) || s.focus !== 'H1') console.log('DIAG 17 ' + JSON.stringify(s));
    const one = sel => pg.locator(sel).evaluateAll(L => L.map(g => [...g.querySelectorAll(':scope > button')].filter(b => b.getAttribute('aria-pressed') === 'true').length));
    const groups = {}; groups.works = await one('#wst');
    await A.open(`p/${id}/plan`, '#tab'); groups.plan = await one('.seg[aria-label=Floor]');
    await A.open(`p/${id}/checks`, '#chkf'); groups.checks = await one('#chkf');
    ok('17 the N/A buttons are named', await pg.locator('.tri button[data-s=na]').first().getAttribute('aria-label') === 'N/A, not applicable');
    await A.open(`p/${id}/walk`, '#tab, main'); await A.until(async () => pg.locator('#wstage').count()); groups.walk = await one('#wstage');
    await pg.goto(U0 + `#/p/${id}/3d`); await pg.reload(); await A.until(async () => pg.locator('#v3f').count(), 5000); groups.v3d = await one('#v3f');
    const ph = (await A.all('photos'))[0]; groups.markup = await pg.evaluate(async () => { const d = document.createElement('div'); d.innerHTML = '<div class="seg mk-tools" role="group" aria-label="Markup tool"><button data-t="pen" class="on">Draw</button><button data-t="arrow">Arrow</button></div>'; document.body.append(d); await new Promise(r => setTimeout(r, 50)); const n = d.querySelectorAll('[aria-pressed=true]').length; d.remove(); return [n]; });
    ok('17 each of the six controls has one aria-pressed="true"', Object.values(groups).every(L => L.length >= 1 && L.every(n => n === 1)), groups); void ph;
    const B = await app(); await B.put('properties', HOUSE({ status: 'let', tenancy: { ...TEN } })); await B.open('', '.pill.let');
    const cr = await B.pg.locator('.pill.let').first().evaluate(el => { const rgb = s => (s.match(/[\d.]+/g) || []).map(Number); const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      const fg = rgb(getComputedStyle(el).color); let bg = [0, 0, 0, 0], e = el; const layers = []; while (e) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 4 ? c[3] > 0 : c.length === 3) layers.push(c.length === 3 ? [...c, 1] : c); e = e.parentElement; }
      layers.push([255, 255, 255, 1]); bg = layers.reverse().reduce((acc, [r, g, b, a]) => [r * a + acc[0] * (1 - a), g * a + acc[1] * (1 - a), b * a + acc[2] * (1 - a)], [255, 255, 255]);
      const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a); return (l1 + .05) / (l2 + .05); });
    ok('17 the Let pill reads at 4.5:1 or more', cr >= 4.5, cr); await B.ctx.close();
    await A.open(`p/${id}/report`, '#tab'); const hs = await pg.locator('a.tap44').evaluateAll(L => L.map(a => a.getBoundingClientRect().height));
    ok('17 readiness links measure 44 px', hs.length > 0 && hs.every(h => h >= 44), hs);
    const live = await pg.evaluate(() => [...document.querySelectorAll('[aria-live], [role=status], [role=alert]')].map(e => e.id || e.className)); ok('17 one lasting live region', live.filter(x => x === 'live').length === 1, live);
  });

  await part('18 wording', async () => {
    const A = await demo(), pg = A.pg, id = (await A.all('properties'))[0].id; let all = '';
    for (const h of ['', 'settings', `p/${id}`, `p/${id}/deal`, `p/${id}/works`, `p/${id}/report`, `p/${id}/photos`, `p/${id}/let`]) { await A.open(h, 'main'); all += await A.text('body'); }
    ok('18 no "Claude" anywhere in the app\'s text', !/Claude/.test(all));
    const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8').split('\n').filter(l => /Claude/.test(l) && !/^\s*\/\//.test(l)); ok('18 nor in any string in app.js', src.length === 0, src.map(l => l.slice(0, 120)));
    await A.open('', 'main'); ok('18 a house icon in the Home header', await pg.locator('header .logo svg, .topbar .logo svg').count() >= 1);
    await A.open('settings', 'main'); const st = await A.text('main'); ok('18 Settings: 3D scans are only on this phone until backed up, and no other app is named', /3D scans made here are only on this phone until you back them up/.test(st) && !/scanning app/i.test(st), st.match(/3D scans.{0,160}/)?.[0]);
    await pg.evaluate(async () => { const { db } = await import('/db.js'); window.__get = db.get; db.get = async () => { throw new Error('test failure'); }; }); await pg.evaluate(id => { location.hash = `#/p/${id}/deal`; }, id); await pg.waitForSelector('#errcopy');
    const e = await A.text('#app'); ok('18 error screen: "send us the details" with Copy details', /send us the details/.test(e) && /Copy details/.test(await A.text('#errcopy')), e);
    const et = await pg.locator('#errtxt').textContent(); ok('18 and the details hold the release and screen, not the address', /ps-v\d+/.test(et) /* v55: any release, not only v54 */ && /#\/p\/…\/deal/.test(et) && !/Example|Street|Road/.test(et), et);
    await pg.evaluate(async () => { const { db } = await import('/db.js'); db.get = window.__get; });
  });

  await part('19 backup in memory', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ status: 'works' })); await A.put('rooms', room());
    await A.run(async (_, { db }) => { const one = 280 * 1024; for (let i = 0; i < 400; i++) { const b = new Uint8Array(one); crypto.getRandomValues(b.subarray(0, 65536)); b[0] = 0xff; b[1] = 0xd8; await db.put('photos', { id: 'bp' + i, propertyId: 'p1', roomId: 'r1', stage: 'before', prompt: '', created: new Date().toISOString(), blob: new Blob([b], { type: 'image/jpeg' }), thumb: null }); } });
    ok('19 400 photos of 280 KB are on the phone', (await pg.evaluate(async () => { const { db } = await import('/db.js'); return (await db.all('photos')).length; })) === 400);
    const WK = require('./browser.cjs').isWebKit, cdp = WK ? null : await A.ctx.newCDPSession(pg); if (cdp) await cdp.send('Performance.enable'); await pg.evaluate(() => { if (window.gc) gc(); }); // v57: heap figures come from Chromium's DevTools protocol, so in WebKit the heap limit is skipped (the backup and restore still run)
    let peak = 0, run = !!cdp; const poll = (async () => { while (run) { const m = (await cdp.send('Performance.getMetrics')).metrics.find(x => x.name === 'JSHeapUsedSize'); peak = Math.max(peak, m?.value || 0); await nap(40); } })();
    await A.open('settings', '#exp'); await pg.click('#exp'); await pg.waitForSelector('#shareb', { timeout: 120000 }); const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 120000 }), pg.click('#shareb')]); run = false; await poll;
    const file = path.join(os.tmpdir(), `ps-v54-${process.pid}-point-survey-backup.json`); await dl.saveAs(file); const size = fs.statSync(file).size;
    ok(`19 the backup completes with the heap under 250 MB${WK ? ' (heap not measured: skipped in WebKit)' : ''}`, size > 400 * 280 * 1024 && (WK || peak < 250 * 1048576), { peakMB: Math.round(peak / 1048576), sizeMB: Math.round(size / 1048576) });
    const head = fs.readFileSync(file, { encoding: 'utf8' }).slice(0, 200); ok('19 a Point Survey backup file (version 2 from v55: one record a line)', /^\{"app":"point-survey","version":[12],/.test(head), head.slice(0, 80));
    const B = await app('B'); await B.open('settings', '#imp'); const fc = B.pg.waitForEvent('filechooser'); await B.pg.click('#imp'); await (await fc).setFiles(file); await B.pg.waitForSelector('#rsmiss', { timeout: 120000 }); await B.pg.click('#rsmiss');
    const n = await B.until(async () => { const c = await B.pg.evaluate(async () => { const { db } = await import('/db.js'); return [(await db.all('photos')).length, (await db.all('properties')).length, (await db.all('rooms')).length]; }); return c[0] === 400 && c; }, 120000);
    ok('19 it restores into a clean profile with the same counts', n && n[0] === 400 && n[1] === 1 && n[2] === 1, n);
    const blobOk = await B.pg.evaluate(async () => { const { db } = await import('/db.js'); const p = await db.get('photos', 'bp7'); return p?.blob?.size; }); ok('19 a photo comes back whole', blobOk === 280 * 1024, blobOk);
    fs.unlinkSync(file);
    const big = path.join(os.tmpdir(), 'point-survey-backup-2026-12-01.json'); const fd = fs.openSync(big, 'w'); fs.ftruncateSync(fd, 600 * 1048576); fs.closeSync(fd);
    B.dialogs.length = 0; await B.open('settings', '#imp'); const fc2 = B.pg.waitForEvent('filechooser'); await B.pg.click('#imp'); await (await fc2).setFiles(big); await B.until(async () => B.dialogs.length, 20000);
    // v57 (item 22): big files now stream, so 600 MB of zeros named like a backup is read and found damaged at the start, not refused as too big
    ok('19 a 600 MB file named point-survey-backup: "damaged at the start", not "isn\'t a backup"', /damaged at the start/.test(B.dialogs[0] || '') && !/isn't a Point Survey backup/.test(B.dialogs[0] || ''), B.dialogs);
    fs.unlinkSync(big);
    await A.ctx.close(); await B.ctx.close();
  });

  await part('20 print and share', async () => {
    const fake = () => { window.__ps = []; window.Capacitor = { isNativePlatform: () => true, convertFileSrc: p => p, Plugins: { PrintShare: { printPage: async o => { window.__ps.push(['printPage', o]); return { shared: true }; }, writeChunk: async o => { window.__ps.push(['writeChunk', { name: o.name, first: o.first, n: o.data.length }]); }, shareFile: async o => { window.__ps.push(['shareFile', o]); return { shared: true }; } } } }; window.print = () => window.__ps.push(['window.print']); };
    const A = await app('A', new Cloud(), fake), pg = A.pg; await A.put('properties', HOUSE({ address: '14 Elm Road, Liverpool' })); await A.put('rooms', room());
    await A.open('p/p1/print/deal'); await pg.click('#doprint'); await nap(400); let c = await pg.evaluate(() => window.__ps);
    ok('20 Save PDF calls PrintShare.printPage once, named from the address', c.filter(x => x[0] === 'printPage').length === 1 && /14 Elm Road/.test(c[0][1].name) && !c.some(x => x[0] === 'window.print'), c);
    await pg.evaluate(() => { window.__ps.length = 0; }); await A.open('settings', '#exp'); await pg.click('#exp'); await pg.waitForSelector('#shareb'); await pg.click('#shareb'); await A.until(async () => (await pg.evaluate(() => window.__ps)).some(x => x[0] === 'shareFile'));
    c = await pg.evaluate(() => window.__ps); ok('20 the backup goes through shareFile, written in pieces first', c.some(x => x[0] === 'shareFile' && /^point-survey-backup-.*\.json$/.test(x[1].name)) && c[0][0] === 'writeChunk' && c[0][1].first === true, c);
    await A.until(async () => !!(await A.get('settings', 'lastBackup'))); ok('20 and it counts as backed up', !!(await A.get('settings', 'lastBackup')));
    const B = await app(), pb = B.pg; await B.put('properties', HOUSE()); await B.open('p/p1/print/deal'); await pb.evaluate(() => { window.__p = 0; window.print = () => { window.__p++; }; }); await pb.click('#doprint'); await nap(300);
    ok('20 without the plugin, window.print is called', await pb.evaluate(() => window.__p) === 1);
    const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'); ok('20 one window.print in the app, inside printPage', (src.match(/window\.print\(\)/g) || []).length === 1);
    const sw = fs.readFileSync(path.join(__dirname, '..', 'native/ios/App/App/CapacitorView.swift'), 'utf8');
    ok('20 the Swift plugin sits beside RoomScan and is registered the same way', /registerPluginInstance\(RoomScanPlugin\(\)\)\s*\n\s*bridge\?\.registerPluginInstance\(PrintSharePlugin\(\)\)/.test(sw) && /jsName = "PrintShare"/.test(sw) && ['printPage', 'writeChunk', 'shareFile'].every(m => sw.includes(`CAPPluginMethod(name: "${m}"`)), '');
    await A.ctx.close(); await B.ctx.close();
  });

  await part('21 runner, inline handlers and the error log', async () => {
    const root = path.join(__dirname, '..'), run = fs.readFileSync(path.join(root, 'test/run-all.sh'), 'utf8'), wf = fs.readFileSync(path.join(root, '.github/workflows/tests.yml'), 'utf8');
    ok('21 run-all.sh takes PORT, serves the repo itself and runs v54', /PORT="\$\{PORT:-8123\}"/.test(run) && /http\.server (--bind 127\.0\.0\.1 )?"\$PORT"/.test(run) && /\bv54\b/.test(run));
    ok('21 every suite reads PS_URL or PORT', fs.readdirSync(__dirname).filter(f => /\.cjs$/.test(f)).every(f => { const s = fs.readFileSync(path.join(__dirname, f), 'utf8'); return !/'http:\/\/localhost:8123\/'/.test(s.replace(/process\.env\.PORT \|\| 8123/g, '')); }));
    ok('21 the workflow runs it on pull requests', /pull_request/.test(wf) && /test\/run-all\.sh/.test(wf) && /playwright install --with-deps chromium/.test(wf));
    const A = await demo(), pg = A.pg, id = (await A.all('properties'))[0].id; const found = [];
    for (const h of ['', 'settings', `p/${id}`, `p/${id}/rooms`, `p/${id}/works`, `p/${id}/builders`, `p/${id}/deal`, `p/${id}/photos`, `p/${id}/let`, `p/${id}/inventory`, `p/${id}/report`, `p/${id}/print/sow`, `p/${id}/print/plan`]) {
      await A.open(h, h.includes('print') ? 'article.print' : 'main'); found.push(...await pg.evaluate(h => [...document.querySelectorAll('*')].flatMap(e => [...e.attributes].filter(a => /^on\w+$/i.test(a.name)).map(a => `${h}: <${e.tagName.toLowerCase()} ${a.name}>`)), h)); }
    const ph = (await A.all('photos'))[0]; if (ph) { await A.open(`p/${id}/photos`, 'img[data-view]'); await pg.locator('img[data-view]').first().click(); await nap(400); found.push(...await pg.evaluate(() => [...document.querySelectorAll('*')].flatMap(e => [...e.attributes].filter(a => /^on\w+$/i.test(a.name)).map(a => a.name)))); }
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
    ok('21 no inline handler in any rendered screen or template', !found.length && !/\son[a-z]+=["'`]/i.test(html) && !/\son[a-z]+=["'`$]/i.test(src.replace(/^\s*\/\/.*$/gm, '')), found.slice(0, 5));
    await A.open(`p/${id}/deal`, '#tab'); await pg.evaluate(() => { setTimeout(() => { throw new Error('v54 thrown on purpose'); }); Promise.reject(new Error('v54 rejected on purpose')); }); await nap(300);
    await pg.evaluate(() => localStorage.setItem('ps-busy', JSON.stringify({ task: 'making a backup', at: new Date().toISOString(), screen: '#/settings' }))); await pg.reload(); await nap(500);
    await A.open('settings', '#errlog'); await pg.locator('#errlog summary').click(); const t = await A.text('#errlog'), addr = (await A.prop(id)).address;
    ok('21 a thrown error is in Settings > Details with the release and the screen', /v54 thrown on purpose/.test(t) && /ps-v\d+/.test(t) && /#\/p\/…\/deal/.test(t), t.slice(0, 600));
    ok('21 an unhandled rejection too, and the restart mid-task', /v54 rejected on purpose/.test(t) && /restarted while it was making a backup/.test(t), t.slice(0, 600));
    ok('21 and no property text', !t.includes(addr) && !t.includes(id), addr);
    await pg.evaluate(() => { const L = []; for (let i = 0; i < 30; i++) L.push({ at: new Date().toISOString(), release: 'x', screen: '#/', kind: 'error', name: 'E', msg: 'm' + i, stack: '' }); localStorage.setItem('ps-errors', JSON.stringify(L)); });
    await pg.evaluate(() => { setTimeout(() => { throw new Error('newest'); }); }); await nap(200);
    ok('21 only the last 20 are kept', await pg.evaluate(() => { const L = JSON.parse(localStorage.getItem('ps-errors')); return L.length === 20 && L.at(-1).msg === 'newest'; }));
    await A.open('settings', '#errlog'); await pg.locator('#errlog summary').click(); A.dialogs.length = 0; await pg.click('#errclear'); await nap(300); ok('21 and they can be cleared', await pg.evaluate(() => !JSON.parse(localStorage.getItem('ps-errors') || '[]').length));
    ok('21 RELEASE and VERSION are the same release together', (src.match(/const RELEASE = '(ps-v\d+)'/) || [])[1] === (fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/const VERSION = '(ps-v\d+)'/) || [, 'none'])[1]); // v55: v55.test checks the number
    const bad21 = A.errs.filter(e => !/on purpose|newest|test failure/.test(e));
    ok('21 no page errors on the demo phone', !bad21.length, A.errs); if (bad21.length) console.log('DIAG 21 ' + JSON.stringify({ n: bad21.length, at: [...new Set(bad21.map(e => e.match(/\[at ([^\]]*)\]$/)?.[1]))], first: bad21.slice(0, 3) }));
    await A.ctx.close();
  });

  await close();
  console.log(`\n${checks - fails} of ${checks} checks passed in ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

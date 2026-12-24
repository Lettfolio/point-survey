// v59: the CTO's v59 list, 12 items: every paper tracked by its own deadline, the landlord register by region, the dispute hint, cash in so far, the final account,
// gaps in the estimate, Home for 15 houses, PDF faults, the room bar, saving and signing in, and small ones.
//   test/run-all.sh v59      or      python3 -m http.server 8123 &   then   node test/v59.test.cjs   (ONLY=3 runs the parts whose names start with 3)
// Emulated iPhone 14, service workers blocked, Supabase answered by mock-supabase.cjs. Each part waits for the state it reads, never a fixed time.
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ps59-')), jpg = 'data:image/jpeg;base64,' + Buffer.from('not much of a picture, but bytes').toString('base64');

(async () => {
  const t0 = Date.now();
  const SWAP = o => prop({ status: 'works', price: 95000, budget: 22000, builders: [{ id: 'old', name: 'Old Co', lump: 18000 }, { id: 'new', name: 'New Co', lump: 15000 }], contractor: 'new', payments: [{ id: 'y1', date: day(-20), amount: 8000, desc: 'Stage 1', builderId: 'old' }], ...o, deal: { gdv: 150000, rent: 900, ...o?.deal } });
  const RC = o => ({ id: 'rc1', propertyId: 'p1', date: day(-10), amount: 1200, desc: 'Materials', cat: 'materials', created: '2026-01-05T00:00:00.000Z', ...o });
  const line = o => ({ id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'All works', unit: 'item', qty: 1, rate: 20000, qtyMode: 'manual', status: 'planned', created: '2026-01-02T00:00:00.000Z', ...o });
  const ST = [['m', 'Materials ordered (against supplier invoices)', 0, 'none'], ['a', 'Strip-out complete', 20, 'strip'], ['b', 'First fix complete', 25, 'first'], ['c', 'Plastered', 28, 'plaster'], ['d', 'Second fix complete', 14, 'second'], ['e', 'Practical completion', 13, 'end']];
  const JOB = o => prop({ status: 'works', price: 95000, builders: [{ id: 'b1', name: 'Bob', lump: 36500 }], contractor: 'b1', ...o, contract: { retentionPct: 5, retentionMonths: 6, stages: ST.map(([id, name, pct, upTo]) => ({ id, name, pct, upTo })), ...o?.contract } });
  const paidJob = (ids, o = {}) => { const st = ST.map(([id, name, pct, upTo]) => ({ id, name, pct, upTo, ...(ids.includes(id) ? { payId: 'p' + id } : {}) })); return JOB({ payments: ids.map((id, i) => ({ id: 'p' + id, date: day(-20 + i), amount: Math.round(36500 * ST.find(x => x[0] === id)[2] / 100), desc: id, builderId: 'b1', stageId: id })), ...o, contract: { stages: st, ...o.contract } }); };
  const LET = (ten, inv, o = {}) => prop({ created: '2026-05-01T10:00:00.000Z', status: 'let', price: 90000, tenancy: ten, ...(inv ? { inv } : {}), ...o });
  const DEP = o => ({ tenants: 'Sam Obi', start: '2026-12-14', rent: 850, deposit: 980.76, scheme: 'DPS', depRef: 'R1', depReceived: '2026-12-10', depProtected: '2026-12-18', docs: {}, ...o }); // due by 8 Jan 2027
  const docSet = async (A, k, f, v) => { const l = A.pg.locator(`[data-docrow=${k}] [data-f=${f}]`); await (f === 'how' ? l.selectOption(v) : l.fill(v)); await l.dispatchEvent('change'); };
  const ITEMS = { r1: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean' }] }, LOCKED = '2026-12-14T12:00:00.000Z';
  const LOCK = (ten, x = {}) => ({ date: '2026-12-14', lockedAt: LOCKED, rooms: ITEMS, lock: { at: LOCKED, date: '2026-12-14', rooms: [{ id: 'r1', name: 'Front', items: ITEMS.r1 }], photos: [], ten: { tenants: ten.tenants, start: ten.start, deposit: ten.deposit }, rec: { 'd.gsc': 'Yes' }, ...x } });
  const GAS = o => DEP({ docs: { gsc: true, pi: true }, docsAt: { gsc: { date: '2026-12-20', how: 'email' }, pi: { date: '2026-12-19', how: 'email' } }, ...o });
  // ---------- 1: each paper by its own deadline ----------
  const HOUSE = async (A, ten, o = {}) => { await A.put('rooms', room({ name: 'Front', px: 0, py: 0 })); await A.put('properties', LET(ten, null, o)); };
  const home = async A => { await A.open('', 'main'); await A.pg.evaluate(() => document.querySelector('#duemore')?.click()); await A.still(); return A.pg.evaluate(() => [...document.querySelectorAll('.todo-row')].map(e => (e.classList.contains('bad') ? 'BAD ' : '') + e.innerText.replace(/\s+/g, ' '))); };
  const lets = async A => { await A.open('p/p1/let', '#tenf'); return A.pg.evaluate(() => [...document.querySelectorAll('#tab .callout')].map(e => (e.classList.contains('r') ? 'BAD ' : '') + e.innerText.replace(/\s+/g, ' '))); };
  const dates = async A => { await A.open('p/p1', '#tab'); await A.openAll(); return A.all$('#tab'); };
  const hit = (L, re) => L.filter(x => re.test(x)), OK = { compliance: { epc: { s: 'na' }, gsc: { s: 'na' }, eicr: { s: 'na' }, prs: { s: 'done' } } }, DONE = { rtr: '2025-08-20', rtrHow: 'Manual check of original documents' };
  const OLD = o => DEP({ start: '2025-09-01', depReceived: '2025-08-28', depProtected: '2025-09-01', docs: { pi: true }, docsAt: { pi: { date: '2025-09-01', how: 'email', asked: true } }, ...DONE, ...o });
  await part('1a the Information Sheet by 31 May 2026', async () => {
    const A = await app('A', { at: '2026-05-10T10:00:00' }), pg = A.pg; await HOUSE(A, OLD(), OK); let t = await lets(A), h = await home(A);
    ok('1a before the day: Tenancy and Home say by 31 May 2026, and the PDF itself', hit(t, /Information Sheet.*31 May 2026/).length === 1 && !hit(t, /^BAD.*Information Sheet/).length && hit(h, /Information Sheet.*31 May 2026/).length === 1, [t, h]);
    await A.open('p/p1/let', '#tenf'); ok('1a "the PDF itself, not a link" beside the tick', /PDF itself.*a link to it is not valid/.test(await A.text('#tenf'))); ok('1a and it is in the calendar file', /Information Sheet/.test(await dates(A)));
    await A.clock('2026-06-10T10:00:00'); t = await lets(A); h = await home(A); ok('1a after the day: overdue on both', hit(t, /^BAD.*Information Sheet/).length === 1 && hit(h, /^BAD.*Information Sheet/).length === 1, [t, h]);
    await A.open('p/p1/let', '#tenf'); await pg.click('[data-doc=info]'); await pg.waitForSelector('#choose'); const o = await pg.locator('#choose button').allInnerTexts(); ok('1a ticking it doesn\'t offer the start date, months before the sheet existed', !o.some(x => /start date/i.test(x)) && o.some(x => /Today/.test(x)), o);
    await pg.click('[data-choose=today]'); await A.until(async () => (await A.prop()).tenancy.docs.info); await A.still(); t = await lets(A); h = await home(A); ok('1a given late: Tenancy says so, Home has nothing left to do', hit(t, /Information Sheet.*10 Jun 2026.*after.*31 May 2026/).length === 1 && !hit(h, /Information Sheet/).length, [t, h]);
    await HOUSE(A, OLD({ docs: { pi: true, info: true }, docsAt: { info: { date: '2026-05-20', how: 'email' } } }), OK); ok('1a given in time: nothing', !hit([...await lets(A), ...await home(A)], /Information Sheet/).length);
    await HOUSE(A, OLD({ docs: { pi: true, info: true }, docsAt: { info: { date: '2025-09-01', how: 'email' } } }), OK); ok('1a dated before it was published: asked about', hit(await lets(A), /Information Sheet.*before it was published/).length === 1, await lets(A));
    await HOUSE(A, OLD({ docs: { pi: true, info: true }, docsAt: {} }), OK); ok('1a an old tick with no date is left alone', !hit([...await lets(A), ...await home(A)], /Information Sheet/).length);
    await HOUSE(A, OLD({ start: '2026-05-04' }), OK); ok('1a a tenancy from 1 May 2026 has none', !hit([...await lets(A), ...await home(A)], /Information Sheet/).length); ok('1a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('1b Wales: RHW2 and the June 2026 changes', async () => {
    const A = await app('A', { at: '2026-06-05T10:00:00' }), pg = A.pg, W = { ...OK, postcode: 'CF10 1AA' }; await HOUSE(A, OLD({ start: '2026-05-28', docs: { pi: true, statement: true }, docsAt: { statement: { date: '2026-05-28', how: 'email' } } }), W); let t = await lets(A), h = await home(A);
    ok('1b RHW2 within 14 days, counting the occupation date', hit(t, /RHW2.*10 Jun 2026/).length === 1 && hit(h, /RHW2.*10 Jun 2026/).length === 1, [t, h]); ok('1b the June 2026 changes by 14 June 2026', hit(t, /changes.*14 Jun 2026/).length === 1 && hit(h, /changes.*14 Jun 2026/).length === 1, [t, h]);
    ok('1b both in the calendar', /RHW2/.test(await dates(A)) && /June 2026 changes/.test(await dates(A))); await A.open('p/p1/let', '#tenf'); await pg.click('[data-doc=rhw2]'); await pg.waitForSelector('#choose'); await pg.click('[data-choose=start]'); await A.until(async () => (await A.prop()).tenancy.docs.rhw2); t = [...await lets(A), ...await home(A)]; ok('1b ticked: gone', !hit(t, /RHW2/).length, t);
    await HOUSE(A, OLD({ start: '2026-06-02' }), W); await A.open('p/p1/let', '#tenf'); ok('1b a contract from 1 June has no June changes row', await pg.locator('[data-doc=w26]').count() === 0 && await pg.locator('[data-doc=rhw2]').count() === 1); await HOUSE(A, OLD({ start: '2026-05-28' }), OK); await A.open('p/p1/let', '#tenf'); ok('1b England has neither', await pg.locator('[data-doc=rhw2], [data-doc=w26]').count() === 0); await A.ctx.close();
  });
  await part('1c gas and EICR: issued after move-in, and renewals', async () => {
    const A = await app('A', { at: '2027-02-10T10:00:00' }), pg = A.pg, C = (gsc, eicr = '2026-01-10') => ({ compliance: { ...OK.compliance, gsc: { s: 'done', date: gsc }, eicr: { s: 'done', date: eicr } } }), T = o => DEP({ rtr: '2026-12-10', docs: { pi: true, gsc: true, eicr: true }, docsAt: { pi: { date: '2026-12-19', how: 'email', asked: true }, gsc: { date: '2026-12-13', how: 'email' }, eicr: { date: '2026-12-13', how: 'email' } }, ...o });
    await HOUSE(A, T(), C('2026-12-01')); let L = [...await lets(A), ...await home(A)]; ok('1c issued and given before the start: nothing said', !hit(L, /gas/i).filter(x => !/Certificates: dates/.test(x)).length, L);
    await HOUSE(A, T(), C('2027-02-01')); let t = await lets(A), h = await home(A); ok('1c a renewal: the tenant gets a copy by 28 days from the check', hit(t, /gas.*1 Mar 2027/i).length === 1 && hit(h, /gas.*1 Mar 2027/i).length === 1 && !hit(t, /after the tenancy started/).length, [t, h]); ok('1c and in the calendar', /copy of the new gas/i.test(await dates(A)));
    await A.open('p/p1/let', '#tenf'); await pg.fill('[data-regive=gsc]', '2027-02-05'); await pg.locator('[data-regive=gsc]').dispatchEvent('change'); await A.until(async () => (await A.prop()).tenancy.given?.gsc?.date === '2027-02-05'); L = [...await lets(A), ...await home(A)]; ok('1c given: it goes, and the first one\'s date stays', !hit(L, /new gas/i).length && (await A.prop()).tenancy.docsAt.gsc.date === '2026-12-13', L);
    await A.clock('2027-03-10T10:00:00'); await HOUSE(A, T(), C('2027-02-01')); ok('1c 28 days gone: overdue on both', hit(await lets(A), /^BAD.*new gas/i).length === 1 && hit(await home(A), /^BAD.*new gas/i).length === 1);
    await HOUSE(A, T({ docs: { pi: true }, docsAt: {} }), C('2026-12-20')); t = await lets(A); ok('1c the first certificate is dated after move-in: said', hit(t, /gas.*20 Dec 2026.*after the tenancy started on 14 Dec 2026/i).length === 1 && hit(await home(A), /gas.*after/i).length === 1, t);
    await A.open('p/p1/let', '#tenf'); await pg.click('[data-certwas=gsc][data-v=earlier]'); await A.until(async () => (await A.prop()).tenancy.certWas?.gsc === 'earlier'); t = await lets(A); ok('1c "there was an earlier one": it is a renewal, and the warning goes', !hit(t, /after the tenancy started/).length && hit(t, /new gas/i).length === 1, t);
    await HOUSE(A, T({ docs: { pi: true }, docsAt: {} }), C('2026-12-01', '2027-03-01')); ok('1c the EICR the same', hit(await lets(A), /electrical report.*1 Mar 2027.*after the tenancy started/i).length === 1, await lets(A));
    await HOUSE(A, T(), { ...C('2026-12-01', '2027-03-01'), postcode: 'CF10 1AA' }); ok('1c Wales: a new electrical report by 14 days from the inspection', hit(await lets(A), /electrical report.*14 Mar 2027/i).length === 1, await lets(A)); ok('1c no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('1d right to rent, adult by adult', async () => {
    const A = await app('A', { at: '2027-01-10T10:00:00' }), pg = A.pg, P = o => DEP({ tenants: 'Sam Obi and Ann Lee', docs: { pi: true }, docsAt: { pi: { date: '2026-12-19', how: 'email', asked: true } }, ...o }), rows = () => pg.locator('[data-rtr]').count();
    await HOUSE(A, P(), OK); let L, t = await lets(A), h = await home(A); ok('1d two adults, neither checked: both named on Tenancy and Home', hit(t, /right to rent.*Sam Obi and Ann Lee/i).length === 1 && hit(h, /right to rent.*Sam Obi and Ann Lee/i).length === 1, [t, h]); await A.open('p/p1/let', '#tenf'); ok('1d a row for each', await rows() === 2);
    const set = async (i, f, v) => { const l = pg.locator('[data-rtr]').nth(i).locator(`[data-rf=${f}]`); await (f === 'how' ? l.selectOption({ index: v }) : l.fill(v)); await l.dispatchEvent('change'); await A.still(); };
    await set(0, 'date', '2026-12-10'); await A.until(async () => (await A.prop()).tenancy.rtrs?.length); t = await lets(A); ok('1d one checked: only the other is named', hit(t, /right to rent.*Ann Lee/i).length === 1 && !hit(t, /right to rent.*Sam Obi/i).length, t); ok('1d and the household field isn\'t filled in yet', !(await A.prop()).tenancy.rtr);
    await A.open('p/p1/let', '#tenf'); await set(1, 'date', '2026-10-01'); await A.until(async () => (await A.prop()).tenancy.rtrs?.length === 2); await set(1, 'ends', '2027-02-01'); await A.until(async () => (await A.prop()).tenancy.rtrEnds === '2027-02-01'); t = await lets(A); h = await home(A);
    ok('1d a time-limited check over 28 days before the start: said, for that adult', hit(t, /Ann Lee.*1 Oct 2026.*28 days/).length === 1, t); ok('1d the permission ending is said for that adult, on Home too', hit(t, /Ann Lee.*permission ends 1 Feb 2027/).length === 1 && hit(h, /Ann Lee.*1 Feb 2027/).length === 1, [t, h]); ok('1d and in the calendar with the name', /Right to rent, Ann Lee: permission ends/.test(await dates(A)));
    const T = (await A.prop()).tenancy; ok('1d the household fields an older phone reads are kept in step', T.rtr === '2026-12-10' && T.rtrEnds === '2027-02-01', T);
    await A.open('p/p1/let', '#tenf'); await pg.click('#rtradd'); await A.until(async () => await rows() === 3); await set(2, 'name', 'Jo Lee'); await A.until(async () => (await A.prop()).tenancy.rtrs?.some(x => x.name === 'Jo Lee')); ok('1d an adult not on the agreement can be added', hit(await lets(A), /right to rent.*Jo Lee/i).length === 1);
    await HOUSE(A, P({ rtr: '2026-12-10', rtrHow: 'Identity service provider (digital check)' }), OK); L = [...await lets(A), ...await home(A)]; ok('1d an old record with one check for the household: not chased', !hit(L, /right to rent: no check/i).length, L); await A.open('p/p1/let', '#tenf'); ok('1d what it says is shown, not changed', /10 Dec 2026/.test(await A.text('#rtrhouse')) && (await A.prop()).tenancy.rtrs === undefined, await A.text('#tenf'));
    await HOUSE(A, DEP({ rtr: '2026-12-10', rtrHow: 'Identity service provider (digital check)' }), OK); await A.open('p/p1/let', '#tenf'); ok('1d one tenant: the boxes as before, with the old choice still shown', await rows() === 0 && await pg.locator('[data-t=rtrHow]').inputValue() === 'Identity service provider (digital check)');
    await HOUSE(A, P(), { ...OK, postcode: 'CF10 1AA' }); ok('1d Wales: no right to rent', !hit([...await lets(A), ...await home(A)], /right to rent/i).length); ok('1d no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  // ---------- 2 and 3 ----------
  await part('2 the landlord register: the region fills the window', async () => {
    const A = await app('A', { at: '2026-12-24T10:00:00' }), pg = A.pg, C = { compliance: { ...OK.compliance, prs: {} } }, by = async () => (await A.prop()).compliance.prs?.by; await HOUSE(A, DEP(), C); await A.open('p/p1/checks/certs', '#prsf');
    ok('2 nine regions, and "check GOV.UK" with the day the dates were read', await pg.locator('#prsregion option').count() === 10 && /Dates read 24 Dec 2026, check GOV\.UK/.test(await A.text('#prswin')), await A.text('#prswin')); ok('2 nothing chosen, nothing filled in', !await by());
    for (const [r, from, to, d] of [['West Midlands', '15 Dec 2026', '14 Mar 2027', '2027-03-14'], ['East of England', '15 Jan 2027', '14 Apr 2027', '2027-04-14'], ['North West', '15 May 2027', '14 Aug 2027', '2027-08-14']]) { await pg.selectOption('#prsregion', r); await A.until(async () => await by() === d); await A.still(); const t = await A.text('#prswin'); ok(`2 ${r}: ${from} to ${to}`, t.includes(from) && t.includes(to) && await by() === d && await pg.locator('[data-c=prs] [data-f=by]').inputValue() === d, [t, await by()]); }
    ok('2 it says the gas, electrical and energy certificates are needed within 28 days', /gas, electrical and energy performance certificates.*within 28 days/i.test(await A.text('#prswin'))); ok('2 Home shows the date', hit(await home(A), /Landlord register.*14 Aug 2027/).length === 1); ok('2 and the calendar', /last day to register/.test(await dates(A)));
    await A.open('p/p1/checks/certs', '#prsf'); await pg.fill('[data-c=prs] [data-f=by]', '2027-06-01'); await pg.locator('[data-c=prs] [data-f=by]').dispatchEvent('change'); await A.until(async () => await by() === '2027-06-01'); await A.open('p/p1/checks/certs', '#prsf'); ok('2 a date typed by hand is kept', await by() === '2027-06-01' && await pg.locator('#prsregion').inputValue() === 'North West');
    await HOUSE(A, DEP(), { ...C, postcode: 'CF10 1AA' }); await A.open('p/p1/checks/certs', '#prsf'); ok('2 Wales has no region', await pg.locator('#prsregion').count() === 0); ok('2 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('3 what to send the scheme', async () => {
    const A = await app(), T = GAS({ depEnd: { s: 'disputed', on: '2027-01-02' } }); await A.put('rooms', room({ name: 'Front' })); await A.put('properties', LET(T, LOCK(T))); await A.open('p/p1/let', '#depend'); const t = await A.text('#depend');
    ok('3 the signed agreement, invoices and letters are on the list with the reports', ['signed tenancy agreement', 'check-in', 'check-out report', 'claim summary', 'invoices', 'letters'].every(x => t.includes(x)), t); await A.put('properties', LET(T, LOCK(T), { postcode: 'CF10 1AA' })); await A.open('p/p1/let', '#depend'); ok('3 in Wales it is the occupation contract', /signed occupation contract/.test(await A.text('#depend'))); await A.ctx.close();
  });
  // ---------- 4: cash in so far, and buying with cash then refinancing ----------
  const CASH = o => prop({ status: 'works', price: 80000, completion: day(-40), budget: 20000, ...o, deal: { fund: 'cashrefi', gdv: 150000, rent: 900, worksSource: 'budget', legal: 2000, survey: 500, sdltOverride: 4000, holdMonth: 200, months: 6, refiCosts: 1000, refiLtv: 70, ...o?.deal } });
  await part('4a cash, then refinance', async () => {
    const A = await app(), pg = A.pg; await A.put('rooms', room()); await A.put('properties', CASH({ status: 'offer', deal: { fund: 'bridge', bridgeRate: 1 } })); await A.open('p/p1/deal', '#dealout'); ok('4a a fourth way to pay', (await pg.locator('#fund option').allInnerTexts()).join('|') === 'Bridge, then refinance|Buy-to-let mortgage|Cash|Cash, then refinance', await pg.locator('#fund option').allInnerTexts());
    await pg.selectOption('#fund', 'cashrefi'); await A.until(async () => (await A.prop()).deal.fund === 'cashrefi'); await A.still(); await A.openAll(); const t = await A.all$('#tab'), st = (await A.text('#dealout .stats'));
    // 80,000 + 4,000 + 2,000 + 500 + 20,000 + 6 × 200 = 107,700 before the refinance; + 1,000 = 108,700 all in; 105,000 loan leaves 3,700
    ok('4a the bridge sums with no bridge', /£108,700 all-in/.test(st) && /£107,700 cash needed before refinance/.test(st) && /£3,700 left in after refinance/.test(st), st); ok('4a no bridge boxes, lines or warnings', await pg.locator('#dealf [data-d^=bridge]').count() === 0 && !/Bridge fee|Bridge loan|Bridge interest|less than the bridge/.test(t), t.match(/.{40}Bridge (fee|loan|interest).{40}/)?.[0]); ok('4a with the refinance boxes', await pg.locator('#dealf [data-d=refiLtv]').count() === 1);
    ok('4a what was typed for a bridge is kept for later', (await A.prop()).deal.bridgeRate === 1); await A.open('p/p1/print/deal'); ok('4a the lender\'s page says how it is paid for', /Bought with cash, then a buy-to-let mortgage/.test(await A.text('article.print')) && !/Bridge of/.test(await A.text('article.print')));
    await A.put('properties', CASH()); await A.folio('#pfnow'); const f = await A.text('.pfrow'); ok('4a Portfolio: no loan today', /£0 loan/.test(f) && !/£0 bridge/.test(f), f); ok('4a no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
  await part('4b cash in so far, and still to find', async () => {
    const A = await app(), pg = A.pg, R = (id, cat, amount, o) => RC({ id, cat, amount, ...o }); await A.put('rooms', room()); await A.put('properties', CASH({ builders: [{ id: 'b1', name: 'Bob', lump: 20000 }], contractor: 'b1', payments: [{ id: 'y1', date: day(-5), amount: 5000, builderId: 'b1' }, { id: 'y2', date: day(20), amount: 4000, builderId: 'b1' }] }));
    await A.put('receipts', R('a', 'purchase', 6000)); await A.put('receipts', R('b', 'materials', 700)); await A.put('receipts', R('c', 'holding', 300)); await A.put('receipts', R('d', 'materials', 900, { date: day(9) })); await A.open('p/p1/deal', '#dealout'); let t = await A.text('#sofar');
    // price 80,000 + purchase 6,000 + works 5,700 + bills 300 = 92,000; nothing still due is counted. 107,700 less 92,000 = 15,700
    ok('4b so far: the price, what is logged and what builders have been paid', /£92,000 cash in so far/.test(t) && /£15,700 still to find/.test(t), t); ok('4b and what it is made of', /price.*£80,000/i.test(await A.all$('#sofarrows')) && /works.*£5,700/i.test(await A.all$('#sofarrows')), await A.all$('#sofarrows'));
    await A.folio('#pfnow'); t = await A.text('#pfnow'); ok('4b Portfolio says the same', /£92,000 in so far/.test(t) && /£15,700 still to find/.test(t), t); const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#pfcsv')]), csv = fs.readFileSync(await dl.path(), 'utf8'); ok('4b and the spreadsheet', /Cash in so far £,Still to find before refinance £|Cash in so far £"?,"?Still to find/.test(csv) && /92000"?,"?15700/.test(csv), csv.slice(0, 1500));
    await A.put('properties', CASH({ deal: { fund: 'bridge', bridgeLtv: 70, bridgeFee: 0, bridgeCosts: 0 } })); await A.open('p/p1/deal', '#dealout'); t = await A.text('#sofar'); ok('4b on a bridge the lender\'s £56,000 is not yours', /£31,000 cash in so far/.test(t), t);
    await A.put('properties', CASH({ status: 'offer' })); await A.open('p/p1/deal', '#dealout'); ok('4b not bought yet: not shown', await pg.locator('#sofar').count() === 0); await A.put('properties', CASH({ refi: { loan: 100000, date: day(-1) } })); await A.open('p/p1/deal', '#dealout'); ok('4b nor once refinanced', await pg.locator('#sofar').count() === 0); ok('4b no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });
//NEXT
  await close(); fs.rmSync(tmp, { recursive: true, force: true }); console.log(`\n${checks - fails} of ${checks} passed in ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(fails ? 1 : 0);
})();

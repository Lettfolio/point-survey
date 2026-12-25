// v61, lot B: letting and sync. A check-out compares only what was recorded, a new tenant typed over the last one is asked about, what two phones write about a tenancy
// stays with that tenancy, whose check-in photos they are at End tenancy, a mistyped certificate expiry, and a damaged download.
//   test/run-all.sh v61b      or      python3 -m http.server 8123 &   then   node test/v61b.test.cjs   (ONLY=B3 runs the parts whose names start with B3; SEEDS=7,8 for B3r)
// Emulated iPhone 14, service workers blocked, Supabase answered by mock-supabase.cjs. "Old phone" runs v59's own app.js, db.js and sync.js (test/fixtures/*-v59.js.gz)
process.env.PS_FOLDS = 'shut';
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
let fails = 0, checks = 0; const ok = (n, c, x) => { checks++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 1500))); if (!c) fails++; };
const U0 = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
const V59 = n => zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', n + '-v59.js.gz'))).toString('utf8');
async function app(name = 'A', { cloud = new Cloud(), old } = {}) {
  const A = await phone(cloud, name), pg = A.pg; A.cloud = cloud; pg.setDefaultTimeout(15000);
  if (old) { await A.ctx.route(u => u.origin === new URL(U0).origin && /^\/(app|db|sync)\.js$/.test(u.pathname), r => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: V59(new URL(r.request().url()).pathname.slice(1, -3)) })); await pg.reload(); await pg.waitForSelector('main'); }
  A.still = async () => { let was = null; for (let i = 0; i < 60; i++) { const t = await pg.evaluate(() => document.body.innerText); if (t === was && t.trim()) return; was = t; await nap(80); } };
  A.open = async h => { await pg.goto(U0 + '#/' + h); await pg.reload(); await pg.waitForSelector(/\/print/.test(h) ? 'article.print' : /^p\//.test(h) ? '#tab > :not([hidden])' : 'main > *'); await A.still(); };
  A.text = async (s = 'body') => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  A.all$ = async (s = 'body') => (await pg.locator(s).first().evaluate(e => e.textContent)).replace(/\s+/g, ' ');
  A.openAll = () => pg.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
  A.until = async (f, ms = 12000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(60); } while (Date.now() - t < ms); return v; };
  A.set = async (sel, v) => { const l = pg.locator(sel).first(); if ((await l.evaluate(e => e.tagName)) === 'SELECT') await l.selectOption(v); else { await l.fill(v); await l.blur(); } await A.still(); };
  A.p = () => A.get('properties', 'p1');
  A.home = async () => { await A.open(''); if (await pg.locator('#duemore').count()) await pg.click('#duemore'); return await pg.locator('#due').count() ? A.all$('#due') : ''; };
  A.sign = async (role, name, say) => { await pg.click(`[data-sign=${role}]`); await pg.waitForSelector('#signf'); if (say) await pg.check(`#signf [value=${say}]`); await pg.fill('#signf [name=name]', name); const b = await pg.locator('.signpad canvas').boundingBox(); await pg.mouse.move(b.x + 20, b.y + 40); await pg.mouse.down(); for (let i = 0; i < 12; i++) await pg.mouse.move(b.x + 20 + i * 14, b.y + 40 + (i % 2) * 25); await pg.mouse.up(); await pg.click('#signf .btn.primary'); await pg.waitForSelector('#signf', { state: 'detached' }); await A.still(); };
  A.end = async () => { await A.open('p/p1/let'); await pg.click('#tenendb'); await A.until(async () => (await A.p()).pastTen?.length); await A.still(); };
  A.done = async n => { ok(`${n} no page errors`, !A.errs.length, A.errs); await A.ctx.close(); };
  return A;
}
const part = async (n, f) => { if (process.env.ONLY && !n.startsWith(process.env.ONLY)) return; try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 700)); } };
const d2 = n => String(n).padStart(2, '0'), day = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`; }, uk = d => new RegExp(`${+d.slice(8)} \\w+ ${d.slice(0, 4)}`);
const CERTS = { gsc: { s: 'done', date: day(-60) }, eicr: { s: 'done', date: day(-60) }, epc: { s: 'done', date: day(-60), rating: 'C' }, prs: { s: '', ref: 'PRS1' } };
const LET = o => prop({ address: '4 Rowan Terrace', postcode: 'L6 1AB', status: 'let', deal: { wales: false, walesPc: 'L' }, compliance: CERTS, ...o });
const given = (d, ks = ['statement', 'gsc', 'eicr', 'epc', 'pi', 'inv', 'alarms', 'meters', 'keys']) => ({ docs: Object.fromEntries(ks.map(k => [k, true])), docsAt: Object.fromEntries(ks.map(k => [k, { date: d, how: 'email' }])) });
const SAM = o => ({ tenants: 'Sam Obi', phone: '07700 900111', start: day(-300), rent: 850, deposit: 900, scheme: 'DPS', depRef: 'DPS-SAM', depReceived: day(-300), depProtected: day(-299), rtr: day(-310), ...given(day(-300)), ...o });
const can = v => JSON.stringify(v, (_, o) => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map(z => [z, o[z]])) : o);
const askedNew = A => A.pg.locator('#newten').count();

(async () => {
  const t0 = Date.now();
  // ---------- B1: a check-out compares only what was recorded ----------
  const checkout = async (A, { lock = true } = {}) => { // the letting reviewer's job 03: item 1 full, 2 no cleanliness, 3 only a note, 4 blank, 5 Good then Fair
    const pg = A.pg, sel = n => `.invit:nth-child(${n})`; await A.put('properties', LET({ tenancy: SAM() })); await A.put('rooms', room());
    await A.open('p/p1/inventory'); await A.set('[data-ih=date]', day(-300)); await A.openAll(); await A.set(`${sel(1)} [data-c]`, 'Good'); await A.set(`${sel(1)} [data-cl]`, 'Clean'); await A.set(`${sel(2)} [data-c]`, 'Good'); await A.set(`${sel(3)} [data-n]`, 'small crack by window'); await A.set(`${sel(5)} [data-c]`, 'Good'); await A.set(`${sel(5)} [data-cl]`, 'Clean');
    A.chooseAnswer = 'mark'; await pg.click('#invlock'); await A.still(); A.chooseAnswer = undefined; await pg.click('[data-im=out]'); await A.still(); await A.openAll(); await A.set('[data-oh=date]', day(-1)); await A.openAll();
    for (const n of [1, 2, 3, 4, 5]) { await A.set(`${sel(n)} [data-oc]`, n === 4 ? 'New' : n === 5 ? 'Fair' : 'Good'); await A.set(`${sel(n)} [data-ocl]`, 'Clean'); } };
  const rows = async A => { await A.open('p/p1/print/checkout'); return A.pg.locator('article .inv-room tbody tr').evaluateAll(l => l.slice(0, 5).map(r => [r.className, r.innerText.replace(/\s+/g, ' ')])); };
  await part('B1 only what was recorded is compared', async () => {
    const A = await app(), pg = A.pg; await checkout(A); let r = await rows(A); const red = r.map(x => /worse/.test(x[0]));
    ok('B1 rows with nothing to compare are not red', !red.slice(0, 4).some(Boolean), r); ok('B1 Good to Fair still is', red[4], r); ok('B1 the three say "not recorded at check-in"', r.filter(x => /not recorded at check-in/i.test(x[1])).length === 3, r);
    const S = async X => (await X.all$('article')).match(/Rows highlighted[^.]*\./)?.[0]; ok('B1 the sentence says what red means', await S(A) === 'Rows highlighted are in a lower condition than at check-in, or have a charge.', await S(A));
    await A.open('p/p1/inventory'); await pg.click('[data-im=out]').catch(() => {}); await A.still(); await A.sign('tenant', 'Sam Obi', 'agree'); const p = await A.p(); ok('B1 a signature on v61 marks the rule it was signed under', p.inv.out.rec?.both === true, p.inv.out.rec && Object.keys(p.inv.out.rec)); r = await rows(A); ok('B1 and the signed report says the same', r.filter(x => /worse/.test(x[0])).length === 1, r);
    await A.done('B1');
  });
  await part('B1 a report signed before v61 prints as it was signed', async () => {
    const O = await app('O', { old: true }), A = await app(); await checkout(O); await O.sign('tenant', 'Sam Obi', 'agree'); const p = await O.p(); ok('B1 signed on the old version: no mark', !!p.inv.out.signs?.length && p.inv.out.rec && !('both' in p.inv.out.rec), p.inv.out);
    await A.run(async (p, { db }) => { await db.put('properties', p, { sync: true }); }, p); await A.put('rooms', await O.get('rooms', 'r1')); const a = await rows(O), b = await rows(A), S = async X => (await X.all$('article')).match(/Rows highlighted[^.]*\./)?.[0];
    ok('B1 the same rows, words and colours', can(a) === can(b) && a.filter(x => /worse/.test(x[0])).length === 4, [a, b]); ok('B1 the old sentence', await S(A) === await S(O) && /beyond fair wear and tear/.test(await S(A)), [await S(A), await S(O)]); await O.ctx.close(); await A.done('B1 old');
  });
  // ---------- B2: is this a new tenancy? ----------
  await part('B2 a new tenant typed over the last one', async () => {
    const A = await app(), pg = A.pg, start = async t => { await A.put('properties', LET({ tenancy: SAM(t) })); await A.put('rooms', room()); await A.open('p/p1/let'); };
    const type = async (k, v) => { const l = pg.locator(`[data-t=${k}]`).first(); await l.fill(v); await l.blur(); await A.until(async () => await askedNew(A) || (await A.p()).tenancy[k] === v, 4000); await A.still(); return !!await askedNew(A); };
    await start(); const was = can(await A.p()); ok('B2 Sam Obi to Nia Cole is asked', await type('tenants', 'Nia Cole')); ok('B2 nothing is saved until it is answered', can(await A.p()) === was);
    if (await askedNew(A)) { ok('B2 it says whose papers these are', /Sam Obi's/.test(await A.text('dialog[open]')), await A.text('dialog[open]')); ok('B2 its box is 16px or more', await pg.locator('#newtenend').evaluate(e => parseFloat(getComputedStyle(e).fontSize)) >= 16);
      await pg.click('[data-nt=""]'); await A.still(); ok('B2 Cancel: as it was, on the screen too', can(await A.p()) === was && await pg.inputValue('[data-t=tenants]') === 'Sam Obi');
      await type('tenants', 'Nia Cole'); await pg.click('[data-nt=end]'); await A.until(async () => (await A.p()).pastTen?.length); await A.still(); const p = await A.p(), o = p.pastTen?.[0];
      ok('B2 End the last one first: Sam is a past record with all of it', o?.tenants === 'Sam Obi' && o.depRef === 'DPS-SAM' && o.docs.gsc && o.endedAt, o); ok('B2 and Nia starts clean', p.tenancy.tenants === 'Nia Cole' && !p.tenancy.depRef && !p.tenancy.depProtected && !p.tenancy.phone && !Object.values(p.tenancy.docs || {}).some(Boolean) && !p.inv, p.tenancy);
      await A.set('[data-t=start]', day(-20)); await A.set('[data-t=deposit]', '950'); await A.open('p/p1/let'); ok('B2 with the deposit warnings showing', /deposit/i.test((await pg.locator('#tab .callout').allInnerTexts()).join(' ')), await pg.locator('#tab .callout').allInnerTexts()); }
    await start(); ok('B2 a start four months later is asked', await type('start', day(-180))); if (await askedNew(A)) { await pg.click('[data-nt=fix]'); await A.until(async () => (await A.p()).tenancy.start === day(-180)); const p = await A.p(); ok('B2 Just a correction: saved, and nothing else moves', p.tenancy.start === day(-180) && p.tenancy.depRef === 'DPS-SAM' && !p.pastTen?.length, p.tenancy); }
    for (const [from, to, why] of [['Jo Obi', 'Joanne Obi', 'Jo to Joanne'], ['Jo', 'Joanne', 'Jo to Joanne, no surname'], ['Priya', 'Pirya', 'a slip'], ['Sam Obi', 'Sam Cole', 'a married name'], ['Sam Obi and Raj Shah', 'Sam Obi and Lee Park', 'one joint tenant replaced'], ['Sam Obi', 'Mr Sam Obi', 'a title']]) { await start({ tenants: from }); ok(`B2 not asked: ${why}`, !await type('tenants', to) && (await A.p()).tenancy.tenants === to); }
    await start(); ok('B2 not asked: a start a week out', !await type('start', day(-293))); await A.put('properties', LET({ tenancy: { tenants: 'Sam Obi', docs: {} } })); await A.open('p/p1/let'); ok('B2 not asked: nothing recorded yet to lose', !await type('tenants', 'Nia Cole')); await A.done('B2');
  });
  // ---------- B3: whose tenancy is it? ----------
  const pair = async oldB => { const cloud = new Cloud(), A = await app('A', { cloud }), B = await app('B', { cloud, old: oldB }); return [A, B, cloud]; };
  const settle = async (...L) => { for (const X of [...L, ...L, ...L]) await X.sync(); }, strip = ({ updatedAt, ...p }) => can(p);
  for (const oldB of [false, true]) for (const last of oldB ? ['B'] : ['A', 'B']) await part(`B3 one phone ends it, the other is still writing (${oldB ? 'B on v59' : `v61, ${last} syncs last`})`, async () => {
    const [A, B] = await pair(oldB), n = `B3 ${oldB ? 'B on v59' : last + ' last'}:`; await A.put('properties', LET({ tenancy: SAM() })); await A.put('rooms', room()); await A.signIn(); await A.sync(true); await B.signIn(); await B.sync(true);
    B.offline = true; A.offline = true; await B.open('p/p1/let'); await B.set('[data-t=notes]', 'Sam: rent arrears of 850'); await B.set('[data-t=email]', 'sam.new@x.test'); await B.pg.click('#inspadd'); await B.pg.fill('#inspf [name=notes]', 'Hole in bedroom door'); await B.pg.click('#inspf .btn.primary'); await B.still(); await B.openAll(); await B.set('#endten [data-dep=depKept]', '850');
    await A.end(); await A.set('[data-t=tenants]', 'Nia Cole'); await A.set('[data-t=start]', day(0)); A.offline = B.offline = false; if (oldB) { await B.sync(); await settle(A); await settle(B, A); } else await settle(...last === 'B' ? [A, B] : [B, A]);
    const a = await A.p(), b = await B.p(), t = a.tenancy, o = a.pastTen?.[0] || {}; ok(`${n} both phones the same`, strip(a) === strip(b), [a, b]); ok(`${n} Nia has none of Sam's`, t.tenants === 'Nia Cole' && !t.notes && !t.email && !t.inspections?.length && !t.depKept && !t.phone, t);
    ok(`${n} Sam's record has all of it, once`, a.pastTen.length === 1 && o.tenants === 'Sam Obi' && o.notes === 'Sam: rent arrears of 850' && o.email === 'sam.new@x.test' && o.inspections?.[0]?.notes === 'Hole in bedroom door' && +o.depKept === 850, o);
    if (!oldB && last === 'B') ok(`${n} B is told`, /Sam Obi's tenancy was ended on another phone\. What you added here is filed with it\./.test(await B.all$()), (await B.pg.locator('.toast').allInnerTexts()));
    await A.open('p/p1/let'); ok(`${n} the inspection is not on Nia's screen`, !/Hole in bedroom door/.test(await A.pg.locator('#insps').innerText().catch(() => ''))); ok(`${n} but is on Sam's card`, /Inspection \d/.test(await A.all$('[data-pt]')), await A.all$('[data-pt]').catch(() => '')); if (oldB) await B.ctx.close(); else await B.done(n); await A.done(n);
  });
  await part('B3 the tenant signs after the other phone ended it', async () => {
    const [A, B] = await pair(), n = 'B3 signed:'; await A.put('properties', LET({ tenancy: SAM() })); await A.put('rooms', room()); await A.photo({ id: 'in1', propertyId: 'p1', roomId: 'r1', stage: 'after', created: day(-300) + 'T10:00:00.000Z' });
    await A.open('p/p1/inventory'); await A.set('[data-ih=date]', day(-300)); await A.openAll(); await A.pg.locator('[data-iall]').click(); await A.still(); await A.pg.click('#invlock'); await A.still(); await A.signIn(); await A.sync(true); await B.signIn(); await B.sync(true); B.offline = true;
    await B.open('p/p1/inventory'); await B.pg.click('[data-im=out]'); await B.still(); await B.openAll(); await B.set('[data-och] >> nth=0', '120'); await B.sign('tenant', 'Sam Obi', 'agree');
    await A.end(); await A.set('[data-t=tenants]', 'Nia Cole'); await A.set('[data-t=start]', day(-1)); await A.sync(); const lock = can((await A.p()).pastTen[0].inv.lock); B.offline = false; await settle(B, A); const p = await A.p(), o = p.pastTen[0];
    ok(`${n} the signature and the agreement are in Sam's record`, o.inv.out.signs?.length === 1 && o.depEnd && p.pastTen.length === 1, o.inv?.out); ok(`${n} Nia has neither`, p.tenancy.tenants === 'Nia Cole' && !p.tenancy.depEnd && !p.inv?.out?.signs?.length, [p.tenancy, p.inv]); ok(`${n} the locked check-in is untouched`, can(o.inv.lock) === lock); ok(`${n} both phones the same`, strip(p) === strip(await B.p()));
    const h = await A.home(); ok(`${n} Home's deposit line names Sam`, /deposit[^]*Sam Obi|Sam Obi[^]*deposit/i.test(h), h); await B.done(n); await A.done(n);
  });
  await part('B3 two phones each begin one, for different people', async () => {
    const [A, B] = await pair(), n = 'B3 two begun:'; await A.put('properties', LET({ tenancy: { docs: {} } })); await A.signIn(); await A.sync(true); await B.signIn(); await B.sync(true); A.offline = B.offline = true;
    await A.open('p/p1/let'); await A.set('[data-t=tenants]', 'Nia Cole'); await A.set('[data-t=rent]', '900'); await B.open('p/p1/let'); await B.set('[data-t=tenants]', 'Raj Shah'); await B.set('[data-t=rent]', '910'); A.offline = B.offline = false; await settle(A, B);
    const p = await A.p(), o = p.pastTen?.[0] || {}, m = { [p.tenancy.tenants]: +p.tenancy.rent, [o.tenants]: +o.rent }; ok(`${n} both are kept, each with its own rent`, m['Nia Cole'] === 900 && m['Raj Shah'] === 910 && o.open === true, p); ok(`${n} both phones the same`, strip(p) === strip(await B.p()));
    await A.open('p/p1/let'); ok(`${n} the screen says so`, await A.pg.locator('[data-openten]').count() === 1 && /Nia Cole/.test(await A.text('[data-openten]')) && /Raj Shah/.test(await A.text('[data-openten]'))); ok(`${n} so does Home`, /Two tenancies from two phones/.test(await A.home()));
    await A.open('p/p1/let'); if (await A.pg.locator('[data-otuse]').count()) { await A.pg.click('[data-otuse]'); await A.until(async () => (await A.p()).tenancy.tenants === o.tenants); const q = await A.p(); ok(`${n} "Use this one instead" swaps them, losing neither`, q.tenancy.tenants === o.tenants && +q.tenancy.rent === m[o.tenants] && q.pastTen[0].tenants === p.tenancy.tenants && +q.pastTen[0].rent === m[p.tenancy.tenants], q); await settle(A, B); ok(`${n} and the other phone follows`, strip(await A.p()) === strip(await B.p())); }
    await B.done(n); await A.done(n);
  });
  // A made-up fortnight on two or three phones: notes, inspections and check-out lines about whoever lives there, End tenancy, a new tenant, and syncs, in an order that comes
  // from the seed. Every item says whose it is, so it can be looked for afterwards. A failure can be run again: SEEDS=7,8 ONLY=B3r node test/v61b.test.cjs
  const STEP = `(p, S, op, k, at) => { const T = p.tenancy, slot = S.tenSlot ? S.tenSlot(p) : undefined, who = T.tenants;
    if (op === 'insp' && who) { T.inspections = [...(T.inspections || []), { id: 'x' + k, notes: who }]; return ['"x' + k + '"', who]; }
    if (op === 'field' && who) { const f = ['email', 'notes', 'depKept'][k % 3]; T[f] = who + '#' + k + '.'; return [who + '#' + k + '.', who, 'field']; }
    if (op === 'out' && who && p.inv) { p.inv.out.items = { ...p.inv.out.items, ['z' + k]: { n: who } }; return ['"z' + k + '"', who]; }
    if (op === 'end' && who) { p.pastTen = [...(p.pastTen || []), { ...structuredClone(T), ...(slot ? { tenId: slot } : {}), id: 'e' + k, endedAt: at.slice(0, 10), inv: structuredClone(p.inv ?? null), snap: { photos: [], rooms: [] } }]; p.tenancy = { docs: {} }; p.inv = null; p.invFrom = at; return ['"tenants":"' + who + '"', who]; }
    if (op === 'new' && !who) { T.tenants = 'Tenant ' + 'ABCDEFGHJKLMNPQRSTUVWXYZ'[k % 24] + k; T.start = at.slice(0, 10); S.nameTen?.(p, {}); if (k % 2) p.inv = { date: '', rooms: {}, out: { date: '', items: {} } }; return ['"' + T.tenants + '"', T.tenants]; } }`;
  const OPS = [[.4, 'insp'], [.55, 'field'], [.65, 'out'], [.8, 'end'], [1, 'new']], P0 = LET({ tenancy: { tenants: 'Sam Obi', start: '2026-01-01', docs: { gsc: true } }, inv: { date: '2026-01-01', rooms: { r1: [{ id: 'i1', name: 'Walls', c: 'Good' }] }, out: { date: '', items: {} } } });
  const judge = `(p, items) => { const recs = [{ ...p.tenancy, inv: p.inv }, ...(p.pastTen || [])], bad = []; for (const [s, who, f] of items) { const at = recs.filter(r => JSON.stringify(r).includes(s)); if (at.some(r => r.tenants !== who)) bad.push(['on somebody else', s, who, at.map(r => r.tenants)]); else if (!at.length && f !== 'field') bad.push(['lost', s, who]); else if (at.length > 1) bad.push(['twice', s, who]); } return bad; }`;
  await part('B3m the merge itself, 400 seeds', async () => {
    const A = await app(), r = await A.run(`async ([p0, OPS], { S }) => { const { merge3, same } = S, c = x => structuredClone(x), step = ${STEP}, check = ${judge}, bad = [], turned = []; let ends = 0;
      for (let seed = 1; seed <= 400; seed++) { let s = seed * 7919, k = 0, t = Date.parse('2026-06-01'); const R = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }, order = p => { const q = c(p); delete q.updatedAt; for (const z of [q.tenancy, ...(q.pastTen || [])]) z.inspections?.sort((a, b) => a.id < b.id ? -1 : 1); return q; };
        const cloud = { d: c(p0), v: 0 }, P = Array.from({ length: seed % 3 ? 3 : 2 }, () => ({ l: c(p0), b: c(p0), v: 0 })), items = [];
        const sync = x => { if (cloud.v !== x.v) { const w = (x.l.updatedAt || 0) >= (cloud.d.updatedAt || 0), m = merge3(x.b, x.l, cloud.d, w); if (!same(order(m), order(merge3(x.b, cloud.d, x.l, !w)))) turned.push(seed); x.l = c(m); x.b = c(cloud.d); x.v = cloud.v; } if (!same(x.l, x.b)) { cloud.d = c(x.l); x.v = ++cloud.v; x.b = c(x.l); } };
        for (let i = 0; i < 40; i++) { const x = P[Math.floor(R() * P.length)], q = R(); if (R() < .25) { sync(x); continue; } const op = OPS.find(o => q < o[0])[1], at = new Date(t += 36e5 + 7).toISOString(), got = step(x.l, S, op, ++k, at); if (got) { items.push(got); x.l.updatedAt = t; if (op === 'end') ends++; } }
        for (let j = 0; j < 4; j++) for (const x of P) sync(x); if (!P.every(x => same(x.l, P[0].l))) bad.push([seed, 'not the same on every phone']); const w = check(P[0].l, items); if (w.length) bad.push([seed, ...w]); }
      return { bad: bad.slice(0, 5), n: bad.length, turned: turned.slice(0, 5), ends }; }`, [P0, OPS]);
    ok(`B3m all phones the same, nothing lost, nothing on somebody else (${r.ends} tenancies ended)`, !r.n && r.ends > 400, r); ok('B3m whichever side merges, the answer is the same', !r.turned.length, r.turned); await A.ctx.close();
  });
  for (const seed of (process.env.SEEDS || '1,2,3,4,5').split(',').map(Number)) await part(`B3r phones at random with a change of tenant, seed ${seed}`, async () => {
    let s = seed * 7919; const R = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }, pick = a => a[Math.floor(R() * a.length)], c = new Cloud(), P = []; for (const n of seed % 3 ? ['A', 'B', 'C'] : ['A', 'B']) P.push(await phone(c, n)); await P[0].put('properties', P0); for (const x of P) await x.signIn(); for (const x of P) await x.sync();
    let k = 0, cut = 0, ends = 0, t = Date.parse('2026-06-01'); const items = []; for (const x of P) await x.ctx.route(/supabase\.co/, r => { if (!x.flaky || R() >= .25) return r.fallback(); cut++; return R() < .5 ? c.answer({ request: () => r.request(), fulfill: () => r.abort('connectionreset'), abort: () => r.abort() }, x) : r.abort('connectionreset'); });
    for (let i = 0; i < 60; i++) { const x = pick(P); if (R() < .25) { x.flaky = R() < .5; await x.sync(); x.flaky = false; continue; } const q = R(), op = OPS.find(o => q < o[0])[1], at = new Date(t += 36e5 + 7).toISOString();
      const got = await x.run(`async ([op, k, at], { db, S }) => { const p = await db.get('properties', 'p1'), got = (${STEP})(p, S, op, k, at); if (got) await db.put('properties', p); return got || null; }`, [op, ++k, at]); if (got) { items.push(got); if (op === 'end') ends++; } }
    for (let j = 0; j < 4; j++) for (const x of P) await x.sync(true); const L = []; for (const x of P) L.push(await x.get('properties', 'p1')); const idle = []; for (const x of P) idle.push(await x.idle());
    ok(`B3r seed ${seed}: all ${P.length} phones the same, ${items.length} things typed, ${ends} tenancies ended, ${cut} requests cut`, L.every(p => strip(p) === strip(L[0])) && ends > 1, L); const w = eval(judge)(L[0], items); ok(`B3r seed ${seed}: nothing lost, nothing on somebody else`, !w.length, w);
    ok(`B3r seed ${seed}: nothing left to send, no errors`, idle.every(i => !i.error && !i.pending) && P.every(x => !x.errs.length), [idle, P.flatMap(x => x.errs)]); for (const x of P) await x.ctx.close();
  });
  await part('B3 opened and left alone', async () => {
    const A = await app(), p = LET({ tenancy: SAM(), pastTen: [{ id: 'e1', tenants: 'Old Tenant', start: '2024-01-01', endedAt: '2025-01-01', docs: {}, inv: null }] }); await A.put('properties', p); await A.put('rooms', room()); const raw = () => A.run(async (_, { db }) => JSON.stringify(await db.get('properties', 'p1'))), was = await raw();
    for (const t of ['', 'p/p1/let', 'p/p1/inventory', 'p/p1/checks', 'p/p1/print/inventory']) await A.open(t); ok('B3 a house opened with nothing touched is byte for byte what it was', await raw() === was, await raw()); await A.done('B3 left alone');
  });
  // ---------- B4: whose check-in photos are these? ----------
  await part('B4 the next tenant photographed before End tenancy', async () => {
    const A = await app(), pg = A.pg, seed = async () => { await A.run(async (_, { db }) => { if (await db.get('photos', 'new1')) await db.del('photos', 'new1'); }); await A.put('properties', LET({ tenancy: SAM(), pastTen: [], inv: undefined, invFrom: undefined })); await A.put('rooms', room()); await A.photo({ id: 'in1', propertyId: 'p1', roomId: 'r1', stage: 'after', created: day(-300) + 'T10:00:00.000Z' });
      await A.open('p/p1/inventory'); await A.set('[data-ih=date]', day(-300)); await A.openAll(); await pg.locator('[data-iall]').click(); await A.still(); await pg.click('#invlock'); await A.still(); await A.photo({ id: 'new1', propertyId: 'p1', roomId: 'r1', stage: 'after', prompt: 'Inventory' }); A.chosen.length = 0; };
    for (const who of ['new', 'old']) { await seed(); A.chooseAnswer = who; await A.end(); const p = await A.p(), o = p.pastTen[0], n = `B4 ${who}:`; ok(`${n} it is asked`, A.chosen.length === 1 && /Whose check-in photo/.test(A.chosen[0]), A.chosen); const held = o.snap.photos.map(x => x.id);
      ok(`${n} ${who === 'new' ? "not in Sam's record" : "in Sam's record"}`, held.includes('in1') && held.includes('new1') === (who === 'old'), held); await A.open('p/p1/inventory'); await A.openAll(); const im = await pg.locator('#tab [data-iph], #tab .invroom').first().innerText().catch(() => ''); ok(`${n} ${who === 'new' ? 'it is in the new check-in' : 'the new check-in starts empty'}`, /1 After photo/.test(im) === (who === 'new'), im.slice(0, 90));
      await A.open(`p/p1/print/inventory/${o.id}`); ok(`${n} ${who === 'new' ? "and not printed as Sam's" : "and printed as Sam's, added since"}`, await pg.locator('#invlate figure').count() === (who === 'old' ? 1 : 0)); }
    await seed(); await A.run(async (_, { db }) => db.del('photos', 'new1')); A.chosen.length = 0; await A.end(); ok('B4 not asked when there are none', !A.chosen.length, A.chosen); await A.done('B4');
  });
  // ---------- B5: a mistyped expiry ----------
  await part('B7 a tenant with an accent in their name', async () => {
    const cloud = new Cloud(), A = await app('A', { cloud }), B = await app('B', { cloud }), row = (id, name) => ({ id, name, date: '2026-12-01' });
    await A.put('properties', prop({ id: 'h1', address: '1 A St', tenancy: { tenants: 'José Núñez, Ann Lee, 王 芳', start: '2026-12-01', rtrs: [row('n-josé-núñez', 'José Núñez'), row('n-王-芳', '王 芳'), row('n-ann-lee', 'Ann Lee')] }, pastTen: [{ id: 'pt1', tenants: 'Zoë Hill', rtrs: [row('n-zoë-hill', 'Zoë Hill')] }] }));
    await A.signIn(); await A.sync(true); await B.signIn(); await B.sync(true); const b = await B.get('properties', 'h1'); ok('B7 the house reaches the other phone, every row with it', b?.tenancy.rtrs.map(x => x.name).join() === 'José Núñez,王 芳,Ann Lee' && b.pastTen[0].rtrs.length === 1, b);
    ok('B7 their ids are safe and their own, and a plain one is as it was', b?.tenancy.rtrs.every(x => /^[\w-]+$/.test(x.id)) && new Set(b?.tenancy.rtrs.map(x => x.id)).size === 3 && b?.tenancy.rtrs[2].id === 'n-ann-lee', b?.tenancy.rtrs);
    const set = async (X, name, how) => { await X.open('p/h1/let', '#rtrs'); await X.pg.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); await X.pg.locator('.rtrrow', { hasText: name }).locator('[data-rf=ends]').fill(how); await X.pg.locator('.rtrrow', { hasText: name }).locator('[data-rf=ends]').blur(); for (let i = 0; i < 100 && !(await X.get('properties', 'h1')).tenancy.rtrs.some(x => x.ends === how); i++) await nap(50); };
    await set(B, 'José', '2027-08-01'); await set(A, 'Ann', '2027-09-01'); for (const X of [B, A, B, A]) await X.sync(); const [x, y] = [(await A.get('properties', 'h1')).tenancy.rtrs, (await B.get('properties', 'h1')).tenancy.rtrs];
    ok('B7 both phones change a row: one row each, the same on both', x.length === 3 && JSON.stringify(x) === JSON.stringify(y) && x.find(r => /José/.test(r.name)).ends === '2027-08-01' && x.find(r => r.name === 'Ann Lee').ends === '2027-09-01', [x, y]); ok('B7 no page errors', !A.errs.length && !B.errs.length, [A.errs, B.errs]); await A.ctx.close(); await B.ctx.close();
  });
  await part('B5 a gas certificate that "expires" in 2031', async () => {
    const A = await app(), pg = A.pg, C = v => ({ ...CERTS, gsc: { s: 'done', ...v } }), D = day(-340), due = (() => { const d = new Date(D + 'T12:00:00'); d.setFullYear(d.getFullYear() + 1); return `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`; })();
    await A.put('properties', LET({ tenancy: SAM(), compliance: C({ date: D, expiry: '2031-10-26' }) })); const was = can(await A.p()), h = await A.home(); ok('B5 the reminder goes by the certificate\'s own year, on Home', /gas/i.test(h) && uk(due).test(h), [h, due]);
    await A.open('p/p1/checks/certs'); await A.openAll(); const q = pg.locator('[data-expask=gsc]'); ok('B5 it is asked about', await q.count() === 1); ok('B5 looking changes nothing', can(await A.p()) === was); if (await q.count()) { await q.locator('[data-expok]').click(); await A.until(async () => (await A.p()).compliance.gsc.expOk); await A.still(); ok('B5 confirmed: it goes, and the date typed stands', await q.count() === 0 && (await A.p()).compliance.gsc.expiry === '2031-10-26' && !/gas safety/i.test(await A.home()), await A.home()); }
    const until = (() => { const d = new Date(due + 'T12:00:00'); d.setMonth(d.getMonth() + 1); return `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`; })(); await A.put('properties', LET({ compliance: C({ date: D, expiry: until }) })); await A.open('p/p1/checks/certs'); await A.openAll(); ok('B5 a gas certificate renewed up to two months early is not asked about', await pg.locator('[data-expask]').count() === 0 && uk(until).test(await A.all$('#tab')), until); await A.done('B5');
  });
  // ---------- B6: a damaged download ----------
  await part('B6 a damaged or empty file in the cloud', async () => {
    const c = new Cloud(), A = await app('A', { cloud: c }), has = (X, id) => X.run(async (id, { db }) => { const x = await db.get('photos', id); return x?.blob ? x.blob.size : 0; }, id); await A.put('properties', prop()); await A.put('rooms', room()); for (const id of ['a1', 'a2', 'a3']) await A.photo({ id, propertyId: 'p1', roomId: 'r1' }); await A.signIn(); await A.sync();
    const good = new Map(['a1', 'a2'].map(i => [i, c.files.get(`u-dan/${i}.jpg`)])), size = await has(A, 'a1'); c.files.set('u-dan/a1.jpg', Buffer.from('not a picture')); c.files.set('u-dan/a2.jpg', Buffer.alloc(0)); const B = await app('B', { cloud: c }); await B.signIn(); const r = await B.sync(true);
    ok('B6 neither is kept as the photo, both are listed to try again', !await has(B, 'a1') && !await has(B, 'a2') && await has(B, 'a3') > 100 && r.missing === 2, [await has(B, 'a1'), await has(B, 'a2'), r]); await A.sync(true); ok('B6 the good copies on the first phone are not written over', await has(A, 'a1') === size && size > 100);
    for (const [i, f] of good) c.files.set(`u-dan/${i}.jpg`, f); const r2 = await B.sync(true); ok('B6 mended in the cloud: they arrive', r2.missing === 0 && await has(B, 'a1') > 100 && await has(B, 'a2') > 100, r2); await B.done('B6'); await A.done('B6');
  });
  await close(); console.log(`\n${checks - fails} of ${checks} passed in ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(fails ? 1 : 0);
})();

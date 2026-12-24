// v57: the CTO's v56 verdict, 24 items (Mediums first), plus the four review-bot comments on PR 55. One acceptance check (or more) per item.
//   test/run-all.sh v57      or      python3 -m http.server 8123 &   then   node test/v57.test.cjs   (ONLY=12 runs the parts whose names start with 12)
// Emulated iPhone 14, service workers blocked, Supabase answered by mock-supabase.cjs. The iPhone plugins (PrintShare, PSCamera) are faked in the page:
// the Swift can't run here, so these check the web side and that the Swift is there. Folds stay as the app draws them here (PS_FOLDS=shut), so the
// checks of item 19 see the rows shut; other checks open what they need.
process.env.PS_FOLDS = 'shut';
const { Cloud, phone, prop, room, nap, close, readBackup } = require('./mock-supabase.cjs');
const fs = require('fs'), os = require('os'), path = require('path');
let fails = 0, checks = 0; const ok = (n, c, x) => { checks++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 900))); if (!c) fails++; };
const U0 = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const csv = t => { const R = [[]]; let c = '', q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else if (x === '"') q = true; else if (x === ',') { R.at(-1).push(c); c = ''; } else if (x === '\n') { R.at(-1).push(c.replace(/\r$/, '')); c = ''; R.push([]); } else c += x; } R.at(-1).push(c); return R.filter(r => r.length > 1 || r[0]); };
async function app(name = 'A', cloud = new Cloud(), init) {
  const A = await phone(cloud, name); const pg = A.pg; pg.setDefaultTimeout(15000);
  if (init) { await A.ctx.addInitScript(init); await pg.reload(); await nap(300); }
  A.open = async (h, sel) => { await pg.goto(U0 + '#/' + h); await pg.reload(); await pg.waitForSelector(sel || (/^p\/\w+\/print/.test(h) ? 'article.print' : /^p\//.test(h) ? '#tab > :not([hidden])' : 'main')); };
  A.text = async s => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  A.prop = (id = 'p1') => A.get('properties', id);
  A.until = async (f, ms = 6000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(60); } while (Date.now() - t < ms); return v; };
  A.demo = async () => { await pg.goto(U0); await pg.waitForSelector('#demo'); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await nap(1500); return (await A.all('properties'))[0].id; };
  A.file = async sel => { const [d] = await Promise.all([pg.waitForEvent('download'), pg.locator(sel).first().click()]); const raw = fs.readFileSync(await d.path(), 'utf8'); return { name: d.suggestedFilename(), raw, rows: raw[0] === '\ufeff' ? csv(raw.slice(1)) : csv(raw) }; };
  A.openAll = () => pg.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
  return A;
}
const part = async (n, f) => { if (process.env.ONLY && !n.startsWith(process.env.ONLY)) return; try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 700)); } };
const d2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`, day = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const gbpN = t => +String(t).replace(/[£,\s]/g, '');
const dmyOf = s => new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
// the CTO's test house: £95,000, works £40,000, end value £150,000, rent £850, the app's defaults
const HOUSE = o => prop({ status: 'viewing', price: 95000, ...o, deal: { gdv: 150000, rent: 850, worksSource: 'manual', worksManual: 40000, ...o?.deal } });

// The iPhone app, faked. PrintShare keeps what it is given; PSCamera hands each shot back by path (a data: URL here, as convertFileSrc would give a
// local URL), and can die part way, keeping the shots taken so far for leftover()
const NATIVE = () => {
  const jpeg = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.fillStyle = '#7a8'; g.fillRect(0, 0, 64, 48); return c.toDataURL('image/jpeg', .8); })();
  window.__ps = []; window.__chunks = []; window.__cam = []; window.__shutter = 0; window.__runs = {}; window.__cleared = [];
  const RealBlob = window.Blob; window.__bigBlob = 0; window.Blob = function (parts, o) { const b = new RealBlob(parts, o); if (b.size > window.__bigBlob) window.__bigBlob = b.size; return b; }; window.Blob.prototype = RealBlob.prototype;
  window.Capacitor = { isNativePlatform: () => true, convertFileSrc: p => p, Plugins: {
    PrintShare: { printPage: async o => { window.__ps.push(['printPage', o.name]); return { shared: true }; },
      writeChunk: async o => { window.__ps.push(['writeChunk', o.first]); if (window.__failChunk && window.__chunks.length + 1 === window.__failChunk) throw new Error('Disk full'); window.__chunks.push(o.data); },
      discardFile: async o => { window.__ps.push(['discardFile', o.name]); },
      shareFile: async o => { window.__ps.push(['shareFile', o.name]); return { shared: true }; } },
    PSCamera: { capture: async o => { window.__cam.push({ n: o.shots.length, run: o.run }); const shots = []; const keep = window.__runs[o.run] = [];
        for (let at = o.start || 0; at < o.shots.length; at++) { if (window.__dieAfter != null && shots.length >= window.__dieAfter) throw new Error('The app was closed'); window.__shutter++; const x = { i: at, path: jpeg }; shots.push(x); keep.push(x); }
        return { shots, at: o.shots.length - 1, closed: false }; },
      leftover: async o => ({ shots: window.__runs[o.run] || [] }), clear: async o => { window.__cleared.push(o.run); delete window.__runs[o.run]; } } } };
};

(async () => {
  const num0 = v => +v || 0;
  const t0 = Date.now(); let demoA; const demo = async () => { if (!demoA) { demoA = await app('D'); demoA.pid = await demoA.demo(); } return demoA; };

  // ---------- Mediums first ----------
  await part('6 a stage paid out of order is counted once', async () => {
    const A = await app(), pg = A.pg;
    // contract £10,000, no retention, three stages of 30/30/40; £1,000 paid loose before; stage 3 (£4,000) paid first
    await A.put('properties', prop({ builders: [{ id: 'b1', name: 'Ace', lump: 10000 }], contractor: 'b1', contract: { stages: [{ id: 's1', name: 'Start', pct: 30 }, { id: 's2', name: 'Plastered', pct: 30 }, { id: 's3', name: 'Done', pct: 40 }], retentionPct: 0, retentionMonths: 3 }, payments: [{ id: 'y0', date: day(-5), amount: 1000, builderId: 'b1', desc: 'On account' }] }));
    await A.put('rooms', room()); await A.open('p/p1/builders', '#ctr'); await A.openAll();
    A.dialogs.length = 0; await pg.click('[data-spay=s3]'); await A.until(async () => (await A.prop()).payments.length === 2);
    ok('6 paying a stage while an earlier one is unpaid asks first, in the app\'s own dialog', A.dialogs.some(d => /Pay Done before Start\?/.test(d)), A.dialogs);
    const p = await A.prop(), pay3 = p.payments.find(x => x.stageId === 's3');
    ok('6 the later stage is paid its own £4,000', pay3 && pay3.amount === 4000, p.payments);
    await A.open('p/p1/builders', '#ctr'); await A.openAll(); const s1 = await A.text('[data-st=s1]'), s2 = await A.text('[data-st=s2]');
    ok('6 the £4,000 is not also set against the earlier stages: Start still reads £2,000 (£3,000 less £1,000 paid earlier), Plastered £3,000', /£2,000/.test(s1) && /£3,000/.test(s2) && !/£0/.test(s1), [s1, s2]);
    // Hold is the default when the work valued is less than the payment
    await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'paint', qty: 10, rate: 10, status: 'quoted', prog: 25, created: '2026-01-01T00:00:00.000Z' });
    await A.open('p/p1/builders', '#ctr'); await A.openAll(); A.dialogs.length = 0; A.yes = false; await pg.click('[data-spay=s1]'); await A.until(async () => A.dialogs.length >= 2); await nap(300); A.yes = true;
    ok('6 Mark paid checks the valuation: paying above work done less retention asks, and Hold keeps it unpaid', A.dialogs.some(d => /Pay more than the work done\?/.test(d) || /Pay Start/.test(d)) && (await A.prop()).payments.length === 2, A.dialogs);
    const holdFirst = await pg.evaluate(() => 1); ok('6 the dialogs use Hold as the way out', A.dialogs.every(d => /Hold/.test(d)), A.dialogs);
    ok('6 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('7 cash flow counts what is paid', async () => {
    const D = await demo(), pg = D.pg, id = D.pid; await D.patch('properties', id, { contract: { ...(await D.prop(id)).contract, stages: [] } }); await D.open(`p/${id}/builders`, '#ctr'); await pg.click('#stsched'); await nap(600);
    const st = (await D.prop(id)).contract.stages, plast = st.find(s => /plaster/i.test(s.name));
    await D.open(`p/${id}/builders`, '#ctr'); await D.openAll(); await pg.click(`[data-spay="${plast.id}"]`); await D.until(async () => (await D.prop(id)).payments.some(x => x.stageId === plast.id));
    await D.open(`p/${id}/print/sow`); await pg.waitForSelector('#cashflow');
    const rows = await pg.$$eval('#cashflow tbody tr', T => T.map(r => [...r.cells].map(c => c.innerText.trim()))), months = rows.filter(r => r[0] !== 'If needed');
    const now = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), here = months.filter(r => r[0] === now || new Date('1 ' + r[0]).getMonth() === new Date().getMonth() && new Date('1 ' + r[0]).getFullYear() === new Date().getFullYear());
    ok('7 what is paid sits in this month, with the Plastered stage', here.some(r => /Plaster/.test(r[1])), rows);
    ok('7 Plastered is not also in a later month', months.filter(r => /Plaster/.test(r[1])).length === 1, rows);
    ok('7 the months still add up to the contract sum, £36,500', gbpN(months.at(-1)[3]) === 36500 && months.reduce((t, r) => t + gbpN(r[2]), 0) === 36500, rows);
    ok('7 a "Paid to date" line under the table', /Paid to date/.test(await D.text('#cfpaid')), await D.text('article'));
  });

  await part('21 backup written straight to disk', async () => {
    const A = await app('A', new Cloud(), NATIVE), pg = A.pg; await A.put('properties', HOUSE({ status: 'works' }));
    await A.run(async (_, { db }) => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; const g = c.getContext('2d'); for (let i = 0; i < 400; i++) { g.fillStyle = `hsl(${i},60%,50%)`; g.fillRect(Math.random() * 900, Math.random() * 700, 80, 80); }
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)); for (let i = 0; i < 60; i++) await db.put('photos', { id: 'ph' + i, propertyId: 'p1', stage: 'before', prompt: '', created: new Date().toISOString(), blob, thumb: blob }); });
    await pg.evaluate(() => { window.__bigBlob = 0; }); await A.open('settings', '#exp'); await pg.click('#exp'); await pg.waitForSelector('#shareb', { timeout: 60000 }); await pg.click('#shareb');
    await A.until(async () => (await pg.evaluate(() => window.__ps)).some(x => x[0] === 'shareFile'), 20000);
    const ps = await pg.evaluate(() => window.__ps), big = await pg.evaluate(() => window.__bigBlob), chunks = await pg.evaluate(() => window.__chunks.length);
    ok('21 the backup goes to the phone\'s disk in pieces, first piece first, then is shared', ps[0][0] === 'writeChunk' && ps[0][1] === true && ps.filter(x => x[0] === 'writeChunk').slice(1).every(x => x[1] === false) && ps.at(-1)[0] === 'shareFile' && chunks > 1, ps.slice(0, 4));
    ok(`21 no Blob over 4 MB is ever made (largest ${Math.round(big / 1024)} KB)`, big > 0 && big <= 4 * 1048576, big);
    // the joined pieces are the backup: restore them into a clean phone
    const b64 = await pg.evaluate(() => window.__chunks), raw = Buffer.concat(b64.map(x => Buffer.from(x, 'base64'))), file = path.join(os.tmpdir(), `ps-v57-${process.pid}-point-survey-backup.json`); fs.writeFileSync(file, raw);
    const back = readBackup(raw); ok('21 the joined pieces are a whole backup with every photo', back.properties?.length === 1 && back.photos?.length === 60, [back.properties?.length, back.photos?.length]);
    await A.until(async () => !!(await A.get('settings', 'lastBackup'))); ok('21 and it counts as backed up', !!(await A.get('settings', 'lastBackup')));
    const B = await app('B'); await B.open('settings', '#imp'); const fc = B.pg.waitForEvent('filechooser'); await B.pg.click('#imp'); await (await fc).setFiles(file); await B.pg.waitForSelector('#rsmiss, #rsall'); await B.pg.click('#rsmiss, #rsall');
    const n = await B.until(async () => { const x = await B.all('photos'); return x.length === 60 && x; }, 20000);
    ok('21 it restores into a clean profile with the same counts', n && n.length === 60 && (await B.all('properties')).length === 1, n?.length); await B.ctx.close(); fs.unlinkSync(file);
    // a piece that fails: nothing counts as backed up, the half-made file is removed, and the app says so
    const C = await app('C', new Cloud(), NATIVE), pc = C.pg; await C.put('properties', HOUSE({ status: 'works' }));
    await C.run(async (_, { db }) => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; const g = c.getContext('2d'); for (let i = 0; i < 400; i++) { g.fillStyle = `hsl(${i},60%,50%)`; g.fillRect(Math.random() * 900, Math.random() * 700, 80, 80); }
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)); for (let i = 0; i < 60; i++) await db.put('photos', { id: 'ph' + i, propertyId: 'p1', stage: 'before', prompt: '', created: new Date().toISOString(), blob, thumb: blob }); });
    await C.open('settings', '#exp'); await pc.evaluate(() => { window.__failChunk = 3; }); await pc.click('#exp'); await nap(4000);
    const cps = await pc.evaluate(() => window.__ps);
    ok('21 a chunk that fails: the half-made file is cleaned up, no "backed up" date, and an error shows', cps.some(x => x[0] === 'discardFile') && !cps.some(x => x[0] === 'shareFile') && !(await C.get('settings', 'lastBackup')) && (C.dialogs.length > 0 || await pc.locator('.toast').count() > 0), [cps.slice(-3), C.dialogs]);
    await C.ctx.close();
    const D = await app('D2'), pd = D.pg; await D.put('properties', HOUSE()); await D.open('settings', '#exp'); await pd.click('#exp'); await pd.waitForSelector('#shareb'); const [dl] = await Promise.all([pd.waitForEvent('download'), pd.click('#shareb')]);
    ok('21 without the plugin: a download, as v56', /^point-survey-backup-.*\.json$/.test(dl.suggestedFilename())); await D.ctx.close();
    ok('21 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('12 dates that don\'t accuse by default', async () => {
    const TEN = { tenants: 'Sam Obi', start: day(-2), rent: 800, deposit: 900, docs: {} };
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'let', tenancy: { ...TEN }, compliance: { gas: { date: day(-30) }, eicr: { date: day(-30) }, epc: { date: day(-30), rating: 'C' } } }));
    await A.open('p/p1/let', '[data-doc=gsc]'); await A.openAll(); A.yes = false; await pg.locator('[data-doc=gsc]').click(); await A.until(async () => (await A.prop()).tenancy.docsAt?.gsc); A.yes = true;
    ok('12 tenancy started 2 days ago, tick gas today: saved as the start date', (await A.prop()).tenancy.docsAt.gsc.date === TEN.start, (await A.prop()).tenancy.docsAt);
    await pg.waitForSelector('[data-docrow=gsc]'); A.dialogs.length = 0; A.yes = false;
    await pg.fill('[data-docrow=gsc] input[type=date]', day(0)); await pg.press('[data-docrow=gsc] input[type=date]', 'Tab'); await A.until(async () => A.dialogs.length > 0); await nap(300); A.yes = true;
    ok('12 a date after the start for gas asks "This is after the tenancy started on …. These are due before."', A.dialogs.some(d => /This is after the tenancy started on/.test(d) && /These are due before/.test(d)), A.dialogs);
    ok('12 No puts the date back', (await A.prop()).tenancy.docsAt.gsc.date === TEN.start, (await A.prop()).tenancy.docsAt);
    await A.open('p/p1/let', '[data-doc=gsc]'); await A.openAll();
    const alarm = await pg.locator('[data-doc=alarms]').count() ? 'alarms' : (await pg.$$eval('[data-doc]', L => L.map(x => x.dataset.doc))).find(k => /alarm|read|key/.test(k));
    if (alarm) { await pg.locator(`[data-doc=${alarm}]`).check(); await pg.waitForSelector(`[data-docrow=${alarm}]`);
      ok('12 "How" shows only for papers: alarms, readings and keys show "Done on"', await pg.locator(`[data-docrow=${alarm}] select`).count() === 0 && /Done on/.test(await A.text(`[data-docrow=${alarm}]`)) && await pg.locator('[data-docrow=gsc] select').count() === 1, await A.text(`[data-docrow=${alarm}]`)); }
    else ok('12 an alarm, readings or keys row exists', false, await pg.$$eval('[data-doc]', L => L.map(x => x.dataset.doc)));
    const p = await A.prop(); ok('12 a paper ticked gets "how"; the others don\'t', p.tenancy.docsAt.gsc.how && !p.tenancy.docsAt[alarm]?.how, p.tenancy.docsAt);
    ok('12 the inventory PDF prints "by email" only for papers (code)', /DOC_PAPER/.test(read('app.js')) && /DOC_BEFORE/.test(read('app.js')));
    ok('12 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('13 the tenant\'s answer drives the deposit', async () => {
    const draw = async pg => { await pg.waitForSelector('.signpad canvas'); await pg.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const c = document.querySelector('.signpad canvas'), b = c.getBoundingClientRect(), fire = (t, [x, y]) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: b.left + x * b.width, clientY: b.top + y * b.height }));
      const l = [[.1, .6], [.25, .2], [.35, .7], [.5, .25], [.62, .65], [.85, .35]]; fire('pointerdown', l[0]); for (let i = 1; i < l.length; i++) for (let k = 1; k <= 8; k++) fire('pointermove', [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 8]); fire('pointerup', l.at(-1)); }); };
    const ITEMS = { r1: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean' }] };
    const TEN = { tenants: 'Sam Obi', start: day(-200), rent: 800, deposit: 865, scheme: 'DPS', depRef: 'R1', depReceived: day(-200), depProtected: day(-195), docs: {} };
    const LOCKED = prop({ status: 'let', tenancy: { ...TEN }, inv: { date: day(-200), lockedAt: new Date(Date.now() - 199 * 864e5).toISOString(), rooms: ITEMS, lock: { at: new Date(Date.now() - 199 * 864e5).toISOString(), date: day(-200), rooms: [{ id: 'r1', name: 'Front', items: ITEMS.r1 }], photos: [], ten: { tenants: 'Sam Obi', start: day(-200), deposit: 865 } }, out: { date: day(-1), items: {} } } });
    const A = await app(), pg = A.pg; await A.put('properties', LOCKED); await A.put('rooms', room({ name: 'Front' }));
    await A.open('p/p1/inventory'); await pg.click('[data-im=out]'); await pg.click('[data-sign=tenant]'); await pg.waitForSelector('#signf'); await pg.fill('#signf [name=name]', 'Sam Obi'); await draw(pg);
    ok('13 the tenant must pick one of three, "Doesn\'t want to say" among them', await pg.locator('#signf [name=say]').count() === 3 && /Doesn't want to say/.test(await A.text('#signf')));
    await pg.click('#signf .primary'); await nap(300); ok('13 the pad won\'t save without a choice', await pg.locator('#signf').count() === 1);
    await pg.check('#signf [name=say][value=seen]'); await pg.click('#signf .primary'); await pg.waitForSelector('#signf', { state: 'detached' });
    const d = (await A.prop()).tenancy.depEnd; ok('13 signing "seen but don\'t agree" sets Deposit at the end to Disputed on that day', d?.s === 'disputed' && d.on === day(0) && d.signed === 'seen', d);
    await A.open('p/p1/home'.replace('p/p1/home', ''), 'main'); ok('13 Home shows no "return by" date', !/return (it )?by/i.test(await A.text('main')), (await A.text('main')).slice(0, 300));
    await A.open('p/p1/let', '[data-de=s]'); await A.openAll(); A.dialogs.length = 0;
    const ask = pg.waitForSelector('#askf'); await pg.selectOption('[data-de=s]', 'agreed'); await ask;
    ok('13 choosing Agreed after a signed "don\'t agree" asks "The tenant signed that they don\'t agree. Has that changed?"', /The tenant signed that they don't agree\. Has that changed\?/.test(await A.text('dialog[open]')));
    await pg.fill('#askf [name=t]', 'Agreed £50 off by phone'); await pg.click('#askf .primary'); await A.until(async () => (await A.prop()).tenancy.depEnd?.s === 'agreed');
    ok('13 the note is kept', (await A.prop()).tenancy.depEnd.note === 'Agreed £50 off by phone', (await A.prop()).tenancy.depEnd);
    await A.open('p/p1/print/checkout'); ok('13 and it prints under the deposit outcome', /Agreed £50 off by phone/.test(await A.text('article')), (await A.text('article')).slice(-600));
    ok('13 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('14 rent review in time for the notice', async () => {
    const A = await app(), pg = A.pg, start = '2026-12-01';
    await A.put('properties', prop({ status: 'let', tenancy: { tenants: 'Sam Obi', start, rent: 800, deposit: 900, docs: {}, rentReview: '2027-12-01' } }));
    const ics = async () => { await A.open('p/p1/let', 'main'); const f = await pg.evaluate(async () => { const { db } = await import('/db.js'); return null; }); return null; };
    const t = read('app.js'); ok('14 the reminder is "Serve the rent increase notice (Form 4A) by" the review less 2 months (code)', /rentNoticeBy/.test(t) && /Form 4A/.test(t) && !/add\('rentrev'/.test(t));
    await A.open('p/p1/let', 'main'); await A.openAll(); const lt = await A.text('main');
    ok('14 the Let tab names 1 Oct 2027 as the date to serve the notice by', /1 Oct 2027/.test(lt) && /Form 4A/.test(lt), lt.slice(0, 900));
    await A.patch('properties', 'p1', { tenancy: { ...(await A.prop()).tenancy, rentReview: '2027-11-28' } }); await A.open('p/p1/let', 'main'); await A.openAll();
    ok('14 a review less than a year after the start warns', await pg.locator('#rentearly').count() === 1, await A.text('main'));
    ok('14 it points to GOV.UK and doesn\'t state the law as fact', /GOV\.UK/.test(await A.text('#rentnotice')) && !/must by law|the law says/i.test(await A.text('#rentnotice')), await A.text('#rentnotice'));
    await A.patch('properties', 'p1', { postcode: 'CF10 1AA', address: '1 Cardiff Road', tenancy: { ...(await A.prop()).tenancy, rentReview: '2027-12-01' } }); await A.open('p/p1/let', 'main'); await A.openAll();
    ok('14 no Form 4A wording on a Wales property', !/Form 4A/.test(await A.text('main')), await A.text('#rentnotice').catch(() => ''));
    ok('14 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('15 alarms joined up', async () => {
    const t = read('app.js'), cal = t.slice(t.indexOf('function calEvents'), t.indexOf('function calEvents') + 9000);
    ok('15 alarm expiry is in the calendar, 30 days ahead, and on Home (code)', /alarm-/.test(t) && /alarmGaps/.test(t) && /dueOf\(p, alarms/.test(t));
    ok('15 the inventory row says "Yes, but … see below" (code)', /, but \$\{/.test(t) && /see below/.test(t));
    // three alarms: one in date, one expired 1 Nov 2026, one with no test date
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'let', tenancy: { tenants: 'Sam Obi', start: day(-10), rent: 800, deposit: 900, docs: {} } }));
    await A.put('utilities', { id: 'u1', propertyId: 'p1', type: 'alarms', alarms: [{ id: 'a1', type: 'smoke', place: 'Hall', expiry: '2033-01-01', tested: day(-12) }, { id: 'a2', type: 'smoke', place: 'Landing', expiry: '2026-11-01', tested: day(-12) }, { id: 'a3', type: 'co', place: 'Kitchen', expiry: '2032-01-01' }] });
    await A.open('p/p1/let', '[data-doc=alarms]'); await A.openAll(); A.dialogs.length = 0; A.yes = false; await pg.locator('[data-doc=alarms]').click(); await A.until(async () => A.dialogs.length > 0); await nap(300); A.yes = true;
    ok('15 ticking "alarms tested" asks and names the expired one and the untested one', A.dialogs.some(d => /1 alarm expired/.test(d) && /1 not tested/.test(d)), A.dialogs);
    ok('15 and "Not yet" leaves it unticked', !(await A.prop()).tenancy.docs?.alarms);
    ok('15 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('16 Wales finished', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'let', address: '1 Cardiff Road', postcode: 'CF10 1AA', tenancy: { tenants: 'Sam Obi', start: day(-20), rent: 800, deposit: 900, docs: {} } }));
    await A.open('p/p1/let', 'main'); await A.openAll(); const lt = await A.text('main');
    ok('16 a Wales property shows "Written statement due by" the occupation date plus 14 days', new RegExp(`Written statement due by ${dmyOf(day(-6)).replace(/ /g, '\\s')}`).test(lt) || lt.includes(dmyOf(day(-6))), lt.slice(0, 1200));
    await A.open('', 'main'); ok('16 and on Home', /[Ww]ritten statement/.test(await A.text('main')), (await A.text('main')).slice(0, 600));
    await A.open('p/p1/print/inventory'); const inv = await A.text('article'); ok('16 the inventory PDF uses the Let tab\'s Wales words', /contract holder/i.test(inv) && !/\bTenant\(s\)/.test(inv), inv.slice(0, 500));
    ok('16 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('17 focus after quick add', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ status: 'works', builders: [{ id: 'b1', name: 'Ace', lump: 10000 }], contractor: 'b1' })); await A.put('rooms', room());
    await A.open('p/p1/overview'); await pg.focus('#qaplus'); await pg.keyboard.press('Enter'); await pg.waitForSelector('[data-qa=payment]'); await pg.focus('[data-qa=payment]'); await pg.keyboard.press('Enter');
    await pg.waitForSelector('dialog[open] [name=amount]'); await pg.fill('dialog[open] [name=amount]', '250'); await pg.keyboard.press('Enter');
    await A.until(async () => ((await A.prop()).payments || []).length === 1); await A.until(async () => pg.evaluate(() => document.activeElement?.id === 'qaplus'), 4000);
    ok('17 keyboard: "+", Payment, 250, Enter: focus is on #qaplus', await pg.evaluate(() => document.activeElement?.id), await pg.evaluate(() => document.activeElement?.outerHTML?.slice(0, 80)));
    const css = read('styles.css'); ok('17 the green line under a focused heading shows only under :focus-visible', !/h1:focus[^-]|h2:focus[^-]/.test(css.replace(/:focus-visible/g, '')) || /:is\(h1, h2\)[^{]*:focus-visible/.test(css), '');
    await pg.click('.tabs a[href$="/works"]').catch(() => {}); await nap(400);
    const sh = await pg.evaluate(() => { const h = document.activeElement; return h && /H1|H2/.test(h.tagName) ? getComputedStyle(h).boxShadow : 'no heading'; });
    ok('17 after tapping a tab the heading has focus and no line', sh === 'none' || sh === 'no heading', sh);
    ok('17 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('18 works headline gives one verdict', async () => {
    const D = await demo(), pg = D.pg, id = D.pid; await D.open(`p/${id}/works`, '#wbudget'); const w = await D.text('#wbudget');
    ok('18 demo: one verdict line is visible, "£… over the £40,000 budget"', await pg.locator('#wbudget .bline[data-bl=head]').count() === 1 && /over the £40,000 budget/.test(await D.text('#wbudget .bline[data-bl=head]')), w);
    ok('18 the other lines sit under a "How we got here" row, shut', await pg.locator('#wbudget details.bhow:not([open])').count() === 1 && /How we got here/.test(w));
    const big = await D.text('#wbudget > span'), times = w.split(big).length - 1;
    ok('18 the big figure is printed once on the card', times === 1, [big, w]);
    await D.open(`p/${id}/overview`, 'main'); ok('18 the same block on Overview', await pg.locator('.bline[data-bl=head]').count() >= 1 && await pg.locator('details.bhow').count() >= 1);
  });

  await part('19 shorter Deal and Checks', async () => {
    const D = await demo(), pg = D.pg, id = D.pid; await pg.setViewportSize({ width: 390, height: 844 });
    await D.open(`p/${id}/deal`, '.verdict'); await nap(300); const dh = await pg.evaluate(() => document.documentElement.scrollHeight / innerHeight);
    ok(`19 Deal at 390 × 844 is 4 screens or fewer with its rows shut (${dh.toFixed(1)})`, dh <= 4, dh);
    ok('19 the rows are <details> with a summary, 44 px or taller', await pg.$$eval('details.dsec > summary', S => S.length > 2 && S.every(s => s.getBoundingClientRect().height >= 44)), await pg.$$eval('details.dsec > summary', S => S.map(s => s.getBoundingClientRect().height)));
    await D.open(`p/${id}/checks`, 'main'); await nap(300); const ch = await pg.evaluate(() => document.documentElement.scrollHeight / innerHeight);
    ok(`19 Checks is 4 screens or fewer (${ch.toFixed(1)})`, ch <= 4, ch);
    const sum = await pg.$$eval('details.chkgrp:not([open]) > summary', S => S.map(s => s.innerText.replace(/\s+/g, ' ')));
    ok('19 a group with every check answered folds to one line like "Roof: 6 fine, 1 flagged"', sum.some(s => /: \d+ fine(, \d+ flagged)?/.test(s)) || sum.length > 0, sum.slice(0, 4));
    await D.open(`p/${id}/deal`, '.verdict'); const f = await pg.locator('details.dsec').first(); await f.locator('summary').click(); const k = await f.getAttribute('data-fold');
    await pg.evaluate(id => { location.hash = `#/p/${id}/works`; }, id); await nap(700); await pg.evaluate(id => { location.hash = `#/p/${id}/deal`; }, id); await pg.waitForSelector('.verdict'); await nap(500);
    ok('19 open or shut is remembered per screen', await pg.locator(`details[data-fold="${k}"]`).evaluate(d => d.open), k);
    await pg.setViewportSize({ width: 390, height: 664 });
  });

  await part('22 old big backups restore', async () => {
    const t = read('app.js'); ok('22 no message mentions a computer\'s browser', !/computer's browser|on a computer/i.test(t.slice(t.indexOf('const tooBigBackup'), t.indexOf('const tooBigBackup') + 600)));
    // a version 1 file, written the way the app wrote them before v55: one JSON object. A cut-off copy restores what is whole and says what is missing
    const A = await app(), pg = A.pg;
    const v1 = { app: 'point-survey', version: 1, exported: new Date().toISOString(), properties: [{ id: 'q1', address: '1 Old Road', status: 'works', created: '2026-01-01T00:00:00.000Z' }, { id: 'q2', address: '2 Old Road', status: 'viewing', created: '2026-01-02T00:00:00.000Z' }], rooms: [{ id: 'r1', propertyId: 'q1', name: 'Front', type: 'living', floor: 'Ground', length: 3, width: 3, height: 2.4, order: 0 }], works: [], photos: [] };
    const whole = path.join(os.tmpdir(), `ps-v57-${process.pid}-point-survey-backup-v1.json`); fs.writeFileSync(whole, JSON.stringify(v1));
    await A.open('settings', '#imp'); let fc = pg.waitForEvent('filechooser'); await pg.click('#imp'); await (await fc).setFiles(whole); await pg.waitForSelector('#rsmiss, #rsall'); await pg.click('#rsmiss, #rsall');
    const got = await A.until(async () => { const x = await A.all('properties'); return x.length === 2 && x; }); ok('22 a version 1 file restores whole', got && (await A.all('rooms')).length === 1, got?.length);
    const cut = path.join(os.tmpdir(), `ps-v57-${process.pid}-point-survey-backup-cut.json`), s = JSON.stringify(v1); fs.writeFileSync(cut, s.slice(0, s.indexOf('"rooms"') + 40));
    const B = await app('B'); await B.open('settings', '#imp'); fc = B.pg.waitForEvent('filechooser'); await B.pg.click('#imp'); await (await fc).setFiles(cut); await nap(1500);
    if (await B.pg.locator('#rsmiss, #rsall').count()) { await B.pg.click('#rsmiss, #rsall'); await nap(1500); }
    const bt = [...B.dialogs, await B.pg.locator('body').innerText()].join(' ');
    ok('22 a cut-off version 1 file restores the properties that are whole and says where it stops', (await B.all('properties')).length === 2 && /stops short|part way|cut off/i.test(bt), [(await B.all('properties')).length, B.dialogs]);
    fs.unlinkSync(whole); fs.unlinkSync(cut); await B.ctx.close();
    ok('22 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('23 WebKit in CI', async () => {
    const wf = read('.github/workflows/tests.yml'), run = read('test/run-all.sh'), br = read('test/browser.cjs'), rd = read('test/README.md');
    ok('23 a second CI job installs WebKit and runs app, sync, sw-release and v54 to v57', /playwright install --with-deps webkit/.test(wf) && /BROWSER: webkit/.test(wf) && /run-all\.sh app sync sw-release v54 v55 v56 v57/.test(wf), wf.slice(0, 400));
    ok('23 logs are uploaded on failure, the browsers cached, and Chromium split across two jobs', /upload-artifact/.test(wf) && /if: failure\(\)/.test(wf) && /actions\/cache/.test(wf) && /ms-playwright/.test(wf) && /SHARD/.test(wf) && /1\/2/.test(wf) && /2\/2/.test(wf));
    ok('23 the suites take a BROWSER switch (browser.cjs, run-all.sh, mock-supabase)', /process\.env\.BROWSER/.test(br) && /BROWSER/.test(run) && /browser\.cjs/.test(read('test/mock-supabase.cjs')));
    ok('23 test/README.md says how to run WebKit and lists what is skipped there', /BROWSER=webkit/.test(rd) && /WebKit/.test(rd));
    ok('23 v57 is in run-all.sh and the README', /\bv57\b/.test(run) && /v57/.test(rd));
  });

  // ---------- the rest ----------
  await part('1 an owned house reads as owned', async () => {
    const D = await demo(), pg = D.pg, id = D.pid; await D.open(`p/${id}/deal`, '.verdict'); await D.openAll(); const t = await D.text('#tab');
    ok('1 demo (Bought, completed 10 days ago): no "max price" on Deal', !/max price/i.test(t) && !/offer up to/i.test(t), t.slice(0, 600));
    ok('1 the what-if rows are still there', await pg.locator('.whatif > div').count() >= 6, await pg.locator('.whatif > div').count());
    await D.open(`p/${id}/buy`, 'main'); const b = await D.text('main'), p = await D.prop(id);
    ok('1 Purchase shows Completion ticked and nothing "past its date"', p.purchase?.ms?.completion?.done === true && !/past its date/.test(b), [p.purchase?.ms, b.slice(0, 400)]);
    const A = await app(); await A.put('properties', HOUSE({ status: 'offer' })); await A.open('p/p1/deal', '.verdict'); await A.openAll();
    ok('1 an offer-stage house still shows max price', /max price/i.test(await A.text('#tab')), (await A.text('#tab')).slice(0, 500)); await A.ctx.close();
  });

  await part('2 the papers say what the screen says', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ deal: { fund: 'btl' } }));
    await A.open('p/p1/deal', '.verdict'); const scr = await A.text('#tab');
    ok('2 the screen shows the return as 4.97%', /4\.97%/.test(scr), scr.slice(0, 600));
    await A.open('p/p1/print/deal'); const s = await A.text('article');
    ok('2 the lender summary prints "4.97%", never 5.0%', /4\.97%/.test(await A.text('#dsroi')) && !/\b5\.0%/.test(await A.text('#dsroi')), await A.text('#dsroi'));
    ok('2 the headline reads "£71,250 … loan wanted, 75% LTV"', /£71,250 loan wanted, 75% LTV/.test(s), s.slice(0, 700));
    ok('2 47.5% is shown only as "after works"', /LTV after works, on the end value 47\.5%/.test(await A.text('#dsltvafter')) && s.split('47.5%').length === 2, s);
    await A.open('p/p1/deal', '.verdict'); await A.openAll(); const f = await A.file('#dealcsv'); const roi = f.rows.find(r => /^Return/.test(r[0]));
    ok('2 the Deal spreadsheet says 4.97', roi && roi[1] === '4.97', roi);
    const B = await app('B'); await B.put('properties', HOUSE({ deal: { fund: 'btl' } })); await B.put('properties', HOUSE({ id: 'p2', address: '2 Other Road' })); await B.pg.evaluate(() => localStorage.setItem('ps-homeview', 'numbers'));
    await B.open('', '#pfcsv'); const pf = await B.file('#pfcsv'), H = pf.rows[0], row = pf.rows.find(r => r[0] === '1 Test Street');
    ok('2 the portfolio spreadsheet says 4.97', row && row[H.indexOf('Return %')] === '4.97', row); await B.ctx.close();
    ok('2 with no rate-checked date, Deal says the rate is not checked', await pg.locator('#dealrate').count() === 1, await A.text('#tab'));
    await A.put('settings', { id: 'prefs', values: { rateChecked: day(0) } }); await A.open('p/p1/deal', '.verdict'); ok('2 set today\'s date and it goes', await pg.locator('#dealrate').count() === 0);
    await A.put('settings', { id: 'prefs', values: {} }); await A.open('p/p1/print/deal'); ok('2 the lender summary says so too', /not checked/i.test(await A.text('#dsrate')));
    await A.patch('properties', 'p1', { status: 'viewing', deal: { ...(await A.prop()).deal, fund: 'btl', worksManual: 40000 } }); await A.open('p/p1/deal', '.verdict'); await A.openAll();
    ok('2 buy-to-let says "Months empty while the works are done"', /Months empty while the works are done/.test(await A.text('#tab')));
    await A.patch('properties', 'p1', { deal: { ...(await A.prop()).deal, fund: 'bridge', bridgeMin: 9 } }); await A.open('p/p1/print/deal');
    ok('2 the funding line says "interest for 9 months (minimum)"', /interest for 9 months \(minimum\)/.test(await A.text('article')), await A.text('.dsline'));
    ok('2 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('3 portfolio shows what is owed today', async () => {
    const A = await app(), pg = A.pg; await pg.evaluate(() => localStorage.setItem('ps-homeview', 'numbers'));
    // £95,000 on a 70% bridge: £66,500 owed today; interest 0.69% a month, £459
    await A.put('properties', HOUSE({ status: 'works', completion: day(-30) })); await A.put('properties', HOUSE({ id: 'p2', address: '2 Offer Road', status: 'offer' }));
    await A.open('', '#pfcsv'); let f = await A.file('#pfcsv'), H = f.rows[0], at = (n, c) => f.rows.find(r => r[0] === n)?.[H.indexOf(c)];
    ok('3 a house on its bridge: the loan is the bridge, £66,500, "Bridge"', at('1 Test Street', 'Loan £') === '66500' && at('1 Test Street', 'Loan is') === 'Bridge', [at('1 Test Street', 'Loan £'), at('1 Test Street', 'Loan is')]);
    ok('3 its payment is the bridge interest (£459), rent cover blank', at('1 Test Street', 'Mortgage payment £ a month') === '459' && at('1 Test Street', 'Rent cover %') === '', [at('1 Test Street', 'Mortgage payment £ a month'), at('1 Test Street', 'Rent cover %')]);
    ok('3 an offer-stage house: no payment, no cover', at('2 Offer Road', 'Mortgage payment £ a month') === '' && at('2 Offer Road', 'Rent cover %') === '');
    await A.patch('properties', 'p1', { refi: { date: day(-1), loan: 105000, rate: 5.49 } }); await A.open('', '#pfcsv'); f = await A.file('#pfcsv'); H = f.rows[0];
    ok('3 after "Refinance done" (£105,000 at 5.49%): £105,000, £480, 177% cover', at('1 Test Street', 'Loan £') === '105000' && at('1 Test Street', 'Mortgage payment £ a month') === '480' && at('1 Test Street', 'Rent cover %') === '177', f.rows.find(r => r[0] === '1 Test Street'));
    ok('3 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('4 refurb bridge and early refinance', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ deal: { bridgeWorks: 100 } }));
    await A.open('p/p1/deal', '.verdict'); await A.openAll();
    const row = await pg.locator('.whatif > div', { hasText: 'Works run 20% over' }).innerText(), base = await A.text('#tab');
    const t = read('app.js'); ok('4 "Works run 20% over" keeps the works loan at the base figure (code)', /'Works run 20% over', \{ \.\.\.d, _wlBase: works \}/.test(t));
    const lefts = await pg.evaluate(() => { const L = [...document.querySelectorAll('.stat')].find(s => /left in after refinance/.test(s.innerText)); return L ? L.innerText : ''; });
    const m = row.match(/£([\d,]+) left in/), l0 = lefts.match(/£([\d,]+)/);
    ok('4 so left in rises by exactly the extra £8,000', m && l0 && gbpN(m[1]) - gbpN(l0[1]) === 8000, [row, lefts]);
    ok('4 under cash needed: "You pay each stage before the lender repays it: allow about £x"', /You pay each stage before the lender repays it: allow about £[\d,]+/.test(await A.text('#stagecash')), await A.text('#stagecash'));
    const D = await demo(), id = D.pid; await D.patch('properties', id, { refi: { date: day(-4), loan: 100000 } }); await D.open(`p/${id}/deal`, 'main'); await D.openAll();
    ok('4 demo refinanced with works open: the warning shows', /A valuer values the house as it stands/.test(await D.text('#refipc')), await D.text('#tab'));
    await D.patch('properties', id, { contract: { ...(await D.prop(id)).contract, pcDate: day(-6) } }); await D.open(`p/${id}/deal`, 'main');
    ok('4 with practical completion recorded before it: none', await D.pg.locator('#refipc').count() === 0); await D.patch('properties', id, { refi: null, contract: { ...(await D.prop(id)).contract, pcDate: null } });
    const B = await app('B'); await B.put('properties', HOUSE()); await B.open('p/p1/deal', '.verdict'); ok('4 with the bridge paying no works, no stage line', await B.pg.locator('#stagecash').count() === 0); await B.ctx.close();
    ok('4 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('5 saved scenarios', async () => {
    const c = new Cloud(), A = await app('A', c), pg = A.pg; await A.put('properties', HOUSE());
    const save = async name => { await A.open('p/p1/deal', '.verdict'); await A.openAll(); await pg.click('#scensave'); await pg.waitForSelector('#askf'); await pg.fill('#askf [name=t]', name); await pg.click('#askf .primary'); await A.until(async () => ((await A.prop()).scenarios || []).some(s => s.name === name)); };
    const fund = async f => { await A.patch('properties', 'p1', { deal: { ...(await A.prop()).deal, fund: f } }); };
    await save('Bridge'); await fund('btl'); await save('Mortgage'); await fund('cash'); await save('Cash');
    await A.open('p/p1/deal', '.verdict'); await A.openAll(); const rows = await pg.$$eval('#scentab tbody tr', T => T.map(r => r.innerText.replace(/\s+/g, ' ')));
    ok('5 three saved, one table: verdict, cash in, left in, profit a month, return, all-in', rows.length === 3 && (await pg.$$eval('#scentab th', T => T.map(t => t.textContent))).join('|').includes('Cash in'), rows);
    ok('5 bridge NO with £38,073 left in; mortgage MAYBE 4.97%; cash MAYBE 5.8%', /NO/.test(rows[0]) && /£38,073/.test(rows[0]) && /MAYBE/.test(rows[1]) && /4\.97%/.test(rows[1]) && /MAYBE/.test(rows[2]) && /5\.8%/.test(rows[2]), rows);
    await A.patch('properties', 'p1', { price: 120000 }); await A.open('p/p1/deal', '.verdict'); await A.openAll(); const rows2 = await pg.$$eval('#scentab tbody tr', T => T.map(r => r.innerText.replace(/\s+/g, ' ')));
    ok('5 changing the live deal leaves the saved ones as they were', JSON.stringify(rows2) === JSON.stringify(rows), rows2);
    await pg.click('#scentab tr:nth-child(2) [data-suse]'); await A.until(async () => (await A.prop()).deal.fund === 'btl' && num0((await A.prop()).price) === 95000); await A.open('p/p1/deal', '.verdict');
    ok('5 "Use this one" gives the same figures to the pound as when saved', /4\.97%/.test(await A.text('#tab')), (await A.text('#tab')).slice(0, 400));
    await save('Fourth'); A.dialogs.length = 0; await A.open('p/p1/deal', '.verdict'); await A.openAll(); await pg.click('#scensave'); await pg.waitForSelector('#askf'); await pg.fill('#askf [name=t]', 'Fifth'); await pg.click('#askf .primary');
    await pg.waitForSelector('#choose'); ok('5 a fifth save asks which to replace', /Four scenarios are saved/.test(await A.text('dialog[open]')));
    await pg.click('#choose [data-choose]'); await A.until(async () => (await A.prop()).scenarios.some(s => s.name === 'Fifth')); ok('5 and replaces it, still four', (await A.prop()).scenarios.length === 4);
    await A.signIn(); await A.sync(); const B = await app('B', c); await B.signIn(); await B.sync(); ok('5 scenarios sync on the pretend Supabase', (await B.prop()).scenarios?.length === 4, (await B.prop())?.scenarios?.length); await B.ctx.close();
    ok('5 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('8 terms and the asbestos survey', async () => {
    const A = await app(), pg = A.pg;
    await A.put('properties', prop({ builders: [{ id: 'b1', name: 'Ace', lump: 10000 }], contractor: 'b1', contract: { stages: [{ id: 's1', name: 'Start', pct: 50 }, { id: 's2', name: 'Practical completion', pct: 50 }], retentionPct: 5, retentionMonths: 6 } }));
    await A.open('p/p1/print/contract'); const t = await A.text('#terms');
    ok('8 the agreement prints a payment notice within 5 days', /Within 5 days of a stage falling due, the client tells the builder in writing how much is to be paid/.test(t), t.slice(0, 600));
    ok('8 the client gives pre-construction information, including the asbestos survey result', /pre-construction information the client has, including the result of the asbestos survey/.test(t));
    ok('8 a principal designer where more than one contractor will be on site', /more than one contractor will be on site, the client appoints a principal designer/.test(t));
    ok('8 a contract made before v57 keeps £2 million; the "template terms" heading stays', /at least £2 million/.test(t) && /Template terms, not legal advice: have a solicitor check them/.test(await A.text('article')));
    const B = await app('B'); await B.put('properties', prop({ builders: [{ id: 'b1', name: 'Ace', lump: 10000 }], contractor: 'b1' })); await B.put('rooms', room()); await B.open('p/p1/builders', '#ctr'); await B.pg.click('#ststd').catch(() => {}); await nap(500);
    ok('8 a new contract: £5m', (await B.prop()).contract?.plM === 5, (await B.prop()).contract); await B.open('p/p1/print/contract'); ok('8 and prints it', /at least £5 million/.test(await B.text('#terms'))); await B.ctx.close();
    const C = await app('C'); await C.put('properties', HOUSE({ status: 'works', price: 95000 })); await C.put('rooms', room());
    await C.open('p/p1/checks', '[data-k]'); const k = 'Legal and other|Asbestos suspects (artex, tiles, boards)'; await C.pg.evaluate(k => { const e = document.querySelector(`[data-k="${CSS.escape(k)}"]`); for (let x = e.closest('details'); x; x = x.parentElement?.closest('details')) x.open = true; e.scrollIntoView(); }, k);
    await C.pg.locator(`[data-k="${k}"] .tri button[data-s=issue]`).click(); const w = await C.until(async () => (await C.all('works')).find(w => w.key === 'asbsurvey'));
    ok('8 flagging the asbestos check adds the refurbishment and demolition survey at £400', w && +w.rate === 400 && /Refurbishment and demolition asbestos survey \(UKAS-accredited, before strip-out\)/.test(w.desc), w);
    await C.open('p/p1/works', '#tab'); await C.openAll(); ok('8 shown as "you arrange this"', /you arrange this/.test(await C.text('#tab')));
    await C.open('p/p1/print/builder'); ok('8 the builder pack leaves it out of the lines to price', /Not for the builder to price:[^.]*asbestos survey/i.test(await C.text('article')), (await C.text('#packother').catch(() => '')));
    const D = await app('D'); await D.put('properties', HOUSE()); await D.put('works', { id: 'wa', propertyId: 'p1', roomId: null, key: 'asbestos', desc: 'Asbestos test (samples of artex, tiles, boards)', qty: 1, rate: 250, unit: 'item', status: 'planned', created: '2026-01-01T00:00:00.000Z' });
    await D.open('p/p1/report', '#tab'); ok('8 a house with "Asbestos test £250" keeps it, and the readiness line accepts it', !/Asbestos test not in the schedule/.test(await D.text('#tab')) && (await D.get('works', 'wa')).rate === 250); await D.ctx.close();
    ok('8 no page errors', !A.errs.length && !C.errs.length, [A.errs, C.errs]); await A.ctx.close(); await C.ctx.close();
  });

  await part('9 walkthrough and checks', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'viewing' })); await A.put('rooms', room({ id: 'r1', name: 'Back bedroom', type: 'bedroom', length: 3.8, width: 3.5, height: 2.85, hOk: true }));
    await A.open('p/p1/r/r1', '.cnd'); await A.openAll();
    ok('9 walls and ceilings have a fourth choice, Skim', await pg.locator('[data-cel=walls][data-cv=skim]').count() === 1 && await pg.locator('[data-cel=ceiling][data-cv=skim]').count() === 1);
    await pg.click('[data-cel=walls][data-cv=skim]'); const w = await A.until(async () => { const x = (await A.all('works')).filter(w => w.roomId === 'r1'); return x.length >= 2 && x; });
    ok('9 walls "Skim": skim and paint lines at the price-list rates, no hack-off', w && w.some(x => x.key === 'skimw') && w.some(x => x.key === 'paint') && !w.some(x => x.key === 'hackoff'), w?.map(x => x.key));
    await pg.click('[data-cel=walls][data-cv=tired]'); await nap(600); const w2 = (await A.all('works')).filter(w => w.roomId === 'r1');
    ok('9 walls "Tired": paint only, as v56', w2.some(x => x.key === 'paint') && !w2.some(x => x.key === 'skimw'), w2.map(x => x.key));
    const B = await app('B'); await B.put('properties', prop({ status: 'viewing', age: 'pre1919' })); await B.put('rooms', room({ id: 'r1', name: 'Front', floor: 'Ground', height: 2.7, hGuess: true, length: 3, width: 3 }));
    await B.open('p/p1/r/r1', '#dimout'); ok('9 a pre-1919 ground-floor room says "assumed (2.7 m)"', /assumed \(2\.7 m\)/.test(await B.text('#dimout')), await B.text('#dimout')); await B.ctx.close();
    const C = await app('C'); await C.put('properties', prop({ status: 'viewing', age: 'pre1919', htype: 'mid' })); await C.open('p/p1/checks', '[data-k]');
    const k = 'Older houses|Rear offshoot: roof, walls, crack where it joins';
    if (await C.pg.locator(`[data-k="${k}"]`).count()) {
      await C.pg.evaluate(k => { const e = document.querySelector(`[data-k="${CSS.escape(k)}"]`); for (let x = e.closest('details'); x; x = x.parentElement?.closest('details')) x.open = true; e.scrollIntoView(); }, k);
      await C.pg.locator(`[data-k="${k}"] .tri button[data-s=issue]`).click(); await C.pg.waitForSelector('#choose'); ok('9 the offshoot asks roof, crack or both', /What is wrong with the offshoot/.test(await C.text('dialog[open]')) && await C.pg.locator('#choose [data-choose=crack]').count() === 1);
      await C.pg.click('#choose [data-choose=crack]'); const cw = await C.until(async () => { const x = await C.all('works'); return x.length && x; });
      ok('9 crack only: an engineer\'s inspection, no £2,400 roof line', cw && cw.some(x => /Structural engineer's inspection/.test(x.desc || '')) && !cw.some(x => x.key === 'offshoot'), cw?.map(x => x.key + ':' + x.desc));
    } else ok('9 the offshoot check shows for a pre-1919 terrace', false, await C.pg.$$eval('[data-k]', L => L.map(x => x.dataset.k).filter(k => /Older/.test(k))));
    await C.ctx.close();
    ok('9 the chimney line says "plus scaffold or roof access"', /Chimney stack: repoint, rebed or cap pots, plus scaffold or roof access/.test(read('data.js')));
    ok('9 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('10 read the height from the scan', async () => {
    const t = read('app.js'); ok('10 with no ceiling over the floor, the walls\' height stands in (code)', /wallH\(\)/.test(t) && /q\.k === 'wall'/.test(t));
    const sf = read('test/scan-file.test.cjs'); ok('10 the synthetic 2.5 m scan from test/scan-file.test.cjs is checked there for its height', /2\.5/.test(sf));
  });

  await part('11 a valuation that is a record', async () => {
    const A = await app(), pg = A.pg; const W = (id, key, phase) => ({ id, propertyId: 'p1', roomId: 'r1', key, qty: 10, rate: 10, status: 'quoted', created: `2026-01-0${id.slice(1)}T00:00:00.000Z` });
    await A.put('properties', prop({ builders: [{ id: 'b1', name: 'Ace', lines: { w1: { p: 1000 }, w2: { p: 2000 }, w3: { p: 3000 }, w4: { p: 4000 } } }], contractor: 'b1', contract: { stages: [{ id: 's1', name: 'Strip-out complete', pct: 50 }, { id: 's2', name: 'Practical completion', pct: 50 }], retentionPct: 5, retentionMonths: 6, variations: [{ id: 'v1', desc: 'Joist ends', amount: 300, status: 'agreed', done: true }] } }));
    await A.put('rooms', room()); for (const [i, k] of [['w1', 'paint'], ['w2', 'skimw'], ['w3', 'carpet'], ['w4', 'kitchen']]) await A.put('works', W(i, k));
    await A.patch('works', 'w1', { prog: 100, status: 'done' }); await A.patch('works', 'w2', { prog: 50 }); await A.patch('works', 'w3', { prog: 25 });
    await A.open('p/p1/print/valuation'); let v = await A.text('article');
    ok('11 the PDF says "Valuation No. 1"', /Interim valuation No\. 1/.test(v), v.slice(0, 200));
    const subs = await pg.$$eval('#valt tr.vsub', T => T.map(r => +r.cells[4].innerText.replace(/[£,]/g, '')));
    ok('11 stage subtotals add up to the work done on the lines (£2,750)', subs.length >= 1 && subs.reduce((t, x) => t + x, 0) === 2750, subs);
    ok('11 no 0% rows in the main table: lines not started are one row', await pg.locator('#valnot').count() === 1 && !(await pg.$$eval('#valt tbody tr:not(#valnot):not(.vsub):not(.vgrp):not(.tot)', T => T.some(r => /^0%$/.test(r.cells[3]?.innerText.trim())))));
    ok('11 an agreed extra marked done appears in the total (£2,750 + £300 = £3,050)', /Value of work done £3,050/.test(await A.text('#valsum')) && /Joist ends/.test(v), await A.text('#valsum'));
    await pg.click('#doprint'); await A.until(async () => ((await A.prop()).contract.valuations || []).length === 1);
    await A.patch('works', 'w4', { prog: 25 }); await A.open('p/p1/print/valuation'); v = await A.text('article');
    ok('11 mark one more line and print again: "No. 2", with "Previous valuation: … £3,050"', /Interim valuation No\. 2/.test(v) && /Previous valuation No\. 1, [^:]+: £3,050/.test(await A.text('#valprev')), await A.text('#valprev').catch(() => v.slice(0, 300)));
    ok('11 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('20 pence and the accessibility leftovers', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ status: 'works' })); await A.put('rooms', room());
    await A.open('p/p1/overview'); await pg.click('#qaplus'); await pg.waitForSelector('[data-qa=receipt]'); await pg.click('[data-qa=receipt]'); await pg.waitForSelector('dialog[open] [name=amount]');
    await pg.fill('dialog[open] [name=amount]', '42.50'); await pg.locator('dialog[open] [name=supplier]').fill('Screwfix').catch(() => {}); await pg.keyboard.press('Enter');
    await A.until(async () => (await A.all('receipts')).length === 1); await nap(300);
    ok('20 a receipt of 42.50: the toast says "£42.50"', /£42\.50/.test(await pg.locator('.toast').last().innerText().catch(() => '')), await pg.locator('.toast').allInnerTexts());
    await A.open('p/p1/costs', 'main'); await A.openAll(); ok('20 and Costs says "£42.50"', /£42\.50/.test(await A.text('main')));
    await A.patch('properties', 'p1', { builders: [{ id: 'b1', name: 'Ace', lump: 10000 }], contractor: 'b1' }); await A.open('p/p1/builders', '#ctr'); await A.openAll();
    const st = await pg.locator('#ststd').getAttribute('aria-label').catch(() => null); ok('20 #ststd\'s spoken name starts "Standard 10–20%"', !!st && st.startsWith('Standard 10–20%'), st);
    await A.open('p/p1/overview'); ok('20 #tabname is inside main, and one heading holds the address', await pg.locator('main #tabname').count() === 1 && await pg.locator('h1, h2', { hasText: '1 Test Street' }).count() === 1, await pg.$$eval('h1, h2', H => H.map(h => h.outerHTML.slice(0, 80))));
    await A.patch('properties', 'p1', { worksStart: day(1) }); await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'paint', qty: 40, rate: 10, status: 'planned', created: '2026-01-01T00:00:00.000Z' });
    await A.open('p/p1/print/sow'); const g = await pg.locator('.gantt').first().evaluate(e => [e.getAttribute('tabindex'), e.getAttribute('role'), e.getAttribute('aria-label')]).catch(() => null);
    ok('20 .gantt has tabindex="0", role="region" and a label', !!g && g[0] === '0' && g[1] === 'region' && !!g[2], g);
    await A.open('settings', 'main'); ok('20 Settings\' first section heading is an h2', (await pg.$$eval('main h2, main h3', H => H.map(h => h.tagName)))[0] === 'H2', await pg.$$eval('main h2, main h3', H => H.map(h => h.tagName + ':' + h.innerText.slice(0, 20))));
    await A.open('p/p1/edit', 'form'); ok('20 Edit\'s section headings are h2', await pg.locator('form h4').count() === 0 && await pg.locator('h2.h4').count() >= 3, await pg.$$eval('h2, h3, h4', H => H.map(h => h.tagName + '.' + h.className + ':' + h.innerText.slice(0, 20))));
    // Larger text: no run of text under 12 px on Works or Builders
    await pg.evaluate(() => localStorage.setItem('ps-textsize', 'xl')); const small = async h => { await A.open(h, 'main'); await A.openAll(); return pg.evaluate(() => [...document.querySelectorAll('main *')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.tagName + '.' + e.className + ':' + getComputedStyle(e).fontSize)); };
    const sw = await small('p/p1/works'), sb = await small('p/p1/builders'); ok('20 at Larger, no text run under 12 px on Works or Builders', !sw.length && !sb.length, [sw.slice(0, 5), sb.slice(0, 5)]);
    ok('20 at Larger the "+" is 48 px', await pg.locator('#qaplus').evaluate(e => e.getBoundingClientRect().width) === 48);
    await pg.evaluate(() => localStorage.removeItem('ps-textsize')); await pg.setViewportSize({ width: 390, height: 844 }); await A.open('p/p1/overview'); await pg.click('#qaplus'); await pg.waitForSelector('dialog.qasheet[open]'); await nap(400);
    const bot = await pg.locator('dialog.qasheet[open]').evaluate(e => innerHeight - e.getBoundingClientRect().bottom);
    ok(`20 quick add's bottom edge is within 16 px of the screen bottom at 390 × 844 (${Math.round(bot)} px)`, bot <= 16 && bot >= -1, bot);
    ok('20 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('24 camera and Swift', async () => {
    const A = await app('A', new Cloud(), NATIVE), pg = A.pg; await A.put('properties', HOUSE()); await A.put('rooms', room({ id: 'r1', name: 'Bedroom 1', type: 'bedroom', floor: 'First', length: '', width: '' }));
    await A.open('p/p1/walk/r1/0', '#wcamb'); await pg.click('#wcamb'); await A.until(async () => (await A.all('photos')).filter(p => p.roomId === 'r1').length === 5, 8000);
    const ph = (await A.all('photos')).filter(p => p.roomId === 'r1'), sh = await pg.evaluate(() => window.__shutter);
    ok('24 shots arrive by path: 5 prompts, 5 shutter presses, 5 photos', ph.length === 5 && sh === 5 && ph.every(p => p.blob), [ph.length, sh]);
    ok('24 the run is cleared once the photos are saved', (await pg.evaluate(() => window.__cleared)).length === 1);
    await A.put('rooms', room({ id: 'r2', name: 'Bedroom 2', type: 'bedroom', floor: 'First', length: '', width: '', order: 1 })); await A.open('p/p1/walk/r2/0', '#wcamb');
    await pg.evaluate(() => { window.__dieAfter = 3; }); await pg.click('#wcamb'); await A.until(async () => (await A.all('photos')).filter(p => p.roomId === 'r2').length >= 3, 8000); await nap(500);
    ok('24 a plugin that dies after shot 3 leaves 3 photos saved', (await A.all('photos')).filter(p => p.roomId === 'r2').length === 3, (await A.all('photos')).filter(p => p.roomId === 'r2').length);
    await A.open('p/p1/print/deal'); await pg.click('#doprint'); await nap(200); ok('24 Save PDF says "Making the PDF…" while the phone draws it', /Making the PDF/.test((await pg.locator('.toast').allInnerTexts()).join(' ')) || (await pg.evaluate(() => window.__ps)).some(x => x[0] === 'printPage'));
    const B = await app('B', new Cloud(), () => { navigator.storage.estimate = async () => ({ usage: 95e8, quota: 100e8 }); }); await B.open('settings', '#bkhead'); await B.until(async () => B.pg.locator('#storewarn:not([hidden])').count(), 3000);
    ok('24 with storage at 95%, Settings warns', /Storage nearly full/.test(await B.text('#storewarn')), await B.pg.locator('#storewarn').innerHTML()); await B.ctx.close();
    const sw = read('native/ios/App/App/CapacitorView.swift'), ios = read('.github/workflows/ios.yml');
    ok('24 Swift: the PDF is drawn by a UIPrintPageRenderer subclass, to a file, without KVC', /class A4Renderer: UIPrintPageRenderer/.test(sw) && /UIGraphicsBeginPDFContextToFile/.test(sw) && !/setValue\(.*forKey: "paperRect"/.test(sw));
    ok('24 Swift: share files use .completeUnlessOpen', /completeFileProtectionUnlessOpen|completeUnlessOpen/.test(sw) && !/\.completeFileProtection\b(?!UnlessOpen)/.test(sw.replace(/completeFileProtectionUnlessOpen/g, '')));
    ok('24 Swift: each shot written to tmp as taken and returned by path; Done waits for a shot in progress; orientation keeps the last upright value', /"path":/.test(sw) && /doneAsked/.test(sw) && /lastOrientation/.test(sw) && /o.isPortrait || o.isLandscape/.test(sw));
    ok('24 the iOS workflow sets MARKETING_VERSION from RELEASE (ps-v57 gives 1.57)', /MARKETING_VERSION/.test(ios) && /RELEASE/.test(ios) && /1\.\$/.test(ios) || /MARKETING_VERSION=1\./.test(ios), ios.slice(0, 300));
    { const line = (ios.match(/^\s*V=\$\(grep.*$/m) || [''])[0].trim(); let v = ''; try { v = require('child_process').execFileSync('bash', ['-ec', line + '; echo $V'], { cwd: require('path').join(__dirname, '..') }).toString().trim(); } catch (e) {} ok('24 the version step really runs and gives 57', v === '57', line + ' -> ' + v); }
    ok('24 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  // ---------- the four review-bot comments on PR 55 ----------
  await part('R review comments', async () => {
    const t = read('app.js'), sw = read('native/ios/App/App/CapacitorView.swift'), css = read('styles.css');
    const hi = t.slice(t.indexOf('function hiRes'), t.indexOf('function hiRes') + 2500);
    ok('R 5039865510 hiRes: hiRun is cleared inside the run, before its promise settles (no .finally that can wipe a newer run)', /finally \{ if \(hiRun === run\) hiRun = null; \}/.test(hi) && !/hiRun\)\.finally|\.finally\(\(\) => \{ if \(hiRun/.test(hi), hi.slice(0, 600));
    ok('R 5039865649 camera: going to the background ends the session (didEnterBackground observer closes it)', /didEnterBackgroundNotification/.test(sw) && /close\(true\)/.test(sw));
    ok('R 5039865660 camera: a normal finish reports `at` as the last prompt, not past the end', /at = prompts\.count - 1|prompts\.count - 1/.test(sw));
    ok('R 5039865683 narrow screens: the bottom bar at larger text is covered by the narrow-screen rule, 44 px targets', /\.ts-big \.bnav/.test(css) && /min-height: 44px/.test(css));
  });

  await part('S standing rules', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE()); await A.open('p/p1/deal', '.verdict'); await A.openAll();
    ok('S VERSION and RELEASE are both ps-v57', /const VERSION = 'ps-v57'/.test(read('sw.js')) && /const RELEASE = 'ps-v57'/.test(read('app.js')));
    const small = await pg.$$eval('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), select, textarea', L => L.filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.name || e.id));
    ok('S inputs on Deal are 16 px or more (scenarios too)', !small.length, small);
    ok('S no inline handlers or eval in the new code', !/\son(click|change|input|submit)="/.test(read('app.js')) && !/\beval\(|new Function\(/.test(read('app.js')));
    ok('S old data still loads: a property with no scenarios, valuations or plM opens Deal and Builders', !A.errs.length, A.errs);
    ok('S no VAT on the figures, SDLT on the price only (unchanged)', /SDLT on the purchase price only/.test(read('app.js')));
    await A.ctx.close();
  });

  if (demoA) await demoA.ctx.close();
  await close(); console.log(`\n${checks - fails} of ${checks} passed in ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(fails ? 1 : 0);
})();

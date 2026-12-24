// Release C checks (v26), on an emulated iPhone 14 with the demo property.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/release-c.test.cjs
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
let b;
(async () => {
  b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  let onDialog = d => d.accept(); pg.on('dialog', d => onDialog(d));
  await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(2000);
  const pid = await pg.evaluate(() => location.hash.split('/')[2]);
  const go = async t => { await pg.goto(`${U}#/p/${pid}/${t}`); await pg.waitForTimeout(700); await pg.reload(); await pg.waitForTimeout(900); };
  const prop = () => pg.evaluate(async pid => { const { db } = await import('/db.js'); return db.get('properties', pid); }, pid);
  const patch = f => pg.evaluate(async ([pid, f]) => { const { db } = await import('/db.js'); const p = await db.get('properties', pid); await db.put('properties', { ...p, ...f }); }, [pid, f]);
  const addWork = w => pg.evaluate(async ([pid, w]) => { const { db } = await import('/db.js'); await db.put('works', { propertyId: pid, roomId: null, qty: 1, unit: 'item', status: 'planned', created: new Date().toISOString(), ...w }); }, [pid, w]);
  const body = () => pg.textContent('body');

  // drying lag: hack-off means 10 days before decorating
  await addWork({ id: 't-hack', key: 'hackoff', desc: 'Hack off plaster', rate: 40, unit: 'm²', qty: 10, trade: 'Plasterer' });
  await go('print/sow');
  ok('plastering lag is 10 days with hack-off', /10 days drying time \(new backing plaster\)/.test(await body()));

  // contract PDF and snag PDF
  let p = await prop();
  if (!p.contractor) { await patch({ contractor: p.builders[0].id }); p = await prop(); }
  await patch({ contract: { stages: [{ id: 's1', name: 'Deposit', pct: 10, trigger: 'On start' }, { id: 's2', name: 'Completion', pct: 90, trigger: 'Done' }], retentionPct: 5, retentionMonths: 3, variations: [{ id: 'v1', date: '2026-12-01', desc: 'Joist ends', amount: 400, status: 'agreed' }], handover: {} } });
  await go('print/contract');
  const ct = await body();
  ok('agreement PDF has stages, extras and signatures', /Agreement and payment schedule/.test(ct) && /Joist ends/.test(ct) && /Signed/.test(ct) && /Deposit/.test(ct), ct.slice(0, 300));
  await pg.evaluate(async pid => { const { db } = await import('/db.js'); await db.put('snags', { id: 't-snag', propertyId: pid, desc: 'Socket loose', rag: 'r', trade: 'Electrician', due: '2027-01-15', status: 'open', created: new Date().toISOString() }); }, pid);
  await go('print/snags');
  const sn = await body();
  ok('snag PDF has issued-to, target date, sign-off and retention line', /Issued to:/.test(sn) && /Target date/.test(sn) && /Done \/ initials/.test(sn) && /15 Jan 2027/.test(sn) && /Retention of/.test(sn), sn.slice(0, 400));

  // price by trade
  await go('builders');
  const bid = (await prop()).builders[1].id;
  await pg.evaluate(id => { document.querySelector(`details.bq[data-bid="${id}"]`).open = true; document.querySelector(`details[data-tr="${id}"]`).open = true; }, bid);
  const tr = await pg.$$eval(`details[data-tr="${bid}"] [data-bt]`, xs => xs.map(x => x.dataset.bt));
  await pg.fill(`details[data-tr="${bid}"] [data-bt="${tr[0]}"]`, '5000'); await pg.dispatchEvent(`details[data-tr="${bid}"] [data-bt="${tr[0]}"]`, 'change'); await pg.waitForTimeout(800);
  const pb = (await prop()).builders.find(x => x.id === bid);
  ok('trade price saves and the By trade table shows', pb.trades?.[tr[0]] === 5000 && /By trade/.test(await body()), pb.trades);
  const vf = 1 + ([5, 20].includes(+pb.vat) ? +pb.vat : 0) / 100, want = '£' + Math.round(5000 * vf).toLocaleString('en-GB');
  const totCell = await pg.$eval('.cmpq tr.tot', (r, i) => r.children[i].textContent, 2 + (await prop()).builders.findIndex(x => x.id === bid));
  const lfl = await pg.$$eval('.cmpq tr.tot', (rs, i) => rs.map(r => r.children[i]?.textContent || ''), 2 + (await prop()).builders.findIndex(x => x.id === bid));
  ok('blank trades are added back in the like-for-like total', lfl.length === 2 && +lfl[1].replace(/[^0-9]/g, '') > Math.round(5000 * vf), lfl);
  ok('builder total comes from trade prices', totCell.startsWith(want) && /by trade/.test(totCell), { totCell, want });

  // update rates from the chosen builder's line prices
  p = await prop(); const ws = await pg.evaluate(async pid => { const { db } = await import('/db.js'); return db.byProp('works', pid); }, pid);
  const pw = ws.find(w => w.roomId && w.qtyMode !== 'auto' && +w.qty > 0 && w.key !== 'custom'); // quantity typed, so price ÷ qty is known here
  const lines = { [pw.id]: { p: 9999, s: 'inc' } };
  await patch({ builders: p.builders.map(x => x.id === p.contractor ? { ...x, lump: '', lines } : x) });
  await go('builders');
  await pg.click('#ratesq'); await pg.waitForTimeout(500);
  const rq = await pg.$$eval('#rqf label.tick', xs => xs.length);
  await pg.click('#rqf .btn.primary'); await pg.waitForTimeout(600);
  const rates = await pg.evaluate(async () => { const { db } = await import('/db.js'); return (await db.get('settings', 'rates'))?.values || {}; });
  const q = +pw.qty;
  const pv = (await prop()).builders.find(x => x.id === p.contractor), vf2 = 1 + ([5, 20].includes(+pv.vat) ? +pv.vat : 0) / 100;
  ok('rates update from the quote after review', rq === 1 && Math.abs(rates[pw.key] - 9999 * vf2 / q) < 0.02, { rq, rate: rates[pw.key], q });

  // works status labels
  await go('works');
  ok('status menu says To do / Quoted / Done', await pg.$eval('[data-f=status]', s => [...s.options].map(o => o.textContent).join('/')) === 'To do/Quoted/Done');
  // room screen has one Next
  const rid = (await pg.evaluate(async pid => { const { db } = await import('/db.js'); return (await db.byProp('rooms', pid))[0].id; }, pid));
  await go('r/' + rid);
  ok('room screen has no top-bar Next', !(await pg.$('header [aria-label="Next room"]')) && !!(await pg.$('text=Next:')));

  // Wales LTT
  await patch({ postcode: 'CF10 1AA', price: 200000, status: 'viewing' });
  await go('deal');
  const lt = await pg.$eval('#sdltauto', e => e.textContent);
  ok('Welsh postcode uses LTT higher rates (£200k -> £10,700)', lt === '£10,700' && (await pg.$eval('#taxname', e => e.textContent)) === 'LTT', lt);
  await pg.uncheck('[data-d=wales]'); await pg.waitForTimeout(500);
  ok('untick Wales goes back to SDLT', (await pg.$eval('#taxname', e => e.textContent)) === 'SDLT');

  // let: group renamed, tenancy rent used, end tenancy archives
  await patch({ status: 'let', postcode: 'L13 8BP', tenancy: { tenants: 'A Tenant', start: '2026-01-01', rent: 900, docs: {} }, deal: { ...(await prop()).deal, rent: 700 } });
  await go('let');
  const nav = await pg.$$eval('nav.bnav a', xs => xs.map(a => a.textContent.trim()));
  const T = await pg.$$eval('nav.tabs a', xs => xs.map(a => a.textContent));
  ok('let stage: last group is "Let" with Tenancy first', nav.includes('Let') && T[0] === 'Tenancy', { nav, T });
  await pg.click('#tenendb'); await pg.waitForTimeout(700);
  p = await prop();
  ok('end tenancy archives and clears', p.pastTen?.length === 1 && p.pastTen[0].tenants === 'A Tenant' && !p.tenancy.tenants && p.pastTen[0].deleteAfter?.startsWith(String(new Date().getFullYear() + 6)), p.pastTen);

  // portfolio: owned rows show net a month, not max bid
  await patch({ status: 'let', tenancy: { tenants: 'B', rent: 950, docs: {} } });
  await pg.goto(U + '#/'); await pg.waitForTimeout(700);
  // second property so the Portfolio view and per-property backup appear
  await pg.evaluate(async () => { const { db } = await import('/db.js'); await db.put('properties', { id: 'tp2', address: '2 Test Street', status: 'viewing', created: new Date().toISOString() }); });
  await pg.reload(); await pg.waitForTimeout(800);
  await pg.click('[data-hv=numbers]'); await pg.waitForTimeout(800);
  ok('portfolio shows net a month for owned', /net a month/.test(await body()));
  ok('let rent a year uses the tenancy rent (£950 x 12)', /£11,400\s*rent a year/.test(await body()), (await body()).match(/£[\d,]+\s*rent a year/)?.[0]);

  // per-property backup
  await pg.goto(U + '#/settings'); await pg.waitForTimeout(900);
  await pg.selectOption('#expwhat', 'tp2'); await pg.click('#exp'); await pg.waitForTimeout(1500);
  ok('backup of one property only', /^2 Test Street with 0 photos/.test(await pg.$eval('dialog.modal p', e => e.textContent)), await pg.$eval('dialog.modal p', e => e.textContent));

  ok('no page errors during the run', !errs.length, errs);
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed');
  process.exit(fails ? 1 : 0);
})().catch(async e => { console.log(`FAIL  test run stopped: ${e.message}`); await b?.close(); process.exit(1); });

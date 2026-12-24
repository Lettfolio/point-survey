// v43 "wrong or misleading": refinance pack figures, Deal workings that add up, whose name is on a PDF, lump sum against line prices, what a
// builder is asked to price, words in number boxes, meter history, feet and inches on an iPhone, backup confirmation, and small ones
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`), OLD = '2026-01-05T10:00:00.000Z', NEW = '2026-12-30T10:00:00.000Z', PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? ''))); if (!c) fails++; };
let b;
(async () => {
  b = await chromium.launch(); const errs = [];
  // a phone holding one property p1 and what's given
  const phone = async (p = {}, { rooms = [], works = [], utils = [], settings = [] } = {}) => {
    const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' }), pg = await ctx.newPage(), dlg = []; const A = { ctx, pg, dlg, yes: true };
    pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => { dlg.push(d.message()); A.yes ? d.accept() : d.dismiss(); });
    await pg.goto(U); await pg.waitForSelector('a[href="#/settings"]');
    A.put = (s, ...xs) => pg.evaluate(async ([s, xs]) => { const { db } = await import('/db.js'); for (const x of xs) await db.put(s, x); }, [s, xs]);
    A.get = (s, id) => pg.evaluate(async ([s, id]) => { const { db } = await import('/db.js'); return db.get(s, id); }, [s, id]);
    A.works = () => pg.evaluate(async () => { const { db } = await import('/db.js'); return db.all('works'); });
    A.go = async h => { await pg.goto(U + '#/' + h); await pg.reload(); await pg.waitForTimeout(600); };
    A.text = async s => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
    A.fill = async (s, v) => { await pg.locator(s).first().click(); await pg.keyboard.press('Control+A'); await pg.keyboard.press('Delete'); await pg.keyboard.type(v); await pg.locator(s).first().blur(); await pg.waitForTimeout(350); };
    if (p) await A.put('properties', { id: 'p1', address: '7 Derby Road', status: 'viewing', created: OLD, checks: {}, compliance: {}, ...p });
    for (const [s, xs] of [['rooms', rooms], ['works', works], ['utilities', utils], ['settings', settings]]) if (xs.length) await A.put(s, ...xs.map(x => s === 'settings' ? x : { propertyId: 'p1', ...x }));
    return A;
  };
  const room = o => ({ id: 'k', name: 'Kitchen', type: 'kitchen', floor: 'Ground', length: '4', width: '3', height: '2.4', order: 0, ...o });
  const work = o => ({ created: OLD, roomId: 'k', key: 'custom', desc: 'Job', unit: 'item', qtyMode: 'manual', qty: 1, rate: 100, status: 'planned', trade: 'Builder', ...o });

  { // 1. refinance pack
    const deal = { gdv: 110000, rent: 750 }, A = await phone({ status: 'let', price: 70000, deal, tenancy: { rent: 775, tenants: 'T' }, refi: { loan: 82000, valuation: 112000, rate: 6 } });
    await A.go('p/p1/print/refi'); let t = await A.text('article.print');
    ok('1 let house: the lender pack prints the tenancy rent and the recorded valuation', /Current rent £775 a month/.test(t) && /Refinance valuation £112,000/.test(t) && !/£750|£110,000/.test(t), t.slice(0, 700));
    await A.put('properties', { ...(await A.get('properties', 'p1')), refi: { valuation: 112000 } }); await A.go('p/p1/print/refi');
    ok('1 a valuation recorded before the loan is printed too', /£112,000/.test(await A.text('article.print')));
    await A.put('properties', { ...(await A.get('properties', 'p1')), status: 'works', tenancy: {}, refi: undefined }); await A.go('p/p1/print/refi'); t = await A.text('article.print');
    ok('1 not let and not refinanced: still the expected rent and opinion of value', /Expected rent £750 a month/.test(t) && /Opinion of value £110,000/.test(t));
    await A.ctx.close();
  }
  { // 2. workings add up
    const A = await phone({ price: 82000, budget: 28000, deal: { gdv: 135000, rent: 825 } });
    const sums = async () => { const v = await A.pg.$$eval('#dealwork [data-cost]', a => a.map(e => ({ l: e.innerText.replace(/\s+/g, ' '), v: +e.dataset.cost, shown: +(e.innerText.match(/(−?)£([\d,]+)(?! )/g) || ['']).pop().replace('−', '-').replace(/[£,]/g, '') })));
      return { total: v.reduce((t, x) => t + x.v, 0), lines: v.map(x => x.l).join(' | '), allin: +(await A.text('#allin')).replace(/[^\d]/g, ''), top: +(await A.text('.stats .stat span')).replace(/[^\d]/g, '') }; };
    await A.go('p/p1/deal'); let s = await sums();
    ok('2 the lines in Workings add up to the all-in cost at the top', s.total === 124364 && s.allin === 124364 && s.top === 124364, s);
    ok('2 legal, survey, bridge and refinance costs are all listed', ['Legal and searches £2,000', 'Survey £700', 'Bridge valuation, legal, admin £1,300', 'Refinance costs £1,000', 'Price £82,000'].every(x => s.lines.includes(x)), s.lines);
    await A.put('properties', { ...(await A.get('properties', 'p1')), price: 81777, deal: { gdv: 135000, rent: 825, reservation: 1234, pack: 333, productFee: 2, bridgeRate: .73, holdMonth: 291.37, act_purchase: true, act_holding: true } });
    await A.put('receipts', { id: 'r1', propertyId: 'p1', cat: 'purchase', amount: 9999.6, date: '2026-10-01', created: OLD }, { id: 'r2', propertyId: 'p1', cat: 'holding', amount: 10, date: '2026-10-01', created: OLD });
    await A.go('p/p1/deal'); s = await sums();
    ok('2 and with fees, a product fee, recorded costs and odd pence', s.total === s.allin && s.allin === s.top && /Purchase costs: using what you've recorded £10,000/.test(s.lines) && /Mortgage product fee/.test(s.lines), s);
    await A.ctx.close();
  }
  { // 3. company name
    const A = await phone(null); await A.go('settings');
    ok('3 a new user starts with no company name', await A.pg.inputValue('[name=company]') === '');
    await A.put('properties', { id: 'p1', address: '1 New St', status: 'viewing', created: NEW, checks: {}, compliance: {} });
    for (const m of ['builder', 'sow', 'owner', 'refi', 'inventory', 'plan', 'after', 'snags', 'contract']) { await A.go('p/p1/print/' + m); const t = await A.text('#app'); if (/point property/i.test(t) || await A.pg.locator('.phead .brand').count() || /^ ?·/.test(await A.pg.locator('.pfoot').count() ? await A.text('.pfoot') : '')) ok(`3 ${m} PDF prints no company nobody typed`, false, t.slice(0, 200)); }
    await A.go('p/p1/print/builder'); let t = await A.text('.callout.r');
    ok('3 PDFs print no company nobody typed, and the pack asks for one, in English', /Add your name or company \(Settings\), your phone or email/.test(t) && !/has no your/.test(t), t);
    await A.go('p/p1/report'); ok('3 the Reports tab asks for it too, and the example names nobody', /your name or company/.test(await A.text('#qbrief')) && !/Daniel/.test(await A.pg.getAttribute('[name=access]', 'placeholder')));
    await A.go('settings'); await A.fill('[name=company]', 'Priya Homes'); await A.go('p/p1/print/builder');
    ok('3 a name typed in Settings is printed', /PRIYA HOMES/.test(await A.text('.phead')) && /^Priya Homes · Builder/.test(await A.text('.pfoot')));
    await A.ctx.close();
    const O = await phone({}); await O.go('p/p1/print/builder');
    ok('3 a phone that already had a property and never saved a name keeps the old one', /POINT PROPERTY MANAGEMENT LTD/.test(await O.text('.phead')));
    await O.go('settings'); await O.fill('[name=contingency]', '12'); await O.go('p/p1/print/builder'); ok('3 also after saving another setting', /POINT PROPERTY/.test(await O.text('.phead')));
    await O.go('settings'); await O.fill('[name=company]', ''); await O.go('p/p1/print/builder'); ok('3 and can clear it for good', !/POINT PROPERTY/i.test(await O.text('#app')));
    await O.ctx.close();
    const S = await phone({}, { settings: [{ id: 'prefs', values: { company: 'Marcus Ltd' } }] }); await S.go('settings'); ok('3 a saved name is kept', await S.pg.inputValue('[name=company]') === 'Marcus Ltd'); await S.ctx.close();
  }
  { // 4. lump sum against lines
    const A = await phone({ status: 'works', contractor: 'b1', builders: [{ id: 'b1', name: 'Dave', quote: {}, lines: { w1: { p: 15000 }, w2: { p: 8500 } } }] }, { rooms: [room()], works: [work({ id: 'w1' }), work({ id: 'w2' })] });
    const bd = async () => (await A.get('properties', 'p1')).builders[0], open = async () => { await A.go('p/p1/builders'); await A.pg.click('.bq > summary'); };
    await open(); A.yes = false; await A.fill('[data-bf=lump]', '20000');
    ok('4 a lump sum over line prices asks first, with both figures', A.dlg.length === 1 && /£20,000/.test(A.dlg[0]) && /£23,500/.test(A.dlg[0]), A.dlg);
    ok('4 saying no keeps the lines as the price', !(await bd()).lump && await A.pg.inputValue('[data-bf=lump]') === '' && /£23,500/.test(await A.text('.bq > summary')));
    A.yes = true; await A.fill('[data-bf=lump]', '20000'); const d = await bd();
    ok('4 saying yes uses it, keeps the lines and says which is used', +d.lump === 20000 && d.lines.w1.p === 15000 && /£20,000 lump sum is the price being used.*£23,500/.test(await A.text('[data-lumpnote]')), d);
    await A.fill('[data-bf=lump]', ''); ok('4 clearing it goes back to the lines', /£23,500/.test(await A.text('.bq > summary')) && await A.pg.locator('[data-lumpnote]').innerText() === '');
    await A.ctx.close();
  }
  { // 5. builder pack
    const spec = 'Supply and fit about eight base and wall units, laminate worktop, sink, mixer tap, oven, hob, extractor, splashback and plumbing for a washing machine, with making good. '.repeat(2);
    const A = await phone({}, { rooms: [room()], works: [work({ id: 'a', key: 'skimw', desc: 'Skim walls', unit: 'm²', qtyMode: 'auto', rate: 14 }), work({ id: 'h', key: 'hackoff', desc: 'Hack off and replaster walls', unit: 'm²', qtyMode: 'auto', rate: 40 }), work({ id: 'c', desc: 'New kitchen', spec }), work({ id: 'd', desc: 'Clear the house', status: 'done', roomId: null }),
      work({ id: 'o', key: 'damp', desc: 'DPC injection with 1 m replaster (set qty to damp wall length)', unit: 'm', qtyMode: 'auto', rate: 85 })] });
    await A.go('p/p1/print/builder');
    const q = await A.pg.$$eval('.room-sec .wt tbody tr', rs => rs.map(r => { const g = document.createRange(); g.selectNodeContents(r.cells[2]); return [r.cells[2].innerText, new Set([...g.getClientRects()].map(x => Math.round(x.top))).size, getComputedStyle(r.cells[2]).whiteSpace]; }));
    ok('5 no quantity breaks over two lines', q.length === 4 && q.every(x => x[1] === 1 && x[2] === 'nowrap'), q);
    const rows = await A.pg.$$eval('.wt tbody tr td:nth-child(2)', a => a.map(e => e.innerText));
    ok('5 work marked done is not a line to price, and is listed as done', !rows.some(x => /Clear the house/.test(x)) && /Already done, not to price: Clear the house/.test(await A.text('#packdone')), rows);
    const warn = (await A.pg.locator('.callout.r.noprint').allInnerTexts()).join(' ');
    ok('5 the pack warns about work counted twice, on screen only', /1 item is counted twice.*Skim walls: already part of hacking off/.test(warn), warn);
    ok('5 and about damp-proofing measured round the whole room', /Damp injection is measured round the whole room.*Kitchen/.test(warn), warn);
    ok('5 the note to the landlord is not printed', !/set qty/.test(await A.text('article.print')) && /DPC injection with 1 m replaster/.test(await A.text('article.print')));
    await A.go('p/p1/print/sow'); ok('5 nor in the schedule of works report', !/set qty/.test(await A.text('article.print')));
    await A.go('p/p1/report'); ok('5 the Reports tab gives the same warning', /counted twice/.test(await A.text('#qbrief')));
    await A.go('p/p1/r/k'); await A.pg.selectOption('#addwork', 'damp'); await A.pg.waitForTimeout(600); const w = (await A.works()).find(x => x.key === 'damp' && x.id !== 'o');
    ok('5 new damp injection has no size until one is typed', w.qtyMode === 'manual' && !+w.qty && /No size yet @ £85/.test(await A.text(`[data-wid="${w.id}"]`)), w);
    ok('5 a damp line from before keeps the figure it had', /14 m @ £85/.test(await A.text('[data-wid="o"]')), await A.text('[data-wid="o"]'));
    await A.put('properties', { ...(await A.get('properties', 'p1')), price: 50000, deal: { gdv: 200000, rent: 1200 } }); await A.go('p/p1/deal'); ok('5 and the verdict treats it as unsized', /1 works line has no size yet/.test(await A.text('.verdict')), await A.text('.verdict'));
    await A.ctx.close();
  }
  { // 6. words in number boxes
    const A = await phone({ asking: 120000, status: 'let', deal: { rent: 825, gdv: 100000 }, tenancy: { rent: 700 } }, { rooms: [room({ windows: '2' })], works: [work({ id: 'w1', rate: 60, qty: 2 })] });
    const p = () => A.get('properties', 'p1'), msg = s => A.pg.locator((s || '') + ' .numerr').allInnerTexts();
    await A.go('p/p1/edit'); await A.fill('[name=asking]', 'banana'); await A.pg.click('#pf .btn.primary'); await A.pg.waitForTimeout(400);
    ok('6 a word as the price is refused and said so, and nothing is saved', (await p()).asking === 120000 && /edit$/.test(A.pg.url()) && /“banana” isn't a number\. Nothing has been saved/.test((await msg()).join()), [await p(), await msg()]);
    await A.fill('[name=asking]', '85k'); ok('6 the message goes once it reads as a number', !(await msg()).length); await A.pg.click('#pf .btn.primary'); await A.pg.waitForTimeout(600); ok('6 85k still works', (await p()).asking === 85000);
    await A.go('p/p1/deal'); await A.fill('[data-d=rent]', 'dunno');
    ok('6 Deal keeps the saved rent and shows it', (await p()).deal.rent === 825 && await A.pg.inputValue('[data-d=rent]') === '700' && /700 is kept/.test((await msg()).join()), [(await p()).deal, await msg()]);
    await A.go('p/p1/let'); await A.fill('[data-t=rent]', 'lots'); ok('6 so does the tenancy', (await p()).tenancy.rent === 700 && await A.pg.inputValue('[data-t=rent]') === '700');
    await A.go('p/p1/r/k'); await A.pg.fill('#qadd [name=desc]', 'Rehang door'); await A.fill('#qadd [name=rate]', 'sixty'); await A.pg.click('#qadd button'); await A.pg.waitForTimeout(400);
    ok('6 Quick add will not add a job at £0 for "sixty"', (await A.works()).length === 1 && (await msg('#qadd')).length === 1);
    await A.pg.click('[data-wid=w1] summary'); await A.fill('[data-wid=w1] [data-f=rate]', 'free'); const w = await A.get('works', 'w1'); ok('6 a works line keeps its price', w.rate === 60 && await A.pg.inputValue('[data-wid=w1] [data-f=rate]') === '60', w);
    await A.go('settings'); await A.fill('[name=dayRate]', 'abc'); await A.fill('[name=d_legal]', 'none'); ok('6 and Settings keeps its figures', !(await A.get('settings', 'prefs')) && await A.pg.inputValue('[name=d_legal]') === '2000');
    ok('6 number boxes are still 16px or more', await A.pg.$$eval('input', a => a.filter(e => e.offsetParent && !/checkbox|radio/.test(e.type)).every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)));
    await A.ctx.close();
  }
  { // 7. meter readings
    const A = await phone({ status: 'let' }, { utils: [{ id: 'p1:gasmeter', type: 'gasmeter', location: 'Hall', reading: '04512', readingDate: '2026-12-02' }] });
    await A.go('p/p1/utilities'); const c = '[data-ut=gasmeter] '; await A.pg.click(c + 'summary');
    const add = async (v, l) => { await A.pg.selectOption(c + '.mlabel', l); await A.pg.fill(c + '.mval', v); await A.pg.fill(c + '.mdate', '2026-12-10'); await A.pg.click(c + '[data-madd]'); await A.pg.waitForTimeout(400); };
    await add('04610', 'Check-in'); let u = await A.get('utilities', 'p1:gasmeter');
    ok('7 adding a reading keeps the one already there, with its date', u.readings.length === 2 && u.readings[0].reading === '04512' && u.readings[0].date === '2026-12-02' && u.reading === '04610' && /04512/.test(await A.text(c + '.mhist')), u);
    await add('04700', 'Check-out'); u = await A.get('utilities', 'p1:gasmeter'); ok('7 and does not list any twice', u.readings.map(x => x.reading).join() === '04512,04610,04700', u.readings);
    await A.ctx.close();
  }
  { // 8. feet and inches, 10. room badge, caption, problem
    const A = await phone({}, { rooms: [room({ length: '', width: '' }), room({ id: 'l', name: 'Lounge', type: 'living', order: 1 })] }), L = '#rf [name=length]';
    await A.go('p/p1/r/k'); ok('8 the size boxes say feet work', /m or ft/.test(await A.text('#rf .row3')) && /feet and inches/.test(await A.text('.ftin')));
    ok('8 metres still get the number pad', await A.pg.getAttribute(L, 'inputmode') === 'decimal');
    await A.pg.click(L); await A.pg.click('[data-ftin]');
    ok("8 one tap gives the keyboard with ' and \", back in the same box", await A.pg.getAttribute(L, 'inputmode') === 'text' && await A.pg.evaluate(() => document.activeElement.name) === 'length');
    // v47: with the feet keyboard on, a plain number is feet, so a size kept in metres is shown with its m
    await A.pg.keyboard.type("12'"); await A.pg.waitForTimeout(1200); await A.pg.keyboard.type('6'); await A.pg.locator(L).blur(); await A.pg.waitForTimeout(400);
    ok("8 a pause after 12' doesn't turn it into metres half-typed", await A.pg.inputValue(L) === '3.81 m' && (await A.get('rooms', 'k')).length === '3.81', await A.pg.inputValue(L));
    const badge = () => A.pg.getAttribute('#sizedtag', 'aria-label'); /* v59: under 430 px the badge is an icon, and its name says it */ ok('10 no size yet with one side in', /No size/.test(await badge())); await A.fill('#rf [name=width]', '10ft'); await A.pg.waitForTimeout(300);
    ok('10 the badge says Sized as soon as the sizes are saved', /Sized/.test(await badge()) && !/No size/.test(await badge()), await A.text('.rbar'));
    await A.go('p/p1/walk/k/size'); ok('8 the phone remembers, in the walkthrough too', await A.pg.getAttribute('#wsz [name=length]', 'inputmode') === 'text' && await A.pg.locator('[data-ftin]').count() === 1);
    ok('8 size boxes are 16px or more', await A.pg.$$eval('[data-size]', a => a.every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)));
    await A.pg.setViewportSize({ width: 320, height: 640 }); await A.go('p/p1/r/k'); ok('8 and nothing spills at 320px', await A.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#rf .row3 label, .ftin > *')].every(e => e.scrollWidth <= e.clientWidth + 1))); await A.pg.setViewportSize({ width: 390, height: 664 });
    await A.go('p/p1/r/k'); const fc = A.pg.waitForEvent('filechooser', { timeout: 3000 }).catch(() => null); await A.pg.click('.prompt > span'); const f = await fc; ok('10 the words under a photo tile take the photo', !!f);
    if (f) { await f.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: PX }); await A.pg.waitForSelector('.prompt.done'); await A.pg.waitForTimeout(500); await A.pg.click('.prompt.done > span'); await A.pg.waitForTimeout(500); ok('10 and open it once taken', await A.pg.locator('dialog .vwrap').count() === 1); }
    const prob = async id => { await A.go(`p/p1/walk/${id}/size`); await A.pg.click('#wprob'); await A.pg.waitForTimeout(300); return A.pg.inputValue('#phf [name=element]'); };
    const k = await prob('k'), l = await prob('l'); ok('10 a problem in the kitchen starts on Kitchen, and in the lounge on nothing', k === 'Kitchen' && l === '', [k, l]);
    await A.pg.fill('#phf textarea', 'Crack'); await A.pg.click('#phf [value=save]'); await A.pg.waitForTimeout(300); ok('10 and has to be chosen', await A.pg.locator('#phf').count() === 1 && !(await A.get('properties', 'p1')).defects?.length);
    await A.ctx.close();
  }
  { // 9. backup
    const A = await phone({}, { rooms: [room()] }); await A.pg.goto(U + '#/'); await A.pg.reload(); await A.pg.waitForSelector('.icon-btn.todo'); await A.pg.click('.icon-btn.todo'); await A.pg.waitForSelector('#bkdue'); await A.pg.waitForTimeout(700);
    const y = await A.pg.evaluate(() => [document.querySelector('#bkhead').getBoundingClientRect().top, document.querySelector('.top').getBoundingClientRect().bottom, document.querySelector('#exp').getBoundingClientRect().bottom, innerHeight]);
    ok('9 with a backup due, Settings opens at Backup, clear of the top bar', y[0] >= y[1] - 1 && y[0] < 200 && y[2] <= y[3], y);
    ok('9 it says no backup has been made', /Last backed up: never/.test(await A.text('#bklast')));
    await A.pg.click('#exp'); await A.pg.waitForSelector('#shareb'); ok('9 the file is described by what is in it', /1 property with 0 photos/.test(await A.text('dialog')), await A.text('dialog'));
    await A.pg.click('#shareb'); await A.pg.waitForTimeout(500);
    ok('9 afterwards it says so, and stays', /Backed up\. 1 property/.test(await A.text('#bkok')) && await A.pg.locator('#bkdue').count() === 0);
    ok('9 with the date', /Last backed up .*20\d\d/.test(await A.text('#bklast')), await A.text('#bklast'));
    /* The page was left scrolled down at Backup, and a reload puts that back when the browser gets there first. Start from the top, so this only catches the app itself jumping to Backup */
    await A.pg.evaluate(() => scrollTo(0, 0)); await A.pg.waitForTimeout(150);
    await A.go('settings'); await A.pg.waitForSelector('#bklast'); ok('9 the date is there next time', /Last backed up .*20\d\d/.test(await A.text('#bklast')) && await A.pg.evaluate(() => scrollY) === 0);
    // 10. the wrong file to restore, and deleted properties
    for (const [n, buf] of [['photo.jpg', PX], ['other.json', Buffer.from('{"a":1}')], ['null.json', Buffer.from('null')]]) { A.dlg.length = 0; const fc = A.pg.waitForEvent('filechooser'); await A.pg.click('#imp'); await (await fc).setFiles({ name: n, mimeType: 'application/json', buffer: buf }); await A.pg.waitForTimeout(400);
      ok(`10 restoring ${n}: told plainly it isn't a backup`, A.dlg.length === 1 && /isn't a Point Survey backup, so nothing has been changed/.test(A.dlg[0]) && !/JSON|token/.test(A.dlg[0]), A.dlg); }
    await A.pg.evaluate(async () => { const { db } = await import('/db.js'); await db.del('settings', 'lastBackup'); const p = await db.get('properties', 'p1'); await db.put('properties', { ...p, deleted: true }); });
    await A.go(''); ok('10 only a deleted property: no backup is due', await A.pg.locator('.icon-btn.todo').count() === 0);
    await A.ctx.close();
  }
  { // 10. check-out highlight
    const it = n => ({ id: 'i' + n, name: 'Item ' + n, c: 'Good', cl: 'Clean' }), out = Object.fromEntries([1, 2, 3, 4].map(n => ['i' + n, { c: n < 3 ? 'Poor' : 'Good', cl: 'Clean' }]));
    const A = await phone({ status: 'let', inv: { date: '2026-01-01', lockedAt: OLD, rooms: { k: [1, 2, 3, 4].map(it) }, out: { date: '2026-12-01', items: out } } }, { rooms: [room()] }); await A.go('p/p1/print/checkout');
    const bg = await A.pg.$$eval('.inv-room tbody tr', a => a.map(r => getComputedStyle(r.cells[0]).backgroundColor)); ok('10 worse rows are highlighted, shaded or not, and only those', bg[0] === 'rgb(254, 226, 226)' && bg[1] === bg[0] && bg[2] !== bg[0] && bg[3] !== bg[0], bg);
    await A.ctx.close();
  }
  ok('no page errors', !errs.length, errs);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.stack); await b?.close(); process.exit(1); });

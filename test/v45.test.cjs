// v45 "a deal anyone can read": buy-to-let mortgage and cash modes, what the verdict is based on, the target beside it, words explained,
// the Deal button, flagged defects, problems from the room page, readable small print, a preview before standard items go in
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? ''))); if (!c) fails++; };
const U0 = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`), seen = [];
async function app(name = 'A', cloud = new Cloud()) {
  const A = await phone(cloud, name); seen.push([cloud, A]); const pg = A.pg; pg.setDefaultTimeout(8000);
  A.open = async (h, sel) => { await pg.goto(U0 + '#/' + h); await pg.reload(); await pg.waitForSelector(sel || (/^p\//.test(h) ? '#tab > :not([hidden])' : 'main')); };
  A.text = async s => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  A.prop = () => A.get('properties', 'p1');
  A.until = async (f, ms = 6000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(60); } while (Date.now() - t < ms); return v; };
  A.sees = (s, re) => A.until(async () => re.test(await A.text(s).catch(() => '')));
  A.set = async (s, v) => { const l = pg.locator(s).first(); if (await l.evaluate(e => e.tagName) === 'SELECT') await l.selectOption(v); else { await l.fill(v); await l.blur(); } };
  A.verdict = () => A.text('.verdict .vbadge');
  return A;
}
const part = async (n, f) => { try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.message.slice(0, 400)); } };
const base = { gdv: 135000, rent: 900, worksSource: 'manual', worksManual: 20000, legal: 2000, survey: 700, running: 8, voids: 5, insurance: 350, licence: 199, stressCover: 125, minNet: 100 };
const btl = { ...base, fund: 'btl', deposit: 25, refiRate: 6, stressRate: 8, productFee: 1, minRoi: 5 };
const fine = { walls: 'ok' }, nums = t => t.match(/-?£[\d,]+|\d+(?:\.\d+)?%/g) || [];
(async () => {
  await part('1 mortgage', async () => {
    /* £100,000 on a 25% deposit, £20,000 of works, 6% interest-only, 1% product fee paid in cash, £900 rent
       Stamp duty: 5% x 100,000 = 5,000. Loan 75,000, fee 750
       Cash: 25,000 + 5,000 + 2,000 + 700 + 20,000 + 750 = 53,450
       Year: rent 10,800 - interest 4,500 - 8% running 864 - 5% voids 540 - insurance 350 - licence 199 = 4,347, so 362 a month and 4,347 / 53,450 = 8.1%
       Yield on cost: 10,800 / (100,000 + 5,000 + 2,700 + 20,000 + 750 = 128,450) = 8.4%
       Stress test: 75,000 x 8% x 1.25 / 12 = 625 a month needed, 900 received */
    const A = await app(), pg = A.pg; await A.put('properties', prop({ price: 100000, deal: btl }));
    await A.open('p/p1/deal', '#cashin'); let t = await A.text('#tab');
    ok('1 mortgage: cash needed £57,440 (v55: £53,450 plus £3,990 for 6 months empty: £1,740 bills and £2,250 mortgage interest, as the works are 20% of the price)', /Cash you need £57,440/.test(await A.text('#cashin')), await A.text('#cashin'));
    ok('1 mortgage: £362 a month, 7.6% back, 8.2% yield (v55: was 8.1% and 8.4% before the months empty were counted)', /£362/.test(await A.text('#mprofit')) && /7\.6%/.test(t) && /8\.2%/.test(t), t.slice(0, 900));
    ok('1 mortgage: rent covers it at the stress rate, £625 needed', /£625/.test(await A.text('#stress')), await A.text('#stress'));
    ok('1 mortgage: one plain sentence says it', /At £100,000 this makes about £362 a month after costs, an? 7\.6% return on the £57,440 you put in/.test(await A.text('.verdict')), await A.text('.verdict'));
    /* The highest price: at P the cash is .25P + .05P + 2,700 + 20,000 + .0075P = .3075P + 22,700 and the year is 8,847 - .045P; 5% of the cash is .015375P + 1,135, so P = 7,712 / .060375 = 127,735 at a flat 5%.
       Above £125,000 stamp duty is 7%, 2% x (P - 125,000) more: 7,712 + 125 = 7,837 over .061375 = 127,690, shown rounded down to £127,500 */
    // v57 (item 1): a house being worked on is owned, so it has no "offer up to": the figure is checked at viewing, then the house goes back to Works
    ok('1 mortgage: no offer limit on a house already owned (v57)', await pg.locator('#maxoffer').count() === 0);
    await A.patch('properties', 'p1', { status: 'viewing' }); await A.open('p/p1/deal', '#cashin');
    ok('1 mortgage: offer up to £123,500 (v55: was £127,500)', /£123,500/.test(await A.text('#maxoffer')), await A.text('#maxoffer'));
    await A.patch('properties', 'p1', { status: 'works' }); await A.open('p/p1/deal', '#cashin'); t = await A.text('#tab');
    ok('1 mortgage: no bridge or refinance words or inputs', !/bridg|refinanc|left in|GDV/i.test((await pg.evaluate(() => { const c = document.querySelector('#tab').cloneNode(true); c.querySelectorAll('#fundwhy, #habitable').forEach(x => x.remove()); return c.innerText; })).replace(/Bridge, then refinance/, '').replace(/Cash, then refinance/, '') /* v59: a fourth way to pay, in the same list */) /* v55: the line on lenders and a habitable house, and the one saying why a bridge gives another verdict, name the bridge on purpose */ && await pg.locator('[data-d=bridgeLtv],[data-d=refiLtv],[data-d=target]').count() === 0, t.match(/.{30}(bridg|refinanc|left in|GDV).{30}/gi));
    ok('1 mortgage: the verdict is on profit and return', await A.verdict() === 'GO', await A.verdict());
    await A.set('[data-d=rent]', '600'); ok('1 mortgage: a rent below the stress test says so', await A.sees('#stress', /doesn't cover this mortgage/), await A.text('#stress'));
    ok('1 mortgage: and the deal is no longer a GO', await A.verdict() !== 'GO', await A.verdict()); await A.ctx.close();
  });
  await part('1 cash', async () => {
    /* The same house for cash: 100,000 + 5,000 + 2,700 + 20,000 = 127,700. Year 4,347 + 4,500 interest = 8,847: 737 a month, 6.9%
       Offer: 8,847 / 5% = 176,940 to put in; less 22,700 = 154,240 = P + .05P + .02(P - 125,000), so P = 156,740 / 1.07 = 146,486, shown as £146,000 */
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'viewing', price: 100000, deal: { ...btl, fund: 'cash' } })); await A.open('p/p1/deal', '#cashin'); const t = await A.text('#tab');
    ok('1 cash: £129,440 in, £737 a month, 6.8% (v55: was £127,700 and 6.9% before 6 months of empty bills, £1,740)', /Cash you need £129,440/.test(await A.text('#cashin')) && /£737/.test(await A.text('#mprofit')) && /6\.8%/.test(t), t.slice(0, 900));
    /* v56: the empty months count in proportion to the works (none at 5% of the price, all at 15%), not all of them past 10%. At £145,000 the £20,000
       of works are 13.8% of the price: 88% of the 6 months, £1,530 of bills. Cash in 145,000 + 7,650 + 22,700 + 1,530 = 176,880; 5% of it is £8,844, under the
       £8,847 a year, so the deal still works at the £145,000 price limit (the top is about £145,050) */
    ok('1 cash: the numbers work up to the £145,000 price limit (v56: empty months in proportion to the works; v55: offer up to £144,500, v45: £146,000)', /numbers work at your price limit £145,000/.test(await A.text('#maxoffer')), await A.text('#maxoffer'));
    ok('1 cash: no mortgage inputs or stress test', await pg.locator('#stress,[data-d=refiRate],[data-d=deposit]').count() === 0 && !/Mortgage interest/.test(t));
    await A.ctx.close();
  });
  await part('1 bridge stays put', async () => {
    const c = new Cloud(), A = await app('A', c), pg = A.pg; await A.put('properties', prop({ price: 82000, deal: { gdv: 135000, rent: 825, worksSource: 'manual', worksManual: 28000 } }));
    await A.open('p/p1/deal', '.verdict'); const was = nums(await A.text('#tab'));
    // the figures v44 gave for this deal, checked by hand by a test user
    ok('1 bridge: the same figures as v44 (v57: less the £83,500 max price, which a house already owned no longer shows)', ['£124,364', '£63,588', '£23,114', '£1,544', '6.7%'].every(x => was.includes(x)) && !was.includes('£83,500'), was);
    ok('1 bridge: nothing is chosen for a property that had no choice', await pg.locator('#fund').inputValue() === 'bridge' && !(await A.prop()).deal.fund);
    await A.open('settings', '[name=d_fund]'); await A.set('[name=d_fund]', 'cash'); await pg.locator('form:has([name=d_fund]) button.primary').last().click().catch(() => {}); await nap(300);
    await A.open('p/p1/deal', '.verdict'); ok('1 bridge: the Settings default does not move it', JSON.stringify(nums(await A.text('#tab'))) === JSON.stringify(was) && await pg.locator('#fund').inputValue() === 'bridge', nums(await A.text('#tab')));
    await A.set('#fund', 'btl'); await pg.waitForSelector('#cashin'); ok('1 the choice is saved on the property', (await A.until(async () => (await A.prop()).deal.fund === 'btl')) === true);
    await A.signIn(); await A.sync(); const B = await app('B', c); await B.signIn(); await B.sync(); ok('1 and syncs', (await B.prop()).deal.fund === 'btl');
    await A.set('#fund', 'bridge'); await pg.waitForSelector('#cashin', { state: 'detached' }); ok('1 going back to bridge gives the same figures again', JSON.stringify(nums(await A.text('#tab'))) === JSON.stringify(was), nums(await A.text('#tab')));
    // a new property takes the default
    await A.open('new', 'form'); await pg.fill('[name=address]', '9 New Road'); await pg.locator('form button.primary').last().click();
    const n = await A.until(async () => (await A.all('properties')).find(p => p.address === '9 New Road')); ok('1 a new property takes the default', n?.deal?.fund === 'cash', n); await A.ctx.close(); await B.ctx.close();
  });
  await part('2 coverage', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'viewing', price: 100000, deal: btl })); for (let i = 1; i < 5; i++) await A.put('rooms', room({ id: 'r' + i, name: 'Room ' + i, order: i, length: 4, width: 3, ...(i < 3 ? { cond: fine } : {}) }));
    await A.open('p/p1/deal', '.verdict'); let t = await A.text('.verdict');
    ok('2 it says how many rooms it is based on', /Based on 2 of 4 rooms/.test(t), t); ok('2 and is held at MAYBE, with the reason', await A.verdict() === 'MAYBE' && /Held at MAYBE: only 2 of 4 rooms have been looked at/.test(t), t);
    await pg.click('#vcover a'); await pg.waitForSelector('#roomstodo'); t = await A.text('#tab'); ok('2 the link lists just the rooms not looked at', /Room 3/.test(t) && /Room 4/.test(t) && !/Room 1|Room 2/.test(t), t.slice(0, 500));
    await A.open('p/p1/r/r3', '[data-callok]'); await pg.click('[data-callok]'); ok('2 one tap says a room needs nothing', !!await A.until(async () => Object.values((await A.get('rooms', 'r3')).cond || {}).length > 2));
    // v47: unanswered viewing checks hold a GO too, so they are answered here and only the rooms decide
    await A.patch('properties', 'p1', { checks: await pg.evaluate(async () => Object.fromEntries((await import('./data.js')).VIEWING_CHECKS.flatMap(([g, items]) => items.map(x => [`${g}|${x}`, { s: 'ok' }])))) });
    await A.open('p/p1/deal', '.verdict'); ok('2 three of four is enough for a GO', await A.verdict() === 'GO' && /Based on 3 of 4/.test(await A.text('.verdict')), await A.text('.verdict'));
    for (const s of ['bought', 'works', 'let']) { await A.patch('properties', 'p1', { status: s }); await A.patch('rooms', 'r2', { cond: {} }); await A.open('p/p1/deal', '.verdict'); ok(`2 not held once the house is ${s}`, await A.verdict() === 'GO', await A.text('.verdict')); }
    await A.ctx.close();
  });
  await part('3 target', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop({ price: 82000, deal: { gdv: 135000, rent: 825, worksSource: 'manual', worksManual: 28000 } })); await A.open('p/p1/deal', '.verdict');
    ok('3 the targets are beside the verdict', /£25,000 or less left in and £100 or more a month/.test(await A.text('#vtarget')), await A.text('.verdict'));
    await pg.click('#vtarget button'); ok('3 Change targets goes to the input', await A.until(() => pg.evaluate(() => document.activeElement?.dataset.d === 'target')));
    await A.until(() => pg.locator('#vstick').isVisible()); ok('3 the verdict stays in view while editing', await pg.locator('#vstick').isVisible() && /GO/.test(await A.text('#vstick')));
    await A.set('[data-d=target]', '10000'); ok('3 and changes with the figures', await A.sees('#vstick', /MAYBE|NO/), await A.text('#vstick'));
    await A.set('[data-d=price]', '70,000'); ok('3 the price can be changed on Deal', await A.until(async () => (await A.prop()).price === 70000) && /£70,000/.test(await A.text('#tab')), (await A.prop()).price);
    ok('3 stamp duty follows it: 5% of £70,000', /£3,500/.test(await A.text('#tab'))); await A.ctx.close();
  });
  await part('4 words', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'accepted', price: 82000, deal: { gdv: 135000, rent: 825, worksSource: 'manual', worksManual: 28000 } })); await A.put('rooms', room({ length: 4, width: 3 }));
    await A.open('p/p1/deal', '.verdict'); const g = pg.locator('.verdict .glb').first(), box = await g.evaluate(e => { const b = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); return [Math.max(b.width, parseFloat(a.width) || 0), Math.max(b.height, parseFloat(a.height) || 0), e.tagName, e.getAttribute('aria-label')]; });
    ok('4 the ? is a real button, 44px, with a name', box[0] >= 44 && box[1] >= 44 && box[2] === 'BUTTON' && /\w/.test(box[3] || ''), box);
    await g.focus(); await pg.keyboard.press('Enter'); await pg.waitForSelector('dialog.gloss[open]'); ok('4 it opens from the keyboard and explains', (await A.text('dialog.gloss')).length > 60);
    await pg.keyboard.press('Escape'); await pg.waitForSelector('dialog.gloss', { state: 'detached' }); ok('4 Escape closes it and gives focus back', await g.evaluate(e => document.activeElement === e));
    await g.click(); await pg.waitForSelector('dialog.gloss[open]'); await pg.mouse.click(5, 5); await pg.waitForSelector('dialog.gloss', { state: 'detached' }); ok('4 so does a tap outside', true);
    for (const h of ['p/p1/works', 'p/p1/checks', 'p/p1/buy', 'p/p1/let', 'settings']) { await A.open(h, 'main'); ok(`4 words are explained on ${h.split('/').pop()}`, await A.until(async () => await pg.locator('.glb:visible, .words:visible').count() > 0)); }
    await A.ctx.close();
  });
  await part('5 finding your way', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'viewing', price: 82000, deal: { gdv: 135000, rent: 825 }, defects: [{ id: 'd1', element: 'Damp', roomId: 'r1', desc: 'Tide mark', sev: 3, created: '2026-12-01' }] })); await A.put('rooms', room({ length: 4, width: 3 }));
    await A.open('p/p1/works'); await pg.click('#moretabs'); await pg.waitForSelector('#moretabs', { state: 'detached' }); await pg.click('.bnav a:has-text("Deal")');
    ok('5 the Deal button opens Deal, not Purchase', await A.until(async () => /p1\/deal$/.test(pg.url())), pg.url());
    await A.open('p/p1/overview', '#flagged'); ok('5 an open defect counts as flagged', /^1 issue flagged.*1 urgent/.test(await A.text('#flagged')), await A.text('#flagged'));
    await A.open('p/p1/r/r1', '#rprob'); ok('5 the room shows its defects', /Tide mark/.test(await A.text('#rdefects')));
    await pg.click('#rprob'); await pg.waitForSelector('dialog[open]'); ok('5 and has a way to log one', /problem|wrong|defect/i.test(await A.text('dialog[open]')), await A.text('dialog[open]')); await A.ctx.close();
  });
  await part('6 small print', async () => {
    const A = await app(), pg = A.pg; await pg.setViewportSize({ width: 320, height: 640 }); await A.put('properties', prop({ status: 'viewing', price: 82000, deal: btl })); const rs = [['Hall', 1, 3.4], ['Front', 3.6, 3.4], ['Kitchen', 2.6, 3], ['Bedroom', 4, 3.4]];
    for (let i = 0; i < 4; i++) await A.put('rooms', room({ id: 'r' + i, name: rs[i][0], length: rs[i][1], width: rs[i][2], order: i }));
    await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'skimw', desc: 'Skim walls', unit: 'm²', qtyMode: 'auto', qty: 1, rate: 14, status: 'planned', trade: 'Plasterer', created: '2026-12-01' });
    const small = () => pg.evaluate(() => { const out = new Set(), w = document.createTreeWalker(document.body, 4); let t; while (t = w.nextNode()) { const e = t.parentElement, b = e.getBoundingClientRect(); if (!t.textContent.trim() || b.width < 2 || b.height < 2 || e.closest('script,style')) continue; const f = parseFloat(getComputedStyle(e).fontSize) * (e.ownerSVGElement ? e.ownerSVGElement.getScreenCTM().a : 1); if (f < 10.95) out.add(f.toFixed(1) + ' ' + t.textContent.trim().slice(0, 20)); } return [...out]; });
    const over = () => pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const spill = () => pg.evaluate(() => { const out = []; for (const box of document.querySelectorAll('.verdict, .kv > div, .stat')) { const r = box.getBoundingClientRect(), w = document.createTreeWalker(box, 4); let t; while (t = w.nextNode()) { const g = document.createRange(); g.selectNodeContents(t); if (t.textContent.trim() && [...g.getClientRects()].some(b => b.width && (b.right > r.right + 1 || b.left < r.left - 1))) out.push(t.textContent.trim().slice(0, 30)); } } return out; });
    for (const h of ['overview', 'rooms', 'plan', 'checks', 'works', 'deal', 'buy', 'photos', 'reports', 'let']) { await A.open('p/p1/' + h); await nap(150); const s = await small(); ok(`6 ${h}: nothing under 11px, nothing off the side at 320px`, !s.length && await over() <= 0, [s, await over()]); }
    await A.open('p/p1/plan', 'svg.plan'); const inside = () => pg.evaluate(() => [...document.querySelectorAll('svg.plan .proom')].filter(g => { const r = g.querySelector('rect,polygon').getBoundingClientRect(); return [...g.querySelectorAll('text')].some(t => { const b = t.getBoundingClientRect(); return b.width && (b.left < r.left - 1 || b.right > r.right + 1); }); }).map(g => g.textContent.trim()));
    ok('6 room names stay inside their rooms on the plan', !(await inside()).length, await inside()); for (const [w, h] of [[844, 390], [320, 640], [844, 390], [390, 664]]) { await pg.setViewportSize({ width: w, height: h }); await nap(200); } ok('6 and still do after the phone is turned', !(await inside()).length, await inside());
    await pg.setViewportSize({ width: 320, height: 640 });
    for (const fund of ['btl', 'bridge']) { await A.patch('properties', 'p1', { deal: { ...btl, fund } }); await A.open('p/p1/deal', '.verdict'); await pg.evaluate(() => { document.documentElement.style.fontSize = '150%'; }); await nap(150); ok(`6 ${fund}: the verdict and price rows hold together at 150% text on 320px`, await over() <= 0 && !(await spill()).length && await pg.evaluate(() => [...document.querySelectorAll('.verdict p')].every(p => p.getBoundingClientRect().width > 200)), [await over(), await spill()]); }
    ok('6 inputs are 16px or more', !(await pg.evaluate(() => [...document.querySelectorAll('input:not([type=checkbox]),select')].filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).length))); await A.ctx.close();
  });
  await part('7 standard items', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'viewing', price: 82000 })); await A.put('rooms', room({ id: 'r1', name: 'Front', length: 4, width: 3 })); await A.put('rooms', room({ id: 'r2', name: 'Kitchen', type: 'kitchen', length: 3, width: 3, order: 1 }));
    await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'skimw', desc: 'Skim walls', unit: 'm²', qtyMode: 'auto', qty: 1, rate: 14, status: 'planned', trade: 'Plasterer', created: '2026-12-01' });
    await A.open('p/p1/works', '#genall'); await pg.click('#genall'); await pg.waitForSelector('#stdadd'); const s = await A.text('#stdsum'), n = +s.match(/^(\d+)/)[1], to = s.match(/to £([\d,]+)/)[1];
    ok('7 it says how many and how much first, and adds nothing', n > 1 && /about £[\d,]+ with contingency/.test(s) && (await A.all('works')).length === 1, s);
    await pg.locator('#stdlist [data-i]').first().uncheck(); ok('7 one can be left out', await A.sees('#stdsum', new RegExp(`^${n - 1} item`)), await A.text('#stdsum')); await pg.locator('#stdlist [data-i]').first().check(); await A.sees('#stdsum', new RegExp(`^${n} item`));
    await pg.click('#stdno'); ok('7 Cancel adds nothing', (await A.all('works')).length === 1); await pg.click('#genall'); await pg.click('#stdadd'); ok('7 Add adds what it said', await A.until(async () => (await A.all('works')).length === n + 1));
    ok('7 and the total is the one it gave', await A.sees('.stats', new RegExp('£' + to)), [to, await A.text('.stats')]);
    await pg.click('.toast button:has-text("Undo")'); ok('7 Undo takes them off', await A.until(async () => { const w = await A.all('works'); return w.length === 1 && w[0].id === 'w1'; })); await A.ctx.close();
  });
  const errs = seen.flatMap(([, A]) => A.errs); ok('no page errors', !errs.length, errs); ok('no stray requests', !seen.flatMap(([c]) => c.stray).length);
  await close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();

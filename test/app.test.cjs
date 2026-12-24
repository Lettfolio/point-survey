// Point Survey checks, run on an emulated iPhone 14 against a local copy of the app.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/app.test.cjs
// Needs Playwright with Chromium (require('playwright')). Exits non-zero if any check fails.
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
let b;
(async () => {
  b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  let onDialog = d => d.dismiss(); pg.on('dialog', d => onDialog(d));
  await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(2000);
  const pid = await pg.evaluate(() => location.hash.split('/')[2]);
  const go = async t => { await pg.goto(`${U}#/p/${pid}/${t}`); await pg.waitForTimeout(700); };
  const prop = () => pg.evaluate(async pid => { const { db } = await import('/db.js'); return db.get('properties', pid); }, pid);
  const patch = f => pg.evaluate(async ([pid, f]) => { const { db } = await import('/db.js'); const p = await db.get('properties', pid); await db.put('properties', { ...p, ...f }); }, [pid, f]);
  const works = () => pg.evaluate(async pid => { const { db } = await import('/db.js'); return db.byProp('works', pid); }, pid);
  const tabs = () => pg.evaluate(() => [...document.querySelectorAll('nav.tabs a')].map(a => a.textContent));
  const setD = async (k, v) => { await pg.fill(`[data-d=${k}]`, String(v)); await pg.dispatchEvent(`[data-d=${k}]`, 'change'); await pg.waitForTimeout(300); };

  // every tab and print view opens without errors
  for (const t of ['overview', 'buy', 'rooms', 'plan', 'works', 'builders', 'costs', 'deal', 'utilities', 'checks', 'defects', 'snags', 'inventory', 'let', 'photos', 'report', 'walk', 'edit', 'print/sow', 'print/builder', 'print/owner', 'print/refi', 'print/inventory']) await go(t);
  ok('every tab and PDF opens without a page error', !errs.length, errs);

  // failed save shows the red bar, and a later save still goes through
  await go('deal');
  await pg.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw new DOMException('q', 'QuotaExceededError'); }; });
  await setD('reservation', 4321);
  ok('failed save shows "Not saved"', /Not saved/.test(await pg.evaluate(() => document.getElementById('saveerr')?.textContent || '')));
  await pg.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
  await setD('pack', 998);
  ok('a later Deal save still works', (await prop()).deal?.pack === 998, (await prop()).deal);

  // a synced change made while a screen is open survives an edit on that screen
  await go('deal');
  await pg.evaluate(async pid => { const { db } = await import('/db.js'); const p = await db.get('properties', pid); p.deal = { ...p.deal, legal: 1234 }; await db.dropQueued('properties:' + pid); /* already uploaded: a cloud copy never replaces an edit still waiting to go up */ await db.put('properties', p, { sync: true }); }, pid);
  await setD('survey', 555);
  ok('stale screen keeps a synced change', (await prop()).deal?.legal === 1234 && (await prop()).deal?.survey === 555, (await prop()).deal);

  // Deal verdict
  await setD('gdv', 140000); await setD('rent', 670); await setD('target', 50000);
  ok('rent limits the mortgage when cover fails', /rent limits the mortgage/i.test(await pg.$eval('#dealout', e => e.textContent)));
  await setD('refiLtv', 750);
  ok('LTV clamps to 100', (await prop()).deal?.refiLtv === 100, (await prop()).deal?.refiLtv);
  await setD('refiLtv', 75);

  // stage tabs
  await patch({ status: 'accepted' }); await go('overview'); await pg.reload(); await pg.waitForTimeout(700); const T = await tabs();
  ok('Offer accepted shows Problems and Utilities', ['Problems', 'Utilities'].every(x => T.includes(x)), T);
  await patch({ status: 'viewing' }); await go('overview'); await pg.reload(); await pg.waitForTimeout(700);
  await pg.click('#moretabs'); await pg.waitForTimeout(300); await pg.reload(); await pg.waitForTimeout(700);
  ok('"More" survives a reload', (await tabs()).includes('Fewer'), await tabs());
  await pg.click('#lesstabs'); await pg.waitForTimeout(300);
  await patch({ status: 'bought' });

  // inputs
  await go('edit'); await pg.fill('input[name=price]', '85k'); await pg.click('#pf .btn.primary'); await pg.waitForTimeout(700);
  ok('"85k" saves as 85000', (await prop()).price === 85000, (await prop()).price);
  const rid = await pg.evaluate(async pid => { const { db } = await import('/db.js'); return (await db.byProp('rooms', pid)).find(x => x.type === 'bedroom').id; }, pid);
  await pg.goto(`${U}#/p/${pid}/r/${rid}`); await pg.waitForTimeout(700);
  await pg.fill('#rf input[name=length]', '12 2'); await pg.dispatchEvent('#rf input[name=length]', 'change'); await pg.waitForTimeout(500);
  ok('"12 2" reads as 12 ft 2 in (3.71 m)', (await pg.$eval('#rf input[name=length]', x => x.value)) === '3.71');

  // stage payments never exceed the contract
  onDialog = d => d.accept();
  await go('builders'); await pg.click('#ststd'); await pg.waitForTimeout(700);
  for (let i = 0; i < 8; i++) { const btn = await pg.$('[data-spay]'); if (!btn) break; await btn.click(); await pg.waitForTimeout(500); }
  const p1 = await prop(), paid = (p1.payments || []).filter(x => x.builderId === p1.contractor).reduce((t, x) => t + x.amount, 0);
  const sum = await pg.evaluate(() => +document.querySelector('.stats .stat span').textContent.replace(/[^0-9]/g, ''));
  const ret = Math.round(sum * (p1.contract.retentionPct ?? 5) / 100);
  ok('stages pay exactly the contract less retention', Math.abs(paid - (sum - ret)) <= 1, { paid, sum, ret });
  onDialog = d => d.dismiss();
  await pg.evaluate(() => { const d = document.querySelector('details[data-fold=pc]'); if (d) d.open = true; }); // v55: Practical completion is a row that opens
  await pg.fill('#pc input[data-cf=pcDate]', '2099-01-10'); await pg.dispatchEvent('#pc input[data-cf=pcDate]', 'change'); await pg.waitForTimeout(600);
  await pg.click('#retpay'); await pg.waitForTimeout(500);
  const held = await pg.locator('dialog.sure [data-no]').count(); if (held) await pg.click('dialog.sure [data-no]'); await pg.waitForTimeout(300); // v57: the app's own dialog, with Hold as the default
  ok('early retention needs a yes', !((await prop()).payments || []).some(x => x.desc === 'Retention released'));

  // defects: works are picked, not guessed
  await go('defects');
  await pg.selectOption('#dff select[name=element]', 'Windows and doors'); await pg.fill('#dff input[name=desc]', 'Rear door sticks');
  await pg.click('#dff button[value=nophoto]'); await pg.waitForTimeout(600);
  const pick = await pg.$eval('#dwf', f => ({ opts: f.querySelectorAll('label.tick input:not([name=custom])').length, ticked: [...f.querySelectorAll('label.tick input:not([name=custom])')].filter(i => i.checked).length }));
  ok('defect works picker lists works with none pre-ticked', pick.opts > 0 && pick.ticked === 0, pick);
  await pg.evaluate(() => { const f = document.getElementById('dwf'); for (const l of f.querySelectorAll('label.tick')) l.querySelector('input').checked = /rear door/i.test(l.textContent); });
  await pg.click('#dwf .btn.primary'); await pg.waitForTimeout(900);
  const dw = (await works()).filter(w => w.defectId);
  ok('only the ticked work is added', dw.length === 1 && dw[0].key === 'backdoor', dw.map(w => w.key));

  // double counting
  await pg.evaluate(async pid => { const { db } = await import('/db.js'); await db.put('works', { id: 'tst-eicr', propertyId: pid, roomId: null, key: 'eicr', desc: 'EICR certificate', qty: 1, rate: 150, unit: 'item', status: 'planned', created: new Date().toISOString() }); await db.put('works', { id: 'tst-cu', propertyId: pid, roomId: null, key: 'cu', desc: 'Consumer unit', qty: 1, rate: 450, unit: 'item', status: 'quoted', created: new Date().toISOString() }); await db.put('works', { id: 'tst-rw', propertyId: pid, roomId: null, key: 'rewire', desc: 'Full rewire', qty: 1, rate: 4800, unit: 'item', status: 'planned', created: new Date().toISOString() }); }, pid);
  await go('works');
  ok('Works flags items counted twice', !!(await pg.$('#dedupe')));
  await pg.click('#dedupe'); await pg.waitForTimeout(600);
  ok('planned duplicates removed, quoted ones kept', !(await works()).some(w => w.id === 'tst-eicr') && (await works()).some(w => w.id === 'tst-cu'));

  // builder pack readiness
  await patch({ quoteBy: '', access: '' }); await go('print/builder');
  // v58.1: waits for the pack itself (WebKit in CI could read the page before it was drawn), then reads it
  const notReady = await pg.waitForFunction(() => document.querySelector('article.print') && /Not ready to send/.test(document.body.textContent), null, { timeout: 8000 }).then(() => true, () => false);
  ok('builder pack says not ready without contact details', notReady, notReady || (await pg.textContent('body')).replace(/\s+/g, ' ').slice(0, 300));

  // property delete needs the word typed
  onDialog = d => d.type() === 'prompt' ? d.accept('wrong') : d.dismiss();
  await go('edit'); await pg.click('#delp'); await pg.waitForTimeout(700);
  ok('wrong word does not delete the property', !!(await prop()));

  ok('no page errors during the run', !errs.length, errs);
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed');
  process.exit(fails ? 1 : 0);
})().catch(async e => { console.log(`FAIL  test run stopped: ${e.message}`); await b?.close(); process.exit(1); });

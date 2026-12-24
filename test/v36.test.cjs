// v36 "trust the numbers": unsized works lines hold the verdict, feet and inches with fractions, late extras in stage payments,
// portfolio = Deal with recorded costs, double counts, scan review sheet (wide opening, floor step, untick, Undo), plan PDF pages.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/v36.test.cjs
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const fs = require('fs'), os = require('os'), path = require('path');
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };

// A raw LiDAR-style mesh: a 4 x 3.5 m room and a 3 x 3 m room, 10 cm wall between, joined by an opening `w` wide and `head` high.
// The second floor is `step` lower. Floors face up, ceilings face down, walls stand upright, in 5 cm squares.
function twoRooms({ w, step = 0, head = 2 }) {
  const st = .05, P = [], quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  const flat = (x0, x1, z0, z1, y, up) => { for (let i = 0; i < Math.round((x1 - x0) / st); i++) for (let j = 0; j < Math.round((z1 - z0) / st); j++) { const x = x0 + i * st, z = z0 + j * st, a = [x, y, z], b = [x + st, y, z], c = [x + st, y, z + st], d = [x, y, z + st]; up ? quad(a, d, c, b) : quad(a, b, c, d); } };
  const room = (x0, x1, z1, y, h, door) => { flat(x0, x1, 0, z1, y, true); flat(x0, x1, 0, z1, y + h, false);
    for (let k = 0; k < Math.round(h / st); k++) { const Y = y + k * st, T = Y + st;
      for (let i = 0; i < Math.round((x1 - x0) / st); i++) for (const z of [0, z1]) { const x = x0 + i * st; quad([x, Y, z], [x + st, Y, z], [x + st, T, z], [x, T, z]); }
      for (let j = 0; j < Math.round(z1 / st); j++) for (const x of [x0, x1]) { const z = j * st; if (x === door && z >= .5 - 1e-6 && z < .5 + w - 1e-6 && Y < head - 1e-6) continue; quad([x, Y, z], [x, Y, z + st], [x, T, z + st], [x, T, z]); } } };
  room(0, 4, 3.5, 0, 2.6, 4); room(4.1, 7.1, 3, -step, 2.6, 4.1); flat(4, 4.1, .5, .5 + w, 0, true);
  const a = new Float32Array(P), bin = Buffer.from(a.buffer), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; a.forEach((v, i) => { mn[i % 3] = Math.min(mn[i % 3], v); mx[i % 3] = Math.max(mx[i % 3], v); });
  let jb = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ bufferView: 0, componentType: 5126, count: a.length / 3, type: 'VEC3', min: mn, max: mx }], bufferViews: [{ buffer: 0, byteLength: bin.length }], buffers: [{ byteLength: bin.length }] }));
  jb = Buffer.concat([jb, Buffer.alloc((4 - jb.length % 4) % 4, 0x20)]);
  const h = Buffer.alloc(20); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jb.length + bin.length, 8); h.writeUInt32LE(jb.length, 12); h.writeUInt32LE(0x4E4F534A, 16);
  const c = Buffer.alloc(8); c.writeUInt32LE(bin.length, 0); c.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([h, jb, c, bin]);
}
let b;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-')), glb = (n, o) => { const f = path.join(dir, n); fs.writeFileSync(f, twoRooms(o)); return f; };
  b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' }); const pg = await ctx.newPage();
  const errs = [], dlg = []; let yes = true; pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => { dlg.push(d.message()); yes ? d.accept() : d.dismiss(); });
  await pg.addInitScript(() => {
    const open = () => new Promise((r, j) => { const q = indexedDB.open('point-survey'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
    window.__all = async s => { const d = await open(); return new Promise(r => { const q = d.transaction(s).objectStore(s).getAll(); q.onsuccess = () => { d.close(); r(q.result); }; }); };
    window.__do = async (s, puts, dels = []) => { const d = await open(); return new Promise((r, j) => { const t = d.transaction(s, 'readwrite'), o = t.objectStore(s); dels.forEach(k => o.delete(k)); puts.forEach(x => o.put(x)); t.oncomplete = () => { d.close(); r(); }; t.onerror = () => j(t.error); }); };
  });
  await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(1500);
  const pid = await pg.evaluate(() => location.hash.split('/')[2]);
  const go = async h => { await pg.goto(`${U}#/p/${pid}/${h}`); await pg.reload(); await pg.waitForTimeout(900); };
  const all = s => pg.evaluate(async ([s, pid]) => (await __all(s)).filter(x => x.propertyId === pid), [s, pid]);
  const prop = f => pg.evaluate(async ([pid, f]) => { const p = (await __all('properties')).find(x => x.id === pid); Object.assign(p, f); await __do('properties', [p]); }, [pid, f]);
  const text = async s => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');

  // ---- typed sizes
  const typed = [["12'2\"", 3.71], ["12' 2½\"", 3.72], ["12'2½", 3.72], ["12'2 1/2\"", 3.72], ['12’ 2 ½”', 3.72], ['12ft 2.5in', 3.72], ['12 ft', 3.66], ['12 2', 3.71], ["12'2\" (3.71m)", 3.71], ["3.71m (12'2\")", 3.71], ['3.71m', 3.71], ['3.71 m', 3.71], ['3,65', 3.65], ['3.65', 3.65], ['30½ in', .77],
    ["12'x\"", 0], ["12'2\" x 10'3\"", 0], ["12' 2 1/0\"", 0], ['about 12ft', 0]];
  const read = await pg.evaluate(async v => { const m = await import('./app.js'); return v.map(x => m.dims({ length: x, width: '3' }).L); }, typed.map(x => x[0]));
  const wrong = typed.map((x, i) => [...x, read[i]]).filter(x => Math.abs(x[1] - x[2]) > .001);
  ok(`${typed.length} ways to type a size read right, and unreadable feet and inches are 0, not 12 m`, !wrong.length, wrong);
  const walls = await pg.evaluate(async () => { const { dims } = await import('./app.js'), r = { length: '4', width: '3.5', height: '2.6' }, S = { raw: true, L: '4', W: '3.5', H: '2.6', walls: 1, perim: 15 }; return [dims(r).walls, dims({ ...r, doors: '1', windows: '1' }).walls, dims({ ...r, scan: S, doors: '2' }).walls].map(x => +x.toFixed(2)); });
  ok('walls: 10% off for openings, or 1.5 m² each when doors and windows are counted', walls.join() === '35.1,36,36', walls);

  // ---- a wrong size in a field says so, and a scanned floor area goes when the length is changed
  const R = await all('rooms'), front = R.find(r => r.name === 'Front reception');
  await pg.evaluate(async r => __do('rooms', [r]), { ...front, length: '5.00', width: '4.00', areaOverride: '16.0', areaSrc: 'scan', sizeSrc: 'scan', sizeOk: true });
  await go(`r/${front.id}`);
  const setLen = async v => { await pg.fill('#rf [name=length]', v); await pg.locator('#rf [name=length]').blur(); await pg.waitForTimeout(400); };
  ok('scanned irregular room keeps its own floor area', /^16 m²/.test(await text('#dimout')), await text('#dimout'));
  await setLen('4.00'); const after = (await all('rooms')).find(r => r.id === front.id);
  ok('a new length clears the floor area the scan wrote', /^16 m²/.test(await text('#dimout')) && after.areaOverride === '' && after.sizeSrc === '', [await text('#dimout'), after.areaOverride]);
  await pg.evaluate(async r => __do('rooms', [r]), { ...front, length: '5.00', width: '4.00', areaOverride: '17', sizeOk: true });
  await go(`r/${front.id}`); await setLen('4.50');
  ok('a floor area typed by hand stays', (await all('rooms')).find(r => r.id === front.id).areaOverride === '17');
  await setLen("12'x\""); ok("unreadable feet and inches: told so, nothing converted", /Can't read that length/.test(await text('#dimout')), await text('#dimout'));
  await pg.evaluate(async r => __do('rooms', [r]), front);

  // ---- works lines with no size
  // v47: red flags and unanswered viewing checks hold a GO too, so every check is answered Fine and only the sizes decide
  const checks = await pg.evaluate(async () => Object.fromEntries((await import('./data.js')).VIEWING_CHECKS.flatMap(([g, items]) => items.map(x => [`${g}|${x}`, { s: 'ok' }]))));
  await prop({ price: 60000, status: 'viewing', checks, deal: { gdv: 160000, rent: 1100, target: 60000 } });
  await go('works'); if (await pg.locator('#dedupe').count()) { await pg.click('#dedupe'); await pg.waitForTimeout(500); }
  ok('no banner while every room is measured', await pg.locator('#unsized').count() === 0);
  await go('deal'); ok('GO while everything is sized', (await text('.vbadge')) === 'GO', await text('.verdict'));
  const kit = R.find(r => r.type === 'kitchen');
  await pg.evaluate(async r => __do('rooms', [r]), { ...kit, length: '', width: '', areaOverride: '' });
  await go('works');
  const ban = await text('#unsized'), n = +ban.match(/\d+/)?.[0];
  ok('Works banner counts the lines and names the room', n > 0 && /works lines? ha(s|ve) no size yet/.test(ban) && /Tap to measure Kitchen/.test(ban), ban);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  const box = await pg.locator('#unsized').boundingBox(); ok('banner is a full-size tap target', box.height >= 44, box);
  await pg.click('#unsized'); await pg.waitForTimeout(600); ok('banner opens the unmeasured room', pg.url().endsWith(`/r/${kit.id}`), pg.url());
  await go('deal'); const v = await text('.verdict');
  ok('GO held at MAYBE, with the reason', /^MAYBE/.test(v) && v.includes(`${n} works line${n === 1 ? ' has' : 's have'} no size yet`), v);
  // v47: above the price typed, the most the numbers bear is given as a limit under it
  ok('max price marked provisional', /limit £[\d,]+.* provisional: \d+ works lines? ha(s|ve) no size yet/.test(await text('#dealout .stats')), await text('#dealout .stats'));
  // the portfolio view shows once there are two properties
  await pg.evaluate(async pid => { const p = (await __all('properties')).find(x => x.id === pid); await __do('properties', [{ id: 'other36', address: 'Other', status: 'viewing', created: p.created, checks: {}, compliance: {} }]); localStorage.setItem('ps-homeview', 'numbers'); }, pid);
  const pf = async () => { await pg.goto(U + '#/'); await pg.waitForSelector('.pfrow'); await pg.waitForTimeout(400); return text(`.pfrow[href*="${pid}"]`); };
  const row = await pf(); ok('portfolio badge follows', /MAYBE/.test(row) && !/\bGO\b/.test(row), row);
  await pg.evaluate(async r => __do('rooms', [r]), kit);

  // ---- recorded costs: portfolio and Deal agree
  await prop({ price: 92000, status: 'viewing', deal: { gdv: 160000, rent: 1000, act_purchase: true } });
  await pg.evaluate(async pid => __do('receipts', [{ id: 'rc36', propertyId: pid, created: new Date().toISOString(), date: '2026-12-20', amount: 15000, cat: 'purchase', supplier: 'Solicitor', desc: 'fees' }]), pid);
  const left = async () => { await go('deal'); return (await text('#dealout .stats')).match(/(£[\d,]+) left in after/)?.[1]; };
  const same = async () => { const d = await left(), p = await pf(); return [d, p.match(/(£[\d,]+) left in/)?.[1]]; };
  const hi = await same(); ok('portfolio and Deal show the same cash left in with £15,000 recorded', hi[0] && hi[0] === hi[1], hi);
  await pg.evaluate(async pid => { const r = (await __all('receipts')).find(x => x.id === 'rc36'); await __do('receipts', [{ ...r, amount: 1000 }]); }, pid);
  const lo = await same(); await prop({ deal: { gdv: 160000, rent: 1000 } }); const est = await left();
  ok('part-paid purchase costs: the higher estimate is kept', lo[0] === est && lo[1] === est, { lo, est });
  await go('deal'); await pg.check('[data-d=act_purchase]'); await pg.waitForTimeout(400);
  ok('says why the estimate is still used', /using the estimate until it's all paid \(£1,000 recorded so far\).*\(estimate £7,300\)/.test(await text('#dealwork')), await text('#dealwork'));
  await pg.check('[data-d=act_purchase_all]'); await pg.waitForTimeout(400);
  const num = t => +t.replace(/[£,]/g, ''), paid = await same();
  ok('"All paid" swaps the estimate for what was spent, on both screens', num(est) - num(paid[0]) === 6300 && paid[0] === paid[1], { est, paid });

  // ---- the same job counted twice
  const old = (await all('works')).map(w => w.id), liv = R.find(r => r.type === 'living').id, ext = R.find(r => r.type === 'external').id;
  const pair = async (a, b) => { await pg.evaluate(async ([pid, a, b]) => { const mk = ([id, key, roomId]) => ({ id, created: id, propertyId: pid, roomId, key, desc: key, unit: 'item', qtyMode: 'manual', qty: 1, rate: 100, status: 'planned', trade: 'x' }); await __do('works', [mk(a), mk(b)], (await __all('works')).filter(w => w.propertyId === pid).map(w => w.id)); }, [pid, a, b]); await go('works'); return await pg.locator('#dedupe').count() ? text('.callout.r:has(#dedupe)') : ''; };
  const keepW = await all('works');
  const c1 = await pair(['a', 'ceilpb', liv], ['b', 'skimc', liv]), c2 = await pair(['a', 'castgut', ext], ['b', 'gutters', null]), c3 = await pair(['a', 'reroof', ext], ['b', 'roof', ext]), c0 = await pair(['a', 'ceilpb', liv], ['b', 'skimc', kit.id]);
  ok('counted twice: overboard and skim', /1 item is counted twice.*skimc/.test(c1), c1); ok('counted twice: new gutters and gutters', /1 item is counted twice.*gutters/.test(c2), c2); ok('counted twice: re-roof and roof repairs', /1 item is counted twice.*roof/.test(c3), c3);
  ok('an overboarded ceiling in one room says nothing about another', !c0, c0);
  await pg.evaluate(async pid => __do('works', [], (await __all('works')).filter(w => w.propertyId === pid).map(w => w.id)), pid);
  await go(`r/${ext}`); await pg.click('[data-cel=gutters][data-cv=replace]'); await pg.waitForTimeout(900);
  const gut = (await all('works')).map(w => w.key); ok('Gutters, Replace adds one gutter line', gut.join() === 'castgut', gut);
  await pg.evaluate(async ([pid, keep]) => __do('works', keep, (await __all('works')).filter(w => w.propertyId === pid).map(w => w.id)), [pid, keepW]);
  if ((await all('works')).length !== old.length) throw new Error('setup: works not put back');

  // ---- an extra agreed after five stages are paid
  await prop({ builders: [{ id: 'bb', name: 'Test Builder', lump: 10000, quote: {} }], contractor: 'bb', payments: [], contract: { stages: [], retentionPct: 5, retentionMonths: 3, variations: [], handover: {} } });
  await go('builders'); await pg.click('#ststd'); await pg.waitForTimeout(500);
  const total = async () => (await pg.evaluate(async pid => (await __all('properties')).find(x => x.id === pid).payments, pid)).reduce((t, x) => t + x.amount, 0);
  for (let i = 0; i < 5; i++) { await pg.locator('[data-spay]').first().click(); await pg.waitForTimeout(500); }
  ok('five stages paid: £8,500', await total() === 8500, await total());
  await pg.evaluate(async pid => { const p = (await __all('properties')).find(x => x.id === pid); p.contract.variations = [{ id: 'v1', date: '2026-12-20', desc: 'rotten joists', amount: 2000, status: 'agreed' }]; await __do('properties', [p]); }, pid);
  await go('builders'); const last = await text('.stage >> nth=5'), first = await text('.stage >> nth=1');
  ok('the last stage carries the extra: £2,900 due', /£2,900/.test(last) && await pg.locator('[data-spay]').getAttribute('data-amt') === '2900', last);
  ok('a paid stage shows what was paid (£1,500)', /£1,500/.test(first) && !/£1,800/.test(first), first);
  await pg.locator('[data-spay]').first().click(); await pg.waitForTimeout(600);
  ok('paid plus £600 retention is the £12,000 contract sum', await total() + 600 === 12000, await total());
  await pg.evaluate(async pid => { const p = (await __all('properties')).find(x => x.id === pid); p.contract.variations.push({ id: 'v2', date: '2026-12-21', desc: 'more', amount: 1000, status: 'agreed' }); await __do('properties', [p]); }, pid);
  await go('builders'); ok('an extra after the last stage still shows as owed', /£950 still to pay/.test(await text('h3:has-text("Contract with") + .stats')), await text('h3:has-text("Contract with") + .stats'));

  // ---- scans: a wide opening, then a floor step, through the review sheet
  const scanRooms = async rs => { await pg.evaluate(async ([pid, rs]) => __do('rooms', rs.map((r, i) => ({ propertyId: pid, floor: 'Ground', height: 2.4, order: i, ...r })), (await __all('rooms')).filter(r => r.propertyId === pid).map(r => r.id)), [pid, rs]); await go('plan'); };
  const upload = async f => { const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#addscan')]); await fc.setFiles(f); await pg.waitForSelector('#srok', { timeout: 30000 }); await pg.waitForTimeout(300); };
  const sizes = async () => Object.fromEntries((await all('rooms')).map(r => [r.name, `${r.length || ''}x${r.width || ''}`]));
  const near = (r, a, c) => { const [p, q] = r.split('x').map(Number).sort((x, y) => y - x); return Math.abs(p - a) <= .101 && Math.abs(q - c) <= .101; };
  const evil = '<img src=x onerror="window.__evil=1">Lounge';
  await scanRooms([{ id: 's1', name: evil, type: 'living', length: '4.1', width: '3.4', sizeOk: true }, { id: 's2', name: 'Kitchen', type: 'kitchen', length: '3.1', width: '3.0' }]);
  await upload(glb('wide.glb', { w: 1.8 }));
  const sheet = await text('dialog.modal'), ticks = await pg.locator('[data-sr]').evaluateAll(a => a.map(x => x.checked));
  ok('a 1.8 m wide opening: two rooms, not one', ticks.length === 2 && !/two rooms/.test(sheet), sheet);
  ok('sheet shows yours next to the scan', /You have 4\.10 × 3\.40 m · 13\.9 m² Scan says 4\.0\d × 3\.5\d m/.test(sheet), sheet);
  ok('a confirmed size starts unticked, the other ticked', ticks.join() === 'false,true' && /You confirmed this size, so it's not ticked/.test(sheet), [ticks, sheet]);
  ok('room names are shown as text', await pg.locator('dialog.modal img').count() === 0 && !await pg.evaluate(() => window.__evil));
  ok('nothing is written before the yes', (await sizes()).Kitchen === '3.1x3.0', await sizes());
  await pg.setViewportSize({ width: 320, height: 640 }); await pg.waitForTimeout(200);
  const fit = await pg.evaluate(() => { const d = document.querySelector('dialog.modal'); return { over: d.scrollWidth - d.clientWidth, page: document.documentElement.scrollWidth, small: [...d.querySelectorAll('label.srow, button:not(.mclose)')].filter(x => x.getBoundingClientRect().height < 44).length }; });
  ok('sheet fits 320 px, rows and buttons at least 44 px high', fit.over <= 0 && fit.page <= 320 && !fit.small, fit);
  await pg.setViewportSize({ width: 390, height: 664 });
  await pg.click('#srok'); await pg.waitForSelector('.toast.act');
  let s = await sizes(); ok('only the ticked room is written', s[evil] === '4.1x3.4' && near(s.Kitchen, 3, 3), s);
  await pg.waitForTimeout(8000); ok('Undo is still there after 8 seconds', await pg.locator('.toast.act').count() === 1);
  await pg.click('.toast.act button'); await pg.waitForTimeout(600); s = await sizes(); ok('Undo puts it back', s.Kitchen === '3.1x3.0', s);

  await scanRooms([{ id: 's1', name: 'Lounge', type: 'living' }, { id: 's2', name: 'Kitchen', type: 'kitchen', length: '2.2', width: '2' }]);
  await upload(glb('step.glb', { w: .8, step: .2 }));
  const st = await text('dialog.modal'), t2 = await pg.locator('[data-sr]').evaluateAll(a => a.map(x => x.checked));
  ok('a 20 cm floor step keeps both rooms; one far bigger than yours is unticked', t2.join() === 'true,false' && /The scan is \d+% bigger, so it's not ticked/.test(st), [t2, st]);
  await pg.locator('[data-sr]').nth(1).check(); ok('the button counts the ticks', await text('#srok') === 'Use these 2 sizes', await text('#srok'));
  await pg.click('#srok'); await pg.waitForSelector('.toast.act'); s = await sizes(); ok('both rooms sized: 4.0 x 3.5 and 3.0 x 3.0', near(s.Lounge, 4, 3.5) && near(s.Kitchen, 3, 3), s);
  // v40: checking the rooms no longer loses Undo; leaving the property does
  await pg.goto(`${U}#/p/${pid}/rooms`); await pg.waitForTimeout(600); const kept = await pg.locator('.toast.act').count(); await pg.goto(`${U}#/`); await pg.waitForTimeout(600);
  ok('Undo stays while you check the rooms, and goes when you leave the property', kept === 1 && await pg.locator('.toast.act').count() === 0, kept);
  await scanRooms([{ id: 's1', name: 'Lounge', type: 'living', length: '4', width: '3' }]); await upload(glb('no.glb', { w: 1.2 }));
  await pg.click('#srno'); await pg.waitForTimeout(500); s = await sizes(); ok("Don't use these sizes: nothing changes", s.Lounge === '4x3' && Object.keys(s).length === 1, s);
  await upload(glb('open.glb', { w: 2.4, head: 2.6 })); ok('open right up to the ceiling: read as one, and flagged as maybe two rooms', /May be two rooms/.test(await text('dialog.modal')) && await pg.locator('[data-sr]').count() === 1, await text('dialog.modal')); await pg.click('#srno'); await pg.waitForTimeout(400);

  // ---- measured floor plan PDF
  const plan = async () => { await go('print/plan'); return ((await pg.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length; };
  await pg.evaluate(async ([pid, R]) => __do('rooms', R, (await __all('rooms')).filter(r => r.propertyId === pid).map(r => r.id)), [pid, R]);
  let pages = await plan(); ok('two floors print on two pages', pages === 2, pages);
  ok('no "1 to 2 cm" claim without a scan by named parts', !/1 to 2 cm/.test(await text('article.print')));
  await pg.evaluate(async r => __do('rooms', [r]), { ...front, length: '4.00', width: '3.50', height: '2.6', sizeSrc: 'scan', scan: { L: '4.00', W: '3.50', H: '2.6', walls: 35, perim: 15, raw: true } });
  pages = await plan(); const pt = await text('article.print'); ok('a mesh scan is marked as read in 5 cm steps', /Scan \(5 cm grid\)/.test(pt) && /check them with a tape/.test(pt) && !/1 to 2 cm/.test(pt) && pages === 2, [pages, pt.slice(-500)]);

  // ---- bank holidays, worked out here from the rules (Easter by the anonymous Gregorian method)
  const src = await (await fetch(U + 'app.js')).text(), have = new Set(src.match(/const HOLIDAYS = new Set\(\[([^\]]+)\]/)[1].match(/\d{4}-\d\d-\d\d/g));
  const iso = d => d.toISOString().slice(0, 10), D = (y, m, d) => new Date(Date.UTC(y, m - 1, d)), plus = (d, k) => new Date(+d + k * 864e5), want = [];
  for (const y of [2028, 2029]) { const a = y % 19, bb = Math.floor(y / 100), c = y % 100, d = bb >> 2, e = bb % 4, f = Math.floor((bb + 8) / 25), g = Math.floor((bb - f + 1) / 3), h = (19 * a + bb - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114, easter = D(y, Math.floor(q / 31), q % 31 + 1);
    const mon = d => { while (d.getUTCDay() !== 1) d = plus(d, 1); return d; }, lastMon = d => { while (d.getUTCDay() !== 1) d = plus(d, -1); return d; }, sub = d => d.getUTCDay() === 6 ? plus(d, 2) : d.getUTCDay() === 0 ? plus(d, 1) : d;
    want.push(sub(D(y, 1, 1)), plus(easter, -2), plus(easter, 1), mon(D(y, 5, 1)), lastMon(D(y, 5, 31)), lastMon(D(y, 8, 31)), D(y, 12, 25), D(y, 12, 26)); }
  const miss = want.map(iso).filter(x => !have.has(x)), extra = [...have].filter(x => x > '2028' && !want.map(iso).includes(x)); ok('bank holidays for 2028 and 2029', !miss.length && !extra.length, { miss, extra });
  await ctx.close();

  // ---- in-app LiDAR: leaving the sheet asks first, because the sizes can't be read again
  { const c2 = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' }), p2 = await c2.newPage(); let msg = ''; p2.on('pageerror', e => errs.push(e.message)); p2.on('dialog', d => { msg = d.message(); d.dismiss(); });
    await p2.addInitScript(() => { const poly = [[0, 0], [4, 0], [4, 3], [0, 3]], walls = poly.map((p, i) => { const q = poly[(i + 1) % 4]; return { x1: p[0], z1: p[1], x2: q[0], z2: q[1], height: 2.4 }; });
      window.Capacitor = { isNativePlatform: () => true, convertFileSrc: p => p, Plugins: { RoomScan: { isSupported: async () => ({ supported: true }), scanRoom: async () => ({ walls, floor: poly, height: 2.4, doors: [], windows: [], openings: [], objects: [] }) } } }; });
    await p2.goto(U); await p2.click('#demo'); await p2.waitForFunction(() => location.hash.includes('/p/')); await p2.waitForTimeout(1200);
    await p2.goto(p2.url().replace(/(\/p\/[^/]+).*/, '$1/rooms')); await p2.waitForTimeout(600); await p2.locator('a[href*="/r/"]').first().click(); await p2.waitForTimeout(600);
    await p2.click('#lidarroom'); await p2.waitForSelector('#srok'); await p2.click('#srno'); await p2.waitForTimeout(200);
    ok('LiDAR scan: leaving asks first and stays open on No', /can't be read from this scan again/.test(msg) && await p2.locator('#srok').count() === 1, msg); await c2.close(); }
  ok('no page errors', !errs.length, errs);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.stack); await b?.close(); process.exit(1); });

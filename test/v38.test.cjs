// v38 "privacy and polish": plan positions that carry markup, what goes to the cloud when a property is deleted (and Undo),
// erasing a phone that is signed out, and the layout, contrast and 44px fixes.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/v38.test.cjs
const fs = require('fs'), path = require('path');
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
const seen = [];
const work = o => ({ id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'Sill', unit: 'item', qty: 1, rate: 20000, status: 'planned', qtyMode: 'manual', created: '2026-01-02T00:00:00.000Z', ...o });
// answers the typed confirmations (property name, ERASE) that the shared phone() accepts empty
const typing = A => A.pg.addInitScript(() => { window.prompt = () => window.__type ?? ''; });
const press = (A, s) => A.pg.locator(s).first().evaluate(e => e.click());
const undo = async A => { await A.pg.locator('.toast button', { hasText: /^Undo$/ }).evaluate(e => e.click()); await nap(700); };
const raw = (A, store, x) => A.pg.evaluate(([store, x]) => new Promise((res, rej) => { const q = indexedDB.open('point-survey'); q.onerror = () => rej(q.error); q.onsuccess = () => { const t = q.result.transaction(store, 'readwrite'); t.objectStore(store).put(x); t.oncomplete = () => { q.result.close(); res(); }; }; }), [store, x]);

// WCAG contrast, with see-through colours laid over what is behind them
const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
const tokens = from => Object.fromEntries([...css.slice(css.indexOf(from), css.indexOf('}', css.indexOf(from))).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const rgba = c => { const h = c.match(/^#([0-9a-f]{6})$/i); if (h) return [0, 2, 4].map(i => parseInt(h[1].slice(i, i + 2), 16)).concat(1); if (c === '#fff') return [255, 255, 255, 1]; return c.match(/[\d.]+/g).map(Number); };
const over = (a, b) => { const [r, g, bl, al] = rgba(a), B = rgba(b); return `rgba(${[r, g, bl].map((v, i) => v * al + B[i] * (1 - al)).join(', ')}, 1)`; };
const lum = c => { const [r, g, b] = rgba(c).slice(0, 3).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(over(a, b)), lum(b)].sort((p, q) => q - p); return +((x + .05) / (y + .05)).toFixed(2); };

(async () => {
  // ---- SEC-1: a room position is a number or nothing
  { const A = await phone(new Cloud()); seen.push(A); await A.put('properties', prop());
    const bad = '0"/><image href="x" onerror="window.__hit=1"/><g x="';
    await raw(A, 'rooms', room({ length: '4', width: '3', px: bad, py: bad })); await A.go('p/p1/plan'); await nap(400);
    const g = async () => A.pg.evaluate(() => ({ hit: window.__hit, img: document.querySelectorAll('svg.plan image').length, svg: document.querySelectorAll('svg.plan').length, nan: /NaN|undefined/.test(document.querySelector('svg.plan')?.outerHTML || '') }));
    let r = await g(); ok('markup in a room position does nothing on the plan', !r.hit && !r.img && r.svg > 0 && !r.nan, r);
    await A.go('p/p1/print/plan'); r = await g(); ok('nor in the floor plan PDF', !r.hit && !r.img && r.svg > 0 && !r.nan, r);
    const c = new Cloud(), B = await phone(c); seen.push(B); c.write('u-dan', { store: 'rooms', id: 'r2', property_id: 'p1', data: room({ id: 'r2', px: bad, py: '2.5' }), deleted: false }); await B.signIn(); await B.sync();
    const s = await B.get('rooms', 'r2'); ok('a room that arrives by sync keeps only numbers', s?.px === null && s.py === 2.5, s); await B.ctx.close(); await A.ctx.close(); }

  // ---- SEC-3: a deleted property's cloud copy has no tenant in it; Undo brings everything back
  { const c = new Cloud(), A = await phone(c); seen.push(A); await typing(A); await A.pg.reload(); await nap(300); await A.signIn();
    const full = prop({ status: 'let', notes: 'Keep me', tenancy: { tenants: 'Jane Tenant', docs: {} }, pastTen: [{ tenants: 'Old Tenant' }], inv: { signedBy: 'Jane Tenant', items: {} }, purchase: { contacts: [{ id: 'c1', name: 'Sol Icitor', phone: '0151' }], ms: {} } });
    await A.put('properties', full); await A.put('rooms', room()); await A.put('works', work()); await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1', stage: 'viewing' }); await A.sync();
    ok('before: the cloud copy is whole', /Jane Tenant/.test(JSON.stringify(c.row('properties', 'p1')?.data)), c.row('properties', 'p1'));
    const del = async () => { await A.go('p/p1/edit'); await A.pg.evaluate(() => { window.__said = []; const o = window.prompt; window.confirm = m => { window.__said.push(m); return true; }; window.prompt = m => { window.__said.push(m); return o(m); }; window.__type = 'test'; }); await press(A, '#delp'); await nap(900); return A.pg.evaluate(() => window.__said.join(' ')); };
    const said = await del(); ok('the confirmation says tenant details leave the cloud', /tenant/i.test(said) && /cloud/i.test(said), said);
    ok('the property is gone from the phone', !(await A.get('properties', 'p1')) && !(await A.all('rooms')).length);
    await undo(A); const back = await A.get('properties', 'p1');
    ok('Undo restores the tenancy, past tenants, inventory and contacts', back?.tenancy?.tenants === 'Jane Tenant' && back.pastTen?.length === 1 && back.inv?.signedBy === 'Jane Tenant' && back.purchase?.contacts?.[0]?.name === 'Sol Icitor', back);
    ok('and its rooms, works and photo', (await A.all('rooms')).length === 1 && (await A.all('works')).length === 1 && await A.run(async (_, { db }) => (await db.get('photos', 'ph1'))?.blob?.size > 0));
    await A.sync(); ok('and the cloud copy is live and whole again', c.row('properties', 'p1').deleted === false && /Jane Tenant/.test(JSON.stringify(c.row('properties', 'p1').data)), c.row('properties', 'p1'));
    // the delete stays on the phone until Undo has gone (v40), so wait for that
    await del(); await nap(34500); await A.sync(); const row = c.row('properties', 'p1'), txt = JSON.stringify(row.data);
    ok('deleted for good: the uploaded copy has no tenant, inventory or contact', row.deleted === true && !/Jane|Old Tenant|Sol Icitor/.test(txt), txt);
    ok('and keeps the rest, so the property can be recovered', row.data?.address === '1 Test Street' && row.data?.notes === 'Keep me', txt);
    ok('nothing left this machine', !c.stray.length, c.stray); await A.ctx.close(); }

  // ---- SEC-4: erase without signing in, scan files included
  { const A = await phone(new Cloud()); seen.push(A); await typing(A);
    await A.pg.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, convertFileSrc: p => p, Plugins: { RoomScan: { deleteScans: async () => { sessionStorage.setItem('scans', 'deleted'); return {}; }, addListener: () => ({ remove() {} }), isSupported: async () => ({ supported: false }) } } }; });
    await A.pg.reload(); await nap(300); await A.put('properties', prop()); await A.put('rooms', room()); await A.go('settings');
    ok('signed out: Settings offers to erase the phone', await A.pg.locator('#erase').count() === 1);
    await A.pg.evaluate(() => { window.__type = 'no'; }); await press(A, '#erase'); await nap(500);
    ok('without the word typed nothing goes', (await A.all('properties')).length === 1 && !(await A.pg.evaluate(() => sessionStorage.getItem('scans'))));
    await A.pg.evaluate(() => { window.__type = 'ERASE'; }); await press(A, '#erase'); await nap(4500);
    ok('ERASE removes the properties and rooms', !(await A.all('properties')).length && !(await A.all('rooms')).length);
    ok('and the 3D scan files', await A.pg.evaluate(() => sessionStorage.getItem('scans')) === 'deleted'); await A.ctx.close(); }

  // ---- layout at 320px
  const A = await phone(new Cloud()); seen.push(A); await A.pg.setViewportSize({ width: 320, height: 640 });
  const deal = { gdv: 160000, rent: 1100 };
  await A.put('properties', prop({ status: 'bought', price: 92000, deal })); await A.put('rooms', room({ length: '4', width: '3' })); await A.put('rooms', room({ id: 'r2', name: 'Landing', type: 'landing', order: 1 })); await A.put('works', work());
  await A.pg.evaluate(() => localStorage.setItem('ps-alltabs', JSON.stringify(['p1']))); await A.pg.reload();
  const spills = sel => A.pg.evaluate(sel => { const out = [...document.querySelectorAll(sel)].filter(e => e.offsetParent).filter(e => { const r = e.getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || r.right > innerWidth + .5 || r.left < -.5; }).map(e => e.textContent.trim().slice(0, 30)); if (document.documentElement.scrollWidth > innerWidth) out.push('page'); return out; }, sel);
  await A.go('p/p1/deal'); const wi = await A.pg.locator('.whatif > div').allInnerTexts();
  ok('What if: six rows on a bridge (v54 added rate, rent and all at once), each a label then its figures', wi.length === 6 && wi.every(t => /(GO|MAYBE|NO)/.test(t) && /£[\d,]+ (left in|cash out).*£[\d,]+ a year/.test(t.replace(/\s+/g, ' '))), wi);
  let s = await spills('.whatif, .whatif > div, .whatif p, .whatif b'); ok('What if fits 320px', !s.length, s);
  for (const t of ['plan', 'snags', 'defects', 'costs']) { await A.go('p/p1/' + t); s = await spills('.btn'); ok(`${t}: button labels stay inside their buttons at 320px`, !s.length, s); }

  // ---- the walkthrough
  await A.go('p/p1/walk/r2/0'); const fade = await A.pg.evaluate(() => [...document.querySelectorAll('.wfoot .btn, #wlib')].map(e => +getComputedStyle(e).opacity)); ok('no walkthrough button is faded', fade.length >= 3 && fade.every(o => o === 1), fade);
  s = await spills('.wfoot .btn'); ok('its thumb bar fits 320px', !s.length, s);
  await press(A, '#wprob'); await nap(400); s = await A.pg.evaluate(() => { const d = document.querySelector('dialog[open]'); return [d.scrollWidth, d.clientWidth]; }); ok('Problem here does not scroll sideways', s[0] <= s[1], s);
  s = await spills('dialog .btn, dialog .sevseg span'); ok('and its labels fit', !s.length, s);
  ok('the dialog has a name for VoiceOver', await A.pg.evaluate(() => /Problem in Landing/.test(document.getElementById(document.querySelector('dialog[open]').getAttribute('aria-labelledby'))?.textContent))); await press(A, 'dialog .mclose');
  await A.go('p/p1/walk/r1/size'); await A.put('rooms', room()); await A.go('p/p1/walk/r1/size'); await A.pg.reload(); await nap(600);
  const nx = () => A.pg.evaluate(() => { const b = document.getElementById('wnext'); return { t: b.textContent.trim(), on: b.classList.contains('primary'), inBar: !!b.closest('.wfoot'), n: document.querySelectorAll('#wnext').length }; });
  let n = await nx(); ok('size step: the thumb button says Skip while empty', n.t === 'Skip' && !n.on && n.inBar && n.n === 1, n);
  await A.pg.fill('#wsz [name=length]', '3.65'); n = await nx(); ok('and a green Next with the room once a size is typed', n.t === 'Next: Landing' && n.on, n);
  await A.pg.fill('#wsz [name=width]', '3'); await press(A, '#wnext'); await nap(700); const r1 = await A.get('rooms', 'r1'); ok('Next saves the size and moves on', r1.length === '3.65' && r1.width === '3' && /walk\/r2/.test(A.pg.url()), [r1, A.pg.url()]);

  // ---- 44px targets
  const small = sel => A.pg.evaluate(sel => { const e = [...document.querySelectorAll(sel)].filter(x => x.offsetParent); return e.length ? e.map(x => x.getBoundingClientRect()).filter(r => r.width < 43.5 || r.height < 43.5).map(r => [Math.round(r.width), Math.round(r.height)]) : 'none found'; }, sel);
  for (const [tab, sel] of [['checks', '.tabs a, .tri button, .back'], ['defects', '.sevseg span, .tabs a'], ['r/r1', '.tri3 button, details:not(.lines) > summary'], ['works', '.wfilter select, .wsub input, .wsub select'], ['walk/r1/size', '.wexit, .back, .wfoot .btn'], ['r/r2', '.rbar .btn, .rbar .selbtn']]) {
    await A.go('p/p1/' + tab); await A.pg.evaluate(() => document.querySelectorAll('main details').forEach(d => { d.open = true; })); const x = await small(sel); ok(`${tab}: ${sel} at least 44px`, Array.isArray(x) && !x.length, x); }
  await A.go('p/p1/edit'); ok('drop-downs show an arrow', await A.pg.evaluate(() => /svg/.test(getComputedStyle(document.querySelector('.form select')).backgroundImage)));
  await A.go('p/p1/overview'); const tile = await A.pg.evaluate(() => [...document.querySelectorAll('.tile')].map(t => { const i = t.querySelector('.tile-ic').getBoundingClientRect(), b = t.querySelector('b').getBoundingClientRect(); return b.top >= i.bottom - 1 || b.right <= i.left || b.left >= i.right; })); ok('Overview tile titles are clear of their icons', tile.length > 0 && tile.every(Boolean), tile);

  await A.put('properties', prop({ status: 'viewing', price: 92000, deal })); await A.go(''); await A.go('p/p1/overview'); const lines = await A.pg.evaluate(() => [...document.querySelectorAll('.tile b')].map(b => [b.textContent, b.getBoundingClientRect().height / parseFloat(getComputedStyle(b).lineHeight)])), walkRow = await A.pg.locator('#todo a[href$="/walk"]').count();
  // v55: when Still to do already links to the walkthrough, its tile isn't shown twice; the tiles that are shown still stay on one line
  ok('Walkthrough stays on one line at 320px', (lines.some(l => l[0] === 'Walkthrough') || walkRow === 1) && lines.length >= 1 && lines.every(l => l[1] < 1.5), { lines, walkRow });
  await A.put('properties', prop({ status: 'bought', price: 92000, deal }));

  // ---- report previews scroll across on the phone
  await A.put('snags', { id: 's1', propertyId: 'p1', roomId: 'r1', desc: 'Plaster blown on chimney breast', rag: 'r', status: 'open', trade: 'Plasterer', due: '2026-05-01', created: '2026-01-03T00:00:00.000Z' });
  await A.go('p/p1/print/snags'); const pt = await A.pg.evaluate(() => { const w = document.querySelector('.snagt').parentElement; w.scrollLeft = 9999; const last = document.querySelector('.snagt thead th:last-child').getBoundingClientRect(); return { page: document.documentElement.scrollWidth - innerWidth, scrolls: w.scrollWidth > w.clientWidth, seen: last.right <= innerWidth + 1 }; });
  ok('snag list preview: every column can be scrolled to', pt.page <= 0 && pt.scrolls && pt.seen, pt);
  await A.go('p/p1/print/builder'); const bp = await A.pg.locator('.print').innerText(); ok('builder pack: no blank rows and no snags', !/Return prices to|Prices back by|Access and keys|Open snags/.test(bp), bp.slice(0, 200));

  // ---- the asking price stands in until there is an offer
  await A.put('properties', prop({ status: 'viewing', asking: 95000, deal })); await A.go('p/p1/deal'); const dt = await A.pg.innerText('#tab');
  ok('Deal uses the asking price and says so', /Using the asking price, £95,000/.test(dt) && !/Add the (asking|price)/.test(dt) && /GO|MAYBE|NO/.test(await A.pg.innerText('.vbadge')), dt.slice(0, 200));
  await A.put('properties', prop({ status: 'offer', asking: 95000, price: 90000, deal })); await A.go(''); await A.go('p/p1/deal'); ok('an offered price takes over', await A.pg.locator('#onasking').count() === 0 && /90,000/.test(await A.pg.locator('#dealf [data-d=price]').inputValue()));

  // ---- one Undo for a bulk add
  await A.go('p/p1/r/r1'); const had = (await A.all('works')).length; await press(A, '#stdpack'); await nap(900); const got = (await A.all('works')).length; await undo(A);
  const left = await A.all('works'); ok('Add every standard item: Undo takes off only what it added', got > had && left.length === had && left[0].id === 'w1', [had, got, left.length]);
  await A.go('p/nope/overview'); ok('a dead property link says so', /isn't on this phone/.test(await A.pg.innerText('body')));

  // ---- contrast of the tokens that changed
  const D = tokens(':root {'), L = tokens('.print { color-scheme: light');
  const on = (T, fg, soft, base) => ratio(T[fg], soft ? over(T[soft], T[base]) : T[base]);
  for (const [T, name, fg, soft, base, min] of [
    [D, 'dark: red text on its tint over a field', '--bad', '--bad-soft', '--sunk', 4.5], [D, 'dark: red text on a raised surface', '--bad', '', '--raised', 4.5], [D, 'dark: text on a solid red', '--on-status', '', '--bad', 4.5],
    [D, 'dark: Auto tag over a field', '--brand-2', '--brand-soft', '--sunk', 4.5], [D, 'dark: Auto tag over a card', '--brand-2', '--brand-soft', '--card', 4.5],
    [D, 'dark: focus ring on the page', '--brand-2', '', '--bg', 3], [D, 'dark: focus ring on a card', '--brand-2', '', '--card', 3],
    [D, 'dark: faint text on a card', '--faint', '', '--card', 4.5], [D, 'dark: faint text on a field', '--faint', '', '--sunk', 4.5],
    [L, 'light: faint text on paper', '--faint', '', '--card', 4.5], [L, 'light: faint text on a tint', '--faint', '', '--sunk', 4.5], [L, 'light: red text on its tint', '--bad', '--bad-soft', '--card', 4.5], [L, 'light: muted text on paper', '--muted', '', '--card', 4.5]]) { const r = on(T, fg, soft, base); ok(`${name} ${r}:1`, r >= min, r); }
  { const r = ratio(over(D['--field'], D['--sunk']), D['--card']); ok(`dark: field edge against a card ${r}:1`, r >= 3, r); }
  ok('drop-down arrow on a field', ratio('#9fc3b8', D['--sunk']) >= 3 && css.includes("stroke='%239fc3b8'")); ok('PDF page numbers', /@bottom-right[^}]*color: #5b6b67/.test(css) && ratio('#5b6b67', '#fff') >= 4.5);
  await A.ctx.close();

  const errs = seen.flatMap(p => p.errs).filter(e => !/Transition was skipped/.test(e)); ok('no page errors during the run', !errs.length, errs);
  await close(); console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed'); process.exit(fails ? 1 : 0);
})().catch(async e => { console.error(e); await close(); process.exit(1); });

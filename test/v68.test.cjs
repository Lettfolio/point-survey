// v68: the app lock's settings (the lock itself is Swift: AppLock in CapacitorView.swift), and telling whether a saved inventory or check-out PDF has been changed.
//   test/run-all.sh v68      or      python3 -m http.server 8123 &   then   node test/v68.test.cjs   (SHOTS=dir keeps screenshots)
// The iPhone plugins are faked: PrintShare "makes" the bytes in window.__pdf and gives their SHA-256, as the Swift does.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { phone, Cloud, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 900))); if (!c) fails++; };
const part = async (n, f) => { try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 900)); } };
const until = async (f, ms = 12000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(80); } while (Date.now() - t < ms); return v; };
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const LOCK = '2026-12-01T10:00:00.000Z', PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const inv = () => ({ date: '2026-12-01', rooms: {}, lockedAt: LOCK, out: { date: '2026-12-20', items: { i1: { c: 'Fair', cl: 'Clean', charge: '40' } }, signs: [{ id: 'so', at: '2026-12-20T10:00:00.000Z', role: 'tenant', name: 'Sam Obi', img: PNG, ded: 40, say: 'agree' }] },
  lock: { at: LOCK, address: '9 Cobden Street', postcode: 'L6 6AB', who: { company: 'Point PM' }, date: '2026-12-01', ten: { tenants: 'Sam Obi', start: '2026-12-01', deposit: 900 }, rec: { 'm.gasmeter': '1234\n2026-12-01' }, docs: {}, alarms: [],
    rooms: [{ id: 'r1', name: 'Front', type: 'living', items: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean', n: '' }] }], photos: [], signs: [{ id: 'klink1', at: '2026-12-02T10:00:00.000Z', role: 'tenant', name: 'Sam Obi', img: PNG, via: 'link', seen: LOCK }] } });
const house = (o = {}) => prop({ address: '9 Cobden Street', postcode: 'L6 6AB', status: 'let', tenancy: { tenants: 'Sam Obi', start: '2026-12-01', deposit: 900, docs: {} }, inv: inv(), ...o });
const PDF = t => Buffer.from(`%PDF-1.3\n${t}\n%%EOF`);
const native = () => {
  window.__on = false; window.__after = 60; window.__kind = 'Face ID'; window.__calls = []; const st = () => ({ on: window.__on, after: window.__after, kind: window.__kind });
  window.Capacitor = { isNativePlatform: () => true, convertFileSrc: p => p, Plugins: {
    PrintShare: { printPage: async o => { window.__calls.push(['print', o.name]); if (window.__fail) throw new Error('no'); const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(window.__pdf)); return { shared: window.__shared !== false, sha256: window.__noSha ? undefined : [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('') }; } },
    PSLock: { status: async () => st(), set: async o => { window.__calls.push(['set', o]); if (window.__refuse) throw new Error('Nothing was changed.'); if ('on' in o) window.__on = o.on; if ('after' in o) window.__after = o.after; return st(); }, reset: async () => { sessionStorage.wasReset = '1'; window.__on = false; return st(); } } } };
};

(async () => {
  const cloud = new Cloud(), A = await phone(cloud, 'A'), pg = A.pg; pg.setDefaultTimeout(20000);
  const shot = async (p, n) => { if (process.env.SHOTS) { await nap(400); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
  const text = async (p, s) => (await p.locator(s).allInnerTexts()).join(' | ').replace(/\s+/g, ' ').trim(), seals = async (X = A) => (await X.get('properties', 'p1')).seals || [];
  const code = async p => ((await text(p, '#reccode')).match(/Record code ([0-9A-Z-]{19})/) || [])[1] || '';
  const pick = async (p, sel, buf, name = 'copy.pdf') => { const [c] = await Promise.all([p.waitForEvent('filechooser'), p.click(sel)]); await c.setFiles({ name, mimeType: 'application/pdf', buffer: buf }); };
  const check = async (p, buf) => { await p.evaluate(() => { document.querySelector('#ckout').innerHTML = ''; }); await pick(p, '#ckfile', buf); await until(async () => /match|changed\.|isn't a PDF/.test(await text(p, '#ckout'))); return text(p, '#ckout'); };
  const look = async (p, c) => { await p.fill('#ckcode input', c); await p.click('#ckcode button'); await until(async () => !/^(Checking…)?$/.test(await text(p, '#ckout'))); return text(p, '#ckout'); };
  // opened once the screen has settled: a redraw just after a load can shut a row that was tapped at that very moment
  const openLock = async p => { const f = '[data-fold=settings-lock]'; await p.waitForSelector(f); await nap(500); if (!await p.locator(f + '[open]').count()) await p.click(f + ' summary'); await p.waitForSelector(f + '[open]'); };
  await A.put('properties', house()); await A.put('rooms', room({ name: 'Front' }));

  let first;
  await part('1 the record code', async () => {
    await A.load('p/p1/print/inventory'); await pg.waitForSelector('#reccode'); first = await code(pg); ok('1 it is printed on the report', /^([0-9A-HJKMNP-TV-Z]{4}-){3}[0-9A-HJKMNP-TV-Z]{4}$/.test(first), first);
    ok('1 it is part of the PDF, and the buttons about it are not', await pg.locator('.print #reccode').count() === 1 && await pg.locator('.print #sealbar').count() === 0 && await pg.locator('#sealbar.noprint').count() === 1);
    await A.load('p/p1/print/checkout'); await pg.waitForSelector('#reccode'); const co = await code(pg); ok('1 the check-out has another', co && co !== first);
    const again = async (n, f, same) => { await A.run(f); await A.load('p/p1/print/inventory'); await pg.waitForSelector('#reccode'); const c = await code(pg); ok('1 ' + n, (c === first) === same, [first, c]); };
    await again('names in another order, and blanks written another way, give the same', async (_, { db }) => { const p = await db.get('properties', 'p1'), L = p.inv.lock; p.inv.lock = Object.fromEntries(Object.entries(L).reverse()); delete p.inv.lock.rooms[0].items[0].n; p.inv.corr = []; p.inv.lock.docs = undefined; await db.put('properties', p); }, true);
    await again('marking it sent does not change it', async (_, { db }) => { const p = await db.get('properties', 'p1'); p.inv.sent = { date: '2026-12-03', how: 'email' }; await db.put('properties', p); }, true);
    await again('one locked word changed underneath does', async (_, { db }) => { const p = await db.get('properties', 'p1'); p.inv.lock.rooms[0].items[0].c = 'Poor'; await db.put('properties', p); }, false);
    await again('and put back, it is as before', async (_, { db }) => { const p = await db.get('properties', 'p1'); p.inv.lock.rooms[0].items[0].c = 'Good'; await db.put('properties', p); }, true);
    await again('the signature\'s name changed does', async (_, { db }) => { const p = await db.get('properties', 'p1'); p.inv.lock.signs[0].name = 'Sam Obo'; await db.put('properties', p); }, false);
    await again('put back too', async (_, { db }) => { const p = await db.get('properties', 'p1'); p.inv.lock.signs[0].name = 'Sam Obi'; await db.put('properties', p); }, true);
  });

  await part('2 on the website', async () => {
    await pg.evaluate(() => { window.print = () => { window.__printed = true; }; }); await pg.click('#doprint'); await until(async () => (await seals()).length); let S = await seals(); ok('2 Save PDF keeps the code, and no fingerprint it can\'t know', S.length === 1 && !S[0].sha && S[0].kind === 'inventory' && S[0].lock === LOCK && S[0].code === first.replace(/-/g, ''), S);
    await pg.click('#doprint'); await nap(500); ok('2 the same code is kept once', (await seals()).length === 1); await shot(pg, '2-bar');
    await pick(pg, '#sealpick', Buffer.from('hello')); await until(async () => /isn't a PDF/.test(await text(pg, '.toast'))); ok('2 a file that isn\'t a PDF is refused', /isn't a PDF/.test(await text(pg, '.toast')) && (await seals()).length === 1);
    await pick(pg, '#sealpick', PDF('web copy')); await until(async () => (await seals()).length === 2); S = await seals(); ok('2 the file picked has its fingerprint kept', S[1].sha === crypto.createHash('sha256').update(PDF('web copy')).digest('hex') && S[1].by === 'picked', S);
    await pick(pg, '#sealpick', PDF('web copy')); await nap(500); ok('2 once', (await seals()).length === 2);
    await pg.click('#sealcheck'); let T = await check(pg, PDF('web copy')); await shot(pg, '2-match'); ok('2 the same file: not changed, and it says which', /Not changed\. This is exactly the check-in inventory for 9 Cobden Street, L6 6AB whose fingerprint you kept on/.test(T) && /still the same/.test(T), T);
    T = await check(pg, PDF('web copY')); await shot(pg, '2-nomatch'); ok('2 one letter different: no match, without claiming it was tampered with', /No match/.test(T) && /may have been changed/.test(T) && /re-saved/.test(T), T); T = await check(pg, Buffer.from('x')); ok('2 not a PDF: it says so', /isn't a PDF/.test(T), T);
    T = await look(pg, first.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'l')); await shot(pg, '2-code'); ok('2 a code looked up, typed loosely', /That is a code of the check-in inventory for 9 Cobden Street/.test(T) && /still the same/.test(T) && /can't show that the wording/.test(T), T);
    T = await look(pg, '1234'); ok('2 a short code: it says how long', /16 letters and numbers/.test(T), T); T = await look(pg, 'ZZZZ-ZZZZ-ZZZZ-ZZZZ'); ok('2 a code of nothing here', /No record has that code/.test(T), T);
    for (const w of [320, 390]) { await pg.setViewportSize({ width: w, height: 700 }); ok(`2 it fits a screen ${w} wide`, await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('dialog.modal').scrollWidth <= document.querySelector('dialog.modal').clientWidth + 1)); }
    await pg.click('.mclose');
  });

  await part('3 the record moves on', async () => {
    await A.run(async (_, { db }) => { const p = await db.get('properties', 'p1'); p.inv.corr = [{ id: 'c1', at: '2026-12-05T10:00:00.000Z', f: 'c', from: 'Good', to: 'Fair', itemId: 'i1', item: 'Walls', roomId: 'r1' }]; await db.put('properties', p); });
    await A.load('p/p1/inventory'); await pg.click('#ckpdf'); let T = await check(pg, PDF('web copy')); ok('3 the old PDF is still the one that was saved, and the record has moved on', /Not changed/.test(T) && /added to or changed since/.test(T), T); T = await look(pg, first); ok('3 its code too', /added to or changed since/.test(T), T);
    await pg.click('#ckout a'); await pg.waitForSelector('#reccode'); ok('3 the link opens the report, with its new code', await code(pg) !== first && !await pg.locator('dialog[open]').count());
    const now = await code(pg); await pg.click('#sealcheck'); T = await look(pg, now); ok('3 a code printed but never saved from here is found', /That is a code of the check-in inventory/.test(T) && !/saved on/.test(T), T); await pg.click('.mclose');
    await A.load('p/p1/report'); ok('3 it is on Reports too', await pg.locator('#ckpdf').count() === 1);
  });

  await part('4 other phones, and a tenancy that has ended', async () => {
    await A.signIn(); await A.sync(); const B = await phone(cloud, 'B'); await B.signIn(); await B.sync(); await until(async () => (await seals(B).catch(() => [])).length === 2); ok('4 the fingerprints sync', (await seals(B)).length === 2);
    await A.load('p/p1/print/inventory'); await B.load('p/p1/print/inventory'); await pg.waitForSelector('#reccode'); await B.pg.waitForSelector('#reccode'); ok('4 the code is the same on both', await code(pg) === await code(B.pg));
    await A.run(async (_, { db }) => { const p = await db.get('properties', 'p1'); p.pastTen = [{ id: 'pt1', tenants: 'Sam Obi', start: '2026-12-01', endedAt: '2026-12-21', docs: {}, inv: p.inv, snap: { address: p.address, postcode: p.postcode, who: {}, rooms: [], utils: [], photos: [], compliance: {} } }]; p.inv = { rooms: {} }; p.tenancy = { docs: {} }; await db.put('properties', p); });
    await A.load('p/p1/report'); await pg.click('#ckpdf'); const T = await check(pg, PDF('web copy')); ok('4 found in a past tenancy', /Not changed/.test(T), T); ok('4 and its report opens there', /print\/inventory\/pt1$/.test(await pg.getAttribute('#ckout a', 'href'))); await pg.click('.mclose');
    await A.run(async (_, { db }) => { const p = await db.get('properties', 'p1'); p.pastTen = []; await db.put('properties', p); }); await A.load('p/p1/print/inventory'); await pg.waitForSelector('.print'); ok('4 not locked: no code and no buttons', !await pg.locator('#reccode, #sealbar').count());
    await A.load('p/p1/report'); ok('4 nor on Reports', !await pg.locator('#ckpdf').count()); await B.ctx.close();
  });

  await part('5 damaged or hostile fingerprints', async () => {
    const sha = crypto.createHash('sha256').update(PDF('evil')).digest('hex');
    await A.run(async (a, { db }) => { await db.put('properties', { id: 'p1', address: '<img src=x onerror="window.__x=1">', postcode: '', status: 'let', created: '2026-12-01T10:00:00.000Z', inv: a.inv, tenancy: { docs: {} }, seals: [null, 'x', { id: 's1', kind: 'nonsense', sha: a.sha }, { id: 's2', at: '2026-12-02T10:00:00.000Z', kind: 'inventory', lock: 'never', code: '', sha: a.sha, by: 'app' }] }); }, { inv: inv(), sha });
    await A.load('p/p1/inventory'); await pg.click('#ckpdf'); const T = await check(pg, PDF('evil')); ok('5 it holds up: text stays text, and a record that has gone is said to have', /Not changed/.test(T) && /no longer in the app/.test(T) && !await pg.evaluate(() => window.__x), T); await pg.click('.mclose');
  });

  await part('6 in the iPhone app', async () => {
    const N = await phone(new Cloud(), 'N'), q = N.pg; q.setDefaultTimeout(20000); await N.ctx.addInitScript(native); await N.put('properties', house()); await N.put('rooms', room({ name: 'Front' })); await q.reload();
    await N.load('p/p1/print/inventory'); await q.waitForSelector('#sealbar'); ok('6 nothing to pick by hand', !await q.locator('#sealpick').count());
    await q.evaluate(() => { window.__pdf = '%PDF-1.3\napp copy\n%%EOF'; window.__shared = false; }); await q.click('#doprint'); await nap(500); ok('6 cancelled: nothing kept', !(await seals(N)).length);
    await q.evaluate(() => { window.__fail = true; }); await q.click('#doprint'); await q.locator('.toast button', { hasText: 'Try again' }).waitFor(); ok('6 it failed: nothing kept', !(await seals(N)).length && !/Did this go/.test(await text(q, '.toast'))); await q.evaluate(() => { window.__fail = false; window.__shared = true; }); await q.locator('.toast button', { hasText: 'Try again' }).click(); await until(async () => (await seals(N)).length); await nap(400); const S = await seals(N); ok('6 shared, by Try again: the file\'s fingerprint is kept, once', S.length === 1 && S[0].by === 'app' && S[0].sha.length === 64, S);
    await q.click('#sealcheck'); let T = await check(q, PDF('app copy')); ok('6 recognised', /Not changed.*saved from the app on/.test(T), T); await q.click('.mclose'); await N.load('p/p1/print/checkout'); await q.waitForSelector('#sealbar'); await q.evaluate(() => { window.__pdf = '%PDF-1.3\nout\n%%EOF'; }); await q.click('#doprint'); await until(async () => (await seals(N)).length === 2); ok('6 the check-out report too', (await seals(N))[1]?.kind === 'checkout');

    await q.evaluate(() => { window.__noSha = true; }); await q.click('#doprint'); await until(async () => /fingerprint wasn't kept/.test(await text(q, '.toast'))); ok('6 no fingerprint came back: it says so', /fingerprint wasn't kept/.test(await text(q, '.toast')) && (await seals(N)).filter(x => x.sha).length === 2);
    await N.load('settings'); await q.waitForSelector('[data-fold=settings-lock]'); ok('6 the lock starts off', /Off/.test(await text(q, '[data-fold=settings-lock] summary'))); await openLock(q); ok('6 it names Face ID, and says the passcode works', /Ask for Face ID to open/.test(await text(q, '[data-fold=settings-lock]')) && /passcode always works/.test(await text(q, '[data-fold=settings-lock]')));
    await q.evaluate(() => { window.__refuse = true; }); await q.click('#lockon'); await until(async () => /Nothing was changed/.test(await text(q, '.toast'))); await until(async () => !await q.isChecked('#lockon')); ok('6 Face ID refused: still off', !await q.isChecked('#lockon') && !await q.evaluate(() => window.__on));
    await q.evaluate(() => { window.__refuse = false; }); await q.click('#lockon'); await q.waitForSelector('#lockafter'); await shot(q, '6-lock'); ok('6 on, after a minute away', /On · after 1 minute/.test(await text(q, '[data-fold=settings-lock] summary'))); await q.selectOption('#lockafter', '300'); await until(async () => /after 5 minutes/.test(await text(q, '[data-fold=settings-lock] summary'))); ok('6 how long can be changed', await q.evaluate(() => window.__after) === 300);
    await q.evaluate(() => { window.__on = false; window.__kind = 'none'; }); await N.load('p/p1/report'); await N.load('settings'); await openLock(q);
    ok('6 the choice is a number the iPhone knows', (await q.evaluate(() => window.__calls)).filter(x => x[0] === 'set').every(x => typeof (x[1].on ?? true) === 'boolean' && typeof (x[1].after ?? 0) === 'number'));
    ok('6 no page errors', !N.errs.length, N.errs); await N.ctx.close();
    const M = await phone(new Cloud(), 'M'); await M.ctx.addInitScript(native); await M.ctx.addInitScript(() => { window.__kind = 'none'; }); await M.load('settings'); await M.pg.reload(); await M.pg.waitForSelector('[data-fold=settings-lock]'); await openLock(M.pg); ok('6 no passcode on the iPhone: it says to set one', /no passcode/.test(await text(M.pg, '[data-fold=settings-lock]')) && !await M.pg.locator('#lockon').count());
    await M.pg.locator('details.lost summary').click(); M.word = 'ERASE'; await M.pg.click('#erase'); await until(() => M.pg.evaluate(() => sessionStorage.wasReset === '1').catch(() => false)); ok('6 Erase this phone turns the lock off', await M.pg.evaluate(() => sessionStorage.wasReset === '1')); await M.ctx.close();
    await A.load('settings'); await openLock(pg); ok('6 the website says where the lock is, and offers none', /In the iPhone app/.test(await text(pg, '[data-fold=settings-lock]')) && !await pg.locator('#lockon').count()); await shot(pg, '6-web');
  });

  await part('7 the Swift, as far as reading it goes (the build compiles it)', async () => {
    const sw = read('native/ios/App/App/CapacitorView.swift'), pl = read('native/ios/App/App/Info.plist'), lock = sw.slice(sw.indexOf('// MARK: - App lock'), sw.indexOf('// MARK: - LiDAR room scanner'));
    ok('7 iOS has its reason for Face ID: without one it ends the app', /<key>NSFaceIDUsageDescription<\/key>\s*<string>[^<]{20,}<\/string>/.test(pl)); ok('7 the plugin is registered', /registerPluginInstance\(LockPlugin\(\)\)/.test(sw) && /jsName = "PSLock"/.test(lock));
    ok('7 every unlock offers the passcode too', (lock.match(/evaluatePolicy\(\.(\w+)/g) || []).filter(x => x.startsWith('evaluatePolicy')).every(x => /\.deviceOwnerAuthentication$/.test(x))); ok('7 the waits offered are the ones it takes', /waits = \[0, 60, 300, 900\]/.test(lock) && /LOCK_WAIT = \[\[0,.*\[60,.*\[300,.*\[900,/.test(read('app.js')));
    ok('7 a longer wait is checked as turning it off is, and reset is refused while locked', /longer = lock\.on && \(after \?\? 0\) > lock\.after\s+guard turns \|\| longer/.test(lock) && /guard !AppLock\.shared\.locked else \{ call\.reject/.test(lock));
    ok('7 the PDF is fingerprinted before it is offered', /self\.present\(url, call, sha: try\? PrintSharePlugin\.sha256\(url\)\)/.test(sw));
  });
  ok('it went nowhere but our own cloud, with no page errors', !cloud.stray.length && !A.errs.length, [cloud.stray, A.errs]);
  await close?.(); console.log(fails ? `${fails} FAILED` : 'All passed'); process.exit(fails ? 1 : 0);
})();

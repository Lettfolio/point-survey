// v53 "two windows, odd clocks, damaged backups and a lost offline cache": erase and account changes across tabs, future dates, odd sign-in answers, restore, scan files, calendar, the service worker
const { Cloud, phone, prop, room, nap, close, readBackup } = require('./mock-supabase.cjs');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { chromium, devices } = require('./browser.cjs');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? ''))); if (!c) fails++; };
const U0 = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`), seen = [];
const csv = t => { const R = [[]]; let c = '', q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x !== '"') c += x; else if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else if (x === '"') q = true; else if (x === ',') { R.at(-1).push(c); c = ''; } else if (x === '\n') { R.at(-1).push(c.replace(/\r$/, '')); c = ''; R.push([]); } else c += x; } R.at(-1).push(c); return R; };
async function app(name = 'A', cloud = new Cloud()) {
  const A = await phone(cloud, name); seen.push([cloud, A]); const pg = A.pg; pg.setDefaultTimeout(8000);
  A.open = async (h, sel) => { await pg.goto(U0 + '#/' + h); await pg.reload(); await pg.waitForSelector(sel || (/^p\/\w+\/print/.test(h) ? 'article.print' : /^p\//.test(h) ? '#tab > :not([hidden])' : 'main')); };
  A.text = async s => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  A.prop = (id = 'p1') => A.get('properties', id);
  A.until = async (f, ms = 6000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(60); } while (Date.now() - t < ms); return v; };
  A.sees = (s, re) => A.until(async () => re.test(await A.text(s).catch(() => '')));
  A.set = async (s, v) => { const l = pg.locator(s).first(); if (await l.evaluate(e => e.tagName) === 'SELECT') await l.selectOption(v); else { await l.fill(v); await l.blur(); } };
  A.hash = h => A.until(async () => await pg.evaluate(() => location.hash) === h);
  A.at = () => pg.evaluate(() => location.hash);
  A.wide = () => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  A.jpg = async () => Buffer.from(await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; const x = c.getContext('2d'); x.fillStyle = '#48a'; x.fillRect(0, 0, 60, 40); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
  A.pick = async sel => { const n = (await A.all('photos')).length, fc = pg.waitForEvent('filechooser'); await pg.locator(sel).first().click(); await (await fc).setFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await A.jpg() }); return A.until(async () => (await A.all('photos')).length > n); };
  A.file = async sel => { const [d] = await Promise.all([pg.waitForEvent('download'), pg.locator(sel).first().click()]); const raw = fs.readFileSync(await d.path(), 'utf8'); return { name: d.suggestedFilename(), raw, rows: raw[0] === '\ufeff' ? csv(raw.slice(1)) : csv(raw) }; };
  A.draw = async (lines = [[[.1, .6], [.25, .2], [.35, .7], [.5, .25], [.62, .65], [.85, .35]]]) => { await pg.waitForSelector('.signpad canvas'); await pg.evaluate(async L => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const c = document.querySelector('.signpad canvas'), b = c.getBoundingClientRect(), fire = (t, [x, y]) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: b.left + x * b.width, clientY: b.top + y * b.height }));
    for (const l of L) { fire('pointerdown', l[0]); for (let i = 1; i < l.length; i++) for (let k = 1; k <= 8; k++) fire('pointermove', [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 8]); fire('pointerup', l.at(-1)); } }, lines); };
  A.sign = async (sel, who, why) => { await pg.locator(sel).first().click(); await pg.waitForSelector('#signf'); await pg.fill('#signf [name=name]', who); if (why) await pg.fill('#signf [name=why]', why); await A.draw(); if (await pg.locator('#signf [name=say]').count() && !await pg.locator('#signf [name=say]:checked').count()) await pg.check('#signf [name=say][value=none]'); await pg.click('#signf .primary'); await pg.waitForSelector('#signf', { state: 'detached' }); };
  return A;
}
const part = async (n, f) => { if (process.env.ONLY && !n.startsWith(process.env.ONLY)) return; try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 600)); } };
const d2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`, day = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const TEN = { tenants: 'Sam Obi', start: day(-20), rent: 800, deposit: 900, scheme: 'DPS', depRef: 'R1', depReceived: day(-20), depProtected: day(-15), docs: {} };
const inv = () => ({ date: day(-20), rooms: { r1: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean' }, { id: 'i2', name: 'Floor', c: 'Good', cl: 'Clean' }] }, out: { date: '', items: {} } });
const letP = o => prop({ status: 'let', tenancy: TEN, inv: inv(), ...o });

const J = JSON.stringify, shut = async (...L) => { for (const A of L) await A.ctx.close(); };
const fill = (c, o, n, tag) => { for (let i = 0; i < n; i++) c.write(o, { store: 'properties', id: tag + i, data: prop({ id: tag + i, address: tag + ' house ' + i, tenancy: { tenants: 'Tenant ' + i, docs: {} }, updatedAt: '2026-01-01T00:00:00.000Z' }), deleted: false }); };
const tab = async A => { const p = await A.ctx.newPage(); p.setDefaultTimeout(8000); p.on('dialog', d => d.accept()); await p.goto(U0); await p.waitForSelector('main'); return p; };
const syncIn = p => p.evaluate(() => { import('/sync.js').then(S => { S.syncNow(); }); });
const empty = A => A.run(async (_, { db }) => { for (const x of await db.all('settings')) if (/^syncCursor/.test(x.id)) await db.del('settings', x.id); for (const s of ['properties', 'syncbase']) await db.clear(s); });
const restore = async (A, data, how) => { await A.open('settings', '#imp'); const fc = A.pg.waitForEvent('filechooser'); await A.pg.click('#imp'); await (await fc).setFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(typeof data === 'string' ? data : J(data)) }); await A.pg.waitForSelector(how); const said = await A.text('dialog[open]'); A.dialogs.length = 0; await A.pg.click(how); await A.hash('#/'); await nap(500); return said; };
const old = f => A => A.run(f), expire = old(async (_, { db }) => { const a = await db.get('settings', 'auth'); a.value.exp = 0; await db.put('settings', a); });
const auth = async A => (await A.get('settings', 'auth'))?.value;
(async () => {
  await part('1 erase with a second window syncing', async () => {
    const left = []; for (const wait of [60, 140, 260]) {
      const c = new Cloud(); fill(c, 'u-dan', 190, 'a'); const A = await app('A', c); await A.signIn(); const T = await tab(A); await nap(1300); await empty(A);
      await A.open('settings', '#syncbox'); await A.pg.waitForSelector('#erase', { state: 'attached' }); A.word = 'ERASE'; await A.pg.evaluate(() => { window.prompt = () => 'ERASE'; window.confirm = () => true; localStorage.setItem('other-site', '1'); });
      await syncIn(T); await nap(wait); await A.pg.evaluate(() => document.getElementById('erase').click()); await T.waitForSelector('#erased'); await A.pg.waitForSelector('#authf, .hello'); await nap(1500);
      left.push([await A.run(async (_, { db }) => (await db.all('properties')).length + (await db.outbox()).length), await A.pg.evaluate(() => localStorage.getItem('other-site'))]); await A.ctx.close(); }
    ok('1 nothing is left, however far the other window had got', left.every(x => x[0] === 0), left); ok('1 and another site on the same address keeps its settings', left.every(x => x[1] === '1'), left);
  });
  await part('2 account changed with a second window syncing', async () => {
    const res = []; for (const wait of [40, 120, 220]) {
      const c = new Cloud(); fill(c, 'u-dan', 190, 'a'); const A = await app('A', c); await A.signIn(); await A.sync(); const T = await tab(A); await nap(1300); await empty(A); await A.run(async (_, { db }) => { await db.put('properties', { id: 'keep', address: 'x' }, { sync: true }); });
      await syncIn(T); await nap(wait); await A.run(async (_, { S }) => { await S.signOut(); await S.signIn('gareth@test.invalid', 'password1', async () => 'erase'); }); await nap(1200); await A.sync();
      res.push([[...c.rows.values()].filter(r => r.owner === 'u-gareth').length, (await A.all('properties')).length, (await auth(A)).user.id]); await A.ctx.close(); }
    const L = await app('L', new Cloud()); await L.signIn(); await L.sync(); await L.put('photos', { id: 'ph9', propertyId: 'p1', roomId: 'r1', stage: 'before' }); await L.put('properties', prop({}));
    const late = await L.run(async (_, { db }) => { const { setOwner } = await import('./db.js'), out = []; setOwner('u-somebody-else'); for (const f of [() => db.del('properties', 'p1', { sync: true }), () => db.del('photos', 'ph9', { with: 'p1' }), () => db.patch('photos', 'ph9', { uploaded: true }, { guard: true })]) out.push(await f().then(() => 'done', e => e.message)); out.push(!!await db.get('properties', 'p1'), (await db.get('photos', 'ph9'))?.uploaded === true); return out; });
    ok("2 a sync for the last account can't delete here, or mark a file as sent", JSON.stringify(late) === JSON.stringify(['Sync stopped', 'Sync stopped', 'Sync stopped', true, false]), late); await L.ctx.close();
    ok("2 nothing of the first account's is left, or sent to the second's cloud", res.every(r => r[0] === 0 && r[1] === 0 && r[2] === 'u-gareth'), res);
  });
  await part('3 a late renewal', async () => {
    const c = new Cloud(), A = await app('A', c); await A.put('properties', letP()); await A.signIn(); await A.sync(); const T = await tab(A); await nap(1300); await expire(A);
    let hold = true; await A.ctx.route(/grant_type=refresh_token/, async r => { if (hold) await nap(1500); return r.fallback(); }); await syncIn(T); await nap(300);
    await A.run(async (_, { S }) => { await S.signOut(); await S.signIn('gareth@test.invalid', 'password1', async () => 'erase'); }); await nap(2200); hold = false; ok("3 one window's late renewal can't put the last account back", (await auth(A)).user.id === 'u-gareth', await auth(A));
    await A.put('properties', prop({ id: 'gp' })); await A.sync(); ok('3 and what is added next goes to the new one', J([...c.rows.values()].filter(r => r.id === 'gp').map(r => r.owner)) === '["u-gareth"]'); await shut(A);
  });
  await part('4 odd sign-in answers', async () => {
    for (const [n, body] of [['a Wi-Fi page', '<html>Welcome</html>'], ['an empty answer', '{}']]) { const c = new Cloud(), A = await app('A', c); await A.put('properties', letP()); await A.signIn(); await A.sync(); await expire(A); let on = true;
      await A.ctx.route(/grant_type=refresh_token/, r => on ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/html' }, body }) : r.fallback()); const s = await A.sync();
      ok(`4 ${n} is reported, and the sign-in kept`, /odd answer/.test(s.error) && (await auth(A)).refresh === 'r-u-dan', [s, await auth(A)]); on = false; await A.patch('properties', 'p1', { notes: 'x' }); const s2 = await A.sync(); ok(`4 ${n}: the next sync works`, !s2.error && c.row('properties', 'p1').data.notes === 'x', s2); await shut(A); }
  });
  await part('5 half-typed forms', async () => {
    const A = await app(); await A.put('properties', letP()); await A.signIn(); await A.sync(); await A.pg.evaluate(() => { localStorage.setItem('ps-draft:new', JSON.stringify({ at: Date.now(), v: { address: '7 Secret Road' } })); localStorage.setItem('ps-homeview', 'cards'); }); await A.run(async (_, { S }) => { await S.signOut(); });
    await A.open('settings', '#authf'); await A.pg.fill('#authf [name=email]', 'gareth@test.invalid'); await A.pg.fill('#authf [name=password]', 'password1'); await A.pg.click('#authf .primary'); await A.pg.click('#acsep'); await A.pg.waitForSelector('#signout');
    ok('5 go when this phone\'s copy is erased for another account', !await A.pg.evaluate(() => localStorage.getItem('ps-draft:new')) && !(await A.all('properties')).length); await shut(A);
  });
  await part('6 dates in the future', async () => {
    const far = '2099-01-01T00:00:00.000Z', c = new Cloud(); c.write('u-dan', { store: 'properties', id: 'p1', data: letP({ updatedAt: far }), deleted: false }); c.write('u-dan', { store: 'rooms', id: 'r1', property_id: 'p1', data: room({ updatedAt: far }), deleted: false });
    const A = await app('A', c), B = await app('B', c); await A.signIn(); await B.signIn(); await A.sync(); await B.sync(); await A.run(async (_, { db }) => { await db.del('rooms', 'r1'); }); await A.sync(); await A.sync(); await B.sync(); ok('6 a room stamped 2099 can be deleted', !await A.get('rooms', 'r1') && !await B.get('rooms', 'r1') && c.row('rooms', 'r1').deleted);
    await A.run(async (_, { db }) => { await db.delProp('p1'); }); await A.sync(); await A.sync(); await B.sync(); await B.sync(); await A.sync(); ok('6 and so can the property', !await A.prop() && !await B.prop() && c.row('properties', 'p1').deleted);
    await restore(A, { app: 'point-survey', properties: [prop({ id: 'p7', updatedAt: '9999-01-01T00:00:00.000Z', deleted: true })] }, '#rsmiss'); const p = await A.prop('p7'); ok('6 a restored one is stamped now, and never hidden', p.updatedAt < '2030' && !('deleted' in p), p);
    // a cloud row the server itself dated 2099: what comes after still arrives
    const far1 = c.write('u-dan', { store: 'properties', id: 'odd', data: prop({ id: 'odd' }), deleted: false }); far1.updated_at = '2099-01-01T00:00:00.000000+00:00'; await B.sync(); await A.put('properties', prop({ id: 'after' })); await A.sync(); await B.sync(); ok('6 a row dated 2099 by the server hides nothing after it', !!await B.prop('after') && !!await B.prop('odd')); await shut(A, B);
    const D = await app('D'); ok('6 a clock two years out is still put right', await D.pg.evaluate(async () => { const d = await import('/db.js'); d.setClockSkew(-2 * 365 * 864e5 - 9e8); return d.nowIso() < '2025'; })); await shut(D);
  });
  await part('7 a record nested thousands deep', async () => {
    const c = new Cloud(); let o = {}; for (let i = 0; i < 2500; i++) o = { a: o }; c.write('u-dan', { store: 'properties', id: 'deep', data: { id: 'deep', address: 'x', o }, deleted: false }); c.write('u-dan', { store: 'properties', id: 'fine', data: prop({ id: 'fine' }), deleted: false });
    const A = await app('A', c), s = await (async () => { await A.signIn(); return A.sync(); })(); ok('7 is passed over, and sync carries on without an error', !s.error && !!await A.prop('fine') && !await A.prop('deep'), s); await shut(A);
  });
  await part('8 backup and restore', async () => {
    const A = await app(); await A.put('properties', letP()); await A.put('properties', prop({ id: 'p2', address: 'Two' })); await A.photo({ id: 'ph1', propertyId: 'p1' }); await A.photo({ id: 'ph2', propertyId: 'p1' }); await A.photo({ id: 'ph3', propertyId: 'p1' }); await A.run(async (_, { db }) => { await db.put('settings', { id: 'prefs', values: { company: 'Mine Ltd' } }); });
    const get = async one => { await A.open('settings', '#exp'); if (one) await A.pg.selectOption('#expwhat', one); await A.pg.click('#exp'); await A.pg.waitForSelector('#shareb'); const t = await A.text('dialog[open]'); return [readBackup((await A.file('#shareb')).raw), t]; };
    const [all, said] = await get(''), [one] = await get('p1'); ok('8 the backup says it is not encrypted', /isn't encrypted, and anyone who has it can read it/.test(said), said); ok('8 one property\'s file carries your settings too, as the whole one does (v56, CTO v55 check F2: a set of one-property files is a whole backup; before, a one-property file left them out)', (one.settings || []).some(x => x.id === 'prefs') && all.settings.some(x => x.id === 'prefs'));
    one.settings = [{ id: 'prefs', values: { company: 'Evil Ltd' } }]; await restore(A, one, '#rsall'); ok('8 and one with settings in it changes none of yours', (await A.get('settings', 'prefs')).values.company === 'Mine Ltd');
    const B = await app('B'); await B.signIn('gareth'); all.photos[1].blob = 'junk'; const ask = await restore(B, all, '#rsmiss'); ok('8 restoring names the account it will upload to', /uploads to gareth@test.invalid, tenant details included/.test(ask), ask);
    ok('8 one damaged photo is counted and the rest come back', (await B.all('photos')).length === 2 && B.dialogs.some(d => /1 item was skipped/.test(d)), B.dialogs); await shut(A, B);
  });
  await part('9 codes the app never wrote', async () => {
    const A = await app(); await A.put('properties', prop({ defects: [{ id: 'd1', element: 'Roof', desc: 'Slipped', sev: 9, created: '2026-12-01T00:00:00Z' }] })); await A.put('rooms', room()); await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'Fix', unit: 'item', qtyMode: 'manual', qty: 1, rate: 100, status: 'planned', trade: 'Roofer', priority: 'odd', created: '2026-12-01T00:00:00Z' });
    for (const h of ['defects', 'print/builder', 'print/owner', 'print/schedule', 'print/sow', 'print/repair/d1', 'works']) { await A.open('p/p1/' + h, 'main, article.print, .pad'); ok(`9 ${h} opens`, !/couldn't open/.test(await A.text('#app'))); } await shut(A);
  });
  await part('10 links and calendar', async () => {
    const A = await app(); await A.put('properties', prop({ status: 'accepted', address: '1 T\rEND:VEVENT\rBEGIN:VEVENT\rSUMMARY:Pay', viewDate: day(3), completion: day(9), purchase: { ms: { completion: { date: day(9) } }, contacts: [{ id: 'c1', role: 'Solicitor', name: 'S', email: 'sol@firm.co.uk?bcc=thief@evil.example&x=' }], qs: [{ id: 'q1', text: 'Q' }], before: [] } }));
    await A.open('p/p1/buy', 'a[href^="mailto:"]'); const L = await A.pg.$$eval('a[href^="mailto:"]', l => l.map(a => a.getAttribute('href'))); ok('10 an address can\'t add a second recipient to an email', L.length >= 1 && L.every(h => /^mailto:sol@firm\.co\.uk%3Fbcc%3Dthief@/.test(h)), L);
    const src = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8'), f = src.match(/const escI = (.*);/)[1], esc = eval(f); ok('10 nor add an event to the calendar file', !/[\r\n]/.test(esc('1 T\rEND:VEVENT\r\nBEGIN\nx')), esc('a\rb')); await shut(A);
  });
  await part('11 scan split into many storeys', async () => {
    const glb = S => { const T = 36, f = new Float32Array(T * 9); for (let i = 0; i < T; i++) f.set([0, 0, 0, 0, 0, 115, 115, 0, 0], i * 9); const bin = Buffer.from(f.buffer), N = [...Array(S).keys()];
      let s = Buffer.from(J({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: N }], nodes: [...N.map(i => ({ name: 'Story ' + i, children: [S + i] })), ...N.map(() => ({ name: 'Floor', mesh: 0 }))], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], buffers: [{ byteLength: bin.length }], bufferViews: [{ buffer: 0, byteLength: bin.length }], accessors: [{ bufferView: 0, componentType: 5126, count: T * 3, type: 'VEC3', min: [0, 0, 0], max: [115, 0, 115] }] })); s = Buffer.concat([s, Buffer.alloc((4 - s.length % 4) % 4, 0x20)]);
      const h = Buffer.alloc(20), b = Buffer.alloc(8); b.writeUInt32LE(bin.length, 0); b.writeUInt32LE(0x004E4942, 4); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + s.length + bin.length, 8); h.writeUInt32LE(s.length, 12); h.writeUInt32LE(0x4E4F534A, 16); return Buffer.concat([h, s, b, bin]); };
    for (const S of [8, 200]) { const A = await app(); await A.put('properties', prop()); await A.put('rooms', room()); await A.open('p/p1/plan', '#scans'); await A.pg.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); const fc = A.pg.waitForEvent('filechooser'); await A.pg.locator('#scans button:has-text("scan file"), #scans button:has-text("pload")').first().click(); const t = Date.now(); await (await fc).setFiles({ name: 's.glb', mimeType: 'application/octet-stream', buffer: glb(S) });
      const done = await A.until(async () => (await A.all('scans')).length && await Promise.race([A.pg.evaluate(() => true), nap(700).then(() => false)]), 30000); await nap(500); const alive = await Promise.race([A.pg.evaluate(() => true), nap(12000).then(() => false)]); ok(`11 ${S} storeys: the app is answering within 20 seconds`, done && alive && Date.now() - t < 20000, Date.now() - t); await shut(A); }
  });
  await part('12 the clock on a lock', async () => {
    const A = await app(); await A.put('properties', letP()); await A.put('rooms', room()); await A.run(async (_, { db }) => { await db.put('settings', { id: 'clockSkew', ms: 40 * 864e5 }); }); await A.open('p/p1/inventory', '#invlock'); await A.until(() => A.pg.evaluate(async () => { const d = await import('/db.js'); return Date.parse(d.nowIso()) > Date.now() + 864e5; })); await A.pg.click('#invlock'); await A.pg.waitForSelector('#invfix');
    ok('12 a lock carries the server\'s time, not a wrong phone\'s', Math.abs(Date.parse((await A.prop()).inv.lock.at) - Date.now() - 40 * 864e5) < 6e4); await shut(A);
  });
  await part('13 offline files', async () => {
    // the install is counted once the worker is in control: the files go into the cache one put at a time, so a count part-way through is short
    const root = path.join(__dirname, '..'), over = {}, seenV = new Set(), types = { js: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', png: 'image/png' };
    const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), f = u.pathname === '/' ? 'index.html' : u.pathname.slice(1); if (u.searchParams.get('v')) seenV.add(u.searchParams.get('v')); let b = over[f]; if (b === undefined) try { b = fs.readFileSync(path.join(root, f)); } catch { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'text/plain', 'cache-control': 'no-cache' }); r.end(b); }); await new Promise(d => srv.listen(0, '127.0.0.1', d));
    const U = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch(), c = await b.newContext({ ...devices['iPhone 14'] }), pg = await c.newPage(), sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), js = fs.readFileSync(path.join(root, 'app.js'), 'utf8'), V = sw.match(/VERSION = '([^']+)'/)[1];
    const n = k => pg.evaluate(async k => await caches.has(k) ? (await (await caches.open(k)).keys()).length : 0, k), until = async (f, ms = 9000) => { const t = Date.now(); let v; while (!(v = await f().catch(() => 0)) && Date.now() - t < ms) await nap(100); return v; };
    ok('13 app.js and sw.js name the same release', js.includes(`RELEASE = '${V}'`), V); await pg.goto(U); await pg.evaluate(async () => { await (await caches.open('other-app-v3')).put('/x', new Response('x')); }); await until(() => pg.evaluate(() => !!navigator.serviceWorker.controller)); const all = await until(() => n(V)); ok('13 it installs whole, asking for this version by name', all === 14 && seenV.has(V), [all, [...seenV]]);
    await pg.evaluate(k => caches.delete(k), V); await pg.reload(); ok('13 a lost cache is fetched again', await until(async () => await n(V) === 14)); await c.setOffline(true); await pg.reload(); ok('13 and the app opens offline after it', !!await pg.waitForSelector('.hello').catch(() => 0)); await c.setOffline(false);
    // the new sw.js is out but the server still hands over the old app.js
    over['sw.js'] = sw.replace(`'${V}'`, "'ps-v99'"); const upd = () => pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update().catch(() => {}); }).catch(() => {}); await upd(); await nap(1500); ok('13 a half-arrived release is not installed', await n('ps-v99') === 0 && await n(V) === 14);
    over['app.js'] = js.replace(`RELEASE = '${V}'`, "RELEASE = 'ps-v99'"); await upd(); ok('13 and is once the rest arrives', await until(async () => await n('ps-v99') === 14 && await n(V) === 0)); ok("13 another site's cache is left alone", await n('other-app-v3') === 1); await b.close(); srv.close();
  });
  for (const [c, A] of seen) { if (A.errs.length) ok(`no page errors on ${A.name}`, false, A.errs); if (c.stray.length) ok('nothing left this machine', false, c.stray); }
  await close(); console.log(fails ? `\n${fails} failed` : '\nAll passed'); process.exit(fails ? 1 : 0);
})();

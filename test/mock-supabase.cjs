// A pretend Supabase for the sync tests: sign-in, the ps_records table (owner-only rows, updated_at stamped by the server, filters,
// conditional PATCH, insert that ignores duplicates) and the ps-photos bucket. Every request that isn't for localhost ends here:
// calls to the project in config.js are answered from memory, anything else is refused and listed in cloud.stray. Nothing leaves this machine.
const { chromium, devices, said } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
const HOST = /^https:\/\/[a-z0-9]+\.supabase\.co\//, LOCAL = /^(https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/|data:|blob:)/;
const nap = ms => new Promise(r => setTimeout(r, ms));
class Cloud {
  constructor() { this.rows = new Map(); this.files = new Map(); this.log = []; this.stray = []; this.last = 0; this.before = null; this.badFile = null; this.mfa = {}; this.asked = []; this.links = new Map(); this.signs = new Map(); } // before(kind, what, phone): runs ahead of a write or upload; badFile: { re, status }
  now() { this.last = Math.max(Date.now() * 1000, this.last + 1); return new Date(Math.floor(this.last / 1000)).toISOString().slice(0, -1) + String(this.last % 1000).padStart(3, '0') + '+00:00'; } // microseconds, like Postgres
  key(owner, store, id) { return [owner, store, id].join('|'); }
  row(store, id, owner = 'u-dan') { return this.rows.get(this.key(owner, store, id)); }
  write(owner, r) { const row = { property_id: null, ...r, owner, updated_at: this.now() }; this.rows.set(this.key(owner, r.store, r.id), row); return row; }
  async answer(route, ph) {
    const q = route.request(), u = new URL(q.url()), m = q.method(), p = u.pathname, eq = k => u.searchParams.get(k)?.replace(/^eq\./, '');
    const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
    const send = (status, b) => route.fulfill({ status, headers: H, body: JSON.stringify(b) });
    if (m === 'OPTIONS') return route.fulfill({ status: 200, headers: H });
    if (ph.offline) return route.abort('internetdisconnected');
    // an account in cloud.mfa ({ 'u-dan': '123456' }) has an authenticator app: the password gives an aal1 token, and the code an aal2 one
    const session = (id, two) => { const app = this.mfa[id]; return { access_token: app ? `h.${Buffer.from(JSON.stringify({ aal: two ? 'aal2' : 'aal1' })).toString('base64url')}.${id}` : id, refresh_token: (two ? '2-' : 'r-') + id, expires_in: 3600, expires_at: Math.round(Date.now() / 1000) + 3600,
      user: { id, email: id.slice(2) + '@test.invalid', ...(app ? { factors: [{ id: 'f-old', factor_type: 'totp', status: 'unverified' }, { id: 'f-' + id, factor_type: 'totp', status: 'verified' }] } : {}) } }; };
    const me = (q.headers().authorization || '').replace('Bearer ', '').split('.').pop();
    if (p === '/auth/v1/token') { const b = q.postDataJSON(); return send(200, b.email ? session('u-' + b.email.split('@')[0]) : session(b.refresh_token.slice(2), b.refresh_token[0] === '2')); }
    const fac = p.match(/^\/auth\/v1\/factors\/([^/]+)\/(challenge|verify)$/);
    if (fac) { const b = q.postDataJSON() || {}; this.log.push([ph.name, fac[2], fac[1], b.code || '']); if (fac[1] !== 'f-' + me) return send(404, { error_code: 'mfa_factor_not_found', msg: 'Factor not found' });
      return fac[2] === 'challenge' ? send(200, { id: 'ch-1', type: 'totp', expires_at: 0 }) : b.challenge_id === 'ch-1' && b.code === this.mfa[me] ? send(200, session(me, true)) : send(422, { error_code: 'mfa_verification_failed', msg: 'Invalid TOTP code entered' }); }
    if (p === '/auth/v1/logout') this.log.push([ph.name, 'logout', '', me]);
    if (p.startsWith('/auth/')) return send(200, {});
    if (p === '/rest/v1/ps_records') {
      if (m === 'GET') {
        const pick = [...this.rows.values()].filter(r => r.owner === me && (!eq('id') || (/^in\./.test(eq('id')) ? eq('id').slice(4, -1).split(',').map(x => x.replace(/^"|"$/g, '')).includes(r.id) : r.id === eq('id'))) && (!u.searchParams.get('property_id') || r.property_id === eq('property_id'))
          && (!/^eq\./.test(u.searchParams.get('store') || '') || r.store === eq('store')) && (!/^neq\./.test(u.searchParams.get('store') || '') || r.store !== u.searchParams.get('store').slice(4))
          && (!/^gt\./.test(u.searchParams.get('updated_at') || '') || stamp(r.updated_at) > stamp(u.searchParams.get('updated_at').slice(3))));
        const by = r => /^updated_at/.test(u.searchParams.get('order') || '') ? stamp(r.updated_at) : r.store + '|' + r.id, from = +(u.searchParams.get('offset') || 0);
        // v59: only the columns asked for come back, as PostgREST does: a column, or name:column->>key (text, null where the row hasn't got the key). Anything else is refused with a 400
        const cols = (u.searchParams.get('select') || '').split(',').map(c => c.match(/^(?:(\w+):)?(store|id|data|deleted|updated_at|property_id)(?:->>(\w+))?$/)); if (cols.some(c => !c)) return send(400, { code: 'PGRST100', message: 'failed to parse select parameter' });
        const cell = (r, [, , col, key]) => key ? r[col]?.[key] == null ? null : String(r[col][key]) : r[col];
        return send(200, pick.sort((a, b) => by(a) < by(b) ? -1 : 1).slice(from, from + +(u.searchParams.get('limit') || 1000)).map(r => Object.fromEntries(cols.map(c => [c[1] || c[3] || c[2], cell(r, c)]))));
      }
      const b = q.postDataJSON(), id = b.id || eq('id'), store = b.store || eq('store'); await this.before?.('row', store + ':' + id, ph);
      const cur = this.row(store, id, me); let how = m;
      if (m === 'PATCH' ? !cur || eq('owner') !== me || stamp(cur.updated_at) !== stamp(eq('updated_at') || '') : cur && /ignore-duplicates/.test(q.headers().prefer || '')) { this.log.push([ph.name, m + ' missed', store, id]); return send(200, []); }
      if (m === 'POST' && b.owner !== me) return send(403, { message: 'new row violates row-level security policy' });
      this.log.push([ph.name, how, store, id]);
      return send(m === 'POST' ? 201 : 200, [{ updated_at: this.write(me, m === 'PATCH' ? { ...cur, ...b } : b).updated_at }]);
    }
    // v63: the AI service. cloud.ai(body, phone) gives { status, body }, or a result to send back; every request it gets is kept in cloud.asked
    if (p === '/functions/v1/ps-ai') { const b = q.postDataJSON(); this.asked.push(b); const a = await this.ai?.(b, ph) ?? { status: 404, body: {} }; return send(a.status || 200, a.body || { result: a }); }
    // v65: builder links, as supabase/009_links.sql has them (test/links-db.sh checks the real rules). cloud.links = null: the database hasn't got them yet
    if (/^\/rest\/v1\/(ps_links|ps_link_photos|rpc\/ps_link_)/.test(p)) {
      if (!this.links) return send(404, { code: 'PGRST205' }); const L = this.links, b = /POST|PATCH/.test(m) ? q.postDataJSON() : null, live = t => [...L.values()].find(l => l.token === t && Date.parse(l.expires_at) > Date.now() && !this.row('properties', l.property_id, l.owner)?.deleted);
      this.log.push([ph.name, m, p.split('/').pop(), eq('id') || '']);
      if (p.includes('/rpc/')) { const l = live(b.p_token), f = p.split('ps_link_')[1]; if (!l) return send(200, null);
        if (f === 'open') { l.opened_at ||= this.now(); return send(200, { id: l.id, pack: l.pack, expires: l.expires_at, sent: l.replied_at }); } if (f === 'photo') return send(200, l.photos.get(b.p_n) ?? null);
        l.reply = b.p_reply; l.replied_at = this.now(); l.replies++; return send(200, l.replied_at); }
      const mine = [...L.values()].filter(l => l.owner === me && (!eq('id') || l.id === eq('id'))), cols = l => Object.fromEntries((u.searchParams.get('select') || 'id').split(',').map(c => [c, l[c]]));
      if (p.endsWith('ps_link_photos')) { if (m === 'POST') { if (this.badPhoto) return send(500, {}); L.get(b.link).photos.set(b.n, b.jpg); return send(201, []); }
        const l = L.get(eq('link')), keep = (u.searchParams.get('n') || '').match(/\((.*)\)/)?.[1].split(',').map(Number) || []; for (const n of [...l.photos.keys()]) if (!keep.includes(n)) l.photos.delete(n); return send(200, []); }
      if (m === 'GET') return send(200, mine.map(cols)); if (m === 'DELETE') { for (const l of mine) L.delete(l.id); return send(200, []); }
      if (m === 'PATCH') { for (const l of mine) Object.assign(l, b); return send(200, mine.map(cols)); }
      if ([...L.values()].some(l => l.owner === me && l.property_id === b.property_id && l.builder_id === b.builder_id)) return send(409, { code: '23505' });
      const l = { id: require('crypto').randomUUID(), owner: me, created_at: this.now(), opened_at: null, reply: null, replied_at: null, replies: 0, photos: new Map(), ...b }; L.set(l.id, l); return send(201, [cols(l)]);
    }
    // v66: signing links, as supabase/010_signs.sql has them. cloud.signs = null: not in the database yet
    if (/^\/rest\/v1\/(ps_signs|ps_sign_photos|rpc\/ps_sign_)/.test(p)) {
      if (!this.signs) return send(404, { code: 'PGRST205' }); const L = this.signs, b = /POST|PATCH/.test(m) ? q.postDataJSON() : null; this.log.push([ph.name, m, p.split('/').pop(), eq('id') || '']);
      if (p.includes('/rpc/')) { const f = p.split('ps_sign_')[1], l = [...L.values()].find(x => x.token === b.p_token && Date.parse(x.expires_at) > Date.now() && !this.row('properties', x.property_id, x.owner)?.deleted); if (!l) return send(200, null);
        if (f === 'open') { l.opened_at ||= this.now(); return send(200, { id: l.id, pack: l.pack, pack_at: l.pack_at, expires: l.expires_at, signed: l.signed_at }); } if (f === 'photo') return send(200, l.photos.get(b.p_n) ?? null);
        if (!b.p_reply?.name?.trim() || !/^data:image\/png;base64,/.test(b.p_reply.img || '') || !(b.p_reply.key?.length >= 16)) return send(400, { code: '22023' });
        if (l.signed_at) return send(200, l.reply.key === b.p_reply.key ? { at: l.signed_at } : { why: 'signed', at: l.signed_at }); if (l.pack_at !== b.p_seen) return send(200, { why: 'changed' });
        l.reply = b.p_reply; l.signed_at = this.now(); if (this.loseAnswer) { this.loseAnswer = false; return route.abort('connectionreset'); } return send(200, { at: l.signed_at }); }
      const mine = [...L.values()].filter(l => l.owner === me && (!eq('id') || l.id === eq('id'))), cols = l => Object.fromEntries((u.searchParams.get('select') || 'id').split(',').map(c => [c, l[c]]));
      if (p.endsWith('ps_sign_photos')) { if (m === 'POST') { if (L.get(b.link).signed_at) return send(403, { code: '42501' }); L.get(b.link).photos.set(b.n, b.jpg); return send(201, []); }
        const l = L.get(eq('link')), keep = (u.searchParams.get('n') || '').match(/\((.*)\)/)?.[1].split(',').map(Number) || []; if (!l.signed_at) for (const n of [...l.photos.keys()]) if (!keep.includes(n)) l.photos.delete(n); return send(200, []); }
      if (m === 'GET') return send(200, mine.map(cols)); if (m === 'DELETE') { for (const l of mine) L.delete(l.id); return send(200, []); }
      if (Object.keys(b).some(k => !['token', 'property_id', 'lock', 'signer', 'pack', 'mark', 'expires_at'].includes(k))) return send(403, { code: '42501' });
      if (m === 'PATCH') { const on = mine.filter(l => !l.signed_at); for (const l of on) Object.assign(l, b, { pack_at: this.now() }); return send(200, on.map(cols)); }
      if ([...L.values()].some(l => l.owner === me && ['property_id', 'lock', 'signer'].every(k => l[k] === b[k]))) return send(409, { code: '23505' });
      const l = { id: require('crypto').randomUUID(), owner: me, created_at: this.now(), pack_at: this.now(), opened_at: null, reply: null, signed_at: null, photos: new Map(), ...b }; L.set(l.id, l); return send(201, [cols(l)]);
    }
    if (p.startsWith('/storage/v1/object/')) {
      const f = decodeURIComponent(p.replace(/^\/storage\/v1\/object(\/authenticated)?\/ps-photos\/?/, ''));
      if (m === 'POST') { await this.before?.('file', f, ph); this.files.set(f, q.postDataBuffer() || Buffer.from('x')); return send(200, {}); }
      if (m === 'DELETE') { for (const x of q.postDataJSON().prefixes) this.files.delete(x); return send(200, []); }
      if (this.badFile?.re.test(f)) return send(this.badFile.status, { message: 'mock failure' });
      return this.files.has(f) ? route.fulfill({ status: 200, headers: { ...H, 'content-type': 'image/jpeg' }, body: this.files.get(f) }) : send(400, { message: 'Object not found' });
    }
    return send(404, {});
  }
}
// v58.1: a page error as the browser gave it: its name too (WebKit's console errors are split at the first colon, so "Cannot load blob:http://…"
// arrived as "ttp://…") and the first lines of its stack, which say what in app.js started it
const errText = e => { const st = String(e.stack || '').split('\n').filter(l => /^\s+at /.test(l)).slice(0, 3).map(l => l.trim()).join(' < ');
  return `${e.name && e.name !== 'Error' ? e.name + ': ' : ''}${e.message}${st ? ` {${st}}` : ''}`; };
const stamp = s => { const [a, f = ''] = s.replace(/Z$|\+00:00$/, '').split('.'); return a + '.' + f.padEnd(6, '0'); };
let browser; const launch = async () => browser ||= await chromium.launch(), close = () => browser?.close();
// One phone: its own browser context (so its own database), joined to a cloud. ph.run(fn, arg) runs in the page with { db, S (sync.js) }
async function phone(cloud, name = 'A') {
  const ctx = await (await launch()).newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' }), ph = { name, ctx, offline: false, errs: [], dialogs: [], yes: true };
  await ctx.route(url => !LOCAL.test(url.href), route => { if (HOST.test(route.request().url())) return cloud.answer(route, ph); cloud.stray.push(route.request().url()); return route.abort(); });
  // v56: the app's own dialogs for what can't be undone (dialog.sure) are answered the way the browser's are: ph.yes taps the red button or Cancel,
  // ph.word is typed first where a word is asked for (empty, like an empty prompt, unless a test sets it). ph.sureAuto = false leaves them for the test to answer
  await ctx.exposeBinding('__psSure', (src, text) => { ph.dialogs.push(text); return ph.sureAuto === false ? null : { yes: ph.yes, word: ph.word ?? '' }; });
  await ctx.addInitScript(() => { new MutationObserver(async () => { const d = document.querySelector('dialog.sure[open]:not([data-asked])'); if (!d) return; d.dataset.asked = '1';
    const a = await window.__psSure(d.innerText.replace(/\s+/g, ' ').trim()); if (!a) return; const w = d.querySelector('input[name=w]'); if (w) { w.value = a.word; w.dispatchEvent(new Event('input', { bubbles: true })); }
    const y = d.querySelector('[data-yes]'); (a.yes && !y.disabled ? y : d.querySelector('[data-no]')).click(); }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] }); });
  // v58: the app's own "which day?" chooser (choose(), #choose) is left for the test to answer, unless ph.chooseAnswer names the choice to tap
  // (e.g. 'start'). Each one shown is kept in ph.chosen, with its text
  ph.chosen = []; await ctx.exposeBinding('__psPick', (src, text) => { ph.chosen.push(text); return typeof ph.chooseAnswer === 'string' ? ph.chooseAnswer : null; });
  await ctx.addInitScript(() => { new MutationObserver(async () => { const c = document.querySelector('dialog[open] #choose:not([data-asked])'); if (!c) return; c.dataset.asked = '1';
    const k = await window.__psPick(c.closest('dialog').innerText.replace(/\s+/g, ' ').trim()); if (k != null) c.querySelector(`[data-choose="${k}"]`)?.click(); }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] }); });
  const pg = ph.pg = await ctx.newPage(); pg.on('pageerror', e => ph.errs.push(`${errText(e)} [at ${(pg.url().split('#')[1] || '/')}]`)); pg.on('dialog', d => { ph.dialogs.push(d.message()); return ph.yes ? d.accept() : d.dismiss(); });
  pg.on('crash', () => { ph.errs.push(`the page crashed [at ${(pg.url().split('#')[1] || '/')}]`); console.log(`DIAG the page of phone ${name} crashed at ${pg.url().split('#')[1] || '/'}`);
    console.log(`DIAG its last requests: ${JSON.stringify(ph.reqs.slice(-10))}`); setTimeout(() => said.slice(-40).forEach(l => console.log(`DIAG browser: ${l}`)), 500); });
  // v59: the last requests and how each ended (a crash prints them)
  ph.reqs = []; for (const [ev, w] of [['request', 'asked'], ['requestfinished', 'done'], ['requestfailed', 'failed']]) pg.on(ev, r => { ph.reqs.push(`${Date.now() % 1e6} ${w} ${r.method()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 70)}`); if (ph.reqs.length > 40) ph.reqs.shift(); }); // v58.1: said, not only "Target page … has been closed" // v58: a page error says the screen it happened on, to trace it
  await pg.goto(U); await pg.waitForTimeout(400);
  ph.run = (f, a) => pg.evaluate(`(async a => { const { db } = await import('/db.js'), S = await import('/sync.js'); return (${f})(a, { db, S }); })(${JSON.stringify(a ?? null)})`);
  ph.get = (s, id) => ph.run(async ([s, id], { db }) => { const x = await db.get(s, id); return x ? JSON.parse(JSON.stringify(x)) : null; }, [s, id]);
  ph.all = s => ph.run(async (s, { db }) => JSON.parse(JSON.stringify(await db.all(s))), s);
  ph.put = (s, o) => ph.run(async ([s, o], { db }) => { await db.put(s, o); }, [s, o]);
  ph.patch = (s, id, f) => ph.run(async ([s, id, f], { db }) => { await db.put(s, { ...await db.get(s, id), ...f }); }, [s, id, f]); // an edit on this phone
  ph.photo = o => ph.run(async (o, { db }) => { const c = document.createElement('canvas'); c.width = c.height = 8; const blob = await new Promise(r => c.toBlob(r, 'image/jpeg')); await db.put('photos', { created: new Date().toISOString(), stage: 'before', prompt: '', ...o, blob, thumb: blob }); }, o);
  const idle = ph.idle = () => ph.run(async (_, { S }) => { for (let i = 0; i < 400 && S.state.running; i++) await new Promise(r => setTimeout(r, 50)); return { error: S.state.error, pending: S.state.pending, missing: S.state.missing }; });
  ph.sync = async all => { await idle(); await ph.run(async (all, { S }) => { await S.syncNow(all); }, !!all); return idle(); };
  ph.signIn = async (who = 'dan') => { await ph.run(async (w, { S }) => { await S.signIn(w + '@test.invalid', 'password1'); }, who); return idle(); };
  // v61: opens a screen as a fresh load, and never in the middle of a sync: WebKit logs a request cut off by a load as a page error ("Fetch API cannot load … due to access control
  // checks"). A sync can start by itself a second after a load and a few after a change, so it is looked at and the page loaded again in one go. The old page lives on for
  // a moment after reload(), and a sync timer can still go off in it, so it asks for nothing more once it is marked
  // The old page is marked, and the wait is for one without the mark: waitForNavigation can take the change of address alone for the load
  ph.load = async h => {
    await ph.run(async (h, { S }) => { for (let i = 0; i < 400 && S.state.running; i++) await new Promise(r => setTimeout(r, 50)); window.__leaving = true; window.fetch = () => new Promise(() => {}); history.replaceState(null, '', '#/' + h); location.reload(); }, h).catch(e => { if (!/context was destroyed|navigation|closed/i.test(e.message)) throw e; });
    await pg.waitForFunction(() => !window.__leaving && document.readyState === 'complete', null, { timeout: 30000 }); };
  ph.go = async h => { await pg.goto(U + '#/' + h); await pg.waitForTimeout(600); };
  return ph;
}
const prop = o => ({ id: 'p1', address: '1 Test Street', status: 'works', created: '2026-01-01T00:00:00.000Z', checks: {}, compliance: {}, ...o });
const room = o => ({ id: 'r1', propertyId: 'p1', name: 'Front', type: 'living', floor: 'Ground', height: 2.4, order: 0, created: '2026-01-01T00:00:00.000Z', ...o });
// A backup file as an object in the version 1 layout ({ app, version, properties: [...], photos: [...] }), whichever version the app wrote.
// v55 writes version 2 (one record a line); older checks that open the file read it through this, and restoring what it gives tests the version 1 reader
function readBackup(raw) {
  const text = Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw);
  if (!/^\{"app":"point-survey","version":2/.test(text)) return JSON.parse(text);
  const [head, ...lines] = text.split('\n').filter(Boolean), h = JSON.parse(head), out = { app: h.app, version: 1, exported: h.exported, ...(h.property ? { property: h.property } : {}) }, pieces = {};
  for (const l of lines) { const o = JSON.parse(l); if (o.c) { (pieces[o.c] ||= []).push(o.d); continue; } if (!o.s) continue;
    const r = o.r; for (const k of ['blob', 'thumb']) if (r[k] && typeof r[k] === 'object' && r[k].$c) r[k] = `data:${r[k].type};base64,${pieces[r[k].$c].join('')}`;
    (out[o.s] ||= []).push(r); }
  return out;
}
module.exports = { Cloud, phone, prop, room, nap, close, readBackup, errText };

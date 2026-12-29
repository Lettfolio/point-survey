// Cloud sync with Supabase (plain fetch, no SDK). The phone stays the primary copy:
// every change is saved locally first and pushed from the outbox when there's signal.
import { db, SYNCED, setClockSkew, nowIso, noPeople, AUDIO_EXT, sane, tooDeep, setOwner, readable, contractWho, backAgain, mendRows, alsoId } from './db.js';
import { CONFIG } from './config.js';

const URL_ = CONFIG.supabaseUrl, KEY = CONFIG.supabaseKey, BUCKET = 'ps-photos';
export const syncConfigured = () => !!(URL_ && KEY);
const listeners = new Set();
export const onSyncState = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const state = { running: false, pending: 0, lastSync: null, error: null, user: null, signedOut: false, missing: 0, second: false, unread: [] }; // unread: photos and voice notes on this phone whose file can't be read ({ store, id }); missing: photos and voice notes that wouldn't download yet; signedOut: the sign-in expired, not a sign-out the user chose; second: the account has an authenticator app, but this phone signed in with the password alone
const emit = () => listeners.forEach(f => { try { f(state); } catch {} });

// ---------- auth ----------
async function getAuth() { return (await db.get('settings', 'auth'))?.value || null; }
async function setAuth(v) { if (v) await db.put('settings', { id: 'auth', value: v }); else await db.del('settings', 'auth'); }
async function authCall(path, body, access) {
  // v59: 30 seconds, like every other request: a server that never answers must not leave sync running for good
  const ac = new AbortController(); let r, j, late = false; const timer = setTimeout(() => { late = true; ac.abort(); }, 30000);
  try {
    r = await fetch(`${URL_}/auth/v1/${path}`, { method: 'POST', signal: ac.signal, headers: { apikey: KEY, 'Content-Type': 'application/json', ...(access ? { Authorization: `Bearer ${access}` } : {}) }, body: JSON.stringify(body) });
    j = await r.json().catch(e => { if (late) throw e; return {}; }); if (!j || typeof j !== 'object') j = {}; // an answer of null isn't a sign-in: whole() says so
  } catch (e) { if (late) throw new Error("The sign-in service didn't answer (it timed out). Check the connection, then try again."); throw e; } finally { clearTimeout(timer); }
  if (!r.ok) throw Object.assign(new Error(j.error_description || j.msg || j.message || `Sign-in failed (${r.status})`), { code: j.error_code || '' });
  return j;
}
// the server says when it issued the sign-in: enough to put right a phone whose clock is wrong before its first edits are compared
const clockFrom = j => { const sk = (j.expires_at - j.expires_in) * 1000 - Date.now(); if (Math.abs(sk - (Date.parse(nowIso()) - Date.now())) > 5000) setClockSkew(sk); };
const whole = j => { if (typeof j?.access_token !== 'string' || typeof j.refresh_token !== 'string' || !j.access_token || !j.refresh_token || !j.user?.id) throw new Error('The sign-in service sent an odd answer. Check the connection, then try again.'); };
// The account's authenticator apps, if this sign-in hasn't been confirmed with a code from one (the token itself says: aal1 is the password alone, aal2 is with a code)
const aalOf = t => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal || ''; } catch { return ''; } };
const appsOf = j => aalOf(j.access_token) === 'aal2' ? [] : (Array.isArray(j.user?.factors) ? j.user.factors : []).filter(f => f?.status === 'verified' && f.factor_type === 'totp').map(f => f.id);
// A reply that isn't a sign-in (a Wi-Fi log-in page, say) must never replace the one this phone has
const keep = j => (whole(j), clockFrom(j), { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user?.id, email: j.user?.email }, apps: appsOf(j) });
const endSession = access => { fetch(`${URL_}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${access}` } }).catch(() => {}); };
// Ask for the 6-digit code until one is accepted. askCode(error) resolves to what was typed, or to nothing if they gave up. Returns the confirmed sign-in, or null.
// The server then ends the account's sign-ins elsewhere that used the password alone; those phones keep their data and ask to sign in again
async function confirmCode(access, apps, askCode) {
  for (let err = ''; ;) {
    const code = String(await askCode?.(err) || '').replace(/\D/g, ''); if (!code) return null;
    for (const id of apps) {
      try { const ch = await authCall(`factors/${encodeURIComponent(id)}/challenge`, {}, access); return await authCall(`factors/${encodeURIComponent(id)}/verify`, { challenge_id: ch.id, code }, access); }
      catch (e) { err = /mfa_verification_failed|mfa_challenge_expired/.test(e.code) || /invalid totp/i.test(e.message) ? "That code isn't right, or it has run out. Type the one showing now." : e.message; }
    }
  }
}
// Confirm the sign-in this phone already has. True once done
export async function secondStep(askCode) {
  const a = await token(); if (!a) return false; // signed out meanwhile: nothing was confirmed
  if (!a.apps?.length) { state.second = false; emit(); return true; }
  const j = await confirmCode(a.access, a.apps, askCode); if (!j) return false;
  if ((await getAuth())?.user?.id !== a.user.id) return false; // signed out, or in as somebody else, meanwhile
  authEpoch++; await setAuth({ ...keep({ ...j, user: j.user || a.user }), user: a.user, apps: [] }); state.second = false; emit();
  return true;
}
// Whose data is on this phone? Versions before v37 didn't note it, but left a marker per account.
async function lastAccount(id) {
  const last = await db.get('settings', 'lastAccount'); if (last) return last.user;
  const old = (await db.all('settings')).filter(x => x.id.startsWith('seeded:')).map(x => x.id.slice(7));
  return old.length && !old.includes(id) ? { id: old[0], email: '' } : null;
}
// ask: called when the phone holds another account's data. It returns 'add' or 'erase'; anything else stops the sign-in with nothing uploaded.
async function enter(j, ask) {
  const a = keep(j), last = await lastAccount(a.user.id);
  if (last && last.id !== a.user.id) {
    let has = 0; for (const s of [...SYNCED, 'scans']) has += await db.count(s);
    const how = has || await db.get('settings', 'rates') || await db.get('settings', 'prefs') ? await ask?.({ email: last.email, pending: (await db.outbox()).length }) : 'add';
    if (how !== 'add' && how !== 'erase') { endSession(a.access); return 'cancelled'; }
    while (state.running) await new Promise(r => setTimeout(r, 100)); // a sync for the last account may still be stopping
    await setAuth(null); // so a sync for the last account in another window can save nothing more here
    await (how === 'erase' ? db.wipe() : db.unlink());
  }
  await db.put('settings', { id: 'lastAccount', user: a.user });
  authEpoch++; await setAuth(a); state.user = a.user.email; state.signedOut = false; state.second = a.apps.length > 0; emit(); // a refresh for an earlier session must not overwrite this one
  await seedOutbox();
  return syncNow();
}
export async function signIn(email, password, ask, askCode) {
  let j = await authCall('token?grant_type=password', { email, password }); const apps = appsOf(j);
  if (apps.length) { const ok = await confirmCode(j.access_token, apps, askCode); if (!ok) { endSession(j.access_token); return 'cancelled'; } j = { ...ok, user: ok.user || j.user }; }
  return enter(j, ask);
}
export async function signUp(email, password, ask) {
  const j = await authCall('signup', { email, password });
  return j.access_token ? enter(j, ask) : 'confirm'; // email confirmation needed
}
let authEpoch = 0; // bumped on sign out, so a refresh still in flight can't save the session back
// scope 'local' ends this phone's session; 'global' ends every session for the account (use it from another phone if one is lost)
export async function signOut(scope = 'local') {
  // clear this device first, so signing out never waits on the network
  const a = await getAuth();
  authEpoch++; await setAuth(null); state.user = null; state.second = false; emit();
  if (!a) return;
  // then end the session on the server too (best effort): its refresh token stops working at once; an already-issued access token lasts until it expires (about an hour)
  (async () => {
    const t = AbortSignal.timeout ? () => AbortSignal.timeout(10000) : () => undefined;
    let access = a.access;
    if (Date.now() > a.exp - 60000) {
      const r = await fetch(`${URL_}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', signal: t(), headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: a.refresh }) });
      access = r.ok ? (await r.json()).access_token : null;
    }
    if (access) await fetch(`${URL_}/auth/v1/logout?scope=${scope === 'global' ? 'global' : 'local'}`, { method: 'POST', signal: t(), headers: { apikey: KEY, Authorization: `Bearer ${access}` } });
  })().catch(() => {});
}
async function token() {
  let a = await getAuth(); if (!a) return null;
  if (Date.now() > a.exp - 60000) {
    const ep = authEpoch, sent = a.refresh;
    try { a = keep(await authCall('token?grant_type=refresh_token', { refresh_token: a.refresh })); if (ep !== authEpoch || !(await getAuth()) || ep !== authEpoch) return null;
      // another window may have renewed it, or signed in as somebody else, while this waited: only the sign-in that was sent is replaced
      if (!await db.update('settings', 'auth', x => x?.value?.refresh === sent ? { id: 'auth', value: a } : undefined)) { const now = await getAuth(); return now?.user?.id === a.user.id && now.exp > Date.now() ? now : null; }
      if (state.second !== a.apps.length > 0) { state.second = a.apps.length > 0; emit(); } }
    catch (e) { if (/invalid|expired|not found/i.test(e.message) && (await getAuth())?.refresh === sent) { await setAuth(null); state.user = null; state.signedOut = true; emit(); } throw e; }
  }
  return a;
}
let stopping = false; let syncFor = null; const calls = new Set(); // syncFor: the account the sync now running is for; set while this phone is being erased; the requests on their way
async function api(path, opts = {}, timeoutMs = 30000) {
  const a = await token(); if (!a) throw new Error('Not signed in');
  if (stopping || syncFor && a.user.id !== syncFor) throw new Error('Sync stopped');
  const ac = new AbortController(); calls.add(ac); const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const r = await fetch(`${URL_}${path}`, { ...opts, signal: ac.signal, headers: { apikey: KEY, Authorization: `Bearer ${a.access}`, ...(opts.headers || {}) } });
    if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error(`${r.status} ${t.slice(0, 200)}`); e.status = r.status; throw e; }
    if (opts.blob) return await r.blob();
    return r;
  } catch (e) { if (e.name === 'AbortError') throw new Error('Connection timed out'); throw e; }
  finally { clearTimeout(timer); calls.delete(ac); }
}
const userKey = async k => `${k}:${(await getAuth())?.user?.id || 'none'}`;

// first sign-in on a device: queue everything already on it
async function seedOutbox() {
  const seededKey = await userKey('seeded');
  const done = await db.get('settings', seededKey);
  if (done) return;
  for (const s of SYNCED) for (const x of await db.all(s)) await db.queue(s, x.id);
  for (const id of ['rates', 'prefs']) if (await db.get('settings', id)) await db.queue('settings', id);
  await db.put('settings', { id: seededKey, at: new Date().toISOString() });
}

// ---------- push ----------
const strip = (s, x) => { if (s !== 'photos' && s !== 'voice') return x; const { blob, thumb, uploaded, ...rest } = x; return rest; };
const audioName = x => `${x.id}.${AUDIO_EXT.includes(x.ext) ? x.ext : 'm4a'}`;
const filePath = (me, name) => [BUCKET, me, name].map(encodeURIComponent).join('/'); // an id can never reach another address
async function upload(me, name, blob) {
  const type = (blob.type || '').split(';')[0], audio = !/\.jpg$/.test(name);
  // the bytes, not the Blob: WebKit (every iPhone) can leave a request with a stored Blob waiting for the full two minutes, which reads as "no signal" and stops the sync
  await api(`/storage/v1/object/${filePath(me, name)}`, { method: 'POST', headers: { 'Content-Type': !audio ? 'image/jpeg' : /^audio\/[\w.+-]+$/.test(type) ? type : 'audio/mp4', 'x-upsert': 'true', 'cache-control': '31536000' }, body: await blob.arrayBuffer() }, 120000);
}
const ROWS = '/rest/v1/ps_records', COLS = 'select=store,id,data,deleted,updated_at', FILES = ['photos', 'voice'];
const noSignal = e => stopping || /Sync stopped|timed out|Failed to fetch|NetworkError|Load failed/i.test(e?.message || '');
const rowUrl = (me, s, id) => `${ROWS}?owner=eq.${me}&store=eq.${s}&id=eq.${encodeURIComponent(id)}`;
const fetchRow = async (me, s, id) => (await (await api(`${rowUrl(me, s, id)}&${COLS}`)).json())[0];
let savedSkew = NaN;
// Run fn over items, at most n at once. fn returning false stops new ones starting (v55: files go 4 at a time, and so do rows)
export const FILE_POOL = 4;
async function pool(items, n, fn) {
  let i = 0, stop = false;
  const lane = async () => { while (!stop && i < items.length) { const x = items[i++]; if (await fn(x) === false) stop = true; } };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, lane));
}
// Write a row only if the cloud still holds the version this phone last saw (its updated_at), or, for one it has never seen,
// only if there isn't one. Returns the new version, or undefined if another device got there first.
async function sendRow(row, at) {
  const t0 = Date.now(), headers = p => ({ 'Content-Type': 'application/json', Prefer: p + 'return=representation' }), { owner, store, id, ...rest } = row;
  const res = await (at ? api(`${rowUrl(owner, store, id)}&updated_at=eq.${encodeURIComponent(at)}&select=updated_at`, { method: 'PATCH', headers: headers(''), body: JSON.stringify(rest) })
    : api(`${ROWS}?on_conflict=owner,store,id&select=updated_at`, { method: 'POST', headers: headers('resolution=ignore-duplicates,'), body: JSON.stringify(row) }));
  const now = (await res.json())[0]?.updated_at, t1 = Date.now();
  // the server stamps every write: compare with this phone's clock (taken mid-request) to correct edit times
  if (now && t1 - t0 < 5000) { const sk = Date.parse(now) - (t0 + t1) / 2; setClockSkew(sk); if (!(Math.abs(sk - savedSkew) <= 1000)) { savedSkew = sk; await db.put('settings', { id: 'clockSkew', ms: sk }); } } // saved only when it moves by more than a second (v55)
  return now;
}
// A photo's or voice note's file, if the cloud hasn't got it yet
// v59 (round 2): one that can't be read on this phone can't go up. It is named in Settings (state.unread) and passed over, not an error that ends every sync. False when it was
async function sendFile(store, x, me) {
  if (!FILES.includes(store) || !(x.blob instanceof Blob) || await db.sent(store, x)) return true;
  const { rec, ok } = await db.fresh(store, x.id) || { rec: x, ok: await readable(x.blob) }; // read now: x may have been read before its record was last saved
  if (!ok) { cantRead(store, x.id); return false; }
  await upload(me, store === 'photos' ? `${x.id}.jpg` : audioName(x), rec.blob);
  if (store === 'photos' && rec.thumb instanceof Blob) await upload(me, `${x.id}_t.jpg`, rec.thumb);
  await db.patch(store, x.id, { uploaded: true }, { guard: true }).catch(cantPatch(store, x.id));
  if (x.uploaded) await unsentDone(`${store}:${x.id}`); // the mark was another account's; now it is true here too
  return true;
}
let unsentQ = Promise.resolve(); // files go up 4 at a time: one change to the list at a time
const unsentDone = k => (unsentQ = unsentQ.catch(() => {}).then(async () => { const L = (await db.get('settings', 'fileUnsent'))?.items || [], left = L.filter(x => x !== k); if (left.length < L.length) await (left.length ? db.put('settings', { id: 'fileUnsent', items: left }) : db.del('settings', 'fileUnsent')); }));
const cantRead = (store, id) => { if (!state.unread.some(x => x.store === store && x.id === id)) state.unread = [...state.unread, { store, id }]; };
const cantPatch = (store, id) => e => { if (!e?.unread) throw e; cantRead(store, id); }; // a flag that can't be saved, as its file can't be read: not worth stopping for
const resend = (store, id, o) => db.patch(store, id, { uploaded: false }, o).catch(cantPatch(store, id));
// A photo whose file can't be read here, but which the cloud has: its copy replaces the dead one. Returns the record as it is afterwards. If the cloud's
// won't come down either, the photo stays as it was and is listed
// v60: a downloaded picture has to open first. A damaged one never goes over the file here, which a restart may bring back
const opens = async b => { if (!(b instanceof Blob) || !b.size) return false; try { (await createImageBitmap(b)).close(); return true; } catch { return false; } };
async function heal(store, x, c) {
  if (!FILES.includes(store) || !(x?.blob instanceof Blob) || await readable(x.blob)) return x;
  const now = await db.fresh(store, x.id); if (!now || now.ok) return now ? db.get(store, x.id) : undefined; // it had only been saved again since
  const get = name => api(`/storage/v1/object/authenticated/${filePath(c.me, name)}`, { blob: true }, 120000);
  try {
    if (c.stopFiles || !await db.sent(store, x)) throw new Error('No copy to fetch');
    const blob = await get(store === 'photos' ? `${x.id}.jpg` : audioName(x)); if (!blob.size || store === 'photos' && !await opens(blob)) throw new Error('The copy in the cloud is damaged');
    let thumb; if (store === 'photos') { thumb = await get(`${x.id}_t.jpg`).catch(() => null); if (!await opens(thumb)) thumb = await readable(x.thumb) ? undefined : null; }
    await db.patch(store, x.id, { blob, ...(thumb === undefined ? {} : { thumb }) }, { guard: true }); c.changed++;
  } catch (e) { if (noSignal(e)) throw e; cantRead(store, x.id); }
  return db.get(store, x.id);
}
// The list of deleted photos' and voice notes' files to purge is one settings record. Rows go up 4 at a time (v55), so each read-change-write
// of it waits for the one before: run at once, they overwrote each other and only some of the files were listed (CTO v55 check F1)
let trashQ = Promise.resolve();
const trashEdit = fn => (trashQ = trashQ.catch(() => {}).then(async () => { const tr = (await db.get('settings', 'fileTrash'))?.items || [], out = await fn(tr); if (out) await db.put('settings', { id: 'fileTrash', items: out }); }));
// what goes up for a queued item (undefined = nothing there any more). Photo and audio files go before their row
async function rowFor(it, me) {
  if (it.deleted) {
    // the row keeps the last copy (recoverable with SQL; a property's without the people in it) and when it was deleted; photo and audio files are kept 30 days, then purged
    const last = it.last && it.store === 'properties' ? noPeople(it.last) : it.last; // again here: it may be queued by an older version, or be another device's copy
    const files = it.store === 'photos' ? [`${me}/${it.id}.jpg`, `${me}/${it.id}_t.jpg`] : it.store === 'voice' ? AUDIO_EXT.map(e => `${me}/${it.id}.${e}`) : [];
    if (files.length) await trashEdit(tr => [...tr.filter(t => !(t.store === it.store && t.id === it.id)), { store: it.store, id: it.id, files, at: tr.find(t => t.store === it.store && t.id === it.id)?.at || new Date().toISOString() }]); // a retry after a failed push must not add it twice
    return { owner: me, store: it.store, id: it.id, property_id: last?.propertyId || (it.store === 'properties' ? it.id : null), data: last ? { ...last, deletedAt: it.at, ...(it.with ? { deletedWith: it.with } : {}) } : null, deleted: true };
  }
  const x = await db.get(it.store, it.id); if (!x) return;
  if (!await sendFile(it.store, x, me)) return null; // it waits here, named, until it can be read or is deleted
  return { owner: me, store: it.store, id: it.id, property_id: x.propertyId || null, data: strip(it.store, x), deleted: false };
}
// Something new in a property that another device deleted and that has already gone from this phone (a photo still saving when the
// delete arrived): on its own nobody could see it, so the property comes back
async function needsProp(it, c) {
  const pid = (await db.get(it.store, it.id))?.propertyId;
  if (!pid || await db.get('properties', pid) || await db.pending('properties:' + pid)) return;
  const row = await fetchRow(c.me, 'properties', pid);
  if (row?.deleted && row.data) { await bringBack(row, c); c.back.add(pid); }
}
async function pushItem(key, c) {
  for (let n = 0; n < 5; n++) {
    const it = await db.pending(key); if (!it) return;
    if (it.deleted && it.with) { // deleted along with its property
      if (await db.get('properties', it.with)) { c.back.add(it.with); return; } // which has come back since
      if (await db.pending('properties:' + it.with)) return; // which has to go first, so other phones know what this belongs to
    }
    const wait = it.deleted ? it.hold - Date.now() : 0;
    if (wait > 0 && wait < 120000) { c.wait = Math.max(c.wait || 0, wait); return; } // Undo is still on screen: not yet, whatever set this sync off
    // deleted here before this phone heard it was in a signed record: the photo comes back instead
    if (it.deleted && !it.with && it.store === 'photos' && heldPhoto(await db.get('properties', it.last?.propertyId || ''), it.id)) { const cur = await fetchRow(c.me, it.store, it.id); if (cur && !cur.deleted) { await db.unqueue(key, it.at); await applyRow(cur, c); return; } }
    if (!it.deleted && it.store !== 'properties') await needsProp(it, c);
    const row = await rowFor(it, c.me), base = await db.base(key); if (row === null) return;
    const at = row && await sendRow(row, base?.at);
    if (!row || at) {
      if (row && !row.deleted && it.store === 'properties' && base && !base.data) c.back.add(it.id); // it was deleted in the cloud: what went with it comes back too
      if (at) await db.setBase(key, row.deleted ? null : row.data, at);
      await db.unqueue(key, it.at);
      state.pending = Math.max(0, state.pending - 1); emit();
      return;
    }
    // another device changed it since: take that in, then send the merged copy
    const cur = await fetchRow(c.me, it.store, it.id);
    if (cur) await applyRow(cur, c); else await db.dropBase(key);
    if (state.unread.some(x => x.store + ':' + x.id === key)) return; // the merged copy can't be saved while its file can't be read
  }
  throw new Error('Another device is changing the same record. It will upload on the next sync');
}
async function push(c) {
  // properties first (deleted ones before what went with them), then the other rows, then photos and voice notes: small changes shouldn't wait for them.
  // v55: within each group up to 4 go at once, and the photo and voice files go up 4 at a time, ahead of their rows
  const rank = it => it.store === 'properties' ? 0 : FILES.includes(it.store) ? 2 : 1, all = await db.outbox();
  let firstErr = null, off = false;
  const one = async it => { try { await pushItem(it.key, c); } catch (e) { firstErr ||= e; if (noSignal(e)) { off = true; return false; } } }; // offline: stop; other errors: skip this item
  for (const r of [0, 1, 2]) {
    if (off) break;
    const group = all.filter(it => rank(it) === r);
    if (r === 2) await pool(group.filter(it => !it.deleted), FILE_POOL, async it => {
      try { const x = await db.get(it.store, it.id); if (x && await db.pending(it.key)) await sendFile(it.store, x, c.me); }
      catch (e) { if (noSignal(e)) { off = true; firstErr ||= e; return false; } } // any other failure is met again, and reported, when its row goes
    });
    if (!off) await pool(group, FILE_POOL, one);
  }
  if (firstErr) throw firstErr;
}

// ---------- merge ----------
const LOCAL_ONLY = new Set(['updatedAt', 'blob', 'thumb', 'uploaded']);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Blob);
const byId = a => Array.isArray(a) && a.length > 0 && a.every(x => isObj(x) && x.id != null);
const canon = v => Array.isArray(v) ? v.map(canon) : isObj(v) ? Object.fromEntries(Object.keys(v).sort().filter(k => !LOCAL_ONLY.has(k)).map(k => [k, canon(v[k])])) : v;
export const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
// three-way merge of plain objects: b = last agreed copy (may be missing), l = this phone, r = cloud
export function merge3(b, l, r, localWins) {
  const out = { ...l };
  for (const k of new Set([...Object.keys(l), ...Object.keys(r), ...Object.keys(b || {})])) {
    if (LOCAL_ONLY.has(k)) continue;
    if (k in {}) { delete out[k]; continue; } // a name every object already has (__proto__, constructor): never one of ours
    // v61: the date a builder's price was first seen. Two phones can each put one on: the earlier stands, or a line added between the two would be taken as in the price
    const v = k === 'priced' && isObj(l[k]) && isObj(r[k]) && l[k].by === r[k].by ? pricedOf(b, l, r) : (k === 'inv' ? mergeInv : mergeVal)(b ? b[k] : undefined, l[k], r[k], !!b, localWins);
    if (v === undefined) delete out[k]; else out[k] = v;
  }
  // v71: two replies from one link, one taken on each phone: the whole price is the later one's, not one reply's figure with the other's date
  const lf = l.priced?.from, rf = r.priced?.from; if (lf && rf && lf.id === rf.id && lf.n !== rf.n && out.priced && !(b && (same(b.priced, l.priced) || same(b.priced, r.priced)))) { const w = lf.n > rf.n ? l : r;
    for (const k of ['lump', 'lines', 'quote', 'trades', 'vat', 'weeks']) if (w[k] !== undefined) out[k] = w[k]; else delete out[k];
    if (l.link?.id === lf.id && r.link?.id === lf.id) out.link = l.link.n > r.link.n ? l.link : r.link; }
  if (Array.isArray(out.talks) && Array.isArray(l.talks) && Array.isArray(r.talks)) out.talks = bothSaid(b?.talks, l.talks, r.talks, out.talks);
  return fileContracts(fileTen(out, b, l, r, localWins), b, l, r, localWins);
}
// v71: a phone writes only in its own talk, but one on an older version writes in the last open one. Words that two phones put in the same talk are both kept: the text that
// didn't stand goes beside it, under an id worked out from its words, so it is the same on every phone and there once
function bothSaid(b, l, r, out) {
  const of = (a, id) => (Array.isArray(a) ? a : []).find(x => x?.id === id && typeof x.text === 'string'), more = [];
  for (const t of out) { const L = of(l, t?.id), R = of(r, t?.id), B = of(b, t?.id)?.text; if (!L || !R || L.text === R.text || L.text === B || R.text === B) continue;
    const o = t.text === L.text ? R : L; let text = o.text, i = B?.length || 0; if (t.text.includes(text.trim()) || o.used && !(o.upto < text.length)) continue;
    if (i && text.startsWith(B)) { const line = text.slice(text.lastIndexOf('\n', i - 1) + 1, i), h = /^\s*([^:\n]{1,60}):/.exec(line); while (i > 0 && /\S/.test(text[i]) && /\S/.test(text[i - 1])) i--; text = (h && text[i] !== '\n' ? h[1] + ': ' : '') + text.slice(i).trim(); }
    const id = 's' + alsoId('', `${t.id}|${text}`); if (text && !of(out, id)) more.push({ id, at: t.at, text }); }
  return more.length ? [...out, ...more] : out;
}
// ---------- signed records in a merge ----------
// A locked check-in and what a signed check-out was signed for are single documents. Merged field by field, two phones that each made one would
// leave a third that nobody signed. So one is kept whole, and the other is kept beside it (inv.lockAlt, inv.out.recAlt) for the reports to mention
const liveSigns = o => (Array.isArray(o?.signs) ? o.signs : []).filter(x => x?.id && !x.off), lockTime = inv => inv?.lock?.at || inv?.lockedAt || '';
// v71: a price that came by link is dated by its reply (priced.from), and the date moves on with each one. So a side that hasn't touched it since the last agreed copy gives way, and of two replies from
// one link the higher number stands. An older version keeps the earlier date and drops what the reply didn't cover (not): its link still says the reply was used, so the reply's own date stands
function pricedOf(b, l, r) {
  const L = l.priced, R = r.priced, lost = (x, y) => (f => isObj(f) && !(y.priced.from?.id === f.id && y.priced.from.n >= f.n) && y.link?.id === f.id && y.link.n >= f.n && !y.link.skip)(x.priced.from);
  if (lost(l, r)) return L; if (lost(r, l)) return R; if (b?.priced && same(b.priced, L)) return R; if (b?.priced && same(b.priced, R)) return L;
  if (isObj(L.from) && isObj(R.from) && L.from.id === R.from.id) return L.from.n !== R.from.n ? L.from.n > R.from.n ? L : R : { ...first(L, R), not: [...new Set([L.not, R.not].flatMap(x => Array.isArray(x) ? x : []))].sort() };
  return first(L, R);
}
const first = (a, b) => String(a.at) <= String(b.at) ? a : b;
const altId = x => 'at' + String(x.at).replace(/\W/g, ''); // an id the app accepts, the same on every phone
const addAlt = (list, x) => { const { id, ...rest } = x; return [...(Array.isArray(list) ? list : []).filter(y => y?.id !== altId(x)), { id: altId(x), ...rest }]; };
function mergeInv(b, l, r, hasBase, localWins) {
  const m = mergeVal(b, l, r, hasBase, localWins);
  if (m === l || m === r || !isObj(m) || !isObj(l) || !isObj(r)) return m;
  const A = l.lock, B = r.lock;
  if (A?.at && B?.at && A.at !== B.at) { // locked on two phones that hadn't seen each other: the signed one stands, else the earlier
    const win = !liveSigns(A).length === !liveSigns(B).length ? first(A, B) : liveSigns(A).length ? A : B;
    m.lock = win; m.lockAlt = addAlt(m.lockAlt, win === A ? B : A).filter(x => x.id !== altId(win));
  }
  if (m.lock?.at) m.lockedAt = m.lock.at;
  if (isObj(m.out)) {
    m.out = { ...m.out };
    const on = liveSigns(m.out), all = new Map();
    for (const x of [l.out?.rec, r.out?.rec, b?.out?.rec, ...(m.out.recAlt || [])]) if (x?.at && !all.has(x.at)) all.set(x.at, x);
    // what the signatures still standing were given for. One made before v52 doesn't say, so it goes with whichever copy its own phone held
    const want = [...all.values()].filter(x => on.some(s => s.rec ? s.rec === x.at : x === l.out?.rec || x === r.out?.rec)).sort((x, y) => String(x.at).localeCompare(String(y.at)));
    if (want.length) { const { id, ...rec } = want[0]; m.out.rec = rec; } else if (!on.length && m.out.rec) m.out.rec = null;
    if (want.length > 1) m.out.recAlt = want.slice(1).reduce(addAlt, []); else delete m.out.recAlt;
  }
  return m;
}
// ---------- whose tenancy is it, in a merge (v61) ----------
// A property has one current tenancy, and it used to be merged field by field, so what one phone wrote about Sam landed on whoever the other phone had moved in since.
// Each tenancy now has an id, tenancy.tenId, which End tenancy carries into the past record. It is made from invFrom (when the one before was ended), so two phones
// give the same tenancy the same id without asking each other, and one begun on an older version has it too, worked out when it is needed. Two phones can each move
// somebody else into the same empty house, so when an empty tenancy is first given names (nameTen) a mark made from those names goes on the end
export const tenSlot = p => p?.tenancy?.tenId || 't' + (String(p?.invFrom || '').replace(/\W/g, '').slice(0, 40) || '0');
export const tenNames = t => String(t?.tenants || '').split(/[,&/;\n]|\band\b/i).map(x => x.trim()).filter(Boolean), nameKey = v => String(v || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').trim().replace(/\s+/g, ' ');
const slotOf = k => String(k || '').split('-')[0], anyone = t => tenNames(t).length > 0;
export const sameTen = (a, b) => !!a && (a === b || slotOf(a) === slotOf(b) && String(a).includes('-') !== String(b).includes('-')); // before and after it had names
// gives p's tenancy its id when it has names; before: the tenancy as last saved. One that had names already keeps the plain id every phone works out for it
export const nameTen = (p, before) => { const t = p.tenancy; if (!t || t.tenId || !anyone(t) && !anyone(before)) return; t.tenId = tenSlot(p) + (anyone(before) ? '' : '-' + alsoId('', tenNames(t).map(nameKey).sort().join())); };
const isBlank = v => v === undefined || v === null || v === '' || v === false, listOf = v => (Array.isArray(v) ? v : []).filter(x => x?.id), invOr = v => isObj(v) ? v : undefined;
const typedAny = v => Array.isArray(v) ? v.length > 0 : isObj(v) ? Object.entries(v).some(([k, x]) => k !== 'tenId' && typedAny(x)) : !isBlank(v);
export const tenEmpty = p => !typedAny(p?.tenancy) && !typedAny(p?.inv);
// the same people: the same names, or all of one lot of names among the other's (an adult added)
const samePeople = (a, b) => { const A = tenNames(a).map(nameKey), B = tenNames(b).map(nameKey), within = (x, y) => x.every(n => y.includes(n)); return A.length > 0 && B.length > 0 && (within(A, B) || within(B, A)); };
const sameStart = (a, b) => (a?.start || '') === (b?.start || '');
// a tenancy put by in pastTen that was never ended (open): two phones each began one, for different people. An older version lists it with the past tenancies
export const openTen = p => ({ ...p.tenancy, id: 'o' + tenSlot(p), tenId: tenSlot(p), open: true, from: p.invFrom || '', inv: invOr(p.inv) ?? null });
// One tenancy held twice, put together. main stands (the record that was ended), and only gains what the other really wrote. Where both changed the same thing, or the
// other cleared something, main's stays and the other's goes in also: [{ id, k: the field's path, v }], which the screen lists. Nothing typed is dropped
const TEN_OWN = ['id', 'tenId', 'open', 'from', 'inv', 'snap', 'deleteAfter', 'also', 'filed'], INV_SEALED = new Set(['lock', 'lockAlt', 'lockedAt', 'rec', 'recAlt', 'signs', 'corr']);
const bare = t => Object.fromEntries(Object.entries(isObj(t) ? t : {}).filter(([k]) => !TEN_OWN.includes(k)));
const unclear = (b, o) => { // the other's copy with what it cleared since the agreed one put back
  if (isBlank(o)) return isBlank(b) ? o : b;
  if (isObj(b) && isObj(o)) return Object.fromEntries([...new Set([...Object.keys(b), ...Object.keys(o)])].filter(k => !(k in {})).map(k => [k, unclear(b[k], o[k])]));
  return byId(b) && byId(o) ? [...o.map(x => unclear(b.find(y => y.id === x.id), x)), ...b.filter(x => !o.some(y => y.id === x.id))] : o; };
const lost = (b, o, m, hasBase, path = '') => { // what the other had that the result hasn't
  if (same(o, m) || hasBase && same(o, b) || isBlank(o) && isBlank(m) || !hasBase && isBlank(o)) return [];
  const kids = v => isObj(v) ? v : byId(v) ? Object.fromEntries(v.map(x => [x.id, x])) : null, B = kids(b) || {}, O = kids(o), M = kids(m);
  if (O && M) return [...new Set([...Object.keys(O), ...(hasBase ? Object.keys(B) : [])])].filter(k => !(k in {}) && k !== 'id' && !INV_SEALED.has(k)).flatMap(k => lost(B[k], O[k], M[k], hasBase, path ? path + '.' + k : k));
  return [{ k: path, v: isBlank(o) ? '' : typeof o === 'object' ? JSON.stringify(o) : String(o) }]; };
const partAt = (o, path) => path.split('.').reduce((v, k) => Array.isArray(v) ? v.find(x => x?.id === k) : v?.[k], o);
function foldTen(b, main, other) {
  const has = isObj(b), B = bare(b), M = bare(main), O = bare(other), t = merge3(has ? B : null, M, has ? unclear(B, O) : O, true), bi = invOr(b?.inv), oi = invOr(other.inv);
  const inv = mergeInv(bi, invOr(main.inv), oi, has, true), snap = isObj(main.snap) && isObj(other.snap) ? mergeVal(undefined, main.snap, other.snap, false, true) : main.snap || other.snap;
  // End tenancy fills these in from the tenancy: if they were only that, they follow a newer number or address from the other phone
  if (has) for (const [f, k] of [['fwdPhone', 'phone'], ['fwdEmail', 'email']]) if (main[f] && main[f] === b[k] && main[k] === b[k] && !isBlank(t[k])) t[f] = t[k];
  const all = [...listOf(main.also), ...listOf(other.also), ...[...lost(B, O, t, has), ...(oi ? lost(bi, oi, inv, has, 'inv') : [])].map(x => ({ id: alsoId(x.k, x.v), ...x }))];
  const also = [...new Map(all.map(x => [x.id, x])).values()].filter(x => { const v = partAt({ ...t, inv }, String(x.k)); return (isBlank(v) ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)) !== x.v; }).sort((x, y) => x.id < y.id ? -1 : 1);
  const out = { ...Object.fromEntries(TEN_OWN.filter(k => main[k] !== undefined).map(k => [k, main[k]])), ...t };
  if ('inv' in main || inv) out.inv = inv ?? null; if (snap) out.snap = snap; if (also.length) out.also = also; else delete out.also;
  return out;
}
// The record in p of the tenancy that is current in o (on the other phone): by its id; for one ended on an older version by its lock, or by who and since when
// one that has no names yet, by when it began
const heldTen = (L, o, b) => { const k = tenSlot(o), t = lockTime(o.inv), fresh = L.filter(x => !listOf(b?.pastTen).some(y => y.id === x.id)).sort((x, y) => x.id < y.id ? -1 : 1), was = b && tenSlot(b) === k ? b : null;
  const near = anyone(o.tenancy) ? [] : L.filter(x => x.tenId && slotOf(x.tenId) === slotOf(k));
  return L.find(x => x.tenId === k) || near.length === 1 && near[0] || t && L.find(x => lockTime(x.inv) === t) || fresh.find(x => [o.tenancy, was?.tenancy].some(y => samePeople(x, y) && (x.open || sameStart(x, y)))); };
const TEN_KEYS = ['tenancy', 'inv', 'invFrom', 'pastTen'];
// One phone ended the tenancy, or both did, while the other still held it. The tenancy that came after stands as the current one, and what the other phone added is filed
// with the one it was about. Two phones that each began a new one: the same people are put together; for different people the later stands and the other is kept beside it
function fileTen(out, b, l, r, localWins) {
  if (![l, r].some(p => isObj(p.tenancy) || isObj(p.inv) && 'invFrom' in p || Array.isArray(p.pastTen))) return out;
  if (b && [l, r].some(p => TEN_KEYS.every(k => same(p[k], b[k])))) return out; // only one side touched any of it: it has been taken whole
  const kb = b ? tenSlot(b) : '', kl = tenSlot(l), kr = tenSlot(r), put = (o, k, v) => { if (v === undefined) delete o[k]; else o[k] = v; };
  // the same one on both, or one phone has given it names and the other hasn't yet
  const fits = (k, t, k2, t2) => k === k2 || slotOf(k) === slotOf(k2) && k.includes('-') !== k2.includes('-') && (!anyone(k.includes('-') ? t2 : t) || samePeople(t, t2));
  if (fits(kl, l.tenancy, kr, r.tenancy)) {
    const id = kl.length > kr.length ? kl : kr;
    if (kl !== kr && isObj(out.tenancy)) out.tenancy = { ...out.tenancy, tenId: id };
    if (b && !fits(kb, b.tenancy, id, out.tenancy)) { // the agreed copy was of the one before: it is nothing to compare this one with
      put(out, 'tenancy', mergeVal(undefined, l.tenancy, r.tenancy, false, localWins)); put(out, 'inv', mergeInv(undefined, l.inv ?? undefined, r.inv ?? undefined, false, localWins)); if (kl !== kr && isObj(out.tenancy)) out.tenancy = { ...out.tenancy, tenId: id }; }
    return out;
  }
  const Lp = listOf(l.pastTen), Rp = listOf(r.pastTen), Bp = listOf(b?.pastTen), inL = heldTen(Lp, r, b), inR = heldTen(Rp, l, b), noL = tenEmpty(l), noR = tenEmpty(r), late = kl > kr;
  const base = (k, x) => k && (k === kb || slotOf(k) === kb && !anyone(b.tenancy)) ? { ...b.tenancy, inv: b.inv } : k && Bp.find(y => y.tenId === k) || (b && x && (lockTime(x.inv) && lockTime(x.inv) === lockTime(b.inv) || samePeople(x, b.tenancy) && sameStart(x, b.tenancy)) ? { ...b.tenancy, inv: b.inv } : null);
  const moved = kl === kb || kr === kb, join = !inL && !inR && !noL && !noR && samePeople(l.tenancy, r.tenancy) && (!moved || sameStart(l.tenancy, r.tenancy));
  const left = join ? late : inL && !inR ? true : inR && !inL ? false : moved ? kr === kb : noL !== noR ? noR : late, [win, lose] = left ? [l, r] : [r, l], kw = tenSlot(win), ko = tenSlot(lose);
  // tenancies ended on both phones have two records: one, by id
  let P = listOf(out.pastTen); const odd = (Array.isArray(out.pastTen) ? out.pastTen : []).filter(x => !x?.id);
  for (const x of Lp) for (const y of Rp) {
    if (x.id === y.id || Rp.some(z => z.id === x.id) || Lp.some(z => z.id === y.id) || !P.some(z => z.id === x.id) || !P.some(z => z.id === y.id)) continue;
    const t = lockTime(x.inv); if (!(x.tenId && x.tenId === y.tenId || t && t === lockTime(y.inv) || !(x.tenId && y.tenId) && samePeople(x, y) && sameStart(x, y) || x.open && y.open && samePeople(x, y))) continue;
    const first = !x.open === !y.open ? x.open ? x.tenId > y.tenId : x.id < y.id : !x.open, [m, o] = (first ? [x, y] : [y, x]).map(q => P.find(z => z.id === q.id)), z = foldTen(base(x.tenId || y.tenId, x), m, o);
    if (!z.tenId && o.tenId) z.tenId = o.tenId; P = P.filter(q => q.id !== o.id).map(q => q.id === m.id ? z : q);
  }
  P = P.filter(x => !(x.open && x.tenId === kw)); // it is the current one now
  let ten = win.tenancy, inv = win.inv, from = win.invFrom;
  if (join) { const z = foldTen(moved ? { ...b.tenancy, inv: b.inv } : null, { ...win.tenancy, inv: invOr(win.inv) }, { ...lose.tenancy, inv: invOr(lose.inv) }); inv = z.inv; ten = { ...z, tenId: kw }; delete ten.inv; }
  else if (!noL && !noR || moved || inL || inR) {
    const rec = heldTen(P, lose, b), was = base(ko), mine = { ...lose.tenancy, inv: lose.inv }, still = was && same(bare(was), bare(mine)) && same(invOr(was.inv), invOr(mine.inv));
    if (rec) { if (!still) { const o = openTen(lose), up = rec.open && o.tenId > rec.tenId, z = foldTen(up ? null : was, up ? o : rec, up ? rec : mine); if (!same(z, rec)) z.filed = true; z.tenId ||= ko; P = P.map(x => x === rec ? z : x); } }
    else if (!still && !tenEmpty(lose)) P = [...P, openTen(lose)]; // no record of it (deleted there, say), or never ended: kept, and said
  }
  // both ended it and only one has begun the next: photos taken on the other since then are the next one's too
  if (!moved && !inL && !inR && (noL || noR || join) && (l.invFrom || '') && (r.invFrom || '')) { from = l.invFrom < r.invFrom ? l.invFrom : r.invFrom; if (from !== win.invFrom && anyone(ten)) ten = { ...ten, tenId: kw }; }
  put(out, 'tenancy', ten); put(out, 'inv', inv); put(out, 'invFrom', from);
  const n = x => { const i = Bp.findIndex(y => y.id === x.id); return i < 0 ? Bp.length : i; };
  if (P.length || Array.isArray(out.pastTen)) out.pastTen = P.sort((x, y) => n(x) - n(y) || String(x.endedAt || '9').localeCompare(String(y.endedAt || '9')) || (x.id < y.id ? -1 : 1)).concat(odd);
  return out;
}
// After a merge: did what this phone held about its tenancy go into the record of one ended elsewhere, or get put by? { who, open }, or null
export function filedAway(b, was, now) {
  if (!isObj(was?.tenancy) || !now || tenSlot(was) === tenSlot(now) || b && same(b.tenancy, was.tenancy) && same(b.inv, was.inv)) return null; // b: as last agreed. Nothing was added here since
  const x = listOf(now.pastTen).find(y => y.tenId === tenSlot(was) && (y.open || y.filed) && !same(y, listOf(was.pastTen).find(z => z.id === y.id)));
  return x ? { who: x.tenants || 'The last tenant', open: !!x.open } : null;
}
// v59 (round 2): a contract is one builder's. Two phones that hold different builders' contracts (one changed builder, or both did) merge them builder by builder, so one
// builder's extras, stages and valuations are never mixed into another's. The builder chosen after the merge gets theirs; the rest wait in oldContracts.
// An older version changes the builder and leaves the contract: it stays named as the first builder's, which is how the Builders tab knows to ask
function fileContracts(out, b, l, r, localWins) {
  if (!isObj(l.contract) && !isObj(r.contract) || !(l.contractor || r.contractor || l.contract?.builderId || r.contract?.builderId)) return out;
  const from = b?.contract ? contractWho(b) : '', who = p => !isObj(p?.contract) ? '' : p.contract.builderId || (from && contractWho({ ...p, contractor: '' })) || from || contractWho(p);
  const L = who(l), R = who(r), B = who(b); if (L === R && (!B || B === L)) { if (L && isObj(out.contract)) { if (B && out.contractor && out.contractor !== L && !out.contract.builderId) out.contract = { ...out.contract, builderId: L }; const o = { ...(isObj(out.oldContracts) ? out.oldContracts : {}) }; if (o[L]) { delete o[L]; if (Object.keys(o).length) out.oldContracts = o; else delete out.oldContracts; } } return out; }
  // only one side touched any of it (Undo is this too): the ordinary merge has already taken that side whole
  if (b && [l, r].some(p => ['contract', 'oldContracts', 'contractor'].every(k => same(p[k], b[k])))) return out;
  const view = (p, w) => ({ ...(isObj(p?.oldContracts) ? p.oldContracts : {}), ...(isObj(p?.contract) ? { [w || 'earlier']: p.contract } : {}) });
  const vb = view(b, B), vl = view(l, L), vr = view(r, R), all = {};
  for (const k of new Set([...Object.keys(vl), ...Object.keys(vr)])) {
    if (k in {}) continue;
    const one = !vl[k] ? vr[k] : !vr[k] ? vl[k] : null;
    if (one && vb[k] && k !== out.contractor && same(one, vb[k])) continue; // taken away on one side (Undo), and nothing done to it on the other
    const m = one || mergeVal(vb[k], vl[k], vr[k], !!b, localWins);
    if (isObj(m)) all[k] = k === 'earlier' ? m : { ...m, builderId: k };
  }
  const now = out.contractor && all[out.contractor] ? out.contractor : (localWins ? L : R) || (localWins ? R : L) || 'earlier';
  if (!all[now]) return out;
  // v60: the one chosen came back to theirs on a phone that didn't know to carry over what others did meanwhile: the furthest any other contract says a line had got by then
  const { [now]: _, ...rest } = all, done = {}; for (const c of Object.values(rest)) for (const m of [c.leftDone, c.doneBefore]) for (const [w, v] of Object.entries(isObj(m) ? m : {})) if (!(w in {})) done[w] = Math.max(done[w] || 0, +v || 0);
  const own = now === out.contractor && isObj(all[now].leftDone) ? backAgain(all[now], done) : all[now];
  out.contract = own; if (Object.keys(rest).length) out.oldContracts = rest; else delete out.oldContracts;
  return out;
}
// Is this photo part of a locked check-in, a signed check-out or a past tenancy's record?
export function heldPhoto(p, id) {
  const has = l => Array.isArray(l) && l.some(x => x?.id === id), inv = i => !!i && (has(i.lock?.photos) || (i.lockAlt || []).some(x => has(x?.photos)) || liveSigns(i.out).length > 0 && (has(i.out.rec?.photos) || (i.out.recAlt || []).some(x => has(x?.photos))));
  return inv(p?.inv) || (Array.isArray(p?.pastTen) ? p.pastTen : []).some(t => has(t?.snap?.photos) || inv(t?.inv));
}
function mergeVal(bv, lv, rv, hasBase, localWins) {
  if (same(lv, rv)) return lv;
  // no agreed copy to compare with: what only one side has is kept (at worst a deleted item comes back)
  if (!hasBase && lv === undefined) return rv;
  if (!hasBase && rv === undefined) return lv;
  if (hasBase && same(lv, bv)) return rv; // only the cloud changed it
  if (hasBase && same(rv, bv)) return lv; // only this phone changed it
  if (isObj(lv) && isObj(rv)) return merge3(isObj(bv) ? bv : (hasBase ? {} : null), lv, rv, localWins);
  // lists of items with ids (builders, payments, comparables...): merge item by item, so an item added on each side survives
  const idList = a => Array.isArray(a) && (!a.length || byId(a));
  if (idList(lv) && idList(rv) && (byId(lv) || byId(rv)) && (bv === undefined || idList(bv))) {
    const m = a => Object.fromEntries((a || []).map(x => [x.id, x]));
    const B = m(bv), L = m(lv), R = m(rv);
    const merged = merge3(hasBase ? B : null, L, R, localWins);
    const order = [...lv.map(x => x.id), ...rv.map(x => x.id).filter(id => !(id in L))];
    return order.filter(id => merged[id] !== undefined).map(id => merged[id]);
  }
  return localWins ? lv : rv; // both changed the same field: the later edit wins
}

// files of deleted photos and voice notes are removed from storage 30 days after the delete.
// v58 (H-A): the cloud is asked first, because another phone may have kept the house since. A file goes only when the cloud's own row for it still says
// deleted and, if it went with its house, the house's row says deleted too: a house that came back may still be missing its photos (the phone that brought it
// back couldn't download them, or lost signal before it had sent them), and these files can be the only copy. Live again: it comes off the list and nothing
// is deleted. Anything else (no answer, an odd one, no row for the photo or for its house) deletes nothing, and the photo waits on the list for the next sync
const PURGE_ASK = 100;
async function purgeFiles(me) {
  const tr = (await db.get('settings', 'fileTrash'))?.items || [], cut = Date.now() - 30 * 864e5;
  const back = []; for (const x of tr) if (x.id && await db.get(x.store, x.id)) back.push(x); // restored since (Undo or backup): keep its files
  const due = tr.filter(x => Date.parse(x.at) < cut && !back.includes(x));
  // take out only the entries dealt with here, from the list as it is now (another delete may have been added meanwhile)
  const drop = L => trashEdit(cur => cur.filter(x => !L.some(y => y.store === x.store && y.id === x.id && y.at === x.at)));
  if (back.length) await drop(back);
  for (const store of FILES) {
    const all = due.filter(x => x.store === store && x.id && Array.isArray(x.files) && !/["\\]/.test(x.id));
    for (let k = 0; k < all.length; k += PURGE_ASK) {
      const L = all.slice(k, k + PURGE_ASK), says = await deletedInCloud(me, store, L.map(x => x.id));
      const gone = L.filter(x => says.get(x.id) === 'gone'), live = L.filter(x => says.get(x.id) === 'live');
      if (gone.length) await api(`/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: gone.flatMap(x => x.files) }) });
      await drop([...gone, ...live]);
    }
  }
}
// The cloud's rows for these ids. more: extra columns to ask for. Throws unless the answer is a list about what was asked, each row saying whether it is deleted
async function rowsOf(me, store, ids, more = '') {
  const list = encodeURIComponent(`(${ids.map(i => `"${i}"`).join(',')})`), want = new Set(ids);
  const rows = await (await api(`${ROWS}?owner=eq.${me}&store=eq.${store}&id=in.${list}&select=store,id,deleted${more}`)).json();
  if (!Array.isArray(rows) || rows.some(r => r?.store !== store || !want.has(r.id) || typeof r.deleted !== 'boolean')) throw new Error('The cloud gave an unclear answer about deleted photos');
  return rows;
}
// What it says about these photos or voice notes: id to 'gone' (deleted, and so is the house it went with, if it went with one) or 'live'.
// One it doesn't clearly say either about is not in the map
async function deletedInCloud(me, store, ids) {
  const rows = await rowsOf(me, store, ids, ',with:data->>deletedWith'), says = new Map(); // with: the house it was deleted with, null if it was deleted on its own
  const houses = [...new Set(rows.filter(r => r.deleted && r.with).map(r => r.with))].filter(id => typeof id === 'string' && !/["\\]/.test(id));
  const houseGone = new Set(houses.length ? (await rowsOf(me, 'properties', houses)).filter(h => h.deleted).map(h => h.id) : []);
  for (const r of rows) if (!r.deleted) says.set(r.id, 'live'); else if (r.with === null || houseGone.has(r.with)) says.set(r.id, 'gone');
  return says;
}
// ---------- pull ----------
// c is one sync's notes: me (user id), back (properties that outlived a delete), files (downloads still to do), changed
// Files that wouldn't download are listed in settings and tried again on later syncs, less and less often, then only on "Sync now".
const WAIT = [0, 0, 5, 30, 120, 360, 720, 1440, 1440, 1440]; // minutes, by number of failed tries
function missed(c, store, id, tried) {
  const key = store + ':' + id, was = c.files.get(key), n = (was?.n || 0) + (tried ? 1 : 0);
  if (tried) c.seen.add(key); else if (was) return; // not tried this time: it keeps its place in the queue
  c.files.set(key, { store, id, n, next: Date.now() + (WAIT[n] ?? 0) * 6e4 });
}
// One record that can't be saved here must not hold up the ones after it: note the error and carry on. False if it failed
async function tryRow(c, fn, row) {
  try { await fn(); return true; }
  catch (e) { if (noSignal(e)) throw e; c.err ||= e; if (row) console.warn(`Sync: couldn't save ${row.store} ${row.id} (${row.updated_at}): ${e?.message || e}`); return false; } // v58: which row holds the bookmark, and why
}
// v58: this phone already has this row at this version: what was last agreed with the cloud is exactly it, nothing is waiting to go up, and the record
// here is that same copy (with its file, for photos and voice notes), or it is a delete this phone already knows
async function held(row) {
  const key = row.store + ':' + row.id, base = await db.base(key);
  if (!base || base.at !== row.updated_at || await db.pending(key)) return false;
  const local = await db.get(row.store, row.id);
  if (row.deleted) return !base.data && !local; // a delete still to be carried out here (its property was kept, say) goes through applyRow
  return !!local && !!base.data && same(local, base.data) && same(base.data, row.data) && (!FILES.includes(row.store) || local.blob instanceof Blob); // a copy changed here since (a restore) still goes through applyRow
}
const isFull = e => e?.name === 'QuotaExceededError';
// is this file worth trying now? Once a sync at most, and not before its wait is up unless the user asked
const fileDue = (c, key) => { const f = c.files.get(key); return !c.stopFiles && !c.seen.has(key) && (!f || c.all || f.n < WAIT.length && f.next <= Date.now()); };
async function keepList(c) { state.missing = c.files.size; await db.put('settings', { id: 'fileRetry', items: [...c.files.values()] }); }
// save a cloud row on this phone, with its file. False if the file wouldn't download (it is listed to try again)
async function install(row, local, c) {
  const { store, id } = row, { deletedAt, deletedWith, ...rec } = row.data;
  if (rec.updatedAt && !sane(rec.updatedAt)) rec.updatedAt = row.updated_at ? new Date(row.updated_at).toISOString() : nowIso();
  if (FILES.includes(store)) {
    const get = (name, ms) => api(`/storage/v1/object/authenticated/${filePath(c.me, name)}`, { blob: true }, ms);
    if (local?.blob && !await readable(local.blob)) local = { ...local, blob: null, thumb: null }; // as good as missing: the cloud's copy comes down
    if (!local?.blob && !fileDue(c, store + ':' + id)) { missed(c, store, id); return false; }
    try {
      if (store === 'photos' && !local?.thumb && row.thumb === undefined) row.thumb = await get(`${id}_t.jpg`, 60000).catch(() => null); // the thumbnail first
      rec.blob = local?.blob || await get(store === 'photos' ? `${id}.jpg` : audioName({ ...rec, id }), 120000);
      // v61: as in heal: a damaged picture, or an empty file, is not kept as the photo. It is listed, and tried again
      if (!local?.blob && (!rec.blob.size || store === 'photos' && !await opens(rec.blob))) throw new Error('The copy in the cloud is damaged');
      if (store === 'photos') rec.thumb = local?.thumb || row.thumb || null;
    } catch (e) { if (noSignal(e)) c.stopFiles = true; missed(c, store, id, true); return false; } // no signal: leave the other files for later too
    rec.uploaded = true;
  }
  try { if (await db.put(store, rec, { sync: true }) === false) return false; } // edited here meanwhile: that edit is merged when it goes up
  catch (e) { if (!FILES.includes(store) || local?.blob) throw e; if (isFull(e)) c.err ||= e; missed(c, store, id, true); return false; } // no room for the file: listed to try again
  c.files.delete(store + ':' + id);
  await db.setBase(store + ':' + id, row.data, row.updated_at); c.changed++;
  return true;
}
// Bring this phone in line with one row from the cloud
async function applyRow(row, c) {
  if (stopping) throw new Error('Sync stopped');
  const { store, id, data, updated_at: at } = row;
  if (tooDeep(data)) return; // not a record any phone made
  if (store === 'settings' ? !['rates', 'prefs'].includes(id) : !SYNCED.has(store)) return; // only shared settings: never the sign-in or sync cursors
  if (!data && !row.deleted || data && data.id !== undefined && data.id !== id) return; // a row must describe itself
  const key = store + ':' + id, pend = await db.pending(key), local = row.deleted ? await db.get(store, id) : await heal(store, await db.get(store, id), c), base = await db.base(key); // read now: the user may have just undone a delete
  if (row.deleted) {
    const gone = data?.deletedAt, pid = data?.deletedWith, kept = pid && await db.get('properties', pid); // kept: the property it was deleted with is still here, so it was edited after
    await db.setBase(key, null, at);
    if (pend?.deleted) return; // deleted on both
    if (local && store === 'photos' && !pid && heldPhoto(await db.get('properties', local.propertyId), id)) return bringBack(row, c); // deleted on a phone that didn't know it is in a signed record
    if (pend && (pid ? kept : !gone || pend.at > gone)) { // edited here after the delete (older versions didn't say when): ours goes back up
      if (FILES.includes(store)) await resend(store, id); // its file may have been cleared out
      if (store === 'properties') c.back.add(id);
      return;
    }
    if (kept) { c.back.add(pid); return; }
    if (store === 'properties') {
      const parts = [], after = (t, add = 0) => (add || sane(t)) && Date.parse(t) + add > Date.parse(gone || at), skew = Date.parse(nowIso()) - Date.now();
      for (const s of [...SYNCED, 'scans']) if (s !== 'properties') for (const x of await db.byProp(s, id)) parts.push([s, x, await db.pending(s + ':' + x.id)]);
      // something in it was added or changed after the delete (scans never sync, so they go by when they were made): the property outlives it, whole
      if ((local || data) && parts.some(([s, x, q]) => s === 'scans' ? after(x.created, skew) : !q?.deleted && (after(q?.at) || after(x.updatedAt)))) { c.back.add(id); return bringBack(row, c); }
      for (const [s, x] of parts) await sendFile(s, x, c.me); // a file the cloud hasn't got goes up before anything is taken off this phone
      if (pend) await db.unqueue(key, pend.at);
      // everything in it goes too. One with changes the cloud hasn't seen sends its last copy up, for recovery
      for (const [s, x, q] of parts) await db.del(s, x.id, q ? { with: id } : { sync: true });
    } else if (pend) await db.unqueue(key, pend.at);
    if (local) { await db.del(store, id, { sync: true }); c.changed++; }
    return;
  }
  const remoteAt = sane(data?.updatedAt) ? data.updatedAt : data?.updatedAt ? new Date(at).toISOString() : '', localAt = sane(local?.updatedAt) ? local.updatedAt : ''; // a time in the future counts as when the cloud got it
  if (pend?.deleted) {
    if (remoteAt <= pend.at || (pend.with && !await db.get('properties', pend.with))) { // deleted here since, or with its property: the delete goes up
      if (remoteAt > (pend.last?.updatedAt || '')) await db.patch('outbox', key, { last: data }); // keep the newest copy for recovery
      return db.setBase(key, data, at);
    }
    await db.unqueue(key, pend.at); // edited on another device after the delete: the edit wins
    if (store === 'properties') c.back.add(id);
  } else if (pend) {
    if (local && base?.data && same(base.data, data)) return db.setBase(key, data, at); // the cloud hasn't changed since we last agreed: ours goes up
    // both sides changed: merge field by field. A field changed on one side only keeps that change;
    // a field changed on both keeps the later edit (edit times are on the server's clock).
    const mend = x => { if (store !== 'properties' || !x) return x; const c = structuredClone(x); mendRows(c); return c; }; // v61: the same row under its old id and its safe one is one row
    const mix = l => merge3(mend(base?.data), mend(l), mend(data), (l.updatedAt || '') >= remoteAt);
    if (local && !same(mix(local), data)) { const out = await db.update(store, id, l => l && mix(l), { outside: true }).then(x => x || true, cantPatch(store, id)); if (!out) return; const f = store === 'properties' && filedAway(base?.data, local, out); if (f) c.filed.push(f); await db.setBase(key, data, at); c.changed++; return; }
    await db.unqueue(key, pend.at);
  } else if (local) {
    const agreed = base?.data && same(base.data, local); // nothing here the cloud hasn't seen, so whatever it says now is right
    if (agreed ? same(base.data, data) : localAt === remoteAt) return db.setBase(key, data, at);
    if (!agreed && localAt > remoteAt) { await db.setBase(key, data, at); await db.queue(store, id); return; } // ours is newer: send it back up
  }
  // v55: in the main pull a file that has to download waits until the rows are all in, then comes down with the others, 4 at a time
  if (c.defer && FILES.includes(store) && !local?.blob) { c.defer.set(key, row); missed(c, store, id); return; }
  await install(row, local, c);
}
// The files held back while the rows came in: thumbnails first, then the photos and voice notes, 4 at a time, in batches so few are held at once
async function pullFiles(c) {
  const rows = [...c.defer.values()]; c.defer = null;
  for (let k = 0; k < rows.length && !c.stopFiles; k += 40) {
    const batch = [];
    for (const r of rows.slice(k, k + 40)) { const pid = r.data?.propertyId; if (fileDue(c, r.store + ':' + r.id) && (!pid || await db.get('properties', pid))) batch.push(r); } // one whose property isn't here stays on the list to try again
    await pool(batch.filter(r => r.store === 'photos'), FILE_POOL, async r => {
      if (c.stopFiles) return false;
      r.thumb = await api(`/storage/v1/object/authenticated/${filePath(c.me, `${r.id}_t.jpg`)}`, { blob: true }, 60000).catch(e => { if (noSignal(e)) c.stopFiles = true; return null; });
    });
    await pool(batch, FILE_POOL, async r => { if (c.stopFiles) return false; await tryRow(c, () => applyRow(r, c)); });
  }
}
// a deleted row that should be live again: put it back here if it's gone, then send it up
async function bringBack(row, c) {
  const local = await db.get(row.store, row.id);
  if (!local && !await install(row, null, c)) return;
  if (FILES.includes(row.store)) await resend(row.store, row.id);
  await db.setBase(row.store + ':' + row.id, null, row.updated_at); await db.queue(row.store, row.id);
}
// A property that was deleted on one device and edited later on another comes back with everything that was deleted with it
async function revive(c) {
  const any = c.back.size > 0;
  for (const pid of c.back) {
    for (let from = 0; ; from += 200) {
      const rows = await (await api(`${ROWS}?${COLS}&property_id=eq.${encodeURIComponent(pid)}&store=neq.properties&order=store.asc,id.asc&limit=200&offset=${from}`)).json();
      for (const row of rows) {
        const key = row.store + ':' + row.id; let pend = await db.pending(key);
        if (pend?.deleted && pend.with === pid) { await db.unqueue(key, pend.at); pend = null; }
        const had = FILES.includes(row.store) && !row.deleted && !pend?.deleted && (await db.get(row.store, row.id))?.blob instanceof Blob; // on this phone already
        await tryRow(c, async () => { if (!row.deleted) await applyRow(row, c); else if (!pend && row.data?.deletedWith === pid) await bringBack(row, c); });
        // v58: a photo or voice note this phone kept goes up again with its house, in case another phone cleared its files out of the cloud meanwhile
        if (had && await db.get(row.store, row.id)) { await resend(row.store, row.id, { guard: true }); if (!await db.pending(key)) await db.queue(row.store, row.id); }
      }
      if (rows.length < 200) break;
    }
    // things deleted with it here before the cloud ever had them
    for (const it of await db.outbox()) if (it.deleted && it.with === pid) {
      await db.unqueue(it.key, it.at); if (!it.last) continue;
      if (!FILES.includes(it.store)) { await db.put(it.store, it.last, { keepStamp: true, guard: true }); c.changed++; }
      else if (await install({ store: it.store, id: it.id, data: it.last }, null, c)) { await db.dropBase(it.key); await db.queue(it.store, it.id); } // its file went up before it was taken off this phone
      else await db.put('outbox', { ...it, with: null }, { guard: true }); // it won't download now: its last copy still goes up, for recovery
    }
    c.back.delete(pid);
  }
  return any;
}
async function retryFiles(c) {
  for (const x of [...c.files.values()].sort((a, b) => a.n - b.n)) {
    const key = x.store + ':' + x.id;
    if (c.stopFiles) break;
    if (!fileDue(c, key)) continue;
    const row = await fetchRow(c.me, x.store, x.id), live = row && (!row.deleted || row.data?.deletedWith && await db.get('properties', row.data.deletedWith));
    if (!live || (await db.get(x.store, x.id))?.blob) c.files.delete(key);
    else if (row.deleted) await bringBack(row, c); else await applyRow(row, c);
  }
}
async function pull(c) {
  const cursorKey = await userKey('syncCursor');
  const mark = (await db.get('settings', cursorKey))?.at, cursor = mark && sane(mark) ? mark : '1970-01-01T00:00:00Z'; // one in the future would hide everything sent until then
  // re-read a few seconds of overlap so rows committed late aren't missed (re-applying is harmless)
  let last = cursor === '1970-01-01T00:00:00Z' ? cursor : new Date(new Date(cursor).getTime() - 5000).toISOString();
  let maxSeen = cursor, stuck = false; // the bookmark stops at the first record that couldn't be saved, so it is read again next time
  c.defer = new Map(); // files to fetch once the rows are in. Each is on the retry list meanwhile, so none is lost if this stops part way
  try {
    for (;;) {
      const rows = await (await api(`${ROWS}?${COLS}&updated_at=gt.${encodeURIComponent(last)}&order=updated_at.asc&limit=200`)).json();
      for (const row of rows) { last = row.updated_at;
        // v58 (engineering 3): a row this phone already holds at exactly this version (it sent it, or took it in before) has nothing to apply, so it is
        // passed over and can't hold the bookmark back. Before, the phone's own just-sent rows went through applyRow again, and one that failed there
        // kept the bookmark at the sign-in time, so every later sync read them all again
        if (await held(row)) { if (!stuck && row.updated_at > maxSeen && sane(row.updated_at)) maxSeen = row.updated_at; continue; }
        if (!await tryRow(c, () => applyRow(row, c), row)) stuck = true; else if (!stuck && row.updated_at > maxSeen && sane(row.updated_at)) maxSeen = row.updated_at; }
      if (rows.length < 200) break;
    }
    await pullFiles(c);
  } finally { c.defer = null; }
  await keepList(c); // before the bookmark moves past them
  await db.put('settings', { id: cursorKey, at: maxSeen });
}

// ---------- private links: a builder prices the job (v65), a tenant signs the check-in (v66) ----------
// A private page somebody with no account opens (quote.html, sign.html). Each link is a row in the cloud (ps_links, 009_links.sql; ps_signs, 010_signs.sql) with a copy of what they
// may see. This phone keeps the list of its account's links (settings 'links' and 'signs'), without that copy and without what was sent back, so the screens can say how each
// one stands with no signal. Two tables, because a phone still on v65 tidies away what it doesn't know in the first
const JSON_H = { 'Content-Type': 'application/json' }, uri = encodeURIComponent, linkUntil = days => new Date(Date.parse(nowIso()) + days * 864e5).toISOString();
const newToken = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// key: the setting the list is kept in; news: is there something in l that wasn't in the list as it was; gone: can nobody want it any more
function linkKind({ key, table, photos, cols, back, dupes, news, gone, off, dup, lost, sealed = () => false }) {
  const T = '/rest/v1/' + table, PH = '/rest/v1/' + photos, at = id => `${T}?id=eq.${uri(id)}`; let none = false, edits = 0; // none: the database hasn't got them yet, so it isn't asked again until the app is opened afresh. edits: changes made to the list here
  const bad = e => { if (e.status === 404) return new Error(off); if (e.status === 401 || e.status === 403) return new Error('This account is not approved for sync, or the sign-in expired. Sign out and in again.'); return e; };
  const get = async () => (await db.get('settings', key))?.items || [];
  const keep = async (me, items) => { const was = await db.get('settings', key); await db.put('settings', { id: key, me, items });
    // one that has just come in: not said the first time this phone hears of the account's links, as those may be old
    const fresh = was?.me === me ? items.filter(l => news(l, was.items.find(x => x.id === l.id))) : [];
    if (JSON.stringify(was?.items || []) !== JSON.stringify(items)) window.dispatchEvent(new CustomEvent(`${key}-changed`, { detail: { fresh } })); };
  let last = Promise.resolve(); const inTurn = f => { const p = last.then(f); last = p.catch(() => {}); return p; }; // the list is read and stored again by one at a time
  const row = (id, f) => { edits++; return inTurn(async () => { const me = (await getAuth())?.user?.id, L = (await get()).filter(x => x.id !== id); await keep(me, f ? [...L, f] : L); }); };
  const drop = id => api(at(id), { method: 'DELETE' });
  async function pull(me) {
    if (none) return; let rows; const before = edits;
    try { rows = await (await api(`${T}?select=${cols}&order=created_at.asc&limit=1000`)).json(); } catch (e) { if (e.status === 404) none = true; return; }
    if (!Array.isArray(rows)) return; const live = [];
    for (const l of rows) { if (await gone(l)) try { await drop(l.id); continue; } catch { /* next time */ } live.push(l); }
    const old = await inTurn(async () => { if (edits !== before) return true; await keep(me, live); }); // a link was made or turned off here meanwhile, so these rows are already old
    if (old) return pull(me);
  }
  const sendPhotos = async (id, list) => { let err = null; await pool(list, FILE_POOL, async x => { try { await api(PH, { method: 'POST', headers: { ...JSON_H, Prefer: `resolution=${dupes}-duplicates,return=minimal` }, body: JSON.stringify({ link: id, n: x.n, jpg: x.jpg }) }, 60000); } catch (e) { err ||= e; return false; } }); if (err) throw err; };
  return { get, pull,
    // photos: [{ n, jpg (base64) }], named by n in pack.photos. The link is only given out once everything is up; if a photo fails, it is taken down again
    async make({ days = 30, ...fields }, list) {
      try {
        const [l] = await (await api(`${T}?select=${cols}`, { method: 'POST', headers: { ...JSON_H, Prefer: 'return=representation' }, body: JSON.stringify({ token: newToken(), ...fields, expires_at: linkUntil(days) }) })).json();
        try { await sendPhotos(l.id, list); } catch (e) { await drop(l.id).catch(() => {}); throw e; }
        none = false; await row(l.id, l); return l;
      } catch (e) { if (e.status === 409) { await pull((await getAuth())?.user?.id); throw new Error(dup); } throw bad(e); }
    },
    // Show them things as they are now, and start the days again. The new photos go up under new numbers before the page changes over to them, then the old ones go
    async renew(id, { pack, mark, days = 30 }, list) {
      try {
        const [was] = await (await api(`${at(id)}&select=${cols}`)).json(); if (!was || sealed(was)) { await pull((await getAuth())?.user?.id); throw new Error(lost); }
        await sendPhotos(id, list);
        const [l] = await (await api(`${at(id)}&select=${cols}`, { method: 'PATCH', headers: { ...JSON_H, Prefer: 'return=representation' }, body: JSON.stringify({ pack, mark, expires_at: linkUntil(days) }) })).json();
        if (!l) { await pull((await getAuth())?.user?.id); throw new Error(lost); }
        await api(`${PH}?link=eq.${uri(id)}${list.length ? `&n=not.in.(${list.map(x => +x.n).join(',')})` : ''}`, { method: 'DELETE' }).catch(() => {});
        await row(id, l); return l;
      } catch (e) { throw bad(e); }
    },
    async close(id) { try { await drop(id); } catch (e) { throw bad(e); } await row(id); },
    async reply(id) { try { const [l] = await (await api(`${at(id)}&select=${back}`)).json(); if (!l) { await row(id); throw new Error('That link has been turned off.'); } return l; } catch (e) { throw bad(e); } } };
}
// is the house a link is for deleted, or still on its way here? Only asked after a sync that went through, so this phone knows; and never of a link made in the last ten minutes, as
// what it is for may still be on the way from another phone. false: too soon to say; true: gone; else the house
async function linkHouse(l) {
  if (Date.parse(nowIso()) - Date.parse(l.created_at) < 6e5) return false;
  const key = 'properties:' + l.property_id; if (await db.pending(key)) return false;
  const p = await db.get('properties', l.property_id); if (!p) { const b = await db.base(key); return !!b && !b.data; } return p;
}
const daysOver = l => (Date.parse(nowIso()) - Date.parse(l.expires_at)) / 864e5; // since it ran out
export const priceLinks = linkKind({ key: 'links', table: 'ps_links', photos: 'ps_link_photos', cols: 'id,token,property_id,builder_id,mark,created_at,expires_at,opened_at,replied_at,replies', back: 'reply,replies,replied_at', dupes: 'merge',
  news: (l, was) => l.replies > (was?.replies || 0), off: "Pricing links aren't switched on in the cloud yet.", dup: 'This builder already has a link, made on another phone. It is shown now.', lost: 'That link has been turned off.',
  // its house is deleted, its builder is off the list, or it ran out a month ago
  gone: async l => { if (daysOver(l) > 30) return true; const p = await linkHouse(l); return isObj(p) ? !(p.builders || []).some(b => b.id === l.builder_id) : p; } });
// Where the check-in locked at that time is now: { inv, lock, past }. It moves to a past tenancy when that ends, and is kept in lockAlt when two phones each locked one
export function lockSpot(p, when) {
  for (const [inv, past] of [[p?.inv, null], ...(Array.isArray(p?.pastTen) ? p.pastTen : []).map(t => [t?.inv, t])]) { if (!isObj(inv)) continue; if (lockTime(inv) === when) return { inv, past, lock: inv.lock };
    const alt = (Array.isArray(inv.lockAlt) ? inv.lockAlt : []).find(x => x?.at === when); if (alt) return { inv, past, lock: alt, alt: true }; }
  return null;
}
export const signId = l => 'k' + l.id; // the signature a link gave, in the inventory: the same on every phone that saves it, so two of them make one
export const signSaved = (p, l) => !!lockSpot(p, l.lock)?.lock?.signs?.some(x => x?.id === signId(l));
export const signLinks = linkKind({ key: 'signs', table: 'ps_signs', photos: 'ps_sign_photos', cols: 'id,token,property_id,lock,signer,mark,pack_at,created_at,expires_at,opened_at,signed_at', back: 'reply,signed_at,pack_at', dupes: 'ignore',
  news: (l, was) => !!l.signed_at && !was?.signed_at, off: "Signing links aren't switched on in the cloud yet.", dup: 'This tenant already has a link, made on another phone. It is shown now.', lost: 'That link has been turned off, or they have just signed. Look again.', sealed: l => !!l.signed_at,
  // its house or its check-in is gone. One nobody signed goes when that tenancy ends, or a month after it ran out; one that was signed, once it is saved and has run out. Signed and not
  // saved yet, it stays for as long as there is a check-in to save it in. v71: with no check-in (an older backup was put back), one never seen saved here is kept until somebody turns it
  // off or a month after it ran out, as it is the only copy
  gone: async l => { const p = await linkHouse(l); if (!isObj(p)) return p || !l.signed_at && daysOver(l) > 30; const at = lockSpot(p, l.lock);
    if (!l.signed_at) return !at || daysOver(l) > 30 || !!at.past || !!at.alt; const seen = (await db.get('settings', 'signsSaved'))?.ids || [], had = seen.includes(l.id); if (!at) return had || daysOver(l) > 30;
    if (!signSaved(p, l)) return false; if (!had) await db.put('settings', { id: 'signsSaved', ids: [...seen, l.id].slice(-500) }); return daysOver(l) > 0; } });

// ---------- orchestration ----------
let again = false;
export async function syncNow(all) { // all = the user asked: try every missing file again now
  if (!syncConfigured()) return;
  if (stopping) return;
  if (state.running) { again = true; return; }
  state.running = true; // claimed before the first await, so two syncs can't start together
  const a = await getAuth().catch(() => undefined); // undefined = couldn't read it; null = signed out
  if (a === undefined) { state.running = false; state.error = 'Could not read the sign-in on this phone. Close and reopen the app.'; emit(); return; }
  state.user = a?.user?.email || null; // signed out in another tab: show it
  if (!a) { state.running = false; emit(); return; }
  const count = async () => { try { state.pending = (await db.outbox()).length; } catch { /* keep the last count */ } };
  await count();
  if (!navigator.onLine) { state.running = false; state.error = 'Offline: changes are saved on the phone and will upload later'; emit(); return; }
  state.error = null; emit();
  const wasUnread = state.unread; state.unread = [];
  const c = { me: a.user.id, all: all === true, back: new Set(), files: new Map(), seen: new Set(), changed: 0, filed: [] };
  syncFor = c.me; setOwner(c.me);
  try {
    for (const x of (await db.get('settings', 'fileRetry'))?.items || []) c.files.set(x.store + ':' + x.id, x);
    // each part runs even if an earlier one failed, so one bad record can't hold up the rest; with no signal there's no point
    let err = null; const part = async fn => { if (!noSignal(err)) try { return await fn(); } catch (e) { err ||= e; } };
    if (c.all) await part(async () => { for (const s of FILES) for (const id of await db.ids(s)) await heal(s, await db.get(s, id), c); }); // Sync now: look at every file, and fetch again any that has gone bad here
    else for (const x of wasUnread) await part(async () => heal(x.store, await db.get(x.store, x.id), c));
    await part(() => pull(c));
    await part(() => revive(c));
    await part(() => push(c));
    if (await part(() => revive(c))) await part(() => push(c));
    await part(() => retryFiles(c));
    await part(() => pull(c));
    if (await part(() => revive(c))) again = true;
    await keepList(c);
    if (err ||= c.err) throw err;
    await purgeFiles(c.me).catch(() => {});
    await priceLinks.pull(c.me).catch(() => {}); await signLinks.pull(c.me).catch(() => {});
    state.lastSync = new Date().toISOString();
    await db.put('settings', { id: 'lastSync', at: state.lastSync });
  } catch (e) { const m = e.message || String(e); state.error = /^Sync stopped/.test(m) ? null : isFull(e) ? 'This phone is out of storage, so some of what other devices sent could not be saved. Free some space, then tap Sync now.' : /^(401|403)|row-level security|42501/.test(m) ? 'This account is not approved for sync, or the sign-in expired. Sign out and in again.' : m; }
  syncFor = null; setOwner(null);
  const now = await getAuth().catch(() => a); if (now?.user?.id !== a.user.id) state.user = now?.user?.email || null; // signed out, or in as somebody else, in another window
  await count(); state.running = false; emit();
  if (c.wait) scheduleSync(c.wait + 500);
  if (c.changed) window.dispatchEvent(new CustomEvent('sync-changed', { detail: { filed: c.filed } }));
  if (again) { again = false; setTimeout(syncNow, 500); }
}
// The phone is about to be erased: stop syncing for good, and wait until nothing more can be written. resumeSync undoes it
export async function stopSync() {
  stopping = true; clearTimeout(t); calls.forEach(x => x.abort());
  for (let i = 0; state.running && i < 200; i++) await new Promise(r => setTimeout(r, 50));
}
export const resumeSync = () => { stopping = false; };
let t;
export function scheduleSync(ms = 4000) { clearTimeout(t); t = setTimeout(syncNow, ms); }
export async function initSync() {
  if (!syncConfigured()) return;
  // pull everything once more after an update that needs it. v10 added synced stores (voice, receipts) that older versions skipped;
  // v37 notes each record's version in the cloud, and picks up photos an older version gave up on
  if (!(await db.get('settings', 'resync:v37'))) {
    for (const x of await db.all('settings')) if (x.id.startsWith('syncCursor:')) await db.del('settings', x.id);
    await db.put('settings', { id: 'resync:v37', at: new Date().toISOString() });
  }
  state.lastSync = (await db.get('settings', 'lastSync'))?.at || null;
  setClockSkew(savedSkew = (await db.get('settings', 'clockSkew'))?.ms || 0);
  const a = await getAuth(); state.user = a?.user?.email || null; state.second = !!a?.apps?.length;
  if (a?.user?.id && !await db.get('settings', 'lastAccount')) await db.put('settings', { id: 'lastAccount', user: a.user });
  state.missing = (await db.get('settings', 'fileRetry'))?.items?.length || 0;
  state.pending = (await db.outbox()).length; emit();
  window.addEventListener('online', () => scheduleSync(500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync(500); });
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 120000);
  scheduleSync(1000);
}

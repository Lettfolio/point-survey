// Cloud sync with Supabase (plain fetch, no SDK). The phone stays the primary copy:
// every change is saved locally first and pushed from the outbox when there's signal.
import { db, SYNCED, setClockSkew, nowIso } from './db.js';
import { CONFIG } from './config.js';

const URL_ = CONFIG.supabaseUrl, KEY = CONFIG.supabaseKey, BUCKET = 'ps-photos';
export const syncConfigured = () => !!(URL_ && KEY);
const listeners = new Set();
export const onSyncState = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const state = { running: false, pending: 0, lastSync: null, error: null, user: null, signedOut: false }; // signedOut: the sign-in expired, not a sign-out the user chose
const emit = () => listeners.forEach(f => { try { f(state); } catch {} });

// ---------- auth ----------
async function getAuth() { return (await db.get('settings', 'auth'))?.value || null; }
async function setAuth(v) { if (v) await db.put('settings', { id: 'auth', value: v }); else await db.del('settings', 'auth'); }
async function authCall(path, body) {
  const r = await fetch(`${URL_}/auth/v1/${path}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error_description || j.msg || j.message || `Sign-in failed (${r.status})`);
  return j;
}
const keep = j => ({ access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, user: { id: j.user?.id, email: j.user?.email } });
export async function signIn(email, password) {
  const j = await authCall('token?grant_type=password', { email, password });
  authEpoch++; await setAuth(keep(j)); state.user = j.user?.email; state.signedOut = false; emit(); // a refresh for an earlier session must not overwrite this one
  await seedOutbox();
  return syncNow();
}
export async function signUp(email, password) {
  const j = await authCall('signup', { email, password });
  if (j.access_token) { authEpoch++; await setAuth(keep(j)); state.user = email; state.signedOut = false; emit(); await seedOutbox(); return syncNow(); }
  return 'confirm'; // email confirmation needed
}
let authEpoch = 0; // bumped on sign out, so a refresh still in flight can't save the session back
// scope 'local' ends this phone's session; 'global' ends every session for the account (use it from another phone if one is lost)
export async function signOut(scope = 'local') {
  // clear this device first, so signing out never waits on the network
  const a = await getAuth();
  authEpoch++; await setAuth(null); state.user = null; emit();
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
    const ep = authEpoch;
    try { a = keep(await authCall('token?grant_type=refresh_token', { refresh_token: a.refresh })); if (ep !== authEpoch || !(await getAuth()) || ep !== authEpoch) return null; await setAuth(a); }
    catch (e) { if (/invalid|expired|not found/i.test(e.message)) { await setAuth(null); state.user = null; state.signedOut = true; emit(); } throw e; }
  }
  return a;
}
async function api(path, opts = {}, timeoutMs = 30000) {
  const a = await token(); if (!a) throw new Error('Not signed in');
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const r = await fetch(`${URL_}${path}`, { ...opts, signal: ac.signal, headers: { apikey: KEY, Authorization: `Bearer ${a.access}`, ...(opts.headers || {}) } });
    if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error(`${r.status} ${t.slice(0, 200)}`); e.status = r.status; throw e; }
    if (opts.blob) return await r.blob();
    return r;
  } catch (e) { if (e.name === 'AbortError') throw new Error('Connection timed out'); throw e; }
  finally { clearTimeout(timer); }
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
const audioPath = (me, x) => `${me}/${x.id}.${x.ext || 'm4a'}`;
async function upload(path, blob) {
  await api(`/storage/v1/object/${BUCKET}/${path}`, { method: 'POST', headers: { 'Content-Type': (blob.type || 'image/jpeg').split(';')[0], 'x-upsert': 'true', 'cache-control': '31536000' }, body: blob }, 120000);
}
async function push() {
  const a = await getAuth(); const me = a.user.id;
  const items = await db.outbox();
  let firstErr = null;
  for (const it of items) {
   try {
    let row;
    if (it.deleted) {
      // the row keeps the last copy (recoverable with SQL); photo and audio files are kept 30 days, then purged
      row = { owner: me, store: it.store, id: it.id, property_id: it.last?.propertyId || (it.store === 'properties' ? it.id : null), data: it.last || null, deleted: true };
      const files = it.store === 'photos' ? [`${me}/${it.id}.jpg`, `${me}/${it.id}_t.jpg`] : it.store === 'voice' ? ['m4a', 'webm', 'ogg'].map(e => `${me}/${it.id}.${e}`) : [];
      if (files.length) { const tr = (await db.get('settings', 'fileTrash'))?.items || []; await db.put('settings', { id: 'fileTrash', items: [...tr.filter(t => !(t.store === it.store && t.id === it.id)), { store: it.store, id: it.id, files, at: tr.find(t => t.store === it.store && t.id === it.id)?.at || new Date().toISOString() }] }); } // a retry after a failed push must not add it twice
    } else {
      const x = await db.get(it.store, it.id);
      if (!x) { await db.unqueue(it.key, it.at); continue; }
      if (it.store === 'photos' && !x.uploaded && x.blob instanceof Blob) {
        await upload(`${me}/${x.id}.jpg`, x.blob);
        if (x.thumb instanceof Blob) await upload(`${me}/${x.id}_t.jpg`, x.thumb);
        await db.patch('photos', x.id, { uploaded: true });
      }
      if (it.store === 'voice' && !x.uploaded && x.blob instanceof Blob) {
        await upload(audioPath(me, x), x.blob);
        await db.patch('voice', x.id, { uploaded: true });
      }
      row = { owner: me, store: it.store, id: it.id, property_id: x.propertyId || null, data: strip(it.store, x), deleted: false };
    }
    const t0 = Date.now();
    const res = await api('/rest/v1/ps_records?on_conflict=owner,store,id&select=updated_at', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(row) });
    const t1 = Date.now(), at = (await res.json().catch(() => null))?.[0]?.updated_at;
    // the server stamps every write: compare with this phone's clock (taken mid-request) to correct edit times
    if (at && t1 - t0 < 5000) { const sk = Date.parse(at) - (t0 + t1) / 2; setClockSkew(sk); await db.put('settings', { id: 'clockSkew', ms: sk }); }
    if (row.deleted) await db.dropBase(it.key); else await db.setBase(it.key, row.data);
    await db.unqueue(it.key, it.at);
    state.pending = Math.max(0, state.pending - 1); emit();
   } catch (e) { firstErr ||= e; if (/timed out|Failed to fetch|NetworkError|Load failed/i.test(e.message)) break; } // offline: stop; other errors: skip this item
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
    const v = mergeVal(b ? b[k] : undefined, l[k], r[k], !!b, localWins);
    if (v === undefined) delete out[k]; else out[k] = v;
  }
  return out;
}
function mergeVal(bv, lv, rv, hasBase, localWins) {
  if (same(lv, rv)) return lv;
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

// files of deleted photos and voice notes are removed from storage 30 days after the delete
async function purgeFiles() {
  const tr = (await db.get('settings', 'fileTrash'))?.items || [], cut = Date.now() - 30 * 864e5;
  const back = []; for (const x of tr) if (x.id && await db.get(x.store, x.id)) back.push(x); // restored since (Undo or backup): keep its files
  const due = tr.filter(x => Date.parse(x.at) < cut && !back.includes(x));
  if (!due.length) { if (back.length) await db.put('settings', { id: 'fileTrash', items: tr.filter(x => !back.includes(x)) }); return; }
  const r = await api(`/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: due.flatMap(x => x.files) }) });
  if (r.ok) await db.put('settings', { id: 'fileTrash', items: tr.filter(x => !due.includes(x) && !back.includes(x)) });
}
// ---------- pull ----------
async function pull() {
  const a = await getAuth(); const me = a.user.id;
  const cursorKey = await userKey('syncCursor');
  const cursor = (await db.get('settings', cursorKey))?.at || '1970-01-01T00:00:00Z';
  // re-read a few seconds of overlap so rows committed late aren't missed (re-applying is harmless)
  let last = cursor === '1970-01-01T00:00:00Z' ? cursor : new Date(new Date(cursor).getTime() - 5000).toISOString();
  let maxSeen = cursor, changed = 0;
  for (;;) {
    const r = await api(`/rest/v1/ps_records?select=store,id,data,deleted,updated_at&updated_at=gt.${encodeURIComponent(last)}&order=updated_at.asc&limit=200`);
    const rows = await r.json();
    for (const row of rows) {
      last = row.updated_at; if (row.updated_at > maxSeen) maxSeen = row.updated_at;
      if (row.store === 'settings' ? !['rates', 'prefs'].includes(row.id) : !SYNCED.has(row.store)) continue; // only shared settings: never the sign-in or sync cursors
      if (row.data && row.data.id !== undefined && row.data.id !== row.id) continue; // a row must describe itself
      const key = row.store + ':' + row.id, pend = await db.pending(key); // re-read: the user may have just undone a delete
      const local = await db.get(row.store, row.id);
      if (row.deleted) {
        if (pend && !pend.deleted) continue; // edited here since: keep it (it will be re-uploaded)
        if (local) { await db.del(row.store, row.id, { sync: true }); changed++; }
        await db.dropBase(key);
        if (row.store === 'properties') for (const x of await db.byProp('scans', row.id).catch(() => [])) await db.del('scans', x.id).catch(() => {}); // local-only scan files
        continue;
      }
      const remoteAt = row.data?.updatedAt || '', localAt = local?.updatedAt || '';
      if (pend) {
        if (pend.deleted) continue; // deleted here since: the delete goes up
        const base = await db.base(key);
        if (local && base && base.updatedAt === remoteAt) continue; // the cloud hasn't changed since we last agreed: ours goes up
        if (local) {
          // both sides changed: merge field by field. A field changed on one side only keeps that change;
          // a field changed on both keeps the later edit (edit times are on the server's clock).
          const merged = merge3(base, local, row.data, localAt >= remoteAt);
          if (!same(merged, row.data)) { merged.updatedAt = nowIso(); await db.put(row.store, merged, { keepStamp: true }); await db.setBase(key, row.data); changed++; continue; }
        }
        await db.dropQueued(key);
      } else if (local && localAt > remoteAt) { await db.queue(row.store, row.id); continue; } // ours is newer: send it back up
      else if (local && localAt === remoteAt) { await db.setBase(key, row.data); continue; }
      const rec = { ...row.data };
      if (row.store === 'photos') {
        try {
          rec.blob = local?.blob || await api(`/storage/v1/object/authenticated/${BUCKET}/${me}/${row.id}.jpg`, { blob: true }, 120000);
          rec.thumb = local?.thumb || await api(`/storage/v1/object/authenticated/${BUCKET}/${me}/${row.id}_t.jpg`, { blob: true }, 60000).catch(() => null);
        } catch (e) { if (e.status === 400 || e.status === 404) continue; throw e; } // file missing on server: skip this photo
        rec.uploaded = true;
      }
      if (row.store === 'voice') {
        try { rec.blob = local?.blob || await api(`/storage/v1/object/authenticated/${BUCKET}/${audioPath(me, rec)}`, { blob: true }, 120000); }
        catch (e) { if (e.status === 400 || e.status === 404) continue; throw e; }
        rec.uploaded = true;
      }
      await db.put(row.store, rec, { sync: true }); await db.setBase(key, row.data); changed++;
    }
    if (rows.length < 200) break;
  }
  await db.put('settings', { id: cursorKey, at: maxSeen });
  return changed;
}

// ---------- orchestration ----------
let again = false;
export async function syncNow() {
  if (!syncConfigured()) return;
  if (state.running) { again = true; return; }
  state.running = true; // claimed before the first await, so two syncs can't start together
  const a = await getAuth().catch(() => undefined); // undefined = couldn't read it; null = signed out state.user = a?.user?.email || null;
  if (a === undefined) { state.running = false; state.error = 'Could not read the sign-in on this phone. Close and reopen the app.'; emit(); return; }
  if (!a) { state.running = false; emit(); return; }
  if (!navigator.onLine) { state.running = false; state.error = 'Offline: changes are saved on the phone and will upload later'; emit(); return; }
  state.error = null; state.pending = (await db.outbox()).length; emit();
  let changed = 0;
  try {
    let pushErr = null;
    changed = await pull();
    try { await push(); } catch (e) { pushErr = e; }
    changed += await pull().catch(() => 0);
    if (pushErr) throw pushErr;
    await purgeFiles().catch(() => {});
    state.lastSync = new Date().toISOString();
    await db.put('settings', { id: 'lastSync', at: state.lastSync });
  } catch (e) { const m = e.message || String(e); state.error = /^(401|403)|row-level security|42501/.test(m) ? 'This account is not approved for sync, or the sign-in expired. Sign out and in again.' : m; }
  state.running = false; state.pending = (await db.outbox()).length; emit();
  if (changed) window.dispatchEvent(new Event('sync-changed'));
  if (again) { again = false; setTimeout(syncNow, 500); }
}
let t;
export function scheduleSync(ms = 4000) { clearTimeout(t); t = setTimeout(syncNow, ms); }
export async function initSync() {
  if (!syncConfigured()) return;
  // v10 added synced stores (voice, receipts): older versions skipped those rows but moved the cursor on, so pull everything once
  if (!(await db.get('settings', 'resync:v10'))) {
    for (const x of await db.all('settings')) if (x.id.startsWith('syncCursor:')) await db.del('settings', x.id);
    await db.put('settings', { id: 'resync:v10', at: new Date().toISOString() });
  }
  state.lastSync = (await db.get('settings', 'lastSync'))?.at || null;
  setClockSkew((await db.get('settings', 'clockSkew'))?.ms || 0);
  state.user = (await getAuth())?.user?.email || null;
  state.pending = (await db.outbox()).length; emit();
  window.addEventListener('online', () => scheduleSync(500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync(500); });
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 120000);
  scheduleSync(1000);
}

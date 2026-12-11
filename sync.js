// Cloud sync with Supabase (plain fetch, no SDK). The phone stays the primary copy:
// every change is saved locally first and pushed from the outbox when there's signal.
import { db, SYNCED } from './db.js';
import { CONFIG } from './config.js';

const URL_ = CONFIG.supabaseUrl, KEY = CONFIG.supabaseKey, BUCKET = 'ps-photos';
export const syncConfigured = () => !!(URL_ && KEY);
const listeners = new Set();
export const onSyncState = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const state = { running: false, pending: 0, lastSync: null, error: null, user: null };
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
  await setAuth(keep(j)); state.user = j.user?.email; emit();
  await seedOutbox();
  return syncNow();
}
export async function signUp(email, password) {
  const j = await authCall('signup', { email, password });
  if (j.access_token) { await setAuth(keep(j)); state.user = email; await seedOutbox(); return syncNow(); }
  return 'confirm'; // email confirmation needed
}
export async function signOut() { await setAuth(null); state.user = null; emit(); }
async function token() {
  let a = await getAuth(); if (!a) return null;
  if (Date.now() > a.exp - 60000) {
    try { a = keep(await authCall('token?grant_type=refresh_token', { refresh_token: a.refresh })); await setAuth(a); }
    catch (e) { if (/invalid|expired|not found/i.test(e.message)) { await setAuth(null); state.user = null; } throw e; }
  }
  return a;
}
async function api(path, opts = {}) {
  const a = await token(); if (!a) throw new Error('Not signed in');
  const r = await fetch(`${URL_}${path}`, { ...opts, headers: { apikey: KEY, Authorization: `Bearer ${a.access}`, ...(opts.headers || {}) } });
  if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error(`${r.status} ${t.slice(0, 200)}`); }
  return r;
}

// first sign-in on a device: queue everything already on it
async function seedOutbox() {
  const done = await db.get('settings', 'seeded');
  if (done) return;
  for (const s of SYNCED) for (const x of await db.all(s)) await db.queue(s, x.id);
  for (const id of ['rates', 'prefs']) if (await db.get('settings', id)) await db.queue('settings', id);
  await db.put('settings', { id: 'seeded', at: new Date().toISOString() });
}

// ---------- push ----------
const strip = (s, x) => { if (s !== 'photos') return x; const { blob, thumb, ...rest } = x; return rest; };
async function upload(path, blob) {
  await api(`/storage/v1/object/${BUCKET}/${path}`, { method: 'POST', headers: { 'Content-Type': blob.type || 'image/jpeg', 'x-upsert': 'true', 'cache-control': '31536000' }, body: blob });
}
async function push() {
  const a = await getAuth(); const me = a.user.id;
  const items = await db.outbox();
  for (const it of items) {
    let row;
    if (it.deleted) {
      row = { owner: me, store: it.store, id: it.id, property_id: null, data: null, deleted: true };
      if (it.store === 'photos') {
        await api(`/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [`${me}/${it.id}.jpg`, `${me}/${it.id}_t.jpg`] }) }).catch(() => {});
      }
    } else {
      const x = await db.get(it.store, it.id);
      if (!x) { await db.unqueue(it.key, it.at); continue; }
      if (it.store === 'photos' && !x.uploaded && x.blob instanceof Blob) {
        await upload(`${me}/${x.id}.jpg`, x.blob);
        if (x.thumb instanceof Blob) await upload(`${me}/${x.id}_t.jpg`, x.thumb);
        x.uploaded = true; await db.put('photos', x, { sync: true });
      }
      row = { owner: me, store: it.store, id: it.id, property_id: x.propertyId || null, data: strip(it.store, x), deleted: false };
    }
    await api('/rest/v1/ps_records?on_conflict=owner,store,id', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(row) });
    await db.unqueue(it.key, it.at);
    state.pending = Math.max(0, state.pending - 1); emit();
  }
}

// ---------- pull ----------
async function download(path) { return (await api(`/storage/v1/object/authenticated/${BUCKET}/${path}`)).blob(); }
async function pull() {
  const a = await getAuth(); const me = a.user.id;
  const cursor = (await db.get('settings', 'syncCursor'))?.at || '1970-01-01T00:00:00Z';
  const pending = new Set((await db.outbox()).map(o => o.key));
  let last = cursor, changed = 0;
  for (;;) {
    const r = await api(`/rest/v1/ps_records?select=store,id,data,deleted,updated_at&updated_at=gt.${encodeURIComponent(last)}&order=updated_at.asc&limit=200`);
    const rows = await r.json();
    for (const row of rows) {
      last = row.updated_at;
      if (pending.has(row.store + ':' + row.id)) continue; // local edit waiting to go up wins
      if (row.store !== 'settings' && !SYNCED.has(row.store)) continue;
      if (row.deleted) { await db.del(row.store, row.id, { sync: true }); changed++; continue; }
      const local = await db.get(row.store, row.id);
      if (local && (local.updatedAt || '') >= (row.data.updatedAt || '')) continue;
      const rec = { ...row.data };
      if (row.store === 'photos') {
        rec.blob = local?.blob || await download(`${me}/${row.id}.jpg`);
        rec.thumb = local?.thumb || await download(`${me}/${row.id}_t.jpg`).catch(() => null);
        rec.uploaded = true;
      }
      await db.put(row.store, rec, { sync: true }); changed++;
    }
    await db.put('settings', { id: 'syncCursor', at: last });
    if (rows.length < 200) break;
  }
  return changed;
}

// ---------- orchestration ----------
let again = false;
export async function syncNow() {
  if (!syncConfigured()) return;
  if (state.running) { again = true; return; }
  const a = await getAuth(); state.user = a?.user?.email || null;
  if (!a) { emit(); return; }
  if (!navigator.onLine) { state.error = 'Offline: changes are saved on the phone and will upload later'; emit(); return; }
  state.running = true; state.error = null; state.pending = (await db.outbox()).length; emit();
  let changed = 0;
  try {
    await push();
    changed = await pull();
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
  state.lastSync = (await db.get('settings', 'lastSync'))?.at || null;
  state.user = (await getAuth())?.user?.email || null;
  state.pending = (await db.outbox()).length; emit();
  window.addEventListener('online', () => scheduleSync(500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync(500); });
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 120000);
  scheduleSync(1000);
}

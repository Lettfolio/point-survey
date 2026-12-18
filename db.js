// Tiny IndexedDB wrapper. Data is stored on the device first; changes are queued in
// 'outbox' so cloud sync (sync.js) can push them when there is signal.
const DB_NAME = 'point-survey';
const DB_VER = 6;
export const STORES = ['properties', 'rooms', 'photos', 'utilities', 'works', 'snags', 'voice', 'receipts', 'scans', 'settings'];
export const SYNCED = new Set(['properties', 'rooms', 'photos', 'utilities', 'works', 'snags', 'voice', 'receipts']);
const SYNCED_SETTINGS = new Set(['rates', 'prefs']);
let dbp;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VER);
    r.onupgradeneeded = () => {
      const db = r.result;
      for (const s of STORES) {
        if (!db.objectStoreNames.contains(s)) {
          const os = db.createObjectStore(s, { keyPath: 'id' });
          if (s !== 'properties' && s !== 'settings') os.createIndex('propertyId', 'propertyId');
        }
      }
      if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', { keyPath: 'key' });
      // the last copy of each record both this phone and the cloud agreed on, so sync can merge field by field
      if (!db.objectStoreNames.contains('syncbase')) db.createObjectStore('syncbase', { keyPath: 'key' });
    };
    r.onsuccess = () => {
      const db = r.result;
      // another tab/app version wants to upgrade: let it
      db.onversionchange = () => { db.close(); dbp = null; };
      res(db);
    };
    r.onerror = () => { dbp = null; rej(r.error); };
    r.onblocked = () => { dbp = null; rej(new Error('Close other copies of the app and reopen')); };
  });
  return dbp;
}
function tx(stores, mode, fn) {
  return open().then(db => new Promise((res, rej) => {
    const t = db.transaction(stores, mode);
    let out, failed;
    // a failed write is tagged so the app can say "Not saved" instead of failing silently
    const fail = e => { if (failed) return; failed = true; e = e || new Error('The save was cancelled'); if (mode === 'readwrite') try { e.psSave = true; } catch { /* frozen error */ } rej(e); };
    const stop = e => { try { t.abort(); } catch { /* already finished */ } fail(e); };
    try { Promise.resolve(fn(t)).then(v => { out = v; }, stop); } catch (e) { stop(e); }
    t.oncomplete = () => { if (!failed) res(out); };
    t.onerror = e => fail(e?.target?.error || t.error); // the failing request's error: t.error is only set once the transaction aborts
    t.onabort = () => fail(t.error);
  }));
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const queued = (s, id) => SYNCED.has(s) || (s === 'settings' && SYNCED_SETTINGS.has(id));
let onChange = () => {};
// Edit times use the server's clock: sync measures how far this phone's clock is out and sets it here,
// so a phone with a wrong clock can't always win (or always lose) a conflict.
let skew = 0;
export const setClockSkew = ms => { if (Number.isFinite(ms) && Math.abs(ms) < 365 * 864e5) skew = ms; };
export const nowIso = () => new Date(Date.now() + skew).toISOString();
export function setOnChange(fn) { onChange = fn; }
// Records from a backup file or the cloud are checked before they are saved: short code-like fields
// (ids, types, statuses...) are put straight into the page's HTML, so quote and bracket characters are
// stripped from them. A tampered backup can't then run script in the app.
const CODE_KEY = /^(id|key|type|status|stage|floor|priority|prio|phase|s|sev|c|cl|scope|unit|trade|mode|rag|cat|kind|tone|rating|epc)$|Ids?$/;
const ID_KEY = /^id$|Ids?$/, BAD = /[<>"'`\\]/g;
let badId = false;
function clean(o, k) {
  if (typeof o === 'string') {
    if (!k || !CODE_KEY.test(k) || !BAD.test(o)) { BAD.lastIndex = 0; return o; }
    BAD.lastIndex = 0;
    if (ID_KEY.test(k)) badId = true; // never rewrite an id: that could land on another record
    return o.replace(BAD, '');
  }
  if (Array.isArray(o)) return o.map(x => clean(x, k));
  if (o && typeof o === 'object' && !(o instanceof Blob)) { for (const kk of Object.keys(o)) o[kk] = clean(o[kk], kk); }
  return o;
}
export const db = {
  get: (s, id) => tx([s], 'readonly', t => req(t.objectStore(s).get(id))),
  all: (s) => tx([s], 'readonly', t => req(t.objectStore(s).getAll())),
  byProp: (s, pid) => tx([s], 'readonly', t => req(t.objectStore(s).index('propertyId').getAll(pid))),
  count: (s, pid) => tx([s], 'readonly', t => req(pid ? t.objectStore(s).index('propertyId').count(pid) : t.objectStore(s).count())),
  // opts.sync = true when the change came from the cloud (don't queue it again)
  put: async (s, obj, opts = {}) => {
    if (opts.sync || opts.keepStamp) { badId = false; clean(obj); if (badId) { console.warn('Skipped a record with an invalid id', s); return; } }
    if ((opts.sync || opts.keepStamp) && s !== 'settings' && typeof obj.created !== 'string') obj.created = typeof obj.updatedAt === 'string' && !Number.isNaN(Date.parse(obj.updatedAt)) ? obj.updatedAt : nowIso(); // lists sort by it
    const q = !opts.sync && queued(s, obj.id);
    if (q && !(opts.keepStamp && obj.updatedAt)) obj.updatedAt = nowIso();
    await tx(q ? [s, 'outbox'] : [s], 'readwrite', t => {
      t.objectStore(s).put(obj);
      if (q) t.objectStore('outbox').put({ key: s + ':' + obj.id, store: s, id: obj.id, deleted: false, at: obj.updatedAt });
    });
    if (q) onChange();
  },
  del: async (s, id, opts = {}) => {
    const q = !opts.sync && queued(s, id);
    await tx(q ? [s, 'outbox'] : [s], 'readwrite', async t => {
      // the last copy goes up with the delete, so anything deleted by mistake can still be recovered from the cloud
      const cur = q ? await req(t.objectStore(s).get(id)) : null;
      t.objectStore(s).delete(id);
      if (q) { const { blob, thumb, uploaded, ...last } = cur || {}; t.objectStore('outbox').put({ key: s + ':' + id, store: s, id, deleted: true, at: nowIso(), last: cur ? last : null }); }
    });
    if (q) onChange();
  },
  // change a few fields without stamping or queueing (re-reads inside the transaction so concurrent edits survive)
  patch: (s, id, fields) => tx([s], 'readwrite', async t => { const os = t.objectStore(s); const cur = await req(os.get(id)); if (cur) os.put({ ...cur, ...fields }); }),
  dropQueued: (key) => tx(['outbox'], 'readwrite', t => req(t.objectStore('outbox').delete(key))),
  clear: (s) => tx([s], 'readwrite', t => req(t.objectStore(s).clear())),
  pending: (key) => tx(['outbox'], 'readonly', t => req(t.objectStore('outbox').get(key))),
  outbox: () => tx(['outbox'], 'readonly', t => req(t.objectStore('outbox').getAll())),
  unqueue: (key, at) => tx(['outbox'], 'readwrite', async t => {
    const os = t.objectStore('outbox'); const cur = await req(os.get(key));
    if (cur && cur.at === at) os.delete(key); // only if not changed again meanwhile
  }),
  base: (key) => tx(['syncbase'], 'readonly', t => req(t.objectStore('syncbase').get(key))).then(x => x?.data),
  setBase: (key, data) => tx(['syncbase'], 'readwrite', t => req(t.objectStore('syncbase').put({ key, data: JSON.parse(JSON.stringify(data)) }))),
  dropBase: (key) => tx(['syncbase'], 'readwrite', t => req(t.objectStore('syncbase').delete(key))),
  queue: (s, id) => tx(['outbox'], 'readwrite', t => req(t.objectStore('outbox').put({ key: s + ':' + id, store: s, id, deleted: false, at: nowIso() }))),
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

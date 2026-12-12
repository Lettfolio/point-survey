// Tiny IndexedDB wrapper. Data is stored on the device first; changes are queued in
// 'outbox' so cloud sync (sync.js) can push them when there is signal.
const DB_NAME = 'point-survey';
const DB_VER = 5;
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
    let out;
    Promise.resolve(fn(t)).then(v => { out = v; });
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const queued = (s, id) => SYNCED.has(s) || (s === 'settings' && SYNCED_SETTINGS.has(id));
let onChange = () => {};
export function setOnChange(fn) { onChange = fn; }
export const db = {
  get: (s, id) => tx([s], 'readonly', t => req(t.objectStore(s).get(id))),
  all: (s) => tx([s], 'readonly', t => req(t.objectStore(s).getAll())),
  byProp: (s, pid) => tx([s], 'readonly', t => req(t.objectStore(s).index('propertyId').getAll(pid))),
  count: (s, pid) => tx([s], 'readonly', t => req(pid ? t.objectStore(s).index('propertyId').count(pid) : t.objectStore(s).count())),
  // opts.sync = true when the change came from the cloud (don't queue it again)
  put: async (s, obj, opts = {}) => {
    const q = !opts.sync && queued(s, obj.id);
    if (q && !(opts.keepStamp && obj.updatedAt)) obj.updatedAt = new Date().toISOString();
    await tx(q ? [s, 'outbox'] : [s], 'readwrite', t => {
      t.objectStore(s).put(obj);
      if (q) t.objectStore('outbox').put({ key: s + ':' + obj.id, store: s, id: obj.id, deleted: false, at: obj.updatedAt });
    });
    if (q) onChange();
  },
  del: async (s, id, opts = {}) => {
    const q = !opts.sync && queued(s, id);
    await tx(q ? [s, 'outbox'] : [s], 'readwrite', t => {
      t.objectStore(s).delete(id);
      if (q) t.objectStore('outbox').put({ key: s + ':' + id, store: s, id, deleted: true, at: new Date().toISOString() });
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
  queue: (s, id) => tx(['outbox'], 'readwrite', t => req(t.objectStore('outbox').put({ key: s + ':' + id, store: s, id, deleted: false, at: new Date().toISOString() }))),
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

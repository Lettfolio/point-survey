// Tiny IndexedDB wrapper. All data stays on the device.
const DB_NAME = 'point-survey';
const DB_VER = 1;
export const STORES = ['properties', 'rooms', 'photos', 'utilities', 'works', 'settings'];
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
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
function tx(store, mode, fn) {
  return open().then(db => new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const os = t.objectStore(store);
    let out;
    Promise.resolve(fn(os)).then(v => { out = v; });
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
export const db = {
  get: (s, id) => tx(s, 'readonly', os => req(os.get(id))),
  all: (s) => tx(s, 'readonly', os => req(os.getAll())),
  byProp: (s, pid) => tx(s, 'readonly', os => req(os.index('propertyId').getAll(pid))),
  put: (s, obj) => tx(s, 'readwrite', os => req(os.put(obj))),
  del: (s, id) => tx(s, 'readwrite', os => req(os.delete(id))),
  clear: (s) => tx(s, 'readwrite', os => req(os.clear())),
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

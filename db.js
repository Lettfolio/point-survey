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
  const mine = dbp = new Promise((res, rej) => {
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
      const drop = () => { if (dbp === mine) dbp = null; }; // the next read or write opens a fresh connection
      // another tab/app version wants to upgrade: let it
      db.onversionchange = () => { db.close(); drop(); };
      db.onclose = drop; // the phone dropped the connection (iOS can, while the app is in the background)
      res(db);
    };
    r.onerror = () => { dbp = null; rej(r.error); };
    r.onblocked = () => { dbp = null; rej(new Error('Close other copies of the app and reopen')); };
  });
  return dbp;
}
// A connection the phone has dropped. Nothing in that transaction was saved, so it can safely run again.
const connLost = e => e?.name === 'InvalidStateError' || /connection.*(lost|clos)/i.test(e?.message || '');
async function tx(stores, mode, fn, retried) {
  const conn = open();
  try { return await run(await conn, stores, mode, fn); }
  catch (e) {
    if (dbp === conn && (connLost(e) || e?.name === 'VersionError')) { dbp = null; conn.then(d => d.close(), () => {}); }
    if (!retried && connLost(e)) return tx(stores, mode, fn, true);
    // a failed write is tagged so the app can say "Not saved" instead of failing silently
    const err = e || new Error('The save was cancelled');
    if (mode === 'readwrite') try { err.psSave = true; } catch { /* frozen error */ }
    throw err;
  }
}
function run(db, stores, mode, fn) {
  return new Promise((res, rej) => {
    const t = db.transaction(stores, mode);
    let out, failed;
    const fail = e => { if (failed) return; failed = true; rej(e); };
    const stop = e => { try { t.abort(); } catch { /* already finished */ } fail(e); };
    try { Promise.resolve(fn(t)).then(v => { out = v; }, stop); } catch (e) { stop(e); }
    t.oncomplete = () => { if (!failed) res(out); };
    t.onerror = e => fail(e?.target?.error || t.error); // the failing request's error: t.error is only set once the transaction aborts
    t.onabort = () => fail(t.error);
  });
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
// Writes a record that can hold files (photos, voice notes, scans). WebKit (every iPhone) can lose a file when its record is written back with the
// Blob it was read with, even to change one flag: it can't be read again, sometimes not after a restart either. So every file goes in as a fresh copy
// in memory. fn(t, own) saves own(record, stored copy). Reading a file ends a transaction, so when one has no copy yet nothing is saved, it is read, and
// the step runs again: fn must be safe to run twice
// skip: a list. A record whose file can't be read is then passed over, and its id goes on the list, so it doesn't cost the others in the same step (v59, round 2)
const FILE_PARTS = ['blob', 'thumb'], NEED = new Error('Files to read first'), LOST = {};
const copy = async b => new Blob([await b.arrayBuffer()], { type: b.type });
// can this file still be read? The first byte is enough: an unreadable one fails there
export const readable = async b => { try { return b instanceof Blob && (!b.size || (await b.slice(0, 1).arrayBuffer()).byteLength === 1); } catch { return false; } };
async function txFiles(stores, fn, first, skip) {
  const mem = new Map();
  for (const k of FILE_PARTS) if (first?.[k] instanceof Blob) mem.set(first[k], await copy(first[k]).catch(unread));
  for (let n = 0; ; n++) {
    const need = new Map();
    const own = (obj, cur) => {
      const out = { ...obj }; let lost = false;
      for (const k of FILE_PARTS) if (obj[k] instanceof Blob) {
        const b = obj[k], key = cur && cur[k] === b ? [obj.id, k, b.size, b.type, cur.updatedAt].join('|') : b, m = mem.get(key); // the stored file is a new object each time it is read
        if (!m) need.set(key, b); else if (m === LOST) lost = true; else out[k] = m;
      }
      if (lost && !skip.includes(obj.id)) skip.push(obj.id);
      return need.size || lost ? null : out;
    };
    try { return await tx(stores, 'readwrite', async t => { const out = await fn(t, own); if (need.size) throw NEED; return out; }); }
    catch (e) { if (e !== NEED) throw e; }
    if (n > 20) unread(new Error('It kept changing')); // something else never stops writing it: say so rather than go round for good
    for (const [key, b] of need) { const c = await copy(b).catch(e => n < 3 ? null : skip ? LOST : unread(e)); if (c) mem.set(key, c); } // rewritten meanwhile: read the new one
  }
}
const unread = e => { throw Object.assign(new Error("This photo or recording can't be read just now, so nothing was changed. Close the app, open it again, then try again."), { psSave: true, unread: true, cause: e }); };
const queued = (s, id) => SYNCED.has(s) || (s === 'settings' && SYNCED_SETTINGS.has(id));
let onChange = () => {};
// Edit times use the server's clock: sync measures how far this phone's clock is out and sets it here,
// so a phone with a wrong clock can't always win (or always lose) a conflict.
let skew = 0;
export const setClockSkew = ms => { if (Number.isFinite(ms)) skew = ms; };
export const nowIso = () => new Date(Date.now() + skew).toISOString();
// a time that can be true: not garbage, and not in the future (an hour's grace). A record stamped 2099 would otherwise win every conflict, deletes included
export const sane = t => typeof t === 'string' && Date.parse(t) <= Date.parse(nowIso()) + 36e5;
// nothing the app makes goes more than about ten levels down; a record that goes on for thousands would exhaust the phone's memory
export const tooDeep = (o, n = 40) => !!o && typeof o === 'object' && !(o instanceof Blob) && (n < 0 || Object.values(o).some(v => tooDeep(v, n - 1)));
export function setOnChange(fn) { onChange = fn; }
// The account the sync running in this window is for. What it saves goes in only while that account is still signed in on this phone, checked in the
// same step as the save: another window may have erased the phone or signed in as somebody else since
let owner = null;
export const setOwner = id => { owner = id; };
const SYNC_NOTE = /^(syncCursor:|fileRetry$|fileTrash$|fileUnsent$|lastSync$|links$|signs$)/;
const still = async (t, me) => { if (me && (await req(t.objectStore('settings').get('auth')))?.value?.user?.id !== me) throw new Error('Sync stopped'); };
const withSet = (me, l) => me && !l.includes('settings') ? [...l, 'settings'] : l;
// Records from a backup file or the cloud are checked before they are saved: short code-like fields
// (ids, types, statuses...) are put straight into the page's HTML, so quote and bracket characters are
// stripped from them. A tampered backup can't then run script in the app.
const CODE_KEY = /^(id|key|type|status|stage|floor|priority|prio|phase|s|sev|c|cl|scope|unit|trade|mode|rag|cat|kind|tone|rating|epc)$|Ids?$/;
const ID_KEY = /^id$|Ids?$/, BAD = /[<>"'`\\]/g;
// Every id the app makes is uid(), a fixed word ('rates') or property:utility. Ids go into storage addresses, so nothing else gets in
const SAFE_ID = { test: v => /^[\w:-]{1,100}$/.test(v) && !(v in {}) }; // nor a name every object already has, such as __proto__ or constructor
export const AUDIO_EXT = ['m4a', 'webm', 'ogg']; // what the app records in
export const onPlan = v => v != null && v !== '' && Math.abs(+v) <= 200; // a sane place on the floor plan, in metres. Anything else counts as not placed
const MAX_TEXT = 200000, MAX_LINE = 300; // far past anything typed or dictated; a line without end can hang the screen that draws it
// The parts of a property every screen counts on being a list, or a set of fields. One that is something else would stop the screen, Home included
const LISTS = ['builders', 'payments', 'defects', 'offers', 'comps', 'pastTen', 'scenarios', 'seals', 'talks'], SETS = ['tenancy', 'refi', 'compliance', 'checks', 'deal', 'contract', 'oldContracts', 'owedTo', 'inv', 'purchase'], isSet = v => v && typeof v === 'object' && !Array.isArray(v);
// v59 (round 2): whose contract p.contract is. It says so itself (builderId) once saved on v59. One that doesn't: a stage or the retention paid to another builder
// says it was theirs. Otherwise the builder chosen now
export function contractWho(p) {
  const c = p?.contract; if (!isSet(c)) return p?.contractor || '';
  if (c.builderId) return c.builderId;
  const ids = new Set([...(Array.isArray(c.stages) ? c.stages : []).map(s => s?.payId), c.retPayId].filter(Boolean)), all = (Array.isArray(p.payments) ? p.payments : []).filter(x => x?.builderId);
  const tied = all.filter(x => ids.has(x.id)).sort((a, b) => String(a.date).localeCompare(String(b.date))), other = tied.find(x => x.builderId !== p.contractor);
  if (other) return other.builderId;
  const gone = p.contractor ? [] : [...new Set(all.map(x => x.builderId))]; // the builder was taken off the list on an older version
  return p.contractor || (gone.length === 1 ? gone[0] : '');
}
// v60: a builder chosen again. mine: the contract they left, with leftDone, how far each line was then. done: how far each line is now. What others did meanwhile goes in
// doneBefore (100: they did nothing on it and it is finished, so it is out of their price) or in doneAway ({ n: the points others did, at: how far it was when they came back })
// v61 (engineering M1): with no leftDone (both phones changed builder at once, and the sync kept this contract without it) nobody can say what was done meanwhile and by whom. Nothing is taken
// off their price. The lines done by now go in whoseDone, and Builders asks for them to be checked
export function backAgain(mine, done) {
  if (!isSet(mine.leftDone)) { const { leftDone, builderName, ...c } = mine, L = Object.entries(done || {}).filter(([w, v]) => !(w in {}) && +v > 0 && !(+c.doneBefore?.[w] >= 100)).map(([w]) => w); return { ...c, ...(L.length ? { whoseDone: L } : {}) }; }
  const { leftDone, builderName, ...c } = mine, before = { ...(c.doneBefore || {}) }, away = { ...(c.doneAway || {}) }, n = v => +v || 0;
  for (const [w, v] of Object.entries(done || {})) { const had = n(leftDone?.[w]); if (w in {} || !(n(v) > had)) continue;
    if (n(v) >= 100 && had <= n(before[w]) + n(away[w]?.n)) { before[w] = 100; delete away[w]; }
    else away[w] = { n: n(away[w]?.n) + n(v) - Math.max(had, n(before[w])), at: n(v) }; }
  delete c.doneBefore; delete c.doneAway;
  return { ...c, ...(Object.keys(before).length ? { doneBefore: before } : {}), ...(Object.keys(away).length ? { doneAway: away } : {}) };
}
function shape(p) {
  const list = (o, k, need) => { if (!Array.isArray(o[k])) { if (o[k] != null || need && k in o) delete o[k]; } else if (o[k].some(x => !isSet(x))) o[k] = o[k].filter(isSet); };
  for (const k of LISTS) list(p, k);
  for (const k of SETS) if (p[k] != null && !isSet(p[k])) delete p[k];
  for (const k of ['compliance', 'checks']) for (const [n, v] of Object.entries(p[k] || {})) if (!isSet(v)) delete p[k][n]; // v59: an empty (null) entry too: it stopped Overview opening
  if (p.purchase) { for (const k of ['contacts', 'before', 'qs']) list(p.purchase, k, true); if ('ms' in p.purchase && !isSet(p.purchase.ms)) delete p.purchase.ms; }
  for (const [k, c] of Object.entries(p.oldContracts || {})) if (!isSet(c)) delete p.oldContracts[k];
  for (const c of [p.contract, ...Object.values(p.oldContracts || {})]) if (c) { for (const k of ['variations', 'stages', 'valuations']) list(c, k); if (c.whoseDone != null) { if (Array.isArray(c.whoseDone)) c.whoseDone = c.whoseDone.filter(x => typeof x === 'string'); else delete c.whoseDone; } if (c.priced != null && !isSet(c.priced)) delete c.priced; for (const k of ['doneBefore', 'leftDone', 'doneAway']) if (c[k] != null && !isSet(c[k])) delete c[k]; for (const [k, x] of Object.entries(c.doneAway || {})) if (!isSet(x)) delete c.doneAway[k]; }
  for (const b of p.builders || []) if (b.priced != null && !isSet(b.priced)) delete b.priced;
  for (const [k, x] of Object.entries(p.owedTo || {})) if (!isSet(x)) delete p.owedTo[k];
  for (const x of p.scenarios || []) if (x.deal != null && !isSet(x.deal)) delete x.deal;
  if (p.tenancy?.docs != null && !isSet(p.tenancy.docs)) delete p.tenancy.docs; if (p.tenancy) list(p.tenancy, 'also');
  for (const t of p.pastTen || []) {
    for (const k of ['inv', 'snap', 'docs']) if (t[k] != null && !isSet(t[k])) delete t[k]; list(t, 'also');
    if (t.snap) { for (const k of ['rooms', 'utils', 'photos']) list(t.snap, k); for (const k of ['who', 'compliance']) if (t.snap[k] != null && !isSet(t.snap[k])) delete t.snap[k]; }
  }
  for (const i of [p.inv, ...(p.pastTen || []).map(t => t.inv)]) if (i) {
    if ('rooms' in i && !isSet(i.rooms)) i.rooms = {}; for (const k of Object.keys(i.rooms || {})) list(i.rooms, k, true);
    list(i, 'corr'); list(i, 'lockAlt'); if (i.lock != null && !isSet(i.lock)) delete i.lock;
    for (const L of [i.lock, ...(i.lockAlt || [])]) if (L) { for (const k of ['rooms', 'photos']) { list(L, k); L[k] ||= []; } for (const r of L.rooms) { list(r, 'items'); r.items ||= []; } list(L, 'signs'); if (L.docs != null && !isSet(L.docs)) delete L.docs; }
    if (i.out != null && !isSet(i.out)) delete i.out;
    if (i.out) { if (!isSet(i.out.items)) i.out.items = {}; for (const [n, v] of Object.entries(i.out.items)) if (!isSet(v)) delete i.out.items[n]; list(i.out, 'signs'); list(i.out, 'recAlt'); if (i.out.rec != null && !isSet(i.out.rec)) delete i.out.rec; for (const R of [i.out.rec, ...(i.out.recAlt || [])]) if (R) { list(R, 'photos'); R.photos ||= []; } }
  }
  for (const k of ['address', 'postcode', 'agent']) if (p[k] != null && typeof p[k] !== 'string') p[k] = String(typeof p[k] === 'number' ? p[k] : ''); else if (p[k]?.length > MAX_LINE) p[k] = p[k].slice(0, MAX_LINE);
}
let badId = false;
function clean(o, k) {
  if (k === 'px' || k === 'py') return onPlan(o) ? +o : null;
  if (typeof o === 'string') {
    if (k && o && ID_KEY.test(k) && !SAFE_ID.test(o)) badId = true; // never rewrite an id: that could land on another record
    if (k && CODE_KEY.test(k) && o in {}) return ''; // it would be looked up in a list and found
    if (!k || !CODE_KEY.test(k) || !BAD.test(o)) { BAD.lastIndex = 0; return o.length > MAX_TEXT && !/^data:/.test(o) ? o.slice(0, MAX_TEXT) : o; }
    BAD.lastIndex = 0;
    return o.replace(BAD, '');
  }
  if (Array.isArray(o)) return o.map(x => clean(x, k));
  if (o && typeof o === 'object' && !(o instanceof Blob)) { for (const kk of Object.keys(o)) if (kk in {}) delete o[kk]; else o[kk] = clean(o[kk], kk); }
  return o;
}
// v61: a right to rent row made from a tenant's name has an id made from the name too. One with an accent (José) isn't a safe id, and the other phone refused the whole house for it.
// Every phone works out the same safe one, for new rows and for rows saved before
export const nameId = key => 'n-' + String(key).replace(/ /g, '-').replace(/[^\w-]/gu, c => '_' + c.codePointAt(0).toString(16)).slice(0, 98);
export function mendRows(p) { for (const t of [p?.tenancy, ...(Array.isArray(p?.pastTen) ? p.pastTen : [])]) { const L = Array.isArray(t?.rtrs) ? t.rtrs : [], old = new Set();
  for (const x of L) if (typeof x?.id === 'string' && x.id.startsWith('n-') && !SAFE_ID.test(x.id)) { x.id = nameId(x.id.slice(2)); old.add(x); }
  const by = new Map(); for (const x of L) if (typeof x?.id === 'string' && x.id.startsWith('n-')) by.set(x.id, [...(by.get(x.id) || []), x]);
  for (const same of by.values()) if (same.length > 1) foldRows(t, same.sort((a, b) => old.has(a) - old.has(b))); } }
// An older phone's merge can keep one tenant's row twice, under the old id and the safe one. They are put together: the row that had the safe id stands and takes what only the other has.
// Where both have something different, the other's is listed on the tenancy (t.also) until somebody has read it
function foldRows(t, [main, ...rest]) {
  const none = v => v === undefined || v === null || v === '';
  for (const x of rest) for (const [k, v] of Object.entries(x)) { if (k === 'id' || k in {} || none(v) || main[k] === v) continue; if (none(main[k])) { main[k] = v; continue; }
    const path = `rtrs.${main.id}.${k}`, y = { id: alsoId(path, String(v)), k: path, v: String(v) }, L = Array.isArray(t.also) ? t.also : []; if (!L.some(z => z?.id === y.id)) t.also = [...L, y]; }
  t.rtrs = t.rtrs.filter(x => !rest.includes(x));
}
export const alsoId = (k, v) => { let h = 5381, g = 52711; for (const c of k + '\n' + v) { h = Math.imul(h, 33) ^ c.codePointAt(0); g = Math.imul(g, 31) + c.codePointAt(0) | 0; } return 'a' + (h >>> 0).toString(36) + (g >>> 0).toString(36); };
// A record from a backup or the cloud: tidy it, or refuse it if its id (or a voice note's file type) isn't safe
function tidy(s, obj, cloud) {
  if (tooDeep(obj)) return false; if (s === 'properties') mendRows(obj);
  badId = false; clean(obj); if (badId || typeof obj.id !== 'string' || !obj.id || (s === 'voice' && obj.ext != null && !AUDIO_EXT.includes(obj.ext))) { console.warn('Skipped a record with an invalid id', s); return false; }
  if (s === 'properties') { shape(obj); delete obj.deleted; } // nothing here sets deleted, and it would hide the property for good
  if (!cloud && obj.updatedAt != null && !sane(obj.updatedAt)) obj.updatedAt = nowIso();
  if (s !== 'settings' && typeof obj.created !== 'string') obj.created = typeof obj.updatedAt === 'string' && !Number.isNaN(Date.parse(obj.updatedAt)) ? obj.updatedAt : nowIso(); // lists sort by it
  return true;
}
// Inside a transaction: save or delete one record and put it in the upload queue
const putIn = (t, s, obj, at) => { if (!obj) return; t.objectStore(s).put(obj); if (at) t.objectStore('outbox').put({ key: s + ':' + obj.id, store: s, id: obj.id, deleted: false, at }); };
// The last copy of a deleted property is kept for recovery, so the people in it come out first: the tenancy, past tenancies, the
// inventories, the agent, the access note, builders' phone and email, and the contacts on the Purchase tab. Undo has its own full copy, and so does a phone that edited the property after the delete
export function noPeople(p) {
  const { tenancy, pastTen, inv, agent, access, brief, talks, ...rest } = p; // brief (v63): the house summary can name a builder. talks (v70): what was said on a viewing can name anybody
  if (rest.purchase?.contacts) { const { contacts, ...b } = rest.purchase; rest.purchase = b; }
  if (Array.isArray(rest.builders)) rest.builders = rest.builders.filter(b => b && typeof b === 'object').map(({ contact, ...b }) => b);
  return rest;
}
async function delIn(t, s, id, q, at, more) {
  // the last copy goes up with the delete, so anything deleted by mistake can still be recovered from the cloud
  const cur = q ? await req(t.objectStore(s).get(id)) : null;
  t.objectStore(s).delete(id);
  if (q) { const { blob, thumb, uploaded, ...last } = cur || {}; t.objectStore('outbox').put({ key: s + ':' + id, store: s, id, deleted: true, at, last: cur ? s === 'properties' ? noPeople(last) : last : null, ...more }); }
}
export const db = {
  get: (s, id) => tx([s], 'readonly', t => req(t.objectStore(s).get(id))),
  // a record with its files copied into memory: what Undo and a backup hold on to. A Blob read earlier can go dead as soon as its record is saved again or deleted
  // (WebKit, every iPhone), so the record is read here, now, and again if its file has just gone. ok: false when the file itself can't be read. null: no such record
  fresh: async (s, id) => { for (let n = 0; ; n++) {
    const x = await db.get(s, id), bad = []; if (!x) return null;
    for (const k of FILE_PARTS) if (x[k] instanceof Blob) { try { x[k] = await copy(x[k]); } catch { bad.push(k); } }
    if (bad.length && n < 3) { await new Promise(r => setTimeout(r, 40 * n)); continue; }
    if (bad.includes('thumb')) x.thumb = null;
    return { rec: x, ok: !bad.includes('blob') };
  } },
  ids: (s, pid) => tx([s], 'readonly', t => req(pid ? t.objectStore(s).index('propertyId').getAllKeys(pid) : t.objectStore(s).getAllKeys())),
  all: (s) => tx([s], 'readonly', t => req(t.objectStore(s).getAll())),
  byProp: (s, pid) => tx([s], 'readonly', t => req(t.objectStore(s).index('propertyId').getAll(pid))),
  // a property's cover photo: the first viewing photo with a thumbnail, else the first with one. Reads only as far as it has to (v55)
  cover: (pid) => tx(['photos'], 'readonly', t => new Promise((res, rej) => { let any = null; const r = t.objectStore('photos').index('propertyId').openCursor(IDBKeyRange.only(pid));
    r.onsuccess = () => { const c = r.result; if (!c) return res(any); const x = c.value; if (x.thumb) { if (x.stage === 'viewing') return res(x); any ||= x; } c.continue(); }; r.onerror = () => rej(r.error); })),
  count: (s, pid) => tx([s], 'readonly', t => req(pid ? t.objectStore(s).index('propertyId').count(pid) : t.objectStore(s).count())),
  // opts.sync = true when the change came from the cloud (don't queue it again); keepStamp = it keeps its own edit time;
  // restore = from a backup that replaces what's here, so it counts as an edit made now
  put: async (s, obj, opts = {}) => {
    if ((opts.sync || opts.keepStamp || opts.restore) && !tidy(s, obj, opts.sync)) return;
    const me = opts.sync || opts.guard || s === 'settings' && SYNC_NOTE.test(obj.id) ? owner : null;
    const mine = queued(s, obj.id), q = !opts.sync && mine, now = nowIso();
    if (q && !(opts.keepStamp && obj.updatedAt)) obj.updatedAt = now;
    const done = await txFiles(withSet(me, mine ? [s, 'outbox'] : [s]), async (t, own) => {
      await still(t, me);
      if (mine && opts.sync && await req(t.objectStore('outbox').get(s + ':' + obj.id))) return false; // edited here a moment ago: never write over that
      putIn(t, s, own(obj), q && now); return true; // queued with the time it was put back, so an older delete can't win over it
    }, obj);
    if (q) onChange();
    return done;
  },
  // read, change and save in one step, so nothing can land in between. fn gets the stored copy and returns the new one
  // (nothing = leave it alone). opts.outside = it holds data from the cloud
  update: async (s, id, fn, opts = {}) => {
    const q = queued(s, id), now = nowIso(), me = opts.outside ? owner : null;
    const out = await txFiles(withSet(me, q ? [s, 'outbox'] : [s]), async (t, own) => { await still(t, me); const cur = await req(t.objectStore(s).get(id)), was = cur && { ...cur }, obj = fn(cur); if (!obj || opts.outside && !tidy(s, obj, true)) return; if (q) obj.updatedAt = now; putIn(t, s, own(obj, was), q && now); return obj; });
    if (q) onChange();
    return out;
  },
  del: async (s, id, opts = {}) => {
    const q = !opts.sync && queued(s, id), me = opts.sync || opts.with ? owner : null; // both only come from a sync
    await tx(withSet(me, q ? [s, 'outbox'] : [s]), 'readwrite', async t => { await still(t, me); await delIn(t, s, id, q, nowIso(), opts.with ? { with: opts.with } : {}); });
    if (q) onChange();
  },
  // several saves and deletes that belong together: either all of them happen or none do. Lists of [store, record] and
  // [store, id]; [store, record, fn] changes the stored copy of that record instead (fn returning nothing leaves it alone)
  // skip: true passes over a record whose file can't be read, in place of saving nothing. Returns the ids passed over
  batch: async (puts, dels = [], { skip = false } = {}) => {
    const now = nowIso(), lost = [];
    await txFiles([...new Set([...puts, ...dels].map(x => x[0])), 'outbox'], async (t, own) => {
      for (const [s, rec, fn] of puts) { const cur = fn && await req(t.objectStore(s).get(rec.id)), was = cur && { ...cur }, obj = fn ? fn(cur) : rec; if (!obj) continue; const q = queued(s, obj.id); if (q) obj.updatedAt = now; putIn(t, s, own(obj, was), q && now); }
      for (const [s, id] of dels) await delIn(t, s, id, queued(s, id), now);
    }, null, skip && lost);
    onChange(); return lost;
  },
  // a property and everything in it. The parts are marked as going with it, so if it comes back they do too.
  // hold: how long (ms) the delete stays on this phone before it may upload, as Undo is still on offer
  delProp: async (pid, hold) => {
    const parts = STORES.filter(s => s !== 'properties' && s !== 'settings'), now = nowIso();
    await tx([...parts, 'properties', 'outbox'], 'readwrite', async t => {
      for (const s of parts) for (const id of await req(t.objectStore(s).index('propertyId').getAllKeys(pid))) await delIn(t, s, id, queued(s, id), now, { with: pid });
      await delIn(t, 'properties', pid, true, now, hold ? { hold: Date.now() + hold } : {});
    });
    onChange();
  },
  // change a few fields without stamping or queueing (re-reads inside the transaction so concurrent edits survive)
  // opts.guard = from a sync, for the account it began under
  patch: (s, id, fields, opts = {}) => txFiles(withSet(opts.guard && owner, [s]), async (t, own) => { await still(t, opts.guard && owner); const cur = await req(t.objectStore(s).get(id)); if (cur) putIn(t, s, own({ ...cur, ...fields }, cur)); }),
  dropQueued: (key) => tx(['outbox'], 'readwrite', t => req(t.objectStore('outbox').delete(key))),
  clear: (s) => tx([s], 'readwrite', t => req(t.objectStore(s).clear())),
  pending: (key) => tx(['outbox'], 'readonly', t => req(t.objectStore('outbox').get(key))),
  outbox: () => tx(['outbox'], 'readonly', t => req(t.objectStore('outbox').getAll())),
  unqueue: (key, at) => tx(['outbox'], 'readwrite', async t => {
    const os = t.objectStore('outbox'); const cur = await req(os.get(key));
    if (cur && cur.at === at) os.delete(key); // only if not changed again meanwhile
  }),
  // { data, at }: the last copy agreed with the cloud and the cloud's own time for it (its version). data is null once deleted there
  base: (key) => tx(['syncbase'], 'readonly', t => req(t.objectStore('syncbase').get(key))),
  setBase: (key, data, at, me = owner) => tx(withSet(me, ['syncbase']), 'readwrite', async t => { await still(t, me); return req(t.objectStore('syncbase').put({ key, at, data: data ? JSON.parse(JSON.stringify(data)) : null })); }),
  dropBase: (key) => tx(['syncbase'], 'readwrite', t => req(t.objectStore('syncbase').delete(key))),
  queue: (s, id, me = owner) => tx(withSet(me, ['outbox']), 'readwrite', async t => { await still(t, me); return req(t.objectStore('outbox').put({ key: s + ':' + id, store: s, id, deleted: false, at: nowIso() })); }),
  // Forget the last account's cloud but keep the data: as far as the next account goes, nothing here has been uploaded
  unlink: async () => {
    // the files first, one at a time: stopped part way, they only go up once more. v60: one that can't be read keeps its mark, as the record can't be saved without its file:
    // it is listed (fileUnsent), so a sync knows the next account's cloud hasn't got it and sends it once it can be read
    const unsent = new Set((await tx(['settings'], 'readonly', t => req(t.objectStore('settings').get('fileUnsent'))))?.items || []);
    for (const s of ['photos', 'voice']) for (const id of await tx([s], 'readonly', t => req(t.objectStore(s).getAllKeys())))
      await txFiles([s], async (t, own) => { const cur = await req(t.objectStore(s).get(id)); if (!cur?.uploaded) return; const { uploaded, ...x } = cur; putIn(t, s, own(x, cur)); }).catch(() => { unsent.add(s + ':' + id); }); // whatever the reason, it doesn't stop the rest (v61: nor the list being saved). A database that has gone fails in the step below
    await tx(['settings', 'outbox', 'syncbase'], 'readwrite', async t => {
      for (const s of ['outbox', 'syncbase']) t.objectStore(s).clear();
      for (const id of await req(t.objectStore('settings').getAllKeys())) if (/^(seeded|syncCursor):|^(fileTrash|fileRetry|lastSync|links|signs)$/.test(id)) t.objectStore('settings').delete(id);
      if (unsent.size) t.objectStore('settings').put({ id: 'fileUnsent', items: [...unsent] });
    });
  },
  // has this account's cloud got the file? A mark left from another account doesn't count (unlink)
  sent: async (s, x) => !!x?.uploaded && !(await db.get('settings', 'fileUnsent'))?.items?.includes(s + ':' + x.id),
  // empty this phone (someone else is signing in, or it is being passed on). Only markers about the app itself stay
  wipe: () => tx([...STORES, 'outbox', 'syncbase'], 'readwrite', async t => {
    const keep = (await req(t.objectStore('settings').getAll())).filter(x => /^resync:|^clockSkew$/.test(x.id));
    for (const s of [...STORES, 'outbox', 'syncbase']) t.objectStore(s).clear();
    for (const x of keep) t.objectStore('settings').put(x);
  }),
  // how many records are on this phone, markers about the app aside: 0 after a wipe that worked
  left: () => tx([...STORES, 'outbox', 'syncbase'], 'readonly', async t => {
    let n = 0; for (const s of [...STORES, 'outbox', 'syncbase']) n += (await req(t.objectStore(s).getAllKeys())).filter(k => s !== 'settings' || !/^resync:|^clockSkew$/.test(k)).length;
    return n;
  }),
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

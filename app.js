import { db, onPlan, uid, setOnChange, STORES, nowIso } from './db.js';
import { syncConfigured, onSyncState, state as syncState, signIn, signOut, syncNow, scheduleSync, stopSync, resumeSync, initSync, merge3, same as alike, heldPhoto, secondStep } from './sync.js';
import { CONFIG } from './config.js';
import { ROOM_TYPES, TERRACE_PRESET, WORK_ITEMS, UTILITY_TYPES, VIEWING_CHECKS, COMPLIANCE, ROOM_MIN, AGE_BANDS, HOUSE_TYPES, WALL_TYPES } from './data.js';

// Line icons from Lucide (ISC licence, see vendor/LUCIDE-LICENSE.txt), inlined so they work offline.
const ICONS = {
  'tag': '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  'house': '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  'hammer': '<path d="m15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>',
  'wrench': '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/>',
  'pound-sterling': '<path d="M17 18a2 2 0 0 1-2 2H5a3 3 0 0 0 3-3V8a4 4 0 0 1 8 0"/><path d="M6 12h7"/>',
  'camera': '<path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"/><circle cx="12" cy="13" r="3"/>',
  'file-text': '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  'settings': '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'pencil': '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  'check': '<path d="M20 6 9 17l-5-5"/>',
  'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
  'ruler': '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
  'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  'play': '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
  'cloud': '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9"/>',
  'cloud-check': '<path d="m17 15-5.5 5.5L9 18"/><path d="M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327"/>',
  'cloud-alert': '<path d="M12 12v4"/><path d="M12 20h.01"/><path d="M8.128 16.949A7 7 0 1 1 15.71 8h1.79a1 1 0 0 1 0 9h-1.642"/>',
  'refresh-cw': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  'calendar-plus': '<path d="M16 18h6"/><path d="M16 2v3"/><path d="M19 15v6"/><path d="M21 11.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8.3"/><path d="M3 9h18"/><path d="M8 2v3"/>',
  'box': '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  'mic': '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
  'square': '<rect width="18" height="18" x="3" y="3" rx="2"/>',
  'receipt': '<path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/><path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  'clipboard-check': '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  'map': '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
  'plug': '<path d="M12 22v-5"/><path d="M15 8V2"/><path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z"/><path d="M9 8V2"/>',
  'list-checks': '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',
  'triangle-alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  'rotate-cw': '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  'phone': '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
  'mail': '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
  'handshake': '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  'share': '<path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>',
  'download': '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  'trash-2': '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  'undo-2': '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/>',
  'search': '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  'circle': '<circle cx="12" cy="12" r="10"/>',
  'type': '<path d="M12 4v16"/><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"/><path d="M9 20h6"/>',
  'move-up-right': '<path d="M13 5h6v6"/><path d="M19 5 5 19"/>',
  'door-open': '<path d="M10 21H2"/><path d="M10 3H7a2 2 0 0 0-2 2v16"/><path d="M14 12h.01"/><path d="M19 21V5a2 2 0 0 0-1.675-1.974l-6.163-1.013A1 1 0 0 0 10 3v18a1 1 0 0 0 1.124.992z"/><path d="M22 21h-3"/>',
  'layers': '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  'images': '<path d="m22 11-1.296-1.296a2.4 2.4 0 0 0-3.408 0L11 16"/><path d="M4 8a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2"/><circle cx="13" cy="7" r="1" fill="currentColor"/><rect x="8" y="2" width="14" height="14" rx="2"/>',
  'hard-hat': '<path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/><path d="M14 6a6 6 0 0 1 6 6v3"/><path d="M4 15v-3a6 6 0 0 1 6-6"/><rect x="2" y="15" width="20" height="4" rx="1"/>',
  'banknote': '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',
  'circle-alert': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  'info': '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  'sparkles': '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
  'footprints': '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0"/><path d="M16 17h4"/><path d="M4 13h4"/>',
  'log-out': '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
  'building-2': '<path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',
  'wallet': '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  'key-round': '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
  'ellipsis': '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
};
const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const $app = document.getElementById('app');
const RELEASE = 'ps-v56'; // the same as VERSION in sw.js, which checks it: a release whose files don't all match is not installed. Bump both
const APP_VERSION = RELEASE.slice(4); // the version shown comes from sw.js; this is for when there is none
// Ask the running service worker for its VERSION ('ps-v19' -> '19'); falls back when there is none
function swVersion() {
  const c = navigator.serviceWorker?.controller; if (!c) return Promise.resolve(APP_VERSION);
  return new Promise(res => { const ch = new MessageChannel(), t = setTimeout(() => res(APP_VERSION), 800);
    ch.port1.onmessage = e => { clearTimeout(t); res(String(e.data || '').replace(/^ps-v/, '') || APP_VERSION); };
    try { c.postMessage('version', [ch.port2]); } catch { clearTimeout(t); res(APP_VERSION); } });
}
const STAGES = [['viewing', 'Viewing'], ['before', 'Before'], ['during', 'During'], ['after', 'After']];
const FLOORS = ['Ground', 'First', 'Second', 'Basement', 'External'];
const ITEM = Object.fromEntries(WORK_ITEMS.map(w => [w.key, w]));
// Checklist issue -> the works that usually fix it. room: true means it goes in a room you pick.
// covers: other keys that already deal with it (e.g. a full rewire includes a new consumer unit).
const CHECK_WORKS = {
  'Structure|Roof line straight, no missing slates': [{ key: 'roof' }],
  'Structure|Chimney stack and flashing sound': [{ key: 'chimney' }, { key: 'flashing' }],
  'Structure|Cracks in brickwork / over openings': [{ key: 'lintel' }],
  'Structure|Pointing condition': [{ key: 'repoint', qty: 10 }],
  'Structure|Bowing walls or floors': [{ key: 'custom', desc: "Structural engineer's inspection and report", rate: 450, trade: 'Engineer' }],
  'Damp and timber|Rising damp tide marks': [{ key: 'damp', room: true }],
  'Damp and timber|Penetrating damp / staining': [{ key: 'hackoff', room: true }],
  'Damp and timber|Condensation and mould': [{ key: 'fan', room: true }],
  'Damp and timber|Bouncy or rotten floors': [{ key: 'subfloor', room: true }],
  'Damp and timber|Woodworm / dry rot signs': [{ key: 'custom', desc: 'Timber treatment (woodworm / rot)', rate: 600, trade: 'Damp' }],
  'Damp and timber|Airbricks clear': [{ key: 'ground' }],
  'Services|Boiler age and make noted': [{ key: 'boiler' }],
  'Services|Consumer unit type (RCD? old fuse wire?)': [{ key: 'cu', covers: ['rewire'] }],
  'Services|Lead or old galvanised pipework': [{ key: 'custom', desc: 'Replace lead water main and old pipework', rate: 1200, trade: 'Plumber' }],
  'Services|Drains run freely': [{ key: 'custom', desc: 'Drain survey (CCTV) and clear', rate: 250, trade: 'Drainage' }],
  'Windows and doors|Window condition (uPVC / timber / single glazed)': [{ key: 'window', room: true, auto: 'windows' }],
  'Windows and doors|Front and rear door security': [{ key: 'frontdoor' }, { key: 'backdoor' }],
  'Windows and doors|Fire escape windows in bedrooms': [{ key: 'window', room: true, auto: 'bedrooms' }],
  'Legal and other|Asbestos suspects (artex, tiles, boards)': [{ key: 'asbestos' }],
  // v55: older houses
  'Older houses|Chimney breast removed below without support': [{ key: 'custom', desc: "Structural engineer's design, steel or gallows brackets under the chimney breast", rate: 2200, trade: 'Engineer' }, { key: 'bcfee' }],
  'Older houses|Rear offshoot: roof, walls, crack where it joins': [{ key: 'offshoot' }],
  'Older houses|Ground level outside at or above the damp course': [{ key: 'ground' }],
  'Older houses|Lath and plaster ceilings sagging or cracked': [{ key: 'ceilpb', room: true }],
  'Older houses|Loft party wall fire-stopped': [{ key: 'custom', desc: 'Fire-stop the loft party wall', rate: 450, trade: 'Builder' }],
  'Older houses|Cellar: damp, joist ends': [{ key: 'custom', desc: 'Cellar: treat or splice joist ends, ventilate', rate: 900, trade: 'Joiner' }],
  'Older houses|Flat roof age and condition': [{ key: 'flatroof', qty: 8 }],
  'Older houses|Wall ties (cavity walls)': [{ key: 'custom', desc: 'Wall tie survey and replacement', rate: 1500, trade: 'Builder' }],
  'Older houses|Meter tails and main earthing': [{ key: 'custom', desc: 'Upgrade meter tails and main earth bonding', rate: 350, trade: 'Electrician' }],
  'Older houses|Stair headroom and winders': [{ key: 'custom', desc: 'Stair alterations for headroom or winders', rate: 800, trade: 'Joiner' }],
};
// v55: which checks fit the house, from its age band, type and walls. A house with no age set sees every check it saw before, and none of the Older houses ones
const OLD = a => a === 'pre1919' || a === '1919', PRE80 = a => OLD(a) || a === '1945';
const CHECK_WHEN = {
  'Legal and other|Asbestos suspects (artex, tiles, boards)': f => f.age !== '2000',
  'Services|Lead or old galvanised pipework': f => PRE80(f.age),
  'Older houses|Chimney breast removed below without support': f => OLD(f.age),
  'Older houses|Rear offshoot: roof, walls, crack where it joins': f => OLD(f.age) && f.type !== 'flat',
  'Older houses|Ground level outside at or above the damp course': f => PRE80(f.age),
  'Older houses|Lath and plaster ceilings sagging or cracked': f => OLD(f.age),
  'Older houses|Loft party wall fire-stopped': f => PRE80(f.age) && f.type !== 'detached',
  'Older houses|Cellar: damp, joist ends': f => OLD(f.age),
  'Older houses|Flat roof age and condition': f => !!f.age,
  'Older houses|Wall ties (cavity walls)': f => f.walls === 'cavity' && (f.age === '1919' || f.age === '1945'),
  'Older houses|Meter tails and main earthing': f => PRE80(f.age),
  'Older houses|Stair headroom and winders': f => OLD(f.age),
};
const factsOf = p => ({ age: AGE_BANDS.some(([k]) => k === p?.age) ? p.age : '', type: p?.htype || '', walls: p?.walls || '' });
const checkFits = (p, k) => { const f = factsOf(p); if (!f.age) return !k.startsWith('Older houses|'); return CHECK_WHEN[k] ? CHECK_WHEN[k](f) : true; };
const checksFor = p => VIEWING_CHECKS.map(([g, items]) => [g, items.filter(it => checkFits(p, g + '|' + it))]).filter(([, items]) => items.length);
// a new room's height: from the house's age band, marked assumed until measured (v55). 2.4 m when the age isn't known
const startH = (p, floor) => { const a = factsOf(p).age; return OLD(a) ? { height: floor === 'Ground' || floor === 'Basement' ? 2.7 : 2.5, hGuess: true } : { height: 2.4 }; };
const houseFactsHtml = p => `<div class="formcard" id="facts"><h4>The house</h4><p class="hint">Sets which checks are shown and the room heights new rooms start with.</p>
  <div class="row2"><label>Built<select name="age"><option value="">Not known</option>${AGE_BANDS.map(([k, l]) => `<option value="${k}" ${p.age === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <label>Type<select name="htype"><option value="">Not set</option>${HOUSE_TYPES.map(([k, l]) => `<option value="${k}" ${p.htype === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
  <label>Walls<select name="walls"><option value="">Not set</option>${WALL_TYPES.map(([k, l]) => `<option value="${k}" ${p.walls === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>`;
// Asbestos: a test before anyone drills, sands or strips. Where a note or a problem mentions what may hold it, and whether work that disturbs it is priced with no test
const ASB_WORDS = /\bartex\b|polystyrene (ceiling )?tiles?|asbestos|\bAIB\b|asbestos[- ]?(cement )?boards?/i;
const hasAsbTest = P => P.works.some(w => w.key === 'asbestos' || /asbestos (test|survey)/i.test(w.desc || ''));
const asbSeen = P => [...P.rooms.filter(r => ASB_WORDS.test(r.notes || '')).map(r => r.name), ...(P.p.defects || []).filter(d => ASB_WORDS.test(`${d.desc || ''} ${d.notes || ''}`)).map(d => d.desc)].filter(Boolean);
const DISTURB = new Set(['strip', 'clear', 'hackoff', 'skimc', 'ceilpb', 'rewire', 'skimw']);
const ASB_CHECK = 'Legal and other|Asbestos suspects (artex, tiles, boards)';
// N/A on the check, with no note or problem naming the materials, answers it: a red line that can't be cleared teaches people to ignore red lines
const asbNeed = P => factsOf(P.p).age !== '2000' && !hasAsbTest(P) && !(P.p.checks?.[ASB_CHECK]?.s === 'na' && !asbSeen(P).length) && (asbSeen(P).length > 0 || P.p.checks?.[ASB_CHECK]?.s === 'issue' || P.works.some(w => DISTURB.has(w.key) || /\bceiling|strip[- ]?out/i.test(w.desc || '')));
// An old fuse box is what the price list calls a consumer unit. say: plain words for a suggestion. when: ticked only if the problem's own words say so
const OLD_FUSES = /\bfuse|consumer unit|\brcd\b/i;
// A logged defect -> the works that usually fix it. Elements not listed go in as one line at the cost typed (or unpriced).
// Whole replacements and whole-room jobs: always offered with the price, never ticked for you. A fault usually wants a repair
const BIG_WORKS = new Set(['boiler', 'hackoff', 'window', 'frontdoor', 'backdoor', 'subfloor', 'kitchen', 'bathroom', 'rewire']);
const DEFECT_WORKS = {
  'Roof': [{ key: 'roof' }],
  'Chimney': [{ key: 'chimney' }],
  'Gutters and downpipes': [{ key: 'gutters' }],
  'External walls and pointing': [{ key: 'repoint', qty: 10 }],
  'Lintels and structure': [{ key: 'lintel' }],
  'Windows and doors': [{ key: 'window', room: true, auto: 'windows' }, { key: 'frontdoor' }, { key: 'backdoor' }],
  'Damp': [{ key: 'hackoff', room: true }],
  'Floors and joists': [{ key: 'subfloor', room: true }],
  'Electrics': [{ key: 'cu', covers: ['rewire'], say: 'New fuse box (consumer unit)', when: OLD_FUSES }, { key: 'rewire', when: /\bre-?wir(?!e?abl)/i }],
  'Heating and gas': [{ key: 'boiler' }],
  'Kitchen': [{ key: 'kitchen', room: true }],
  'Bathroom': [{ key: 'bathroom', room: true }],
  'Yard, walls and paths': [{ key: 'yard' }],
};
// Rooms that have windows, and how many: the count typed on the room, else 1 for rooms that usually have one
const WIN_TYPES = ['living', 'bedroom', 'kitchen', 'bathroom'];
const winCount = r => r.windows != null && String(r.windows).trim() !== '' ? Math.max(0, Math.round(num(r.windows))) : WIN_TYPES.includes(r.type) ? 1 : 0;
// Put suggested works in the schedule, skipping anything already there. room items go in the given room, or for
// auto items in every room with a window (or every bedroom); room items with no room can't be placed and are skipped.
// Returns the ids of the works added.
let suggQ = Promise.resolve(); // runs one at a time, so two quick taps can't both add the same item
function addSuggested(...a) { const run = suggQ.then(() => addSuggestedNow(...a)); suggQ = run.catch(() => {}); return run; }
async function addSuggestedNow(P, list, rates, tag = {}, roomId = null) {
  const have = await db.byProp('works', P.p.id), ids = [];
  const hasRoomItems = list.some(x => x.room);
  for (const x of list) {
    const extra = { ...tag, ...(x.key === 'custom' ? { desc: x.desc, rate: x.rate, trade: x.trade, unit: 'item' } : {}), ...(x.qty ? { qty: x.qty } : {}) };
    if (x.room) {
      const rooms = roomId ? P.rooms.filter(r => r.id === roomId) : x.auto ? P.rooms.filter(r => x.auto === 'bedrooms' ? r.type === 'bedroom' : winCount(r) > 0) : [];
      for (const r of rooms) {
        if (have.some(w => w.roomId === r.id && sameItem(w, x))) continue;
        const n = x.key === 'window' ? Math.max(1, winCount(r)) : 0;
        const id = await addWork(P, x.key, r.id, rates, { ...extra, ...(n > 1 ? { qty: n } : {}) });
        ids.push(id); have.push({ id, roomId: r.id, key: x.key, desc: x.desc });
      }
    } else {
      if (roomId && hasRoomItems) continue; // a defect in one room: only that room's items
      if (have.some(w => sameItem(w, x) || (x.covers || []).includes(w.key))) continue;
      const rid = ITEM[x.key]?.scope === 'ext' ? P.rooms.find(r => r.type === 'external')?.id || null : null;
      const id = await addWork(P, x.key, rid, rates, extra);
      ids.push(id); have.push({ id, roomId: rid, key: x.key, desc: x.desc });
    }
  }
  return ids;
}
// The checklist's damp items ask for the cause first, as Defects does, and suggest from DAMP_CAUSES. With no cause yet there is nothing to suggest,
// unless works were added from it before v54 (they stay as they were)
const DAMP_CHECKS = new Set(['Damp and timber|Rising damp tide marks', 'Damp and timber|Penetrating damp / staining']);
const cwOf = (P, k) => !DAMP_CHECKS.has(k) ? CHECK_WORKS[k] : DAMP_CAUSES[P.p.checks?.[k]?.cause]?.[1] || (P.works.some(w => w.checkKey === k) ? CHECK_WORKS[k] : []);
const cwLabel = x => x.say || x.desc || ITEM[x.key]?.desc || x.key;
const cwRate = (x, rates) => x.key === 'custom' ? x.rate : num(rates[x.key] ?? ITEM[x.key]?.rate);
// is this suggestion already in the schedule? Room items count once they're added from this check.
function cwHave(P, k, x) {
  return P.works.some(w => w.checkKey === k && (w.key === x.key && (x.key !== 'custom' || w.desc === x.desc)))
    || (x.auto && autoRooms(P, x) && P.rooms.filter(r => x.auto === 'bedrooms' ? r.type === 'bedroom' : winCount(r) > 0).every(r => P.works.some(w => w.roomId === r.id && w.key === x.key))) // e.g. windows already priced in every room that has one
    || (!x.room && P.works.some(w => (!w.roomId || ITEM[x.key]?.scope === 'ext') && (w.key === x.key && x.key !== 'custom' || (x.covers || []).includes(w.key))));
}

// for reports: an issue counts as priced if its kind of work is anywhere in the schedule, even if added by hand
const cwPriced = (P, k, x) => cwHave(P, k, x) || (x.key !== 'custom' && P.works.some(w => w.key === x.key || (x.covers || []).includes(w.key)));
const unpricedIssues = P => Object.entries(P.p.checks || {}).filter(([k, c]) => c.s === 'issue' && CHECK_WORKS[k] && !cwOf(P, k).some(x => cwHave(P, k, x))).length;
// flagged issues the app can price in one tap (the rest need a room picking)
const autoRooms = (P, x) => P.rooms.some(r => x.auto === 'bedrooms' ? r.type === 'bedroom' : winCount(r) > 0);
const autoIssues = P => Object.entries(P.p.checks || {}).filter(([k, c]) => c.s === 'issue' && CHECK_WORKS[k] && cwOf(P, k).some(x => (!x.room || (x.auto && autoRooms(P, x))) && !cwHave(P, k, x))).length;

// ---------- helpers ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// "85k" and "£1.2m" are read as £85,000 and £1,200,000; anything else non-numeric is ignored
const num = v => { const t = String(v ?? '').trim().toLowerCase(); const n = parseFloat(t.replace(/[^0-9.\-]/g, '')); if (!isFinite(n)) return 0; return /\dk$/.test(t) ? n * 1e3 : /£.*\dm$/.test(t) ? n * 1e6 : n; };
// "2,5" is a decimal comma, "1,200" is thousands
const decNum = v => { const t = String(v ?? '').replace(/[^0-9.,\-]/g, ''); return /^-?\d+,\d{1,2}$/.test(t) ? parseFloat(t.replace(',', '.')) : num(t); };
const pc1 = v => isFinite(v) ? Math.round(v * 1000) / 10 + '%' : 'All cash out';
// a return set against its target: always one decimal place, and two where one would make it read the same as the target (4.97% against 5.0%, CTO v55 check F10)
const pcR = (v, t) => { if (!isFinite(v)) return pc1(v); const f = n => (Math.round(n * 1000) / 10).toFixed(1); let s = f(v); if (t != null && isFinite(t) && Math.abs(v - t) > 1e-9 && s === f(t)) s = (Math.round(v * 10000) / 100).toFixed(2); return s + '%'; };
const gbp = n => { const r = Math.round(n) || 0; return (r < 0 ? '−£' : '£') + Math.abs(r).toLocaleString('en-GB'); };
const andList = L => L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L.join('');
const f1 = n => (Math.round(n * 10) / 10).toLocaleString('en-GB');
const f2 = n => (Math.round(n * 100) / 100).toFixed(2);
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
const dmy = iso => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const dmyt = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
// The floor area of these rooms, and how many of them have been measured. Until all of them are, the figure isn't the size of the house, and everything that prints it says so
const areaOf = rooms => { const L = rooms.filter(r => r.type !== 'external' && r.floor !== 'External'), of = L.length, n = L.filter(r => dims(r).has).length, v = L.reduce((s, r) => s + dims(r).floor, 0); return { v, n, of, all: n === of, part: `${n} of ${of} rooms`, txt: areaTxt(v) + (v > 0 && n < of ? ` measured so far (${n} of ${of} rooms)` : '') }; };
const areaTxt = v => v > 0 ? `${f1(v)} m²` : 'not measured', sqftTxt = v => v > 0 ? `${Math.round(v * 10.764)} ft²` : ''; // no room measured isn't 0 m²
const sizeTxt = d => d.lw ? `${f2(d.L)} × ${f2(d.W)} m · ${f1(d.floor)} m²` : `${f1(d.floor)} m² (irregular)`;
// action: { label, fn, ms, within } puts a button on it, usually Undo. next: { text, href, label } adds a line and a link to the next job,
// which go once you move to another screen (the Undo stays while you're in that property)
// What a dialog covers can't be read or tapped, so a message goes inside the one that's open, and back onto the page when it closes
function floatMsg(el) {
  const d = [...document.querySelectorAll('dialog[open]')].pop(); (d || document.body).appendChild(el);
  if (d) d.addEventListener('close', () => { if (el.parentElement === d) floatMsg(el); }, { once: true });
}
const FAIL_MS = 6000; // a message that something didn't work stays up longer
// one live region that is always in the page, empty until a message comes: a screen reader reads a change to it, where a new region arriving already filled is often missed
// one live region for the whole visit, there from the start: a screen reader only reads changes to a region it already knows about
const liveEl = () => { let r = document.getElementById('live'); if (!r && document.body) { r = document.createElement('div'); r.id = 'live'; r.className = 'sr-only'; r.setAttribute('role', 'status'); r.setAttribute('aria-live', 'polite'); document.body.appendChild(r); } return r; };
liveEl();
function liveSay(msg) {
  const r = liveEl(); if (!r) return;
  r.textContent = ''; setTimeout(() => { r.textContent = msg; }, 60);
}
function toast(msg, action, next, ms = 2200) {
  const held = !action && !next && document.querySelector('.toast.act'); // an Undo on screen stays, and this message goes above it
  document.querySelectorAll(held ? '.toast:not(.act)' : '.toast').forEach(x => x.remove());
  liveSay(msg + (action ? `. ${action.label} is on screen` : ''));
  if (/^(Saved|\d+ added to works)/.test(msg)) haptic();
  const t = document.createElement('div'); t.className = 'toast' + (document.querySelector('.bnav, .rbar, .wfoot, .v3bar') ? ' high' : '');
  const s = document.createElement('span'); s.textContent = msg; t.appendChild(s);
  const btn = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; t.appendChild(b); return b; };
  if (action) btn(action.label, async () => { t.remove(); if (action.label === 'Undo') haptic(); try { await action.fn(); } catch (e) { toast(msg, action, next); throw e; } }); // it failed: offer it again
  if (action || next) t.classList.add('act');
  if (next) {
    t.classList.add('next');
    const p = document.createElement('p'), a = document.createElement('a'); p.textContent = next.text; a.className = 'btn primary'; a.href = next.href; a.textContent = next.label; t.append(p, a);
    const parts = [p, a, btn('Done', () => t.remove())];
    addEventListener('hashchange', () => { parts.forEach(x => x.remove()); t.classList.remove('next'); if (!action) t.remove(); }, { once: true });
  }
  if (action?.ms) { // a long Undo goes when you leave the screen, or (within) that property
    const left = () => { if (t.isConnected && action.within && location.hash.split('/')[2] === action.within) return; removeEventListener('hashchange', left); t.remove(); };
    addEventListener('hashchange', left);
  }
  floatMsg(t); if (held) t.style.bottom = `${innerHeight - held.getBoundingClientRect().top + 8}px`;
  setTimeout(() => t.remove(), action || next ? action?.ms || (next ? UNDO_MS : 6000) : ms);
}
// A save that fails (phone storage full, database error) gets a red bar that stays until closed,
// so typed figures never vanish without a word. Toasts hide themselves, so they aren't used for this.
let saveFailed = false; // a change didn't save, and the bar saying so hasn't been closed
function saveErr(e) {
  console.error(e); saveFailed = true;
  const old = e?.name === 'VersionError'; // a newer copy of the app has updated the database under this one
  const why = old ? 'the app has updated in another window. Reload to finish the update' : e?.name === 'QuotaExceededError' ? 'the phone is out of storage. Back up, then delete an old property or some photos' : (e?.message || e?.name || 'unknown error');
  let bar = document.getElementById('saveerr');
  if (!bar) { bar = document.createElement('div'); bar.id = 'saveerr'; bar.className = 'saveerr'; bar.setAttribute('role', 'alert'); }
  floatMsg(bar);
  bar.innerHTML = `<span><b>Not saved:</b> ${esc(why)}. Your last change may be missing, so check it.</span>${old ? '<button class="sereload">Reload</button>' : ''}<button aria-label="Close">${ic('x')}</button>`;
  bar.querySelector('button:last-child').onclick = () => { saveFailed = false; bar.remove(); };
  const rl = bar.querySelector('.sereload'); if (rl) rl.onclick = () => location.reload();
}
addEventListener('unhandledrejection', e => { if (e.reason?.psGone) return e.preventDefault(); logErr(e.reason, 'promise'); if (e.reason?.psSave) { e.preventDefault(); saveErr(e.reason); } });
// ---------- the phone's own error log (v54) ----------
// The last 20 errors are kept on this phone only, for "Copy details" in Settings: when, the release, the screen (property ids hidden) and the error's
// own message and first lines of stack. No property text is added, and nothing is sent anywhere
const ERR_KEY = 'ps-errors', BUSY_KEY = 'ps-busy';
const errScreen = () => (location.hash || '#/').replace(/\/p\/[^/]+/, '/p/…').replace(/\/(r|scan|inspection|checkout|inventory)\/[^/]+/g, '/$1/…');
const errsOf = () => { try { const L = JSON.parse(localStorage.getItem(ERR_KEY) || '[]'); return Array.isArray(L) ? L.filter(x => x && x.at) : []; } catch { return []; } };
function logErr(e, kind = 'error') {
  try { if (!e || e.psGone) return; const msg = String(e?.message || e?.reason || e || 'Unknown error').slice(0, 300), stack = String(e?.stack || '').split('\n').slice(0, 6).join('\n').slice(0, 800);
    localStorage.setItem(ERR_KEY, JSON.stringify([...errsOf(), { at: new Date().toISOString(), release: RELEASE, screen: errScreen(), kind, name: String(e?.name || ''), msg, stack }].slice(-20))); } catch {}
}
addEventListener('error', e => { if (e.error || e.message) logErr(e.error || { message: e.message, stack: `${e.filename || ''}:${e.lineno || ''}` }, 'error'); });
// A long job marks itself, so a restart in the middle of it (the phone ran out of memory, or the app was closed) is noted at the next start
async function busy(task, fn) { try { localStorage.setItem(BUSY_KEY, JSON.stringify({ task, at: new Date().toISOString(), screen: errScreen() })); } catch {} try { return await fn(); } finally { try { localStorage.removeItem(BUSY_KEY); } catch {} } }
(() => { try { const b = JSON.parse(localStorage.getItem(BUSY_KEY) || 'null'); if (b?.task) { localStorage.removeItem(BUSY_KEY); logErr({ name: 'Restart', message: `The app restarted while it was ${b.task} (started ${b.at})`, stack: '' }, 'restart'); } } catch {} })();
const errText = () => errsOf().map(x => `${x.at} · ${x.release} · ${x.screen} · ${x.kind}\n${x.name ? x.name + ': ' : ''}${x.msg}${x.stack ? '\n' + x.stack : ''}`).join('\n\n');
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { modal(`<h3>Copy these details</h3><textarea rows="10" style="width:100%" readonly>${esc(t)}</textarea>`); } }
// delete with an Undo button instead of a confirm box
async function delUndo(store, obj, what, ms) { // ms: how long the Undo stays while you're in that property
  // Safari can lose a Blob read from IndexedDB once its record is deleted: copy the files into memory first
  for (const k of ['blob', 'thumb']) if (obj[k] instanceof Blob) { try { obj[k] = new Blob([await obj[k].arrayBuffer()], { type: obj[k].type }); } catch {} }
  await db.del(store, obj.id); scheduleSync((ms || 6000) + 3000); render(); // hold the upload while Undo is on screen
  toast(`${what} deleted`, { label: 'Undo', ...(ms ? { ms, within: obj.propertyId } : {}), fn: async () => { const { updatedAt, uploaded, ...rest } = obj; await db.put(store, rest); render(); } }); // re-upload the file in case the delete already synced
}
const openW = new Set(), openRooms = new Set(), openU = new Set(), chkKeep = new Set();
// hide the fixed bottom bars while typing so they never sit over the field
addEventListener('focusin', e => { if (e.target.matches?.('input:not([type=checkbox]):not([type=radio]), select, textarea')) document.body.classList.add('kb'); });
addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement?.matches?.('input, select, textarea')) document.body.classList.remove('kb'); }, 50));
// A typed size, tidied: curly quotes made straight, 2½ as "2 1/2", and a trailing bracket dropped, as listings print both units: 12'2" (3.71m)
const FRAC = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8', '⅓': '1/3', '⅔': '2/3' };
const sizeText = v => String(v ?? '').trim().toLowerCase().replace(/[‘’′]/g, "'").replace(/[“”″]/g, '"').replace(/''/g, '"').replace(/[½¼¾⅛⅜⅝⅞⅓⅔]/g, c => ' ' + FRAC[c]).replace(/\s*[([][^)\]]*[)\]]?$/, '').trim();
const isImperial = t => /['"]|ft|feet|foot|in\b|inch/.test(t);
// Feet and inches (12'2", 12' 2½", 12'2 1/2", 12ft 2.5in, 12 ft) -> metres; null if the text isn't imperial or can't be read
export function imperialToM(v) {
  const t = sizeText(v);
  // "12 2" is how 12 ft 2 in gets typed one-handed: two whole numbers, the second under 12
  const sp = t.match(/^(\d{1,2})\s+(\d{1,2})$/);
  if (sp && +sp[2] < 12) return Math.round((+sp[1] * 12 + +sp[2]) * 0.0254 * 100) / 100 || null;
  if (!isImperial(t)) return null;
  const n = String.raw`\d+(?:[.,]\d+)?`, inch = String.raw`(?:(${n})(?:\s+(\d+)\/(\d+))?|(\d+)\/(\d+))`;
  const m = t.match(new RegExp(String.raw`^(${n})\s*(?:'|ft|feet|foot)\s*(?:${inch}\s*(?:"|in|inch|inches)?)?$`)) || t.match(new RegExp(String.raw`^()${inch}\s*(?:"|in|inch|inches)$`));
  if (!m) return null;
  const top = m[3] || m[5], bot = m[4] || m[6]; if (bot && !+bot) return null;
  const f = x => parseFloat((x || '0').replace(',', '.')), metres = (f(m[1]) * 12 + f(m[2]) + (top ? top / bot : 0)) * 0.0254;
  return metres > 0 ? Math.round(metres * 100) / 100 : null;
}
// metres: accept "3,65" as 3.65, "3.71 m" and feet/inches; anything unparseable counts as 0. Feet and inches that can't be
// read are 0 too, never their first number: 12'2 and a slip of the thumb must not become 12 metres.
// "3 65" and "3m 65" are 3.65; anything else left over after the number ("12-2", "3.65 x 3") can't be read either.
const dnum = v => { const imp = imperialToM(v); if (imp != null) return imp; const t = sizeText(v); if (isImperial(t)) return 0;
  const two = t.match(/^(\d{1,2})(?:\s*m\s*|\s+)(\d{2})(?:\s*c?m)?$/), one = t.match(/^(\d+(?:[.,]\d*)?|[.,]\d+)\s*(?:m|m²|m2|sq\.?\s*m|mtrs?|met(?:re|er)s?)?\.?$/);
  const n = two ? +`${two[1]}.${two[2]}` : one ? parseFloat(one[1].replace(',', '.')) : 0; return isFinite(n) && n > 0 ? n : 0; };
const sizeUnread = v => { const t = sizeText(v); return !!t && !dnum(v) && !/^[0.,]+$/.test(t); };
// Size boxes open the number pad, which on an iPhone has no ' or " and no space. One tap swaps them to the full keyboard, and the phone remembers
const ftIn = () => localStorage.getItem('ps-ftin') === '1', sizeKb = () => `data-size inputmode="${ftIn() ? 'text' : 'decimal'}"`;
const ftinTxt = () => ftIn() ? 'Back to the number pad' : 'Type feet and inches';
const ftinHint = () => ftIn() ? `A plain number is feet: 6 is 6 ft. Or type 12'6", 12 6 or 12ft 6. For metres, put m after it: 3.65 m.` : `Metres (3.65) or feet and inches (12'6", 12 6 or 12ft 6).`;
const ftinHtml = () => `<div class="ftin"><p class="hint">${ftinHint()}</p><button type="button" class="btn small" data-ftin>${ftinTxt()}</button></div><p class="ftread" data-ftread hidden></p>`;
// feet mode: 12-6 is 12'6", and 5½ or "5 1/2" is five and a half feet
const ftFix = v => { if (!ftIn()) return v; const t = sizeText(v), h = t.match(/^(\d{1,2})\s*[-–]\s*(\d{1,2})$/), q = t.match(/^(\d+)\s+(\d+)\/(\d+)$/); return h && +h[2] < 12 ? `${h[1]}'${h[2]}"` : q && +q[3] ? String(+q[1] + q[2] / q[3]) : v; };
const sizeEg = () => ftIn() ? `Type it as 12' 2" or 12ft 2in, or add m for metres: 3.71 m.` : `Type it as 3.71, or in feet and inches like 12'2" or 12' 2½".`;
// Sizes are always kept in metres. In feet mode a plain number in a size box is feet, so a size in metres is shown with its m.
// sizeIn: what's in the box, as it is kept. sizeOut: what is kept, as the box shows it. In metres mode both leave it alone
const PLAIN = /^(\d+(?:[.,]\d*)?|[.,]\d+)$/;
function sizeIn(v) {
  if (!ftIn()) return v;
  v = ftFix(v); const t = sizeText(v), m = t.match(/^(\d+(?:[.,]\d*)?|[.,]\d+)\s*(?:m|mtrs?|met(?:re|er)s?)\.?$/); if (m) return m[1];
  if (PLAIN.test(t)) { const x = parseFloat(t.replace(',', '.').replace(/^\./, '0.')) * .3048; return x > 0 ? x.toFixed(2) : v; }
  return /^\d+\s+\d+$/.test(t) && imperialToM(t) == null ? `${t}'` : v; // "3 65" would be read as metres: here it can't be read, and says so
}
const sizeOut = v => ftIn() && PLAIN.test(String(v ?? '').trim()) ? `${String(v).trim()} m` : v ?? '';
// a typed size in metres, or null when it is in metres already
const typedFt = v => ftIn() && PLAIN.test(sizeText(ftFix(v))) ? num(sizeIn(v)) || null : imperialToM(ftFix(v));
const typedFtTxt = v => { const x = ftFix(v); return PLAIN.test(sizeText(x)) ? `${v.trim()} ft` : x.trim(); };
const ftTxt = m => { const n = Math.round(m / .0254); return `${Math.floor(n / 12)} ft ${n % 12} in`; };
// feet mode: under the boxes, what each one has been taken as, while it is typed
function paintFt() {
  document.querySelectorAll('[data-ftread]').forEach(p => {
    p.hidden = !ftIn(); if (p.hidden) return p.replaceChildren();
    p.replaceChildren(...[...document.querySelectorAll('[data-size]')].filter(x => x.value.trim()).map(x => { const s = document.createElement('span'), f = typedFt(x.value), m = dnum(sizeIn(x.value));
      s.textContent = `${{ length: 'Length', width: 'Width', height: 'Height', stairH: 'Stairwell' }[x.name] || 'Size'}: ${f ? `${typedFtTxt(x.value)} = ${f2(f)} m` : m ? `${f2(m)} m = ${ftTxt(m)}` : "can't read this"}`; return s; })); });
}
let sizeBox = null; // the one last typed in
document.addEventListener('focusin', e => { if (e.target.matches?.('[data-size]')) sizeBox = e.target; });
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-ftin]'); if (!b) return;
  const all = [...document.querySelectorAll('[data-size]')], kept = all.map(x => sizeIn(x.value)); // read as they were typed, before the switch
  localStorage.setItem('ps-ftin', ftIn() ? '' : '1'); b.textContent = ftinTxt(); b.parentElement.querySelector('.hint').textContent = ftinHint();
  all.forEach((x, i) => { x.inputMode = ftIn() ? 'text' : 'decimal'; x.value = sizeOut(kept[i]); }); paintFt();
  (sizeBox?.isConnected ? sizeBox : all[0])?.focus();
});
// A room over 15 m a side (or 150 m² typed in) is a units slip: it's left out of totals and quantities until fixed.
// a scan's figures count only while the room's length, width and height are still the ones it measured
export const scanOf = r => { const S = r?.scan; return S && S.L === r.length && S.W === r.width && (S.H == null || String(S.H) === String(r.height ?? '')) && +S.walls > 0 && +S.perim > 0 ? S : null; };
// Doors and windows come off the walls at about 1.5 m² each when the room's counts are known (never more than half the wall), else 10%
const lessOpenings = (gross, r) => { const n = Math.max(0, num(r.doors)) + Math.max(0, num(r.windows)); return n ? Math.max(gross / 2, gross - 1.5 * n) : gross * 0.9; };
export function dims(r) {
  const L0 = dnum(r.length), W0 = dnum(r.width), H0 = dnum(r.height), ov0 = dnum(r.areaOverride);
  const big = L0 > 15 || W0 > 15 || ov0 > 150; // a height over 5 m is ignored (2.4 m is used) rather than dropping the room
  const L = big ? 0 : L0, W = big ? 0 : W0, ov = big ? 0 : ov0, H = H0 > 0 && H0 <= 5 ? H0 : 2.4;
  const floor = ov || L * W;
  const perim = L && W ? 2 * (L + W) : floor ? 4 * Math.sqrt(floor) : 0;
  // a stairwell rises past the ceiling: the stair wall's extra height adds wall to plaster and paint
  const SH = dnum(r.stairH), stairX = SH > H && SH <= 8 ? (SH - H) * (L || Math.sqrt(floor)) : 0;
  // a LiDAR scan measured the real walls (less doors and windows) and skirting: used while the sizes are still the scan's
  const S = scanOf(r), sc = S && !big;
  // (a raw mesh only gives the outline, so its doors and windows come off the same way as a taped room's)
  const perimQ = sc ? S.perim : perim, walls = sc && !S.raw ? S.walls + stairX : lessOpenings(perimQ * H + stairX, r);
  return { L, W, H, floor, perim: perimQ, walls, wc: walls + floor, has: (L > 0 && W > 0) || ov > 0, lw: L > 0 && W > 0, big, scanned: !!sc, rawScan: !!(sc && S.raw) };
}

// Nobody has measured this height: it is the 2.4 m every room starts with, or none that can be used. hOk: typed on the room or the walkthrough. A height typed or
// scanned before v48 has no hOk but was stored as text, where the starting one is a number
const heightGuess = r => { const h = dnum(r.height); return !(h > 0 && h <= 5) || (h === 2.4 || r.hGuess) && !r.hOk && typeof r.height !== 'string'; };
const heightTxt = (r, d, m = '') => `${f2(d.H)}${m}${heightGuess(r) ? ' (assumed)' : ''}`;
// A size typed over a scan's: the floor area the scan worked out no longer fits, so it goes (one typed by hand stays), and the room no longer counts as scanned
function sizeEdited(r, x) {
  if (dnum(x.length) === dnum(r.length) && dnum(x.width) === dnum(r.width)) return x;
  if (r.areaSrc === 'scan' && String(x.areaOverride ?? r.areaOverride ?? '') === String(r.areaOverride ?? '')) x.areaOverride = '';
  if (r.sizeSrc === 'scan') x.sizeSrc = '';
  return x;
}

// photo blobs -> object URLs (cached)
const urlCache = new Map();
function photoUrl(p, full) {
  const k = p.id + (full ? 'f' : 't');
  const b = full ? p.blob : (p.thumb || p.blob);
  if (!(b instanceof Blob)) return '';
  if (!urlCache.has(k)) urlCache.set(k, URL.createObjectURL(b));
  return urlCache.get(k);
}
// Photos in a report: drawn from the thumbnail first, then each swapped for a 1000 px copy made one at a time (v55).
// A full 1800 px photo is never put in a PDF, so a long report doesn't hold dozens of full-size images in memory at once.
// The copies are kept while reports are open (going from one to another, or printing twice) and let go on leaving them (CTO v55 check F9)
const hiBlobs = new Map(), hiUrls = new Map(), HI_PX = 1000;
const hi = p => { if (p?.blob instanceof Blob) hiBlobs.set(p.id, p.blob); return `src="${hiUrls.get(p?.id) || photoUrl(p)}" data-hi="${esc(p?.id || '')}"`; };
let hiRun = null, hiAgain = false, hiGen = 0;
function hiFree() {
  if (!hiUrls.size && !hiBlobs.size) return;
  hiGen++; for (const u of hiUrls.values()) URL.revokeObjectURL(u); hiUrls.clear(); hiBlobs.clear();
}
// hiRun is set before the work can finish and cleared after it, even when there is nothing to upgrade and it finishes at once: left set,
// every later call returned the finished run and later reports kept their 360 px thumbnails (PR 54 review). A call while one is running asks
// for another pass, for the photos of a report drawn since that run started
function hiRes() {
  if (hiRun) { hiAgain = true; return hiRun; }
  const run = (async () => {
    do {
      hiAgain = false; const gen = hiGen;
      for (const img of document.querySelectorAll('img[data-hi]')) {
        const id = img.dataset.hi; let url = hiUrls.get(id);
        if (!url) {
          const b = hiBlobs.get(id); if (!(b instanceof Blob)) continue;
          let bm = null;
          try { bm = await createImageBitmap(b); url = URL.createObjectURL(await toBlob(scaled(bm, HI_PX), .85)); }
          catch { continue; } finally { bm?.close?.(); }
          if (gen !== hiGen) { URL.revokeObjectURL(url); break; } // the reports were left while it was made
          hiUrls.set(id, url); hiBlobs.delete(id);
        }
        if (img.isConnected && img.getAttribute('src') !== url) { img.src = url; await img.decode().catch(() => {}); }
      }
    } while (hiAgain);
  })();
  hiRun = run; run.catch(() => {}).finally(() => { if (hiRun === run) hiRun = null; });
  return run;
}
const toBlob = (c, q) => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Could not encode image')), 'image/jpeg', q));
function scaled(src, max) {
  const w = src.width, h = src.height, s = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); // transparent PNGs (plans) would turn black as JPEG
  x.drawImage(src, 0, 0, c.width, c.height);
  return c;
}
// Decode once (respecting EXIF rotation), then make the full image and the thumbnail from it.
async function decode(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch {
    const url = URL.createObjectURL(file);
    try { return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read this photo')); i.src = url; }); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
}
async function shrink(file, max, q) {
  const src = await decode(file);
  try { return await toBlob(scaled(src, max), q); } finally { src.close?.(); }
}
// The camera's own date and time from a JPEG (EXIF DateTimeOriginal), as it reads: 2026-11-20T10:15:00. '' when there is none or it makes no sense
export function exifTaken(buf) {
  try {
    const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return '';
    for (let o = 2; ;) {
      const mk = v.getUint16(o), len = v.getUint16(o + 2);
      if (mk >> 8 !== 0xFF || mk === 0xFFDA || len < 2) return ''; // the picture itself starts here
      if (mk === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) { // "Exif"
        const t = o + 10, le = v.getUint16(t) === 0x4949, u16 = p => v.getUint16(t + p, le), u32 = p => v.getUint32(t + p, le);
        const find = (dir, tag) => { for (let i = 0, n = u16(dir); i < n; i++) if (u16(dir + 2 + i * 12) === tag) return u32(dir + 10 + i * 12); };
        const sub = find(u32(4), 0x8769), at = sub && find(sub, 0x9003); if (!at) return '';
        const m = String.fromCharCode(...new Uint8Array(buf, t + at, 19)).match(/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)$/), iso = m && `${m[1]}-${m[2]}-${m[3]}T${m[4]}`, d = new Date(iso);
        return m && +m[1] > 1989 && ymd(d) === iso.slice(0, 10) && d - Date.now() < 864e5 ? iso : '';
      }
      o += 2 + len;
    }
  } catch { return ''; } // cut short or damaged
}
// When a photo was taken: its EXIF date, else the file's own date, unless that is only just now (a picker can hand over a copy made this second). '' = not known
async function takenOf(f) {
  const x = exifTaken(await f.slice(0, 262144).arrayBuffer().catch(() => new ArrayBuffer(0))), t = f.lastModified; if (x) return { taken: x };
  return t > 6e11 && Date.now() - t > 12e4 ? { taken: `${ymd(new Date(t))}T${new Date(t).toTimeString().slice(0, 8)}`, takenSrc: 'file' } : { taken: '' };
}
async function savePhotoFiles(files, meta) {
  let n = 0;
  try {
    for (const f of files) {
      const src = await decode(f);
      let full;
      try { full = scaled(src, 1800); } finally { src.close?.(); }
      const blob = await toBlob(full, 0.82);
      const thumb = await toBlob(scaled(full, 360), 0.7);
      full.width = full.height = 0;
      await db.put('photos', { id: uid(), created: new Date().toISOString(), caption: '', ...await takenOf(f), ...meta, blob, thumb });
      n++;
    }
  } catch (e) {
    alert(`Saved ${n} of ${files.length} photo(s). Problem: ${e.message || e}. If storage is full, back up and delete an old property.`);
  }
  return n;
}
// v56: the iPhone app's own camera (CameraPlugin in native/ios/App/App/CapacitorView.swift): a live viewfinder with the prompt over it, one tap a shot,
// several shots without leaving it. In the browser, or if the plugin is missing or fails, the file input below (the system camera) is used, as before
const PSCamera = () => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.PSCamera || null : null;
const jpegFile = (b64, name) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new File([u], name, { type: 'image/jpeg', lastModified: Date.now() }); };
// shots: [{ title, tip, place }]. Gives { got: [{ i, file }], at, closed }, or null when the camera can't be used here (the caller then opens the file input)
// v56: a light tap in the hand (DevicePlugin, same file) for a condition choice, a shutter, a save and an Undo. Nothing in the browser
const PSDevice = () => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.PSDevice || null : null;
// one tap per action: a choice that also saves doesn't tap twice
let tappedAt = 0;
const haptic = (style = 'light') => { const now = Date.now(); if (now - tappedAt < 700) return; tappedAt = now; try { const p = PSDevice()?.haptic?.({ style }); p?.catch?.(() => {}); } catch { /* an older app: no taps */ } };
// v56 text size: Standard, Large or Larger for every screen (the root size: the screens are sized in rem), or, in the iPhone app, the phone's own
// Larger Text setting. Kept on this phone only. At Large and above the bottom bar's labels may take two lines
const TS_KEY = 'ps-textsize', TS = { std: 1, l: 1.15, xl: 1.3 };
const textSizes = () => [...(PSDevice()?.textScale ? [['phone', 'Follow the phone']] : []), ['std', 'Standard'], ['l', 'Large'], ['xl', 'Larger']];
const textSize = () => { let v = ''; try { v = localStorage.getItem(TS_KEY) || ''; } catch {} return v in TS || (v === 'phone' && PSDevice()?.textScale) ? v : PSDevice()?.textScale ? 'phone' : 'std'; };
async function applyTextSize() {
  const v = textSize(); let k = TS[v] || 1;
  if (v === 'phone') { try { const r = await PSDevice().textScale(); k = Number.isFinite(+r?.scale) ? Math.min(1.6, Math.max(1, +r.scale)) : 1; } catch { k = 1; } }
  const h = document.documentElement; h.style.fontSize = k === 1 ? '' : `${Math.round(k * 1000) / 10}%`; h.classList.toggle('ts-big', k >= 1.1); h.classList.toggle('ts-huge', k >= 1.25);
  return k;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && textSize() === 'phone') applyTextSize(); }); // the phone's setting may have changed meanwhile
async function cameraShots(shots, start = 0) {
  const C = PSCamera(); if (!C?.capture) return null;
  try {
    const r = await C.capture({ shots, start, maxSize: 2000, quality: 0.8 }), t = Date.now();
    const got = (Array.isArray(r?.shots) ? r.shots : []).filter(x => x && typeof x.data === 'string' && x.data && +x.i >= 0 && +x.i < shots.length).map(x => ({ i: +x.i, file: jpegFile(x.data, `photo-${t}-${+x.i + 1}.jpg`) }));
    return { got, at: Number.isInteger(r?.at) ? r.at : shots.length, closed: !!r?.closed };
  } catch (e) { logErr(e, 'camera'); return null; }
}
async function pickPhotos({ camera = true, multiple = false, title = 'Photo', tip = '' } = {}) {
  if (camera) { const r = await cameraShots([{ title, tip }]); if (r) return r.got.map(x => x.file); }
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    if (camera) i.capture = 'environment';
    if (multiple) i.multiple = true;
    i.style.display = 'none'; document.body.appendChild(i);
    i.onchange = () => { res([...i.files]); i.remove(); };
    i.addEventListener('cancel', () => { res([]); i.remove(); });
    i.click();
  });
}

// ---------- settings ----------
// The month the rates were last set: the built-in guide prices are as at RATES_AT, and editing any rate moves it to this month (kept beside them in settings 'rates')
const RATES_AT = '2026-12', monYr = m => new Date(`${m}-15T12:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
const ratesAt = async () => { const a = (await db.get('settings', 'rates'))?.at; return /^\d{4}-\d{2}$/.test(a || '') ? a : RATES_AT; };
async function getRates() {
  const s = await db.get('settings', 'rates');
  return { ...Object.fromEntries(WORK_ITEMS.map(w => [w.key, w.rate])), ...(s?.values || {}) };
}
// Up to v42 every phone printed this name until it was changed. A phone with a property from before v43 and no name saved keeps it, so
// nobody's PDFs lose their heading; anyone starting from v43 starts blank. Worked out from the data, so it also holds after a restore or on a new phone.
const OLD_COMPANY = 'Point Property Management Ltd', V43_AT = '2026-12-22T18:00:00Z';
const rateStale = prefs => !prefs.rateChecked || Date.now() - Date.parse(prefs.rateChecked + 'T12:00:00') > 90 * 864e5;
async function getPrefs() {
  const saved = (await db.get('settings', 'prefs'))?.values || {};
  const company = saved.company ?? ((await db.all('properties')).some(p => !p.deleted && !(p.created >= V43_AT)) ? OLD_COMPANY : '');
  const p = { contingency: 10, dayRate: 220, preparer: '', contact: '', ...saved, company, vat: 0 };
  // numbers are put straight into page HTML, so a tampered backup or cloud row can't smuggle markup through them
  for (const k of ['contingency', 'dayRate']) p[k] = num(p[k]);
  const dd = {}; for (const [k] of DEAL_SETTINGS) if (p.deal?.[k] !== undefined && p.deal[k] !== '') dd[k] = num(p.deal[k]); for (const [k] of DEAL_FLAGS) if (p.deal?.[k] !== undefined) dd[k] = p.deal[k] === true;
  if (isFund(p.deal?.fund)) dd.fund = p.deal.fund;
  p.logo = okLogo(saved.logo) ? saved.logo : ''; // put straight into the PDFs' HTML, so only a picture made by logoData() gets through
  p.deal = dd; p.rateChecked = /^\d{4}-\d{2}-\d{2}$/.test(saved.rateChecked || '') ? saved.rateChecked : '';
  return p;
}

// ---------- data loading ----------
async function loadProp(pid) {
  const [p, rooms, photos, utils, works] = await Promise.all([
    db.get('properties', pid), db.byProp('rooms', pid), db.byProp('photos', pid), db.byProp('utilities', pid), db.byProp('works', pid)]);
  if (!p) return null;
  rooms.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  photos.sort((a, b) => (a.created || '').localeCompare(b.created || ''));
  works.sort((a, b) => (a.created || a.id).localeCompare(b.created || b.id));
  track(p, ...rooms, ...photos, ...utils, ...works);
  return { p, rooms, photos, utils, works };
}
function workQty(w, room) {
  if (w.qtyMode !== 'auto' || !room) return num(w.qty);
  const d = dims(room), q = ITEM[w.key]?.q;
  return q === 'floor' ? d.floor : q === 'walls' ? d.walls : q === 'wc' ? d.wc : q === 'perim' || w.key === 'damp' ? d.perim : num(w.qty); // damp: lines added before v43 keep the figure they had
}
// One line of the schedule in whole pounds. Every total is the sum of these, on screen, in the PDFs and in the spreadsheets, so a column added up on paper comes to the figure under it
const lineCost = (w, room) => Math.round(workQty(w, room) * num(w.rate));
const contOf = (sub, prefs) => Math.round(sub * num(prefs.contingency) / 100), withCont = (sub, prefs) => sub + contOf(sub, prefs);
function worksTotals(P, prefs) {
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  let sub = 0, done = 0;
  for (const w of P.works) {
    const t = lineCost(w, roomById[w.roomId]);
    sub += t; if (w.status === 'done') done += t;
  }
  const cont = contOf(sub, prefs), vat = Math.round((sub + cont) * num(prefs.vat) / 100);
  return { sub, cont, vat, total: sub + cont + vat, done };
}
// The photo stage that fits where the property is: viewing before purchase, Before once bought, During in works, After once let.
// The room screen, walkthrough and overview all use it, so their progress counts agree.
function defaultStage(P) { const st = P.p.status; return ['viewing', 'offer'].includes(st) || !st ? 'viewing' : st === 'let' ? 'after' : st === 'works' ? 'during' : 'before'; }
const STAGE_WORD = { viewing: 'viewing', before: 'before', during: 'during-works', after: 'after' };
function missingPrompts(room, photos, stage = 'viewing') {
  const have = new Set(photos.filter(p => p.roomId === room.id && p.stage === stage).map(p => p.prompt));
  return (ROOM_TYPES[room.type]?.prompts || []).filter(pr => !have.has(pr));
}

// Saving a record from a screen. The screen's copy can be stale (a sync may have landed since it opened), so what goes in is
// the stored record with only the changes made here merged into it. started: each on-screen record's copy as last saved.
const started = new WeakMap(), FILE_KEYS = ['blob', 'thumb', 'uploaded', 'updatedAt'];
const plain = x => { const { blob, thumb, uploaded, updatedAt, ...rest } = x; return structuredClone(rest); };
const track = (...recs) => recs.forEach(x => x && started.set(x, plain(x)));
// bring an object in step with a newer copy but keep the same objects inside it, as the screen's buttons and fields hold on to them
function adopt(o, v) {
  const both = (a, b) => a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b);
  if (Array.isArray(o)) { const old = new Map(o.map(x => [x?.id, x])); o.splice(0, o.length, ...v.map(x => x?.id != null && both(old.get(x.id), x) ? adopt(old.get(x.id), x) : x)); return o; }
  for (const k of Object.keys(o)) if (!(k in v) && !FILE_KEYS.includes(k)) delete o[k];
  for (const k of Object.keys(v)) o[k] = both(o[k], v[k]) ? adopt(o[k], v[k]) : v[k];
  return o;
}
// keys: save only these fields (the property's, where a screen may hold others it hasn't meant to save)
// v55: each property says which shape it is in, so a later version can tell an old record from a new one. Set when it is next saved; one without it is shape 0
const PROP_FMT = 1, fmtOf = (store, x) => { if (store === 'properties' && x && !(x.fmt >= PROP_FMT)) x.fmt = PROP_FMT; return x; };
async function saveRec(store, rec, keys) {
  const base = started.get(rec), mine = plain(rec);
  let edited = mine;
  if (keys && base) { edited = structuredClone(base); for (const k of keys) if (mine[k] === undefined) delete edited[k]; else edited[k] = mine[k]; }
  started.set(rec, structuredClone(edited)); // so a second save started before this one ends counts only its own changes
  let kept;
  const pid = store === 'properties' ? rec.id : rec.propertyId;
  try {
    // the property was deleted while this screen was open: nothing is saved, or it would come back empty or leave a room nobody can see
    if (store !== 'properties' && !await db.get('properties', pid).catch(() => true)) await propGone(pid); // can't tell: the save below says why
    kept = await db.update(store, rec.id, cur => {
      if (!cur) return store === 'properties' && base ? undefined : fmtOf(store, { ...rec, ...edited }); // new, or deleted elsewhere while this screen was open
      return fmtOf(store, mergeInto(cur, base, edited));
    });
    if (!kept) await propGone(pid);
  } catch (e) { started.set(rec, base ? merge3(edited, started.get(rec), base, true) : undefined); throw e; } // still to be saved: the next save tries again
  const now = plain(kept);
  adopt(rec, structuredClone(merge3(edited, plain(rec), now, true))); // what arrived meanwhile, without touching anything typed since
  started.set(rec, structuredClone(merge3(edited, started.get(rec), now, true)));
}
const saveProp = (P, keys) => saveRec('properties', P.p, keys);
// Leaves a screen whose property has gone from this phone, and says so (unless it was deleted here). Always throws, to stop the save
async function propGone(pid) {
  if (location.hash.split('/')[2] === pid) {
    const own = (await db.pending('properties:' + pid))?.deleted;
    if (location.hash.split('/')[2] === pid) { // nothing else has left the screen meanwhile
      document.querySelectorAll('dialog[open]').forEach(d => d.close());
      unsaved = null; location.replace('#/');
      if (!own) { const m = modal('<h3>Property deleted</h3><p>This property was deleted on another device, so it has gone from this phone too. If you were typing something here, it was not saved.</p><button class="btn primary block" id="goneok">OK</button>'); m.querySelector('#goneok').onclick = () => m.close(); }
    }
  }
  throw Object.assign(new Error('This property has been deleted'), { psGone: true });
}
// the stored record with the changes from base to mine made to it; its files and flags are left as they are. A field changed
// on both sides takes mine, or with mineWins false keeps what is stored
function mergeInto(cur, base, mine, mineWins = true) { const out = merge3(base, mine, cur, mineWins); for (const k of FILE_KEYS) if (k in cur) out[k] = cur[k]; else delete out[k]; return out; }
// Undo a change to the property (was -> now), keeping anything else that has changed since
const undoRec = async (store, was, now) => { await db.update(store, was.id, cur => cur && mergeInto(cur, now, was)); render(); };
const undoProp = async (was, now) => { await db.update('properties', was.id, cur => cur && mergeInto(cur, now, was)); render(); };
// A form's fields that were changed since it was drawn or last saved. The others may be out of date, so they aren't written.
const drawn = new WeakMap(), formVals = f => { const v = Object.fromEntries(new FormData(f)); f.querySelectorAll('[data-size]').forEach(x => { v[x.name] = sizeIn(x.value); }); return v; };
function typedIn(form, vals) {
  const was = drawn.get(form) || {}, out = {};
  for (const k of Object.keys(vals)) if (vals[k] !== was[k]) out[k] = vals[k];
  drawn.set(form, formVals(form));
  return out;
}
// after a save: show what arrived from another device in the fields that aren't being typed in
function showSaved(form, rec) {
  const was = drawn.get(form), now = formVals(form);
  for (const el of form.elements) { const k = el.name, size = 'size' in el.dataset, v = String((size ? sizeOut(rec[k]) : rec[k]) ?? ''); if (!k || el === document.activeElement || now[k] !== was?.[k] || !(k in rec) || el.value === v) continue; el.value = v; was[k] = size ? sizeIn(el.value) : el.value; }
}

// ---------- motion (v27): pulse to confirm, expand in place, instant tap feedback ----------
// All motion is short (under 0.3s) and switched off when the phone asks for reduced motion.
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let pulseQ = [];
// pulse the element(s) a selector finds once the next render has drawn them
function pulseAfter(sel) { pulseQ.push(sel); }
function pulse(el) {
  if (!el || reduceMotion()) return;
  el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
  el.addEventListener('animationend', () => el.classList.remove('pulse'), { once: true });
}
function runPulses() { const q = pulseQ; pulseQ = []; for (const sel of q) document.querySelectorAll(sel).forEach(pulse); }
// Expand the same element: the card or row you tap grows into the screen it opens, and shrinks back
// into it on the way back. Uses the browser's view transitions (Safari 18+); without them screens just swap.
let vtSrc = null, vtBack = false, navTap = null;
const VT_SKIP = '.bnav, .tabs, .top, .rbar, .wfoot, .wbar, .btn, .icon-btn, .seg, .chips, dialog';
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  vtSrc = a && !a.closest(VT_SKIP) ? a : null;
  vtBack = !!e.target.closest('.back');
  navTap = a && { back: !!a.closest('.back, .printbar') };
  const at = location.hash; if (navTap) setTimeout(() => { if (location.hash === at) navTap = null; }, 0); // a link to the screen already open goes nowhere, so the next Back isn't its doing
}, true);
window.addEventListener('popstate', () => { vtBack = true; });
// Doherty threshold: light up the tab you touch at once, before its screen has loaded
document.addEventListener('pointerdown', e => {
  const a = e.target.closest('.bnav a, .tabs a:not(.more)'); if (!a) return;
  a.parentElement.querySelectorAll('a.on').forEach(x => x.classList.remove('on')); a.classList.add('on');
}, true);
// Reveal with masks: drag across a before/after pair to wipe one photo into the other
function bindWipes() {
  document.querySelectorAll('.wipebox:not([data-b])').forEach(box => {
    box.dataset.b = '1';
    const r = box.querySelector('input'), set = v => { v = Math.max(0, Math.min(100, v)); box.style.setProperty('--x', v + '%'); r.value = v; };
    r.oninput = () => set(+r.value);
    const at = e => { const b = box.getBoundingClientRect(); set((e.clientX - b.left) / b.width * 100); };
    let drag = false;
    box.addEventListener('pointerdown', e => { drag = true; box.classList.add('drag'); try { box.setPointerCapture(e.pointerId); } catch {} at(e); }); // capture: a release outside the box still ends the drag
    box.addEventListener('pointermove', e => { if (drag) at(e); });
    const end = () => { drag = false; box.classList.remove('drag'); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end); box.addEventListener('lostpointercapture', end);
    // first time on screen after opening the tab: sweep across once to show it can be dragged
    if (document.body.classList.contains('navin') && !reduceMotion()) { set(100); requestAnimationFrame(() => { box.classList.add('sweep'); set(50); setTimeout(() => box.classList.remove('sweep'), 700); }); }
  });
  document.querySelectorAll('[data-vb]').forEach(b => { if (!b.onclick) b.onclick = () => b.parentElement.querySelector(`img[data-view="${b.dataset.vb}"]`)?.click(); });
}
function expandFrom(fromEl, d) {
  if (!fromEl || reduceMotion() || !d.animate) return;
  const a = fromEl.getBoundingClientRect(), b = d.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const s = a.width / b.width;
  d.animate([{ transformOrigin: 'top left', transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${s})`, opacity: .3 }, { transformOrigin: 'top left', transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' });
}
// show a just-taken photo in the tile you tapped straight away; the app shrinks and saves it after
function previewInto(el, file) {
  if (!el || !file) return;
  try { const u = URL.createObjectURL(file); el.classList.add('saving'); const im = new Image(); im.alt = ''; im.addEventListener('load', () => setTimeout(() => URL.revokeObjectURL(u), 5000), { once: true }); im.src = u; el.replaceChildren(im); } catch {} // no inline handler: the CSP blocks them
}

// ---------- router ----------
// A form with changes that aren't saved yet: leaving it asks first. { hash, dirty(), save() }
let unsaved = null;
window.addEventListener('hashchange', () => {
  if (!unsaved || location.hash === unsaved.hash || !unsaved.dirty()) { unsaved = null; return render(); }
  const to = location.hash, u = unsaved;
  history.pushState(null, '', u.hash); // stay on the form, with everything typed still in it
  if (document.querySelector('dialog.askleave')) return;
  const m = modal(`<h3>Save your changes?</h3><p>What you typed isn't saved yet.</p><button class="btn primary block" data-l="save">Save</button><button class="btn danger block" data-l="drop">Discard changes</button><button class="btn block" data-l="stay">Keep editing</button>`);
  m.classList.add('askleave');
  m.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { m.close(); if (b.dataset.l === 'save') u.save(); else if (b.dataset.l === 'drop') { u.drop?.(); unsaved = null; location.hash = to; } });
});
let routeState = {};
let lastHash = null;
// Where this screen was opened from, and how far down each screen had been scrolled. Going back to one puts it where it was: its Back arrow, the phone's
// own back, or finishing on a screen and landing on the one before. A tab or a link to it starts at the top. Never Settings or a walkthrough step
let cameFrom = '';
const scrolledTo = new Map(), keepsPlace = h => !/^#\/(settings|new|own|p\/[^/]+\/walk\/)/.test(h);
// one render at a time: a render asked for mid-render runs once the current one finishes
let rendering = null, renderAgain = false, erased = false; // erased: from another window, so this one shows nothing more
// A tap that redraws the screen it's on keeps its place, for a keyboard or VoiceOver: find the same control again and focus it.
// Never a box you type in, as that would bring the keyboard up
let lastTap = null;
document.addEventListener('click', e => { const el = e.target.closest?.('button, a, summary, input[type=checkbox], input[type=radio]'); lastTap = el && { el, at: Date.now(), touch: e.detail > 0 }; }, true);
function focusKey() {
  const act = document.activeElement, tap = lastTap && Date.now() - lastTap.at < 3000 ? lastTap : null;
  let el = act && act !== document.body && $app.contains(act) ? act : tap?.el;
  if (!el || !$app.contains(el) || (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/^(checkbox|radio)$/.test(el.type))) return null;
  const touch = !!tap?.touch, sel = [];
  for (let n = el; n && n !== $app; n = n.parentElement) {
    if (n.id) { sel.unshift('#' + CSS.escape(n.id)); break; }
    const at = [...n.attributes].filter(x => x.name.startsWith('data-') && x.name !== 'data-b' || (n === el && ['name', 'type', 'value', 'href'].includes(x.name)));
    if (at.length || n === el) sel.unshift(n.tagName.toLowerCase() + at.map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join(''));
  }
  return sel.length > 1 || /[#[]/.test(sel[0]) ? { sel: sel.join(' '), touch } : null;
}
function refocus(k) {
  if (!k || (document.activeElement && document.activeElement !== document.body) || document.querySelector('dialog[open]')) return;
  $app.querySelector(k.sel)?.focus({ preventScroll: true, ...(k.touch ? { focusVisible: false } : {}) });
}
// A screen reader is told the screen has changed: the title says where you are, and focus moves to the screen's heading (v54)
let pageTitle = '';
function announce(same) {
  const h = $app.querySelector('header.top h1, .walkfs h2, article.print h1, main h2');
  const ht = h ? (h.firstChild?.textContent || h.textContent).trim() : '';
  document.title = pageTitle || (ht && ht !== 'Point Survey' ? `${ht} · Point Survey` : 'Point Survey'); // Home's heading is the app's name: say it once
  if (same || !h || document.querySelector('dialog[open]')) return;
  const a = document.activeElement; if (a && a !== document.body && $app.contains(a) && a.isConnected) return; // the screen put focus somewhere itself
  if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
  h.focus({ preventScroll: true, focusVisible: false });
}
// Segmented controls say which option is on: aria-pressed follows the "on" class, however it was set
const segPress = b => { if (b.tagName === 'BUTTON' && b.parentElement?.matches('.seg[role="group"]')) { const v = String(b.classList.contains('on')); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); } };
new MutationObserver(ms => { for (const m of ms) { if (m.type === 'attributes') segPress(m.target); else for (const n of m.addedNodes) if (n.nodeType === 1) { segPress(n); n.querySelectorAll?.('.seg[role="group"] > button').forEach(segPress); } } })
  .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
function render() {
  if (erased) return Promise.resolve();
  if (rendering) { renderAgain = true; return rendering; }
  rendering = (async () => {
    try {
      do {
        renderAgain = false;
        const same = location.hash === lastHash, y = window.scrollY, prev = lastHash, back = !same && (navTap ? navTap.back : location.hash === cameFrom);
        lastHash = location.hash; if (!same) navTap = null;
        if (!same && prev !== null) { scrolledTo.set(prev || '#/', y); cameFrom = prev || '#/'; }
        const top = same ? y : back && keepsPlace(lastHash) ? scrolledTo.get(lastHash || '#/') || 0 : 0;
        const draw = async () => { document.body.classList.toggle('navin', !same); const k = same ? focusKey() : null; pageTitle = ''; await route(); announce(same); window.scrollTo(0, top); if (!same && location.hash === '#/settings' && !/^#\/p\//.test(prev || '') && document.getElementById('bkdue')) document.getElementById('bkhead')?.scrollIntoView(); /* what the red dot is about; a link from inside a property wants another part */ if (!same && !top && location.hash.endsWith('/checks/certs')) document.getElementById('certs')?.scrollIntoView(); bindWipes(); refocus(k); };
        if (!same && prev !== null && document.startViewTransition && !reduceMotion() && !document.querySelector('dialog[open]')) await viewTransition(draw, prev);
        else await draw();
        runPulses();
      } while (renderAgain);
    } finally { rendering = null; vtSrc = null; vtBack = false; }
  })();
  return rendering;
}
async function viewTransition(draw, prev) {
  const named = [];
  const name = (el, n) => { if (el) { el.style.viewTransitionName = n; named.push(el); } };
  const src = vtSrc && vtSrc.isConnected ? vtSrc : null;
  if (src) name(src, 'ps-expand'); // forward: the tapped card becomes the new screen
  else if (vtBack) name(document.querySelector('main'), 'ps-expand'); // back: the screen shrinks into its card
  document.documentElement.classList.toggle('vt-expand', !!(src || vtBack));
  let drawn = false;
  try {
    const t = document.startViewTransition(async () => {
      named.forEach(el => { el.style.viewTransitionName = ''; });
      drawn = true; await draw();
      if (src) name(document.querySelector('main'), 'ps-expand');
      else if (vtBack && prev) {
        // the first link to that screen that's on view (a property can be linked twice on Home)
        const card = [...document.querySelectorAll('a[href]')].find(a => { if (a.getAttribute('href') !== prev || a.closest(VT_SKIP)) return false; const r = a.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; });
        if (card) name(card, 'ps-expand');
      }
    });
    t.ready.catch(() => {}); // a second tap skips the first animation: that is not an error
    await t.updateCallbackDone;
    t.finished.finally(() => { named.forEach(el => { el.style.viewTransitionName = ''; }); document.documentElement.classList.remove('vt-expand'); });
  } catch (e) { named.forEach(el => { el.style.viewTransitionName = ''; }); document.documentElement.classList.remove('vt-expand'); if (!drawn) await draw(); }
}
// report previews: a table wider than the phone scrolls sideways on its own (on paper the wrapper does nothing)
const wrapTables = () => document.querySelectorAll('.print table').forEach(t => { if (t.closest('.gantt, .ptab, .tablewrap')) return; const w = document.createElement('div'); w.className = 'ptab'; t.replaceWith(w); w.appendChild(t); });
async function route() {
  dispose3d();
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[2] !== 'print') hiFree(); // left the reports: let the 1000 px copies go
  try {
    if (!parts.length) return await renderHome();
    if (parts[0] === 'new') return await renderPropForm();
    if (parts[0] === 'own') return await renderOwnForm();
    if (parts[0] === 'settings') return await renderSettings();
    if (parts[0] === 'p') {
      const P = await loadProp(parts[1]);
      if (!P) { location.hash = '#/'; toast("That property isn't on this phone"); return; }
      if (routeState.stagePid !== P.p.id) { routeState.stage = undefined; routeState.stagePid = P.p.id; } // a picked photo stage belongs to one property
      if (parts[2] === 'r') return await renderRoom(P, parts[3]);
      if (parts[2] === 'edit') return await renderPropForm(P.p);
      if (parts[2] === 'walk') return await renderWalk(P, parts[3], parts[4]);
      if (parts[2] === '3d') return await render3d(P);
      if (parts[2] === 'scan') return await render3d(P, parts[3]);
      if (parts[2] === 'print') { await renderPrint(P, parts[3] || 'builder', parts[4]); wrapTables(); hiRes(); return; }
      return await renderProp(P, parts[2] || 'overview');
    }
    renderHome();
  } catch (e) { console.error(e); $app.innerHTML = `<div class="pad"><h2>This screen couldn't open</h2><p class="muted">${e?.name === 'VersionError' ? 'The app has updated in another window. Close this one and open the app again to finish the update.' : saveFailed ? 'Your last change was not saved, so make it again once the app opens. Everything saved before it is still on this phone.' : 'Your data is safe.'} Go back and try again. If it keeps happening, send us the details: tap Copy details and paste them into a message.</p><div class="btnrow"><a class="btn primary" href="#/">Home</a><a class="btn" href="#/settings">Settings and backup</a>${parts[0] === 'p' && parts[1] && parts[2] !== 'edit' ? `<a class="btn" href="#/p/${esc(parts[1])}/edit">Edit this property</a>` : ''}</div><details style="margin-top:16px"><summary>Details</summary><pre id="errtxt">${esc(`${RELEASE} · ${location.hash.replace(/\/p\/[^/]+/, '/p/…') || '#/'}\n${e?.stack || e}`)}</pre></details><button type="button" class="btn" id="errcopy">${ic('copy')} Copy details</button></div>`; logErr(e, 'screen'); document.getElementById('errcopy').onclick = () => copyText(document.getElementById('errtxt').textContent); }
}

function topbar(title, back, right = '', sub = '') {
  return `<header class="top">${back ? `<a class="back" href="${back}" aria-label="Back">${ic('chevron-left', 'l')}</a><h1>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</h1>` : `<div class="brandmark"><span class="logo">${ic('house')}</span><h1>${esc(title)}</h1></div>`}<div class="top-r">${right}</div></header>`;
}

// Is a backup due? Only when there is something to lose and neither sync nor a backup is under 3 days old.
// A file for every property on the phone counts as a backup of the whole phone, as of the oldest of them (v55): set is that time
async function backupDue() {
  const rec = await db.get('settings', 'lastBackup');
  const gone = new Set(), live = (await db.all('properties')).filter(p => !p.deleted || !gone.add(p.id));
  const each = live.map(p => rec?.props?.[p.id]), set = live.length && each.every(Boolean) ? each.sort()[0] : '', last = [rec?.at, set].filter(Boolean).sort().at(-1);
  const any = live.length || (await db.all('photos')).some(x => !gone.has(x.propertyId));
  const synced = syncState.user && syncState.lastSync && Date.now() - new Date(syncState.lastSync) < 3 * 864e5;
  return { last, set, due: !!(any && !synced && (!last || Date.now() - new Date(last) > 3 * 864e5)) };
}
// ---------- home ----------
// One property whose record is damaged must not take the others down with it: each is worked out on its own, and one that can't be is set aside
const tryProp = (p, fn, or) => { try { return fn(p); } catch (e) { console.error('Property', p?.id, e); return or; } };
const byNew = (a, b) => String(b.created || '').localeCompare(String(a.created || ''));
const badCard = p => `<div class="card prop-bad" data-bad="${esc(p.id)}" data-q="${esc(String(p.address || '').slice(0, 300).toLowerCase())}"><b>${esc(String(p.address || 'A property').slice(0, 120))}</b><p class="muted">This property can't be shown: its record is damaged. The others are not affected. Back up in Settings before you delete it, in case it can be put right.</p><button type="button" class="btn danger small" data-baddel="${esc(p.id)}">${ic('trash-2', 's')} Delete this property</button></div>`;
async function renderHome() {
  const props = (await db.all('properties')).filter(p => !p.deleted).sort(byNew);
  // v55: counted, and one cover read each, not every photo on the phone
  const pcs = new Map(await Promise.all(props.map(async p => [p.id, [await db.count('photos', p.id).catch(() => 0), await db.cover(p.id).catch(() => null)]])));
  const stale = (await backupDue()).due;
  const groups = [['Pipeline', ['viewing', 'offer', 'accepted']], ['In works', ['bought', 'works']], ['Let', ['let']]];
  const view = props.length > 1 && localStorage.getItem('ps-homeview') === 'numbers' ? 'numbers' : 'cards';
  const pf = view === 'numbers' ? await portfolioHtml(props) : '';
  const hour = new Date().getHours();
  $app.innerHTML = topbar('Point Survey', null, `${syncBadge()}<a class="icon-btn${stale || syncState.second ? ' todo' : ''}" href="#/settings" aria-label="${stale ? 'Settings: a backup is due' : syncState.second ? 'Settings: finish signing in' : 'Settings'}">${ic('settings')}</a>`) + `
  <main class="pad">
    <div class="hello"><h2>Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}</h2><p>${props.length ? `${props.length} propert${props.length === 1 ? 'y' : 'ies'} on this phone` : 'Viewings, refurbs and reports in one place'}</p></div>
    ${props.length > 1 ? `<div class="summary">${groups.map(([l, ss]) => `<div><b>${props.filter(p => ss.includes(p.status)).length}</b>${l}</div>`).join('')}</div>` : ''}
    ${(() => { const all = props.flatMap(p => tryProp(p, () => dueOf(p).map(d => ({ ...d, p })), [])), reg = all.filter(d => d.what === 'Landlord register' && d.due === '9996');
      // let houses not on the landlord register, with no date to register by: one line between them, not one each (v54)
      const due = (reg.length > 1 ? [...all.filter(d => !reg.includes(d)), { p: reg[0].p, to: 'checks/certs', what: 'Landlord register', n: reg.length, due: '9996', sub: `${reg.length} let houses not registered yet: ${andList(reg.slice(0, 3).map(d => d.p.address || 'a property'))}${reg.length > 3 ? ' and more' : ''}. Add each number once registered` }] : all).sort((a, b) => String(a.due).localeCompare(String(b.due))), now = due.filter(d => d.over), later = due.filter(d => !d.over), keep = later.length > 4 ? 3 : 4;
      const row = ({ p, over, to, what, sub, n }) => `<a class="todo-row ${over ? 'bad' : ''}" href="#/p/${p.id}/${to}"><b>${ic(over ? 'triangle-alert' : 'calendar-plus')}</b><span>${esc(what)} · ${n ? `${n} let houses` : esc(p.address)}<br><small>${esc(sub)}</small></span>${ic('chevron-right')}</a>`;
      setTimeout(() => { const b = document.getElementById('duemore'); if (b) b.onclick = () => { b.insertAdjacentHTML('beforebegin', later.slice(keep).map(row).join('')); b.previousElementSibling.focus(); b.remove(); }; });
      return due.length ? `<h3>Certificates and deposits due</h3><div class="todo-list" id="due">${[...now, ...later.slice(0, keep)].map(row).join('')}${later.length > keep ? `<button class="todo-row more" id="duemore"><span>Show ${later.length - keep} more, not due yet</span>${ic('chevron-down')}</button>` : ''}</div>` : ''; })()}
    ${props.length > 1 ? `<div class="seg" role="group" aria-label="View"><button data-hv="cards" aria-pressed="${view === 'cards'}" class="${view === 'cards' ? 'on' : ''}">Properties</button><button data-hv="numbers" aria-pressed="${view === 'numbers'}" class="${view === 'numbers' ? 'on' : ''}">Portfolio numbers</button></div>` : ''}
    ${view === 'numbers' ? pf : ''}
    ${view === 'numbers' ? '' : `${props.length > 4 ? `<label class="search">${ic('search', 's')}<input id="q" type="search" placeholder="Search address or postcode" aria-label="Search properties"></label>` : ''}
    ${props.length ? '' : `<div class="empty">${ic('house')}<b>No properties yet</b><p>Add one before a viewing. Everything saves on this phone as you go and works without signal.</p></div>`}
    <div class="cards">
    ${props.map(q => tryProp(q, p => {
      const [pc, cover] = pcs.get(p.id) || [0, null];
      const soon = p.viewDate && p.viewDate >= today() ? `Viewing ${dmy(p.viewDate)}` : '';
      const dsa = p.status === 'accepted' ? daysSinceAccepted(p) : null, nx = p.status === 'accepted' ? nextMilestone(p) : null;
      return `<a class="card prop st-${esc(p.status || 'viewing')}" href="#/p/${p.id}" data-q="${esc(`${p.address} ${p.postcode || ''} ${p.agent || ''}`.toLowerCase())}">${cover ? `<img class="cover" src="${photoUrl(cover)}" alt="">` : `<span class="nocover">${ic('house')}</span>`}
        <div class="prop-b"><div class="prop-top"><b>${esc(p.address)}</b><span class="pill ${p.status}">${esc(statusLabel(p.status))}</span></div>
        <div class="prop-meta">${[esc(p.postcode || ''), p.price ? gbp(p.price) : '', `${pc} photo${pc === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}</div>
        ${soon || dsa !== null ? `<div class="tags">${soon ? `<span class="tag warn">${ic('calendar-plus')}${soon}</span>` : ''}${dsa !== null ? `<span class="tag">${ic('handshake')}Day ${dsa} since accepted${nx ? ' · next: ' + esc(nx[1].split(',')[0]) : ''}</span>` : ''}</div>` : ''}</div></a>`;
    }, badCard(q))).join('')}
    <p class="muted" id="qnone" hidden>No property matches that search.</p>
    </div>`}
    <a class="btn primary block big" href="#/new">${ic('plus')} New property</a>
    <a class="btn block" href="#/own" id="addown">${ic('house')} Add a house I already own</a>
    ${props.some(p => p.demo || String(p.address || '').startsWith('DEMO ')) ? '' : `<button class="btn block" id="demo" ${demoBusy ? 'disabled' : ''}>${demoBusy ? 'Building demo…' : `${ic('sparkles')} Load a demo property to explore`}</button>`}
    ${isStandalone() ? '' : `<div class="install">${ic('info')}<span><b>Install first:</b> in Safari tap Share, then <b>Add to Home Screen</b>, and only use it from the Home Screen icon. The installed app keeps its own data, separate from Safari, so anything entered here in Safari won't appear in it.</span></div>`}
  </main>`;
  const dm = document.getElementById('demo'); if (dm) dm.onclick = async () => { if (demoBusy) return; dm.disabled = true; dm.textContent = 'Building demo…'; try { const id = await loadDemo(); location.hash = `#/p/${id}`; } catch (e) { alert('Could not build the demo: ' + e.message); render(); } };
  document.querySelectorAll('[data-baddel]').forEach(b => b.onclick = async () => { const p = props.find(x => x.id === b.dataset.baddel); if (p && await sure({ title: `Delete ${String(p.address || 'this property').slice(0, 120)}?`, body: 'With its rooms and photos. It goes from this phone and from sync.', ok: 'Delete property' })) await deleteProperty(p); });
  document.querySelectorAll('[data-hv]').forEach(b => b.onclick = () => { localStorage.setItem('ps-homeview', b.dataset.hv); render(); });
  document.querySelectorAll('[data-pfst]').forEach(b => b.onclick = () => { routeState.pfSt = b.dataset.pfst; render(); });
  const px = document.getElementById('pfcsv'); if (px) px.onclick = () => portfolioCsv();
  const ps = document.getElementById('pfsort'); if (ps) ps.onchange = () => { routeState.pfSort = ps.value; render(); };
  const qi = document.getElementById('q');
  if (qi) qi.oninput = () => { const v = qi.value.trim().toLowerCase(); let n = 0; document.querySelectorAll('.card.prop, .card.prop-bad').forEach(c => { const hit = !v || c.dataset.q.includes(v); c.hidden = !hit; n += hit; }); document.getElementById('qnone').hidden = n > 0; };
}
// Portfolio numbers: every property's deal figures side by side, and the cash tied up in the ones you own
const PF_GROUPS = [['all', 'All', null], ['pipe', 'Pipeline', ['viewing', 'offer', 'accepted']], ['works', 'In works', ['bought', 'works']], ['let', 'Let', ['let']], ['passed', 'Passed', ['passed']]];
const isOwned = p => ['bought', 'works', 'let'].includes(p.status);
// One property's figures as the portfolio shows them. Blank ('') where it shows a dash.
// value: a recorded valuation, else the end value typed on the Deal tab, else the price. loan: the one you have, else the one planned. rec: both are real, not planned
function pfRow(p, c, spent, owed = 0) {
  const { a, d } = c, price = dealPrice(p), ready = c.hasGdv && !!price, val = num(p.refi?.valuation), netOk = c.hasRent && (ready || a.loanBy === 'actual' || d.fund === 'cash'); // with no end value and no real loan the mortgage is unknown, so the net is too
  const value = val || num(d.gdv) || (c.simple ? price : 0), real = a.loanBy === 'actual', noLoan = d.fund === 'cash' && !real, loanOk = real || noLoan || (d.fund === 'btl' ? !!price : !!num(d.gdv)), hold = value > 0 && loanOk;
  // a house you own but don't let yet has no rent coming in, while its loan, insurance and licence still cost money. The totals and its card count that, not the rent hoped for
  // v55: a house still on its bridge: what is in it now, what comes back at refinance, and the bridge's own interest, not the mortgage to come, in the profit
  const preRefi = isOwned(p) && !c.simple && !real && !!price, bridgeY = preRefi ? a.bridgeLoan * num(d.bridgeRate) / 100 * 12 : 0, cost = preRefi ? bridgeY : a.interest;
  const earning = p.status === 'let' && c.hasRent, costly = isOwned(p) && !earning, profit = (costly ? -(cost + num(d.insurance) + num(d.licence)) : a.net + a.interest - cost) / 12 || 0;
  const loanNow = real ? num(p.refi?.loan) || a.refiLoan : noLoan ? 0 : a.refiLoan, rateNow = real && num(p.refi?.rate) ? num(p.refi.rate) : num(d.refiRate), pay = loanNow > 0 && rateNow > 0 ? loanNow * rateNow / 100 / 12 : 0;
  return { p, c, spent, owed, preRefi, inNow: preRefi ? a.peak : ready ? a.leftIn : 0, back: preRefi && ready ? a.peak - a.leftIn : 0, backBy: preRefi && p.completion && num(d.months) ? addMonths(p.completion, num(d.months)) : '', lender: real ? p.refi?.lender || '' : '', rateNow: pay ? rateNow : '', pay, cover: pay && num(d.rent) ? num(d.rent) / pay : 0, ready, netOk, earning, costly, profit, profitOk: isOwned(p) && hold || (!costly && netOk), value, valueBy: val ? 'Valuation' : num(d.gdv) ? 'End value, planned' : value ? 'Price' : '', loan: loanOk ? a.refiLoan : 0, loanOk, loanBy: !loanOk ? '' : real ? 'Actual' : noLoan ? 'None' : 'Planned', hold, equity: value - a.refiLoan, ltv: hold ? a.refiLoan / value : 0, rec: hold && !!val && (real || noLoan),
    roi: !ready || !c.hasRent ? '' : a.leftIn > 0 ? Number((a.roi * 100).toFixed(1)) : a.net > 0 ? 'All out' : '', yld: c.hasRent && price ? Number((a.gross * 100).toFixed(1)) : '' };
}
async function portfolioRows(props, prefs) {
  const [rooms, works, receipts] = await Promise.all([db.all('rooms'), db.all('works'), db.all('receipts').catch(() => [])]);
  const rows = props.map(q => tryProp(q, p => {
    const P = { p, rooms: rooms.filter(r => r.propertyId === p.id), works: works.filter(w => w.propertyId === p.id), photos: [], utils: [] };
    const spent = spentOf(P, receipts.filter(x => x.propertyId === p.id));
    const c = dealCalc(P, prefs, spent, actualsOf(receipts.filter(x => x.propertyId === p.id && !isWorksCost(x)))), owed = Math.max(0, contractSum(P) - sumAmt(paidPays(p).filter(x => !x.builderId || x.builderId === p.contractor)));
    return pfRow(p, c, spent, owed);
  }, null)), good = rows.filter(Boolean);
  good.bad = props.filter((p, i) => !rows[i]); // left out of every total, and named
  return good;
}
// What you own, added up. Every house whose debt is counted has its costs in the profit too; a house with no value is left out of both.
// The profit is added up in pence and rounded once, here, so every screen and the spreadsheet give the same figure
function pfTotals(rows) {
  const own = rows.filter(r => isOwned(r.p)), H = own.filter(r => r.hold), lets = own.filter(r => r.earning), net = lets.filter(r => r.hold), idle = H.filter(r => r.costly), sum = (L, f) => L.reduce((t, r) => t + Math.round(f(r)), 0);
  const value = sum(H, r => r.value), debt = sum(H, r => r.loan);
  return { own, H, lets, net, value, debt, equity: value - debt, ltv: value ? debt / value : 0, rent: Math.round(lets.reduce((t, r) => t + num(r.c.d.rent), 0)), profit: Math.round(H.reduce((t, r) => t + r.profit, 0)), idle, planned: H.filter(r => !r.rec), out: own.filter(r => !r.hold) };
}
const fixedEnds = props => props.filter(p => isOwned(p) && /^\d{4}-\d{2}-\d{2}$/.test(p.refi?.productEnd || '')).sort((a, b) => a.refi.productEnd.localeCompare(b.refi.productEnd));
function pfTotalsHtml(rows, props) {
  const t = pfTotals(rows), F = fixedEnds(props), now = today(), names = L => L.map(r => esc(r.p.address)).join(', ');
  if (!t.own.length) return '';
  const when = e => { const m = Math.round((new Date(e) - new Date(now)) / 864e5 / 30.44); return e < now ? 'Ended' : m < 1 ? 'Ends this month' : `Ends in ${m} month${m === 1 ? '' : 's'}`; };
  return `<h3 class="first">What you own <span class="pill plain">${t.own.length}</span></h3><div class="stats" id="pftot">
    <div class="stat"><span>${gbp(t.value)}</span>value</div><div class="stat"><span>${gbp(t.debt)}</span>debt</div><div class="stat"><span>${gbp(t.equity)}</span>equity${gl('equity')}</div>
    <div class="stat"><span>${t.value ? pc1(t.ltv) : '—'}</span>overall LTV${gl('ltv')}</div><div class="stat"><span>${gbp(t.rent)}</span>rent a month${t.lets.length ? `<br><small>${t.lets.length} let</small>` : ''}</div><div class="stat ${t.profit < 0 ? 'bad' : ''}"><span>${t.H.length ? gbp(t.profit) : '—'}</span>profit a month${gl('profit')}${t.out.length ? `<br><small>leaving out ${t.out.length}</small>` : ''}</div></div>
    ${t.idle.length ? `<p class="hint" id="pfidle">The profit counts the loan interest, insurance and licence on ${t.idle.length === 1 ? 'a house' : `${t.idle.length} houses`} with no rent coming in yet: ${t.idle.map(r => `${esc(r.p.address)} (${gbp(-r.profit)} a month)`).join(', ')}.</p>` : ''}
    ${t.planned.length ? `<p class="hint" id="pfplan">Planned end value or loan, not a recorded one: ${names(t.planned)}. Record the valuation and the loan on the Deal tab.</p>` : ''}${t.out.length ? `<p class="hint warn" id="pfout">Left out of value, debt and profit, as there is no value yet: ${names(t.out)}.</p>` : ''}
    ${F.length ? `<h3>Fixed rates ending${gl('fixedend')}</h3><div class="todo-list" id="fixends">${F.map(p => `<a class="todo-row ${p.refi.productEnd < now ? 'bad' : ''}" href="#/p/${p.id}/deal"><b>${ic(p.refi.productEnd <= addMonths(now, 4) ? 'triangle-alert' : 'calendar-plus')}</b><span>${dmy(p.refi.productEnd)} · ${esc(p.address)}<br><small>${when(p.refi.productEnd)}${num(p.refi.loan) ? ` · ${gbp(num(p.refi.loan))}${num(p.refi.rate) ? ` at ${num(p.refi.rate)}%` : ''}` : ''}</small></span>${ic('chevron-right')}</a>`).join('')}</div>` : ''}
    <h3>All properties</h3>`;
}
// The whole portfolio as a spreadsheet: the same rows as the screen, in whole pounds. No tenant, agent or builder names; the lender of a mortgage in place (v55)
async function portfolioCsv() {
  const prefs = await getPrefs(), props = (await db.all('properties')).filter(p => !p.deleted).sort(byNew), rows = await portfolioRows(props, prefs), T = pfTotals(rows), certs = COMPLIANCE.filter(c => c.months), r0 = (ok, v) => ok ? Math.round(v) : '';
  const day = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '';
  if (!rows.length) return toast('No properties to export yet');
  const dep = p => { const t = p.tenancy || {}, x = depositCheck(t); return !(num(t.deposit) > 0) ? '' : x ? x.what === 'Deposit not protected' && day(x.due) && x.due < '9000' ? `Not protected: ${x.tone === 'bad' ? 'was due' : 'due by'} ${x.due}` : x.what : `Protected ${day(t.depProtected)}`.trim(); };
  const cert = (p, c) => { const v = (p.compliance || {})[c.key] || {}, dd = certDue(c, v); return dd ? dd.due : v.s === 'na' ? 'N/A' : v.s === 'done' ? 'Done, no date' : ''; };
  const head = ['Address', 'Postcode', 'Status', 'Price £', 'Price is', 'Works budget £', 'Works in the deal £', 'Works spent £', 'Value £', 'Value is', 'Loan £', 'Loan is', 'Equity £', 'LTV %', 'Rent £ a month', 'Profit £ a month', 'Yield on all-in cost %', 'Return %', 'Money left in £', 'Paid for with', 'Verdict', 'Limit that meets the targets £', 'Completion', 'Mortgage or refinance date', 'Fixed rate ends', ...certs.map(c => `${certName(c)} expires`), 'Deposit', 'Profit is', 'Works note', 'Limit note', 'Cash in now £', 'Lender', 'Mortgage rate %', 'Mortgage payment £ a month', 'Rent cover %'];
  const line = r => { const { p, c } = r; return [p.address, p.postcode, statusLabel(p.status), dealPrice(p) || '', dealPrice(p) ? { asking: 'Asking', paid: 'Paid', agreed: 'Agreed', offer: 'Offered, not agreed', mine: 'Your figure' }[priceIs(p)] : '', num(p.budget) || '', Math.round(c.works), Math.round(r.spent), r0(r.value, r.value), r.valueBy, r0(r.loanOk, r.loan), r.loanBy, r0(r.hold, r.equity), r.hold ? Number((r.ltv * 100).toFixed(1)) : '', num(c.d.rent) || '', r0(r.profitOk, r.profit), r.yld, r.roi, r0(r.ready, c.a.leftIn), FUNDS.find(f => f[0] === c.d.fund)[1], VERDICT[c.rag] || '', isOwned(p) || !c.meets ? '' : c.maxOffer || '', day(p.completion), day(p.refi?.date), day(p.refi?.productEnd), ...certs.map(x => cert(p, x)), dep(p), !r.profitOk ? '' : !isOwned(p) ? 'Planned' : !r.hold ? 'Not in the total: no value yet' : r.costly ? 'Costs only: no rent yet' : 'After rent and costs', worksWhy(c), isOwned(p) ? '' : capSay(c), isOwned(p) && (r.preRefi || r.ready) ? Math.round(r.inNow) : '', r.lender, r.rateNow, r.pay ? Math.round(r.pay) : '', r.cover ? Math.round(r.cover * 100) : '']; };
  const at = (o) => head.map((h, i) => i ? o[h] ?? '' : `Total, the ${T.own.length} you own`);
  await saveCsv([head, ...rows.map(line), [], at({ 'Value £': T.value, 'Loan £': T.debt, 'Equity £': T.equity, 'LTV %': T.value ? Number((T.ltv * 100).toFixed(1)) : '', 'Rent £ a month': T.rent, 'Profit £ a month': T.H.length ? T.profit : '' }),
    ...(T.H.length > 1 ? [['The profit total is added up in pence, then rounded once, so it can be £1 away from the rows added up.']] : []), ...(T.out.length ? [[`Left out of the value, debt and profit totals, as there is no value yet: ${T.out.map(r => r.p.address).join(', ')}`]] : []),
    ...(T.planned.length ? [['The total includes planned values or loans where nothing real is recorded yet: see the "Value is" and "Loan is" columns.']] : [])], `point-survey-portfolio-${today()}`);
}
async function portfolioHtml(props) {
  const prefs = await getPrefs(), rows = await portfolioRows(props, prefs);
  const st = routeState.pfSt || 'all', sort = routeState.pfSort || 'new', grp = PF_GROUPS.find(g => g[0] === st) || PF_GROUPS[0];
  const shown = rows.filter(r => !grp[2] || grp[2].includes(r.p.status));
  const vOrd = { g: 0, a: 1, r: 2, '': 3 }, big = Number.MAX_SAFE_INTEGER;
  const by = { new: (a, b) => byNew(a.p, b.p), verdict: (a, b) => vOrd[a.c.rag] - vOrd[b.c.rag], leftin: (a, b) => (a.ready ? a.c.a.leftIn : big) - (b.ready ? b.c.a.leftIn : big), roi: (a, b) => (b.ready && b.c.hasRent ? b.c.a.roi : -big) - (a.ready && a.c.hasRent ? a.c.a.roi : -big), maxbid: (a, b) => (isOwned(b.p) || !b.c.meets ? -1 : b.c.maxOffer) - (isOwned(a.p) || !a.c.meets ? -1 : a.c.maxOffer), net: (a, b) => (b.profitOk ? b.profit : -big) - (a.profitOk ? a.profit : -big) }[sort] || (() => 0);
  shown.sort(by);
  const owned = rows.filter(r => isOwned(r.p));
  const leftIn = owned.filter(r => r.ready).reduce((t, r) => t + r.c.a.leftIn, 0), unpaid = r => !r.ready && !!r.value && !dealPrice(r.p), noGdv = owned.filter(r => !r.ready && !unpaid(r)).length, noPaid = owned.filter(unpaid).length; // a value but no price paid: nothing to work the cash left in out from
  const lets = rows.filter(r => r.p.status === 'let');
  const rentY = lets.reduce((t, r) => t + num(r.c.d.rent) * 12, 0), T = pfTotals(rows), netIn = T.H, noNet = T.lets.length - T.net.length; // a let with no rent typed has no net to miss
  const owedAll = owned.reduce((t, r) => t + r.owed, 0);
  const roiTxt = r => r.roi === '' ? '—' : typeof r.roi === 'number' ? r.roi.toFixed(1) + '%' : r.roi;
  return `${rows.bad.length ? `<p class="hint warn" id="pfbad">Left out of these figures, as the record is damaged: ${rows.bad.map(p => esc(String(p.address || 'a property').slice(0, 120))).join('; ')}. See Properties.</p>` : ''}${pfTotalsHtml(rows, props.filter(p => !rows.bad.includes(p)))}<div class="stats">
    ${(pre => pre.length ? `<div class="stat" id="pfnow"><span>${gbp(owned.reduce((t, r) => t + r.inNow, 0))}</span>cash in now<br><small>${gbp(pre.reduce((t, r) => t + r.back, 0))} back at refinance${pre.length === 1 && pre[0].backBy ? ` (${new Date(pre[0].backBy + 'T12:00:00').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })})` : ''}</small></div>` : '')(owned.filter(r => r.preRefi))}
    <div class="stat"><span>${gbp(leftIn)}</span>cash left in ${owned.some(r => r.preRefi) ? 'after refinance' : 'owned properties'}${noGdv ? `<br><small>${noGdv} without an end value</small>` : ''}${noPaid ? `<br><small>leaving out ${noPaid} with no purchase price</small>` : ''}</div>
    <div class="stat"><span>${gbp(rentY)}</span>rent a year (let)${lets.length ? `<br><small>${netIn.length ? gbp(T.profit) + ' net cash a month' : ''}${noNet ? `${netIn.length ? ', leaving out ' : 'Net cash needs an end value: '}${noNet}${netIn.length ? ' without an end value' : ' missing'}` : ''}</small>` : ''}</div>
    <div class="stat ${owedAll ? '' : 'good'}"><span>${gbp(owedAll)}</span>still to pay builders</div></div>
  <div class="chips">${PF_GROUPS.map(([k, l, ss]) => { const n = rows.filter(r => !ss || ss.includes(r.p.status)).length; return n || k === 'all' ? `<button data-pfst="${k}" class="${k === st ? 'on' : ''}">${l} <small>${n}</small></button>` : ''; }).join('')}</div>
  <label class="pfsort">Sort by<select id="pfsort">${[['new', 'Newest'], ['verdict', 'Verdict'], ['leftin', 'Least cash left in'], ['roi', 'Best return on cash'], ['net', 'Most net cash a month'], ['maxbid', 'Highest max bid']].map(([k, l]) => `<option value="${k}" ${k === sort ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <div class="cards">${shown.map(r => `<a class="card pfrow" href="#/p/${r.p.id}/deal"><div class="prop-top"><b>${esc(r.p.address)}</b><span class="vb ${r.c.rag}">${r.c.rag ? { g: 'GO', a: 'MAYBE', r: 'NO' }[r.c.rag] : '—'}</span></div>
    <div class="pfgrid"><div><span>${dealPrice(r.p) ? gbp(dealPrice(r.p)) : '—'}</span>${onAsking(r.p) ? 'asking price' : 'price'}</div><div><span>${gbp(r.c.works)}</span>works</div><div><span>${r.ready ? gbp(r.c.a.leftIn) : '—'}</span>${r.c.simple ? 'put in' : 'left in'}</div><div><span>${roiTxt(r)}</span>${isLetAt(r.p) ? 'return' : 'return when let'}</div>${isOwned(r.p) ? `<div><span>${r.profitOk ? gbp(r.profit) : '—'}</span>net a month${r.costly && r.profitOk ? ' (no rent yet)' : ''}</div>` : r.c.hasRent && !r.c.meets ? `<div><span>—</span>no price meets your targets</div>` : `<div><span>${r.c.over ? gbp(r.c.ask) : r.c.maxOffer ? gbp(r.c.maxOffer) : '—'}</span>${r.c.over ? `${num(r.p.asking) ? 'asking' : 'price'} is within your limit of ${gbp(r.c.maxOffer)}` : 'max bid'}${(r.c.unsized || r.c.gap || r.c.cov.low || r.c.cov.few) && r.c.maxOffer ? ' (provisional)' : ''}</div>`}<div><span class="pill ${r.p.status}">${esc(statusLabel(r.p.status))}</span></div>${isOwned(r.p) ? `<div><span>${r.value ? gbp(r.value) : '—'}</span>${r.valueBy === 'Price' ? 'value (price)' : r.valueBy === 'Valuation' || !r.value ? 'value' : 'end value'}</div><div><span>${r.loanOk ? gbp(r.loan) : '—'}</span>${r.loanBy === 'Planned' ? 'planned loan' : 'loan'}</div><div><span>${r.hold ? pc1(r.ltv) : '—'}</span>LTV</div>` : ''}</div>${worksWhy(r.c) ? `<p class="hint warn">${worksWhy(r.c)}</p>` : ''}${!isOwned(r.p) && r.ready && capSay(r.c) ? `<p class="hint warn">${capSay(r.c)}</p>` : ''}</a>`).join('') || '<p class="muted">No properties here.</p>'}</div>
  <button type="button" class="btn block" id="pfcsv">${ic('download')} Export to a spreadsheet</button>
  ${glWords(['verdict', 'leftin', 'roi', 'maxbid'])}
  <p class="hint">Figures come from each property's Deal tab. Return is net cash a year on cash left in after refinance, or on the cash put in for a mortgage or cash purchase. Verdicts are judged on each property's targets: <a class="linkb" href="#/settings">see the defaults in Settings</a>. Let properties use the tenancy rent.</p>`;
}
const statusLabel = s => ({ viewing: 'Viewing', offer: 'Offer made', accepted: 'Offer accepted', bought: 'Bought', works: 'Works', let: 'Let', passed: 'Passed' }[s] || s);
const isStandalone = () => window.Capacitor?.isNativePlatform?.() || matchMedia('(display-mode: standalone)').matches || navigator.standalone;

// ---------- plain words: a "?" beside a term, or a list of them, opens a short explanation ----------
// key: [title, explanation, words that find it in checklist, paperwork and works text]
const GLOSS = {
  verdict: ['Go, maybe or no', 'GO means the figures meet the targets shown under it. MAYBE means it misses them but could be put right, or that something is still unknown or a problem has been flagged. NO means it is well short. It judges the money, not whether you should buy.'],
  fund: ['How you pay for it', 'Bridge: a short-term loan buys the house, then a normal mortgage replaces it once the work is done. Buy-to-let mortgage: an ordinary landlord mortgage from the day you buy. Cash: no loan at all.'],
  allin: ['All-in cost', 'Everything the house costs you: the price, stamp duty, fees, works, bills while it is empty and the cost of the loans.'],
  peak: ['Cash needed before refinance', 'The most of your own money the deal ties up before the new mortgage pays some of it back. It leaves out bridge interest that is only paid at the end.'],
  cashneeded: ['Cash you need', 'Your own money to buy the house and do it up: the deposit (or the whole price if you pay cash), stamp duty, legal and survey fees, and the works with contingency.'],
  leftin: ['Money left in', 'Your own money still in the house after the new mortgage pays you back. Less left in means more to spend on the next one.'],
  profit: ['Profit a month (net cash)', 'What is left from the rent after mortgage interest, management, empty weeks, repairs, insurance and the licence. It is before tax.'],
  roi: ['Return on your cash (ROI)', "A year's profit as a share of your own money in the house. £3,000 a year on £50,000 put in is 6%. Compare it with what the money would earn in savings."],
  yield: ['Yield', "A year's rent as a share of what the house cost you in total, before any running costs. It is a quick way to compare houses, not your profit."],
  gdv: ['End value (GDV)', 'What the house should be worth once the work is done. Check what similar houses nearby have sold for: the bridge, refinance and money left in all hang on it.'],
  ltv: ['LTV (loan to value)', 'The loan as a share of the price or value. A 75% LTV mortgage on a £100,000 house is £75,000, so the other £25,000 is yours.'],
  bridge: ['Bridging loan', 'A short-term loan used to buy quickly, or to buy a house no ordinary lender will accept yet. Interest is charged by the month and it costs far more than a mortgage, so it is paid off as soon as the house can be refinanced or sold.'],
  bridgeworks: ['Refurbishment bridge', 'Some bridging lenders also lend part of the cost of the works, paid out as the works are done. Here interest is charged on that part for the whole term, to be safe. An exit fee is a % of the loan paid when it is repaid; a minimum term means you pay that many months of interest even if you refinance sooner. Leave them at 0 for a plain bridge.'],
  retained: ['Retained interest', 'The lender keeps the interest back from the loan on day one instead of billing you each month. You get less to start with, so you need more cash to buy.'],
  refi: ['Refinance', 'Swapping one loan for another. Here, a normal mortgage based on the finished value pays off the bridge. Many lenders want you to have owned the house for six months first.'],
  deposit: ['Deposit', 'The part of the price you pay yourself. Buy-to-let lenders usually want at least 20% to 25%.'],
  io: ['Mortgage rate', 'The yearly interest rate. The app assumes interest-only: you pay the interest each month and still owe the whole loan at the end.'],
  productfee: ['Product fee', "The lender's charge for the mortgage deal, here as a share of the loan. Paid up front, or added to the loan so you pay interest on it."],
  stress: ['Stress rate', "The lender doesn't check the rent against your real rate but against a higher one, to see you could still pay if rates went up. That higher rate is the stress rate. If the rent fails, they lend less."],
  cover: ['Rent cover', 'How far the rent must exceed the mortgage interest. 125% means £125 of rent for every £100 of interest. Lenders often want 125% to 145%.'],
  running: ['Management and running costs', "What it costs to run the let, as a share of the rent: mostly a letting agent's fee."],
  voids: ['Empty weeks and repairs (voids)', 'Money set aside for weeks with no tenant and for repairs, as a share of the rent.'],
  holding: ['Bills while it is empty (holding costs)', 'Council tax, gas, electricity, water and insurance until a tenant moves in.'],
  sdlt: ['Stamp duty (SDLT or LTT)', 'The tax on buying a house. In England it is Stamp Duty Land Tax (SDLT), in Wales Land Transaction Tax (LTT). The app uses the higher rates, which apply to companies and to anyone who will own another home. If this would be the only home you own, look up the rate on GOV.UK or GOV.WALES and type your own figure.'],
  searches: ['Legal and searches', 'What your solicitor charges, plus searches: checks with the council and others on planning, drains, roads and flooding.', /searches/i],
  reservation: ['Reservation fee', 'A fee some online auctions charge the buyer on top of the price. The app counts it as a cost but leaves it out of stamp duty. Ask your solicitor, as it can count as part of the price.'],
  pack: ['Pack and other fees', "Anything else you pay to buy, such as the auction's legal pack or administration fee."],
  comps: ['Comparables', 'Similar houses nearby that have sold recently. They are the best evidence of what yours will be worth.'],
  contingency: ['Contingency', 'Extra on top of the works estimate for surprises, such as rot under a floor. 10% is common, more for an old or empty house.'],
  eicr: ['EICR', 'Electrical Installation Condition Report: an electrician tests the wiring and says if it is safe. A rented home needs one at least every five years.', /\bEICR\b/],
  rcd: ['Consumer unit and RCD', 'The consumer unit is the fuse box. An RCD is a trip switch in it that cuts the power in a split second if someone gets a shock. Old boxes with fuse wire have none.', /\bRCD\b|consumer unit/i],
  epc: ['EPC', 'Energy Performance Certificate: rates the house from A to G and lasts ten years. In England and Wales you generally need E or better to let.', /\bEPC\b/],
  gas: ['Gas safety certificate', 'A yearly check of the gas pipes, boiler and any fires by a Gas Safe registered engineer. The tenant must get a copy.', /gas safety/i],
  damp: ['Rising damp and DPC', 'Rising damp is ground water coming up through a wall. The DPC (damp proof course) is the layer near the bottom of the wall that stops it. Stains can have other causes, so get an independent damp survey before paying for a new one.', /rising damp|\bDPC\b/i],
  penetrating: ['Penetrating damp', 'Rain getting in through a roof, gutter, wall or window. Fix the way in first, then the plaster.', /penetrating damp/i],
  airbrick: ['Airbricks', 'Bricks with holes, low on the outside walls, that let air under wooden floors. Blocked ones lead to rot.', /airbrick/i],
  flashing: ['Flashing', 'Strips of lead that seal the gap where the roof meets a chimney or wall.', /flashing/i],
  pointing: ['Pointing', 'The mortar between the bricks. When it crumbles, rain gets in.', /\bpointing|\brepoint/i],
  lintel: ['Lintel', 'The beam over a window or door that holds the wall up. Cracks above an opening can mean it has failed.', /lintel/i],
  asbestos: ['Asbestos and Artex', 'Artex is a textured ceiling coating. Until 2000 it, and some tiles and boards, could contain asbestos. It is usually safe if left alone, but have it tested before anyone drills, sands or strips it.', /asbestos|artex/i],
  hhsrs: ['HHSRS', 'Housing Health and Safety Rating System: how councils judge dangers in a home, such as damp, cold and falls. A serious one can mean an order to fix it.', /HHSRS/],
  legionella: ['Legionella risk assessment', 'A simple check that water does not sit warm and still in tanks or unused pipes, where harmful bacteria grow.', /legionella/i],
  licence: ['Selective licence', 'In some areas the council makes every private landlord get a licence for each house. Look on the council website. In Wales all landlords must also register with Rent Smart Wales.', /selective licen/i],
  rentcharge: ['Rentcharge and ground rent', 'Small yearly sums owed on the land to someone else. Ground rent is on a leasehold; a rentcharge can be on a freehold. Unpaid ones can cause real trouble, so ask your solicitor.', /rentcharge/i],
  knotweed: ['Japanese knotweed', 'A fast-growing plant that is costly to remove and can put lenders off.', /knotweed/i],
  mos: ['Memorandum of sale', "The agent's letter after an offer is accepted: it names the buyer, seller, price and both solicitors. Nobody is bound by it.", /memorandum/i],
  enquiries: ['Enquiries', "Questions your solicitor sends the seller's solicitor about the house. Don't exchange until they are answered.", /enquiries/i],
  exchange: ['Exchange and completion', 'At exchange the contracts become binding and you pay the deposit: pull out after that and you lose it. At completion you pay the rest and get the keys.', /^exchange|^completion/i],
  fensa: ['Building Regs and FENSA', 'Building Regulations sign-off shows work was done to the legal standard. FENSA is the scheme that signs off replacement windows and doors.', /fensa|building regs/i],
  article4: ['Article 4 direction', 'A council rule that means some changes, often turning a house into shared lets, need planning permission when they normally would not.', /article 4/i],
  indemnity: ['Indemnity insurance', 'A one-off policy that pays out if missing paperwork causes a loss later. It does not make bad work safe.', /indemnity/i],
  statement: ['Written statement of terms', 'The written details of the tenancy: rent, dates, who is responsible for what. The tenant needs it before or when the tenancy starts.', /written statement|written terms/i],
  protection: ['Deposit protection', "In England and Wales a tenant's deposit must go into an approved scheme within 30 days, and the tenant must be given the details (the prescribed information). Miss it and you can owe up to three times the deposit.", /prescribed information|deposit protected/i],
  rtr: ['Right to rent', 'In England you must check that every adult can legally rent here, before the tenancy starts. It does not apply in Wales.', /right to rent/i],
  howtorent: ['How to Rent guide', 'The government booklet for tenants in England. Check GOV.UK for the version to give and whether your tenancy needs it.', /how to rent/i],
  retention: ['Retention', "Part of the builder's price that you hold back at the end, often 5%, and pay a few months later once any faults are put right."],
  ps: ['Provisional sum', "A guess in the quote for work the builder can't price yet. The real cost can be higher, so ask what it covers. Excluded means the quote leaves that work out."],
  skim: ['Skim', 'A thin coat of new plaster, a few millimetres, that gives a smooth wall or ceiling to paint.', /\bskim/i],
  hackoff: ['Hack off and replaster', 'Taking the old plaster back to the brick and starting again, usually because of damp or because it is loose.', /hack off/i],
  mist: ['Mist coat', 'Watered-down paint used first on new plaster, so the top coats stick.', /mist coat/i],
  lvt: ['LVT', 'Luxury vinyl tile: hard-wearing plastic flooring in planks or tiles that looks like wood or stone.', /\bLVT\b/],
  trv: ['TRV', 'Thermostatic radiator valve: the numbered knob that sets how warm one radiator gets.', /\bTRV\b/],
  architrave: ['Skirting and architrave', 'The wooden trim along the bottom of the walls (skirting) and around the doors (architrave).', /architrave/i],
  firstfix: ['First fix and second fix', 'First fix is what goes in before plastering: pipes, cables, frames. Second fix is what goes on after: sockets, radiators, doors, kitchen and bathroom.'],
  snag: ['Snags', 'Small faults to put right at the end of a job, such as a missed bit of paint or a sticking door.'],
  equity: ['Equity', 'The part of the house that is yours: what it is worth less what you owe on it.'],
  maxbid: ['Max bid', 'The most you could pay and still meet your targets, with the works, rent and end value as typed. It is a limit, not what to offer.'],
  fixedend: ['Fixed rate ends', "When your fixed rate runs out, the lender usually moves you to a dearer one. Start looking for the next deal about four months before. Leaving earlier can mean a charge: it is in the mortgage offer."],
  forecast: ['Forecast final cost', "What the job looks like costing by the end: your builder's price with the extras you agreed, plus the receipts for things you bought yourself."],
  stopcock: ['Stopcock and stop tap', 'The stopcock inside the house turns all its water off, often under the kitchen sink. The stop tap is outside, usually under a small cover in the pavement.'],
  ecv: ['Gas emergency control valve', 'The lever by the gas meter that turns the gas off. If you smell gas, turn it off, open the windows and ring 0800 111 999.'],
  mpan: ['MPAN and MPRN', "The numbers that identify the house's electricity supply (MPAN) and gas supply (MPRN). They are on a bill. The meter's serial number is a different one."],
  sync: ['Cloud sync', 'Keeps a copy of your properties online, so another phone or tablet can show them and you do not lose them with this one. Without it, everything is only on this phone, so back up.'],
};
const gl = k => `<button type="button" class="glb" data-gl="${k}" aria-label="What's this? ${esc(GLOSS[k][0])}"></button>`;
// beside a box it sits next to the label, not in it, or the label would belong to the button
const glWrap = (html, k) => k ? `<div class="gl">${html}${gl(k)}</div>` : html;
const glFind = text => Object.keys(GLOSS).filter(k => GLOSS[k][2]?.test(text)), glFor = text => glFind(text).slice(0, 1).map(gl).join('');
const glWords = keys => keys.length ? `<details class="words"><summary>Words explained</summary><div class="chips wrap">${keys.map(k => `<button type="button" data-gl="${k}">${esc(GLOSS[k][0])}</button>`).join('')}</div></details>` : '';
document.addEventListener('click', e => { const b = e.target.closest?.('[data-gl]'); if (!b) return; e.preventDefault();
  const m = modal(`<h3>${esc(GLOSS[b.dataset.gl][0])}</h3><p>${esc(GLOSS[b.dataset.gl][1])}</p>`); m.classList.add('gloss');
  m.addEventListener('click', x => { const r = m.getBoundingClientRect(); if (x.target === m && (x.clientY < r.top || x.clientY > r.bottom || x.clientX < r.left || x.clientX > r.right)) m.close(); }); // a tap outside it
  m.addEventListener('close', () => b.isConnected && b.focus({ preventScroll: true })); });

// ---------- half-typed forms ----------
// What has been typed into a form with a Save button, kept on this phone only (never in the database, so never synced) until it's saved, discarded or a week old
const DRAFT = 'ps-draft:', DRAFT_DAYS = 7;
const readDraft = k => { try { const d = JSON.parse(localStorage.getItem(DRAFT + k)); return d && Date.now() - d.at < DRAFT_DAYS * 864e5 && d.v && typeof d.v === 'object' ? d.v : null; } catch { return null; } };
function dropDrafts(f) { try { for (const k of Object.keys(localStorage)) if (k.startsWith(DRAFT) && f(k.slice(DRAFT.length))) localStorage.removeItem(k); } catch {} }
dropDrafts(k => !readDraft(k));
// Keeps a form's draft as it is typed, and puts back one left from before. Returns what forgets it, for when the form is saved
function keepDraft(form, key, ignore = []) {
  const same = () => JSON.stringify({ ...formVals(form), ...Object.fromEntries(ignore.map(k => [k, 0])) }), blank = same(), v = readDraft(key);
  const drop = () => { dropDrafts(k => k === key); form.previousElementSibling?.matches('.draftnote') && form.previousElementSibling.remove(); };
  const store = () => { if (!form.isConnected) return; if (same() === blank) return drop(); try { localStorage.setItem(DRAFT + key, JSON.stringify({ at: Date.now(), v: formVals(form) })); } catch {} }; // no room: the form still works
  if (v) {
    for (const el of form.elements) if (el.name) { if (el.type === 'checkbox') el.checked = el.name in v; else if (el.type === 'radio') el.checked = v[el.name] === el.value;
      else if (typeof v[el.name] === 'string' && (el.tagName !== 'SELECT' || [...el.options].some(o => o.value === v[el.name]))) el.value = v[el.name]; } // a room or works line deleted since is left at its default
    const n = document.createElement('div'); n.className = 'callout i draftnote'; n.innerHTML = `<span role="status">We kept what you typed.</span><button type="button" class="btn small">Clear it</button>`;
    n.querySelector('button').onclick = () => { form.reset(); drop(); form.dispatchEvent(new Event('input', { bubbles: true })); };
    form.before(n);
  }
  form.addEventListener('input', store); form.addEventListener('change', store);
  return drop;
}

// ---------- property form ----------
async function renderPropForm(p) {
  const isNew = !p; p = p || { status: 'viewing' };
  $app.innerHTML = topbar(isNew ? 'New property' : 'Edit property', isNew ? '#/' : `#/p/${p.id}`) + `
  <main class="pad"><form id="pf" class="form">
    ${(() => {
    const addr = `<label>Address<input name="address" required value="${esc(p.address)}" placeholder="e.g. 11 Example Road" autocomplete="off"></label>`;
    const pc = `<label>Postcode<input name="postcode" value="${esc(p.postcode)}" autocapitalize="characters" placeholder="L13 8BP"></label>`, vd = `<label>Viewing date<input type="date" name="viewDate" value="${esc(p.viewDate || '')}"></label>`;
    const status = `<label>Status<select name="status">${['viewing', 'offer', 'accepted', 'bought', 'works', 'let', 'passed'].map(s => `<option value="${s}" ${p.status === s ? 'selected' : ''}>${statusLabel(s)}</option>`).join('')}</select></label>`;
    const agent = `<label>Agent / contact<input name="agent" value="${esc(p.agent || '')}"></label>`;
    const money = `<div class="formcard"><h4>Money</h4>
    <div class="row2"><label>Asking price £<input name="asking" inputmode="decimal" value="${esc(p.asking || '')}"></label>
    <label>Price £ (offered or agreed)<input name="price" inputmode="decimal" value="${esc(p.price || '')}" placeholder="The deal uses this"></label></div>
    <label>Works budget £<input name="budget" inputmode="decimal" value="${esc(p.budget || '')}"></label></div>`;
    const dates = (v) => `<div class="formcard"><h4>Dates</h4>${v ? vd : ''}
    <div class="row2"><label>Completion<input type="date" name="completion" value="${esc(p.completion || '')}"></label>
    <label>Works start<input type="date" name="worksStart" value="${esc(p.worksStart || '')}"></label></div></div>`;
    const facts = houseFactsHtml(p);
    const notes = `<div class="formcard"><h4>Notes</h4><label><textarea name="notes" rows="3" aria-label="Notes" placeholder="Anything to remember about this property">${esc(p.notes)}</textarea></label></div>`;
    // v55: a new property asks only what a viewing needs; the rest is under More details, and can be filled in later on Edit
    if (isNew) return `<div class="formcard">${addr}<div class="row2">${pc}${vd}</div></div>
    <details class="card fold" id="pfmore"><summary><b>More details (optional)</b><span class="muted">Status, agent, prices, dates, the house, notes</span></summary><div class="foldin">
    <div class="formcard"><div class="row2">${status}${agent}</div></div>${money}${dates(false)}${facts}${notes}</div></details>`;
    return `<div class="formcard"><h4>Property</h4>${addr}<div class="row2">${pc}${status}</div>${agent}</div>${money}${dates(true)}${facts}${notes}`;
    })()}
    ${isNew ? `<label class="check"><input type="checkbox" name="preset" checked><span>Start with typical terrace rooms<br><small class="muted">Hall, 2 receptions, kitchen, landing, 2 bedrooms, bathroom, exterior</small></span></label>` : ''}
    <button class="btn primary block big">${isNew ? 'Create property' : 'Save changes'}</button>
    ${isNew ? '' : `<button type="button" class="btn danger block" id="delp">${ic('trash-2')} Delete property and all its photos</button>`}
  </form></main>`;
  const pf = document.getElementById('pf'); if (!isNew) drawn.set(pf, formVals(pf));
  const typed = () => JSON.stringify({ ...formVals(pf), preset: 0 }), blank = typed();
  const drop = isNew ? keepDraft(pf, 'new', ['preset']) : () => {}; // after blank: a form put back from a draft isn't saved yet
  const more = document.getElementById('pfmore'); if (more && [...more.querySelectorAll('input, select, textarea')].some(x => x.tagName === 'SELECT' ? x.name === 'status' ? x.value !== 'viewing' : !!x.value : !!x.value)) more.open = true;
  unsaved = { hash: location.hash, dirty: () => pf.isConnected && typed() !== blank, save: () => pf.requestSubmit(), drop };
  pf.onsubmit = async e => {
    e.preventDefault();
    const was = drawn.get(pf), fd = formVals(pf), fields = isNew ? { ...fd } : typedIn(pf, fd); // editing: only what was changed here
    for (const k of ['asking', 'price', 'budget']) if (k in fields) fields[k] = num(fields[k]) || '';
    delete fields.preset;
    for (const k of ['asking', 'price', 'budget']) if (fields[k] > 0 && fields[k] < 1000 && confirm(`${{ asking: 'Asking price', price: 'Price', budget: 'Budget' }[k]} ${gbp(fields[k])} looks low. Did you mean ${gbp(fields[k] * 1000)}?`)) fields[k] *= 1000;
    let rec;
    if (isNew) { const { fund } = (await getPrefs()).deal; rec = { ...fields, id: uid(), fmt: PROP_FMT, created: new Date().toISOString(), checks: {}, compliance: {}, ...(fields.status === 'accepted' ? { purchase: { ...buyOf({}), ms: { accepted: { date: today(), done: true } } } } : {}), ...(fund && fund !== 'bridge' ? { deal: { fund } } : {}) }; await db.put('properties', rec); }
    else { rec = Object.assign(p, fields); const keys = Object.keys(fields);
      if (fields.status === 'accepted' && !p.purchase?.ms?.accepted?.date) { const b = buyOf(p); p.purchase = { ...b, ms: { ...b.ms, accepted: { date: today(), done: true } } }; keys.push('purchase'); } // the purchase clock starts today
      // bought, with a completion date already past: completion has happened, so its step is ticked
      if (fields.status === 'bought' && p.completion && p.completion <= today() && !msDone(p, 'completion')) { const b = buyOf(p); p.purchase = { ...b, ms: { ...b.ms, completion: { ...(b.ms.completion || {}), done: true } } }; if (!keys.includes('purchase')) keys.push('purchase'); }
      try { await saveRec('properties', p, keys); } catch (e) { drawn.set(pf, was); throw e; } } // not saved: the same fields still count as changed when Save is tapped again
    if (isNew && fd.preset) {
      let i = 0;
      for (const [name, type, floor] of TERRACE_PRESET) await db.put('rooms', { id: uid(), propertyId: rec.id, name, type, floor, ...startH(rec, floor), order: i++ });
    }
    unsaved = null; drop(); location.hash = `#/p/${rec.id}`;
  };
  const d = document.getElementById('delp');
  if (d) d.onclick = async () => {
    const word = String(p.address || '').trim().split(/\s+/).find(w => /[a-z]/i.test(w)) || 'DELETE';
    if (!await sure({ title: `Delete ${String(p.address || 'this property').slice(0, 120)}?`, body: "Its rooms, photos and works go from this phone and from sync. If you sync, the tenant details, inventories, agent, access note, builders' phone and email, and Purchase contacts are removed from the cloud at the next sync; the rest of the property is kept there for recovery, and photo files for 30 days.", ok: 'Delete property', word })) return toast('Not deleted');
    unsaved = null; await deleteProperty(p);
  };
}
// A house you already own and let: its figures go where a finished deal keeps them (refi, tenancy), so the portfolio, Deal tab and reminders use them with no survey.
// owned: true leaves "build the schedule" and "run the numbers" off its list of things to do
async function renderOwnForm() {
  const rate0 = num((await getPrefs()).deal.refiRate ?? DEAL_DEFAULTS.refiRate);
  $app.innerHTML = topbar('A house I already own', '#/') + `
  <main class="pad"><form id="ownf" class="form"><p class="hint">Just enough for your portfolio numbers and reminders. You can add rooms, certificates and the tenant later.</p>
    <div class="formcard"><label>Address<input name="address" required placeholder="e.g. 11 Example Road" autocomplete="off"></label><label>Postcode (optional)<input name="postcode" autocapitalize="characters" placeholder="L13 8BP"></label></div>
    <div class="formcard"><label>What it's worth now £<input name="value" inputmode="decimal" required></label><label>Rent £ a month<input name="rent" inputmode="decimal"></label></div>
    <div class="formcard"><label>Mortgage still owed £ (blank if none)<input name="loan" inputmode="decimal"></label>
      <div class="row2"><label>Mortgage rate %<input name="rate" inputmode="decimal" placeholder="e.g. 5.2"></label><label>Fixed until<input type="date" name="productEnd"></label></div><p class="hint">With no rate, the app works out the interest at ${rate0}%, from Settings.</p></div>
    <p class="bad small" id="ownerr" role="alert"></p><button class="btn primary block big">Add this house</button></form></main>`;
  const f = document.getElementById('ownf'), typed = () => JSON.stringify(formVals(f)), blank = typed(); let busy = false;
  const drop = keepDraft(f, 'own'); unsaved = { hash: location.hash, dirty: () => f.isConnected && typed() !== blank, save: () => f.requestSubmit(), drop };
  f.onsubmit = async e => { e.preventDefault(); if (busy) return; const v = formVals(f), n = Object.fromEntries(['value', 'rent', 'loan', 'rate'].map(k => [k, num(v[k])])), say = t => { document.getElementById('ownerr').textContent = t; };
    if (!v.address.trim()) return say('Add the address.'); if (!(n.value > 0)) return say('Type what the house is worth, in pounds.'); if (n.rent < 0 || n.loan < 0) return say("The rent and the mortgage can't be less than nothing."); if (n.rate < 0 || n.rate > 100) return say('The rate is a percentage, such as 5.2.');
    for (const [k, l] of [['value', 'Value'], ['loan', 'Mortgage']]) if (n[k] > 0 && n[k] < 1000 && confirm(`${l} ${gbp(n[k])} looks low. Did you mean ${gbp(n[k] * 1000)}?`)) n[k] *= 1000;
    busy = true; const rec = { id: uid(), created: new Date().toISOString(), address: v.address.trim(), postcode: v.postcode.trim(), status: 'let', owned: true, checks: {}, compliance: {}, deal: { fund: n.loan ? 'btl' : 'cash' },
      refi: { valuation: n.value, ...(n.loan ? { loan: n.loan, ...(n.rate ? { rate: n.rate } : {}), ...(v.productEnd ? { productEnd: v.productEnd } : {}) } : {}) }, ...(n.rent ? { tenancy: { rent: n.rent, docs: {} } } : {}) };
    try { await db.put('properties', rec); } catch (x) { busy = false; throw x; }
    unsaved = null; drop(); location.hash = `#/p/${rec.id}`; toast('House added'); };
}
// Delete a property, with Undo. Everything in it is copied into memory first, so Undo puts back the lot, tenant details included,
// even if the delete has already synced (the copy kept in the cloud has them taken out: noPeople in db.js).
async function deleteProperty(p) {
  const parts = []; let size = 0;
  for (const s of STORES) if (!['properties', 'settings'].includes(s)) for (const x of await db.byProp(s, p.id)) { parts.push([s, x]); size += (x.blob?.size || 0) + (x.thumb?.size || 0); }
  const whole = await db.get('properties', p.id) || p, undo = size < 150e6; // more than that could run a phone out of memory: they typed the name to confirm
  // Safari can lose a Blob read from IndexedDB once its record is deleted
  if (undo) for (const [, x] of parts) for (const k of ['blob', 'thumb']) if (x[k] instanceof Blob) x[k] = new Blob([await x[k].arrayBuffer()], { type: x[k].type });
  clearCal(); dropDrafts(k => k.split(':')[1] === p.id);
  await db.delProp(p.id, undo ? UNDO_MS + 3000 : 0); // the delete can't upload while Undo is on screen, whatever else syncs
  const said = () => setTimeout(() => toast('Property deleted', undo ? { label: 'Undo', ms: UNDO_MS, fn: async () => {
    await db.batch([['properties', whole], ...parts.map(([s, { uploaded, ...x }]) => [s, x])]);
    render();
  } } : undefined));
  if (/^#?\/?$/.test(location.hash)) { await render(); said(); return; } // deleted from Home itself
  addEventListener('hashchange', said, { once: true });
  location.hash = '#/';
}

// ---------- property view ----------
const TABS = [['overview', 'Overview'], ['rooms', 'Rooms'], ['plan', 'Plan'], ['works', 'Works'], ['builders', 'Builders'], ['costs', 'Costs'], ['buy', 'Purchase'], ['deal', 'Deal'], ['utilities', 'Utilities'], ['checks', 'Checks'], ['defects', 'Defects'], ['snags', 'Snags'], ['inventory', 'Inventory'], ['let', 'Tenancy'], ['photos', 'Photos'], ['report', 'Reports']];
// tabs are grouped under a bottom bar so everything is one thumb-tap away
const GROUPS = [
  { k: 'survey', l: 'Survey', i: 'house', tabs: ['overview', 'rooms', 'plan', 'utilities', 'checks', 'defects'] },
  { k: 'works', l: 'Works', i: 'hammer', tabs: ['works', 'builders', 'costs', 'snags'] },
  { k: 'money', l: 'Deal', i: 'pound-sterling', tabs: ['buy', 'deal'] },
  { k: 'photos', l: 'Photos', i: 'images', tabs: ['photos'] },
  { k: 'report', l: 'Reports', i: 'file-text', tabs: ['report', 'inventory', 'let'] },
];
// Only the tabs that fit the property's stage are shown; the rest sit behind "More" in each group.
const STAGE_TABS = {
  pre: ['overview', 'rooms', 'plan', 'checks', 'works', 'deal', 'photos', 'report'],
  // offer accepted: the survey comes back and builders quote, so defects, builders and costs are needed
  accepted: ['overview', 'rooms', 'plan', 'utilities', 'checks', 'defects', 'works', 'builders', 'costs', 'buy', 'deal', 'photos', 'report'],
  works: ['overview', 'rooms', 'plan', 'utilities', 'checks', 'defects', 'works', 'builders', 'costs', 'snags', 'deal', 'photos', 'report'],
};
const stageOf = p => ['bought', 'works'].includes(p.status) ? 'works' : p.status === 'let' ? 'let' : p.status === 'accepted' ? 'accepted' : 'pre';
// property ids where the user tapped "More": kept on the phone so it survives a reload
const showAllTabs = new Set((() => { try { return JSON.parse(localStorage.getItem('ps-alltabs')) || []; } catch { return []; } })());
const saveAllTabs = () => localStorage.setItem('ps-alltabs', JSON.stringify([...showAllTabs]));
// where a bottom button goes until a tab in its group has been opened: the stage's own tabs, whatever "More" has brought out
const firstTab = (p, g) => g.tabs.find(k => stageOf(p) === 'let' ? k !== 'buy' : STAGE_TABS[stageOf(p)].includes(k)) || g.tabs[0];
function tabShown(p, k) { const s = stageOf(p); return s === 'let' || showAllTabs.has(p.id) || STAGE_TABS[s].includes(k); }
const lastTab = {};
let viewPid = null;
async function renderProp(P, tab) {
  if (!TABS.some(([k]) => k === tab)) tab = 'overview';
  if (viewPid !== P.p.id) { viewPid = P.p.id; wf.st = 'all'; wf.pr = ''; openRooms.clear(); openW.clear(); openU.clear(); chkKeep.clear(); routeState.chk = 'all'; }
  // once let, the last group is where the tenancy lives: call it "Let" and put Tenancy first
  const isLet = P.p.status === 'let';
  const groups = GROUPS.map(g => g.k === 'report' && isLet ? { ...g, l: 'Let', i: 'key-round', tabs: ['let', 'inventory', 'report'] } : g);
  const grp = groups.find(g => g.tabs.includes(tab));
  if (tab !== 'buy' || stageOf(P.p) === 'accepted') lastTab[P.p.id + grp.k] = tab; // the Deal button means the deal, until the buying steps are what matters
  const label = k => TABS.find(t => t[0] === k)[1];
  const vis = grp.tabs.filter(k => k === tab || tabShown(P.p, k)), hidden = grp.tabs.length - vis.length;
  const sub = grp.tabs.length > 1 ? `<nav class="tabs" aria-label="Sections">${vis.map(k => `<a href="#/p/${P.p.id}/${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${label(k)}</a>`).join('')}${hidden ? `<a href="#" id="moretabs" class="more">More (${hidden})</a>` : showAllTabs.has(P.p.id) && stageOf(P.p) !== 'let' ? `<a href="#" id="lesstabs" class="more">Fewer</a>` : ''}</nav>` : '';
  const bottom = `<nav class="bnav" aria-label="Property">${groups.map(g => `<a href="#/p/${P.p.id}/${lastTab[P.p.id + g.k] || firstTab(P.p, g)}" class="${g === grp ? 'on' : ''}" ${g === grp ? 'aria-current="page"' : ''}>${ic(g.i)}${g.l}</a>`).join('')}</nav>`;
  $app.innerHTML = topbar(P.p.address, tab === 'overview' ? '#/' : `#/p/${P.p.id}`, `${syncBadge()}<a class="icon-btn" href="#/p/${P.p.id}/edit" aria-label="Edit property details">${ic('pencil')}</a>`, P.p.postcode || '') + sub + `<h2 class="sr-only" id="tabname">${esc(label(tab))}</h2><main class="pad has-bnav ${tab === 'works' ? 'has-wbar' : ''}" id="tab"></main>` + bottom;
  pageTitle = `${label(tab)} · ${P.p.address || 'Property'}`;
  const el = document.getElementById('tab');
  const fn = { buy: tabBuy, costs: tabCosts, overview: tabOverview, rooms: tabRooms, plan: tabPlan, works: tabWorks, builders: tabBuilders, deal: tabDeal, snags: tabSnags, defects: tabDefects, inventory: tabInventory, let: tabLet, utilities: tabUtilities, checks: tabChecks, photos: tabPhotos, report: tabReport }[tab] || tabOverview;
  const mt = document.getElementById('moretabs'); if (mt) mt.onclick = e => { e.preventDefault(); showAllTabs.add(P.p.id); saveAllTabs(); render(); };
  const lt = document.getElementById('lesstabs'); if (lt) lt.onclick = e => { e.preventDefault(); showAllTabs.delete(P.p.id); saveAllTabs(); render(); };
  await fn(P, el);
  const on = document.querySelector('.tabs .on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  const tb = document.querySelector('nav.tabs'); if (tb) { const end = () => tb.classList.toggle('atend', tb.scrollLeft + tb.clientWidth >= tb.scrollWidth - 2); end(); tb.addEventListener('scroll', end, { passive: true }); }
  $app.insertAdjacentHTML('beforeend', `<button type="button" class="fab" id="qaplus" aria-label="Quick add: photo, problem, snag, receipt, payment or note" aria-haspopup="dialog">${ic('plus')}</button>`);
  document.getElementById('qaplus').onclick = () => quickAdd(P);
}
// ---------- quick add (v55) ----------
// One "+" on every property screen: the six jobs done most on site, each its short form filled in for this property and the last room used
const lastRoomOf = pid => routeState.lastRoom?.pid === pid ? routeState.lastRoom.rid : '';
function quickAdd(P) {
  const rooms = P.rooms, lr = lastRoomOf(P.p.id);
  const JOBS = [['photo', 'camera', 'Photo'], ['problem', 'triangle-alert', 'Problem'], ['snag', 'clipboard-check', 'Snag'], ['receipt', 'receipt', 'Receipt'], ['payment', 'hard-hat', 'Payment'], ['note', 'file-text', 'Note']];
  const m = modal(`<h3>Add to ${esc(P.p.address || 'this property')}</h3>
    ${rooms.length ? `<label class="qroom">Room<select id="qaroom"><option value="">Whole house</option>${rooms.map(r => `<option value="${r.id}" ${r.id === lr ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>` : ''}
    <div class="qgrid">${JOBS.map(([k, i, l]) => `<button type="button" class="btn" data-qa="${k}">${ic(i)}<span>${l}</span></button>`).join('')}</div>`);
  const pick = () => rooms.find(r => r.id === m.querySelector('#qaroom')?.value) || null;
  m.querySelectorAll('[data-qa]').forEach(b => b.onclick = () => { let r = pick();
    // a problem belongs to a room: with Whole house picked it asks which, rather than filing it in the first room unsaid (CTO v55 check F5). With one room, that one
    if (b.dataset.qa === 'problem' && !r && rooms.length > 1) { const sel = m.querySelector('#qaroom'), h = m.querySelector('#qaask') || sel.closest('label').insertAdjacentElement('afterend', Object.assign(document.createElement('p'), { id: 'qaask', className: 'hint warn', role: 'status' }));
      h.textContent = 'Pick a room for a problem: a problem belongs to a room.'; sel.focus(); return; }
    if (b.dataset.qa === 'problem' && !r && rooms.length === 1) r = rooms[0];
    if (r) routeState.lastRoom = { pid: P.p.id, rid: r.id }; m.close(); QA[b.dataset.qa](P, r); });
  m.querySelector('#qaroom')?.addEventListener('change', () => m.querySelector('#qaask')?.remove());
}
const qaForm = (title, body, buttons) => modal(`<h3>${title}</h3><form class="form" id="qaf">${body}<div class="btnrow grow">${buttons}</div></form>`);
const QA = {
  async photo(P, r) {
    const files = await pickPhotos(); if (!files.length) return;
    if (await savePhotoFiles(files.slice(0, 1), { propertyId: P.p.id, roomId: r?.id || null, stage: defaultStage(P), prompt: r ? '' : 'Whole house' })) { toast(`Photo saved${r ? ' to ' + r.name : ''}`); render(); }
  },
  problem(P, r) {
    if (!r) { const rr = P.rooms[0]; if (!rr) return toast('Add a room first: a problem belongs to a room'); r = rr; }
    const last = P.photos.filter(p => p.roomId === r.id).sort((a, b) => String(a.created).localeCompare(String(b.created))).at(-1);
    problemHere(P, r, last, render);
  },
  snag(P, r) {
    const m = qaForm('Add a snag', `<label>What's wrong?<input name="desc" required placeholder="e.g. socket loose"></label>
      <label>Priority<select name="rag"><option value="r">Must fix</option><option value="a" selected>Fix soon</option><option value="g">Cosmetic</option></select></label>${r ? `<p class="hint">In ${esc(r.name)}.</p>` : ''}`,
      `<button class="btn primary" name="act" value="nophoto">Add</button><button class="btn" name="act" value="photo">${ic('camera', 's')} Add with photo</button>`);
    const f = m.querySelector('#qaf'); f.querySelector('[name=desc]').focus();
    f.onsubmit = async e => {
      e.preventDefault(); const fd = Object.fromEntries(new FormData(f)); if (!fd.desc.trim()) return;
      const s = { id: uid(), propertyId: P.p.id, desc: fd.desc.trim(), roomId: r?.id || null, rag: fd.rag, trade: '', due: '', status: 'open', created: new Date().toISOString() }; m.close();
      if (e.submitter?.value === 'photo') { const files = await pickPhotos(); if (files.length) { const pid = uid(); if (await savePhotoFiles(files.slice(0, 1), { id: pid, propertyId: P.p.id, roomId: s.roomId, stage: 'during', prompt: 'Snag', snagId: s.id })) s.photoId = pid; } }
      await db.put('snags', s); toast('Snag added'); render();
    };
  },
  receipt(P, r) {
    const m = qaForm('Add a receipt', `<label>Amount £<input name="amount" inputmode="decimal" required></label><label>What for<input name="desc" placeholder="e.g. paint and fillers"></label>
      <label>Type<select name="cat">${COST_CATS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>${r ? `<p class="hint">Against ${esc(r.name)}. Dated today; change it on Costs.</p>` : '<p class="hint">Dated today; change it on Costs.</p>'}`,
      `<button class="btn primary" name="go" value="plain">Save</button><button class="btn" name="go" value="photo">${ic('camera', 's')} Save with photo</button>`);
    const f = m.querySelector('#qaf'); f.querySelector('[name=amount]').focus();
    f.onsubmit = async e => {
      e.preventDefault(); const fd = Object.fromEntries(new FormData(f)); if (!(num(fd.amount) > 0)) { toast('Enter the amount'); return; }
      const x = { id: uid(), propertyId: P.p.id, date: today(), amount: num(fd.amount), supplier: '', desc: fd.desc.trim(), cat: fd.cat, created: new Date().toISOString(), ...(r ? { roomId: r.id } : {}) }; m.close();
      await db.put('receipts', x);
      if (e.submitter?.value === 'photo') { const files = await pickPhotos(); if (files.length) { const pid = uid(); await savePhotoFiles(files.slice(0, 1), { id: pid, propertyId: P.p.id, roomId: x.roomId || null, stage: 'receipt', prompt: 'Receipt' }); if (await db.get('photos', pid)) { x.photoId = pid; await db.put('receipts', x); } } }
      toast(`Receipt saved · ${gbp(x.amount)}`); render();
    };
  },
  payment(P) {
    const B = P.p.builders || [], chosen = B.find(b => b.id === P.p.contractor), nx = chosen ? stagePlan(P, chosen).next?.st : null;
    const m = qaForm('Record a payment', `<label>Amount £<input name="amount" inputmode="decimal" required></label><label>What for<input name="desc" required value="${esc(nx ? nx.name : 'Payment')}"></label>
      ${B.length ? `<label>To<select name="builderId">${B.map(b => `<option value="${b.id}" ${b.id === P.p.contractor ? 'selected' : ''}>${esc(b.name || 'Builder')}</option>`).join('')}</select></label>` : ''}<p class="hint">Dated today; change it on Builders.</p>`,
      `<button class="btn primary">Add payment</button>`);
    const f = m.querySelector('#qaf'); f.querySelector('[name=amount]').focus();
    f.onsubmit = async e => {
      e.preventDefault(); const fd = Object.fromEntries(new FormData(f)); if (!(num(fd.amount) > 0)) { toast('Enter the amount'); return; }
      m.close(); (P.p.payments ||= []).push({ id: uid(), date: today(), amount: num(fd.amount), desc: fd.desc.trim() || 'Payment', builderId: fd.builderId || null });
      await saveProp(P, ['payments']); toast(`Payment recorded · ${gbp(num(fd.amount))}`); render();
    };
  },
  note(P, r) {
    const m = qaForm('Add a note', `<label>Note<textarea name="t" rows="4" required placeholder="Tap the mic on the keyboard to dictate"></textarea></label>${r ? `<p class="hint">Saved with ${esc(r.name)}'s notes.</p>` : '<p class="hint">Saved in Notes on the day, on Overview.</p>'}`, `<button class="btn primary">Save</button>`);
    const f = m.querySelector('#qaf'); f.querySelector('textarea').focus();
    f.onsubmit = async e => {
      e.preventDefault(); const t = new FormData(f).get('t').trim(); if (!t) return; m.close();
      const line = `${dmy(today())}: ${t}`;
      if (r) { const cur = await db.get('rooms', r.id); if (cur) { cur.notes = [cur.notes, line].filter(Boolean).join('\n'); await db.put('rooms', cur); } }
      else { P.p.quickNotes = [P.p.quickNotes, line].filter(Boolean).join('\n'); await saveProp(P, ['quickNotes']); }
      toast('Note saved'); render();
    };
  },
};

// A let house with no works under way: no prompts for refurb photos, sizes or works (v55)
const letQuiet = P => P.p.status === 'let' && !(P.works.some(w => w.status !== 'done') && P.p.contractor && !contractOf(P).pcDate && P.p.worksStart);
async function tabOverview(P, el) {
  const prefs = await getPrefs();
  const t = worksTotals(P, prefs);
  const GA = areaOf(P.rooms), gia = GA.v;
  const pStage = routeState.stage || defaultStage(P);
  const missing = P.rooms.reduce((s, r) => s + missingPrompts(r, P.photos, pStage).length, 0);
  const unsized = P.rooms.filter(r => r.type !== 'external' && !dims(r).has).length;
  const planSized = P.rooms.filter(r => r.type !== 'external' && sizeFromPlan(r)).length;
  const utilDone = P.utils.filter(u => u.location).length;
  const issues = Object.values(P.p.checks || {}).filter(c => c.s === 'issue').length;
  const defN = openDefects(P).length, flagged = issues + defN, urgentN = openDefects(P).filter(d => num(d.sev) === 3).length;
  const budget = num(P.p.budget), BL = budgetLines(t, moneyOf(P, await db.byProp('receipts', P.p.id).catch(() => [])), budget, prefs.contingency);
  const next = [], go = (tab, n, text, tone = '', icon = 'circle') => next.push(`<a class="todo-row ${tone}" href="#/p/${P.p.id}/${tab}"><b>${n !== '' ? n : ic(icon)}</b><span>${text}</span>${ic('chevron-right')}</a>`);
  const allChecks = checksFor(P.p).reduce((s, [, items]) => s + items.length, 0), answered = Object.entries(P.p.checks || {}).filter(([k, c]) => c.s && checkFits(P.p, k)).length;
  const after = ['bought', 'works', 'let'].includes(P.p.status), quiet = letQuiet(P); // v55: a let house with no works open isn't asked for refurb jobs
  if (!quiet) {
  if (missing || unsized || planSized) go('walk', '', 'Walk the house: photos and sizes, room by room', 'go', 'footprints');
  if (unsized) go('rooms', unsized, `room${unsized > 1 ? 's' : ''} not measured`);
  if (planSized) go('walk', planSized, `room size${planSized > 1 ? 's' : ''} still from the agent's plan: confirm on site`);
  if (missing) go('rooms', missing, `${STAGE_WORD[pStage]} photo${missing > 1 ? 's' : ''} still to take`);
  }
  if (allChecks - answered > 0 && !after) go('checks', allChecks - answered, 'viewing checks not answered');
  const unpriced = unpricedIssues(P);
  if (unpriced) go('checks', unpriced, `flagged issue${unpriced > 1 ? 's' : ''} not in the works yet`, 'bad');
  { const nd = openDefects(P).filter(d => d.sev >= 2 && !defectWorks(P, d).length).length; if (nd) go('defects', nd, `defect${nd > 1 ? 's' : ''} not in the works yet`, 'bad'); }
  if (issues > unpriced) go('checks', issues, `issue${issues > 1 ? 's' : ''} flagged on the checklist`, 'bad');
  if (UTILITY_TYPES.length - utilDone > 0 && tabShown(P.p, 'utilities') && !quiet) go('utilities', UTILITY_TYPES.length - utilDone, `utilit${UTILITY_TYPES.length - utilDone > 1 ? 'ies' : 'y'} not located yet`);
  if (tabShown(P.p, 'buy') && P.p.status === 'accepted') {
    const nx = nextMilestone(P.p), d = nx && msDate(P.p, nx[0]), B = buyOf(P.p);
    if (nx) go('buy', '', `Next step: ${nx[1]}${d ? (d < today() ? `, was due ${dmy(d)}` : `, by ${dmy(d)}`) : ''}`, d && d < today() ? 'bad' : 'go', 'handshake');
    if (nx) next.unshift(next.pop()); // with an offer accepted, the next purchase step comes first
    const ob = B.before.filter(x => !x.done).length; if (ob) go('buy', ob, `check${ob > 1 ? 's' : ''} to do before exchange`);
    const sq = beforeSuggest(P).length + solSuggest(P).length; if (sq) go('buy', sq, `flagged item${sq > 1 ? 's' : ''} to check or ask the solicitor about`, 'bad');
  }
  if (!quiet) {
  if (!P.works.length && !P.p.owned) go('works', '', 'Build the schedule of works', '', 'hammer');
  if (!P.p.owned && (!dealPrice(P.p) || !(isSimple(dealOf(P, prefs)) ? dealFacts(P, prefs).rent : P.p.deal?.gdv))) go('deal', '', 'Run the deal numbers for a go / no-go', '', 'pound-sterling');
  if (after && P.works.length && !P.p.contractor) go('builders', '', 'Choose a builder (add quotes in Builders)', '', 'hard-hat');
  if (after && !P.p.worksStart && !P.p.owned) go('edit', '', 'Set the works start date for the programme', '', 'calendar-plus');
  }
  const openSnags = after ? (await db.byProp('snags', P.p.id).catch(() => [])).filter(x => x.status === 'open').length : 0;
  const od = []; // overdue: these go first, and are never behind "Show all"
  if (tabShown(P.p, 'let')) for (const [tone, m, late] of tenancyChecks(P)) { go('let', '', m, tone === 'bad' ? 'bad' : '', 'door-open'); if (late) od.push(next.pop()); }
  { const u = openDefects(P).filter(d => d.sev === 3).length; if (u) go('defects', u, `urgent defect${u > 1 ? 's' : ''} logged`, 'bad'); }
  if (openSnags) go('snags', openSnags, `open snag${openSnags > 1 ? 's' : ''}`, 'bad');
  { const oc = overdueCerts(P); if (oc.length) { go('checks/certs', oc.length, `certificate${oc.length > 1 ? 's' : ''} overdue: ${oc.map(certName).join(', ')}`, 'bad'); od.push(next.pop()); } }
  { const none = noCerts(P.p); if (none) { go('checks/certs', '', none, 'bad', 'triangle-alert'); od.push(next.pop()); } if (epcLow(P.p)) { go('checks/certs', '', `EPC rated ${epcLow(P.p)}: ${EPC_LOW}`, 'bad', 'triangle-alert'); od.push(next.pop()); } }
  next.unshift(...od); const shown = Math.max(od.length, next.length > 6 ? 5 : 6);
  const cover = P.photos.find(p => p.stage === 'viewing' && P.rooms.find(r => r.id === p.roomId)?.type === 'external') || P.photos.find(p => p.stage === 'viewing' && p.roomId) || P.photos.find(p => p.roomId && p.thumb);
  const promptsTot = P.rooms.reduce((s, r) => s + (ROOM_TYPES[r.type]?.prompts || []).length, 0);
  const up = calEvents(P, prefs).filter(e => e.date >= today());
  // two shortcuts that fit the stage; everything else is in the bars above and below
  const stg = stageOf(P.p), SC = {
    walk: ['walk', 'Walkthrough', 'Photos and sizes, room by room', 'footprints', 'teal'],
    deal: ['deal', 'Deal', 'Go or no-go', 'pound-sterling', 'emerald'],
    buy: ['buy', 'Purchase', (() => { const nx = nextMilestone(P.p); return nx ? 'Next: ' + nx[1].split(',')[0] : 'All steps done'; })(), 'handshake', 'emerald'],
    works: ['works', 'Works', gbp(t.total), 'hammer', 'amber'],
    builders: ['builders', 'Builders', 'Quotes and payments', 'hard-hat', 'gold'],
    report: ['report', 'Reports', 'PDFs to share', 'file-text', 'brand'],
    let: ['let', 'Tenancy', 'Tenant, deposit, documents', 'door-open', 'teal'],
  };
  // v55: a shortcut the to-do list already links to isn't shown twice
  const linked = k => next.some(h => h.includes(`href="#/p/${P.p.id}/${k}"`)), shortcuts = { pre: ['walk', 'deal'], accepted: ['buy', 'walk'], works: ['works', 'builders'], let: ['let', 'report'] }[stg].filter(k => !linked(k)).map(k => SC[k]);
  const photoPc = promptsTot ? Math.round((promptsTot - missing) / promptsTot * 100) : 0;
  el.innerHTML = `
  <div class="hero ${cover ? 'has-img' : ''}">${cover ? `<img src="${photoUrl(cover, true)}" alt="">` : ''}<div>
    <span class="pill ${P.p.status}">${esc(statusLabel(P.p.status))}</span>
    <h2>${esc(P.p.address)}</h2>
    <p>${[esc(P.p.postcode || ''), P.p.price ? gbp(P.p.price) : '', `${P.rooms.length} rooms`, `${P.photos.length} photos`].filter(Boolean).join(' · ')}</p></div></div>
  <h3 class="first">Still to do</h3>
  ${next.length ? `<div class="todo-list" id="todo">${next.slice(0, shown).join('')}${next.length > shown ? `<button class="todo-row more" id="todoall"><span>Show all ${next.length}</span>${ic('chevron-down')}</button>` : ''}</div>` : `<div class="allgood">${ic('circle-check')}All the basics are captured.</div>`}
  ${shortcuts.length ? `<div class="tiles ${shortcuts.length === 2 ? 'two' : 'one'}">${shortcuts.map(([k, l, sub, i, g]) => `<a class="tile t-${g}" href="#/p/${P.p.id}/${k}"><span class="tile-ic" aria-hidden="true">${ic(i)}</span><b>${l}</b><small>${sub}</small></a>`).join('')}</div>` : ''}
  ${(() => { /* v55: a tile with nothing in it yet isn't shown */ const T = [
    (t.total || budget) && !quiet && `<div class="stat ${BL.tone}" id="wbudget"><span>${gbp(t.total)}</span>works estimate${blHtml(BL.L)}</div>`,
    gia && `<div class="stat"><span>${f1(gia)} m²</span>internal area<br><small>${GA.all ? `${Math.round(gia * 10.764)} ft² · sum of rooms` : `measured so far (${GA.part})`}</small></div>`,
    flagged && `<div class="stat bad" id="flagged"><span>${flagged}</span>issue${flagged === 1 ? '' : 's'} flagged${defN ? `<br><small>${issues ? `${issues} on the checklist, ` : ''}${defN} defect${defN === 1 ? '' : 's'}${urgentN ? ` (${urgentN} urgent)` : ''}</small>` : ''}</div>`,
    (photoPc || utilDone) && !quiet && `<div class="stat ${!missing && !unsized ? 'good' : ''}"><span>${photoPc}%</span>${STAGE_WORD[pStage]} photos${tabShown(P.p, 'utilities') ? `<br><small>${utilDone}/${UTILITY_TYPES.length} utilities found</small>` : ''}</div>`].filter(Boolean);
    return T.length ? `<div class="stats" id="ovstats">${T.join('')}` : '<div hidden>'; })()}
  </div>
  ${up.length ? `<h3>Coming up</h3><div class="kv dates">${up.slice(0, 6).map(e => `<div><span>${dmy(e.date)}</span>${esc(e.title.split(' · ')[0])}</div>`).join('')}</div>
    <button class="btn block" id="ics">${ic('calendar-plus')} Add ${up.length} date${up.length > 1 ? 's' : ''} to my calendar</button>` : ''}
  <h3>Details</h3>
  <div class="kv">
    <div><span>Status</span>${statusLabel(P.p.status)}</div>
    ${P.p.price ? `<div><span>Price</span>${gbp(P.p.price)}</div>` : ''}
    ${P.p.viewDate ? `<div><span>Viewing</span>${dmy(P.p.viewDate)}</div>` : ''}
    ${P.p.agent ? `<div><span>Agent</span>${esc(P.p.agent)}</div>` : ''}
    ${P.p.completion ? `<div><span>Completion</span>${dmy(P.p.completion)}</div>` : ''}
  </div>
  ${P.p.notes ? `<p class="note">${esc(P.p.notes).replace(/\n/g, '<br>')}</p>` : ''}
  <h3>Notes on the day</h3><div id="ovoice"></div>
  <label class="form"><textarea id="qn" rows="4" aria-label="Quick notes" placeholder="Anything you notice: smells, neighbours, agent comments...">${esc(P.p.quickNotes || '')}</textarea></label>`;
  mountVoice(P, document.getElementById('ovoice'), null);
  const ta = document.getElementById('todoall'); if (ta) ta.onclick = () => { document.getElementById('todo').innerHTML = next.join(''); document.querySelectorAll('#todo a')[shown]?.focus(); };
  const ics = document.getElementById('ics'); if (ics) ics.onclick = () => exportCalendar(P, calEvents(P, prefs).filter(e => e.date >= today()));
  const qn = document.getElementById('qn');
  qn.onchange = async () => { P.p.quickNotes = qn.value; await saveProp(P, ['quickNotes']); toast('Saved'); };
}

// ---------- rooms ----------
async function tabRooms(P, el) {
  const only = location.hash.endsWith('/rooms/todo'), list = only ? P.rooms.filter(r => !lookedAt(P, r)) : P.rooms, early = ['pre', 'accepted'].includes(stageOf(P.p)); // from the verdict: the rooms not looked at yet
  const floors = [...new Set([...FLOORS.filter(f => list.some(r => r.floor === f)), ...list.map(r => r.floor)])];
  el.innerHTML = `
  ${only ? `<div class="callout i" id="roomstodo"><b>${list.length ? `${list.length} room${list.length === 1 ? '' : 's'} not looked at yet.` : 'Every room has been looked at.'}</b> ${list.length ? "Open one and tap how each part looks. If it needs nothing, tap <b>Nothing to do here</b>." : ''}<br><a class="linkb" href="#/p/${P.p.id}/rooms">Show all rooms</a></div>` : ''}
  <a class="btn primary block big" href="#/p/${P.p.id}/walk">${ic('footprints')} Start the walkthrough</a>
  <p class="hint">Photos and sizes, one step at a time. Or tap a room to measure it, take its photos and add works.</p>
  ${floors.map(f => `<h3 class="floorh">${esc(f)}</h3><div class="cards">${list.filter(r => r.floor === f).map(r => {
    const d = dims(r), miss = missingPrompts(r, P.photos, routeState.stage || defaultStage(P)), rp = P.photos.filter(p => p.roomId === r.id), pc = rp.length;
    const first = (ROOM_TYPES[r.type]?.prompts || [])[0];
    const cover = rp.find(p => p.prompt === first && p.stage === 'viewing') || rp.find(p => p.stage === 'viewing') || rp.slice(-1)[0];
    return `<a class="card room" href="#/p/${P.p.id}/r/${r.id}">
      ${cover ? `<img src="${photoUrl(cover)}" alt="">` : `<div class="ph">${ic('camera')}</div>`}
      <div><b>${esc(r.name)}</b><div class="muted">${d.has ? sizeTxt(d) : `${pc} photo${pc === 1 ? '' : 's'}`}</div>
      <div class="tags">${r.type === 'external' ? '' : sizeFromPlan(r) ? `<span class="tag warn">${ic('ruler')}Confirm size</span>` : d.has ? `<span class="tag ok">${ic('ruler')}Measured</span>` : `<span class="tag warn">${ic('ruler')}Not measured</span>`}${Object.keys(r.cond || {}).length ? `<span class="tag ok">${ic('check')}Condition</span>` : early && !lookedAt(P, r) ? `<span class="tag warn">${ic('info')}Not looked at</span>` : ''}${miss.length ? `<span class="tag warn">${ic('camera')}${miss.length} to take</span>` : `<span class="tag ok">${ic('check')}${pc} photos</span>`}</div></div>${ic('chevron-right', 'chev')}</a>`;
  }).join('')}</div>`).join('')}
  <h3>Add a room</h3>
  <form id="addroom" class="form inline">
    <input name="name" placeholder="Room name, e.g. Box room" aria-label="Room name" required>
    <select name="type" aria-label="Room type" required><option value="" selected>Room type…</option>${Object.entries(ROOM_TYPES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select>
    <select name="floor" aria-label="Floor">${FLOORS.map(f => `<option>${f}</option>`).join('')}</select>
    <button class="btn primary">Add room</button>
  </form>`;
  const drop = keepDraft(document.getElementById('addroom'), `room:${P.p.id}`);
  document.getElementById('addroom').onsubmit = async e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    const id = uid();
    await db.put('rooms', { id, propertyId: P.p.id, ...fd, ...startH(P.p, fd.floor), order: P.rooms.length }); drop();
    location.hash = `#/p/${P.p.id}/r/${id}`;
  };
}

const sizedTag = has => `<span class="tag ${has ? 'ok' : 'warn'}" id="sizedtag">${ic('ruler')}${has ? 'Sized' : 'No size'}</span>`;
async function renderRoom(P, rid) {
  const r = P.rooms.find(x => x.id === rid);
  if (!r) { location.hash = `#/p/${P.p.id}/rooms`; return; }
  routeState.lastRoom = { pid: P.p.id, rid: r.id }; // the quick add's room
  const stage = routeState.stage || defaultStage(P);
  const rates = await getRates();
  const rp = P.photos.filter(p => p.roomId === r.id);
  const sp = rp.filter(p => p.stage === stage);
  const prompts = ROOM_TYPES[r.type]?.prompts || [];
  const d = dims(r);
  const isBed = r.type === 'bedroom';
  const rw = P.works.filter(w => w.roomId === r.id);
  const idx = P.rooms.indexOf(r), nextR = P.rooms[idx + 1];
  $app.innerHTML = topbar(r.name, `#/p/${P.p.id}/rooms`, '', `${r.floor || ''} · room ${idx + 1} of ${P.rooms.length}`) + `
  <main class="pad has-rbar">
    <section>
      <h3>Measurements</h3>
      <form id="rf" class="form formcard">
        <div class="row3">
          <label>Length, m or ft<input name="length" ${sizeKb()} value="${esc(sizeOut(r.length || ''))}"></label>
          <label>Width, m or ft<input name="width" ${sizeKb()} value="${esc(sizeOut(r.width || ''))}"></label>
          <label>Height, m or ft<input name="height" ${sizeKb()} value="${esc(sizeOut(r.height || 2.4))}"></label>
        </div>
        ${ftinHtml()}
        ${['hall', 'landing'].includes(r.type) ? `<label>Stairwell height m (floor to the highest ceiling over the stairs)<input name="stairH" ${sizeKb()} value="${esc(sizeOut(r.stairH || ''))}" placeholder="e.g. 4.8"></label>` : ''}
        <div class="dimout" id="dimout"></div>
        <details><summary>More: name, type, floor, irregular area, windows, doors</summary>
          <label>Name<input name="name" value="${esc(r.name)}"></label>
          <div class="row2"><label>Type<select name="type">${Object.entries(ROOM_TYPES).map(([k, v]) => `<option value="${k}" ${r.type === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
          <label>Floor<select name="floor">${FLOORS.map(f => `<option ${r.floor === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label></div>
          <label>Irregular room: actual floor area m² (overrides L × W)<input name="areaOverride" inputmode="decimal" value="${esc(r.areaOverride || '')}"></label>
          <div class="row3"><label>Windows<input name="windows" inputmode="numeric" value="${esc(r.windows || '')}"></label>
          <label>Doors<input name="doors" inputmode="numeric" value="${esc(r.doors || '')}"></label>
          <label>Radiators<input name="rads" inputmode="numeric" value="${esc(r.rads || '')}"></label></div>
          <button type="button" class="btn danger small" id="delroom">${ic('trash-2')} Delete room</button>
        </details>
        <label>Condition notes<textarea name="notes" rows="2" placeholder="e.g. damp on chimney breast, artex ceiling, single glazed">${esc(r.notes || '')}</textarea></label>
      </form>
      ${RoomScan() && r.type !== 'external' ? `<button class="btn primary block" id="lidarroom">${ic('box')} Scan this room</button><p class="hint">Fills in the sizes. It doesn't add photos: take those below.</p>` : ''}
      <details class="tools"><summary>More ways to measure</summary><div class="toolrow"><button class="btn small" id="scanroom">${ic('box')} Sizes from a scan file</button><button class="btn small" id="ruler">${ic('ruler')} Measure from a photo</button><button class="btn small" id="howto">${ic('info')} How to measure fast</button></div></details>
    </section>
    <section>
      <h3>Photos</h3>
      <div class="seg" role="group" aria-label="Photo stage">${STAGES.map(([k, l]) => `<button data-stage="${k}" aria-pressed="${k === stage}" class="${k === stage ? 'on' : ''}">${l} <small>${rp.filter(p => p.stage === k).length}</small></button>`).join('')}</div>
      <div class="prompts">
        ${prompts.map(pr => { const ph = sp.filter(p => p.prompt === pr); return `
          <div class="prompt ${ph.length ? 'done' : ''}">
            ${ph.length ? `<img src="${photoUrl(ph[ph.length - 1])}" data-view="${ph[ph.length - 1].id}" alt="${esc(pr)}">` : `<button class="shoot" data-prompt="${esc(pr)}" aria-label="Take ${esc(pr)} photo">${ic('camera')}</button>`}
            <span>${esc(pr)}${ph.length > 1 ? ` (${ph.length})` : ''}</span>
            ${ph.length ? `<button class="re" data-prompt="${esc(pr)}" aria-label="Add another ${esc(pr)} photo">${ic('plus')}</button>` : ''}
          </div>`; }).join('')}
      </div>
      ${(() => { const un = sp.filter(p => !prompts.includes(p.prompt)), miss = missingPrompts(r, P.photos, stage).length;
        return `<div class="thumbs" id="unlab">${un.map(p => `<img src="${photoUrl(p)}" data-view="${p.id}" data-drag="${p.id}" draggable="false" alt="">`).join('')}</div>`
          + (un.length && miss ? `<div class="labelbar"><button class="btn tint" id="labelph">${ic('tag')} Label ${un.length} photo${un.length > 1 ? 's' : ''} to the ${miss} missing shot${miss > 1 ? 's' : ''}</button><p class="hint">Or press and hold a photo, then drag it onto a missing shot.</p></div>` : ''); })()}
      <div class="btnrow grow"><button class="btn" id="extra">${ic('camera')} Extra photo</button><button class="btn" id="lib">${ic('image')} From library</button></div>
      <button class="btn tint block" id="aisug">${ic('sparkles')} Suggest works from photos</button>
      ${stage !== 'viewing' && stage !== 'before' && rp.some(p => p.stage === 'before' || p.stage === 'viewing') && sp.length ? `<a class="btn small" href="#/p/${P.p.id}/photos" data-cmproom="${esc(r.id)}">Compare before / after</a>` : ''}
    </section>
    <section>
      <h3>Condition</h3>
      <p class="hint">Tap how each part looks. Tired or Replace adds the usual works below; change your mind and they come off again.</p>
      ${condHtml(r)}
      <div id="rvoice"></div>
      ${r.type === 'external' ? '' : `<details class="card damp" ${(r.damp || []).length ? 'open' : ''}><summary><b>Damp meter readings</b> <span class="muted">${(r.damp || []).length || 'none yet'}</span></summary>
      ${(r.damp || []).length ? `<table class="wt"><thead><tr><th>Wall</th><th class="n">Height</th><th class="n">Reading</th><th></th></tr></thead><tbody>${r.damp.map((x, i) => `<tr><td>${esc(x.wall)}</td><td class="n">${esc(x.h)} cm</td><td class="n ${num(x.v) >= 20 ? 'bad' : ''}">${esc(x.v)}</td><td><button type="button" class="icon-btn" data-ddel="${i}" aria-label="Delete reading">${ic('trash-2', 's')}</button></td></tr>`).join('')}</tbody></table>` : ''}
      <form id="dampf" class="qadd"><div class="row3"><select name="wall" aria-label="Wall">${['Front wall', 'Rear wall', 'Party wall (left)', 'Party wall (right)', 'Chimney breast', 'Internal wall', 'Floor'].map(w => `<option>${w}</option>`).join('')}</select><input name="h" inputmode="decimal" placeholder="cm up" aria-label="Height above floor in cm"><input name="v" inputmode="decimal" placeholder="Reading" aria-label="Meter reading" required></div>
      <button class="btn small">${ic('plus', 's')} Add reading</button><p class="hint">Take readings at 15, 50 and 100 cm. Pin meters are scaled for timber, so on plaster and brick a high reading can mean salts or condensation, not rising damp. The pattern tells you more: a tide mark up to about 1 m on ground floor walls suggests rising damp; patches by gutters, windows or the chimney breast suggest water getting in. Readings print in the reports.</p></form></details>`}
      <h3>Problems in this room</h3>
      ${(() => { const ds = openDefects(P).filter(x => x.roomId === r.id).sort((a, b) => num(b.sev) - num(a.sev)); return ds.length ? `<div class="todo-list" id="rdefects">${ds.map(x => `<a class="todo-row ${num(x.sev) === 3 ? 'bad' : ''}" href="#/p/${P.p.id}/defects"><b>${ic('triangle-alert')}</b><span>${esc(x.desc)}<br><small>${sevOf(x.sev)?.[0] || 'Repair'} · ${esc(x.element)}</small></span>${ic('chevron-right')}</a>`).join('')}</div>` : '<p class="muted">None logged.</p>'; })()}
      <button type="button" class="btn warnb block" id="rprob">${ic('triangle-alert', 's')} Problem here</button>
      <h3>Works in this room</h3>
      <div id="rworks">${worksList(rw, r, rates)}</div>
      <div class="btnrow"><select id="addwork" aria-label="Add a works item"><option value="">+ Add a works item…</option>${addWorkOptions(r, rates, rw)}</select>
      <button class="btn" id="stdpack">${ic('sparkles')} Add every standard item</button></div>
      <form id="qadd" class="qadd"><input name="desc" placeholder="Quick add: e.g. replace front window sill" aria-label="Quick add item" required>
      <div class="row3"><input name="qty" inputmode="decimal" placeholder="Qty" aria-label="Quantity"><select name="unit" aria-label="Unit">${['item', 'each', 'm²', 'm', 'day'].map(u => `<option>${u}</option>`).join('')}</select><input name="rate" inputmode="decimal" placeholder="£ each" aria-label="Rate"></div>
      <button class="btn small">${ic('plus', 's')} Add</button></form>
    </section>
  </main>
  <div class="rbar"><span>${(() => { const m = missingPrompts(r, P.photos, stage).length, tot = prompts.length; return `${r.type === 'external' ? '' : `${sizedTag(d.has)}`}<span class="tag ${m ? 'warn' : 'ok'}">${ic('camera')}${tot - m}/${tot}</span>`; })()}</span>
    <span class="btn small selbtn">${ic('plus', 's')}Work<select id="addwork2" aria-label="Add a works item to this room"><option value="">Add a works item…</option>${addWorkOptions(r, rates, rw)}</select></span>
    ${nextR ? `<a class="btn primary small" href="#/p/${P.p.id}/r/${nextR.id}"><span>Next: ${esc(nextR.name)}</span>${ic('chevron-right', 's')}</a>` : `<a class="btn primary small" href="#/p/${P.p.id}/utilities"><span>Utilities</span>${ic('chevron-right', 's')}</a>`}</div>`;

  const form = document.getElementById('rf');
  const showDims = () => {
    paintFt(); const x = sizeEdited(r, formVals(form)), dd = dims({ ...x, scan: r.scan }), bad = ['length', 'width', 'height'].find(k => sizeUnread(x[k]));
    if (bad) { document.getElementById('dimout').innerHTML = `<span class="bad">Can't read that ${bad}. ${esc(sizeEg())}</span>`; return; }
    if (dd.big) { document.getElementById('dimout').innerHTML = `<span class="bad">Check the units: ${ftIn() ? 'this looks too big for a room' : 'sizes are in metres (e.g. 3.65), and this looks too big'}. It's left out of totals and works quantities until it's fixed.</span>`; return; }
    let warn = dnum(x.height) > 5 ? `<span class="warn">Height looks too big for metres, so 2.4 m is used.</span>` : Math.max(dd.L, dd.W) > 6.5 ? `<span class="warn">Over 6.5 m a side is unusual for a terrace room: check ${ftIn() ? 'the size' : `it's in metres. For feet, type 12'6" or 12ft`}.</span>` : '';
    if (!warn && isBed && dd.has) warn = dd.floor < ROOM_MIN.single ? `<span class="bad">Below ${ROOM_MIN.single} m² minimum for a bedroom</span>` : dd.floor < ROOM_MIN.double ? `<span class="warn">Single bedroom size (under ${ROOM_MIN.double} m² for a double)</span>` : `<span class="okc">Double bedroom size</span>`;
    document.getElementById('dimout').innerHTML = dd.has ? `<b>${f1(dd.floor)} m²</b> (${Math.round(dd.floor * 10.764)} ft²) · walls ${f1(dd.walls)} m² · ${dd.scanned && !dd.rawScan ? 'skirting' : 'perimeter'} ${f1(dd.perim)} m${dd.scanned ? ` <span class="tag ok">${ic('box')}${dd.rawScan ? 'Scanned shape' : 'Scanned: less doors and windows'}</span>` : ''} ${warn ? '<br>' + warn : ''}${dnum(x.height) === dnum(r.height) && heightGuess(r) ? '<br><span class="muted">The height is assumed (2.4 m) until you type it.</span>' : ''}` : '<span class="muted">Enter length and width</span>';
  };
  showDims();
  form.oninput = showDims; drawn.set(form, formVals(form));
  form.onchange = async e => {
    if (e?.target?.name === 'height') r.hOk = !!e.target.value.trim();
    if (['length', 'width', 'areaOverride'].includes(e?.target?.name)) r.sizeOk = true; // floor size typed on site (height alone doesn't confirm the plan's length and width)
    const conv = [];
    for (const k of ['length', 'width', 'height', ...(ftIn() ? ['stairH'] : [])]) { const el = form.querySelector(`[name=${k}]`); if (e?.detail === 'typing' && el === document.activeElement) continue; /* 12' may be on its way to 12'6 */ const m = el && typedFt(el.value); if (m != null) { conv.push(`${typedFtTxt(el.value)} = ${m.toFixed(2)} m`); el.value = sizeOut(m.toFixed(2)); } }
    if (conv.length) showDims();
    const ov = form.querySelector('[name=areaOverride]'), x = sizeEdited(r, { ...r, ...typedIn(form, formVals(form)) });
    const area = String(x.areaOverride ?? '');
    if (ov.value !== area) { ov.value = area; drawn.set(form, formVals(form)); showDims(); }
    if (area !== String(r.areaOverride ?? '')) x.areaSrc = '';
    Object.assign(r, x); await saveRec('rooms', r); showSaved(form, r); if (form.isConnected) showDims();
    { const h = document.querySelector('.top h1'); if (h?.firstChild) h.firstChild.nodeValue = r.name; }
    const rwEl = document.getElementById('rworks'); if (rwEl) rwEl.innerHTML = worksList(rw, r, rates);
    { const tg = document.getElementById('sizedtag'); if (tg) tg.outerHTML = sizedTag(dims(r).has); }
    const bad = ['length', 'width', 'height'].includes(e?.target?.name) && sizeUnread(r[e.target.name]);
    if (conv.length || !bad) toast(conv.length ? `Converted ${conv.join(', ')}` : 'Saved'); // a size that can't be read has said so under the box
  };
  document.getElementById('delroom').onclick = () => deleteRoom(P, r);
  document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { routeState.stage = b.dataset.stage; render(); });
  mountVoice(P, document.getElementById('rvoice'), r.id);
  bindCond(P, $app, async () => { const y = scrollY; await render(); scrollTo(0, y); });
  const shoot = (prompt, camera = true, multiple = false, tile = null) => addPhotos(P, r, stage, { prompt, camera, multiple, tile });
  document.querySelectorAll('[data-prompt]').forEach(b => b.onclick = () => shoot(b.dataset.prompt, true, false, b.classList.contains('shoot') ? b : null));
  document.querySelectorAll('.prompt > span').forEach(s => s.onclick = () => s.parentElement.querySelector('.shoot, img')?.click()); // the words are part of the tile
  document.getElementById('extra').onclick = () => shoot('');
  document.getElementById('lib').onclick = () => shoot('', false, true);
  document.getElementById('labelph')?.addEventListener('click', () => labelPhotos(P, r, stage, sp.filter(p => !prompts.includes(p.prompt))));
  document.getElementById('rprob').onclick = () => problemHere(P, r, rp[rp.length - 1], render);
  bindPhotoDrag(P, r);
  bindViewer(P);
  bindWorks(P, rw, r, rates, () => document.getElementById('rworks'));
  const dampf = document.getElementById('dampf');
  if (dampf) {
    dampf.onsubmit = async e => { e.preventDefault(); const fd = Object.fromEntries(new FormData(dampf)); r.damp = (r.damp || []).map(x => x.id ? x : { ...x, id: uid() }); r.damp.push({ id: uid(), wall: fd.wall, h: fd.h || '', v: fd.v, at: today() }); await saveRec('rooms', r); render(); };
    dampf.closest('details').querySelectorAll('[data-ddel]').forEach(b => { b.onclick = async () => {
      r.damp = r.damp.map(y => y.id ? y : { ...y, id: uid() }); const x = r.damp[+b.dataset.ddel], was = structuredClone(r);
      r.damp = r.damp.filter(y => y !== x); await saveRec('rooms', r); const now = structuredClone(r); scheduleSync(9000); render(); // hold the upload while Undo is on screen
      toast('Reading deleted', { label: 'Undo', fn: () => undoRec('rooms', was, now) }); }; });
  }
  const qdrop = keepDraft(document.getElementById('qadd'), `qadd:${P.p.id}:${r.id}`);
  document.getElementById('qadd').onsubmit = async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target));
    await addWork(P, 'custom', r.id, rates, { desc: fd.desc.trim(), qty: decNum(fd.qty) || 1, unit: fd.unit, rate: decNum(fd.rate), trade: '' });
    qdrop(); toast('Added'); render();
  };
  document.querySelectorAll('#addwork, #addwork2').forEach(sel => sel.onchange = async e => {
    if (!e.target.value) return;
    const wid = await addWork(P, e.target.value, r.id, rates); toast(`Added ${ITEM[e.target.value]?.desc || "item"}`); pulseAfter(`[data-wid="${wid}"]`); render();
  });
  document.getElementById('stdpack').onclick = async () => { const was = new Set(P.works.map(w => w.id)), n = await addStandardPack(P, r, rates); render(); if (n) await undoAdded(P, was, `${n} item${n === 1 ? '' : 's'} added`); else toast('Nothing to add: the standard items are already in'); };
  document.getElementById('scanroom').onclick = () => uploadScan(P, r.id);
  const lr = document.getElementById('lidarroom'); if (lr) lr.onclick = () => lidarScan(P, r.id);
  document.getElementById('ruler').onclick = () => photoRuler(sp.length ? sp : rp, r, form);
  document.getElementById('aisug').onclick = () => { const pool = sp.length ? sp : rp.filter(p => p.stage === 'viewing' || p.stage === 'before'); aiSuggestRoom(P, r, pool.length ? pool : rp); };
  document.getElementById('howto').onclick = () => modal(`<h3>Fastest way to measure</h3>
    ${RoomScan() ? '<p><b>Scan this room:</b> walk slowly round it with the phone and the sizes, doors and windows fill in for you.</p>' : ''}
    <p><b>Laser measure (best):</b> a £20–£40 Bluetooth-free laser gives ±2 mm. Wall to wall, type it in. About 15 seconds a room.</p>
    <p><b>iPhone with LiDAR (Pro models):</b> open Apple's <b>Measure</b> app, point at one wall and drag to the other. It's accurate to a few cm in a clear room. Type the result in here.</p>
    <p><b>A 3D scan you already have:</b> tap <b>Sizes from a scan file</b> and pick the <b>GLB</b> file. Length, width and height fill in for you.</p>
    <p><b>From a photo:</b> use <b>Measure from a photo</b> and tap the edges of a door (a standard UK internal door is 762 × 1981 mm). It's a rough check, ±10%, best for things on the same wall as the door.</p>`);
}

// Delete a room with its own photos and planned works. What also belongs to something else is kept under Whole house: photos of
// receipts, snags, defects, utilities and locked inventories, voice notes, and works that are quoted, done, priced by a builder or tied to a receipt or defect.
async function deleteRoom(P, r) {
  const pid = P.p.id, here = x => x.roomId === r.id, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const [p, photos, works, receipts, snags, voice] = await Promise.all([db.get('properties', pid), ...['photos', 'works', 'receipts', 'snags', 'voice'].map(s => db.byProp(s, pid))]);
  const defects = p.defects || [], builders = p.builders || [], linked = new Set([...receipts, ...snags, ...defects].map(x => x.photoId).filter(Boolean));
  const keepPh = x => x.stage === 'receipt' || x.snagId || x.defectId || x.utilityId || linked.has(x.id) || photoHeld({ ...P, p, photos }, x.id);
  const keepW = w => ['quoted', 'done'].includes(w.status) || builders.some(b => lineUsed(b.lines?.[w.id]) || num(b.quote?.[r.id]) > 0) || receipts.some(x => x.workId === w.id) || defects.some(d => d.id === w.defectId || d.workId === w.id || (d.workIds || []).includes(w.id));
  const ph = photos.filter(here), ws = works.filter(here), gonePh = ph.filter(x => !keepPh(x)), goneW = ws.filter(w => !keepW(w)), keptW = ws.filter(keepW), keptPh = ph.filter(keepPh), notes = voice.filter(here);
  const goes = [gonePh.length && many(gonePh.length, 'photo'), goneW.length && many(goneW.length, 'planned works item')].filter(Boolean).join(' and ');
  const stays = [keptW.length && `${many(keptW.length, 'works item')} (quoted, done, priced, or for a receipt or defect)`, keptPh.length && `${many(keptPh.length, 'photo')} of receipts, snags, defects, utilities or a locked inventory`, notes.length && many(notes.length, 'voice note')].filter(Boolean);
  if (!await sure({ title: `Delete ${r.name}${goes ? ` with its ${goes}` : ''}?`, body: stays.length ? `Kept under Whole house: ${stays.join('; ')}.` : '', ok: 'Delete room' })) return;
  // Safari can lose a Blob read from IndexedDB once its record is deleted: copy the files into memory first
  for (const x of gonePh) for (const k of ['blob', 'thumb']) if (x[k] instanceof Blob) { try { x[k] = new Blob([await x[k].arrayBuffer()], { type: x[k].type }); } catch {} }
  const moved = [...[['photos', keptPh], ['receipts', receipts.filter(here)], ['snags', snags.filter(here)], ['voice', notes]].flatMap(([s, l]) => l.map(x => [s, x, { ...x, roomId: null }])),
    ...keptW.map(w => ['works', w, { ...w, roomId: null, desc: `${w.desc} (${r.name})`, ...(w.qtyMode === 'auto' ? { qty: Math.round(workQty(w, r) * 100) / 100, qtyMode: 'manual' } : {}) }])]; // no room to measure it from now
  const p2 = structuredClone(p); if (lockAt(p2.inv) && !p2.inv.lock) p2.inv.lock = lockOf({ ...P, p: p2, photos }); // the locked check-in keeps the room
  if (outSigned({ p: p2 }) && !p2.inv.out.rec) p2.inv.out.rec = outRec({ ...P, p: p2, photos }); // and so does a signed check-out
  for (const d of p2.defects || []) if (here(d)) d.roomId = null;
  for (const b of p2.builders || []) roomPriceToHouse({ ...P, p, works }, b, r, keptW);
  moved.push(['properties', p, p2]);
  const { updatedAt, uploaded, ...room } = await db.get('rooms', r.id) || r;
  await db.batch(moved.map(([s, was, now]) => [s, was, cur => cur && mergeInto(cur, was, now)]), [['rooms', r.id], ...gonePh.map(x => ['photos', x.id]), ...goneW.map(x => ['works', x.id])]);
  scheduleSync(UNDO_MS + 3000); // hold the upload while Undo is on screen
  addEventListener('hashchange', () => setTimeout(() => toast(`${r.name} deleted`, { label: 'Undo', ms: UNDO_MS, fn: async () => {
    await db.batch([['rooms', room], ...gonePh.map(({ updatedAt, uploaded, ...x }) => ['photos', x]), ...goneW.map(x => ['works', { ...x }]), ...moved.map(([s, was, now]) => [s, was, cur => cur && mergeInto(cur, now, was)])]);
    render();
  } })), { once: true });
  location.hash = `#/p/${pid}/rooms`;
}
// A builder's price for a room that is going, moved to Whole house so their total (and the contract sum) doesn't change.
// b is changed in place; P holds the property as it was, kept the room's works that are moving.
function roomPriceToHouse(P, b, r, kept) {
  if (num(b.lump) || byTradeMode(b) || !kept.length) return;
  const ls = lineSecs(P, b), house = num(b.quote?.house), room = builderSection(P, b, r.id, ls) / vatF(b);
  if (!room) return;
  if (ls.has(r.id)) { // priced line by line: the lines move with the works, unless Whole house has one price, which they then add to
    if (ls.has('house') || !house) return;
    for (const w of kept) delete b.lines[w.id];
    b.quote.house = Math.round((house + room) * 100) / 100;
  } else if (ls.has('house') && kept.length) { // one price for the room, but Whole house is line by line: share it out by our estimate
    const est = kept.map(w => lineCost(w, r)), all = est.reduce((t, x) => t + x, 0); let left = room;
    kept.forEach((w, i) => { const v = i === kept.length - 1 ? left : Math.round((all ? room * est[i] / all : room / kept.length) * 100) / 100; left = Math.round((left - v) * 100) / 100; (b.lines ||= {})[w.id] = { p: v, s: 'inc' }; });
  } else b.quote.house = house + room;
  if (b.quote) delete b.quote[r.id];
}

// ---------- works ----------
function worksList(ws, room, rates, showRoom) {
  if (!ws.length) return `<p class="muted">No works items yet.</p>`;
  return `<div class="works">${ws.map(w => {
    const q = workQty(w, room), t = lineCost(w, room), noSz = needsSize(w, q), pr = w.priority || 'essential';
    return `<details class="witem ${w.status}" data-wid="${w.id}" ${openW.has(w.id) ? 'open' : ''}>
      <summary class="wrow"><span class="dot ${pr}" title="${PRIORITIES.find(p => p[0] === pr)?.[1] || pr}"></span><span class="wname">${esc(w.desc)}<small>${noSz ? '<b class="warn">No size yet</b>' : `${f2(q).replace(/\.00$/, '')} ${esc(w.unit)}`} @ ${gbp(num(w.rate))}${w.status && w.status !== 'planned' ? ` · <b class="st ${w.status}">${stLabel(w.status)}</b>` : ''}</small></span><span class="wtot">${gbp(t)}</span></summary>
      <div class="wedit">
      <input class="wdesc" value="${esc(w.desc)}" data-f="desc" aria-label="Item description">
      <div class="wsub">
        <label>Qty<input inputmode="decimal" data-f="qty" value="${w.qtyMode === 'auto' ? f2(q) : esc(w.qty)}" ${w.qtyMode === 'auto' ? 'title="Auto from room size. Edit to override."' : noSz ? `placeholder="${esc(w.unit)}?"` : ''}></label><span>${esc(w.unit)}${w.qtyMode === 'auto' ? ' <i>auto</i>' : ''}</span>
        <label>@ £<input inputmode="decimal" data-f="rate" value="${esc(w.rate)}"></label>
      </div>
      <div class="wsub">
        <select data-f="status" aria-label="Status">${STATUS_W.map(([s, l]) => `<option value="${s}" ${w.status === s ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select data-f="priority" aria-label="Priority" class="prio ${w.priority || 'essential'}">${PRIORITIES.map(([k, l]) => `<option value="${k}" ${(w.priority || 'essential') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select data-f="phase" aria-label="Phase">${PHASES.map(ph => `<option value="${ph.k}" ${phaseOf(w) === ph.k ? 'selected' : ''}>${ph.short}</option>`).join('')}</select>
      </div>
      <label class="wspec">Spec and notes for the builder<textarea data-f="spec" rows="2" placeholder="e.g. white gloss shaker kitchen, 8 units, laminate worktop, customer supplies appliances">${esc(w.spec || '')}</textarea></label>${SPEC_TEMPLATES[w.key] && !(w.spec || '').trim() ? `<button type="button" class="btn small" data-spec="${w.id}">${ic('file-text', 's')} Use the standard spec</button>` : ''}
      ${w.key === 'custom' || ITEM[w.key]?.q === 'manual' ? `<div class="wsub"><select data-f="unit" aria-label="Unit">${['item', 'each', 'm²', 'm', 'day'].map(u => `<option ${w.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select><input data-f="trade" list="trades" value="${esc(w.trade || '')}" placeholder="Trade" aria-label="Trade"></div>` : ''}
      <button class="btn small danger" data-del="${w.id}">${ic('trash-2', 's')} Delete item</button></div></details>`;
  }).join('')}</div><datalist id="trades">${[...new Set(WORK_ITEMS.map(w => w.trade).filter(Boolean))].map(t => `<option value="${esc(t)}">`).join('')}</datalist>`;
}
function bindWorks(P, ws, room, rates, container, roomOf) {
  const root = container();
  if (!root) return;
  root.onchange = async e => {
    const row = e.target.closest('[data-wid]'); if (!row) return;
    const w = ws.find(x => x.id === row.dataset.wid); const f = e.target.dataset.f;
    if (f === 'qty') { w.qty = decNum(e.target.value); w.qtyMode = 'manual'; }
    else if (f === 'rate') w.rate = decNum(e.target.value);
    else w[f] = e.target.value;
    if (f === 'status') w.prog = w.status === 'done' ? 100 : num(w.prog) >= 100 ? 0 : w.prog; // done is 100% in the valuation, and back from done is not
    await saveRec('works', w);
    if (f === 'desc' || f === 'spec' || f === 'trade') { toast('Saved'); pulse(row.querySelector('summary')); } else { pulseAfter(`[data-wid="${w.id}"] > summary`); render(); }
  };
  root.onclick = async e => {
    const sp = e.target.closest('[data-spec]');
    if (sp) { const w = ws.find(x => x.id === sp.dataset.spec); if (w) { w.spec = SPEC_TEMPLATES[w.key]; await saveRec('works', w); openW.add(w.id); toast('Standard spec added: edit it to suit'); render(); } return; }
    const id = e.target.closest('[data-del]')?.dataset.del; if (!id) return;
    const w = ws.find(x => x.id === id); openW.delete(id);
    if (w) await delUndo('works', w, 'Item', 20000);
  };
  root.addEventListener('click', e => { const sm = e.target.closest('summary'); if (sm) sm.parentElement.dataset.tapped = '1'; }, true);
  root.addEventListener('toggle', e => { const d = e.target;
    if (d.dataset?.tapped && d.open && !reduceMotion()) { const body = d.querySelector(':scope > :not(summary)'); body?.animate?.([{ opacity: 0, transform: 'translateY(-8px) scaleY(.96)', transformOrigin: 'top' }, { opacity: 1, transform: 'none', transformOrigin: 'top' }], { duration: 200, easing: 'cubic-bezier(.2, .8, .2, 1)' }); }
    if (d.dataset) delete d.dataset.tapped;
    if (d.dataset?.wid) d.open ? openW.add(d.dataset.wid) : openW.delete(d.dataset.wid);
    if (d.dataset?.wroom && !(wf.st !== 'all' || wf.pr)) { d.open ? openRooms.add(d.dataset.wroom) : openRooms.delete(d.dataset.wroom); const b = document.getElementById('wexp'); if (b) b.textContent = openRooms.size ? 'Fold all' : 'Open all'; } }, true);
}
// area and length items no room size gives (re-roof, repointing, render, tiling): 1 m² would look like a price
const typedSize = key => ITEM[key]?.q === 'manual' && ['m²', 'm'].includes(ITEM[key].unit);
let workSeq = 0;
async function addWork(P, key, roomId, rates, extra = {}) {
  const w = newWork(P, key, roomId, rates, extra); if (typedSize(key) && !extra.qty) openW.add(w.id); // no size to go on: left blank, and opened so it can be typed in
  await db.put('works', w);
  return w.id;
}
function newWork(P, key, roomId, rates, extra = {}) {
  const t = ITEM[key], auto = ['floor', 'walls', 'wc', 'perim'].includes(t.q);
  return { id: uid(), created: new Date().toISOString() + String(++workSeq).padStart(4, '0'), propertyId: P.p.id, roomId, key, desc: t.desc, unit: t.unit, qtyMode: auto ? 'auto' : 'manual', qty: typedSize(key) ? '' : 1, rate: rates[key], status: 'planned', trade: t.trade, ...extra };
}
// ---------- condition taps: OK / Tired / Replace per element, which build the room's works ----------
// An item is a works key, [key, qty] or a custom line. '$floor' is LVT in wet rooms and halls, carpet elsewhere.
const CX = (desc, rate, trade) => ({ key: 'custom', desc, rate, trade });
const COND_EL = {
  // Replace means replace: walls are hacked off and replastered, a ceiling overboarded and skimmed. The button says "Replaster" (v54)
  walls:    { l: 'Walls', tired: ['paint'], replace: ['hackoff', 'paint'], rl: 'Replaster' },
  ceiling:  { l: 'Ceiling', tired: ['paint'], replace: ['ceilpb', 'paint'], rl: 'Replaster' },
  floor:    { l: 'Floor', tired: ['$floor'], replace: ['subfloor', '$floor'] },
  joinery:  { l: 'Door and skirting', tired: ['skirting'], replace: ['door', 'skirting'] },
  heating:  { l: 'Radiator', tired: ['rad'], replace: ['rad'] },
  electrics:{ l: 'Sockets and lights', tired: ['light'], replace: ['light', ['socket', 2]] },
  window:   { l: 'Window', tired: [CX('Window repairs: seals, handles, easing', 120, 'Windows')], replace: ['window'] },
  kitchen:  { l: 'Kitchen units', tired: [CX('Kitchen refresh: new doors and worktops', 1800, 'Kitchen')], replace: ['kitchen', 'fan'] },
  bathroom: { l: 'Bathroom suite', tired: [CX('Bathroom refresh: reseal, regrout, new taps', 600, 'Plumber')], replace: ['bathroom', ['tiling', 8], 'fan'] },
  roof:     { l: 'Roof', tired: ['roof'], replace: [['reroof', 45], 'scaffold'] },
  chimney:  { l: 'Chimney', tired: ['chimney'], replace: ['chimney', 'flashing'] },
  brick:    { l: 'Brickwork and pointing', tired: [['repoint', 10]], replace: [['repoint', 30]] },
  gutters:  { l: 'Gutters and downpipes', tired: ['gutters'], replace: [['castgut', 20]] },
  frontdoor:{ l: 'Front door', tired: [CX('Front door: ease, new lock and furniture', 150, 'Joiner')], replace: ['frontdoor'] },
  backdoor: { l: 'Rear door', tired: [CX('Rear door: ease, new lock and furniture', 150, 'Joiner')], replace: ['backdoor'] },
  yard:     { l: 'Yard and walls', tired: ['yard'], replace: ['yard', 'skip'] },
};
const COND_BY_TYPE = {
  hall: ['walls', 'ceiling', 'floor', 'joinery', 'heating', 'electrics'],
  living: ['walls', 'ceiling', 'floor', 'joinery', 'heating', 'electrics', 'window'],
  bedroom: ['walls', 'ceiling', 'floor', 'joinery', 'heating', 'electrics', 'window'],
  kitchen: ['kitchen', 'walls', 'ceiling', 'floor', 'joinery', 'electrics', 'window'],
  bathroom: ['bathroom', 'walls', 'ceiling', 'floor', 'joinery', 'heating', 'window'],
  landing: ['walls', 'ceiling', 'floor', 'electrics'],
  utility: ['walls', 'ceiling', 'floor'], other: ['walls', 'ceiling', 'floor'],
  external: ['roof', 'chimney', 'brick', 'gutters', 'frontdoor', 'backdoor', 'yard'],
};
const condEls = r => COND_BY_TYPE[r.type] || COND_BY_TYPE.other;
function condItems(r, el, v) {
  const list = (v && COND_EL[el]?.[v]) || [];
  return list.map(x => { if (x === '$floor') x = ['kitchen', 'bathroom', 'hall', 'utility'].includes(r.type) ? 'lvt' : 'carpet';
    const n = { window: winCount(r), door: num(r.doors), rad: num(r.rads) }[x]; // as many as the room has, when it says
    return typeof x === 'string' ? { key: x, ...(n > 1 ? { qty: Math.round(n) } : {}) } : Array.isArray(x) ? { key: x[0], qty: x[1] } : x; });
}
const sameItem = (w, x) => w.key === x.key && (x.key !== 'custom' || w.desc === x.desc);
// Set one element's rating and bring the room's works in line: add what the rating needs (unless the room
// already has it), and take away planned items an earlier rating added that nothing asks for now.
// Taps are queued so two quick taps can't both add the same item
let condQ = Promise.resolve();
function setCond(...a) { const run = condQ.then(() => setCondNow(...a)); condQ = run.catch(() => {}); return run; }
async function setCondNow(P, r, el, v, rates) {
  const was = { ...(r.cond || {}) }; r.cond = { ...(r.cond || {}), [el]: v }; if (!v) delete r.cond[el];
  try { return await condWorks(P, r, el, rates); } catch (e) { // the rating is only saved once its works are
    r.cond = was; await condWorks(P, r, el, rates).catch(() => {}); throw e; } // best effort: put the works back in line with the old rating
}
async function condWorks(P, r, el, rates) {
  const want = el => condItems(r, el, r.cond[el]);
  const mine = (await db.byProp('works', P.p.id)).filter(w => w.roomId === r.id); // fresh: an earlier queued tap may have changed them
  let added = 0, removed = 0;
  for (const w of mine.filter(w => w.condKey === el && !want(el).some(x => sameItem(w, x)))) {
    if (w.status && w.status !== 'planned') continue; // quoted or done: leave it alone
    const other = Object.keys(r.cond).find(e => e !== el && want(e).some(x => sameItem(w, x)));
    if (other) { w.condKey = other; await db.put('works', w); } else { await db.del('works', w.id); removed++; }
  }
  const left = (await db.byProp('works', P.p.id)).filter(w => w.roomId === r.id);
  for (const x of want(el)) {
    const ex = left.find(w => sameItem(w, x));
    if (ex) { // already there: follow the quantity this rating asks for (e.g. repoint 10 m² Tired, 30 m² Replace) if it's still ours to change
      if (x.qty && (ex.condKey || needsSize(ex, workQty(ex, r))) && +ex.qty !== x.qty && (!ex.status || ex.status === 'planned')) { ex.qty = x.qty; ex.qtyMode = 'manual'; await db.put('works', ex); }
      continue;
    }
    await addWork(P, x.key, r.id, rates, { condKey: el, ...(x.key === 'custom' ? { desc: x.desc, rate: x.rate, trade: x.trade, unit: 'item' } : {}), ...(x.qty ? { qty: x.qty } : {}) }); added++;
  }
  await saveRec('rooms', r);
  return { added, removed };
}
function condHtml(r) {
  return `<div class="cnd" data-room="${r.id}">${condEls(r).map(el => { const v = r.cond?.[el] || '';
    return `<div class="cnd-row"><span>${COND_EL[el].l}</span><div class="tri3" role="group" aria-label="${COND_EL[el].l}">${[['ok', 'OK'], ['tired', 'Tired'], ['replace', COND_EL[el].rl || 'Replace']].map(([k, l]) => `<button type="button" data-cel="${el}" data-cv="${k}" class="${v === k ? 'on ' + k : ''}" aria-pressed="${v === k}">${l}</button>`).join('')}</div></div>`; }).join('')}
    ${condEls(r).every(el => r.cond?.[el]) ? '' : `<button type="button" class="btn block" data-callok>${ic('check')} ${Object.values(r.cond || {}).some(v => v && v !== 'ok') ? 'The rest is OK' : 'Nothing to do here: it is all OK'}</button>`}</div>`;
}
function bindCond(P, root, after) {
  const paint = (box, el, v) => box.querySelectorAll(`[data-cel="${el}"]`).forEach(x => { const on = x.dataset.cv === v; x.className = on ? 'on ' + v : ''; x.setAttribute('aria-pressed', on); });
  root.querySelectorAll('[data-cel]').forEach(b => b.onclick = async () => {
    const box = b.closest('[data-room]'), r = P.rooms.find(x => x.id === box.dataset.room); if (!r) return;
    // toggle against what's on screen (updated at tap time), so a quick second tap clears even while the first is still saving
    const el = b.dataset.cel, shown = box.querySelector(`[data-cel="${el}"].on`)?.dataset.cv || '', v = shown === b.dataset.cv ? '' : b.dataset.cv;
    paint(box, el, v); haptic();
    let res; try { res = await setCond(P, r, el, v, await getRates()); }
    catch { paint(box, el, r.cond?.[el] || ''); P.works = await db.byProp('works', P.p.id); toast("Couldn't save that. Check the phone has free space, then tap again."); return; }
    P.works = await db.byProp('works', P.p.id);
    toast(res.added || res.removed ? [res.added && `${res.added} added to works`, res.removed && `${res.removed} taken off`].filter(Boolean).join(', ') : 'Saved');
    after?.();
  });
  // a room that needs nothing: every part not rated yet is marked OK, so it counts as looked at
  root.querySelectorAll('[data-callok]').forEach(b => b.onclick = async () => {
    const box = b.closest('[data-room]'), r = P.rooms.find(x => x.id === box.dataset.room); if (!r) return; b.disabled = true;
    const run = condQ.then(async () => { const was = structuredClone(r); r.cond = { ...(r.cond || {}) }; for (const el of condEls(r)) r.cond[el] ||= 'ok'; await saveRec('rooms', r); return was; }); condQ = run.catch(() => {});
    let was; try { was = await run; } catch (e) { b.disabled = false; throw e; }
    const now = structuredClone(r); for (const el of condEls(r)) paint(box, el, r.cond[el]); b.remove();
    toast('Marked OK', { label: 'Undo', fn: () => undoRec('rooms', was, now) }); after?.();
  });
}
// Sizes copied from the agent's plan (or read by AI) are estimates until confirmed on site
const sizeFromPlan = r => !r.sizeOk && dims(r).has && (r.sizeSrc === 'plan' || /agent plan|measure on site|estimated from the agent/i.test(r.notes || ''));

const STD = {
  hall: ['skimw', 'skimc', 'paint', 'lvt', 'skirting', 'light', 'alarm', 'stairc', 'handrail'],
  living: ['skimw', 'skimc', 'paint', 'carpet', 'skirting', 'door', 'rad', ['socket', 2], 'light'],
  kitchen: ['skimw', 'skimc', 'paint', 'lvt', 'skirting', 'door', 'kitchen', 'fan', 'alarm'],
  bathroom: ['skimc', 'paint', 'lvt', 'door', 'bathroom', 'fan', 'tiling'],
  bedroom: ['skimw', 'skimc', 'paint', 'carpet', 'skirting', 'door', 'rad', ['socket', 2], 'light'],
  landing: ['skimw', 'skimc', 'paint', 'carpet', 'skirting', 'light', 'alarm'],
  utility: ['skimw', 'paint', 'lvt'],
  cellar: ['strip', 'paint'], loft: [],
  external: ['scaffold', 'roof', 'chimney', 'gutters', 'yard'],
  other: ['skimw', 'paint'],
};
// Work that another item already pays for: a rewire comes with sockets, lights, alarms, a new consumer
// unit and its own certificate (which stands in for an EICR); hacking off and replastering a room's walls
// leaves nothing to skim, nor does overboarding a ceiling; new gutters or a re-roof leave none to repair. Counting both doubles the cost.
// spec: a kitchen or bathroom only covers what its own spec says it includes, so one with no spec yet covers nothing
const inSpec = re => x => String(x.spec || '').split(/[.;\n]/).some(s => re.test(s) && !/\b(exclud|excl\b|not incl|without|no |by others|separate)/i.test(s));
const FITOUT = { tiling: inSpec(/\btil(ed|es|ing)\b/i), fan: inSpec(/\bextract(or|ion)\b/i), lvt: inSpec(/\b(lvt|vinyl|flooring)\b/i), towelrail: inSpec(/\btowel (rail|radiator|warmer)/i), rad: x => inSpec(/\bradiators?\b/i)({ spec: String(x.spec || '').replace(/towel (rail )?radiator/gi, 'towel rail') }) };
const NOT_HABITABLE = ['hall', 'landing', 'utility', 'cellar', 'loft', 'external']; // the heating spec puts radiators in habitable rooms: one anywhere else is on top of it
const COVERS = { rewire: { keys: ['socket', 'light', 'alarm', 'cu', 'eicr'], room: false, what: 'the full rewire' }, hackoff: { keys: ['skimw'], room: true, what: 'hacking off and replastering' },
  ceilpb: { keys: ['skimc'], room: true, what: 'overboarding and skimming the ceiling' }, castgut: { keys: ['gutters'], room: false, what: 'replacing the gutters' }, reroof: { keys: ['roof'], room: false, what: 'the re-roof' },
  bathroom: { keys: ['tiling', 'fan', 'lvt', 'towelrail', 'rad'], room: true, spec: FITOUT, what: 'the bathroom spec' }, kitchen: { keys: ['tiling', 'fan', 'lvt', 'rad'], room: true, spec: FITOUT, what: 'the kitchen spec' },
  ch: { keys: ['rad', 'towelrail'], room: false, spec: FITOUT, skip: (w, type) => w.key === 'rad' && NOT_HABITABLE.includes(type), what: 'the central heating spec' } };
function coveredBy(works, w, type = '') { // type: the kind of room w is in
  for (const [by, c] of Object.entries(COVERS)) if (c.keys.includes(w.key) && !c.skip?.(w, type) && works.some(x => x.key === by && (!c.room || x.roomId === w.roomId) && (!c.spec || c.spec[w.key](x)))) return by;
  return null;
}
// only an item with a real quantity covers another: a re-roof with no size (or the 1 m² older versions put in) doesn't pay for the roof repairs
function overlaps(P) {
  const rb = Object.fromEntries(P.rooms.map(r => [r.id, r])), real = P.works.filter(w => workQty(w, rb[w.roomId]) > (typedSize(w.key) && w.unit === ITEM[w.key].unit ? 1 : 0));
  return P.works.map(w => ({ w, by: coveredBy(real, w, rb[w.roomId]?.type) })).filter(o => o.by);
}
const overlapTxt = ov => [...new Set(ov.map(o => o.by))].map(by => `${esc(ov.filter(o => o.by === by).map(o => o.w.desc || ITEM[o.w.key]?.desc).filter((v, i, a) => a.indexOf(v) === i).join(', '))}: already part of ${COVERS[by].what}`).join('. ');
// Two of these planned together are different jobs, not one job twice: only one is needed, but which one is for the user to say
const EITHER = { cu: ['rewire', 'An electrical test (EICR) shows whether the wiring needs doing, or only the fuse box.'], gutters: ['castgut', ''], roof: ['reroof', 'A roofer can say whether it can be repaired.'] };
const planned = w => !w.status || w.status === 'planned';
const eitherOf = (P, ov = overlaps(P)) => Object.entries(EITHER).map(([k, [by, hint]]) => ({ by, hint, small: ov.filter(o => o.w.key === k && o.by === by && planned(o.w)).map(o => o.w), big: P.works.filter(w => w.key === by) })).filter(g => g.small.length && g.big.every(planned));
// Asks which of each pair to keep. Resolves to { [by]: small | big | both }, or null if it was closed
function askEither(P, G) {
  const rb = Object.fromEntries(P.rooms.map(r => [r.id, r])), say = L => `${esc([...new Set(L.map(w => w.desc))].join(', '))} (${gbp(L.reduce((t, w) => t + lineCost(w, rb[w.roomId]), 0))})`;
  return new Promise(res => { let out = null;
    const m = modal(`<h3>Which do you need?</h3><p class="hint">These are different jobs, so nothing is removed until you choose.</p><form id="eitherf" class="form">${G.map(g => `<div role="radiogroup" aria-label="Which to keep">${g.hint ? `<p class="hint">${g.hint}</p>` : ''}${[['small', `Keep ${say(g.small)}`], ['big', `Keep ${say(g.big)}`], ['both', 'Keep both for now']].map(([v, l]) => `<label class="tick"><input type="radio" name="${g.by}" value="${v}" required> <span>${l}</span></label>`).join('')}</div>`).join('')}<button class="btn primary block">Remove the rest</button></form>`);
    m.querySelector('#eitherf').onsubmit = e => { e.preventDefault(); out = Object.fromEntries(new FormData(e.target)); m.close(); }; m.addEventListener('close', () => res(out)); });
}
// one Undo for a whole batch of added works; only the lines that batch added are taken off again
async function undoAdded(P, was, msg) {
  const ids = (await db.byProp('works', P.p.id)).filter(w => !was.has(w.id)).map(w => w.id);
  toast(msg, ids.length ? { label: 'Undo', ms: UNDO_MS, fn: async () => { for (const id of ids) await db.del('works', id); render(); } } : undefined);
}
// the standard items a room doesn't have yet, as { key, roomId, extra }
function stdItems(P, r, added = []) {
  const have = new Set(P.works.filter(w => w.roomId === r.id).map(w => w.key)), all = [...P.works, ...added, ...[...have].map(key => ({ key, roomId: r.id }))];
  return (STD[r.type] || []).map(it => Array.isArray(it) ? it : [it, 1]).filter(([k]) => !have.has(k) && !coveredBy(all, { key: k, roomId: r.id }, r.type))
    .map(([k, q]) => ({ key: k, roomId: r.id, extra: k === 'tiling' ? { qty: 8 } : q > 1 ? { qty: q } : {} }));
}
async function addStandardPack(P, r, rates) { const list = stdItems(P, r); for (const x of list) await addWork(P, x.key, r.id, rates, x.extra); return list.length; }
// What "Add standard items" would add and cost, to choose from before anything is added
function previewStd(P, list, rates, prefs, add) {
  const rb = Object.fromEntries(P.rooms.map(r => [r.id, r])), rows = list.map(x => { const w = newWork(P, x.key, x.roomId, rates, x.extra), q = workQty(w, rb[x.roomId]); return { x, w, q, cost: lineCost(w, rb[x.roomId]) }; }), T0 = worksTotals(P, prefs), now = T0.total;
  const m = modal(`<h3>Add standard items?</h3><p id="stdsum" role="status"></p><p class="hint">Untick what the house doesn't need. Nothing is added until you tap Add.</p>
    <div id="stdlist">${[['', 'Whole house'], ...P.rooms.map(r => [r.id, r.name])].map(([id, name]) => { const rs = rows.map((r, i) => [r, i]).filter(([r]) => (r.x.roomId || '') === id); return !rs.length ? '' : `<details ${id ? '' : 'open'}><summary>${esc(name)}: ${rs.length} item${rs.length === 1 ? '' : 's'}, ${gbp(rs.reduce((t, [r]) => t + r.cost, 0))}</summary>${rs.map(([r, i]) => `<label class="tick"><input type="checkbox" data-i="${i}" checked> <span>${esc(r.w.desc)}</span><b class="wtot">${needsSize(r.w, r.q) ? 'No size yet' : gbp(r.cost)}</b></label>`).join('')}</details>`; }).join('')}</div>
    <p class="hint warn" id="stddup"></p><button class="btn primary block" id="stdadd"></button><button class="btn block" id="stdno">Cancel</button>`);
  const picked = () => [...m.querySelectorAll('[data-i]:checked')].map(i => rows[+i.dataset.i]);
  const paint = () => { const p = picked(), sum = withCont(T0.sub + p.reduce((t, r) => t + r.cost, 0), prefs) - now, b = m.querySelector('#stdadd'), typ = w => rb[w.roomId]?.type, dup = P.works.filter(w => !coveredBy(P.works, w, typ(w)) && coveredBy(p.map(r => r.w), w, typ(w)));
    m.querySelector('#stdsum').innerHTML = `<b>${p.length} item${p.length === 1 ? '' : 's'}, about ${gbp(sum)}</b> with contingency. The works total would go from ${gbp(now)} to <b>${gbp(now + sum)}</b>.`;
    m.querySelector('#stddup').textContent = dup.length ? `You'd pay twice for ${dup.length} item${dup.length === 1 ? '' : 's'} already in your works: ${[...new Set(dup.map(w => `${w.desc} (part of ${COVERS[coveredBy(p.map(r => r.w), w, typ(w))].what})`))].join(', ')}. You can remove ${dup.length === 1 ? 'it' : 'them'} on the next screen.` : '';
    b.textContent = `Add ${p.length} item${p.length === 1 ? '' : 's'}`; b.disabled = !p.length; };
  paint(); m.querySelector('#stdlist').onchange = paint; m.querySelector('#stdno').onclick = () => m.close();
  m.querySelector('#stdadd').onclick = () => { const p = picked().map(r => r.x); m.close(); add(p); };
}
// Hick's law: a flat list of ~50 items is slow to scan, so the few items that suit this room type
// (and aren't in the room yet) come first, then the rest grouped by trade.
function addWorkOptions(r, rates, rw = []) {
  const items = WORK_ITEMS.filter(w => r.type === 'external' ? (w.scope === 'ext' || EXT_HOUSE.includes(w.key) || w.key === 'custom') : w.scope !== 'house' && w.scope !== 'ext');
  return groupedWorkOptions(items, STD[r.type] || [], rw, `Suggested for ${ROOM_TYPES[r.type]?.label || 'this room'}`, w => `${gbp(rates[w.key])}/${w.unit}`);
}
function groupedWorkOptions(items, std, have, label, price) {
  const opt = w => `<option value="${w.key}">${esc(w.desc)} (${price(w)})</option>`;
  const got = new Set(have.map(w => w.key));
  const sugg = std.map(it => Array.isArray(it) ? it[0] : it).filter(k => !got.has(k)).map(k => items.find(w => w.key === k)).filter(Boolean).slice(0, 6);
  const byTrade = {};
  for (const w of items) if (w.key !== 'custom') (byTrade[w.trade || 'Other'] ||= []).push(w);
  const custom = items.find(w => w.key === 'custom');
  return (sugg.length ? `<optgroup label="${esc(label)}">${sugg.map(opt).join('')}</optgroup>` : '')
    + Object.keys(byTrade).sort().map(t => `<optgroup label="${esc(t)}">${byTrade[t].map(opt).join('')}</optgroup>`).join('')
    + (custom ? `<optgroup label="Other">${opt(custom)}</optgroup>` : '');
}
const EXT_HOUSE = ['roof', 'gutters', 'yard', 'frontdoor', 'backdoor', 'window'];
const HOUSE_STD = ['rewire', 'boiler', 'ch', 'skip', 'clear', 'eicr', 'gsc', 'epc', 'clean'];

const wf = { st: 'all', pr: '' };
async function tabWorks(P, el) {
  const rates = await getRates(), prefs = await getPrefs();
  const keep = w => (wf.st === 'all' || (wf.st === 'todo' ? w.status === 'planned' : w.status === wf.st)) && (!wf.pr || (w.priority || 'essential') === wf.pr);
  const filtering = wf.st !== 'all' || !!wf.pr;
  const t = worksTotals(P, prefs);
  const budget = num(P.p.budget), M = moneyOf(P, await db.byProp('receipts', P.p.id).catch(() => [])), BL = budgetLines(t, M, budget, prefs.contingency), wOver = M.contract > 0 ? M.whole : t.total;
  const house = P.works.filter(w => !w.roomId);
  const byTrade = {};
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  for (const w of P.works) byTrade[w.trade || 'Other'] = (byTrade[w.trade || 'Other'] || 0) + lineCost(w, roomById[w.roomId]);
  el.innerHTML = `
  <div class="stats">
    <div class="stat ${BL.tone}" id="wbudget"><span>${gbp(t.total)}</span>total estimate${blHtml(BL.L)}</div>
    <div class="stat"><span>${gbp(t.sub)}</span>${P.works.length} item${P.works.length === 1 ? '' : 's'}<br><small>+ ${gbp(t.cont)} contingency (${prefs.contingency}%)</small>${gl('contingency')}</div>
    <div class="stat"><span>${gbp(t.done)}</span>marked done<br><small>${t.sub ? Math.round(t.done / t.sub * 100) : 0}% of the work</small></div>
    <div class="stat"><span>${P.works.filter(w => w.status === 'quoted').length}</span>items quoted</div>
  </div>
  ${(() => { const un = unsizedWorks(P), r0 = P.rooms.find(r => un.some(w => w.roomId === r.id)); if (!un.length) return '';
    const txt = `${ic('triangle-alert')}<span><b>${un.length} works line${un.length === 1 ? ' has' : 's have'} no size yet</b>, so ${un.length === 1 ? 'it counts' : 'they count'} as £0 and the total is too low.${r0 ? (un.some(w => w.roomId === r0.id && !typedSize(w.key)) ? ` Tap to measure ${esc(r0.name)} first.` : ` Tap to type it in ${esc(r0.name)}.`) : ' Open Whole house below and type it in.'}</span>`;
    return r0 ? `<a class="callout a block-link" id="unsized" href="#/p/${P.p.id}/r/${r0.id}">${txt}${ic('chevron-right')}</a>` : `<div class="callout a" id="unsized">${txt}</div>`; })()}
  ${asbNeed(P) && asbSeen(P).length ? `<div class="callout r" id="asbsug"><b>Test for asbestos before strip-out.</b> ${esc(andList([...new Set(asbSeen(P))].slice(0, 3)))} mention${asbSeen(P).length === 1 ? 's' : ''} Artex, polystyrene tiles or boards. Until about 2000 these could contain asbestos: have them tested before anyone drills, sands or strips them.<br><button class="btn small" id="addasb">${ic('plus', 's')} Add asbestos test (${gbp(num(rates.asbestos ?? ITEM.asbestos.rate))})</button></div>` : ''}
  ${(() => { const ov = overlaps(P); if (!ov.length) return ''; const cost = ov.reduce((t, o) => t + lineCost(o.w, roomById[o.w.roomId]), 0);
    return `<div class="callout r"><b>${ov.length} item${ov.length === 1 ? ' is' : 's are'} counted twice (${gbp(cost)}).</b> ${overlapTxt(ov)}.<br><button class="btn small" id="dedupe">${eitherOf(P, ov).length ? 'Choose which to keep' : `Remove the ${ov.length} duplicate${ov.length === 1 ? '' : 's'}`}</button></div>`; })()}
  ${P.works.length ? '' : `<div class="empty" style="margin-top:14px">${ic('hammer')}<b>No schedule yet</b><p>Generate one from the rooms you've measured, then delete what you don't need.</p></div>`}
  <button class="btn ${P.works.length ? 'tint' : 'primary big'} block" id="genall">${ic('sparkles')} ${P.works.length ? 'Add standard items to rooms missing them' : 'Generate a full schedule from the rooms'}</button>
  <p class="hint">Rates are rough Liverpool guide prices: replace them with your builders' prices, or change the defaults in Settings. Quantities marked <i>auto</i> come from the room sizes.</p>
  ${glWords(P.works.length ? [...glFind(P.works.map(w => w.desc).join(' | ')), 'firstfix', 'snag'] : [])}
  ${P.works.length ? `<div class="wfilter"><div class="seg" id="wst" role="group" aria-label="Show works">${[['all', 'All'], ['todo', 'To do'], ['quoted', 'Quoted'], ['done', 'Done']].map(([k, l]) => `<button data-v="${k}" class="${wf.st === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <select id="wpr" aria-label="Filter by priority"><option value="">Any priority</option>${PRIORITIES.map(([k, l]) => `<option value="${k}" ${wf.pr === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <button class="btn small" id="wexp">${openRooms.size ? 'Fold all' : 'Open all'}</button></div>` : ''}
  <div id="wgroups">
  ${[{ id: 'house', name: 'Whole house', ws: house, r: null }, ...P.rooms.map(r => ({ id: r.id, name: r.name, ws: P.works.filter(w => w.roomId === r.id), r }))].map(g => {
    const all = g.ws, shown = all.filter(keep), st = all.reduce((s, w) => s + lineCost(w, g.r), 0);
    if (!all.length && g.r) return '';
    if (filtering && !shown.length) return '';
    return `<details class="wroom" data-wroom="${g.id}" ${openRooms.has(g.id) || filtering ? 'open' : ''}><summary><b>${esc(g.name)}</b><span class="muted">${all.length} item${all.length === 1 ? '' : 's'}</span><span class="wtot">${gbp(st)}</span></summary>
      <div ${g.r ? `data-room="${g.id}"` : 'id="hw"'}>${worksList(shown, g.r, rates)}</div>
      ${g.r ? `<a class="btn small ghost" href="#/p/${P.p.id}/r/${g.id}">Open ${esc(g.name)}${ic('chevron-right', 's')}</a>` : `<div class="btnrow"><select id="addhouse" aria-label="Add a whole-house item"><option value="">+ Add whole-house item…</option>${groupedWorkOptions(WORK_ITEMS.filter(w => w.scope !== 'room'), HOUSE_STD, house, 'Usually needed', w => gbp(rates[w.key]))}</select></div>`}
    </details>`; }).join('')}
  </div>
  ${P.works.length ? `<div class="wbar"><span>Total incl. ${prefs.contingency}% contingency</span><b>${gbp(t.total)}</b>${budget ? `<small class="${wOver > budget ? 'bad' : 'okc'}">${M.contract > 0 ? 'forecast ' : ''}${wOver > budget ? 'over' : 'under'} budget by ${gbp(Math.abs(budget - wOver))}</small>` : ''}</div>` : ''}
  ${Object.keys(byTrade).length ? `<h3>Cost by trade</h3><div class="kv">${Object.entries(byTrade).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><span>${esc(k)}</span>${gbp(v)}</div>`).join('')}</div>` : ''}
  ${P.works.length ? programmeHtml(P, prefs, roomById) : ''}
  ${P.works.length && materials(P).length ? `<details class="card"><summary><b>Materials list</b> <span class="muted">from room sizes</span></summary><div class="tablewrap">${materialsHtml(P)}</div><p class="hint">Rough take-off for ordering and checking builder quotes. Allow for waste and confirm on site.</p></details>` : ''}
  <a class="btn primary block" href="#/p/${P.p.id}/print/sow">${ic('file-text')} Schedule of works report (PDF)</a>`;
  // the floating total repeats the first card, so it only shows once that card has scrolled away
  const wbar = el.querySelector('.wbar'), totCard = el.querySelector('.stats');
  if (wbar && totCard && window.IntersectionObserver) new IntersectionObserver(([e]) => { wbar.hidden = e.isIntersecting; }).observe(totCard);
  document.getElementById('addasb')?.addEventListener('click', async e => { e.currentTarget.disabled = true; await addWork(P, 'asbestos', null, rates); scheduleSync(); toast('Asbestos test added, before strip-out'); render(); });
  const dd = document.getElementById('dedupe');
  if (dd) dd.onclick = async () => {
    const G = eitherOf(P), pick = G.length ? await askEither(P, G) : {}; if (!pick) return;
    const drop = G.filter(g => pick[g.by] === 'small').flatMap(g => g.big), both = new Set(G.filter(g => pick[g.by] === 'both').flatMap(g => g.small)); // with the bigger job gone, what it stood in for is needed again
    const all = overlaps({ ...P, works: P.works.filter(w => !drop.includes(w)) }).map(o => o.w).filter(w => !both.has(w)), gone = [...drop, ...all.filter(planned)], kept = all.filter(w => !planned(w)).length; // quoted or done: leave it alone
    if (!gone.length) return toast(both.size ? 'Both kept' : 'Nothing removed');
    for (const w of gone) await db.del('works', w.id);
    scheduleSync(23000); render();
    toast(`${gone.length} ${drop.length ? `item${gone.length === 1 ? '' : 's'}` : `duplicate${gone.length === 1 ? '' : 's'}`} removed${kept ? `, ${kept} quoted or done left for you to check` : ''}`, { label: 'Undo', ms: 20000, within: P.p.id, fn: async () => { for (const w of gone) { const { updatedAt, uploaded, ...rest } = w; await db.put('works', rest); } render(); } });
  };
  const g = document.getElementById('genall');
  if (g) g.onclick = async () => {
    const haveH = new Set(P.works.filter(w => !w.roomId).map(w => w.key)), list = [];
    for (const k of HOUSE_STD) if (!haveH.has(k) && !coveredBy([...P.works, ...list], { key: k, roomId: null })) list.push({ key: k, roomId: null, extra: {} });
    const house = [...list]; for (const r of P.rooms) list.push(...stdItems(P, r, house));
    const add = async items => { const was = new Set(P.works.map(w => w.id)); for (const x of items) await addWork(P, x.key, x.roomId, rates, { ...x.extra, bulk: true }); render(); await undoAdded(P, was, `${items.length} item${items.length === 1 ? '' : 's'} added. Delete what you don't need.`); };
    if (!P.works.length) return add(list);
    if (list.length) previewStd(P, list, rates, prefs, add); else toast('Nothing to add: the standard items are already in');
  };
  if (P.works.length) {
    if (!el.isConnected) return; // a newer render replaced this page
    bindWorks(P, P.works, null, rates, () => el.querySelector('#wgroups'));
    el.querySelectorAll('#wst [data-v]').forEach(b => b.onclick = () => { wf.st = b.dataset.v; render(); });
    el.querySelector('#wpr').onchange = e => { wf.pr = e.target.value; render(); };
    el.querySelector('#wexp').onclick = () => { if (openRooms.size) openRooms.clear(); else { openRooms.add('house'); P.rooms.forEach(r => openRooms.add(r.id)); } render(); };
  }
  const ah = document.getElementById('addhouse'); if (ah) ah.onchange = async e => { if (e.target.value) { await addWork(P, e.target.value, null, rates); render(); } };
}

// ---------- floor plan ----------
function autoPlace(rooms) {
  let x = 0, y = 0, rowH = 0;
  for (const r of rooms) {
    const d = dims(r); const w = d.L || 3, h = d.W || 3;
    if (!onPlan(r.px) || !onPlan(r.py)) {
      if (x + w > 9) { x = 0; y += rowH + 0.3; rowH = 0; }
      r.px = x; r.py = y; x += w + 0.3; rowH = Math.max(rowH, h);
      saveRec('rooms', r);
    } else { x = Math.max(x, r.px + w + 0.3); }
  }
}
// a LiDAR-scanned room is drawn in its real shape, with its doors (amber) and windows (blue) where the scanner found them;
// the rectangle stays as the tap and drag target
function scanShape(r, w, h) {
  const S = scanOf(r), n = v => { v = +v; return isFinite(v) ? Math.round(v * 1000) / 1000 : 0; };
  if (!S) return `<rect width="${w}" height="${h}"/>`;
  const ok = a => Array.isArray(a) && a.length === 4 && a.every(v => isFinite(+v));
  const lines = (a, c) => (Array.isArray(a) ? a : []).filter(ok).map(x => `<line class="${c}" x1="${n(x[0])}" y1="${n(x[1])}" x2="${n(x[2])}" y2="${n(x[3])}"/>`).join('');
  const pts = Array.isArray(S.shape) && S.shape.length >= 3 && S.shape.every(p => Array.isArray(p) && isFinite(+p[0]) && isFinite(+p[1])) ? S.shape.map(p => `${n(p[0])},${n(p[1])}`).join(' ') : null;
  return pts ? `<rect class="hit" width="${w}" height="${h}"/><polygon points="${pts}"/>${lines(S.doors, 'pdoor')}${lines(S.windows, 'pwin')}` : `<rect width="${w}" height="${h}"/>${lines(S.doors, 'pdoor')}${lines(S.windows, 'pwin')}`;
}
// a scan turned a quarter with its room (w: the room's new length, its old width), so its shape, openings and quantities still count
function turnScan(S, w) {
  const f = (x, y) => [Math.round((w - y) * 1000) / 1000, +x], seg = a => Array.isArray(a) ? a.map(s => Array.isArray(s) && s.length === 4 ? [...f(s[0], s[1]), ...f(s[2], s[3])] : s) : a;
  return { ...S, L: S.W, W: S.L, shape: Array.isArray(S.shape) ? S.shape.map(p => Array.isArray(p) ? f(p[0], p[1]) : p) : S.shape, doors: seg(S.doors), windows: seg(S.windows) };
}
// v56, on the plan PDF (pdf): a length string above each measured room and a width string down its left side, outside the walls, and a stair
// symbol (treads and an arrow up) in halls and landings
const dimStr = (w, h, d) => `<g class="dims"><g class="dimL"><line x1="0" y1="-.14" x2="${w}" y2="-.14"/><line x1="0" y1="-.2" x2="0" y2="-.08"/><line x1="${w}" y1="-.2" x2="${w}" y2="-.08"/><text x="${w / 2}" y="-.19" font-size=".17">${f2(d.L)} m</text></g>
  <g class="dimW" transform="rotate(-90)"><line x1="0" y1="-.14" x2="${-h}" y2="-.14"/><line x1="0" y1="-.2" x2="0" y2="-.08"/><line x1="${-h}" y1="-.2" x2="${-h}" y2="-.08"/><text x="${-h / 2}" y="-.19" font-size=".17">${f2(d.W)} m</text></g></g>`;
function stairSym(w, h) {
  const along = w >= h, len = Math.min(along ? w : h, 3.2), wide = Math.min(0.9, (along ? h : w) * 0.4), n = Math.max(4, Math.round(len / 0.25));
  let g = ''; for (let i = 0; i <= n; i++) { const t = i * len / n; g += along ? `<line x1="${t}" y1="0" x2="${t}" y2="${wide}"/>` : `<line x1="0" y1="${t}" x2="${wide}" y2="${t}"/>`; }
  const a = along ? `<line x1=".1" y1="${wide / 2}" x2="${len - .15}" y2="${wide / 2}"/><path d="M${len - .3} ${wide / 2 - .12} L${len - .1} ${wide / 2} L${len - .3} ${wide / 2 + .12}"/>` : `<line x1="${wide / 2}" y1=".1" x2="${wide / 2}" y2="${len - .15}"/><path d="M${wide / 2 - .12} ${len - .3} L${wide / 2} ${len - .1} L${wide / 2 + .12} ${len - .3}"/>`;
  return `<g class="stair" transform="translate(${along ? 0.05 : w - wide - 0.05} ${along ? h - wide - 0.05 : 0.05})"><title>Stairs</title>${g}${a}</g>`;
}
function planSvg(rooms, { interactive = false, sel = null, pdf = false } = {}) {
  let maxX = 6, maxY = 6;
  const at = v => onPlan(v) ? +v : 0; // positions go straight into the drawing, so only a sane number ever gets through (one grid line is drawn per metre)
  for (const r of rooms) { const d = dims(r); maxX = Math.max(maxX, at(r.px) + (d.L || 3)); maxY = Math.max(maxY, at(r.py) + (d.W || 3)); }
  const pad = 0.6, vb = `${-pad} ${-pad} ${maxX + pad * 2} ${maxY + pad * 2}`;
  let grid = '';
  for (let i = 0; i <= Math.ceil(maxX); i++) grid += `<line x1="${i}" y1="0" x2="${i}" y2="${Math.ceil(maxY)}"/>`;
  for (let j = 0; j <= Math.ceil(maxY); j++) grid += `<line x1="0" y1="${j}" x2="${Math.ceil(maxX)}" y2="${j}"/>`;
  return `<svg class="plan" role="img" aria-label="${esc(rooms[0]?.floor ? floorTxt(rooms[0].floor).replace(/^./, x => x.toUpperCase()) : 'Floor')} plan: ${esc(rooms.map(r => r.name).join(', '))}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">
    <g class="grid">${grid}</g>
    ${rooms.map(r => { const d = dims(r); const w = d.L || 3, h = d.W || 3; const fs = Math.min(0.32, w / 7, h / 3.2);
      return `<g class="proom ${d.has ? '' : 'nod'} ${sel === r.id ? 'sel' : ''} t-${r.type}" data-rid="${r.id}" transform="translate(${at(r.px)} ${at(r.py)})">
        ${scanShape(r, w, h)}
        ${pdf && ['hall', 'landing'].includes(r.type) ? stairSym(w, h) : ''}${pdf && d.lw ? dimStr(w, h, d) : ''}
        <text x="${w / 2}" y="${h / 2 - fs * 0.4}" font-size="${fs}">${esc(r.name)}</text>
        <text x="${w / 2}" y="${h / 2 + fs * 0.9}" font-size="${fs * 0.8}" class="dim">${d.has ? `${f2(d.L)}×${f2(d.W)} · ${f1(d.floor)}m²` : 'not measured'}</text>
      </g>`; }).join('')}
    <g class="scale" transform="translate(0 ${maxY + pad * 0.6})"><line x1="0" y1="0" x2="1" y2="0"/><text x="1.1" y="0.1" font-size="0.25">1 m</text></g>
  </svg>`;
}
// On the phone the plan's writing is never under 11px: a room too narrow for it has it turned on its side, then goes without its size, then has its
// name cut short. The PDFs draw the same plan at full width and don't use this.
function fitPlanText(svg) {
  const k = svg.getScreenCTM()?.a; if (!k) return; const min = 11.2 / k, sc = svg.querySelector('.scale text'); if (sc) sc.setAttribute('font-size', Math.max(.25, min));
  for (const g of svg.querySelectorAll('.proom')) {
    const [name, dim] = g.querySelectorAll('text'), full = name.dataset.full ||= name.textContent, w = name.getAttribute('x') * 2, base = +(name.dataset.fs ||= name.getAttribute('font-size')), h = +(g.dataset.h ||= (+name.getAttribute('y') + base * .4) * 2);
    const fs = Math.max(base, min), ds = Math.max(base * .8, min); name.textContent = full; dim.style.display = ''; name.setAttribute('font-size', fs); dim.setAttribute('font-size', ds);
    const nw = name.getComputedTextLength(), dw = dim.getComputedTextLength(), fits = (a, b, two) => (two ? Math.max(nw, dw) : nw) <= a * .94 && (two ? fs + ds * 1.15 : fs) <= b * .94;
    const [side, two] = [[0, 1], [1, 1], [0, 0], [1, 0]].find(([t, n]) => t ? fits(h, w, n) : fits(w, h, n)) || [h > w ? 1 : 0, 0], room = side ? h : w;
    dim.style.display = two ? '' : 'none';
    if (nw > room * .94) name.textContent = full.slice(0, Math.max(1, Math.floor(full.length * room * .94 / nw) - 1)) + '…';
    name.setAttribute('y', h / 2 + (two ? -ds * .3 : fs * .35)); dim.setAttribute('y', h / 2 + ds * .95);
    for (const t of [name, dim]) if (side) t.setAttribute('transform', `rotate(-90 ${w / 2} ${h / 2})`); else t.removeAttribute('transform');
  }
}
async function tabPlan(P, el) {
  const floorsUsed = FLOORS.filter(f => f !== 'External' && P.rooms.some(r => r.floor === f));
  const floor = routeState.floor && floorsUsed.includes(routeState.floor) ? routeState.floor : floorsUsed[0];
  const rooms = P.rooms.filter(r => r.floor === floor);
  autoPlace(rooms);
  const sel = routeState.selRoom;
  const all = P.rooms.filter(r => r.floor !== 'External');
  const GA = areaOf(all), gia = GA.v;
  const beds = P.rooms.filter(r => r.type === 'bedroom');
  const flags = [];
  for (const b of beds) { const a = dims(b).floor; if (!dims(b).has) continue; if (a < ROOM_MIN.single) flags.push(`<li class="bad">${esc(b.name)} is ${f1(a)} m², below the ${ROOM_MIN.single} m² minimum for sleeping.</li>`); else if (a < ROOM_MIN.double) flags.push(`<li class="warn">${esc(b.name)} is ${f1(a)} m²: single only (double needs ${ROOM_MIN.double} m²).</li>`); }
  const unmeasured = all.filter(r => !dims(r).has);
  if (unmeasured.length) flags.push(`<li class="warn">${unmeasured.length} room(s) not measured, so totals are low: ${unmeasured.map(r => esc(r.name)).join(', ')}.</li>`);
  const kit = P.rooms.find(r => r.type === 'kitchen'); if (kit && dims(kit).has && dims(kit).floor < 7) flags.push(`<li class="warn">Kitchen is ${f1(dims(kit).floor)} m². Small for a family let; check space for fridge-freezer and washer.</li>`);
  const bath = P.rooms.find(r => r.type === 'bathroom'); if (bath && bath.floor === 'Ground') flags.push(`<li class="warn">Ground-floor bathroom. Consider moving it upstairs (often worth it for family lets and valuation).</li>`);
  const planPhotos = P.photos.filter(p => p.stage === 'plan'), scans = `<div id="scans">${await scansHtml(P, floor).catch(() => '')}</div>`;
  el.innerHTML = `
  <div class="seg" role="group" aria-label="Floor">${floorsUsed.map(f => `<button data-floor="${f}" class="${f === floor ? 'on' : ''}" aria-pressed="${f === floor}">${f} <small>${f1(P.rooms.filter(r => r.floor === f).reduce((s, r) => s + dims(r).floor, 0))} m²</small></button>`).join('')}</div>
  ${rooms.length ? `<div class="planwrap" id="pw">${planSvg(rooms, { interactive: true, sel })}</div>
  <p class="hint">Drag rooms to arrange them. Tap a room to select it, then rotate or open it. Sizes come from the room measurements.</p>
  ${sel && rooms.find(r => r.id === sel) ? `<p class="muted" id="selroom"><b>${esc(rooms.find(r => r.id === sel).name)}</b>: ${dims(rooms.find(r => r.id === sel)).has ? sizeTxt(dims(rooms.find(r => r.id === sel))) : 'not measured'}</p><div class="btnrow"><button class="btn small" id="rot">${ic('rotate-cw')} Rotate</button><a class="btn small" href="#/p/${P.p.id}/r/${sel}">Open room${ic('chevron-right', 's')}</a></div>` : ''}` : `<div class="empty">${ic('map')}<b>No rooms on this floor</b><p>${RoomScan() ? 'Scan the house below, or add rooms in the Rooms tab.' : 'Add rooms in the Rooms tab first.'}</p></div>`}
  ${RoomScan() ? scans : ''}
  <h3>Analysis</h3>
  <div class="kv">
    <div><span>Total internal floor area</span>${gia && !GA.all ? GA.txt : `${f1(gia)} m² (${Math.round(gia * 10.764)} ft²)`}</div>
    ${floorsUsed.map(f => `<div><span>${f}</span>${f1(P.rooms.filter(r => r.floor === f).reduce((s, r) => s + dims(r).floor, 0))} m²</div>`).join('')}
    <div><span>Bedrooms</span>${beds.length}</div>
  </div>
  <p class="hint">Room-by-room total, not a measured gross internal area: it leaves out wall thickness, stairs and chimney breasts. Compare it with the EPC floor area. A big gap means a room is missing or mis-measured.</p>
  ${flags.length ? `<div class="callout a"><ul class="flags" style="margin:0;padding-left:18px">${flags.join('')}</ul></div>` : ''}
  <a class="btn primary block" href="#/p/${P.p.id}/3d">${ic('box')} View in 3D</a>
  ${RoomScan() ? '' : scans}
  <h3>Reference plans</h3>
  <p class="hint">Save the agent's floor plan, or any other plan image, here to compare.</p>
  <div class="thumbs">${planPhotos.map(p => `<img src="${photoUrl(p)}" data-view="${p.id}" alt="">`).join('')}</div>
  <div class="btnrow grow"><button class="btn" id="addplan">${ic('plus')} Add plan image</button><button class="btn tint" id="readplan">${ic('sparkles')} Read from a plan</button></div>
  <p class="hint">Reads the room names and sizes off an agent's plan or a scan export. You check them before anything is saved. Needs signal and cloud sync sign-in.</p>`;
  document.querySelectorAll('[data-floor]').forEach(b => b.onclick = () => { routeState.floor = b.dataset.floor; routeState.selRoom = null; render(); });
  document.getElementById('addplan').onclick = async () => { const f = await pickPhotos({ camera: false, multiple: true }); if (f.length) { await savePhotoFiles(f, { propertyId: P.p.id, roomId: null, stage: 'plan', prompt: '' }); render(); } };
  document.getElementById('readplan').onclick = () => aiReadPlan(P);
  bindViewer(P);
  bindScans(P, floor);
  const rot = document.getElementById('rot');
  if (rot) rot.onclick = async () => { const r = rooms.find(x => x.id === sel); const S = scanOf(r); [r.length, r.width] = [r.width, r.length]; if (S) r.scan = turnScan(S, dims(r).L); await saveRec('rooms', r); render(); };
  const svg = el.querySelector('svg.plan'); if (!svg) return;
  fitPlanText(svg); if (window.ResizeObserver) new ResizeObserver(() => fitPlanText(svg)).observe(svg);
  let drag = null;
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener('pointerdown', e => {
    const g = e.target.closest('.proom'); if (!g) return;
    const r = rooms.find(x => x.id === g.dataset.rid); const p = pt(e);
    drag = { r, g, dx: p.x - r.px, dy: p.y - r.py, moved: false };
    svg.setPointerCapture(e.pointerId); e.preventDefault();
  });
  svg.addEventListener('pointermove', e => {
    if (!drag) return; const p = pt(e);
    const nx = Math.round((p.x - drag.dx) * 20) / 20, ny = Math.round((p.y - drag.dy) * 20) / 20;
    if (Math.abs(nx - drag.r.px) + Math.abs(ny - drag.r.py) > 0.02) drag.moved = true;
    drag.r.px = nx; drag.r.py = ny; drag.g.setAttribute('transform', `translate(${nx} ${ny})`);
  });
  svg.addEventListener('pointerup', async () => {
    if (!drag) return; const d = drag; drag = null;
    if (d.moved) { await saveRec('rooms', d.r); }
    else { routeState.selRoom = routeState.selRoom === d.r.id ? null : d.r.id; render(); }
  });
}

// v56: each smoke, heat and CO alarm on its own line: type, where, expiry (the date on the alarm) and the day it was last tested working.
// Kept on the alarms record in Utilities; the check-in lock keeps a copy and the inventory prints a row each
const ALARM_TYPES = [['smoke', 'Smoke'], ['heat', 'Heat'], ['co', 'Carbon monoxide']];
const alarmList = P => (P.utils.find(u => u.type === 'alarms')?.alarms || []).filter(a => a && a.id).map(a => ({ id: String(a.id), type: ALARM_TYPES.some(([k]) => k === a.type) ? a.type : 'smoke', place: String(a.place || ''), expiry: /^\d{4}-\d{2}-\d{2}$/.test(a.expiry || '') ? a.expiry : '', tested: /^\d{4}-\d{2}-\d{2}$/.test(a.tested || '') ? a.tested : '' }));
const alarmType = k => ALARM_TYPES.find(x => x[0] === k)?.[1] || 'Smoke';
const alarmExpired = (a, on = today()) => !!a.expiry && a.expiry < on;
function alarmsEd(P) {
  const L = alarmList(P);
  return `<div class="alarms" id="alarmed"><b>Each alarm</b>${L.length ? L.map(a => `<div class="alarm card" data-al="${a.id}">
    <div class="row2"><label>Type<select data-af="type">${ALARM_TYPES.map(([k, l]) => `<option value="${k}" ${a.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label>Where<input data-af="place" value="${esc(a.place)}" placeholder="e.g. hall ceiling"></label></div>
    <div class="row2"><label>Expiry date<input type="date" data-af="expiry" value="${esc(a.expiry)}"></label><label>Tested working on<input type="date" data-af="tested" value="${esc(a.tested)}"></label></div>
    ${alarmExpired(a) ? `<p class="small bad">Expired ${dmy(a.expiry)}: replace it before a tenancy starts.</p>` : ''}
    <button type="button" class="btn small" data-aldel="${a.id}">${ic('trash-2', 's')} Remove</button></div>`).join('') : '<p class="hint">None listed yet. Add one for each smoke, heat and CO alarm.</p>'}
    <button type="button" class="btn small" id="aladd">${ic('plus', 's')} Add an alarm</button></div>`;
}
// ---------- utilities ----------
async function tabUtilities(P, el) {
  const byType = Object.fromEntries(P.utils.map(u => [u.type, u])), sOut = outSigned(P);
  const utilOf = key => { if (!byType[key]) P.utils.push(byType[key] = { id: P.p.id + ':' + key, propertyId: P.p.id, type: key }); return byType[key]; };
  // saves a utility and, once the check-in is locked, lists what changed on the inventory
  const saveU = async (u, was) => { const listed = recChange(P, was); await saveRec('utilities', u); if (listed) await saveProp(P, ['inv']); return listed; };
  el.innerHTML = `${lockAt(P.p.inv) ? '<p class="hint" id="utlock">The check-in is locked. If you change a check-in reading, a serial number or where something is, the inventory keeps what was there and lists the change with today\'s date.</p>' : ''}<p class="hint">Record where everything is, with a photo. Take meter readings on completion day and again when a tenant moves in.</p>${glWords(['stopcock', 'ecv', 'rcd', 'mpan'])}
  ${['found', 'missing'].map(sec => { const ts = UTILITY_TYPES.filter(t => !!byType[t.key]?.location === (sec === 'found')); if (!ts.length) return '';
  return `<h3>${sec === 'found' ? 'Located' : 'Not found yet'} <span class="pill plain ${sec === 'found' ? 'let' : 'passed'}">${ts.length}</span></h3>
  <div class="utils">${ts.map(t => { const u = byType[t.key] || {}; const ph = P.photos.filter(p => p.utilityId === t.key); const rn = P.rooms.find(r => r.id === u.roomId)?.name;
    return `<details class="card util ${u.location ? 'done' : ''}" data-ut="${t.key}" ${openU.has(t.key) ? 'open' : ''}>
      <summary class="ut-sum">${ph[0] ? `<img src="${photoUrl(ph[ph.length - 1])}" alt="">` : `<span class="ut-ico">${ic(u.location ? 'check' : 'plus')}</span>`}<span><b>${t.label}</b><small>${u.location ? esc([rn, u.location].filter(Boolean).join(' · ')) : 'Tap to record where it is'}${u.reading ? ` · reading ${esc(u.reading)}` : ''}</small></span></summary>
      <div class="row2"><label>Room<select data-f="roomId"><option value="">Choose…</option>${P.rooms.map(r => `<option value="${r.id}" ${u.roomId === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>
      <label>Where exactly<input data-f="location" value="${esc(u.location || '')}" placeholder="e.g. under kitchen sink"></label></div>
      ${u.location ? '' : `<div class="btnrow"><button type="button" class="btn small" data-uset="Not present">Not present</button><button type="button" class="btn small" data-uset="Couldn't find it">Couldn't find it</button></div>`}
      ${t.meter ? `<div class="row3"><label>Serial no.<input data-f="serial" value="${esc(u.serial || '')}"></label><label>Reading<input data-f="reading" inputmode="decimal" value="${esc(u.reading || '')}"></label><label>Date<input type="date" data-f="readingDate" value="${esc(u.readingDate || '')}"></label></div>` : ''}
      ${t.meter ? `<div class="row2"><label>${t.key === 'elecmeter' ? 'MPAN' : t.key === 'gasmeter' ? 'MPRN' : 'Account no.'}<input data-f="supplyNo" value="${esc(u.supplyNo || '')}"></label><label>Supplier<input data-f="supplier" value="${esc(u.supplier || '')}"></label></div>
      <div class="mhist"><b>Reading history</b>${(u.readings || []).length ? `<table class="wt"><tbody>${u.readings.map((x, i) => `<tr><td>${esc(x.label)}${x.past ? '<br><small class="muted">past tenancy</small>' : ''}</td><td>${dmy(x.date)}</td><td class="n">${esc(x.reading)}</td><td>${sOut && x.label === 'Check-out' && !x.past ? '<small class="muted">signed</small>' : `<button type="button" class="icon-btn" data-mdel="${i}" aria-label="Delete reading">${ic('trash-2', 's')}</button>`}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">Keep each reading: on completion, while empty, at check-in and at check-out.</p>'}
      <div class="row3"><select class="mlabel" aria-label="Which reading">${['Completion', 'While empty', 'Check-in', 'Check-out', 'Other'].map(l => `<option>${l}</option>`).join('')}</select><input class="mval" inputmode="decimal" placeholder="Reading" aria-label="Reading"><input class="mdate" type="date" value="${today()}" aria-label="Date"></div>
      <button type="button" class="btn small" data-madd="${t.key}">${ic('plus', 's')} Add to history</button></div>` : ''}
      ${t.key === 'boiler' ? `<div class="row2"><label>Make / model<input data-f="model" value="${esc(u.model || '')}"></label><label>Age / year<input data-f="age" value="${esc(u.age || '')}"></label></div>` : ''}
      ${t.key === 'alarms' ? alarmsEd(P) : ''}
      <label>Notes<input data-f="notes" value="${esc(u.notes || '')}"></label>
      <div class="thumbs">${ph.map(p => `<img src="${photoUrl(p)}" data-view="${p.id}" alt="">`).join('')}<button class="shoot sm" data-shoot="${t.key}" aria-label="Photo of ${esc(t.label)}">${ic('camera')}</button></div>
    </details>`; }).join('')}</div>`; }).join('')}`;
  el.addEventListener('toggle', e => { const k = e.target.dataset?.ut; if (k) e.target.open ? openU.add(k) : openU.delete(k); }, true);
  el.addEventListener('click', e => { const b = e.target.closest('[data-uset]'); if (!b) return; const i = b.closest('[data-ut]').querySelector('[data-f="location"]'); i.value = b.dataset.uset; i.dispatchEvent(new Event('change', { bubbles: true })); b.parentElement.remove(); });
  // alarms, one by one (v56)
  const saveAl = async (fn, msg = 'Saved') => { const was = recNow(P), u = utilOf('alarms'); u.alarms = alarmList(P); fn(u.alarms); const listed = await saveU(u, was); toast(listed ? 'Saved, and listed as a change on the inventory' : msg); };
  el.addEventListener('click', async e => {
    if (e.target.closest('#aladd')) { openU.add('alarms'); await saveAl(L => L.push({ id: uid(), type: 'smoke', place: '', expiry: '', tested: '' }), 'Alarm added'); return render(); }
    const d = e.target.closest('[data-aldel]'); if (d) { await saveAl(L => { const i = L.findIndex(a => a.id === d.dataset.aldel); if (i >= 0) L.splice(i, 1); }, 'Alarm removed'); render(); }
  });
  el.onchange = async e => {
    const al = e.target.closest('[data-al]');
    if (al && e.target.dataset.af) { const f = e.target.dataset.af, v = e.target.value; await saveAl(L => { const a = L.find(x => x.id === al.dataset.al); if (a) a[f] = v; }); if (f === 'expiry') render(); return; }
    const card = e.target.closest('[data-ut]'); if (!card || !e.target.dataset.f) return;
    const key = card.dataset.ut;
    const was = recNow(P), u = utilOf(key);
    u[e.target.dataset.f] = e.target.value;
    if (e.target.dataset.f === 'reading' && !u.readingDate) { u.readingDate = today(); card.querySelector('[data-f="readingDate"]').value = u.readingDate; }
    const listed = await saveU(u, was); card.classList.toggle('done', !!u.location); toast(listed ? 'Saved, and listed as a change on the inventory' : 'Saved');
  };
  el.addEventListener('focusin', () => { tenEdit = null; }); // another box: the next change to the first is a new one
  el.querySelectorAll('[data-madd]').forEach(b => b.onclick = async () => {
    const key = b.dataset.madd, card = b.closest('[data-ut]'), v = card.querySelector('.mval').value.trim(); if (!v) { toast('Enter the reading'); return; }
    if (sOut && card.querySelector('.mlabel').value === 'Check-out') return alert(SIGNED_OUT);
    const rwas = recNow(P), u = utilOf(key);
    const x = { label: card.querySelector('.mlabel').value, reading: v, date: card.querySelector('.mdate').value || today() };
    const ci = x.label === 'Check-out' && tenReadings(P, u).filter(y => y.label === 'Check-in').pop(), n0 = decNum(ci?.reading), n1 = decNum(v);
    if (n0 && n1 !== '' && num(n1) < num(n0) && !sureOf(`Check-out reading ${v} is lower than the check-in reading of ${ci.reading}, on ${dmy(ci.date)}. Check the figure, and that it's the same meter.`)) { card.querySelector('.mval').focus(); return; }
    u.readings = (u.readings || []).map(y => y.id ? y : { ...y, id: uid() });
    // the reading in the box above goes into the history first, or the new one would replace it
    if (String(u.reading || '').trim() && !u.readings.some(y => y.reading === u.reading && y.date === (u.readingDate || ''))) u.readings.push({ id: uid(), label: 'Earlier reading', reading: u.reading, date: u.readingDate || '' });
    u.readings.push({ id: uid(), ...x }); u.readings.sort((a, b) => a.date.localeCompare(b.date));
    const last = u.readings[u.readings.length - 1]; u.reading = last.reading; u.readingDate = last.date; // the latest reading is the one reports show
    openU.add(key); if (await saveU(u, rwas)) toast('Added, and listed as a change on the inventory'); render();
  });
  el.querySelectorAll('[data-mdel]').forEach(b => { const key = b.closest('[data-ut]').dataset.ut, u = byType[key]; b.onclick = async () => {
    u.readings = u.readings.map(y => y.id ? y : { ...y, id: uid() }); const x = u.readings[+b.dataset.mdel], was = structuredClone(u), rwas = recNow(P), pid = P.p.id;
    if (x.label === 'Check-in' && !x.past && lockAt(P.p.inv) && !await sure({ title: 'Delete this check-in reading?', body: 'The check-in is locked, so the inventory keeps the reading and lists that it was deleted today.', ok: 'Delete reading' })) return;
    u.readings = u.readings.filter(y => y !== x); openU.add(key);
    const last = u.readings[u.readings.length - 1]; u.reading = last ? last.reading : ''; u.readingDate = last ? last.date : ''; // reports show the latest one left
    const listed = await saveU(u, rwas), now = structuredClone(u); scheduleSync(9000); render();
    toast('Reading deleted', { label: 'Undo', fn: async () => { const A = listed && await loadProp(pid), w = A && recNow(A); await undoRec('utilities', was, now);
      if (w) { const F = await loadProp(pid); if (F && recChange(F, w)) { await saveProp(F, ['inv']); render(); } } } });
  }; });
  el.querySelectorAll('[data-shoot]').forEach(b => b.onclick = async () => {
    const f = await pickPhotos(); if (!f.length) return;
    const key = b.dataset.shoot, u = byType[key];
    await savePhotoFiles(f, { propertyId: P.p.id, roomId: u?.roomId || null, utilityId: key, stage: 'utility', prompt: UTILITY_TYPES.find(t => t.key === key).label });
    render();
  });
  bindViewer(P);
}

// ---------- checks ----------
function cwHtml(P, k, rates) {
  const rooms = P.rooms.filter(r => r.type !== 'external');
  const cause = DAMP_CHECKS.has(k) ? P.p.checks?.[k]?.cause : null;
  return `<div class="cw">${DAMP_CHECKS.has(k) ? `<button class="btn small" data-dcause>${cause && DAMP_CAUSES[cause] ? `Cause: ${esc(DAMP_CAUSES[cause][0].split(' (')[0])} · change` : "What's causing it?"}</button>` : ''}${cwOf(P, k).map((x, i) => {
    const have = cwHave(P, k, x), price = cwRate(x, rates);
    if (have && !x.room) { const w = P.works.find(w => w.checkKey === k && w.key === x.key) || P.works.find(w => !w.roomId && (w.key === x.key || (x.covers || []).includes(w.key)));
      return `<span class="cw-in">${ic('check', 's')} In works: ${esc(w?.desc || cwLabel(x))}</span>`; }
    const n = P.works.filter(w => w.checkKey === k && w.key === x.key).length;
    return `<div class="cw-add">${n ? `<span class="cw-in">${ic('check', 's')} In works for ${n} room${n > 1 ? 's' : ''}</span>` : ''}${x.room ? `<select data-cwroom="${i}" aria-label="Room for ${esc(cwLabel(x))}"><option value="">Pick a room…</option>${rooms.filter(r => !P.works.some(w => w.checkKey === k && w.key === x.key && w.roomId === r.id)).map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>` : ''}
      <button class="btn small" data-cw="${i}">${ic('plus', 's')} ${esc(cwLabel(x))}${price ? ` · ${gbp(price)}${ITEM[x.key]?.unit && !['item', 'each'].includes(ITEM[x.key].unit) ? '/' + ITEM[x.key].unit : ''}` : ''}</button></div>`;
  }).join('')}</div>`;
}
async function tabChecks(P, el) {
  const rates = await getRates();
  const checks = P.p.checks || (P.p.checks = {}), comp = P.p.compliance || (P.p.compliance = {});
  const CL = checksFor(P.p), fits = Object.entries(checks).filter(([k]) => checkFits(P.p, k)).map(([, c]) => c);
  const tot = CL.reduce((s, [, items]) => s + items.length, 0), done = fits.filter(c => c.s).length, nIss = fits.filter(c => c.s === 'issue').length;
  const show = (k, c) => chkKeep.has(k) || (routeState.chk === 'issues' ? c.s === 'issue' : routeState.chk === 'todo' ? !c.s : true);
  el.innerHTML = `<h3>Viewing checklist <small class="muted">${done} of ${tot} answered</small></h3>
  <div class="meter ${done === tot ? 'done' : ''}" style="margin:0 0 10px"><i style="width:${Math.round(done / tot * 100)}%"></i></div>
  <p class="hint">Mark each one fine, issue or not applicable. Add a note to anything flagged: it goes into the reports.</p>
  ${autoIssues(P) ? `<button class="btn primary block" id="cwall">${ic('plus', 's')} Add works for ${autoIssues(P)} flagged issue${autoIssues(P) > 1 ? 's' : ''} not priced</button>` : ''}
  <div class="seg" id="chkf" role="group" aria-label="Show checks">${[['all', 'All'], ['todo', `Not answered (${tot - done})`], ['issues', `Issues (${nIss})`]].map(([k, l]) => `<button data-v="${k}" class="${(routeState.chk || 'all') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  ${factsOf(P.p).age ? `<p class="hint" id="factsnote">Checks for a house built ${esc(AGE_BANDS.find(([k]) => k === factsOf(P.p).age)[1].toLowerCase())}${factsOf(P.p).walls === 'cavity' ? ' with cavity walls' : factsOf(P.p).walls === 'solid' ? ' with solid walls' : ''}. <a href="#/p/${P.p.id}/edit">Change</a></p>` : `<p class="hint" id="factsnote">Set when the house was built (Edit property, The house) to see the checks for its age, such as removed chimney breasts in older terraces.</p>`}
  ${CL.map(([grp, items]) => { const its = items.filter(it => show(grp + '|' + it, checks[grp + '|' + it] || {})); return its.length ? `<h4>${grp}</h4>${its.map(it => { const k = grp + '|' + it, c = checks[k] || {};
    return `<div class="chk ${c.s || ''}" data-k="${esc(k)}"><span>${esc(it)}${glFor(it)}</span><div class="tri" role="group" aria-label="${esc(it)}">${[['ok', ic('check'), 'Fine'], ['issue', ic('triangle-alert'), 'Issue'], ['na', '<b>N/A</b>', 'N/A, not applicable']].map(([s, l, a]) => `<button data-s="${s}" class="${c.s === s ? 'on' : ''}" aria-label="${a}" aria-pressed="${c.s === s}">${l}</button>`).join('')}</div>
    ${c.s === 'issue' || c.note ? `<input class="cnote" placeholder="What did you see?" aria-label="Note: ${esc(it)}" value="${esc(c.note || '')}">` : ''}
    ${c.s === 'issue' && CHECK_WORKS[k] ? cwHtml(P, k, rates) : ''}</div>`; }).join('')}` : ''; }).join('')}
  <h3 id="certs">${P.p.status === 'let' ? 'Certificates and compliance' : 'Compliance (after purchase)'}</h3>
  ${COMPLIANCE.map(c => { const v = comp[c.key] || {}; const dd = certDue(c, v), rsw = c.key === 'prs' && inWales(P.p); return `<div class="chk comp ${v.s || ''}" data-c="${c.key}"><span>${rsw ? 'Rent Smart Wales: landlord registration and licence' : esc(c.label)}${rsw ? '' : glFor(c.label)}</span>
    <div class="row2"><select data-f="s" aria-label="Status">${[['', 'To do'], ['done', 'Done'], ['na', 'N/A']].map(([s, l]) => `<option value="${s}" ${(v.s || '') === s ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <label class="cdate"><small>${c.months ? 'Issue date (on the certificate)' : c.key === 'prs' ? 'Date registered' : 'Date done'}</small><input type="date" data-f="date" value="${esc(v.date || '')}"></label></div>
    ${c.months ? `<div class="row2"><label class="cdate"><small>Reference number</small><input data-f="ref" value="${esc(v.ref || '')}"></label><label class="cdate"><small>Expires (only if sooner than ${c.months / 12} yr${c.months > 12 ? 's' : ''})</small><input type="date" data-f="expiry" value="${esc(v.expiry || '')}"></label></div>` : ''}
    ${rsw ? `<div class="row2" id="prsf"><label class="cdate"><small>Rent Smart Wales registration number</small><input data-f="ref" value="${esc(v.ref || '')}"></label><label class="cdate"><small>Licence number</small><input data-f="lic" value="${esc(v.lic || '')}"></label></div><div class="row2"><label class="cdate"><small>Renewal due</small><input type="date" data-f="renew" value="${esc(v.renew || '')}"></label></div><p class="small muted">Check GOV.WALES and Rent Smart Wales for what applies.</p>` : ''}${c.key === 'prs' && !rsw ? `<div class="row2" id="prsf"><label class="cdate"><small>Registration number</small><input data-f="ref" value="${esc(v.ref || '')}"></label><label class="cdate"><small>Renewal due</small><input type="date" data-f="renew" value="${esc(v.renew || '')}"></label></div><label class="cdate"><small>Register by (the date for your area: check GOV.UK)</small><input type="date" data-f="by" value="${esc(v.by || '')}"></label>` : ''}
    ${c.key === 'epc' ? `<div class="row2"><label class="cdate"><small>Rating</small><select data-f="rating" aria-label="EPC rating"><option value="">—</option>${'ABCDEFG'.split('').map(x => `<option ${v.rating === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label class="cdate"><small>Floor area on the EPC (m²)</small><input data-f="area" inputmode="decimal" value="${esc(v.area || '')}"></label></div>${epcNote(v, P)}` : ''}
    <p class="cert-due ${dd?.over ? 'bad' : dd?.soon ? 'warn' : ''}">${certDueTxt(dd)}</p></div>`; }).join('')}
  <p class="hint">For certificates, enter the date it was issued, not the expiry: the app works out when it's due. This is a reminder list, not legal advice.</p>`;
  el.querySelectorAll('#chkf [data-v]').forEach(b => b.onclick = () => { routeState.chk = b.dataset.v; chkKeep.clear(); render(); });
  el.onclick = async e => {
    const cwb = e.target.closest('[data-cw]');
    if (cwb) {
      const k = cwb.closest('[data-k]').dataset.k, x = cwOf(P, k)[+cwb.dataset.cw];
      let roomId = null;
      if (x.room) { roomId = cwb.closest('.cw-add').querySelector('select')?.value; if (!roomId) { toast('Pick the room first'); return; }
        if (P.works.some(w => w.checkKey === k && w.key === x.key && w.roomId === roomId)) { toast('Already in the works for that room'); return; } }
      else if (ITEM[x.key]?.scope === 'ext') roomId = P.rooms.find(r => r.type === 'external')?.id || null;
      chkKeep.add(k);
      const wn = x.key === 'window' && roomId ? winCount(P.rooms.find(r => r.id === roomId) || {}) : 0;
      const extra = { checkKey: k, ...(x.key === 'custom' ? { desc: x.desc, rate: x.rate, trade: x.trade, unit: 'item' } : {}), ...(x.qty ? { qty: x.qty } : wn > 1 ? { qty: wn } : {}) };
      await addWork(P, x.key, roomId, rates, extra);
      toast(`Added to works: ${cwLabel(x)}`); render(); return;
    }
    const dc = e.target.closest('[data-dcause]');
    if (dc) { const k = dc.closest('[data-k]').dataset.k, c = (P.p.checks ||= {})[k] ||= {}; const cause = await pickDampCause(c); if (!cause) return; c.cause = cause; await saveProp(P, ['checks']); chkKeep.add(k);
      const ids = await addSuggested(P, cwOf(P, k), await getRates(), { checkKey: k, cwAuto: true }); if (ids.length) toast(`${ids.length} added to works`); render(); return; }
    const b = e.target.closest('.tri button'); if (!b) return;
    chkKeep.add(b.closest('[data-k]')?.dataset.k); // keep the row on screen while filtered, so a note can be added
    const checks = P.p.checks || (P.p.checks = {}); // (an Undo or a sync can replace it)
    const k = b.closest('[data-k]').dataset.k; const c = checks[k] || (checks[k] = {});
    const was = c.s; c.s = c.s === b.dataset.s ? '' : b.dataset.s; await saveProp(P, ['checks']);
    // an issue puts its usual fix straight into the works (and the estimate); clearing it takes off what it added and nobody has quoted or done
    if (CHECK_WORKS[k] && c.s === 'issue' && was !== 'issue') {
      if (DAMP_CHECKS.has(k) && !c.cause) { const cause = await pickDampCause(c); if (cause) { c.cause = cause; await saveProp(P, ['checks']); } } // the fix depends on the cause: ask, as Defects does
      const ids = await addSuggested(P, cwOf(P, k), await getRates(), { checkKey: k, cwAuto: true });
      if (ids.length) toast(`${ids.length} added to works`);
    } else if (CHECK_WORKS[k] && was === 'issue' && c.s !== 'issue') {
      const rates = await getRates(), untouched = w => [...cwOf(P, k), ...CHECK_WORKS[k]].some(x => sameItem(w, x) && num(w.rate) === num(x.key === 'custom' ? x.rate : rates[x.key])); // price not changed by hand
      const mine = (await db.byProp('works', P.p.id)).filter(w => w.checkKey === k && w.cwAuto && untouched(w) && (!w.status || w.status === 'planned') // only what the tap added,
        && !(P.p.builders || []).some(b => b.lines?.[w.id]) && !(P.p.defects || []).some(d => (d.workIds || []).includes(w.id))); // and not priced by a builder or used by a defect
      for (const w of mine) await db.del('works', w.id);
      if (mine.length) toast(`${mine.length} taken off works`);
    }
    render();
  };
  el.querySelector('#cwall')?.addEventListener('click', async e => {
    if (e.currentTarget.disabled) return; e.currentTarget.disabled = true; // one run at a time
    const rates = await getRates(); let n = 0;
    for (const [k, c] of Object.entries(P.p.checks || {})) if (c.s === 'issue' && CHECK_WORKS[k]) n += (await addSuggested(P, cwOf(P, k), rates, { checkKey: k, cwAuto: true })).length;
    toast(n ? `${n} added to works` : 'Nothing new to add: pick a room for the rest'); render();
  });
  el.onchange = async e => {
    const checks = P.p.checks || (P.p.checks = {}), comp = P.p.compliance || (P.p.compliance = {});
    const row = e.target.closest('[data-k]');
    if (row && e.target.classList.contains('cnote')) { (checks[row.dataset.k] ||= {}).note = e.target.value; await saveProp(P, ['checks']); toast('Saved'); return; }
    const cr = e.target.closest('[data-c]');
    if (cr) { const v = (comp[cr.dataset.c] ||= {}); const wasOn = v.date, isDate = e.target.dataset.f === 'date'; if (isDate && COMPLIANCE.find(x => x.key === cr.dataset.c)?.months && !sureOf(dateDoubt('cert', e.target.value))) { e.target.value = wasOn || ''; return; } v[e.target.dataset.f] = e.target.value;
      // a newer certificate: the old one's expiry goes, or it would still set the due date
      const mon = COMPLIANCE.find(x => x.key === cr.dataset.c)?.months, old = isDate && !!v.expiry && !!wasOn && e.target.value > wasOn && v.expiry <= addMonths(wasOn, mon || 0);
      if (old) { v.expiry = ''; const xp = cr.querySelector('[data-f="expiry"]'); if (xp) xp.value = ''; }
      if (isDate && e.target.value && !v.s) { v.s = 'done'; cr.querySelector('select').value = 'done'; }
      await saveProp(P, ['compliance']); toast(old ? 'Saved. The old expiry date is cleared' : 'Saved');
      if (['rating', 'area'].includes(e.target.dataset.f)) return render();
      const c = COMPLIANCE.find(x => x.key === cr.dataset.c), dd = certDue(c, v), o = cr.querySelector('.cert-due'); cr.className = `chk comp ${v.s || ''}`;
      if (o) { o.textContent = certDueTxt(dd); o.className = `cert-due ${dd?.over ? 'bad' : dd?.soon ? 'warn' : ''}`; } }
  };
}

// ---------- photos ----------
// Take or pick photos for a room, then offer to say which of its shots they are
async function addPhotos(P, r, stage, { prompt = '', camera = true, multiple = false, tile = null, label = false } = {}) {
  const files = await pickPhotos({ camera, multiple });
  if (!files.length) return 0;
  let n = 0;
  if (tile) previewInto(tile, files[0]); else toast('Saving…');
  const id = files.length === 1 ? uid() : undefined, t0 = new Date().toISOString();
  try {
    if (n = await savePhotoFiles(files, { ...(id ? { id } : {}), propertyId: P.p.id, roomId: r.id, stage, prompt: prompt || '' })) {
      if (id) pulseAfter(`img[data-view="${id}"]`);
      pulseAfter('.rbar .tag');
    }
  } finally { await render(); } // redraw even if the save failed, so the tile never looks saved when it isn't
  // photos from the library have no shot yet: offer to put them on the missing ones
  if (!prompt && (!camera || label) && missingPrompts(r, await db.byProp('photos', P.p.id), stage).length) {
    const fresh = (await db.byProp('photos', P.p.id)).filter(p => p.roomId === r.id && p.stage === stage && !p.prompt && p.created >= t0);
    if (fresh.length) { track(...fresh); labelPhotos(P, r, stage, fresh); }
  }
  return n;
}
async function tabPhotos(P, el) {
  const filt = routeState.pfilt || 'all';
  const list = P.photos.filter(p => filt === 'all' || p.stage === filt);
  const roomName = id => P.rooms.find(r => r.id === id)?.name || '';
  const cmpRoom = sessionStorage.cmpRoom || '';
  const cnt = k => k === 'all' ? P.photos.length : P.photos.filter(p => p.stage === k).length, stage = walkStage(P);
  const compare = `<h3>Before and after</h3>
  <select id="cmp" aria-label="Room to compare"><option value="">Pick a room to compare…</option>${P.rooms.map(r => `<option value="${r.id}" ${cmpRoom === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
  <div id="cmpout"></div>`;
  const afters = cnt('after') > 0; // nothing to compare until there's an After photo, so the photos come first
  el.innerHTML = `
  <h3>Add photos</h3>
  ${P.rooms.length ? `<div class="card form" id="phadd"><div class="row2"><label>Room<select id="phroom"><option value="">Choose</option>${P.rooms.map(r => `<option value="${r.id}" ${routeState.addRoom === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>
    <label>Stage<select id="phstage">${STAGES.map(([k, l]) => `<option value="${k}" ${k === stage ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="btnrow grow"><button class="btn primary" id="phcam">${ic('camera')} Camera</button><button class="btn" id="phlib">${ic('image')} From library</button></div>
    <a class="btn tint block" href="#/p/${P.p.id}/walk">${ic('camera')} Go room by room</a></div>` : `<div class="empty">${ic('images')}<b>Add a room first</b><p>Every photo belongs to a room.</p><a class="btn" href="#/p/${P.p.id}/rooms">Add rooms</a></div>`}
  ${afters ? compare : ''}
  <h3>All photos <span class="pill plain">${P.photos.length}</span></h3>
  <div class="chips">${[['all', 'All'], ...STAGES, ['checkout', 'Check-out'], ['inspection', 'Inspections'], ['quote', 'Quotes for claims'], ['utility', 'Utilities'], ['plan', 'Plans'], ['receipt', 'Receipts']].filter(([k]) => k === 'all' || k === filt || cnt(k)).map(([k, l]) => `<button data-pf="${k}" class="${k === filt ? 'on' : ''}">${l} <small>${cnt(k)}</small></button>`).join('')}</div>
  <div class="gallery">${list.map(p => `<figure><img src="${photoUrl(p)}" data-view="${p.id}" alt="${esc(p.prompt || '')}" loading="lazy"><figcaption>${esc(roomName(p.roomId) || p.prompt)}${p.prompt && p.roomId ? ' · ' + esc(p.prompt) : ''}</figcaption></figure>`).join('') || `<div class="empty" style="grid-column:1/-1">${ic('images')}<b>No photos here yet</b><p>Pick a room above to add one. A scan doesn't add photos.</p></div>`}</div>
  ${afters || !P.rooms.length ? '' : compare}`;
  const phroom = document.getElementById('phroom');
  if (phroom) {
    phroom.onchange = () => { routeState.addRoom = phroom.value; };
    document.getElementById('phstage').onchange = e => { routeState.stage = e.target.value; };
    const go = async o => {
      const r = P.rooms.find(x => x.id === phroom.value); if (!r) { toast('Pick a room first'); phroom.focus(); return; }
      const st = walkStage(P); if (filt !== st) routeState.pfilt = 'all'; // so the new photo shows
      const n = await addPhotos(P, r, st, { ...o, label: true });
      if (n) toast(`${n} photo${n === 1 ? '' : 's'} added to ${r.name}`);
    };
    document.getElementById('phcam').onclick = () => go({});
    document.getElementById('phlib').onclick = () => go({ camera: false, multiple: true });
  }
  el.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { routeState.pfilt = b.dataset.pf; render(); });
  const showCmp = rid => {
    sessionStorage.cmpRoom = rid;
    const out = document.getElementById('cmpout'); if (!rid) { out.innerHTML = ''; return; }
    const ps = P.photos.filter(p => p.roomId === rid);
    const before = ps.filter(p => p.stage === 'before' || p.stage === 'viewing'), after = ps.filter(p => p.stage === 'after');
    const prompts = [...new Set([...before, ...after].map(p => p.prompt))];
    out.innerHTML = prompts.map(pr => { const b = before.filter(p => p.prompt === pr).pop(), a = after.filter(p => p.prompt === pr).pop();
      if (a && b) return `<div class="cmp wipe"><div class="wipebox" style="--x:50%"><img src="${photoUrl(a)}" alt="After"><img class="wb" src="${photoUrl(b)}" alt="Before"><small class="wl">Before</small><small class="wr">After</small><i class="wh" aria-hidden="true"></i><input type="range" min="0" max="100" value="50" aria-label="Slide between before and after"></div><p>${esc(pr || 'Other')}<span class="wopen"><button class="btn ghost small" data-vb="${b.id}">Before</button><button class="btn ghost small" data-vb="${a.id}">After</button><img data-view="${b.id}" src="${photoUrl(b)}" alt="" hidden><img data-view="${a.id}" src="${photoUrl(a)}" alt="" hidden></span></p></div>`;
      return `<div class="cmp"><div>${b ? `<img src="${photoUrl(b)}" data-view="${b.id}">` : '<div class="ph">no before</div>'}<small>Before</small></div><div>${a ? `<img src="${photoUrl(a)}" data-view="${a.id}">` : '<div class="ph">no after</div>'}<small>After</small></div><p>${esc(pr || 'Other')}</p></div>`; }).join('') || '<p class="muted">No photos for this room yet.</p>';
    bindViewer(P); bindWipes();
  };
  const cmp = document.getElementById('cmp'); if (cmp) { cmp.onchange = e => { showCmp(e.target.value); scrollBy(0, cmp.getBoundingClientRect().top - 90); }; showCmp(cmpRoom); } // picking a room brings its pictures into view
  bindViewer(P);
}

// Put photos (from the library, or extras) on a room's required shots, with a dropdown for each
function labelPhotos(P, r, stage, photos) {
  const prompts = ROOM_TYPES[r.type]?.prompts || [];
  const miss = () => new Set(missingPrompts(r, P.photos, stage));
  const m = modal(`<h3>Label ${photos.length === 1 ? 'this photo' : 'these photos'}</h3>
    <p class="hint">Pick the shot each photo shows. Missing shots are listed first. Leave a photo as Extra if it isn't one of them.</p>
    <div class="lablist">${photos.map(p => `<div class="labrow"><img src="${photoUrl(p)}" alt=""><select data-lp="${p.id}" aria-label="Shot for this photo"><option value="">Extra (no shot)</option>
      <optgroup label="Still needed">${[...miss()].map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</optgroup>
      <optgroup label="Already taken (adds another)">${prompts.filter(x => !miss().has(x)).map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</optgroup></select></div>`).join('')}</div>
    <div class="btnrow grow"><button class="btn" id="labskip">Leave as extras</button><button class="btn primary" id="labsave">${ic('check', 's')} Save labels</button></div>`);
  // a shot picked for one photo is marked on the others, so the same shot isn't picked twice by mistake
  const sels = [...m.querySelectorAll('select[data-lp]')];
  const mark = () => { const used = new Set(sels.map(x => x.value).filter(Boolean)); sels.forEach(x => x.querySelectorAll('optgroup:first-of-type option').forEach(o => { o.textContent = o.value + (used.has(o.value) && x.value !== o.value ? ' (picked)' : ''); })); };
  sels.forEach(x => x.onchange = mark);
  m.querySelector('#labskip').onclick = () => m.close();
  m.querySelector('#labsave').onclick = async () => {
    let n = 0;
    for (const x of sels) { if (!x.value) continue; const p = photos.find(q => q.id === x.dataset.lp); p.prompt = x.value; await saveRec('photos', p); pulseAfter(`img[data-view="${p.id}"]`); n++; }
    m.close(); if (n) { toast(`${n} photo${n > 1 ? 's' : ''} labelled`); render(); }
  };
  return m;
}
// Press and hold an unlabelled photo, then drag it onto a missing shot's tile
function bindPhotoDrag(P, r) {
  document.querySelectorAll('img[data-drag]').forEach(img => {
    let timer = null, ghost = null, start = null, over = null, pos = null, raf = 0;
    const clear = () => { clearTimeout(timer); timer = null; cancelAnimationFrame(raf); raf = 0; ghost?.remove(); ghost = null; over?.classList.remove('dropon'); over = null; document.body.classList.remove('dragging'); };
    // which missing shot is under the finger
    const hover = () => { ghost.style.visibility = 'hidden'; const t = document.elementFromPoint(pos.x, pos.y)?.closest('.shoot[data-prompt]'); ghost.style.visibility = '';
      if (t !== over) { over?.classList.remove('dropon'); over = t; over?.classList.add('dropon'); } };
    // near the top or bottom of the screen the page scrolls, so shots out of view can be reached
    const edge = () => { if (!ghost) return; const dy = pos.y < 110 ? -(110 - pos.y) / 6 : pos.y > innerHeight - 150 ? (pos.y - innerHeight + 150) / 6 : 0; if (dy) { scrollBy(0, dy); hover(); } raf = requestAnimationFrame(edge); };
    img.addEventListener('contextmenu', e => e.preventDefault());
    img.addEventListener('dragstart', e => e.preventDefault()); // not the browser's own image drag
    img.addEventListener('pointerdown', e => {
      if (!e.isPrimary || timer || ghost) return; // one finger drags; a second press doesn't start another
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      timer = setTimeout(() => {
        try { img.setPointerCapture(start.id); } catch {}
        ghost = img.cloneNode(); ghost.className = 'dragghost'; ghost.removeAttribute('data-view'); document.body.appendChild(ghost);
        ghost.style.left = start.x + 'px'; ghost.style.top = start.y + 'px';
        document.body.classList.add('dragging'); navigator.vibrate?.(15);
        pos = { x: start.x, y: start.y }; raf = requestAnimationFrame(edge);
      }, 350);
    });
    img.addEventListener('pointermove', e => {
      if (!ghost) { if (timer && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) { clearTimeout(timer); timer = null; } return; }
      e.preventDefault(); pos = { x: e.clientX, y: e.clientY }; ghost.style.left = pos.x + 'px'; ghost.style.top = pos.y + 'px'; hover();
    });
    img.addEventListener('pointerup', async () => {
      const target = over?.dataset.prompt, dragged = !!ghost; clear();
      if (!dragged) return;
      img.dataset.dragged = '1'; setTimeout(() => delete img.dataset.dragged, 400); // the release isn't a tap that opens the viewer
      if (!target) return;
      const p = P.photos.find(x => x.id === img.dataset.drag); if (!p) return;
      p.prompt = target; await saveRec('photos', p); pulseAfter(`img[data-view="${p.id}"]`); toast(`Labelled: ${target}`); render();
    });
    img.addEventListener('pointercancel', clear);
    img.addEventListener('touchmove', e => { if (ghost) e.preventDefault(); }, { passive: false }); // once dragging, the page mustn't scroll instead
  });
}
function bindViewer(P) {
  document.querySelectorAll('img[data-view]').forEach(img => {
    img.onclick = () => {
      if (img.dataset.dragged) return;
      const p = P.photos.find(x => x.id === img.dataset.view); if (!p) return;
      openViewer(P, p, img);
    };
    const p = P.photos.find(x => x.id === img.dataset.view); if (!p) return;
    img.tabIndex = 0; img.setAttribute('role', 'button'); // reachable by keyboard and VoiceOver
    img.setAttribute('aria-label', 'Open photo: ' + ([P.rooms.find(r => r.id === p.roomId)?.name, p.prompt || p.caption].filter(Boolean).join(', ') || 'no label'));
    img.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.onclick(); } };
  });
}
// the photos on the screen behind the viewer, in order, so the viewer can swipe through them
const viewerList = P => [...new Set([...document.querySelectorAll('#app img[data-view]')].map(i => i.dataset.view))].map(id => P.photos.find(p => p.id === id)).filter(Boolean);
function openViewer(P, p, fromEl, dir = 0) {
  {
    const list = viewerList(P), at = list.findIndex(x => x.id === p.id);
    const shotHtml = () => { const rm = P.rooms.find(x => x.id === p.roomId), pr = ROOM_TYPES[rm?.type]?.prompts || []; if (!rm || !pr.length) return '';
        const miss = new Set(missingPrompts(rm, P.photos, p.stage));
        return `<label>Shot<select id="shotp" ${off}><option value="">Extra (no shot)</option>${pr.map(x => `<option value="${esc(x)}" ${p.prompt === x ? 'selected' : ''}>${esc(x)}${miss.has(x) ? ' (missing)' : ''}</option>`).join('')}${p.prompt && !pr.includes(p.prompt) ? `<option selected value="${esc(p.prompt)}">${esc(p.prompt)}</option>` : ''}</select></label>`; };
    const held = photoHeld(P, p.id), off = held ? 'disabled' : '';
    const m = modal(`<div class="vwrap"><img class="full" src="${photoUrl(p, true)}" alt="" draggable="false">${list.length > 1 ? `<span class="vcount">${at + 1} / ${list.length}</span>` : ''}</div>${list.length > 1 ? '<p class="hint vhint">Swipe the photo for the next one.</p>' : ''}<div class="form">
      <label>Caption<input id="cap" value="${esc(p.caption)}" ${off}></label>
      ${P.rooms.length && !['plan', 'receipt'].includes(p.stage) ? `<label>Room<select id="phmove" ${off}>${P.rooms.some(r => r.id === p.roomId) ? '' : '<option value="">No room</option>'}${P.rooms.map(r => `<option value="${r.id}" ${r.id === p.roomId ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label><p class="hint" id="moved" role="status"></p>` : ''}
      <div id="shotbox">${shotHtml()}</div>
      <label>Stage<select id="stg" ${off}>${(o => STAGES.map(o).join('') + `<optgroup label="Other uses">${[['checkout', 'Check-out'], ['inspection', 'Inspection'], ['quote', 'Quote for a claim'], ['utility', 'Utility'], ['plan', 'Plan'], ['receipt', 'Receipt']].map(o).join('')}</optgroup>`)(([k, l]) => `<option value="${k}" ${p.stage === k ? 'selected' : ''}>${l}</option>`)}</select></label>
      <p class="muted">${photoWhen(p)}</p>
      ${p.stage === 'plan' ? `<button class="btn tint block" id="aiplan">${ic('sparkles')} Read rooms from this plan</button>` : p.roomId && P.rooms.some(r => r.id === p.roomId) ? `<button class="btn tint block" id="aione">${ic('sparkles')} Suggest notes and works from this photo</button>` : ''}
      <div class="btnrow grow"><button class="btn" id="mkup">${ic('pencil')} Mark up</button><button class="btn" id="share">${ic('share')} Share</button></div>${held ? `<p class="hint" id="pheld">This photo is part of ${esc(held)}, so it can't be deleted or relabelled. Marking it up saves a separate copy.${/^the signed/.test(held) ? ` To change the check-out, use Change the check-out on the Inventory.` : ''}</p>` : `<div class="dangerzone"><button class="btn danger" id="pdel">${ic('trash-2')} Delete photo</button></div>`}</div>`, true);
    if (dir) { m.classList.add('noanim'); m.querySelector('img.full').animate?.([{ transform: `translateX(${dir * 60}px)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: reduceMotion() ? 0 : 220, easing: 'cubic-bezier(.2, .8, .2, 1)' }); }
    else expandFrom(fromEl, m);
    swipeViewer(m, list, at, next => { const nm = openViewer(P, list[next], null, next > at ? 1 : -1); m.remove(); if (changed) { changed = false; render(); } return nm; });
    m.querySelector('#mkup').onclick = () => { m.close(); markupPhoto(P, p); };
    const a1 = m.querySelector('#aione'); if (a1) a1.onclick = () => { m.close(); aiSuggestRoom(P, P.rooms.find(r => r.id === p.roomId), [p]); };
    const a2 = m.querySelector('#aiplan'); if (a2) a2.onclick = async () => {
      m.close(); const out = await aiRun('Reading the plan…', 'Finding the rooms and their sizes.', 'plan', [p.blob]);
      if (out) await reviewPlan(P, out);
    };
    let changed = false;
    m.querySelector('#cap').onchange = async e => { p.caption = e.target.value; await saveRec('photos', p); };
    m.querySelector('#stg').onchange = async e => { if (e.target.value === 'checkout' && outSigned(P)) { e.target.value = p.stage; return alert(SIGNED_OUT); } p.stage = e.target.value; changed = true; await saveRec('photos', p); };
    const bindShot = () => { const sh = m.querySelector('#shotp'); if (sh) sh.onchange = async e => { p.prompt = e.target.value; changed = true; await saveRec('photos', p); pulseAfter(`img[data-view="${p.id}"]`); toast(p.prompt ? `Labelled: ${p.prompt}` : 'Now an extra photo'); }; };
    bindShot();
    const mv = m.querySelector('#phmove'); if (mv) mv.onchange = async () => {
      const r = P.rooms.find(x => x.id === mv.value); if (!r) return;
      const old = P.rooms.find(x => x.id === p.roomId), shots = x => ROOM_TYPES[x?.type]?.prompts || [];
      if (shots(old).includes(p.prompt) && !shots(r).includes(p.prompt)) p.prompt = ''; // that shot doesn't exist in the new room
      p.roomId = r.id; changed = true; mv.querySelector('option[value=""]')?.remove();
      await saveRec('photos', p); m.querySelector('#shotbox').innerHTML = shotHtml(); bindShot(); m.querySelector('#moved').textContent = `Moved to ${r.name}`;
    };
    const del = m.querySelector('#pdel'); if (del) del.onclick = async () => { m.remove(); if (await heldNow(P.p.id, p.id)) { toast('Not deleted: this photo is now part of a locked record'); return render(); } await delUndo('photos', p, 'Photo'); };
    m.querySelector('#share').onclick = async () => {
      const file = new File([p.blob], `photo-${p.id}.jpg`, { type: 'image/jpeg' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
      else { const a = document.createElement('a'); a.href = photoUrl(p, true); a.download = file.name; a.click(); }
    };
    m.addEventListener('close', () => { if (changed) render(); }, { once: true });
    return m;
  }
}
// Swipe the viewer's photo sideways for the next or previous one. Past the first or last photo
// it stretches less the further you pull (rubber band) and springs back.
function swipeViewer(m, list, at, go) {
  const img = m.querySelector('img.full'); if (!img || list.length < 2) return;
  let x0 = null, y0 = 0, dx = 0, horiz = null;
  const can = d => (d < 0 && at < list.length - 1) || (d > 0 && at > 0);
  const band = d => Math.sign(d) * 60 * (1 - Math.exp(-Math.abs(d) / 120)); // never more than 60px, ever harder to pull
  img.addEventListener('pointerdown', e => { if (!e.isPrimary) return; x0 = e.clientX; y0 = e.clientY; dx = 0; horiz = null; img.style.transition = 'none'; });
  img.addEventListener('pointermove', e => {
    if (x0 === null) return;
    const ddx = e.clientX - x0, ddy = e.clientY - y0;
    if (horiz === null && Math.hypot(ddx, ddy) > 8) { horiz = Math.abs(ddx) > Math.abs(ddy); if (horiz) try { img.setPointerCapture(e.pointerId); } catch {} }
    if (!horiz) return;
    e.preventDefault(); dx = ddx;
    img.style.transform = `translateX(${can(dx) ? dx : band(dx)}px)`;
  });
  const end = () => {
    if (x0 === null) return; x0 = null;
    if (horiz && Math.abs(dx) > 60 && can(dx)) { go(dx < 0 ? at + 1 : at - 1); return; }
    img.style.transition = reduceMotion() ? 'none' : 'transform .35s cubic-bezier(.3, 1.5, .5, 1)'; // spring back
    img.style.transform = '';
  };
  img.addEventListener('pointerup', end); img.addEventListener('pointercancel', end);
  img.addEventListener('touchmove', e => { if (horiz) e.preventDefault(); }, { passive: false });
  m.addEventListener('keydown', e => { if (e.target.matches('input, select, textarea')) return; if (e.key === 'ArrowRight' && at < list.length - 1) go(at + 1); if (e.key === 'ArrowLeft' && at > 0) go(at - 1); });
}
function modal(html, wide) {
  const d = document.createElement('dialog'); d.className = 'modal' + (wide ? ' wide' : '');
  d.innerHTML = `<button class="mclose" aria-label="Close">${ic('x')}</button>${html}`;
  const h = d.querySelector('h2, h3'); if (h) { h.id = h.id || 'mh' + uid(); d.setAttribute('aria-labelledby', h.id); } else d.setAttribute('aria-label', 'Photo');
  document.body.appendChild(d); d.showModal();
  { const bar = document.getElementById('saveerr'); if (bar) floatMsg(bar); } // still to be read
  d.querySelector('.mclose').onclick = () => d.close();
  d.addEventListener('close', () => d.remove());
  return d;
}

// v56: the app's own dialog for what can't be undone, in place of the browser's confirm and prompt: says what goes, a red button, and where it
// matters a word to type first. Resolves true for the red button; false for Cancel, the close button or Escape. Enter in the field confirms
function sure({ title, body = '', ok = 'Delete', word = '', cancel = 'Cancel' }) {
  return new Promise(res => {
    const m = modal(`<h3>${esc(title)}</h3>${body ? `<p>${esc(body)}</p>` : ''}<form class="form" id="suref" novalidate>${word ? `<label>Type <b>${esc(word)}</b> to confirm<input name="w" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"></label>` : ''}
      <div class="btnrow grow"><button type="button" class="btn" data-no>${esc(cancel)}</button><button class="btn danger" data-yes ${word ? 'disabled' : ''}>${esc(ok)}</button></div></form>`);
    m.classList.add('sure');
    const f = m.querySelector('#suref'), w = f.querySelector('[name=w]'), yes = f.querySelector('[data-yes]'), match = () => !word || w.value.trim().toLowerCase() === word.toLowerCase();
    let done = false; const end = v => { if (done) return; done = true; res(v); if (m.open) m.close(); };
    if (w) w.oninput = () => { yes.disabled = !match(); };
    f.onsubmit = e => { e.preventDefault(); if (match()) { haptic('warning'); end(true); } else { w.focus(); toast(`Type ${word} to confirm`); } };
    f.querySelector('[data-no]').onclick = () => end(false);
    m.addEventListener('close', () => end(false));
    (w || f.querySelector('[data-no]')).focus();
  });
}
// the same dialog asking for a line of text (a label on a photo). Resolves the text, or null
function askText({ title, label, ok = 'Add' }) {
  return new Promise(res => {
    const m = modal(`<h3>${esc(title)}</h3><form class="form" id="askf"><label>${esc(label)}<input name="t" autocomplete="off" enterkeyhint="done"></label><div class="btnrow grow"><button type="button" class="btn" data-no>Cancel</button><button class="btn primary">${esc(ok)}</button></div></form>`);
    const f = m.querySelector('#askf'); let done = false; const end = v => { if (done) return; done = true; res(v); if (m.open) m.close(); };
    f.onsubmit = e => { e.preventDefault(); end(f.t.value.trim() || null); };
    f.querySelector('[data-no]').onclick = () => end(null); m.addEventListener('close', () => end(null));
    f.t.focus();
  });
}

// ---------- photo ruler ----------
function photoRuler(photos, room, form) {
  const REFS = [['Internal door width', 0.762], ['Internal door height', 1.981], ['Front door width', 0.838], ['Kitchen base unit width', 0.6], ['Standard brick (length)', 0.215], ['A4 sheet (long edge)', 0.297]];
  const m = modal(`<h3>Measure from a photo</h3>
  <p class="hint">1. Pick a photo. 2. Choose a reference you can see. 3. Tap both ends of the reference. 4. Tap both ends of what you want to measure. Works best for things on the same wall as the reference, photographed straight on. Rough guide only (about ±10%).</p>
  <div class="row2"><select id="rref">${REFS.map(([l, v]) => `<option value="${v}">${l} (${Math.round(v * 1000)} mm)</option>`).join('')}<option value="c">Custom…</option></select>
  <input id="rcust" inputmode="decimal" placeholder="Reference length m" hidden></div>
  <div class="thumbs">${photos.map(p => `<img src="${photoUrl(p)}" data-rp="${p.id}">`).join('')}<button class="shoot sm" id="rnew" aria-label="Take a photo">${ic('camera')}</button></div>
  <div class="rwrap"><canvas id="rc"></canvas></div><p id="rmsg" class="dimout">Pick a photo.</p>
  <div class="btnrow"><button class="btn small" id="rreset">Reset</button><button class="btn small" id="rL" disabled>Use as length</button><button class="btn small" id="rW" disabled>Use as width</button></div>`, true);
  const c = m.querySelector('#rc'), ctx = c.getContext('2d'), msg = m.querySelector('#rmsg');
  let img = null, pts = [], result = 0;
  const refLen = () => m.querySelector('#rref').value === 'c' ? num(m.querySelector('#rcust').value) : num(m.querySelector('#rref').value);
  m.querySelector('#rref').onchange = e => { m.querySelector('#rcust').hidden = e.target.value !== 'c'; };
  const draw = () => {
    if (!img) return; ctx.drawImage(img, 0, 0, c.width, c.height);
    ctx.lineWidth = c.width / 250;
    pts.forEach((p, i) => { ctx.fillStyle = i < 2 ? '#f5a623' : '#2ecc71'; ctx.beginPath(); ctx.arc(p.x, p.y, c.width / 90, 0, 7); ctx.fill(); });
    [[0, 1, '#f5a623'], [2, 3, '#2ecc71']].forEach(([a, b, col]) => { if (pts[b]) { ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); ctx.stroke(); } });
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    if (pts.length < 2) msg.textContent = pts.length ? 'Tap the other end of the reference.' : 'Tap one end of the reference (orange).';
    else if (pts.length < 4) msg.textContent = pts.length === 2 ? 'Now tap one end of what you want to measure (green).' : 'Tap the other end.';
    else { result = dist(pts[2], pts[3]) / dist(pts[0], pts[1]) * refLen(); msg.innerHTML = `≈ <b>${f2(result)} m</b> (rough). Tap again to measure something else with the same reference.`; }
    m.querySelector('#rL').disabled = m.querySelector('#rW').disabled = !(pts.length >= 4);
  };
  const load = async p => {
    img = await createImageBitmap(p.blob).catch(() => null);
    if (!img) { img = new Image(); img.src = photoUrl(p, true); await img.decode(); }
    c.width = img.width; c.height = img.height; pts = []; draw();
  };
  m.querySelectorAll('[data-rp]').forEach(t => t.onclick = () => load(photos.find(p => p.id === t.dataset.rp)));
  m.querySelector('#rnew').onclick = async () => { const f = await pickPhotos(); if (f[0]) { const blob = await shrink(f[0], 1800, 0.85); load({ blob, id: 'tmp' + uid() }); } };
  c.onclick = e => {
    if (!img) return; const b = c.getBoundingClientRect();
    const p = { x: (e.clientX - b.left) * c.width / b.width, y: (e.clientY - b.top) * c.height / b.height };
    if (pts.length >= 4) pts = pts.slice(0, 2);
    pts.push(p); draw();
  };
  m.querySelector('#rreset').onclick = () => { pts = []; draw(); };
  const use = name => { form.querySelector(`[name=${name}]`).value = sizeOut(f2(result)); form.dispatchEvent(new Event('change')); form.dispatchEvent(new Event('input')); m.close(); };
  m.querySelector('#rL').onclick = () => use('length');
  m.querySelector('#rW').onclick = () => use('width');
}

// standard specs, so a lump line says what is being priced
const SPEC_TEMPLATES = {
  kitchen: 'Supply and fit: about 8 base and wall units (white gloss shaker or similar), laminate worktop, stainless sink and mixer tap, electric oven and gas or induction hob, extractor, splashback tiles, space and plumbing for a washing machine. Includes first and second fix plumbing and electrics, and making good. Owner to confirm the layout.',
  bathroom: 'Supply and fit: white bath with thermostatic shower over and screen, close-coupled WC, basin and pedestal, mixer taps, towel rail radiator, extractor fan, tiled splashback and around the bath, vinyl or LVT floor. Includes first and second fix plumbing and electrics, and making good.',
  roof: 'Inspect from scaffold or roof ladder. Replace slipped and broken slates to match, rebed and point ridge and hips, renew any failed flashings, clear valleys. Photos of the finished work, and a note of anything found that needs more.',
  reroof: 'Strip existing slates and battens, new breathable membrane and treated battens, re-slate (reclaimed Welsh or approved fibre cement to match), new ridge, new lead flashings to code 4. Skip and scaffold included unless listed separately. Guarantee to state.',
  yard: 'Repair or rebuild loose boundary wall sections to match, repoint, clear and level the yard, check the gully, make safe any loose coping. Remove all waste.',
  gutters: 'Replace gutters and downpipes to front and rear in black uPVC, new brackets, connect to existing gullies. Check fall and test with water.',
  ch: 'Full wet central heating: new pipework, radiators with TRVs to each habitable room, bathroom towel rail, magnetic filter, powerflush or new system clean. Commission, Gas Safe certificate and Building Regs notification.',
  boiler: 'Supply and fit a combi boiler (about 30 kW, Worcester, Vaillant or Ideal), flue, magnetic filter, smart or programmable thermostat. Commission, Gas Safe certificate, Building Regs notification and manufacturer warranty registered (state the years).',
  rewire: 'Full rewire to BS 7671: new consumer unit with RCBOs, sockets and lights to suit each room, mains interlinked smoke and heat alarms, CO alarm where needed, bonding. Includes chasing and making good to plaster ready for decoration. Electrical installation certificate and Building Regs notification.',
};
const LUMP_MIN = 500; // a line this big with no spec can't be priced like for like
// The lines a builder prices, numbered through the pack so they can quote "item 14": whole house first, then room by room. The pack and the price sheet
// both number from here. A builder prices only what's left to do; all: with what's done too, for the owner's report
// A survey or a report by an independent specialist isn't the builder's to price: whoever gives the opinion shouldn't be paid for the repair. Known by the words on the line
// (a survey on its own, not "survey and clear"), so lines already in the works are covered. isLook: any line that only finds out what is wrong
const LOOK = /\b(survey|report|inspection|investigat\w*)\b/i, FIXES = /\b(clear|repair|replace|fix|treat|renew|install|make good)\w*\b/i;
const isLook = w => w.key === 'custom' && LOOK.test(w.desc || '') && !FIXES.test(w.desc || '');
const forSpecialist = w => isLook(w) && (['Surveyor', 'Engineer'].includes(w.trade) || /\bindependent\b|\bstructural engineer|\b(damp|structural|asbestos|timber|knotweed|building) (survey|report)/i.test(w.desc || ''));
const packOut = w => w.status === 'done' || forSpecialist(w); // what the pack tells a builder not to price
const packLines = (P, all) => { const todo = P.works.filter(w => all || !packOut(w)); return [null, ...P.rooms].flatMap(r => todo.filter(w => r ? w.roomId === r.id : !w.roomId).map(w => ({ w, room: r }))).map((l, i) => ({ ...l, no: i + 1 })); };
// what would mislead a builder pricing from the pack: work listed twice, and damp-proofing still measured round the whole room (before v43)
function packChecks(P) {
  const ov = overlaps(P).filter(o => o.w.status !== 'done'), rb = Object.fromEntries(P.rooms.map(r => [r.id, r])), fix = ` Fix it on the <a class="tap44" href="#/p/${P.p.id}/works">Works tab</a> before you send the pack.`;
  const dp = P.works.filter(w => w.key === 'damp' && w.qtyMode === 'auto' && w.status !== 'done' && workQty(w, rb[w.roomId]) > 0);
  return [ov.length && `<b>${ov.length} item${ov.length === 1 ? ' is' : 's are'} counted twice.</b> ${overlapTxt(ov)}.${fix}`,
    dp.length && `<b>Damp injection is measured round the whole room</b> (${esc(dp.map(w => rb[w.roomId].name).join(', '))}). Type the length of the damp wall instead.${fix}`].filter(Boolean);
}
const lumpNoSpec = P => { const rb = Object.fromEntries(P.rooms.map(r => [r.id, r])); return P.works.filter(w => !(w.spec || '').trim() && !forSpecialist(w) && lineCost(w, rb[w.roomId]) >= LUMP_MIN && (w.unit === 'item' || w.key === 'custom' || SPEC_TEMPLATES[w.key])); };

// ---------- report ----------
async function tabReport(P, el) {
  const prefs0 = await getPrefs();
  const rc = (mode, icon, title, text, hero) => `<a class="card rcard ${hero ? 'hero-r' : ''}" href="#/p/${P.p.id}/print/${mode}"><span class="rico">${ic(icon)}</span><div><b>${title}</b><div class="muted">${text}</div></div>${ic('chevron-right')}</a>`;
  el.innerHTML = `
  ${readinessHtml(P)}
  <h3>For the builder pack</h3>
  <form id="qbrief" class="formcard"><div class="row2"><label>Prices back by<input type="date" name="quoteBy" value="${esc(P.p.quoteBy || '')}"></label><label>Access and keys<input name="access" value="${esc(P.p.access || '')}" placeholder="e.g. key safe by the door, call first"></label></div>
  ${packGaps(P, prefs0).length ? `<p class="bad small"><b>Builder pack not ready to send.</b> Add ${packGaps(P, prefs0).join(', ').replace(/, ([^,]*)$/, ' and $1')}.${prefs0.contact && (prefs0.company || prefs0.preparer) ? '' : ' <a class="tap44" href="#/settings">Open Settings</a>'}</p>` : `<p class="okc small">Builder pack has your contact, a return date and access details.</p>`}${packChecks(P).map(x => `<p class="bad small">${x}</p>`).join('')}
  <button type="button" class="btn block" id="psheet">${ic('download')} Price sheet for the builder</button><p class="hint">A spreadsheet to send with the pack, with the same line numbers. They type their prices in and send it back, then you open them in Builders with <b>Read prices from a sheet</b>.</p></form>
  <h3>Reports</h3>
  <div class="cards">
    ${rc('sow', 'file-text', 'Schedule of works report', 'The full report: cost estimate with contingency, programme and timeline, spend by month for funding, costs by trade and room, risks and photos.', true)}
    ${rc('builder', 'hard-hat', 'Builder pack', 'Rooms and sizes, floor plans, schedule of works <i>without prices</i>, utility locations and before photos. For getting quotes.')}
    ${rc('owner', 'clipboard-check', 'Owner report', 'Everything, with costs, contingency, budget check, checklist issues and compliance.')}
    ${rc('inventory', 'list-checks', 'Tenancy inventory', 'Schedule of condition for check-in: condition and cleanliness per item, After photos, meter readings, keys, certificates and sign-off. Fill it in on the Inventory tab.')}
    ${lockAt(P.p.inv) ? rc('checkout', 'list-checks', 'Check-out report', 'Each item at check-out against the locked check-in, with photos, readings and proposed deductions.') : ''}
    ${rc('plan', 'map', 'Floor plan and room sizes', 'Each floor drawn to scale with real room shapes, doors and windows, plus room sizes, floor areas and a door and window schedule. For lenders, valuers, agents and builders.')}
    ${rc('deal', 'pound-sterling', 'Deal summary', 'One page for a lender or broker: price, costs, end value and the sales behind it, the loan, the rent and what it makes each month.')}
    ${rc('refi', 'pound-sterling', 'Refinance pack', 'For the valuer, lender and broker: what was bought and spent, rooms and floor area, certificates, rent and comparables, before and after photos, receipts.')}
    ${rc('after', 'images', 'Before and after', 'Side-by-side photos room by room, for the refinance valuer, the lender or your records.')}
  </div>
  <p class="hint">Each one opens a print view. Tap <b>Save PDF</b>, then on iPhone tap Share (or pinch out on the preview) to save or send it.</p>
  <h3>Data for your deal appraisal</h3>
  <div class="btnrow grow"><button class="btn" id="csv">${ic('download')} Works CSV</button><button class="btn" id="dealcsv">${ic('download')} Deal workings CSV</button><button class="btn" id="summ">${ic('clipboard-check')} Copy summary</button></div>`;
  const rates = await getRates(), prefs = prefs0;
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  document.getElementById('qbrief').onchange = async e => { P.p[e.target.name] = e.target.value; await saveProp(P, [e.target.name]); toast('Saved'); render(); };
  document.getElementById('psheet').onclick = () => sendPriceSheet(P);
  document.getElementById('dealcsv').onclick = () => dealCsv(P);
  document.getElementById('csv').onclick = () => {
    const rows = [['Room', 'Item', 'Qty', 'Unit', 'Rate', 'Total', 'Trade', 'Status']];
    for (const w of P.works) { const q = workQty(w, roomById[w.roomId]); rows.push([roomById[w.roomId]?.name || 'Whole house', w.desc, f2(q), w.unit, w.rate, lineCost(w, roomById[w.roomId]), w.trade, w.status]); }
    const t = worksTotals(P, prefs); rows.push([], ['', 'Subtotal', '', '', '', Math.round(t.sub)], ['', `Contingency ${prefs.contingency}%`, '', '', '', Math.round(t.cont)], ['', 'Total', '', '', '', Math.round(t.total)]);
    saveCsv(rows, `${slug(P.p.address)}-works`);
  };
  document.getElementById('summ').onclick = async () => {
    const t = worksTotals(P, prefs);
    const GA = areaOf(P.rooms), gia = GA.v;
    const txt = `${P.p.address} ${P.p.postcode || ''}\nRooms: ${P.rooms.filter(r => r.type !== 'external').map(r => `${r.name} ${dims(r).has ? f1(dims(r).floor) + 'm²' : '?'}`).join(', ')}\nInternal area (sum of rooms): ${GA.txt}\nWorks estimate: ${gbp(t.sub)} + ${prefs.contingency}% contingency = ${gbp(t.total)}\nIssues: ${Object.entries(P.p.checks || {}).filter(([, c]) => c.s === 'issue').map(([k, c]) => k.split('|')[1] + (c.note ? ' (' + c.note + ')' : '')).join('; ') || 'none'}`;
    try { await navigator.clipboard.writeText(txt); toast('Copied'); } catch { modal(`<textarea rows="10" style="width:100%">${esc(txt)}</textarea>`); }
  };
}
const dampTxt = r => (r.damp || []).length ? `<p class="small"><b>Damp readings:</b> ${r.damp.map(x => `${esc(x.wall)}${x.h ? ' at ' + esc(x.h) + ' cm' : ''}: ${esc(x.v)}`).join('; ')}</p>` : '';
const needsSize = (w, q) => !q && (w.qtyMode === 'auto' ? !!ITEM[w.key]?.q && ITEM[w.key].q !== 'qty' : typedSize(w.key));
const unsizedWorks = P => { const rb = Object.fromEntries(P.rooms.map(r => [r.id, r])); return P.works.filter(w => needsSize(w, workQty(w, rb[w.roomId]))); };
const lineNames = (P, L) => L.map(w => { const rn = P.rooms.find(r => r.id === w.roomId)?.name; return printDesc(w) + (rn ? ` (${rn})` : ''); }).join('; ');
const printDesc = w => String(w.desc ?? '').replace(/ *\(set qty to damp wall length\)/, ''); // a note to the landlord, stored in lines added before v43
const qtyTxt = (w, q) => needsSize(w, q) ? 'Measure on site' : ['each', 'item'].includes(w.unit) ? String(Math.round(q * 100) / 100) : f2(q);
// money settled to the penny (deposit claims, CTO v55 check F4): pence shown when there are any, whole pounds as gbp
const gbpp = n => { const c = Math.round(num(n) * 100); return c % 100 ? (c < 0 ? '−£' : '£') + (Math.abs(c) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : gbp(c / 100); };
const rateTxt = r => num(r) % 1 ? '£' + num(r).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : gbp(r);
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// ---------- PDFs and files out of the app (v54) ----------
// In the iPhone app, Save PDF and every download go through the app's own PrintShare plugin (native/ios/App/App/CapacitorView.swift):
// the page is laid out as it prints and offered in the share sheet, and a file is written in pieces then shared. On the web, or if the
// plugin is missing or fails, they do what they always did: the print dialog, and the share sheet or a download
const PrintShare = () => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.PrintShare || null : null;
const fileName = t => String(t ?? '').replace(/[\/\\:?%*|"<>\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Point Survey';
async function printPage(title) {
  const old = document.title, PS = PrintShare(); document.title = title;
  try {
    if (document.querySelector('img[data-hi]')) { while (hiRun) await hiRun; await hiRes(); } // every photo at 1000 px before the page goes
    if (PS?.printPage) { try { await PS.printPage({ name: fileName(title) }); return; } catch (e) { console.error(e); logErr(e, 'printPage');
      // the print dialog does nothing in the app's web view: say so, and stay on screen with a way to try again (v55)
      toast("Couldn't make the PDF. Try again", { label: 'Try again', fn: () => printPage(title), ms: 30000 }); return; } }
    window.print();
  } finally { setTimeout(() => { document.title = old; }, 1000); }
}
const SHARE_STEP = 3 * 1024 * 1024; // bytes a piece: the file goes to the plugin a slice at a time, so it is never held whole as text
async function shareFile(blob, name) {
  const PS = PrintShare();
  if (PS?.shareFile && PS?.writeChunk) {
    try {
      for (let at = 0; at === 0 || at < blob.size; at += SHARE_STEP) await PS.writeChunk({ name: fileName(name), data: (await b64(blob.slice(at, at + SHARE_STEP))).split(',')[1] || '', first: at === 0 });
      const r = await PS.shareFile({ name: fileName(name), mime: blob.type || 'application/octet-stream' }); return r?.shared !== false;
    } catch (e) { console.error(e); logErr(e, 'shareFile'); }
  }
  return webShare(blob, name);
}
const downloadFile = shareFile;
async function webShare(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  return true; // a download can't report back, so count it
}

// ---------- spreadsheets (CSV) ----------
// Every CSV the app writes comes through here: a BOM so Excel reads the £ and m², every cell quoted. A text cell that a spreadsheet would run as a formula
// (= + - @ first, or a tab or new line) gets an apostrophe in front, which makes it plain text. A plain number is left alone
const isFormula = s => /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s);
const csvText = rows => '\ufeff' + rows.map(r => r.map(v => { const s = typeof v === 'number' ? isFinite(v) ? String(Math.round(v * 100) / 100) : '' : String(v ?? ''); return `"${(isFormula(s) ? "'" + s : s).replace(/"/g, '""')}"`; }).join(',')).join('\r\n');
const saveCsv = (rows, name) => downloadFile(new Blob([csvText(rows)], { type: 'text/csv' }), name + '.csv');
function parseCsv(t, sep) {
  const rows = []; let row = [], cell = '', quoted = false;
  const end = () => { row.push(cell); cell = ''; };
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (quoted) { if (c !== '"') cell += c; else if (t[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; } // a quote part-way through is an inch mark
    else if (c === sep) end();
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; end(); rows.push(row); row = []; }
    else cell += c; }
  if (cell || row.length) { end(); rows.push(row); }
  return rows;
}
// The text of a spreadsheet file, however it was saved: UTF-8, Excel's "Unicode text", or the older Windows letters where £ isn't valid UTF-8
async function sheetText(file) {
  if (file.size > 2e6) throw new Error("That file is too big to be a price sheet.");
  const b = new Uint8Array(await file.arrayBuffer());
  if (b[0] === 0x50 && b[1] === 0x4b || b[0] === 0xd0 && b[1] === 0xcf) throw new Error('That is an Excel or Numbers file. Open it, save or export it as CSV, then pick the CSV.');
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}
// A figure as people type it: £1,250.00, 1 250, 1.250,50, (500). '' = blank, null = something is there that isn't one figure. euro: the file uses ; between cells, as countries that write 1.250 for 1,250 do
function money(v, euro) {
  const s = String(v ?? '').trim(); if (!/[a-z\d]/i.test(s)) return '';
  const m = [...s.matchAll(/\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)(?:[.,]\d+)?|\d+(?:[.,]\d+)*/g)]; if (m.length !== 1) return null;
  let t = m[0][0].replace(/[^\d.,]/g, ''); const at = Math.max(t.lastIndexOf('.'), t.lastIndexOf(',')), mark = t[at], tail = t.length - at - 1;
  if (at >= 0) { const alone = !t.includes(mark === '.' ? ',' : '.'), thousands = alone && (t.indexOf(mark) !== at || tail === 3 && (mark === ',' || euro)); t = thousands ? t.replace(/[.,]/g, '') : t.slice(0, at).replace(/[.,]/g, '') + '.' + t.slice(at + 1); }
  const n = parseFloat(t) * (/^\s*k\b/i.test(s.slice(m[0].index + m[0][0].length)) ? 1000 : 1), neg = /^\(.*\)$/.test(s) || /[-−]\s*£?\s*$/.test(s.slice(0, m[0].index));
  return Math.round((neg ? -n : n) * 100) / 100;
}

// ---------- the builder's price sheet ----------
const SHEET_COLS = ['Line', 'Room', 'Description', 'Spec', 'Quantity', 'Unit', 'Rate £', 'Price £', 'Line ID (leave as it is)'];
async function sendPriceSheet(P) {
  const prefs = await getPrefs(), L = packLines(P); if (!L.length) return toast('There is no work to price yet');
  const back = [prefs.preparer, prefs.contact].filter(Boolean).join(', ');
  saveCsv([[`Price sheet: ${[P.p.address, P.p.postcode].filter(Boolean).join(', ')}`],
    ['Fill in the rate or the price for each line. The line numbers match the builder pack. If you are leaving a line out, write Excluded in Price. If the price is a guess, write PS before it.'],
    [`Add anything we have missed on the Extra rows. Save the file as CSV and send it back${back ? ' to ' + back : ''}${P.p.quoteBy ? ' by ' + dmy(P.p.quoteBy) : ''}.`], [], SHEET_COLS,
    ...L.map(({ w, room, no }) => [no, room ? room.name : 'Whole house', printDesc(w), w.spec || '', qtyTxt(w, workQty(w, room)), w.unit, '', '', w.id]),
    ...Array.from({ length: 5 }, () => ['Extra', '', '', '', '', '', '', '', '']), ['', '', 'Total', '', '', '', '', '', '']], `${slug(P.p.address)}-price-sheet`);
}
// What a returned sheet says, against the lines there are now. Rows are matched by the line ID, so the builder can sort them or reword them; a row whose ID has
// gone goes by its line number, and is only taken as read if the description still agrees. Everything typed in the file is treated as plain text
function readPriceSheet(P, text) {
  const txt = v => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().replace(/^'(?=\s*[=+\-@＝＋－＠])/, '').slice(0, 500), key = s => txt(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const col = { id: /^line id/, no: /^(line|no\.?|line no\.?)$/, room: /^room/, desc: /^(description|item)/, qty: /^(quantity|qty)/, rate: /^rate/, price: /^price/ };
  let rows, C, head = -1, sep;
  for (sep of [',', ';', '\t']) { rows = parseCsv(text, sep); head = rows.findIndex(r => { const h = r.map(x => txt(x).toLowerCase()); C = Object.fromEntries(Object.entries(col).map(([k, re]) => [k, h.findIndex(x => re.test(x))])); return C.price >= 0 && (C.id >= 0 || C.no >= 0) && C.desc >= 0; }); if (head >= 0) break; }
  if (head < 0) throw new Error("The app can't find the price sheet in that file. It needs the row of headings (Line, Description, Price) that the sheet was sent with.");
  const lines = packLines(P), byId = new Map(lines.map(l => [l.w.id, l])), all = new Map(P.works.map(w => [w.id, w])), used = new Set(), out = { found: [], lost: [], added: [], total: '', none: [] };
  for (const [i, r] of rows.entries()) {
    if (i === head) continue;
    const g = k => txt(r[C[k]]), id = g('id'), no = g('no'), desc = g('desc'), raw = g('price'), rateRaw = g('rate'), what = desc || [no, g('room')].filter(Boolean).join(' ') || 'No description';
    if (!r.some((x, j) => j !== C.no && txt(x))) continue; // blank, or one of the notes at the top
    const price = money(raw, sep === ';'), rate = money(rateRaw, sep === ';'), qty = money(g('qty'), sep === ';'), said = raw || rateRaw, notes = [];
    if (!id && /^(grand |overall )?total( price| cost| sum| \(.*)?\s*:?$/i.test(desc || no)) { out.total = price ?? ''; continue; }
    let l = byId.get(id), sure = true;
    if (!l && !id && /^\d+(\.0+)?$/.test(no)) { l = lines[parseInt(no, 10) - 1]; if (l) { sure = key(desc) === key(printDesc(l.w)); notes.push(sure ? 'Matched by its line number: the line ID is missing' : `Line ${l.no} is "${printDesc(l.w)}" in your works, but this row says "${what}"`); } }
    let p = price; const q = l && !(qty > 0) ? workQty(l.w, l.room) : qty || 0;
    if (p === '' && rate !== '' && rate !== null) { if (q > 0) { p = Math.round(rate * q * 100) / 100; notes.push(`${rateTxt(rate)} × ${f2(q)}`); } else { p = null; notes.push(`A rate of ${rateTxt(rate)} but no quantity`); } }
    else if (p === '' && rate === null) p = null;
    const none = p === null || p === '', exc = none && /\b(excl|exclud\w*|not incl\w*|omit\w*|n\/a)\b/i.test(said), ps = !exc && /\b(ps|p\.s\.?|prov\w*)\b/i.test(said);
    if (!l) {
      if (id && (all.has(id) || !/^extra/i.test(no))) out.lost.push({ what, said, why: all.has(id) ? all.get(id).status === 'done' ? 'This work is marked done now' : 'This one is for an independent specialist, not the builder' : 'This line is not in your works any more' });
      else if (p === null || p === '' && !desc) { if (said) out.lost.push({ what, said, why: "The app can't read the price" }); }
      else if (/^\d/.test(no)) out.lost.push({ what, said, why: `There is no line ${no}` });
      else out.added.push({ desc: what, room: g('room'), p: p || 0 });
      continue;
    }
    if (used.has(l.w.id)) { out.lost.push({ what, said, why: `Line ${l.no} is in the sheet twice: the first one is used` }); continue; }
    if (!exc && (none || p <= 0)) { if (said) { used.add(l.w.id); out.lost.push({ what: `${l.no}. ${printDesc(l.w)}`, said: raw || rateRaw, why: p !== null && p !== '' ? 'Not a price above £0' : notes.find(x => /no quantity/.test(x)) || "The app can't read the price" }); } continue; }
    used.add(l.w.id);
    if (qty > 0 && !needsSize(l.w, workQty(l.w, l.room)) && Math.abs(qty - workQty(l.w, l.room)) > .011) notes.push(`Quantity ${f2(qty)}, yours is ${f2(workQty(l.w, l.room))}`);
    if (price > 0 && rate > 0 && q > 0 && Math.abs(rate * q - price) >= 1) notes.push(`Their rate × quantity comes to ${gbp(rate * q)}`);
    if (!exc && /[a-z]/i.test(said.replace(/\b(ps|p\.s\.?|prov\w*( sums?)?|gbp|k)\b/gi, '').replace(/\dk\b/i, ''))) notes.push(`They wrote "${said}"`);
    out.found.push({ ...l, p: exc ? '' : p, s: exc ? 'exc' : ps ? 'ps' : 'inc', sure, notes });
  }
  out.found.sort((a, b) => a.no - b.no); out.none = lines.filter(l => !used.has(l.w.id));
  return out;
}
// Pick the returned file, look through what it says, and only then write it into the builder's line prices
function pickPriceSheet(P, bid) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.txt,text/csv,text/comma-separated-values,text/plain,application/csv,application/vnd.ms-excel';
  i.onchange = async () => { const f = i.files[0]; if (!f) return; let R; try { R = readPriceSheet(P, await sheetText(f)); } catch (e) { return alert(e.message || e); } await reviewPrices(P, bid, R); };
  i.click();
}
async function reviewPrices(P, bid, R) {
  const rates = await getRates(), B0 = (P.p.builders || []).find(b => b.id === bid); if (!B0) return;
  const name = B0.name || 'Builder', extra = R.added.map(x => ({ ...x, w: newWork(P, 'custom', null, rates, { desc: x.desc, rate: x.p, trade: '' }) })), n = (k, s, p = s + 's') => `${k} ${k === 1 ? s : p}`;
  if (!R.found.length && !R.added.length) return void modal(`<h3>No prices in that sheet</h3><p>${R.lost.length ? 'The app could not match any row to your works. Check it is the sheet for this property.' : 'None of the lines has a rate or a price typed in.'}</p>${lostHtml(R.lost)}`);
  // the builder with the ticked prices in: the total here is worked out the same way as everywhere else
  const picked = () => { const on = k => [...m.querySelectorAll(`[data-${k}]:checked`)].map(x => +x.dataset[k]), found = on('rf').map(i => R.found[i]), add = on('ra').map(i => extra[i]);
    return { found, add, clear: !!m.querySelector('#rclear')?.checked }; };
  const priced = (b, { found, add, clear }) => { const lines = { ...b.lines }; for (const x of found) lines[x.w.id] = { ...lines[x.w.id], p: x.p, s: x.s }; for (const x of add) lines[x.w.id] = { p: x.p || '', s: 'inc' };
    return { ...b, lines, ...(clear ? { lump: '', trades: {} } : {}) }; };
  const row = (k, i, on, title, amt, notes) => `<label class="srow"><input type="checkbox" data-${k}="${i}" ${on ? 'checked' : ''}><span class="srb"><b>${title}</b>${notes.length ? `<small>${notes.map(esc).join('. ')}</small>` : ''}</span><b class="wtot">${amt}</b></label>`;
  const m = modal(`<h3>Prices from ${esc(name)}</h3><div class="callout i"><span id="rsum" role="status"></span></div><p class="bad small" id="rtot"></p>
    ${num(B0.lump) || byTradeMode(B0) ? `<label class="tick"><input type="checkbox" id="rclear"> Use these prices in place of ${num(B0.lump) ? `the ${gbp(num(B0.lump))} lump sum` : 'their prices by trade'}</label><p class="hint">Until you do, ${num(B0.lump) ? 'the lump sum stays' : 'the trade prices stay'} as their total.</p>` : ''}
    <h4>Lines priced</h4><div class="srows" id="rfound">${R.found.map((x, i) => row('rf', i, x.sure, `${x.no}. ${esc(printDesc(x.w))}<small class="muted">${esc(x.room?.name || 'Whole house')}</small>`, x.s === 'exc' ? 'Excluded' : `${rateTxt(x.p)}${x.s === 'ps' ? '<small>provisional</small>' : ''}`, x.notes)).join('') || '<p class="hint">None.</p>'}</div>
    ${extra.length ? `<h4>Rows they added</h4><p class="hint">Tick the ones you want. They go into your works list as whole-house items at this price. The rest go in this builder's notes.</p><div class="srows" id="radded">${extra.map((x, i) => row('ra', i, false, esc(x.desc), x.p ? rateTxt(x.p) : 'No price', [])).join('')}</div>` : ''}
    ${lostHtml(R.lost)}${R.none.length ? `<h4>Not priced</h4><p class="small" id="rnone">${esc(R.none.map(l => `${l.no}. ${printDesc(l.w)}`).join('; '))}</p><p class="hint">Any price you had for these stays as it is.</p>` : ''}
    <button class="btn primary block" id="rapply"></button><button class="btn block" id="rcancel">Cancel</button>`, true);
  const paint = () => { const s = picked(), P2 = { ...P, works: [...P.works, ...s.add.map(x => x.w)] }, cnt = s.found.length + s.add.length, sum = [...s.found, ...s.add].reduce((t, x) => t + num(x.p), 0), all = [...R.found, ...extra].reduce((t, x) => t + num(x.p), 0), tot = builderTotal(P2, priced(B0, s));
    m.querySelector('#rsum').innerHTML = `<b>${n(cnt, 'line')}, ${rateTxt(sum)}.</b> ${esc(name)}'s total would be <b>${gbp(tot)}</b>${builderTotal(P, B0) ? ` (now ${gbp(builderTotal(P, B0))})` : ''}.${B0.id === P.p.contractor ? ' They are your chosen builder, so the contract sum changes too.' : ''}`;
    m.querySelector('#rtot').textContent = num(R.total) && Math.abs(num(R.total) - all) >= 1 ? `The total on their sheet is ${rateTxt(R.total)}, but the rows the app could read add up to ${rateTxt(all)}. Check with them.` : '';
    const b = m.querySelector('#rapply'); b.textContent = `Apply ${n(cnt, 'price')}`; b.disabled = !cnt; };
  paint(); m.addEventListener('change', paint); m.querySelector('#rcancel').onclick = () => m.close();
  m.querySelector('#rapply').onclick = async e => {
    e.target.disabled = true; const s = picked(), left = extra.filter(x => !s.add.includes(x));
    const b = (P.p.builders || []).find(x => x.id === bid); if (!b) { m.close(); return toast('That builder has been removed'); }
    const was = structuredClone(P.p); Object.assign(b, priced(b, s)); // read again: a sync may have changed them since
    if (left.length) b.notes = [b.notes, `On their price sheet, not in the total: ${left.map(x => `${x.desc}${x.p ? ' ' + rateTxt(x.p) : ''}`).join('; ')}`].filter(Boolean).join('\n');
    try { for (const x of s.add) await db.put('works', x.w); await saveProp(P, ['builders']); } catch (err) { for (const x of s.add) await db.del('works', x.w.id).catch(() => {}); m.close(); throw err; }
    const now = structuredClone(P.p), k = s.found.length + s.add.length; m.close(); routeState.openB = bid; scheduleSync(9000); render();
    toast(`${n(k, 'price')} added`, { label: 'Undo', ms: UNDO_MS, within: P.p.id, fn: async () => { for (const x of s.add) await db.del('works', x.w.id); await undoProp(was, now); } });
  };
}
const lostHtml = lost => lost.length ? `<h4>Couldn't use</h4><div class="srows" id="rlost">${lost.map(x => `<div class="srow"><span class="srb"><b>${esc(x.what)}</b><small>${esc(x.why)}${x.said ? `. They wrote "${esc(x.said)}"` : ''}</small></span></div>`).join('')}</div>` : '';

// Door and window schedule from scans: sizes in mm, room by room, so windows and doors can be priced without a visit
function openingsHtml(P) {
  const mm = v => { v = +v; return isFinite(v) && v > 0 ? Math.round(v * 1000) : '—'; }, list = a => Array.isArray(a) ? a.filter(x => Array.isArray(x) && x.length >= 2) : [];
  const rows = [];
  for (const r of P.rooms) { const S = scanOf(r); if (!S) continue;
    list(S.dsz).forEach((x, i) => rows.push(`<tr><td>${esc(r.name)}</td><td>Door ${i + 1}</td><td>${mm(x[0])} × ${mm(x[1])}</td><td></td></tr>`));
    list(S.wsz).forEach((x, i) => rows.push(`<tr><td>${esc(r.name)}</td><td>Window ${i + 1}</td><td>${mm(x[0])} × ${mm(x[1])}</td><td>${x.length > 2 ? mm(x[2]) : ''}</td></tr>`)); }
  return rows.length ? `<h2>Doors and windows</h2><p class="small">Opening sizes from the room scans, width × height in mm. Measure on site before ordering frames.</p>
    <table class="wt"><thead><tr><th>Room</th><th>Item</th><th>Width × height (mm)</th><th>Sill (mm)</th></tr></thead><tbody>${rows.join('')}</tbody></table>` : '';
}
// who a PDF is from: only what has been typed in Settings
const brandHtml = prefs => okLogo(prefs.logo) ? `<div class="brand"><img class="plogo" src="${prefs.logo}" alt="${esc(prefs.company || 'Logo')}">${prefs.company ? esc(prefs.company).toUpperCase() : ''}</div>` : prefs.company ? `<div class="brand"><i>P</i>${esc(prefs.company).toUpperCase()}</div>` : '';
// v56: the logo, kept in prefs (so it's in the backup and goes with sync) as a small PNG: no wider than 480 px or taller than 160 px
const okLogo = v => typeof v === 'string' && v.length < 400000 && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(v);
async function logoData(file) {
  try { const bm = await createImageBitmap(file), k = Math.min(1, 480 / bm.width, 160 / bm.height), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bm.width * k)); c.height = Math.max(1, Math.round(bm.height * k)); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    const d = c.toDataURL('image/png'); return okLogo(d) ? d : null; } catch { return null; }
}
const footWho = (prefs, by) => [prefs.company, by, prefs.contact].filter(Boolean).map(x => esc(x) + ' · ').join('');
async function renderPrint(P, mode, arg) {
  const rates = await getRates(), prefs = await getPrefs();
  const prices = mode === 'owner';
  const t = worksTotals(P, prefs);
  const floorsUsed = FLOORS.filter(f => f !== 'External' && P.rooms.some(r => r.floor === f));
  const GA = areaOf(P.rooms), gia = GA.v;
  if (mode === 'sow') return renderSow(P, rates, prefs);
  if (mode === 'snags') return renderSnagsPrint(P, prefs);
  if (['inventory', 'checkout'].includes(mode)) {
    const x = arg && pastTen(P).find(t => t.id === arg), draw = mode === 'inventory' ? renderInventory : renderCheckout;
    if (arg && !x) { location.replace(`#/p/${P.p.id}/let`); return; }
    return x ? draw(pastP(P, x), { ...prefs, ...x.snap?.who }) : draw(P, prefs);
  }
  if (mode === 'repair') return renderRepair(P, prefs, arg);
  if (mode === 'inspection') return renderInspection(P, prefs, arg);
  if (mode === 'refi') return renderRefi(P, prefs);
  if (mode === 'deal') return renderDealSum(P, prefs);
  if (mode === 'contract') return renderContractPrint(P, prefs);
  if (mode === 'valuation') return renderValuation(P, prefs);
  // "Measured floor plan" only when every room's size came from a scan: otherwise it's a layout with sizes, and it says so (v54)
  const allScanned = mode === 'plan' && (ins => ins.length > 0 && ins.every(r => r.sizeSrc === 'scan' && dims(r).has))(P.rooms.filter(r => r.type !== 'external'));
  const title = { builder: 'Builder pack: schedule of works for pricing', owner: 'Property survey and works report', after: 'Before and after', plan: allScanned ? 'Measured floor plan' : 'Room layout and sizes' }[mode];
  const roomPhotos = (r, stages) => P.photos.filter(p => p.roomId === r.id && stages.includes(p.stage));
  const todo = prices ? P.works : P.works.filter(w => !packOut(w)), doneW = prices ? [] : P.works.filter(w => w.status === 'done'), otherW = prices ? [] : P.works.filter(w => w.status !== 'done' && forSpecialist(w)); // a builder prices only what's left to do
  const lineNo = new Map(packLines(P, prices).map(l => [l.w.id, l.no]));
  const wTable = (ws, room) => ws.length ? `<table class="wt"><thead><tr><th>No.</th><th>Item</th><th>Qty</th><th>Unit</th>${prices ? '<th>Rate</th><th>Total</th>' : '<th>Price</th>'}</tr></thead><tbody>
    ${ws.map(w => { const q = workQty(w, room); return `<tr><td>${lineNo.get(w.id)}</td><td>${esc(printDesc(w))}${w.spec ? `<br><small>${esc(w.spec)}</small>` : ''}</td><td class="${needsSize(w, q) ? '' : 'nw'}">${qtyTxt(w, q)}</td><td>${esc(w.unit)}</td>${prices ? `<td>${rateTxt(w.rate)}</td><td>${gbp(lineCost(w, room))}</td>` : '<td class="blank"></td>'}</tr>`; }).join('')}</tbody></table>` : '';
  let body = '';
  if (mode === 'plan') {
    const inside = P.rooms.filter(r => r.type !== 'external'), scanned = inside.filter(r => r.sizeSrc === 'scan' && dims(r).has).length;
    // a scan by named parts (RoomPlan, or a file with named walls) is good to a couple of cm; a raw mesh is read on a 5 cm grid
    const fine = r => { const S = scanOf(r); return !!S && !S.raw; }, scans = inside.filter(r => r.sizeSrc === 'scan' && dims(r).has);
    const src = r => !dims(r).has ? '—' : r.sizeSrc === 'scan' ? (fine(r) ? 'Scan' : 'Scan (5 cm grid)') : sizeFromPlan(r) ? "Agent's plan (estimate)" : 'Tape';
    // where the height came from, apart from the plan: a scan, typed, or the 2.4 m every room starts with
    const hSrc = r => heightGuess(r) ? 'assumed' : r.sizeSrc === 'scan' && (!r.scan || r.scan.H == null || String(r.scan.H) === String(r.height ?? '')) ? 'scan' : 'typed';
    const sizes = (rs, title) => rs.length ? `<h3>${title}</h3><table class="wt"><thead><tr><th>Room</th><th>L × W × H (m)</th><th>Floor m²</th><th>ft²</th><th>Measured by</th><th>Height</th></tr></thead><tbody>
    ${rs.map(r => { const d = dims(r); return `<tr><td>${esc(r.name)}</td><td>${d.lw ? `${f2(d.L)} × ${f2(d.W)} × ${heightTxt(r, d)}` : '—'}</td><td>${d.has ? f1(d.floor) : '—'}</td><td>${d.has ? Math.round(d.floor * 10.764) : '—'}</td><td>${src(r)}</td><td class="hsrc">${hSrc(r)}</td></tr>`; }).join('')}</tbody></table>` : '';
    body = `<div class="pstats"><div><b>${areaTxt(gia)}</b>internal floor area${gia ? GA.all ? ` (${sqftTxt(gia)})` : `, measured so far (${GA.part})` : ''}</div><div><b>${inside.length}</b>rooms</div><div><b>${P.rooms.filter(r => r.type === 'bedroom').length}</b>bedrooms</div><div><b>${scanned} of ${inside.length}</b>rooms measured by scan</div></div>
    ${floorsUsed.map((f, i) => { const rs = P.rooms.filter(r => r.floor === f); autoPlace(rs); return `<section class="pfloor${i ? ' pb' : ''}"><h2>${esc(f)} floor <small>${areaOf(rs).txt}</small></h2><div class="plans one"><figure>${planSvg(rs, { pdf: true })}<figcaption>Grid squares are 1 m. Length is shown above each room and width down its left side. Amber: doors. Blue: windows. Stairs are marked with an arrow pointing up. Scanned rooms are drawn in their measured shape.</figcaption></figure></div>${sizes(inside.filter(r => r.floor === f), 'Room sizes')}</section>`; }).join('')}
    ${sizes(inside.filter(r => !floorsUsed.includes(r.floor)), 'Other rooms')}
    <table class="wt keep"><tbody><tr><th>Total internal floor area${GA.all || !gia ? ' (sum of the rooms)' : `, measured so far (${GA.part})`}</th><th>${areaTxt(gia)}</th><th>${sqftTxt(gia)}</th></tr>${gia && GA.all ? `<tr id="giaest"><td>Estimated gross internal area (rooms plus 11% for walls, stairs and cupboards; an estimate, not measured)</td><td>${areaTxt(gia * 1.11)}</td><td>${sqftTxt(gia * 1.11)}</td></tr>` : ''}</tbody></table>
    ${openingsHtml(P)}
    <p class="small">Internal floor area is the sum of the rooms, so it leaves out wall thicknesses, stairs and cupboards not measured as rooms. ${scans.some(fine) ? `Sizes marked Scan are typically within 1 to 2 cm. ` : ''}${scans.some(r => !fine(r)) ? 'Sizes marked Scan (5 cm grid) are read from a 3D mesh in 5 cm steps: check them with a tape before ordering anything to size. ' : ''}Others are by tape or estimated from the agent's plan, as marked. The Height column says whether each height was scanned, typed or assumed. ${allScanned ? '' : 'Rooms are placed side by side to show the layout, not drawn to their exact positions. '}Check critical sizes on site before ordering.</p>`;
  } else if (mode === 'after') {
    body = P.rooms.map(r => {
      const ps = P.photos.filter(p => p.roomId === r.id);
      const before = ps.filter(p => p.stage === 'before' || p.stage === 'viewing'), after = ps.filter(p => p.stage === 'after');
      const prompts = [...new Set(after.map(p => p.prompt))];
      if (!after.length) return '';
      return `<section class="pb"><h2>${esc(r.name)}</h2>${prompts.map(pr => { const b = before.filter(p => p.prompt === pr).pop(), a = after.filter(p => p.prompt === pr).pop();
        return `<div class="cmp2 ba"><p class="lbl">${esc(pr || 'Other')}</p><figure>${b ? `<img ${hi(b)}>` : ''}<figcaption>Before${b ? ' · ' + dmy(b.created) : ''}</figcaption></figure><figure><img ${hi(a)}><figcaption>After · ${dmy(a.created)}</figcaption></figure></div>`; }).join('')}</section>`;
    }).join('') || '<p>No "after" photos yet. Take them in each room under the After tab.</p>';
  } else {
    const issues = Object.entries(P.p.checks || {}).filter(([, c]) => c.s === 'issue');
    const snagRows = (await db.byProp('snags', P.p.id).catch(() => [])).filter(x => x.status === 'open').sort((a, b) => ({ r: 0, a: 1, g: 2 }[a.rag] ?? 3) - ({ r: 0, a: 1, g: 2 }[b.rag] ?? 3));
    const dlog = openDefects(P).sort((a, b) => (b.sev - a.sev) || ELEMENTS.indexOf(a.element) - ELEMENTS.indexOf(b.element));
    const defectsHtml = (issues.length || dlog.length ? `<h2>Defects found on survey</h2>${!prices ? '<p class="small">Please include these in your price, or list them separately if they are not covered by the schedule below.</p>' : ''}
    ${dlog.length ? `<table class="wt"><thead><tr><th>Rating</th><th>Element</th><th>Where</th><th>Defect</th><th>Photo</th></tr></thead><tbody>${dlog.map(x => { const ph = P.photos.find(q => q.id === x.photoId); return `<tr><td><b>${x.sev}</b> ${sevOf(x.sev)[0]}</td><td>${esc(x.element)}</td><td>${esc(P.rooms.find(r => r.id === x.roomId)?.name || 'Whole house')}</td><td>${esc(x.desc)}${(ws => ws.some(w => todo.includes(w) && !isLook(w)) || prices && ws.length ? ' <small>(in the schedule)</small>' : ws.some(w => w.status !== 'done' && isLook(w)) ? ' <small>(being looked into first: the repair is not in the schedule)</small>' : ws.length ? ' <small>(already done)</small>' : '')(defectWorks(P, x))}</td><td>${ph ? `<img class="sthumb" ${hi(ph)}>` : ''}</td></tr>`; }).join('')}</tbody></table><p class="small">Ratings: 3 serious or urgent, 2 needs repair, 1 monitor.</p>` : ''}
    ${issues.length ? `<ul>${issues.map(([k, c]) => `<li><b>${esc(k.split('|')[1])}</b>${c.note ? ': ' + esc(c.note) : ''}</li>`).join('')}</ul>` : ''}
` : '') + (prices && snagRows.length ? `<h2>Open snags</h2><table class="wt"><thead><tr><th>Priority</th><th>Room</th><th>Defect</th><th>Photo</th></tr></thead><tbody>${snagRows.map(x => { const ph = P.photos.find(q => q.id === x.photoId); return `<tr><td>${{ r: 'Must fix', a: 'Fix soon', g: 'Cosmetic' }[x.rag] || ''}</td><td>${esc(P.rooms.find(r => r.id === x.roomId)?.name || 'General')}</td><td>${esc(x.desc || '')}${x.trade ? ` <small>(${esc(x.trade)})</small>` : ''}</td><td>${ph ? `<img class="sthumb" ${hi(ph)}>` : ''}</td></tr>`; }).join('')}</tbody></table>` : '');
    const askTo = [prefs.preparer, prefs.contact].filter(Boolean).join(', ');
    const gaps = !prices ? packGaps(P, prefs) : [];
    const brief = !prices ? `${gaps.length ? `<div class="callout r noprint"><b>Not ready to send.</b> Add ${gaps.join(', ').replace(/, ([^,]*)$/, ' and $1')}, or the builder will have to ask. Dates and access are on the <a href="#/p/${P.p.id}/report">Reports tab</a>.</div>` : ''}${packChecks(P).map(x => `<div class="callout r noprint">${x}</div>`).join('')}${askTo || P.p.quoteBy || P.p.access ? `<div class="kv">${askTo ? `<div><span>Return prices to</span>${esc(askTo)}</div>` : ''}${P.p.quoteBy ? `<div><span>Prices back by</span>${dmy(P.p.quoteBy)}</div>` : ''}${P.p.access ? `<div><span>Access and keys</span>${esc(P.p.access)}</div>` : ''}</div>` : ''}` : '';
    const ct = P.p.contract || {}, stg = (ct.stages || []).length ? ct.stages.map(x => [x.name, num(x.pct)]) : STAGE_TEMPLATE.map(([n, p]) => [n, p]);
    const terms = !prices ? `<h2>Terms for this job</h2><ul class="small terms">
      <li><b>Fixed price</b> for the schedule as written. Say if your price is plus VAT.</li>
      <li><b>Stage payments</b> against finished work, as a share of the contract sum: ${stg.map(([n, p]) => `${esc(n)} ${p}%`).join(', ')}.</li>
      <li><b>Retention</b> of ${num(ct.retentionPct ?? 5)}% is held back from the last stage. It is ${retWhen(ct)}.</li>
      <li><b>Extras</b> only with a written price agreed before the work is done.</li>
      <li><b>Start and length:</b> ${P.p.worksStart ? `start wanted ${dmy(P.p.worksStart)}; ` : ''}please give your start date and how many weeks on site.</li>
      <li><b>At handover:</b> ${HANDOVER_DOCS.map(([, l]) => esc(l)).join('; ')}.</li>
      <li><b>Insurance:</b> please send a copy of your public liability cover. All waste removed by a licensed carrier.</li></ul>` : '';
    body = `
    <div class="pstats"><div><b>${P.rooms.filter(r => r.type !== 'external').length}</b>rooms</div><div><b>${areaTxt(gia)}</b>internal${gia && !GA.all ? `, measured so far (${GA.part})` : ' (sum of rooms)'}</div><div><b>${P.rooms.filter(r => r.type === 'bedroom').length}</b>bedrooms</div>${prices ? `<div><b>${gbp(t.total)}</b>works incl. ${prefs.contingency}% contingency</div>` : ''}</div>
    ${prices && P.p.budget ? `<p class="${t.total > P.p.budget ? 'bad' : 'okc'}">Budget ${gbp(P.p.budget)}: estimate is ${t.total > P.p.budget ? 'over' : 'under'} by ${gbp(Math.abs(P.p.budget - t.total))}.</p>` : ''}
    <h2>Floor plans</h2><p class="small">Schematic, built from room measurements. Not to scale for construction; check on site.</p>
    <div class="plans">${floorsUsed.map(f => { const rs = P.rooms.filter(r => r.floor === f); autoPlace(rs); return `<figure>${planSvg(rs)}<figcaption>${f} floor · ${areaOf(rs).txt}</figcaption></figure>`; }).join('')}</div>
    <h2>Rooms</h2>
    <table class="wt"><thead><tr><th>Room</th><th>Floor</th><th>L × W × H (m)</th><th>Floor m²</th><th>Walls m²</th></tr></thead><tbody>
    ${P.rooms.filter(r => r.type !== 'external').map(r => { const d = dims(r); return `<tr><td>${esc(r.name)}</td><td>${esc(r.floor)}</td><td>${d.lw ? `${f2(d.L)} × ${f2(d.W)} × ${heightTxt(r, d)}` : '—'}</td><td>${d.has ? f1(d.floor) : '—'}</td><td>${d.has ? f1(d.walls) : '—'}</td></tr>`; }).join('')}</tbody></table>
    ${openingsHtml(P)}
    ${defectsHtml}
    <h2>Schedule of works</h2>
    ${brief}
    ${!prices ? '<p class="small">Please price each line and return. Quantities are measured on site and approximate: verify before ordering. Prices should include VAT if you charge it. Please include your start date and duration.</p>' : ''}
    ${todo.some(w => !w.roomId) ? `<h3>Whole house</h3>${wTable(todo.filter(w => !w.roomId), null)}` : ''}
    ${P.rooms.map(r => { const ws = todo.filter(w => w.roomId === r.id); const ph = withoutMarkedOriginals(roomPhotos(r, ['before', 'viewing'])).slice(-4);
      if (!ws.length && !ph.length && !r.notes && !(r.damp || []).length) return '';
      const d = dims(r);
      return `<section class="room-sec"><h3>${esc(r.name)} <small>${d.has ? sizeTxt(d) : ''}</small></h3>
      ${r.notes ? `<p class="small">${esc(r.notes)}</p>` : ''}${dampTxt(r)}${wTable(ws, r)}
      ${ph.length ? `<div class="pgrid">${ph.map(photoFig).join('')}</div>` : ''}</section>`; }).join('')}
    ${doneW.length ? `<p class="small" id="packdone"><b>Already done, not to price:</b> ${esc(lineNames(P, doneW))}.</p>` : ''}${otherW.length ? `<p class="small" id="packother"><b>Not for the builder to price:</b> ${esc(lineNames(P, otherW))}. An independent specialist does ${otherW.length === 1 ? 'this' : 'these'}, and the client arranges it.</p>` : ''}
    ${prices ? `<table class="wt tot"><tr><td>Subtotal</td><td>${gbp(t.sub)}</td></tr><tr><td>Contingency ${prefs.contingency}%</td><td>${gbp(t.cont)}</td></tr><tr><th>Total</th><th>${gbp(t.total)}</th></tr></table>` : `<table class="wt tot"><tr><th>Total (including any VAT)</th><td class="blank"></td></tr></table>`}
    ${terms}
    <h2>Utilities and services</h2>
    <table class="wt"><thead><tr><th>Item</th><th>Location</th><th>Details</th></tr></thead><tbody>
    ${UTILITY_TYPES.map(ut => { const u = P.utils.find(x => x.type === ut.key); if (!u || !(u.location || u.roomId || u.reading || u.serial || u.model)) return ''; const rn = P.rooms.find(r => r.id === u.roomId)?.name;
      return `<tr><td>${ut.label}</td><td>${esc([rn, u.location].filter(Boolean).join(': '))}</td><td>${esc([u.model, u.age, u.serial && 'Serial ' + u.serial, u.reading && `Reading ${u.reading} (${dmy(u.readingDate)})`, u.notes].filter(Boolean).join(' · '))}</td></tr>`; }).join('')}</tbody></table>
    ${prices ? `<h2>Compliance</h2><table class="wt"><tbody>${COMPLIANCE.map(c => { const v = (P.p.compliance || {})[c.key] || {}; return `<tr><td>${esc(c.label)}</td><td>${v.s === 'done' ? 'Done' : v.s === 'na' ? 'N/A' : 'To do'}</td><td>${dmy(v.date)}</td><td class="${certDue(c, v)?.over ? 'bad' : ''}">${certDueTxt(certDue(c, v))}</td></tr>`; }).join('')}</tbody></table>` : ''}`;
  }
  $app.innerHTML = `<div class="noprint printbar"><a class="btn small" href="#/p/${P.p.id}/report">${ic('chevron-left', 's')} Back</a>${mode === 'builder' ? `<button class="btn small" id="psheet">${ic('download', 's')} Price sheet</button>` : ''}<button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button></div>
  <article class="print">
    <header class="phead">${brandHtml(prefs)}<h1>${title}</h1><p class="addr">${esc(P.p.address)}${P.p.postcode ? ', ' + esc(P.p.postcode) : ''}</p><p>Prepared ${dmy(new Date().toISOString())}${prefs.preparer ? ' by ' + esc(prefs.preparer) : ''}</p></header>
    ${body}
    <footer class="pfoot">${footWho(prefs)}${title} · ${esc(P.p.address)}</footer>
  </article>`;
  { const ps = document.getElementById('psheet'); if (ps) ps.onclick = () => sendPriceSheet(P); }
  document.getElementById('doprint').onclick = async () => {
    await Promise.all([...document.querySelectorAll('.print img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    printPage(`${P.p.address} - ${document.querySelector('.phead h1').textContent}`);
  };
}

// certificate due dates from the issue date: { due, over, soon }
function certDue(c, v) {
  if (!c.months || !v?.date || v.s === 'na' || !/^\d{4}-\d{2}-\d{2}$/.test(v.date)) return null;
  const due = /^\d{4}-\d{2}-\d{2}$/.test(v.expiry || '') && v.expiry > v.date ? v.expiry : addMonths(v.date, c.months), t = today(); // a shorter term on the certificate wins; one that ran out before this was issued is an old certificate's
  return { due, over: due < t, soon: due >= t && due <= addMonths(t, 2) };
}
// EPC: below E can't be let; the government plans C for new tenancies from 2030
function epcNote(v, P) {
  const r = v?.rating, out = [];
  if (r) out.push(r > 'E' ? `<span class="bad">EPC ${r}: below the minimum E for letting. Improve it, or check for a registered exemption, before it's let.</span>` : r > 'C' ? `<span class="warn">EPC ${r}: plan to reach C during the refurb (the expected standard for lets from 2030).</span>` : `<span class="okc">EPC ${r}: meets the expected C standard.</span>`);
  const G = P ? areaOf(P.rooms) : {}, gia = G.v || 0;
  if (num(v?.area) && gia) { const gap = (num(v.area) - gia) / num(v.area); if (Math.abs(gap) > 0.2) out.push(`<span class="warn">The EPC says ${f1(num(v.area))} m², the rooms ${G.all ? 'add up to' : 'measured so far add up to'} ${f1(gia)} m²${G.all ? '' : ` (${G.part})`}. ${G.all ? 'Check for a missing or mis-measured room.' : 'Measure the rest to compare them.'}</span>`); }
  return out.length ? `<p class="cert-due">${out.join('<br>')}</p>` : '';
}
const certDueTxt = d => !d ? '' : d.over ? `Overdue: was due ${dmy(d.due)}` : `Due ${dmy(d.due)}`;
const certName = c => c.label.replace(/ \(.*/, '');
// a let property with nothing at all recorded for a certificate every let needs (N/A counts as recorded)
const LET_CERTS = [['gsc', 'gas safety'], ['eicr', 'EICR'], ['epc', 'EPC']];
function noCerts(p) {
  const none = p.status === 'let' ? LET_CERTS.filter(([k]) => { const v = (p.compliance || {})[k]; return !v || !(v.s || v.date || v.expiry || v.ref || v.rating); }).map(x => x[1]) : [];
  return none.length ? `No ${none.join(', ').replace(/, ([^,]*)$/, ' or $1')} record` : '';
}
// An EPC below E on a house that is let, or about to be: it has a tenant's name or a start date on Tenancy. Not one marked N/A
const epcLow = p => { const v = p.compliance?.epc, t = p.tenancy || {}; return v?.rating > 'E' && v.s !== 'na' && (p.status === 'let' || p.status !== 'passed' && !!(t.tenants || t.start)) ? v.rating : ''; };
const EPC_LOW = 'below the minimum E for letting. Check for a registered exemption.';
// What a property has due, for the one list on Home: { to: the tab that fixes it, over, due, what, sub }
function dueOf(p) {
  const comp = p.compliance || {}, dep = depositCheck(p.tenancy || {}), none = noCerts(p), out = [];
  if (dep) out.push({ to: 'let', over: dep.tone === 'bad', due: dep.due, what: dep.what, sub: dep.sub });
  for (const c of COMPLIANCE) { const v = comp[c.key], dd = certDue(c, v);
    if (dd && (dd.over || dd.soon)) out.push({ to: 'checks/certs', over: dd.over, due: dd.due, what: certName(c), sub: certDueTxt(dd) });
    else if (!dd && p.status === 'let' && v?.s === 'done' && LET_CERTS.some(x => x[0] === c.key)) out.push({ to: 'checks/certs', over: false, due: '9998', what: certName(c), sub: 'Marked done with no issue date, so the app can\'t tell when it runs out' }); }
  if (epcLow(p)) out.push({ to: 'checks/certs', over: true, due: '9997', what: `EPC rated ${epcLow(p)}`, sub: cap1(EPC_LOW) });
  if (none) out.push({ to: 'checks/certs', over: true, due: '9999', what: none, sub: 'Let, with nothing recorded. Add the issue date, or mark it N/A' });
  for (const { t, by, past } of depRets(p)) out.push({ to: 'let', over: by < today(), due: by, what: 'Return the deposit', sub: `${past ? `${t.tenants || 'Past tenant'}, tenancy ended: agreed` : 'Agreed'} ${dmy(t.depEnd.on)}: return it by ${dmy(by)}` });
  { const sn = p.inv?.sent; if (lockAt(p.inv) && sn?.date && !p.tenancy?.endedAt) { const by = addDays(sn.date, 7); if (by >= today()) out.push({ to: 'inventory', over: false, due: by, what: "Tenant's comments on the inventory", sub: `Sent ${dmy(sn.date)}: comments by ${dmy(by)}` }); } }
  if (prsDue(p)) { const by = comp.prs?.by; out.push({ to: 'checks/certs', over: !!by && by < today(), due: /^\d{4}-\d{2}-\d{2}$/.test(by || '') ? by : '9996', what: 'Landlord register', sub: inWales(p) ? 'Rent Smart Wales: no registration number recorded yet. Add it, or mark it done (check GOV.WALES)' : by ? `Not registered yet: register by ${dmy(by)}` : 'Not registered yet: add the number once registered, or the date to register by (check GOV.UK for your area)' }); }
  return out;
}
// a let house with no registration number on the landlord register, and not marked done or N/A. No lookup: the date to register by is typed
const prsDue = p => { const v = p.compliance?.prs || {}; return p.status === 'let' && !String(v.ref || '').trim() && !['done', 'na'].includes(v.s); };
function overdueCerts(P) { return COMPLIANCE.filter(c => certDue(c, (P.p.compliance || {})[c.key])?.over); }

// ---------- reminders: dated events exported to the phone's calendar ----------
const addMonths = (ds, m) => { const d = new Date(ds + 'T12:00:00'), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + m); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return ymd(d); };
function calEvents(P, prefs) {
  const p = P.p, ev = [], add = (key, date, title, alarm = 1, note = '') => { if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) ev.push({ key, date, title, alarm, note }); };
  add('view', p.viewDate, 'Viewing', 0);
  add('comp', p.completion, 'Completion: take meter readings and photos of the empty house', 1);
  if (p.refi?.productEnd) add('prodend', addMonths(p.refi.productEnd, -4), `Mortgage fixed rate ends ${dmy(p.refi.productEnd)}: ask your broker about the next deal`, 7);
  for (const [k, l] of MILESTONES) if (k !== 'accepted' && k !== 'completion' && !msDone(p, k)) add('ms-' + k, msDate(p, k), `Purchase: ${l}`, 1);
  if (p.completion && ['bought', 'works'].includes(p.status)) add('classm', addMonths(p.completion, 11), 'Council tax: the house has been empty for nearly a year. Check with the council whether an empty-homes premium starts', 7);
  if (P.works.length && (p.worksStart || p.completion) && !letQuiet(P)) {
    const prog = programme(P, prefs);
    for (const x of prog.phases) add('ph-' + x.k, ymd(x.start), `Works: ${x.label} starts`, 1);
    add('wend', ymd(prog.end), 'Works due to finish: snagging walk-round, After photos, book the refinance valuation', 2);
  }
  for (const x of duePays(p)) add('pay-' + x.id, x.date, `Builder payment ${gbp(num(x.amount))}: ${x.desc || ''}`, 1);
  const c = p.compliance || {};
  add('gsc', certDue(COMPLIANCE.find(x => x.key === 'gsc'), c.gsc)?.due, 'Gas safety certificate due', 30);
  add('eicr', certDue(COMPLIANCE.find(x => x.key === 'eicr'), c.eicr)?.due, 'EICR due (5-yearly)', 60);
  add('epc', certDue(COMPLIANCE.find(x => x.key === 'epc'), c.epc)?.due, 'EPC expires', 60);
  add('licence', certDue(COMPLIANCE.find(x => x.key === 'licence'), c.licence)?.due, 'Selective licence expires: apply to renew', 90);
  if (prsDue(p)) add('prsby', c.prs?.by, 'Landlord register: last day to register this property', 30);
  add('prsrenew', c.prs?.renew, 'Landlord register: renewal due', 30);
  const tn = p.tenancy || {};
  if (num(tn.deposit) && tn.depReceived && !tn.depProtected) add('deposit', depositBy(tn.depReceived), 'Last day to protect the deposit and serve the prescribed information', 7);
  add('rentrev', tn.rentReview, 'Rent review due', 30);
  add('inspnext', inspOf(tn)[0]?.next, 'Next property inspection: give the tenant written notice first', 7);
  if (!inWales(p)) add('rtrend', tn.rtrEnds, 'Right to rent: permission ends. Do a follow-up check before this date (check GOV.UK)', 28);
  for (const { t, by, past } of depRets(p)) add(past ? 'depret-' + t.id : 'depret', by, `Return the deposit${past ? ` to ${t.tenants || 'the past tenant'}` : ''}: 10 days from agreement (check the scheme rules)`, 2);
  add('tstart', tn.start, `Tenancy starts${tn.tenants ? ': ' + tn.tenants : ''}. Readings, alarms test, keys, inventory signed`, 1);
  const ct = p.contract; if (ct?.pcDate) add('retention', addMonths(ct.pcDate, num(ct.retentionMonths) || 3), 'Defects period ends: walk round with the builder, then release the retention', 7);
  return ev.sort((a, b) => a.date.localeCompare(b.date)).map(e => ({ ...e, title: `${e.title} · ${p.address}` }));
}
function icsFor(P, evs) {
  const z = n => String(n).padStart(2, '0'), stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const escI = t => String(t).replace(/([,;\\])/g, '\\$1').replace(/\r\n?|\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Point Survey//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of evs) {
    const d = e.date.replace(/-/g, ''), n = new Date(e.date + 'T12:00:00'); n.setDate(n.getDate() + 1);
    lines.push('BEGIN:VEVENT', `UID:${P.p.id}-${e.key}@point-survey`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${n.getFullYear()}${z(n.getMonth() + 1)}${z(n.getDate())}`, `SUMMARY:${escI(e.title)}`);
    if (e.note) lines.push(`DESCRIPTION:${escI(e.note)}`);
    // all-day events start at midnight: remind at 9am, n days before (or on the day)
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escI(e.title)}`, `TRIGGER:${e.alarm ? `-P${e.alarm - 1}DT15H` : 'PT9H'}`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
async function exportCalendar(P, evs) {
  const ics = icsFor(P, evs), name = `${slug(P.p.address)}-dates.ics`;
  const blob = new Blob([ics], { type: 'text/calendar' });
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) && 'caches' in window && navigator.serviceWorker?.controller) {
    // iOS hands a same-origin .ics link to Calendar's "Add all" screen; the service worker serves it from this cache
    const url = new URL(`cal/${name}`, location.href).href;
    const c = await caches.open('ps-cal'); await c.put(url, new Response(blob, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } }));
    setTimeout(() => c.delete(url).catch(() => {}), 10 * 60e3); // tenant names shouldn't sit in the cache
    const w = window.open(url, '_blank'); if (w) return;
  }
  await downloadFile(blob, name);
}

// calendar files hold tenant names: clear them on start-up, sign-out and property delete
const clearCal = () => ('caches' in window ? caches.delete('ps-cal') : Promise.resolve()).catch(() => {});
clearCal();

// ---------- tenancy inventory ----------
const INV_ELEMENTS = {
  base: ['Door, frame and handle', 'Walls', 'Ceiling', 'Floor covering', 'Skirting', 'Window(s) and sill', 'Lights and switches', 'Sockets', 'Radiator'],
  kitchen: ['Units and doors', 'Worktops', 'Sink and taps', 'Hob / oven', 'Extractor', 'Tiling', 'Boiler'],
  bathroom: ['Bath / shower', 'Basin and taps', 'WC and seat', 'Tiling and sealant', 'Extractor fan', 'Mirror / cabinet'],
  hall: ['Front door and locks', 'Stairs, handrail and spindles', 'Smoke alarm'], landing: ['Stairs, handrail and spindles', 'Smoke alarm', 'Loft hatch'],
  external: ['Front door and frame', 'Rear door and frame', 'Windows (outside)', 'Yard / garden', 'Bins', 'Gate and walls'],
};
// rooms counted the way valuers do: receptions, bedrooms, bathrooms
function roomCount(P) {
  const n = t => P.rooms.filter(r => r.type === t).length;
  return [[n('living'), 'reception'], [n('bedroom'), 'bed'], [n('bathroom'), 'bath'], [n('kitchen'), 'kitchen']].filter(([k]) => k).map(([k, l]) => `${k} ${l}${k > 1 && l !== 'bath' ? 's' : k > 1 ? 's' : ''}`).join(', ');
}
async function renderRefi(P, prefs) {
  const byDate = (a, b) => (a.date || '').localeCompare(b.date || ''), Rall = (await db.byProp('receipts', P.p.id).catch(() => [])).sort(byDate), R = Rall.filter(x => !isDue(x));
  const pays = paidPays(P.p).sort(byDate), later = [...duePays(P.p), ...Rall.filter(x => isDue(x) && isWorksCost(x)).map(x => ({ ...x, desc: [x.supplier, x.desc].filter(Boolean).join(': ') }))].sort(byDate);
  const B = P.p.builders || [], chosen = B.find(b => b.id === P.p.contractor);
  const d = dealFacts(P, prefs), val = num(P.p.refi?.valuation), comp = P.p.compliance || {}, epc = comp.epc || {};
  const works = R.filter(isWorksCost), inside = P.rooms.filter(r => r.floor !== 'External' && r.type !== 'external'), sized = inside.filter(r => dims(r).has).length, paid = pays.reduce((t, x) => t + num(x.amount), 0), rec = works.reduce((t, x) => t + num(x.amount), 0);
  const GA = areaOf(P.rooms), gia = GA.v, bought = isOwned(P.p) || !!P.p.owned; // "Purchased" only once it's bought: until then the price is the agreed one
  const certGap = COMPLIANCE.filter(c => c.months && !(comp[c.key] || {}).date).map(c => c.label), refiEarly = refiBefore(P.p);
  const cats = {}; for (const x of works) cats[x.cat || 'other'] = (cats[x.cat || 'other'] || 0) + num(x.amount);
  const catL = k => COST_CATS.find(c => c[0] === k)?.[1] || 'Other';
  // Works done and works planned are two lists, each under its own name. The money says which figure it is, so this pack and the deal summary can sit side by side
  const done = P.works.filter(w => w.status === 'done'), toDo = P.works.filter(w => w.status !== 'done'), allDone = !!done.length && !toDo.length, past = !done.length && (P.p.status === 'let' || !!P.p.contract?.pcDate);
  const M = moneyOf(P, Rall), c = dealCalc(P, prefs, await worksSpent(P), actualsOf(Rall.filter(x => !isWorksCost(x)))), est = worksTotals(P, prefs), mrow = (l, v, id) => `<tr${id ? ` id="${id}"` : ''}><td>${l}</td><td class="n">${gbp(v)}</td></tr>`;
  const tradeTable = L => { const by = {}; for (const w of L) (by[w.trade || 'Other'] ||= []).push(printDesc(w)); return `<table class="wt"><thead><tr><th>Trade</th><th>Work</th></tr></thead><tbody>${Object.entries(by).map(([t, ws]) => `<tr><td>${esc(t)}</td><td>${esc([...new Set(ws)].join('; '))}</td></tr>`).join('')}</tbody></table>`; };
  const vars = (P.p.contract?.variations || []).filter(v => v.status === 'agreed');
  const comps = P.p.comps || [];
  const missingAfter = P.rooms.filter(r => !P.photos.some(p => p.roomId === r.id && p.stage === 'after'));
  const pairs = P.rooms.map(r => {
    const ps = P.photos.filter(p => p.roomId === r.id), after = withoutMarkedOriginals(ps.filter(p => p.stage === 'after'));
    if (!after.length) return '';
    const before = ps.filter(p => p.stage === 'before' || p.stage === 'viewing');
    const a = after[after.length - 1], b = before.filter(p => p.prompt === a.prompt).pop() || before[before.length - 1];
    return `<div class="cmp2"><p class="lbl">${esc(r.name)}</p><figure>${b ? `<img ${hi(b)}>` : ''}<figcaption>Before${b ? ' · ' + dmy(b.created) : ''}</figcaption></figure><figure><img ${hi(a)}><figcaption>After · ${dmy(a.created)}</figcaption></figure></div>`;
  }).join('');
  const body = `
  <div class="pstats"><div><b>${P.p.price ? gbp(num(P.p.price)) : '—'}</b>${bought ? 'purchase price' : 'agreed price'}${P.p.completion ? '<br>' + (bought ? '' : 'completion due ') + dmy(P.p.completion) : ''}</div><div><b>${gbp(paid + rec)}</b>spent on works${allDone ? '' : ' so far'}</div><div><b>${gia ? `${f1(gia)} m²` : '—'}</b>${gia ? `${Math.round(gia * 10.764)} ft² (${sized < inside.length ? `${sized} of ${inside.length} rooms` : 'sum of rooms'})` : 'floor area not measured'}</div><div><b>${esc(roomCount(P)) || '—'}</b>accommodation</div></div>
  <h2>Property</h2>
  <table class="wt"><tbody>
    <tr><td>Address</td><td>${esc(P.p.address)}${P.p.postcode ? ', ' + esc(P.p.postcode) : ''}</td></tr>
    <tr><td>Tenure</td><td>${esc(P.p.tenure || '—')}${P.p.title ? ' · title ' + esc(P.p.title) : ''}</td></tr>
    <tr id="refibought"><td>${bought ? 'Purchased' : 'Agreed price'}</td><td>${P.p.price ? gbp(num(P.p.price)) : '—'}${P.p.completion ? (bought ? ' on ' : ', completion due ') + dmy(P.p.completion) : ''}</td></tr>
    <tr><td>Accommodation</td><td>${esc(roomCount(P))}</td></tr>
    <tr><td>Floor area</td><td>${gia ? `${f1(gia)} m² / ${Math.round(gia * 10.764)} ft², ${sized < inside.length ? `${sized} of ${inside.length} rooms` : 'rooms'} measured internally` : 'Rooms not measured'}${num(epc.area) ? ` · EPC floor area ${f1(num(epc.area))} m² / ${Math.round(num(epc.area) * 10.764)} ft²` : ''}</td></tr>
    <tr><td>EPC</td><td>${epc.rating ? 'Band ' + esc(epc.rating) : '—'}${epc.ref ? ' · ' + esc(epc.ref) : ''}${epc.date ? ' · ' + dmy(epc.date) : ''}</td></tr>
    <tr><td>${isLetAt(P.p) ? 'Current rent' : 'Expected rent'}</td><td>${num(d.rent) ? gbp(num(d.rent)) + ' a month' : '—'}${P.p.rentEvidence ? ' · ' + esc(P.p.rentEvidence) : ''}</td></tr>
    <tr><td>${val > 0 ? 'Refinance valuation' : 'Opinion of value'}</td><td>${val > 0 || num(d.gdv) ? gbp(val > 0 ? val : num(d.gdv)) : '—'}</td></tr>
  </tbody></table>
  ${chosen ? `<p class="small">Main contractor: ${esc(chosen.name || '')}${P.p.contract?.pcDate ? `, completed ${dmy(P.p.contract.pcDate)}` : ''}.</p>` : ''}
  ${done.length ? `<div id="refidone"><h2>Works carried out${allDone ? '' : ' so far'}</h2>${tradeTable(done)}</div>` : ''}
  ${toDo.length ? `<div id="refitodo"><h2>${past ? 'Works in the schedule' : 'Works planned, not yet done'}</h2>${done.length ? '' : `<p class="small">None of these lines ${past ? 'has been marked done in the schedule, so check with the owner which were carried out' : 'is marked done yet'}.</p>`}${tradeTable(toDo)}</div>` : ''}
  ${P.works.length ? '' : '<h2>Works</h2><p class="small">No works are recorded.</p>'}
  ${vars.length ? `<p class="small"><b>Extras agreed:</b> ${vars.map(v => `${esc(v.desc)} (${gbp(num(v.amount))})`).join('; ')}</p>` : ''}
  <h2>What was spent</h2>
  <table class="wt"><tbody>
    ${paid ? `<tr><td>Builder payments (${pays.length})</td><td class="n">${gbp(paid)}</td></tr>` : ''}
    ${Object.entries(cats).map(([k, v]) => `<tr><td>${esc(catL(k))}</td><td class="n">${gbp(v)}</td></tr>`).join('')}
    <tr class="tot"><th>Total spent on works</th><th class="n">${gbp(paid + rec)}</th></tr>
  </tbody></table>
  ${later.length ? `<p class="small" id="refidue"><b>Due later, not counted above:</b> ${later.map(x => `${gbp(num(x.amount))} on ${dmy(x.date)}${x.desc ? ` (${esc(x.desc)})` : ''}`).join('; ')}.</p>` : ''}
  <h2>Works budget and forecast</h2>
  <table class="wt" id="refimoney"><tbody>${mrow('Spent so far', M.spent)}${num(P.p.budget) ? mrow('Works budget', num(P.p.budget)) : ''}${est.total && !allDone ? mrow('Our estimate for the whole schedule, with contingency', est.total) : ''}${M.contract ? mrow("Builder's contract, with agreed extras", M.contract) + mrow(`Forecast final cost${M.old ? `, with ${gbp(M.old)} paid to another builder` : ''}`, M.whole) : ''}${c.works > 0 ? mrow(`Works figure in the deal summary (${worksIs(c)})`, c.works, 'refideal') : ''}</tbody></table>
  <h2>Certificates</h2>
  <table class="wt"><thead><tr><th>Item</th><th>Date</th><th>Reference</th><th>Due</th></tr></thead><tbody>${COMPLIANCE.filter(c => c.months).map(c => { const v = comp[c.key] || {}; return `<tr><td>${esc(c.label)}</td><td>${dmy(v.date)}</td><td>${esc(v.ref || '')}</td><td>${certDueTxt(certDue(c, v))}</td></tr>`; }).join('')}</tbody></table>
  ${comps.length ? `<h2>Comparable sales</h2><table class="wt"><thead><tr><th>Address</th><th>Sold</th><th class="n">Price</th><th class="n">Beds</th><th class="n">m²</th><th class="n">£/m²</th><th class="n">£/ft²</th></tr></thead><tbody>${comps.map(c => `<tr><td>${esc(c.address)}</td><td>${dmy(c.date)}</td><td class="n">${gbp(num(c.price))}</td><td class="n">${esc(c.beds || '')}</td><td class="n">${num(c.area) ? f1(num(c.area)) : ''}</td><td class="n">${num(c.area) ? gbp(num(c.price) / num(c.area)) : ''}</td><td class="n">${num(c.area) ? gbp(num(c.price) / num(c.area) / 10.764) : ''}</td></tr>`).join('')}</tbody></table>` : ''}
  <h2>Rooms</h2>
  <table class="wt"><thead><tr><th>Room</th><th>Floor</th><th>Size</th><th class="n">m²</th><th class="n">ft²</th></tr></thead><tbody>${P.rooms.filter(r => r.type !== 'external').map(r => { const x = dims(r); return `<tr><td>${esc(r.name)}</td><td>${esc(r.floor || '')}</td><td>${x.lw ? `${f2(x.L)} × ${f2(x.W)} m` : '—'}</td><td class="n">${x.has ? f1(x.floor) : '—'}</td><td class="n">${x.has ? Math.round(x.floor * 10.764) : '—'}</td></tr>`; }).join('')}</tbody></table>
  <h2 class="pbb">Before and after</h2>
  ${pairs || '<p class="small">No After photos yet.</p>'}
  ${missingAfter.length ? `<p class="small noprint bad">No After photo yet for: ${esc(missingAfter.map(r => r.name).join(', '))}. Take them before the valuation.</p>` : ''}
  ${R.length || pays.length ? `<h2 class="pbb">Appendix: payments and receipts</h2><table class="wt"><thead><tr><th>Date</th><th>Paid to</th><th>For</th><th class="n">£</th></tr></thead><tbody>
    ${[...pays.map(x => ({ ...x, who: paidTo(B, x) || 'Builder' })), ...works.map(x => ({ ...x, who: x.supplier }))].sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(x => `<tr><td>${dmy(x.date)}</td><td>${esc(x.who || '')}</td><td>${esc(x.desc || '')}</td><td class="n">${gbp(num(x.amount))}</td></tr>`).join('')}</tbody></table>
    <div class="pgrid">${works.filter(x => x.photoId).map(x => P.photos.find(p => p.id === x.photoId)).filter(Boolean).map(photoFig).join('')}</div>` : ''}`;
  $app.innerHTML = `<div class="noprint printbar"><a class="btn small" href="#/p/${P.p.id}/report">${ic('chevron-left', 's')} Back</a><button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button></div>
  ${refiEarly ? `<p class="noprint callout a" id="refiearly">${refiEarly}</p>` : ''}${certGap.length ? `<p class="noprint hint warn" id="certgap">${certGap.length} certificate row${certGap.length === 1 ? ' is' : 's are'} empty: ${esc(andList(certGap))}. Add them under Overview, Certificates before the valuer sees this.</p>` : ''}
  <article class="print">
    <header class="phead">${brandHtml(prefs)}<h1>Refinance pack</h1><p class="addr">${esc(P.p.address)}${P.p.postcode ? ', ' + esc(P.p.postcode) : ''}</p><p>Prepared ${dmy(today())}${prefs.preparer ? ' by ' + esc(prefs.preparer) : ''}</p></header>
    ${body}
    <footer class="pfoot">${footWho(prefs)}Refinance pack · ${esc(P.p.address)}</footer>
  </article>`;
  document.getElementById('doprint').onclick = async () => {
    await Promise.all([...document.querySelectorAll('.print img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    if (certGap.length && !confirm(`${certGap.length} certificate row${certGap.length === 1 ? ' is' : 's are'} empty (${andList(certGap)}). A valuer will see the blanks.\n\nSave the PDF anyway?`)) return;
    printPage(`${P.p.address} - Refinance pack`);
  };
}

// One A4 page for a lender or broker: the deal, the evidence for the value, the loan and what the rent does. No verdict and no tenant names. test/v46 measures that it fits
async function renderDealSum(P, prefs) {
  const A = actualsOf((await db.byProp('receipts', P.p.id).catch(() => [])).filter(x => !isWorksCost(x))), spentW = await worksSpent(P), c = dealCalc(P, prefs, spentW, A), { d, a, simple } = c, r = pfRow(P.p, c, 0), price = dealPrice(P.p), rf = P.p.refi || {}, dash = '—', clip = (s, n) => { s = String(s ?? '').trim(); return esc(s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s); };
  const GA = areaOf(P.rooms), gia = GA.v, epc = P.p.compliance?.epc || {}, rent = num(d.rent), letNow = isLetAt(P.p), real = a.loanBy === 'actual', cash = d.fund === 'cash' && !real, sums = x => x.map(([l, v, n]) => `<tr><td>${l}${n ? ` <small>${n}</small>` : ''}</td><td class="n">${gbp(v)}</td></tr>`).join(''), tot = (l, v) => `<tr class="tot"><th>${l}</th><th class="n">${v}</th></tr>`;
  const of = (st, ext) => P.photos.filter(x => x.stage === st && x.roomId && (!ext || P.rooms.find(y => y.id === x.roomId)?.type === 'external')).pop(), pic = of('after', 1) || of('before', 1) || of('viewing', 1) || of('after') || of('viewing');
  const comps = (P.p.comps || []).slice().sort((x, y) => String(y.date || '').localeCompare(String(x.date || ''))), sized = comps.filter(x => num(x.area)), avg = sized.length ? sized.reduce((t, x) => t + num(x.price) / num(x.area), 0) / sized.length : 0;
  const cover = num(d.stressCover) || 125, need = a.stress, fund = cash ? 'Cash. No loan.' : simple && real ? 'Buy-to-let mortgage, already in place.' : simple ? `Buy-to-let mortgage, ${price ? pc1(1 - a.refiLoan / price) : `${num(d.deposit)}%`} deposit.` : `Bridge of ${gbp(a.bridgeLoan)} (${num(d.bridgeLtv)}% of the price${a.worksLoan ? `, plus ${gbp(a.worksLoan)} towards the works` : ''}) at ${num(d.bridgeRate)}% a month for ${num(d.months)} months, then a buy-to-let mortgage.`;
  const gaps = [!price && !P.p.owned && 'the price', !c.hasGdv && 'the end value', !c.hasRent && 'the rent', (c.noWorks || c.worksBlank) && !P.p.owned && 'a works figure', !comps.length && 'comparable sales', !(prefs.company || prefs.preparer) && 'your name or company in Settings', !prefs.contact && 'your contact details in Settings'].filter(Boolean);
  const row = (l, v) => v ? `<tr><td>${l}</td><td>${v}</td></tr>` : '', cost = costRows(P, c), wLine = cost.L.find(x => x[0] === 'Works'), monthly = monthRows(c), back = a.leftIn < 0 ? `${gbp(-a.leftIn)} comes back` : gbp(a.leftIn);
  if (wLine) wLine[2] = `(${[c.gap && `includes ${gbp(c.gap)} your builder hasn't priced`, c.contractLow && `the builder's contract is ${gbp(c.contractLow)}`, `${gbp(spentW)} spent so far`].filter(Boolean).join('; ')})`; // the refinance pack shows what is spent: said here too, so the two can sit side by side
  const what = r.ready && c.hasRent && !real ? whatIfs(d, price, c.works) : [];
  $app.innerHTML = `<div class="noprint printbar"><a class="btn small" href="#/p/${P.p.id}/report">${ic('chevron-left', 's')} Back</a><button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button></div>
  ${gaps.length ? `<p class="noprint dsgaps callout a" id="dsgaps"><span><b>Before you send it, add:</b> ${gaps.join(', ').replace(/, ([^,]*)$/, ' and $1')}. This note doesn't print.</span></p>` : ''}
  <article class="print dsum">
    <header class="phead">${brandHtml(prefs)}<h1>Deal summary</h1><p class="addr">${clip(P.p.address, 90)}${P.p.postcode ? ', ' + clip(P.p.postcode, 12) : ''}</p><p>Prepared ${dmy(today())} for a lender or broker</p></header>
    <div class="dstop ${pic ? '' : 'nopic'}">${pic ? `<img ${hi(pic)} alt="">` : ''}<table class="wt"><tbody>
      ${row('Applicant', [prefs.company, prefs.preparer, prefs.contact].filter(Boolean).map(x => clip(x, 60)).join(' · '))}${row('Property', [roomCount(P) && clip(roomCount(P), 90), gia ? GA.all ? `${f1(gia)} m² (${Math.round(gia * 10.764)} ft²)` : GA.txt : ''].filter(Boolean).join(', '))}${row('Tenure', clip(P.p.tenure, 20))}${row('EPC', epc.rating ? 'Band ' + clip(epc.rating, 2) : '')}${row('Stage', `${{ viewing: 'Viewing', offer: 'Offer made', accepted: 'Offer accepted', bought: 'Bought', works: 'Works under way', let: 'Let', passed: 'Not going ahead' }[P.p.status] || ''}${P.p.completion ? `, completion ${dmy(P.p.completion)}` : ''}`)}</tbody></table></div>
    <div class="pstats"><div><b>${price ? gbp(price) : dash}</b>${{ asking: 'asking price', offer: 'offer made, not agreed', mine: 'price used here' }[priceIs(P.p)] || 'purchase price'}</div><div id="dsworks"><b>${gbp(c.works)}</b>${c.onBudget ? 'works budget' : { contract: "works, builder's price", manual: 'works, own figure', actual: 'works, spent and to come' }[c.d.worksSource] || 'works, with contingency'}</div><div><b>${r.value ? gbp(r.value) : dash}</b>${r.valueBy === 'Valuation' ? 'valuation' : r.valueBy === 'Price' ? 'value (at price)' : 'end value'}</div><div><b>${cash ? 'No loan' : r.loanOk ? gbp(a.refiLoan) : dash}</b>${cash ? 'cash purchase' : `${real ? 'mortgage in place' : 'loan wanted'}${r.hold ? `, ${pc1(r.ltv)} LTV` : ''}`}</div></div>
    <div class="dsgrid"><div><h2>Costs</h2>${price ? `<table class="wt"><tbody>${simple && a.refiLoan ? sums(withOdd([['Price', price], ...cost.L.slice(1).filter(x => !/^Rounding/.test(x[0]))], a.allIn)) + tot('Price, costs and works', gbp(a.allIn)) + sums(withOdd([['', Math.round(a.allIn)], ['Less the mortgage', -a.refiLoan]], a.leftIn).slice(1)) : sums(cost.L)}${tot(simple ? "Applicant's own cash" : cost.label, gbp(cost.total))}${simple ? '' : sums([['Own cash needed before the refinance', a.peak]])}</tbody></table>` : '<p class="small">No price yet.</p>'}
      <h2>Return</h2><table class="wt"><tbody><tr><td>${simple ? 'Money put in' : 'Money left in after refinance'}</td><td class="n">${r.ready ? back : dash}</td></tr><tr><td>Return on that money</td><td class="n">${r.roi === '' ? dash : typeof r.roi === 'number' ? r.roi.toFixed(1) + '%' : 'All money out'}</td></tr><tr><td>Yield on all-in cost</td><td class="n">${r.yld === '' ? dash : r.yld.toFixed(1) + '%'}</td></tr></tbody></table></div>
    <div><h2>Funding</h2><p class="dsline">${fund}</p><table class="wt"><tbody>${cash ? '' : `<tr><td>${real ? `Mortgage${rf.date ? ' from ' + dmy(rf.date) : ''}` : simple ? 'Mortgage' : 'Refinance loan'}</td><td class="n">${r.loanOk ? gbp(a.refiLoan) : dash}</td></tr>
      <tr><td>LTV on ${r.valueBy === 'Valuation' ? 'valuation' : r.valueBy === 'Price' ? 'price' : 'end value'}</td><td class="n">${r.hold ? pc1(r.ltv) : dash}</td></tr><tr><td>Rate, interest-only${rf.productEnd ? `, fixed to ${dmy(rf.productEnd)}` : ''}</td><td class="n">${num(d.refiRate)}%</td></tr>
      <tr id="dsstress"><td>Stress test: rent needed for ${cover}% cover at ${a.stressAt}%<br><small>${!rent || !r.loanOk ? 'Needs the rent and the loan' : rent + .5 >= need ? real || a.loanBy === 'ltv' ? 'Passes' : 'Passes: the rent sets the size of the loan' : `Short by ${gbp(need - rent)} a month`}</small></td><td class="n">${r.loanOk ? gbp(need) : dash}</td></tr>`}</tbody></table>
      <h2>Rent and profit</h2><table class="wt"><tbody>${r.netOk ? sums(monthly.L.map(([l, v], i) => [i ? l : letNow ? 'Rent a month, let now' : 'Rent a month, expected', v])) + tot('Profit a month, before tax', gbp(monthly.total)) : `<tr><td>Rent a month</td><td class="n">${rent ? gbp(rent) : dash}</td></tr>`}</tbody></table></div></div>
    ${P.p.rentEvidence ? `<p class="small"><b>Rent evidence:</b> ${clip(P.p.rentEvidence, 170)}</p>` : ''}
    <h2>Value and comparable sales</h2><p class="dsline"><b>${r.value ? gbp(r.value) : dash}</b> ${r.valueBy === 'Valuation' ? 'recorded valuation' : r.valueBy === 'Price' ? `${isOwned(P.p) ? 'the price paid' : 'the price above'}, with no uplift assumed` : "applicant's end value after the works"}${avg && gia && GA.all ? `. At the average below, ${f1(gia)} m² is about ${gbp(avg * gia)}` : ''}.</p>${comps.length ? `<table class="wt" id="dscomps"><thead><tr><th>Address</th><th>Sold</th><th class="n">Price</th><th class="n">Beds</th><th class="n">m²</th><th class="n">£/m²</th></tr></thead><tbody>${comps.slice(0, 4).map(x => `<tr><td>${clip(x.address, 60)}</td><td>${dmy(x.date)}</td><td class="n">${gbp(num(x.price))}</td><td class="n">${clip(x.beds, 3)}</td><td class="n">${num(x.area) ? f1(num(x.area)) : ''}</td><td class="n">${num(x.area) ? gbp(num(x.price) / num(x.area)) : ''}</td></tr>`).join('')}</tbody></table>${comps.length > 4 || avg ? `<p class="small">${[avg ? `Average ${gbp(avg)}/m²` : '', comps.length > 4 ? `${comps.length - 4} more in the refinance pack` : ''].filter(Boolean).join('. ')}.</p>` : ''}` : '<p class="small">No comparable sales recorded yet.</p>'}
    ${what.length ? `<p class="small" id="dswhat"><b>If things go wrong</b> (${simple ? 'put in' : 'left in'}, then profit a month): ${what.map(w => `${WHAT_SHORT[w.l] || w.l.toLowerCase()} ${w.a.leftIn < 0 ? `${gbp(-w.a.leftIn)} back` : gbp(w.a.leftIn)}, ${gbp(w.a.net / 12)}`).join('; ')}.</p>` : ''}
    <footer class="pfoot">${footWho(prefs)}Deal summary · ${clip(P.p.address, 60)}. The applicant's own figures. Profit is before tax.</footer>
  </article>`;
  document.getElementById('doprint').onclick = async () => {
    await Promise.all([...document.querySelectorAll('.print img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    printPage(`${P.p.address} - Deal summary`);
  };
}

// ---------- the locked check-in, and past tenancies ----------
// Locking puts a copy of the check-in in inv.lock: { at, date, rooms: [{ id, name, sizes, items }], photos: [{ id, caption, dates }] }. Nothing changes that
// copy afterwards, here or by a merge from another phone. Corrections go in inv.corr, each with its time, and are shown on top of it:
// { id, at, roomId, itemId, item, f: c | cl | n | item | date | sign, from, to, why }. Inventories locked before v44 have only lockedAt: theirs is worked out.
// lock.ten holds the tenancy details the inventory prints, as they were at the lock; changing one on Tenancy adds { f: 'ten', k, from, to }. A lock made before
// v48 has none, so it prints today's until one is changed: then what was there before the change is kept (tenAt says when).
const lockAt = inv => inv?.lock?.at || inv?.lockedAt || '';
const keepOf = (o, ks) => Object.fromEntries(ks.filter(k => o[k] !== undefined).map(k => [k, structuredClone(o[k])]));
const whoOf = prefs => keepOf(prefs, ['company', 'preparer', 'contact']); // whose name and contact details a report carries
const roomMeta = r => keepOf(r, ['id', 'name', 'type', 'floor', 'length', 'width', 'height', 'areaOverride']), photoMeta = p => keepOf(p, ['id', 'roomId', 'itemId', 'stage', 'prompt', 'caption', 'created', 'taken', 'takenSrc', 'markedFrom']);
const TEN_LOCK = { tenants: 'Tenant name', start: 'Tenancy start date', deposit: 'Deposit', scheme: 'Deposit scheme', depRef: 'Deposit reference', keysN: 'Number of keys handed over', keysWhat: 'Which keys' };
const tenKeep = P => keepOf(P.p.tenancy || {}, Object.keys(TEN_LOCK)), tenVal = (k, v) => !v ? '' : k === 'start' ? dmy(v) : k === 'deposit' ? gbp(num(v)) : String(v);
// prefs: the landlord or agent it is locked for. Left out where a copy is worked out for an old lock, which never held them
function mkLock(P, at, had = () => true, prefs) {
  const inv = P.p.inv;
  return { at, ...(prefs ? { address: P.p.address || '', postcode: P.p.postcode || '', who: whoOf(prefs) } : {}), ten: tenKeep(P), date: inv.date || '', rooms: P.rooms.filter(x => inv.rooms?.[x.id]).map(x => ({ ...roomMeta(x), items: structuredClone(inv.rooms[x.id]) })), photos: tenPhotos(P, 'after').filter(had).map(photoMeta), alarms: alarmList(P) };
}
const lockOf = P => !lockAt(P.p.inv) ? null : P.p.inv.lock || mkLock(P, P.p.inv.lockedAt, p => p.created <= P.p.inv.lockedAt);
const corrOf = inv => (inv?.corr || []).filter(x => x?.id).sort((a, b) => String(a.at).localeCompare(String(b.at)));
const tenCorr = (inv, k) => corrOf(inv).filter(x => x.f === 'ten' && (!k || x.k === k));
// a detail that is different now with no change listed: an older version of the app, or another phone. Said on the PDF rather than left out
const tenDrift = P => { const inv = P.p.inv, T = inv?.lock?.ten; return T ? Object.keys(TEN_LOCK).filter(k => String((tenCorr(inv, k).pop()?.to ?? T[k]) || '') !== String((P.p.tenancy || {})[k] || '')) : []; };
// Before a tenancy detail is changed on Tenancy: lists the change if the check-in is locked. Several saves from one go at a box (a date wheel,
// a name finished off) are one change. Returns whether the inventory has to be saved too
let tenEdit = null;
function tenChange(P, k, to) {
  const inv = P.p.inv, L = TEN_LOCK[k] && lockOf(P), from = String((P.p.tenancy || {})[k] ?? ''); if (!L || from === String(to)) return false;
  if (!inv.lock) inv.lock = structuredClone(L); // locked before v44: its own copy first
  if (!inv.lock.ten) Object.assign(inv.lock, { ten: tenKeep(P), tenAt: nowIso() });
  corrLog(P, 'ten', k, from, to); return true;
}
// one change listed in inv.corr. A second go at the same thing within two minutes finishes the first, and putting it back takes it off again
function corrLog(P, f, k, from, to) {
  const inv = P.p.inv, now = nowIso(), E = tenEdit, old = E && E.pid === P.p.id && E.k === k && Date.now() - E.t < 12e4 && corrOf(inv).filter(x => x.f === f && x.k === k).pop()?.id === E.id && inv.corr.find(x => x.id === E.id);
  if (old && String(old.from) === String(to)) { inv.corr = inv.corr.filter(x => x !== old); tenEdit = null; }
  else if (old) { Object.assign(old, { to, at: now }); E.t = Date.now(); }
  else { const id = uid(); inv.corr = [...(inv.corr || []), { id, at: now, f, k, from, to }]; tenEdit = { pid: P.p.id, k, id, t: Date.now() }; }
}
// The rest of what the check-in inventory prints: meter readings, serial numbers, where things are, the documents given and the certificate dates. A flat list, so
// two of them can be compared: m. a check-in reading and its date, l. a room and a place, s. serial and supply numbers, d. a document given, c. a certificate's date.
// lock.rec holds it as it was at the lock (v49 on); a later change adds { f: 'rec', k, from, to }. A lock with none prints today's until something is changed, as for
// the tenancy details (recAt says when). A renewed certificate isn't a correction, so c. is kept but never listed
const REC_DOCS = { info: 'Information Sheet (tenancy agreed before 1 May 2026)', statement: 'Written statement of tenancy terms', gsc: 'Gas safety certificate', eicr: 'Electrical installation condition report (EICR)', epc: 'Energy performance certificate (EPC)', h2r: 'How to Rent guide', pi: 'Deposit protection prescribed information', keys: 'Keys handed over and recorded', alarms: 'Smoke and CO alarms tested on day one' };
const REC_CERT = { gsc: 'gsc', eicr: 'eicr', epc: 'epc', h2r: 'h2r', statement: 'statement', pi: 'deposit' }, readKey = x => x ? `${x.reading}\n${x.date || ''}` : '';
function recNow(P) {
  const out = {}, put = (k, v) => { if (v) out[k] = v; }, docs = P.p.tenancy?.docs || {}, comp = P.p.compliance || {};
  for (const t of UTILITY_TYPES) { const u = P.utils.find(x => x.type === t.key); if (!u) continue;
    if (t.meter) { put('m.' + t.key, readKey(tenReadings(P, u).filter(x => x.label === 'Check-in').pop())); put('s.' + t.key, [u.serial, u.supplyNo].filter(Boolean).join(' · ')); }
    if (u.location || t.meter && u.roomId) put('l.' + t.key, `${u.roomId || ''}\n${u.location || ''}`); }
  for (const k of Object.keys(REC_DOCS)) put('d.' + k, docs[k] ? 'Yes' : ''); for (const k of Object.values(REC_CERT)) put('c.' + k, comp[k]?.date);
  return out;
}
const recCorr = (inv, k) => corrOf(inv).filter(x => x.f === 'rec' && (!k || x.k === k));
const recLabel = k => { const [a, b] = String(k).split('.'), u = UTILITY_TYPES.find(t => t.key === b)?.label || ''; return a === 'd' ? `${REC_DOCS[b] || 'Document'}: given` : { m: `${u}: check-in reading`, l: `${u}: where it is`, s: `${u}: serial or supply number` }[a] || 'Record'; };
// one of them in words, not escaped. The room is named as it was at the lock
function recVal(P, k, v) {
  if (!v) return k[0] === 'd' ? 'not ticked' : ''; const [a, b = ''] = String(v).split('\n');
  if (k[0] === 'm') return a + (b ? ` on ${dmy(b)}` : ''); if (k[0] !== 'l') return k[0] === 'd' ? 'ticked' : a;
  return [(P.p.inv?.lock?.rooms || []).find(r => r.id === a)?.name || P.rooms.find(r => r.id === a)?.name, b].filter(Boolean).join(': ');
}
const recDiff = (was, now) => [...new Set([...Object.keys(was), ...Object.keys(now)])].filter(k => k[0] !== 'c' && (was[k] || '') !== (now[k] || ''));
const recDrift = P => { const inv = P.p.inv, R = inv?.lock?.rec; if (!R) return []; const seen = { ...R }; for (const x of recCorr(inv)) seen[x.k] = x.to; return recDiff(seen, recNow(P)); };
// After any of it is changed; was: recNow from just before. Lists what is different if the check-in is locked. Returns whether the inventory has to be saved too
function recChange(P, was) {
  const inv = P.p.inv, L = lockOf(P), now = recNow(P), ks = L ? recDiff(was, now) : []; if (!ks.length) return false;
  if (!inv.lock) inv.lock = structuredClone(L);
  if (!inv.lock.rec) Object.assign(inv.lock, { rec: was, recAt: nowIso() });
  for (const k of ks) corrLog(P, 'rec', k, was[k] || '', now[k] || '');
  return true;
}
// A signed check-out keeps what it was signed for in inv.out.rec, until somebody taps Change the check-out: photos and readings, and from v52 the items, date, address
// and landlord too. Reports print from that copy. What inv.out holds can still move (a phone that hadn't heard of the signature), and is listed as changed after signing
const outSigned = P => !!P.p.inv?.out?.signs?.some(x => x?.id && !x.off);
// the quote or invoice photos behind the charges: held with the signed check-out like its own photos, so they can't be deleted afterwards (CTO v55 check F8)
const quotePhotos = (P, items) => { const ids = new Set(Object.values(items || {}).filter(o => num(o?.charge) > 0 && o?.claim?.photoId).map(o => o.claim.photoId)); return P.photos.filter(p => ids.has(p.id)); };
const outRec = (P, prefs) => ({ at: nowIso(), date: P.p.inv?.out?.date || '', items: structuredClone(P.p.inv?.out?.items || {}), keys: structuredClone(P.p.inv?.out?.keys || {}), ...(prefs ? { address: P.p.address || '', postcode: P.p.postcode || '', who: whoOf(prefs) } : {}), photos: [...tenPhotos(P, 'checkout'), ...quotePhotos(P, P.p.inv?.out?.items)].map(photoMeta), met: Object.fromEntries(P.utils.map(u => [u.type, ['Check-in', 'Check-out'].map(l => readKey(tenReadings(P, u).filter(x => x.label === l).pop()))]).filter(([, v]) => v.some(Boolean))) });
// the check-out as it counts: what was signed for while a signature stands, else as it is now. One signed before v52 kept no items, so it goes by today's
const outNow = P => { const o = P.p.inv?.out || {}, R = outSigned(P) && o.rec?.items ? o.rec : null; return { items: (R || o).items || {}, date: (R || o).date || '', keys: (R ? R.keys : o.keys) || {}, rec: R }; };
// What a check-out shouldn't be signed without (v54): photos in every room, a check-out reading on each meter, and the keys returned. Said, never refused
function outGaps(P) {
  const ph = tenPhotos(P, 'checkout'), noPh = lockRooms(P).filter(r => P.rooms.some(x => x.id === r.id) && !ph.some(p => p.roomId === r.id)).map(r => r.name);
  const meters = UTILITY_TYPES.filter(t => t.meter), have = meters.map(t => [t, P.utils.find(u => u.type === t.key)]).filter(([, u]) => u), noRd = have.filter(([, u]) => !tenReadings(P, u).some(x => x.label === 'Check-out')).map(([t]) => t.label), k = outNow(P).keys;
  return [noPh.length && `${noPh.length} room${noPh.length === 1 ? ' has' : 's have'} no check-out photos (${andList(noPh.slice(0, 4))}${noPh.length > 4 ? ' and more' : ''})`,
    !have.length ? 'no check-out meter readings' : noRd.length && `no check-out meter reading for ${andList(noRd.map(x => x.toLowerCase()))}`,
    !(String(k.n ?? '').trim() || String(k.what ?? '').trim()) && 'keys returned not recorded',
    (n => n.length && `${n.length} charge${n.length === 1 ? '' : 's'} with no reason given (${andList(n.slice(0, 4))}${n.length > 4 ? ' and more' : ''})`)(lockRooms(P).flatMap(r => r.items).filter(it => noWhy(outNow(P).items[it.id])).map(it => it.name)),
    (n => n.length && `${n.length} claim${n.length === 1 ? ' is' : 's are'} more than the worked figure for the item's age (${andList(n.slice(0, 4))}${n.length > 4 ? ' and more' : ''})`)(lockRooms(P).flatMap(r => r.items).filter(it => overApport(outNow(P).items[it.id])).map(it => it.name))].filter(Boolean);
}
const keysTxt = k => [String(k?.n ?? '').trim(), String(k?.what ?? '').trim()].filter(Boolean).join(': ');
const outDed = P => Object.values(outNow(P).items).reduce((t, o) => t + num(o?.charge), 0);
// ---------- deposit claims (v55): what each charge is for, why, and for a replaced item what is left of its life ----------
// o.claim = { cat, why, cost, age, life, photoId }; o.charge stays the figure claimed, so a check-out from before v55 reads as it did
const CLAIM_CATS = ['Cleaning', 'Damage', 'Missing item', 'Redecoration', 'Garden', 'Keys and locks', 'Rubbish removal', 'Rent owed', 'Other'];
const yrs = n => String(Math.round(n * 10) / 10);
const apport = c => { const cost = num(c?.cost), life = num(c?.life), age = num(c?.age); return cost > 0 && life > 0 ? Math.round(cost * Math.max(0, life - age) / life * 100) / 100 : null; };
const apportTxt = c => apport(c) == null ? '' : `${gbpp(num(c.cost))} × ${yrs(Math.max(0, num(c.life) - num(c.age)))}/${yrs(num(c.life))} years left = ${gbpp(apport(c))}`;
const noWhy = o => num(o?.charge) > 0 && !String(o?.claim?.why || '').trim();
// a claim typed over the figure its own workings give: the PDF would print both, which hands the tenant the argument (CTO v55 check F3)
const overApport = o => { const a = apport(o?.claim); return a != null && num(o?.charge) > a + .005; };
const overTxt = (amt, a) => `The claim (${gbpp(amt)}) is more than the worked figure for its age (${gbpp(a)}). The report prints both, so claim ${gbpp(a)}, or clear the cost new, age and life if they don't apply.`;
const claimTxt = o => !num(o?.charge) && !o?.claim ? '' : `${esc(o?.claim?.cat || 'Not given')}: ${String(o?.claim?.why || '').trim() ? esc(o.claim.why) : '<i>no reason given</i>'}${apportTxt(o?.claim) ? ` (${apportTxt(o.claim)})` : ''}`;
function claimSheet(P, it, roomId, o = {}) {
  return new Promise(res => {
    const c = o.claim || {}, rn = P.rooms.find(r => r.id === roomId)?.name || '';
    const m = modal(`<h3>Claim: ${esc(it.name)}</h3><p class="hint">${esc(rn)}. A reason, and for something replaced its age, show the tenant and the deposit scheme how the figure was reached.</p>
      <form class="form" id="claimf"><label>What for<select name="cat">${CLAIM_CATS.map(x => `<option ${(c.cat || '') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Reason<input name="why" maxlength="200" value="${esc(c.why || '')}" placeholder="e.g. burn on the carpet by the window, not there at check-in"></label>
      <p class="small muted">If it is being replaced, allow for its age: the tenant pays for the life it had left, not for a new one.</p>
      <div class="row3"><label>Cost new £<input name="cost" inputmode="decimal" value="${esc(c.cost ?? '')}"></label><label>Age (years)<input name="age" inputmode="decimal" value="${esc(c.age ?? '')}"></label><label>Expected life (years)<input name="life" inputmode="decimal" value="${esc(c.life ?? '')}" placeholder="e.g. 10"></label></div>
      <p class="hint" id="apport" role="status">${apportTxt(c)}</p>
      <label>Claim £<input name="amt" inputmode="decimal" value="${esc(o.charge ?? '')}"></label><p class="hint warn" id="claimover" role="status"${overApport(o) ? '' : ' hidden'}>${overApport(o) ? overTxt(num(o.charge), apport(c)) : ''}</p>
      <div class="btnrow"><button type="button" class="btn small" id="claimph">${ic('camera', 's')} Photo of the quote or invoice</button><small id="claimphn">${c.photoId ? 'Photo added' : ''}</small></div>
      <button class="btn primary block">Save the claim</button></form>`);
    const f = m.querySelector('#claimf'); let photoId = c.photoId || '', out = null;
    const over = () => { const v = Object.fromEntries(new FormData(f)), a = apport(v), amt = decNum(v.amt) || 0, w = m.querySelector('#claimover'), bad = a != null && amt > a + .005; w.hidden = !bad; w.textContent = bad ? overTxt(amt, a) : ''; };
    f.addEventListener('input', e => { if (e.target.name === 'amt') return over(); if (!['cost', 'age', 'life'].includes(e.target.name)) return; const v = Object.fromEntries(new FormData(f)), a = apport(v);
      m.querySelector('#apport').textContent = apportTxt(v); if (a != null) f.amt.value = a; over(); });
    m.querySelector('#claimph').onclick = async () => { const files = await pickPhotos(); if (!files.length) return; const id = uid();
      if (await savePhotoFiles(files.slice(0, 1), { id, propertyId: P.p.id, roomId, itemId: it.id, stage: 'quote', prompt: 'Quote or invoice', caption: it.name })) { photoId = id; m.querySelector('#claimphn').textContent = 'Photo added'; } };
    f.onsubmit = e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)), n = k => decNum(v[k]) || '';
      out = { charge: decNum(v.amt) || '', claim: { cat: v.cat, why: v.why.trim(), ...(n('cost') ? { cost: n('cost') } : {}), ...(v.age !== '' ? { age: decNum(v.age) || 0 } : {}), ...(n('life') ? { life: n('life') } : {}), ...(photoId ? { photoId } : {}) } }; m.close(); };
    m.addEventListener('close', () => res(out));
  });
}
const outTxt = o => [o?.c, o?.cl, o?.n].filter(Boolean).join(', ') + (num(o?.charge) ? `${o.c || o.cl || o.n ? ', ' : ''}charge ${gbpp(num(o.charge))}` : '');
// what differs between two copies of a check-out, a and b, as [area, item, a, b]
function outDiff(P, a, b) {
  const L = lockRooms(P), all = L.flatMap(r => r.items.map(it => [r.name, it.name, it.id])), known = new Set(all.map(x => x[2])), A = a.items || {}, B = b.items || {};
  for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) if (!known.has(id)) all.push(['', 'An item since removed', id]);
  return [...((a.date || '') !== (b.date || '') ? [['', 'Check-out date', dmy(a.date), dmy(b.date)]] : []), ...all.map(([r, n, id]) => [r, n, outTxt(A[id]), outTxt(B[id])]).filter(x => x[2] !== x[3])];
}
const outLater = P => { const R = outNow(P).rec; return R ? outDiff(P, R, P.p.inv.out) : []; };
const diffTable = (rows, a, b, id) => `<table class="wt"${id ? ` id="${id}"` : ''}><thead><tr><th>Area</th><th>What</th><th>${a}</th><th>${b}</th></tr></thead><tbody>${rows.map(([r, n, x, y]) => `<tr><td>${esc(r)}</td><td>${esc(n)}</td><td>${esc(x || 'blank')}</td><td>${esc(y || 'blank')}</td></tr>`).join('')}</tbody></table>`;
// The address and landlord a sealed record carries, and a note if the property or Settings say something else today
const sealed = (P, prefs, S) => S?.who ? { address: S.address || '', postcode: S.postcode || '', prefs: { ...prefs, company: '', preparer: '', contact: '', ...S.who } } : { address: P.p.address || '', postcode: P.p.postcode || '', prefs };
function sealNote(P, prefs, S, when) {
  if (!S?.who || P.past) return ''; const full = x => [x.address, x.postcode].filter(Boolean).join(', '), name = x => [x.company || x.preparer, x.contact].filter(Boolean).join(' · '), out = [];
  if (full(S) !== full(P.p)) out.push(`The address on the property now reads ${esc(full(P.p) || 'blank')}.`);
  if (name(S.who) !== name(prefs)) out.push(`The landlord or agent now reads ${esc(name(prefs) || 'blank')}.`);
  return out.length ? `<p class="small sealnote">${out.join(' ')} This record keeps what it held when it was ${when}.</p>` : '';
}
const SIGNED_OUT = 'The check-out has been signed. To change it, open the Inventory, then Check-out, and tap Change the check-out.';
const outDone = o => !!o && !!(o.c || o.cl || o.n || num(o.charge));
const blankTxt = (n, of, what) => n ? `${n} of ${of} item${of === 1 ? '' : 's'} ${n === 1 ? 'has' : 'have'} ${what}` : '';
const inBlank = L => { const all = (L?.rooms || []).flatMap(r => r.items || []); return blankTxt(all.filter(x => !invRecorded(x)).length, all.length, 'nothing recorded at check-in'); };
const outBlank = P => { const O = outNow(P).items, all = lockRooms(P).flatMap(r => r.items); return blankTxt(all.filter(x => !outDone(O[x.id])).length, all.length, 'no condition recorded at check-out'); };
// a locked room's items with the corrections made, then any items added since
function nowItems(inv, room) {
  const C = corrOf(inv), list = [...(room.items || []), ...C.filter(x => x.f === 'item' && x.roomId === room.id).map(x => ({ id: x.itemId, name: x.to }))].map(x => ({ ...x }));
  for (const x of C) if (['c', 'cl', 'n'].includes(x.f)) { const it = list.find(y => y.id === x.itemId); if (it) { it[x.f] = x.to; it.fixed = x.at; } }
  return list;
}
const nowDate = (inv, L) => corrOf(inv).filter(x => x.f === 'date').pop()?.to ?? (L || inv).date;
// The last tenancy's photos and readings stay out of the next one. invFrom: when the last one was ended here; readings are marked past.
// For one ended before v44 all there is to go on is its end date: that day's check-out was still theirs.
const oldEnd = P => pastTen(P).filter(x => !x.snap).map(x => x.endedAt || '').sort().pop() || '';
const sinceOld = (P, day, isOut) => { const e = oldEnd(P); return !e || day > e || day === e && !isOut; };
const tenPhotos = (P, stage) => P.photos.filter(p => p.stage === stage && p.roomId && !(stage === 'after' && p.defectId) && p.created > (P.p.invFrom || '') && sinceOld(P, p.created.slice(0, 10), stage === 'checkout'));
const tenReadings = (P, u) => (u.readings || []).filter(x => !x.past && sinceOld(P, x.date || '', x.label === 'Check-out'));
const lateOf = (P, L) => { const had = new Set(L.photos.map(x => x.id)); return tenPhotos(P, 'after').filter(p => !had.has(p.id)); };
// Why a photo can't be deleted or relabelled: it belongs to a locked check-in, or to a past tenancy's record. '' = it can
function photoHeld(P, id) {
  if (lockOf(P)?.photos.some(x => x.id === id)) return 'the locked check-in record';
  if (outSigned(P) && (P.p.inv.out.rec?.photos || tenPhotos(P, 'checkout')).some(x => x.id === id)) return 'the signed check-out';
  if (heldPhoto({ inv: P.p.inv }, id)) return 'a check-in or check-out record from another phone';
  const t = pastTen(P).find(x => [...(x.snap?.photos || []), ...(x.inv?.lock?.photos || [])].some(y => y.id === id));
  return t ? `the record of a past tenancy (${t.tenants || 'tenant'}, ended ${dmy(t.endedAt)})` : '';
}
const heldNow = async (pid, id) => { const F = await loadProp(pid); return F ? photoHeld(F, id) : ''; }; // the screen may be older than the lock
// Everything a past tenancy's papers print that isn't in the tenancy or the inventory. It lives in pastTen, so it goes with Delete record
function tenSnap(P, prefs) {
  const L = lockOf(P), had = [...(L ? L.photos : []), ...(outSigned(P) && P.p.inv.out.rec?.photos || [])], ids = new Set(had.map(x => x.id));
  return { address: P.p.address || '', postcode: P.p.postcode || '', who: whoOf(prefs), rooms: P.rooms.map(roomMeta),
    photos: [...had, ...[...tenPhotos(P, 'after'), ...tenPhotos(P, 'checkout')].filter(p => !ids.has(p.id)).map(photoMeta)],
    utils: P.utils.map(u => ({ ...keepOf(u, ['id', 'type', 'roomId', 'location', 'serial', 'supplyNo']), readings: structuredClone(tenReadings(P, u)) })),
    compliance: Object.fromEntries(Object.entries(P.p.compliance || {}).filter(([, v]) => v?.date).map(([k, v]) => [k, { date: v.date }])) };
}
const hasInv = x => !!lockAt(x.inv) || Object.values(x.inv?.rooms || {}).some(l => l.some(invRecorded));
const hasOut = x => !!lockAt(x.inv) && !!(x.inv.out?.date || Object.keys(x.inv.out?.items || {}).length || x.inv.out?.signs?.length || x.snap?.photos?.some(p => p.stage === 'checkout'));
// The property as it was for a past tenancy, for the same print views. Ended before v44: the items are there, the photos and readings weren't kept
function pastP(P, x) {
  const s = x.snap, live = new Map(P.photos.map(p => [p.id, p])), inv = x.inv || {}, gone = s ? [] : Object.keys(inv.rooms || {}).filter(id => !P.rooms.some(r => r.id === id)).map(id => ({ id, name: 'Room since deleted' }));
  return { past: x, works: [], rooms: s?.rooms || [...P.rooms, ...gone], utils: s?.utils || [], photos: (s?.photos || inv.lock?.photos || []).map(m => ({ blob: live.get(m.id)?.blob, thumb: live.get(m.id)?.thumb, ...m })),
    p: { id: P.p.id, address: s?.address ?? P.p.address, postcode: s?.postcode ?? P.p.postcode, tenancy: x, inv, compliance: s?.compliance || {} } };
}
// ---------- signatures made on the phone ----------
// { id, role: tenant | landlord, name, at, img }. Check-in: in inv.lock.signs, so they sit in the locked copy and always belong to entries that can't change under them; signing
// again is a correction (f: 'sign', signId, img). Check-out: in inv.out.signs, with ded (the deductions then). A change to the check-out afterwards sets off (when) on
// them, and it has to be signed again. They go wherever inv goes: the past tenancy and its Delete record, and out of a deleted property's cloud copy (noPeople)
const oldSigns = out => { const l = (out?.signs || []).filter(x => x?.off); return l.length ? `<div id="oldsigns"><h3>Signed earlier, before the check-out was changed</h3><table class="wt sign"><tbody>${l.map(x => `<tr><td>${SIGN_ROLE[x.role] || 'Signed'}<br><small>${esc(x.name)}</small></td><td>${signImg(x)}</td><td>${dmyt(x.at)}<br><small>changed ${dmyt(x.off)}, deductions were ${gbp(num(x.ded))}</small></td></tr>`).join('')}</tbody></table></div>` : ''; };
const SIGN_ROLE = { tenant: 'Tenant', landlord: 'For the landlord' }, SIGN_MAX = 16000;
const SIGN_SAY = { agree: 'I agree to these deductions', seen: 'I have seen this report but do not agree' }; // what a tenant chose when signing the check-out (v55)
const signsOf = o => (o?.signs || []).filter(x => x?.id && !x.off).sort((a, b) => String(a.at).localeCompare(String(b.at)));
const signImg = x => typeof x?.img === 'string' && x.img.length <= SIGN_MAX * 2 && /^data:image\/png;base64,[\w+/=]+$/.test(x.img) ? `<img class="signimg" src="${x.img}" alt="Signature of ${esc(x.name)}">` : '';
// the boxes on the PDFs: what was signed on the phone, then an empty one for each still to sign by hand
function signTable(signs, tenants, again = []) {
  const row = x => { const re = again.filter(c => c.signId === x.id).pop(); return `<tr class="signed"><td>${SIGN_ROLE[x.role] || 'Signed'}<br><small>${esc(x.name)}</small></td><td>${signImg(x)}</td><td>Date</td><td>${dmyt(x.at)}<br><small>signed on the phone${re ? `, and again ${dmy(re.at)}: see the addendum` : ''}</small></td></tr>`; };
  const box = l => `<tr><td>${l}</td><td class="blank"></td><td>Date</td><td class="blank"></td></tr>`, T = signs.filter(x => x.role !== 'landlord'), W = signs.filter(x => x.role === 'landlord');
  return `<table class="wt sign"><tbody>${T.map(row).join('')}${box('Tenant').repeat(Math.max(0, tenants - T.length))}${W.length ? W.map(row).join('') : box('For the landlord')}</tbody></table>`;
}
// The pad. Dark ink on white paper in either theme; kept as strokes, so it is drawn again at the size it is stored at. Resolves to { name, img, why }, or null
function signPad({ role, name = '', what, again, choice, read }) {
  return new Promise(res => {
    const m = modal(`<h3>${role === 'landlord' ? 'Landlord or agent signs' : 'Tenant signs'}</h3><p class="hint">${what}</p>${read ? `<button type="button" class="btn small" id="signread">${ic('file-text', 's')} Read it first</button>` : ''}
      <form class="form" id="signf">${choice ? `<fieldset class="signsay"><legend>The tenant can say (optional, printed beside the signature)</legend>${Object.entries(SIGN_SAY).map(([k, l]) => `<label class="tick"><input type="radio" name="say" value="${k}"> ${l}</label>`).join('')}</fieldset>` : ''}<label>Full name of the person signing<input name="name" value="${esc(name)}" autocomplete="off" required maxlength="80"></label>
      <div class="signpad"><canvas aria-label="Sign here with a finger, a stylus or the mouse"></canvas><span aria-hidden="true">Sign above the line</span></div>
      ${again ? '<label>Why it is being signed again (optional)<input name="why" autocomplete="off" maxlength="200"></label>' : ''}
      <p class="bad small" id="signerr" role="alert"></p><div class="btnrow grow"><button type="button" class="btn" id="signclear">Clear</button><button class="btn primary">Save signature</button></div></form>
      <p class="hint">Today's date and the time are saved with it.</p>`);
    const cv = m.querySelector('canvas'), ctx = cv.getContext('2d'), say = t => { m.querySelector('#signerr').textContent = t; }; let S = [], line = null, out = null;
    const draw = (c, at, w) => { c.strokeStyle = c.fillStyle = '#10231f'; c.lineWidth = w; c.lineCap = c.lineJoin = 'round';
      for (const s of S) { const p = s.map(at); c.beginPath(); if (p.length === 1) { c.arc(p[0][0], p[0][1], w * .7, 0, 7); c.fill(); continue; } c.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(...p[p.length - 1]); c.stroke(); } };
    const paint = () => { const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h); draw(ctx, p => p, 2.4); };
    const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.onpointerdown = e => { if (line || e.button > 0) return; e.preventDefault(); document.activeElement?.blur?.(); try { cv.setPointerCapture(e.pointerId); } catch { /* already lifted */ } line = { id: e.pointerId, s: [pt(e)] }; S.push(line.s); say(''); paint(); };
    cv.onpointermove = e => { if (line?.id !== e.pointerId) return; for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = pt(x), q = line.s[line.s.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.2) line.s.push(p); } paint(); };
    cv.onpointerup = cv.onpointercancel = e => { if (line?.id === e.pointerId) line = null; };
    addEventListener('resize', paint); m.addEventListener('close', () => { removeEventListener('resize', paint); res(out); }); requestAnimationFrame(paint);
    if (read) m.querySelector('#signread').onclick = () => modal(`<h3>What is being signed</h3><p class="hint">As it stands. Nothing here can be changed from this screen.</p>${read()}`, true);
    m.querySelector('#signclear').onclick = () => { S = []; line = null; say(''); paint(); };
    // cropped to the ink and drawn small on a clear background, smaller still if it is a dense scribble
    const png = () => { const all = S.flat(), x0 = Math.min(...all.map(p => p[0])), y0 = Math.min(...all.map(p => p[1])), w = Math.max(...all.map(p => p[0])) - x0, h = Math.max(...all.map(p => p[1])) - y0;
      for (let W = 360; ; W *= .75) { const k = Math.min(W / (w || 1), W / 3 / (h || 1), 2), c = document.createElement('canvas'); c.width = Math.ceil(w * k) + 12; c.height = Math.ceil(h * k) + 12; draw(c.getContext('2d'), p => [(p[0] - x0) * k + 6, (p[1] - y0) * k + 6], Math.max(1.6, 2.4 * Math.min(k, 1))); const u = c.toDataURL('image/png'); if (u.length <= SIGN_MAX || W < 90) return u; } };
    m.querySelector('#signf').onsubmit = e => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target)), who = fd.name.trim(), len = S.reduce((t, s) => t + s.reduce((d, p, i) => i ? d + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : d, 0), 0);
      if (!who) return say('Type the name of the person signing.'); if (len < 30) return say('Sign in the box first.');
      out = { name: who, img: png(), why: (fd.why || '').trim(), ...(fd.say ? { say: fd.say } : {}) }; m.close(); };
  });
}
// "Read it first" on the pad: the locked check-in, or the check-out as it would be signed, room by room
function readFirst(P, isOut) {
  const O = outNow(P).items, L = lockOf(P);
  return `<p class="small">Check-in locked ${dmyt(L?.at)}${isOut ? ` · proposed deductions ${gbpp(outDed(P))}` : ''}</p>${lockRooms(P).map(r => `<h4>${esc(r.name)}</h4><div class="tablewrap"><table class="wt readfirst"><thead><tr><th>Item</th><th>Check-in</th>${isOut ? '<th>Check-out</th><th class="n">Charge</th>' : ''}</tr></thead><tbody>${r.items.map(it => { const o = O[it.id];
    return `<tr><td>${esc(it.name)}</td><td>${esc([it.c, it.cl, it.n].filter(Boolean).join(', ') || 'not recorded')}</td>${isOut ? `<td>${esc(outDone(o) ? [o.c, o.cl, o.n].filter(Boolean).join(', ') : 'not checked')}${num(o?.charge) ? `<br><small>${claimTxt(o)}</small>` : ''}</td><td class="n">${num(o?.charge) ? gbpp(num(o.charge)) : ''}</td>` : ''}</tr>`; }).join('')}</tbody></table></div>`).join('')}`;
}
const pastNote = P => !P.past ? '' : `<p class="small" id="pastnote"><b>Past tenancy, ended ${dmy(P.past.endedAt)}.</b> ${P.past.snap ? 'Printed from the record kept when it was ended.' : 'It was ended before version 44 of the app, so its photographs, meter readings and certificate dates were not kept with it. The items are as recorded.'}</p>`;
const invBack = P => `<a class="btn small" href="#/p/${P.p.id}/${P.past ? 'let' : /\/inventory$/.test(cameFrom) ? 'inventory' : 'report'}">${ic('chevron-left', 's')} Back</a>`;

// The same check-in locked on a second phone before the two had synced. The one that stands is printed in full; this says what the other held that differs
function altHtml(P, L, x) {
  const map = l => new Map((l.rooms || []).flatMap(r => (r.items || []).map(it => [it.id, { r: r.name, n: it.name, t: [it.c, it.cl, it.n].filter(Boolean).join(', ') }]))), A = map(L), B = map(x), S = signsOf(x);
  const rows = [...new Set([...A.keys(), ...B.keys()])].map(id => { const a = A.get(id), b = B.get(id); return [(a || b).r, (a || b).n, a?.t || '', b?.t || '']; }).filter(r => r[2] !== r[3]); if ((L.date || '') !== (x.date || '')) rows.unshift(['', 'Check-in date', dmy(L.date), dmy(x.date)]);
  return `<h3>Also locked on another phone</h3><p class="small" data-alt="${esc(x.at)}">A second phone locked this check-in on ${dmyt(x.at)}, before the two had synced. The record above is the one that stands. The other is kept, with ${(x.photos || []).length} photo${(x.photos || []).length === 1 ? '' : 's'}${rows.length ? '. Where it differs:' : ', and holds the same entries.'}</p>${rows.length ? diffTable(rows, 'This record', 'The other') : ''}${S.length ? `<table class="wt sign"><tbody>${S.map(s => `<tr><td>${SIGN_ROLE[s.role] || 'Signed'}<br><small>${esc(s.name)}</small></td><td>${signImg(s)}</td><td>signed the other one ${dmyt(s.at)}</td></tr>`).join('')}</tbody></table>` : ''}`;
}
async function renderInventory(P, prefs) {
  const comp = P.p.compliance || {}, inv = P.p.inv || {}, tn = P.p.tenancy || {}, docs = tn.docs || {}, L = lockOf(P), at = lockAt(inv), T = L?.ten || tn, drift = L ? tenDrift(P) : [], R = L?.rec || recNow(P), rdrift = L ? recDrift(P) : [], S = sealed(P, prefs, L), again = sealNote(P, prefs, L, 'locked'), alts = (inv.lockAlt || []).filter(x => x?.at); prefs = S.prefs;
  const rooms = L ? L.rooms : P.rooms.map(r => ({ ...r, items: inv.rooms?.[r.id] || invEls(r).map(n => ({ name: n })) })), roomName = id => (rooms.find(r => r.id === id) || P.rooms.find(r => r.id === id))?.name || '';
  const live = new Map(P.photos.map(p => [p.id, p])), shots = L ? L.photos.map(m => ({ ...live.get(m.id), ...m })) : tenPhotos(P, 'after').filter(p => rooms.some(r => r.id === p.roomId)), late = L ? lateOf(P, L) : [], C = L ? corrOf(inv) : [], CX = C.filter(x => x.f !== 'tc'), TC = C.filter(x => x.f === 'tc');
  const invDate = (L || inv).date, dateTxt = invDate ? dmy(invDate) : P.past ? 'date not recorded' : dmy(today());
  const recSince = k => C.filter(x => x.f === 'rec' && x.k === k).map(x => `<br><small>Changed ${dmy(x.at)}: ${esc(recVal(P, k, x.to) || 'blank')}</small>`).join('');
  const given = (k, l, date = '') => { const at = R['d.' + k] ? docAt(T.docsAt ? T : tn, k) : null; return `<tr data-given="${k}"><td>${l}</td><td>${at?.date ? `${dmy(at.date)}${date ? `<br><small>certificate ${date}</small>` : ''}` : date}</td><td class="${R['d.' + k] || recSince('d.' + k) ? '' : 'blank'}">${R['d.' + k] ? `Yes${at?.how ? `, by ${esc(at.how)}` : ''}` : ''}${recSince('d.' + k)}</td></tr>`; }; // what isn't ticked stays blank, to fill in by hand
  // a locked entry prints as it was locked, with what it was corrected to under it
  const cell = (it, f) => `<td>${esc(it[f] || '')}${C.filter(x => x.itemId === it.id && x.f === f).map(x => `<br><small>Corrected ${dmy(x.at)}: ${esc(x.to || 'blank')}</small>`).join('')}</td>`;
  const since = (...ks) => C.filter(x => x.f === 'ten' && ks.includes(x.k)).map(x => `<br><small>Changed ${dmy(x.at)}: ${ks.length > 1 ? `${TEN_LOCK[x.k].toLowerCase()} ` : ''}${esc(tenVal(x.k, x.to) || 'blank')}</small>`).join('');
  const meters = UTILITY_TYPES.filter(t => t.meter);
  const body = `
  ${pastNote(P)}
  <p class="small">This inventory and schedule of condition records the property at the start of the tenancy. Please check it, note anything you disagree with in the comments column, and sign the agreement within 7 days of moving in. Unless noted, items are clean and in good working order. Photographs form part of this record. A date marked “taken” comes from the photo file; any other is the date the photo was added.</p>
  <p class="small"><b>Condition terms:</b> New: unused. Good: clean, no marks or damage. Fair: minor marks or wear. Poor: worn, damaged or needs attention.</p>
  <div class="pstats"><div><b>${dateTxt}</b>check-in${at ? `<br><small>record locked ${dmy(at)}</small>` : ''}</div><div><b>${rooms.length}</b>areas</div><div><b>${shots.length}</b>photos at check-in${late.length ? `<br><small>${late.length} added since</small>` : ''}</div></div>
  ${CX.length ? `<p class="small"><b>${CX.length} correction${CX.length === 1 ? ' has' : 's have'} been made since the record was locked.</b> Each is shown under the entry it corrects and listed in the addendum.</p>` : ''}${TC.length ? `<p class="small" id="tcnote">The tenant has commented ${TC.length === 1 ? 'once' : TC.length + ' times'}: see the addendum.</p>` : ''}
  ${inv.sent?.date ? `<p class="small" id="sentnote">Sent to the tenant on <b>${dmy(inv.sent.date)}</b>${inv.sent.how ? ` by ${({ email: 'email', hand: 'hand', post: 'post' })[inv.sent.how] || esc(inv.sent.how)}` : ''}.</p>` : ''}
  ${at ? `<p class="small" id="invfroz">The ${L.who ? 'address, landlord, ' : ''}tenancy details, check-in date, items and photographs${L.rec && !L.recAt ? ', meter readings and documents given' : ''} are as they were when the record was locked.${L.rec ? L.recAt ? ` Meter readings and the documents given are as they stood on ${dmy(L.recAt)}: see the addendum.` : '' : ' It was locked by an earlier version of the app, so meter readings and the documents given print as they are now.'}</p>` : ''}
  <h2>Tenancy</h2><table class="wt inv" id="invten"><tbody><tr><td>Tenant(s)</td><td class="${T.tenants ? '' : 'blank'}">${esc(T.tenants || '')}${since('tenants')}</td></tr><tr><td>Tenancy start date</td><td class="${T.start ? '' : 'blank'}">${dmy(T.start)}${since('start')}</td></tr>${T.deposit || since('deposit', 'scheme', 'depRef') ? `<tr><td>Deposit</td><td>${T.deposit ? gbp(num(T.deposit)) : ''}${T.scheme ? ' protected with ' + esc(T.scheme) : ''}${T.depRef ? ', ref ' + esc(T.depRef) : ''}${since('deposit', 'scheme', 'depRef')}</td></tr>` : ''}${(w => `<tr><td>Landlord / agent</td><td class="${w ? '' : 'blank'}">${w}</td></tr>`)([prefs.company || prefs.preparer, prefs.contact].filter(Boolean).map(esc).join(' · '))}</tbody></table>
  <h2>Meter readings at check-in</h2>
  <table class="wt"><thead><tr><th>Meter</th><th>Location</th><th>Serial</th><th>Reading</th><th>Date</th></tr></thead><tbody>
  ${meters.map(t => { const v = p => recVal(P, p + '.' + t.key, R[p + '.' + t.key]), [rd, day] = String(R['m.' + t.key] || '').split('\n'), s = p => recSince(p + '.' + t.key);
    return `<tr data-met="${t.key}"><td>${t.label}</td><td>${esc(v('l'))}${s('l')}</td><td>${esc(v('s'))}${s('s')}</td><td class="${rd || s('m') ? '' : 'blank'}">${esc(rd)}${s('m')}</td><td class="${rd || s('m') ? '' : 'blank'}">${dmy(day)}</td></tr>`; }).join('')}</tbody></table>
  <h2>Where things are</h2><table class="wt"><tbody>${UTILITY_TYPES.filter(t => !t.meter).map(t => { const k = 'l.' + t.key; return R[k] || recSince(k) ? `<tr><td>${t.label}</td><td>${esc(recVal(P, k, R[k]))}${recSince(k)}</td></tr>` : ''; }).join('')}</tbody></table>
  <h2>Keys and fobs handed over</h2><table class="wt"><thead><tr><th>Key</th><th>Number</th></tr></thead><tbody>${T.keysN || T.keysWhat || since('keysN', 'keysWhat') ? `<tr id="invkeys"><td>Keys handed over</td><td>${esc([T.keysN, T.keysWhat].filter(Boolean).join(': '))}${since('keysN', 'keysWhat')}</td></tr>` : ''}${R['d.keys'] || recSince('d.keys') ? `<tr><td>${REC_DOCS.keys}</td><td>${R['d.keys'] || ''}${recSince('d.keys')}</td></tr>` : ''}${T.keysN || T.keysWhat ? '' : ['Front door', 'Back door', 'Window keys', 'Other'].map(k => `<tr><td>${k}</td><td class="blank"></td></tr>`).join('')}</tbody></table>
  <h2>Safety and documents given to the tenant</h2><table class="wt"><thead><tr><th>Item</th><th>Date</th><th>Given</th></tr></thead><tbody>
  ${['statement', 'gsc', 'eicr', 'epc', ...(T.start && T.start < RRA_START || R['d.h2r'] ? ['h2r'] : []), ...(T.start && T.start < RRA_START || R['d.info'] ? ['info'] : []), 'pi'].map(k => given(k, k === 'statement' && !(T.start && T.start < RRA_START) ? 'Written information about the tenancy' : REC_DOCS[k], dmy(R['c.' + REC_CERT[k]]))).join('')}
  ${R['d.alarms'] || recSince('d.alarms') ? given('alarms', REC_DOCS.alarms) : given('', 'Smoke alarms tested and working at check-in') + given('', 'CO alarm tested and working at check-in')}</tbody></table>
  ${(AL => AL.length ? `<h2>Smoke, heat and CO alarms</h2><table class="wt" id="invalarms"><thead><tr><th>Alarm</th><th>Where</th><th>Expiry</th><th>Tested working on</th></tr></thead><tbody>${AL.map(a => `<tr data-alarm="${esc(a.id)}"><td>${alarmType(a.type)}</td><td>${esc(a.place)}</td><td class="${a.expiry ? '' : 'blank'}">${a.expiry ? dmy(a.expiry) : ''}${alarmExpired(a, invDate || today()) ? ' <b class="bad">Expired</b>' : ''}</td><td class="${a.tested ? '' : 'blank'}">${a.tested ? dmy(a.tested) : ''}</td></tr>`).join('')}</tbody></table>` : '')(L?.alarms || (L ? [] : alarmList(P)))}
  ${rooms.map(r => {
    const use = withoutMarkedOriginals(shots.filter(p => p.roomId === r.id)), d = dims(r);
    return `<section class="pb inv-room"><h2>${esc(r.name)} <small>${d.has ? sizeTxt(d) : ''}</small></h2>
    <table class="wt inv"><thead><tr><th>Item</th><th>Condition</th><th>Cleanliness</th><th>Notes</th><th>Tenant comments</th></tr></thead><tbody>
    ${r.items.map(x => `<tr><td>${esc(x.name)}</td>${cell(x, 'c')}${cell(x, 'cl')}${cell(x, 'n')}<td class="blank"></td></tr>`).join('')}
    <tr><td>Other</td><td></td><td></td><td></td><td class="blank"></td></tr></tbody></table>
    ${use.length ? `<div class="pgrid">${(L ? use : use.slice(0, 12)).map(photoFig).join('')}</div>` : `<p class="small">${P.past && !P.past.snap && !L?.photos.length ? 'Photographs not kept.' : 'No photographs for this area.'}</p>`}</section>`; }).join('')}
  <section class="pb"><h2>Agreement</h2><p class="small">We agree that this inventory is a fair record of the property and its contents at the start of the tenancy, subject to any comments noted above.</p>
  ${L && inBlank(L) ? `<p class="small" id="invblank"><b>${inBlank(L)}.</b></p>` : ''}${signTable(signsOf(L), 2, C.filter(x => x.f === 'sign'))}</section>
  ${C.length || late.length || drift.length || rdrift.length || again || alts.length ? `<section class="pb" id="invadd"><h2>Addendum: added after the record was locked</h2><p class="small">The record above is as it was locked on ${dmyt(at)}. What follows was added afterwards and was not part of it.</p>
  ${CX.length ? `<h3>Corrections</h3><table class="wt" id="invcorr"><thead><tr><th>Made on</th><th>Area</th><th>What</th><th>Was</th><th>Now</th>${CX.some(x => x.why) ? '<th>Why</th>' : ''}</tr></thead><tbody>${CX.map(x => `<tr><td>${dmyt(x.at)}</td><td>${esc(roomName(x.roomId))}</td>${corrCells(x, P)}${CX.some(y => y.why) ? `<td>${esc(x.why || '')}</td>` : ''}</tr>`).join('')}</tbody></table>` : ''}
  ${TC.length ? `<h3>The tenant's comments</h3><table class="wt" id="invtc"><thead><tr><th>Made on</th><th>Area</th><th>Comment</th></tr></thead><tbody>${TC.map(x => `<tr><td>${dmyt(x.at)}</td><td>${esc(roomName(x.roomId))}</td><td>${esc(x.to || '')}</td></tr>`).join('')}</tbody></table>` : ''}
  ${L?.tenAt ? `<p class="small">The record was locked by an earlier version of the app, which did not keep a copy of the tenancy details. They are shown as they stood on ${dmy(L.tenAt)}, before the first change listed here.</p>` : ''}
  ${L?.recAt ? `<p class="small">Nor did it keep a copy of the meter readings and the documents given. They are shown as they stood on ${dmy(L.recAt)}, before the first change to them listed here.</p>` : ''}
  ${rdrift.map(k => `<p class="small" data-drift="${esc(k)}">${esc(recLabel(k))} now reads ${esc(recVal(P, k, recNow(P)[k]) || 'blank')}. The date of that change was not recorded.</p>`).join('')}
  ${drift.map(k => `<p class="small" data-drift="${k}">${TEN_LOCK[k]} now reads ${esc(tenVal(k, tn[k]) || 'blank')}. The date of that change was not recorded.</p>`).join('')}
  ${again}${alts.map(x => altHtml(P, L, x)).join('')}
  ${late.length ? `<h3>Photographs added after check-in</h3><div class="pgrid" id="invlate">${withoutMarkedOriginals(late).map(p => photoFig({ ...p, late: p.created > at || p.lateIn ? `added after check-in, ${dmy(p.lateIn ? photoDay(p) : p.created)}` : 'not in the record when it was locked', caption: [roomName(p.roomId), p.caption || p.prompt].filter(Boolean).join(': ') })).join('')}</div>` : ''}</section>` : ''}`;
  $app.innerHTML = `<div class="noprint printbar">${invBack(P)}<button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button></div>
  <article class="print">
    <header class="phead">${brandHtml(prefs)}<h1>Inventory and schedule of condition</h1><p class="addr">${esc(S.address)}${S.postcode ? ', ' + esc(S.postcode) : ''}</p><p>Check-in ${dateTxt}</p></header>
    ${body}
    <footer class="pfoot">${footWho(prefs)}Inventory · ${esc(S.address)}</footer>
  </article>`;
  document.getElementById('doprint').onclick = async () => {
    await Promise.all([...document.querySelectorAll('.print img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    await printPage(`${S.address} - Inventory`);
    // v55: sending it is what starts the tenant's time to comment, so it is asked once, straight after sharing
    if (L && !P.past && !inv.sent?.date) toast('Did this go to the tenant?', { label: 'Sent today', fn: async () => { const F = await loadProp(P.p.id); if (!F?.p.inv) return;
      F.p.inv.sent = { date: today(), how: 'email' }; await saveProp(F, ['inv']); toast('Sent today by email: change the date or how on the Inventory'); render(); } }, undefined, 8000);
  };
}

// One defect on a page, to send to the landlord
async function renderRepair(P, prefs, id) {
  const d = (P.p.defects || []).find(x => x.id === id); if (!d) { location.replace(`#/p/${P.p.id}/defects`); return; }
  const rb = Object.fromEntries(P.rooms.map(r => [r.id, r])), cost = w => lineCost(w, rb[w.roomId]), ws = defectWorks(P, d), ph = P.photos.find(p => p.id === d.photoId), un = ws.filter(w => !cost(w)).length;
  $app.innerHTML = `<div class="noprint printbar"><a class="btn small" href="#/p/${P.p.id}/defects">${ic('chevron-left', 's')} Back</a><button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button></div>
  <article class="print repair">
    <header class="phead">${brandHtml(prefs)}<h1>Repair report</h1><p class="addr">${esc(P.p.address)}${P.p.postcode ? ', ' + esc(P.p.postcode) : ''}</p><p>Prepared ${dmy(today())}${prefs.preparer ? ' by ' + esc(prefs.preparer) : ''}</p></header>
    <table class="wt"><tbody><tr><td>Logged</td><td>${dmy(d.created)}</td></tr><tr><td>Where</td><td>${esc(rb[d.roomId]?.name || 'Whole house')}</td></tr><tr><td>Part</td><td>${esc(d.element)}</td></tr>
    <tr><td>What's wrong</td><td>${esc(d.desc)}${d.cause && DAMP_CAUSES[d.cause] ? `<br><small>Likely cause: ${esc(DAMP_CAUSES[d.cause][0])}</small>` : ''}</td></tr><tr><td>Rating</td><td><b>${sevOf(d.sev)[0]}</b>: ${esc(sevOf(d.sev)[1])}</td></tr>${d.done ? `<tr><td>Status</td><td>Dealt with ${dmy(d.doneAt)}</td></tr>` : ''}</tbody></table>
    ${ph ? `<div class="repairph">${photoFig(ph)}</div>` : ''}
    <h2>Work to put it right</h2>
    ${ws.length ? `<table class="wt"><thead><tr><th>Work</th><th>Trade</th><th class="n">Estimated cost</th></tr></thead><tbody>${ws.map(w => `<tr><td>${esc(printDesc(w))}${w.status === 'done' ? ' <small>(done)</small>' : ''}</td><td>${esc(w.trade || '')}</td><td class="n">${cost(w) ? gbp(cost(w)) : 'To be priced'}</td></tr>`).join('')}
    ${ws.length > 1 ? `<tr class="tot"><th>Total${un ? ' so far' : ''}</th><th></th><th class="n">${gbp(ws.reduce((t, w) => t + cost(w), 0))}</th></tr>` : ''}</tbody></table>` : '<p class="small">No work has been listed or priced yet.</p>'}
    <footer class="pfoot">${footWho(prefs)}Repair report · ${esc(P.p.address)}</footer>
  </article>`;
  document.getElementById('doprint').onclick = async () => {
    await Promise.all([...document.querySelectorAll('.print img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    printPage(`${P.p.address} - Repair report`);
  };
}
// The last page of the check-out report: one row a claim, with the reason and the workings, and what is left of the deposit
function claimPage(P, now) {
  const rows = lockRooms(P).flatMap(r => r.items.filter(it => num(now.items[it.id]?.charge) > 0).map(it => [r, it, now.items[it.id]])), tot = rows.reduce((t, [, , o]) => t + num(o.charge), 0), dep = num(P.p.tenancy?.deposit);
  if (!rows.length) return '';
  return `<section class="pb" id="claimsum"><h2>Deposit claim summary</h2><table class="wt"><thead><tr><th>Area</th><th>Item</th><th>For</th><th>Why, and how it was worked out</th><th class="n">Claim</th></tr></thead><tbody>${rows.map(([r, it, o]) => `<tr data-claimrow="${it.id}"><td>${esc(r.name)}</td><td>${esc(it.name)}</td><td>${esc(o.claim?.cat || '')}</td><td>${String(o.claim?.why || '').trim() ? esc(o.claim.why) : '<i>No reason given</i>'}${apportTxt(o.claim) ? `<br><small class="apport">${apportTxt(o.claim)}</small>` : ''}${o.claim?.photoId ? (x => x?.blob ? `<figure class="claimph"><img ${hi(x)} alt="Quote or invoice for ${esc(it.name)}"><figcaption>Quote or invoice${x.created ? ' · ' + dmy(photoDay(x)) : ''}</figcaption></figure>` : '<br><small>Quote or invoice photo: not on this phone</small>')(P.photos.find(p => p.id === o.claim.photoId)) : ''}</td><td class="n">${gbpp(num(o.charge))}</td></tr>`).join('')}
    <tr class="tot"><td colspan="4"><b>Total proposed</b></td><td class="n"><b>${gbpp(tot)}</b></td></tr>${dep ? `<tr><td colspan="4">Deposit held</td><td class="n">${gbpp(dep)}</td></tr><tr><td colspan="4">${tot > dep ? '<b>More than the deposit</b>: the scheme can pay out no more than the deposit' : 'To go back to the tenant if this is agreed'}</td><td class="n">${gbpp(Math.max(0, dep - tot))}</td></tr>` : ''}</tbody></table>
    <p class="small">Where an item is replaced, the claim allows for its age: the cost new, times the years of life it had left over its expected life. A proposal for agreement with the tenant, or for the deposit scheme if not agreed.</p></section>`;
}
async function renderCheckout(P, prefs) {
  const inv = P.p.inv || { rooms: {} }, out = inv.out || { items: {} }, tn = P.p.tenancy || {};
  const meters = UTILITY_TYPES.filter(t => t.meter);
  const rd = (u, l) => tenReadings(P, u).filter(x => x.label === l).pop(), L = lockOf(P), at = lockAt(inv), inDate = nowDate(inv, L), rec = signsOf(out).length ? out.rec : null, live = new Map(P.photos.map(p => [p.id, p])), outPh = rec ? rec.photos.filter(m => m.stage !== 'quote').map(m => ({ ...live.get(m.id), ...m })) : tenPhotos(P, 'checkout'), hadPh = new Set(outPh.map(p => p.id)), latePh = tenPhotos(P, 'checkout').filter(p => !hadPh.has(p.id)), fixes = corrOf(inv).length, now = outNow(P), later = outLater(P), S = sealed(P, prefs, now.rec), again = sealNote(P, prefs, now.rec, 'signed'), alts = rec ? (out.recAlt || []).filter(x => x?.at) : []; prefs = S.prefs;
  const met = (t, u, i) => { const [r, d] = (rec ? rec.met?.[t.key]?.[i] || '' : readKey(rd(u, ['Check-in', 'Check-out'][i]))).split('\n'); return r ? `${esc(r)} <small>${dmy(d)}</small>` : ''; };
  const mchg = t => recCorr(inv, 'm.' + t.key).map(x => `<br><small>changed ${dmy(x.at)}${rec && x.at > rec.at ? ` to ${esc(recVal(P, x.k, x.to) || 'blank')}, after this was signed` : `, was ${esc(recVal(P, x.k, x.from) || 'blank')}`}</small>`).join('');
  const outDate = now.date ? dmy(now.date) : P.past ? 'date not recorded' : dmy(today()), dfix = corrOf(inv).filter(x => x.f === 'date').pop();
  const chg = k => { const c = tenCorr(inv, k); return c.length ? `<br><small>${TEN_LOCK[k].toLowerCase()} changed ${dmy(c[c.length - 1].at)}, was ${esc(tenVal(k, c[0].from) || 'blank')} at check-in</small>` : ''; };
  let total = 0;
  // v55: an item that is worse, or charged for, prints its check-in and check-out photos side by side above the room's table. Photos with no item print by room as before
  const inPhs = (L?.photos || []).map(m => ({ ...live.get(m.id), ...m })), lastOf = (l, id) => l.filter(p => p.itemId === id).sort((a, b) => photoDay(a).localeCompare(photoDay(b))).pop(), paired = new Set();
  const pairOf = it => { const a = lastOf(inPhs, it.id), b = lastOf(outPh, it.id); if (!a && !b) return ''; if (b) paired.add(b.id);
    const fig = (x, l) => `<figure>${x?.blob ? `<img ${hi(x)} alt="">` : `<p class="small nophoto">${x ? 'Not on this phone' : `No ${l.toLowerCase()} photo of this item`}</p>`}<figcaption>${l}${x ? ' · ' + dmy(photoDay(x)) : ''}</figcaption></figure>`;
    return `<div class="cmp2 itpair" data-pair="${it.id}"><p class="lbl">${esc(it.name)}</p>${fig(a, 'Check-in')}${fig(b, 'Check-out')}</div>`; };
  const rooms = lockRooms(P).map(r => {
    const items = r.items, pairs = items.filter(it => outChanged(it, now.items[it.id]) || num(now.items[it.id]?.charge)).map(pairOf).join(''), ph = outPh.filter(p => p.roomId === r.id && !paired.has(p.id));
    const rows = items.map(it => { const o = now.items[it.id], worse = outChanged(it, o); total += num(o?.charge);
      return `<tr class="${worse ? 'worse' : ''}"><td>${esc(it.name)}</td><td>${esc([it.c, it.cl].filter(Boolean).join(', '))}${it.n ? `<br><small>${esc(it.n)}</small>` : ''}${it.fixed ? `<br><small>corrected ${dmy(it.fixed)}</small>` : ''}</td><td>${outDone(o) ? esc([o.c, o.cl].filter(Boolean).join(', ')) : 'Not checked'}${o?.n ? `<br><small>${esc(o.n)}</small>` : ''}</td><td class="n">${num(o?.charge) ? gbpp(num(o.charge)) : ''}</td></tr>`; }).join('');
    return `<section class="pb inv-room"><h2>${esc(r.name)}</h2>${pairs}${items.length ? `<table class="wt inv"><thead><tr><th>Item</th><th>At check-in ${dmy(inDate)}</th><th>At check-out</th><th class="n">Charge</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="small">No check-in record for this area.</p>'}
    ${ph.length ? `<div class="pgrid">${withoutMarkedOriginals(ph).slice(0, 12).map(photoFig).join('')}</div>` : ''}</section>`;
  }).join('');
  const body = `
  ${pastNote(P)}
  <div class="pstats"><div><b>${dmy(inDate)}</b>check-in${dfix ? `<br><small>date corrected ${dmy(dfix.at)}${L.date ? `, was ${dmy(L.date)}` : ''}</small>` : ''}${at ? `<br><small>locked ${dmy(at)}</small>` : ''}</div><div><b>${outDate}</b>check-out</div><div><b>${gbp(total)}</b>proposed deductions</div></div>
  <h2>Tenancy</h2><table class="wt inv" id="outten"><tbody><tr><td>Tenant(s)</td><td>${esc(tn.tenants || '')}${chg('tenants')}</td></tr><tr><td>Tenancy start</td><td>${dmy(tn.start)}${chg('start')}</td></tr><tr><td>Deposit</td><td>${tn.deposit ? gbpp(num(tn.deposit)) : ''}${tn.scheme ? ' · ' + esc(tn.scheme) : ''}${tn.depRef ? ' · ref ' + esc(tn.depRef) : ''}${chg('deposit')}</td></tr>${tn.keysN || tn.keysWhat ? `<tr><td>Keys handed over at check-in</td><td>${esc([tn.keysN, tn.keysWhat].filter(Boolean).join(': '))}${chg('keysN')}${chg('keysWhat')}</td></tr>` : ''}${keysTxt(now.keys) ? `<tr id="keysback"><td>Keys returned</td><td>${esc(keysTxt(now.keys))}</td></tr>` : `<tr id="keysback"><td>Keys returned</td><td class="blank"></td></tr>`}${tn.fwdAddress || tn.fwdPhone || tn.fwdEmail ? `<tr id="outfwd"><td>Forwarding address</td><td>${esc([tn.fwdAddress, tn.fwdPhone, tn.fwdEmail].filter(Boolean).join(' · '))}</td></tr>` : ''}${typedNum(tn.depReturned) ? `<tr><td>Deposit returned</td><td>${rateTxt(num(tn.depReturned))}${tn.depReturnedOn ? ` on ${dmy(tn.depReturnedOn)}` : ''}</td></tr>` : ''}${typedNum(tn.depKept) ? `<tr><td>Kept from the deposit</td><td>${rateTxt(num(tn.depKept))}</td></tr>` : ''}</tbody></table>
  <p class="small">This report compares the property at check-out with the check-in inventory${at ? `, locked on ${dmy(at)}` : ''}${fixes ? ' and corrected since where marked (the inventory lists each correction)' : ''}. Rows highlighted are worse than at check-in beyond fair wear and tear. Charges are proposals for agreement with the tenant, or for the deposit scheme's dispute service if not agreed.</p>
  <h2>Meter readings</h2><table class="wt"><thead><tr><th>Meter</th><th>Check-in</th><th>Check-out</th></tr></thead><tbody>
  ${meters.map(t => { const u = P.utils.find(x => x.type === t.key) || {}, b = met(t, u, 1); return `<tr data-met="${t.key}"><td>${t.label}</td><td>${met(t, u, 0)}${mchg(t)}</td><td class="${b ? '' : 'blank'}">${b}</td></tr>`; }).join('')}</tbody></table>
  ${rooms}
  <section class="pb"><h2>Proposed deductions: ${gbpp(total)}</h2>
  ${outBlank(P) ? `<p class="small" id="outblank"><b>${outBlank(P)}.</b></p>` : ''}${signTable(signsOf(out), 1)}${signsOf(out).map(x => `<p class="small">${esc(x.name)} signed when the proposed deductions were ${gbpp(num(x.ded))}${SIGN_SAY[x.say] ? `, and chose: <b class="signsay">“${SIGN_SAY[x.say]}”</b>` : ''}${alts.some(a => a.at === x.rec) ? ', on a second phone that held a different copy: see below' : ''}.${Array.isArray(x.gaps) && x.gaps.length ? ` <b class="signgaps">Signed with: ${esc(x.gaps.join('; '))}.</b>` : ''}</p>`).join('')}${oldSigns(out)}</section>
  ${claimPage(P, now)}
  ${later.length || again || alts.length ? `<section class="pb" id="outadd"><h2>Changed after signing</h2><p class="small">The report above is as it was signed. What follows is not part of what was signed.</p>${later.length ? diffTable(later, 'When signed', 'Entered on the app now', 'outlater') : ''}${again}${alts.map(x => { const d = outDiff(P, rec, x); return `<p class="small" data-alt="${esc(x.at)}">A copy signed on another phone on ${dmyt(x.at)}, before the two had synced, ${d.length ? 'differs here:' : 'holds the same entries.'}</p>${d.length ? diffTable(d, 'This report', 'The other copy') : ''}`; }).join('')}</section>` : ''}
  ${rec && latePh.length ? `<section class="pb" id="outlate"><h2>Photographs added after signing</h2><p class="small">These were not in the check-out when it was signed.</p><div class="pgrid">${withoutMarkedOriginals(latePh).map(photoFig).join('')}</div></section>` : ''}`;
  $app.innerHTML = `<div class="noprint printbar">${P.past ? invBack(P) : `<a class="btn small" href="#/p/${P.p.id}/inventory">${ic('chevron-left', 's')} Back</a>`}<button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button></div>
  <article class="print">
    <header class="phead">${brandHtml(prefs)}<h1>Check-out report</h1><p class="addr">${esc(S.address)}${S.postcode ? ', ' + esc(S.postcode) : ''}</p><p>Check-out ${outDate}</p></header>
    ${body}
    <footer class="pfoot">${footWho(prefs)}Check-out · ${esc(S.address)}</footer>
  </article>`;
  document.getElementById('doprint').onclick = async () => {
    await Promise.all([...document.querySelectorAll('.print img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    printPage(`${S.address} - Check-out`);
  };
}

// ---------- settings ----------
const lastBackupTxt = at => at ? `Last backed up <b>${esc(new Date(at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }))}</b>` : 'Last backed up: <b>never</b>';
async function renderSettings() {
  const rates = await getRates(), prefs = await getPrefs(), bk = await backupDue();
  const bprops = (await db.all('properties')).filter(p => !p.deleted).sort((a, b) => String(a.address).localeCompare(String(b.address)));
  let est = '';
  try { const e = await navigator.storage.estimate(); est = `${(e.usage / 1048576).toFixed(1)} MB of data`; } catch {}
  const persisted = await navigator.storage?.persisted?.().catch(() => false);
  const allScans = await db.all('scans').catch(() => []), nScans = allScans.length, scanMB = allScans.reduce((a, x) => a + (x.blob?.size || 0), 0) / 1048576;
  swVersion().then(v => { const el = document.querySelector('.appver'); if (el) el.textContent = v; });
  $app.innerHTML = topbar('Settings', cameFrom || '#/') + `<main class="pad">
  <h3>${ic('cloud', 's')} Cloud sync${gl('sync')}</h3>
  <div id="syncbox"></div>
  <h3 id="bkhead">${ic('download', 's')} Backup${bk.due ? ' <span class="dot" aria-hidden="true"></span>' : ''}</h3>
  ${bk.due ? `<div class="callout a" id="bkdue">${ic('triangle-alert')}<span><b>Back up this phone.</b> ${bk.last ? 'Last backup ' + dmy(bk.last) : 'No backup yet'}. Everything lives only on this phone until you back up or sign in to sync.</span></div>` : ''}
  <div id="bkok" role="status"></div>
  <div class="formcard"><p id="bklast">${lastBackupTxt(bk.last)}</p><p class="hint">This phone holds ${est || 'your data'}${persisted ? ', protected from clean-up' : ''}. Back up after each viewing: Share, then Save to Files (iCloud Drive). 3D scans made here are only on this phone until you back them up with "With 3D scans" ticked: they don't sync.</p>
  ${bprops.length > 1 ? `<label>What to back up<select id="expwhat"><option value="">Everything (${bprops.length} properties)</option>${bprops.map(p => `<option value="${p.id}">${esc(p.address || 'Property')} only</option>`).join('')}</select></label><p class="hint">One property makes a smaller file: easier to keep, send or restore. Restore adds it back alongside the others. A file for every property counts as a backup of the whole phone.</p>` : ''}
  ${nScans ? `<label class="tick"><input type="checkbox" id="expscans" checked> With 3D scans (${nScans}, about ${Math.max(1, Math.round(scanMB))} MB)</label>` : ''}
  <div class="btnrow grow"><button class="btn primary" id="exp">Back up now</button><button class="btn" id="imp">Restore</button></div></div>
  <h3>${ic('download', 's')} Spreadsheet</h3>
  <div class="formcard"><p class="hint">One row for each property: price, works, value, loan, rent, profit, dates and certificates. No tenant names or contact details. Opens in Excel, Numbers or Google Sheets.</p><button class="btn block" id="pfcsv">Export to a spreadsheet</button></div>
  <h3 id="tshead">${ic('type', 's')} Text size</h3>
  <div class="formcard"><div class="seg" id="tsize" role="group" aria-labelledby="tshead">${textSizes().map(([k, l]) => `<button type="button" data-ts="${k}" class="${textSize() === k ? 'on' : ''}" aria-pressed="${textSize() === k}">${l}</button>`).join('')}</div>
  <p class="hint">${PSDevice() ? 'Follow the phone uses the Larger Text setting in the iPhone\'s Settings, Accessibility, Display and Text Size.' : 'Larger text for every screen. The PDFs keep their own size.'}</p></div>
  <form id="sf" class="form">
    <h3>${ic('file-text', 's')} Report branding</h3>
    <div class="formcard">
    <label>Company name<input name="company" value="${esc(prefs.company)}" placeholder="Printed at the top of every PDF"></label>
    <div class="row2"><label>Prepared by<input name="preparer" value="${esc(prefs.preparer)}"></label>
    <label>Contact<input name="contact" value="${esc(prefs.contact)}" placeholder="Phone or email"></label></div>
    <div class="logorow" id="logorow"><span class="logoprev">${prefs.logo ? `<img src="${prefs.logo}" alt="Your logo">` : '<small class="muted">No logo yet</small>'}</span><button type="button" class="btn small" id="logoadd">${prefs.logo ? 'Change logo' : 'Add a logo'}</button>${prefs.logo ? '<button type="button" class="btn small" id="logodel">Remove</button>' : ''}</div>
    <p class="hint">The logo goes at the top of every PDF, on a white tile, and is kept in the backup.</p></div>
    <h3>${ic('hammer', 's')} Estimating</h3>
    <div class="formcard">
    <div class="row2">${glWrap(`<label>Contingency %<input name="contingency" inputmode="decimal" value="${esc(prefs.contingency)}"></label>`, 'contingency')}
    <label>Labour £ per trade-day<input name="dayRate" inputmode="decimal" value="${esc(prefs.dayRate)}"></label></div>
    <p class="hint">The day rate sets how long the programme takes.</p></div>
    <h3>${ic('pound-sterling', 's')} Lending and targets</h3>
    <div class="formcard">${glWrap(`<label>New properties are paid for with<select name="d_fund">${FUNDS.map(([k, l]) => `<option value="${k}" ${(prefs.deal.fund || 'bridge') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`, 'fund')}<p class="hint">Properties you already have keep their own choice: change it at the top of their Deal tab.</p>
    <p class="hint">The figures below are used by every property's Deal tab unless you change them there.</p>
    ${(() => { const dv = { ...DEAL_DEFAULTS, ...prefs.deal }; const f = ([k, l, g]) => glWrap(`<label>${l}<input name="d_${k}" inputmode="decimal" value="${esc(dv[k])}"></label>`, g); const rows = []; for (let i = 0; i < DEAL_SETTINGS.length; i += 2) rows.push(`<div class="row2">${DEAL_SETTINGS.slice(i, i + 2).map(f).join('')}</div>`); return rows.join(''); })()}
    ${DEAL_FLAGS.map(([k, l, g]) => glWrap(`<label class="tick"><input type="checkbox" name="d_${k}" ${prefs.deal[k] ?? DEAL_DEFAULTS[k] ? 'checked' : ''}> ${l}</label>`, g)).join('')}
    <label>Mortgage rate last checked<input type="date" name="rateChecked" value="${esc(prefs.rateChecked)}"></label>
    <p class="hint ${rateStale(prefs) ? 'warn' : ''}" id="ratechk">${rateStale(prefs) ? `${prefs.rateChecked ? `Last checked ${dmy(prefs.rateChecked)}, over 90 days ago` : 'Not checked yet'}: compare the mortgage rate above with lenders' current buy-to-let rates and update it, then set today's date here.` : `Checked ${dmy(prefs.rateChecked)}. You'll be reminded after 90 days.`}</p></div>
    <details class="card"><summary><b>Default rates</b> <span class="muted">${WORK_ITEMS.length - 1} items, £ · <span id="ratesat">Rates as at ${monYr(await ratesAt())}</span></span></summary>
    ${WORK_ITEMS.filter(w => w.key !== 'custom').map(w => `<label class="rate"><span>${esc(w.desc)} <small>/${w.unit}</small></span><input name="r_${w.key}" inputmode="decimal" value="${esc(rates[w.key])}"></label>`).join('')}
    <p class="hint">New rates apply to items you add from now on. Existing items keep their own rate.</p>
    <div class="row2 uplift"><label>Uplift all rates by %<input id="upliftpc" inputmode="decimal" placeholder="e.g. 5"></label><button type="button" class="btn" id="uplift">Uplift all</button></div></details>
  </form>
  <details class="card" id="errlog"><summary><b>Details</b> <span class="muted">${errsOf().length ? `${errsOf().length} problem${errsOf().length === 1 ? '' : 's'} noted on this phone` : 'no problems noted on this phone'}</span></summary>
    <p class="hint">The last 20 errors, kept on this phone only: when, the app version and the screen, never your property details. Nothing is sent anywhere. If something goes wrong, tap Copy details and paste them into a message to us.</p>
    ${errsOf().length ? `<pre id="errlist">${esc(errText())}</pre>` : ''}<div class="btnrow"><button type="button" class="btn" id="errcopy2" ${errsOf().length ? '' : 'disabled'}>Copy details</button>${errsOf().length ? '<button type="button" class="btn" id="errclear">Clear</button>' : ''}</div></details>
  <div class="about"><span class="logo">${ic('house')}</span>Point Survey <span class="appver">${APP_VERSION}</span><br>Viewings, refurbs and reports. Works offline once opened.</div>
  </main>`;
  document.getElementById('errcopy2')?.addEventListener('click', () => copyText(errText()));
  document.getElementById('errclear')?.addEventListener('click', () => { try { localStorage.removeItem(ERR_KEY); } catch {} render(); });
  renderSyncBox();
  document.querySelectorAll('#tsize [data-ts]').forEach(b => b.onclick = async () => { try { localStorage.setItem(TS_KEY, b.dataset.ts); } catch {} await applyTextSize(); render(); });
  const setLogo = async logo => { await db.update('settings', 'prefs', cur => { const values = { ...cur?.values }; if (logo) values.logo = logo; else delete values.logo; return { ...cur, id: 'prefs', values }; }); scheduleSync(); render(); };
  document.getElementById('logoadd').onclick = async () => { const [f] = await pickPhotos({ camera: false }); if (!f) return; const logo = await logoData(f); if (!logo) return toast("That picture couldn't be read. Try a PNG or JPEG"); await setLogo(logo); toast('Logo saved'); };
  const ld = document.getElementById('logodel'); if (ld) ld.onclick = async () => { await setLogo(''); toast('Logo removed'); };
  // only what was changed on this form is saved: the rest may be older than what another device has sent since
  const sf = document.getElementById('sf'), read = () => { const v = formVals(sf); for (const [k] of DEAL_FLAGS) v['d_' + k] ??= ''; return v; };
  let saved = read();
  sf.onchange = async () => {
    const was = saved, fd = read(), ch = Object.keys(fd).filter(k => fd[k] !== was[k]), rs = ch.filter(k => k.startsWith('r_')), flag = new Set(DEAL_FLAGS.map(([k]) => 'd_' + k)); saved = fd; if (!ch.length) return;
    try {
      if (rs.length) await db.update('settings', 'rates', cur => ({ ...cur, id: 'rates', at: today().slice(0, 7), values: { ...cur?.values, ...Object.fromEntries(rs.map(k => [k.slice(2), num(fd[k])])) } }));
      if (rs.length < ch.length) await db.update('settings', 'prefs', cur => {
        const values = { ...cur?.values }, deal = values.deal = { ...values.deal };
        for (const k of ch) {
          if (k.startsWith('r_')) continue;
          if (k === 'd_fund') deal.fund = fd[k];
          else if (flag.has(k)) deal[k.slice(2)] = fd[k] === 'on';
          else if (k.startsWith('d_')) { if (fd[k] === '') delete deal[k.slice(2)]; else deal[k.slice(2)] = num(fd[k]); }
          else values[k] = k === 'contingency' ? num(fd[k]) : k === 'dayRate' ? num(fd[k]) || 220 : fd[k].trim();
        }
        return { ...cur, id: 'prefs', values };
      });
    } catch (e) { saved = was; throw e; } // still to be saved: the next change tries again
    toast('Saved');
  };
  document.getElementById('pfcsv').onclick = () => portfolioCsv();
  // v55: every rate up (or down) by one percentage, to the penny, and the "as at" date moves to this month
  document.getElementById('uplift').onclick = async () => {
    const pc = decNum(document.getElementById('upliftpc').value); if (!(Math.abs(pc) > 0 && Math.abs(pc) <= 100)) return toast('Type the % to uplift by, e.g. 5');
    const cur = await getRates();
    await db.update('settings', 'rates', r => ({ ...r, id: 'rates', at: today().slice(0, 7), values: Object.fromEntries(WORK_ITEMS.filter(w => w.key !== 'custom').map(w => [w.key, Math.round(num(cur[w.key]) * (1 + pc / 100) * 100) / 100])) }));
    toast(`Rates uplifted by ${pc}%`); render();
  };
  document.getElementById('exp').onclick = e => busy('making a backup', async () => {
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Preparing backup…';
    try {
      const only = document.getElementById('expwhat')?.value || '', mine = x => !only || x.propertyId === only, withScans = !!document.getElementById('expscans')?.checked;
      // v55, version 2: one record a line, each photo its own line, written straight into Blob pieces so no photo's text is kept once written.
      // A file this big can be read back a line at a time (restore streams it), however many photos it holds
      const parts = [], put = t => parts.push(new Blob([t + '\n']));
      const photos = (await db.all('photos')).filter(mine), voice = (await db.all('voice').catch(() => [])).filter(mine), scans = withScans ? (await db.all('scans').catch(() => [])).filter(mine) : [];
      // the price list and Settings (rates, prefs) go in every file, a one-property file too, so a set of them is a whole backup (CTO v55 check F2)
      const rows = {}; for (const s of BK_STORES) rows[s] = (await db.all(s)).filter(x => s === 'settings' ? ['rates', 'prefs'].includes(x.id) : s === 'properties' ? !only || x.id === only : mine(x));
      const counts = { ...Object.fromEntries(BK_STORES.map(s => [s, rows[s].length])), photos: photos.length, voice: voice.length, scans: scans.length };
      put(JSON.stringify({ app: 'point-survey', version: 2, exported: new Date().toISOString(), release: RELEASE, ...(only ? { property: only } : {}), counts }));
      for (const s of BK_STORES) for (const r of rows[s]) put(JSON.stringify({ s, r }));
      const total = photos.length + voice.length + scans.length; let done = 0;
      for (const [s, list] of [['photos', photos], ['voice', voice], ['scans', scans]]) for (const x of list) {
        const r = { ...x, uploaded: undefined, nativePath: undefined };
        for (const k of ['blob', 'thumb']) if (k in x) r[k] = x[k] instanceof Blob ? await bkBlob(x[k], `${s}:${x.id}:${k}`, put) : null;
        put(JSON.stringify({ s, r }));
        if (++done % 10 === 0) btn.textContent = `Preparing backup… ${done}/${total}`;
      }
      put(JSON.stringify({ end: true, counts }));
      const blob = new Blob(parts, { type: 'application/json' });
      const oneP = only && (await db.get('properties', only)), slug = oneP ? '-' + String(oneP.address || 'property').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) : '';
      const name = `point-survey-backup${slug}-${today()}.json`;
      btn.textContent = 'Back up now'; btn.disabled = false;
      const what = `${oneP ? oneP.address || '1 property' : `${bprops.length} propert${bprops.length === 1 ? 'y' : 'ies'}`} with ${photos.length} photo${photos.length === 1 ? '' : 's'}${scans.length ? ` and ${scans.length} 3D scan${scans.length === 1 ? '' : 's'}` : ''}`;
      const ready = modal(`<h3>Backup ready</h3><p>${esc(what)}, ${Math.max(.1, blob.size / 1048576).toFixed(1)} MB. Tap Share, then <b>Save to Files</b> (iCloud Drive). It holds tenant details, so keep it somewhere private: the file isn't encrypted, and anyone who has it can read it${blob.size > 2e7 ? ', and it is too big to email' : ''}.</p><button class="btn primary block" id="shareb">Share backup</button>`);
      ready.querySelector('#shareb').onclick = async () => { const sent = await downloadFile(blob, name); if (!sent) return toast('Backup not saved: tap Share again', undefined, undefined, FAIL_MS); ready.close();
        const at = new Date().toISOString(), okb = document.getElementById('bkok');
        // a file for every property, made one at a time, counts as a backup of the whole phone once the set is complete (v55)
        const was = await db.get('settings', 'lastBackup'); await db.put('settings', only ? { ...was, id: 'lastBackup', props: { ...was?.props, [only]: at } } : { id: 'lastBackup', at });
        const bk = await backupDue(); if (!bk.due) { document.getElementById('bkdue')?.remove(); document.querySelector('h3 .dot')?.remove(); } const l = document.getElementById('bklast'); if (l) l.innerHTML = lastBackupTxt(bk.last);
        if (okb) { okb.innerHTML = `<div class="callout i">${ic('circle-check')}<span><b>Backed up.</b> ${esc(what)}, saved where you chose. ${only ? ((await backupDue()).set ? 'Every property now has a file of its own, so together they count as a backup of the whole phone.' : "Only that property and your Settings are in the file: once every property has its own file, together they count as a backup of the whole phone.") : 'Anything you add from now on needs another backup.'}</span></div>`; okb.scrollIntoView({ block: 'nearest' }); }
        toast('Backed up'); }; // counts only once it has left the app
    } catch (err) {
      btn.textContent = 'Back up now'; btn.disabled = false;
      alert('Backup failed: ' + (err.message || err));
    }
  });
  document.getElementById('imp').onclick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = () => busy('restoring a backup', async () => {
      try {
        const f = i.files[0], named = /point-survey-backup/i.test(f.name || ''); let data, why = '';
        // version 2 (v55): read a line at a time, however big. Only its first line is read before asking what to do
        const head = await f.slice(0, 65536).text().catch(() => ''), v2 = /^\{"app":"point-survey","version":2[,}]/.test(head);
        if (v2) { try { data = JSON.parse(head.slice(0, head.indexOf('\n') < 0 ? undefined : head.indexOf('\n'))); } catch { data = null; } if (data?.app !== 'point-survey') return alert("That backup file is damaged at the start, so nothing has been changed. Try another copy of it."); }
        else {
        // a file too big for this phone's memory fails here, in text() or JSON.parse. When it is named like a backup, say that, not that it isn't one (v54)
        // past the longest text a browser can hold, it can't be read at all: say so before trying, which could take the app down with it
        if (f.size > MAX_TEXT) { if (named || /\.json$/i.test(f.name || '')) return alert(tooBigBackup(f.size)); return alert("That file isn't a Point Survey backup, so nothing has been changed. Pick the one named point-survey-backup, ending in .json."); }
        try { data = JSON.parse(await f.text()); } catch (e) { why = e?.name || 'read'; } // a photo or any other file
        if (named && why === 'SyntaxError') return alert('That backup file is damaged (it may have been cut short while saving), so nothing has been changed. Try another copy of it.'); // read whole but not JSON: damaged, whatever its size (v55)
        if (named && data?.app !== 'point-survey' && (f.size > BIG_BACKUP || why === 'RangeError' || why === 'NotReadableError')) return alert(tooBigBackup(f.size));
        if (data?.app !== 'point-survey') return alert("That file isn't a Point Survey backup, so nothing has been changed. Pick the one named point-survey-backup, ending in .json.");
        }
        const mode = await new Promise(res => {
          const m = modal(`<h3>Restore from backup</h3><p>Backup from ${esc(dmy(data.exported) || 'an earlier date')}.${syncState.user ? ` What it adds uploads to <b>${esc(syncState.user)}</b>, tenant details included.` : ''}</p>
            <button class="btn primary block" id="rsmiss">Add only what's missing</button><p class="hint">Brings back deleted rooms, photos, works and so on. Nothing on this phone is changed.</p>
            <button class="btn block" id="rsall">Replace with the backup</button><p class="hint">Every item in the backup overwrites the same item on this phone, undoing later edits to it. ${syncState.user ? 'It counts as the newest version, so your other devices change to it too when they next sync.' : ''}</p>`);
          m.querySelector('#rsmiss').onclick = () => { res('missing'); m.close(); }; m.querySelector('#rsall').onclick = () => { res(confirm(`Replace items with the backup copies? Later edits to them are lost${syncState.user ? ', here and on your other devices' : ''}.`) ? 'all' : null); m.close(); };
          m.addEventListener('close', () => res(null));
        });
        if (!mode) return;
        let n = 0, skipped = 0; const kept = new Set(), how = mode === 'all' ? { restore: true } : { keepStamp: true };
        // db.put refuses a record whose id isn't one the app could have made
        const add = async (s, x, files) => { if (typeof x?.id !== 'string' || !x.id) { skipped++; return; } const cur = s === 'properties' || s === 'photos' || mode !== 'all' ? await db.get(s, x.id) : null; if (cur && mode !== 'all') return;
          if (cur && s === 'properties') { const y = keepSealed(cur, x); if (y !== x) { kept.add(cur.address || 'a property'); x = y; } }
          if (cur?.blob && s === 'photos') { const p = await db.get('properties', cur.propertyId); if (p && heldPhoto(p, cur.id)) { kept.add(p.address || 'a property'); return; } }
          if (await db.put(s, files ? files(x) : x, how)) n++; else skipped++; };
        // Settings (the price list, company details, deal targets): from a whole-phone backup as any other record. From a one-property file only when
        // this phone has none of its own, and never over them, whichever way it is restored (F2)
        const setting = async x => { if (!['rates', 'prefs'].includes(x?.id)) return; if (!data.property) return add('settings', x);
          const cur = await db.get('settings', x.id); if (cur && Object.keys(cur.values || {}).length) return;
          if (await db.put('settings', x, how)) n++; else skipped++; };
        // one damaged photo or voice note is counted and passed over. A phone out of space stops the lot, as the next would fail too
        const file = async (s, x, f) => { try { await add(s, x, f); } catch (e) { if (e?.psSave) throw e; skipped++; } };
        let short = '';
        if (v2) short = await restoreLines(f, data, { add, file, setting, skip: () => { skipped++; }, progress: t => { document.getElementById('imp').textContent = t; } }).finally(() => { const b = document.getElementById('imp'); if (b) b.textContent = 'Restore'; });
        else {
        for (const s of BK_STORES) for (const x of data[s] || []) if (s === 'settings') await setting(x); else await add(s, x);
        for (const p of data.photos || []) if (p?.blob) await file('photos', p, ({ uploaded, ...rest }) => ({ ...rest, blob: unb64(p.blob), thumb: p.thumb ? unb64(p.thumb) : null }));
        for (const v of data.voice || []) if (v?.blob) await file('voice', v, ({ uploaded, ...rest }) => ({ ...rest, blob: unb64(v.blob) }));
        }
        toast(n ? `Restored ${n} item${n === 1 ? '' : 's'}` : 'Nothing was missing'); location.hash = '#/';
        if (short) alert(short);
        if (kept.size) alert(`Locked or signed inventories, their photos and past tenancies were kept as they are on this phone, not replaced, for: ${[...kept].join('; ')}. Everything else came from the backup.`);
        if (skipped) alert(`${skipped} item${skipped === 1 ? ' was' : 's were'} skipped: ${skipped === 1 ? 'it is' : 'they are'} damaged or ${skipped === 1 ? 'was' : 'were'} not made by Point Survey.`);
      } catch (e) { alert('Restore failed: ' + e.message); }
    });
    i.click();
  };
}
// Replacing a property with a backup's copy never touches a locked or signed inventory, or a past tenancy's record: those stay as this phone has them.
// Returns the copy to save, or x itself when there is nothing to protect
function keepSealed(cur, x) {
  const P = { p: cur }, was = pastTen(P), sealedInv = !!lockAt(cur.inv) || outSigned(P), ended = !!lockAt(x.inv) && was.some(t => lockAt(t.inv) === lockAt(x.inv)); // ended: the backup is from before that tenancy was archived
  if (!sealedInv && !was.length) return x;
  const y = { ...x }, stay = k => { if (cur[k] === undefined) delete y[k]; else y[k] = cur[k]; };
  if (sealedInv || ended) { stay('inv'); stay('invFrom'); } if (ended) stay('tenancy');
  if (was.length) y.pastTen = [...was, ...(Array.isArray(x.pastTen) ? x.pastTen : []).filter(t => t?.id && !was.some(w => w.id === t.id))];
  return alike(y, x) ? x : y;
}
const BK_STORES = ['properties', 'rooms', 'utilities', 'works', 'snags', 'receipts', 'settings'], BK_INLINE = 8 * 1048576, BK_PIECE = 3 * 262144; // BK_PIECE: a whole number of 3-byte groups, so pieces of base64 join up
// One photo's, voice note's or scan's file in a version 2 backup: small ones inline as a data URL, big ones (scans) as lines of their own first
async function bkBlob(b, key, put) {
  if (b.size <= BK_INLINE) return await b64(b);
  for (let at = 0; at < b.size; at += BK_PIECE) put(JSON.stringify({ c: key, d: (await b64(b.slice(at, at + BK_PIECE))).split(',')[1] || '' }));
  return { $c: key, type: b.type || 'application/octet-stream', size: b.size };
}
const b64bytes = d => { const bin = atob(d); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
// Restore a version 2 backup, streaming it a line at a time. Each whole record is restored; a damaged line is skipped and counted; a file that stops
// short restores what it holds and says what it didn't. Returns that message, or ''
async function restoreLines(f, head, { add, file, setting, skip, progress }) {
  const STORE_NAMES = { properties: 'properties', rooms: 'rooms', utilities: 'meters and services', works: 'works items', snags: 'snags', receipts: 'receipts and payments', photos: 'photos', voice: 'voice notes', scans: '3D scans' };
  const pieces = new Map(), got = {}; let ended = false, first = true, lines = 0;
  const blobOf = v => { if (typeof v === 'string') return /^data:/.test(v) ? unb64(v) : null; if (v && typeof v === 'object' && typeof v.$c === 'string') { const p = pieces.get(v.$c); pieces.delete(v.$c); return p && new Blob(p, { type: String(v.type || '') }).size === +v.size ? new Blob(p, { type: String(v.type || '') }) : null; } return null; };
  const line = async t => {
    if (first) { first = false; return; } // the header, read already
    if (!t.trim()) return;
    let o; try { o = JSON.parse(t); } catch { skip(); return; }
    if (o?.end) { ended = true; return; }
    if (typeof o?.c === 'string' && typeof o.d === 'string') { try { const l = pieces.get(o.c) || []; l.push(new Blob([b64bytes(o.d)])); pieces.set(o.c, l); } catch { skip(); } return; }
    const s = o?.s, r = o?.r; if (!STORE_NAMES[s] && s !== 'settings' || !r || typeof r !== 'object') { skip(); return; }
    got[s] = (got[s] || 0) + 1;
    if (s === 'settings') return setting(r);
    if (s === 'photos' || s === 'voice' || s === 'scans') {
      if (r.blob == null) return; // a photo that hadn't downloaded to that phone: nothing to bring back
      const blob = blobOf(r.blob); if (!blob) { skip(); return; }
      const { uploaded, nativePath, ...rest } = r; rest.blob = blob; if (s === 'photos') rest.thumb = blobOf(r.thumb);
      if (++lines % 20 === 0) progress(`Restoring… ${lines}`);
      return file(s, rest);
    }
    return add(s, r);
  };
  const rd = f.stream().pipeThrough(new TextDecoderStream()).getReader(); let buf = '';
  for (;;) {
    let chunk; try { chunk = await rd.read(); } catch { break; } // the file went away or can't be read further: what came so far stands
    if (chunk.done) break;
    buf += chunk.value; let i;
    while ((i = buf.indexOf('\n')) >= 0) { const t = buf.slice(0, i); buf = buf.slice(i + 1); await line(t); }
  }
  if (buf.trim()) await line(buf);
  const want = head.counts && typeof head.counts === 'object' ? head.counts : {}, short = Object.keys(STORE_NAMES).map(s => [s, Math.max(0, (+want[s] || 0) - (got[s] || 0))]).filter(([, k]) => k > 0);
  if (ended && !short.length) return '';
  return `This backup file stops short${short.length ? `: ${andList(short.map(([s, k]) => `${k} ${k === 1 ? STORE_NAMES[s].replace(/s$/, '').replace(/ and payment$/, '') : STORE_NAMES[s]}`))} ${short.length === 1 && short[0][1] === 1 ? 'is' : 'are'} not in it` : ''}. Everything that was whole in it has been restored. If you have another copy of the file, restore that too with "Add only what's missing".`;
}
const BIG_BACKUP = 200 * 1048576, MAX_TEXT = 512 * 1048576 - 64; // MAX_TEXT: about the longest string a browser holds
const tooBigBackup = n => `This backup is too big to restore on this phone (${Math.round(n / 1048576)} MB): it ran out of memory reading it. Nothing has been changed, and the file itself is probably fine. Keep it, and restore it in Point Survey on a computer's browser, or on this phone make one backup per property (Settings, Back up, pick the property) and restore those one at a time.`;
const b64 = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
function unb64(d) { const [h, b] = d.split(','); const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: h.match(/:(.*?);/)[1] }); }

// ---------- programme, timeline and schedule of works report ----------
// works status: stored as planned/quoted/done, shown as the filter chips name them
const STATUS_W = [['planned', 'To do'], ['quoted', 'Quoted'], ['done', 'Done']];
const stLabel = k => STATUS_W.find(x => x[0] === k)?.[1] || k;
const PRIORITIES = [['essential', 'Essential'], ['recommended', 'Recommended'], ['optional', 'Optional']];
const PHASES = [
  { k: 'pre', short: '0 Tests', label: 'Surveys and tests before strip-out (asbestos)' },
  { k: 'strip', short: '1 Strip-out', label: 'Strip-out and clearance' },
  { k: 'first', short: '2 First fix', label: 'First fix: electrics, heating, damp, windows, floors' },
  { k: 'plaster', short: '3 Plastering', label: 'Plastering', lag: 3, lagLabel: 'drying time' },
  { k: 'second', short: '4 Second fix', label: 'Second fix: kitchen, bathroom, joinery, radiators' },
  { k: 'decor', short: '5 Decorating', label: 'Decorating' },
  { k: 'floor', short: '6 Flooring', label: 'Flooring' },
  { k: 'handover', short: '7 Handover', label: 'Certificates, clean and handover', min: 2 },
  { k: 'external', short: 'External', label: 'External works (runs alongside)', parallel: true },
];
const PHASE_OF = { strip: 'strip', clear: 'strip', skip: 'strip', roof: 'external', gutters: 'external', yard: 'external', frontdoor: 'external', backdoor: 'external',
  scaffold: 'external', chimney: 'external', flashing: 'external', reroof: 'external', flatroof: 'external', castgut: 'external', repoint: 'external', lintel: 'first', ground: 'external', render: 'external',
  damp: 'first', subfloor: 'first', rewire: 'first', cu: 'first', ch: 'first', boiler: 'first', socket: 'first', light: 'first', alarm: 'first', fan: 'first', loftins: 'first', window: 'first',
  hackoff: 'plaster', skimw: 'plaster', skimc: 'plaster', ceilpb: 'plaster', kitchen: 'second', bathroom: 'second', tiling: 'second', door: 'second', skirting: 'second', rad: 'second',
  paint: 'decor', carpet: 'floor', lvt: 'floor', eicr: 'handover', gsc: 'handover', epc: 'handover', clean: 'handover', custom: 'second',
  baywin: 'first', asbestos: 'pre', coalarm: 'second', towelrail: 'second', handrail: 'second', stairc: 'floor',
  makegood: 'plaster', stairpl: 'plaster', fd30: 'second', eshower: 'second', cylinder: 'strip', offshoot: 'external', alleygate: 'external', skippermit: 'strip', bcfee: 'pre', mould: 'decor', licfee: 'handover' };
// share of an item's price that is labour on site (drives duration)
const LAB = { skippermit: 0, bcfee: 0, licfee: 0, kitchen: .3, bathroom: .4, window: .3, frontdoor: .25, backdoor: .25, door: .4, carpet: .25, lvt: .35, boiler: .35, rad: .4, cu: .5, clear: .8, skip: 0, epc: 0, eicr: 0, gsc: 0, clean: .9 };
const phaseOf = w => w.phase || PHASE_OF[w.key] || 'second';
// England and Wales bank holidays, moved to the next working day when they fall on a weekend
const HOLIDAYS = new Set(['2026-12-25', '2026-12-28', '2027-01-01', '2027-03-26', '2027-03-29', '2027-05-03', '2027-05-31', '2027-08-30', '2027-12-27', '2027-12-28',
  '2028-01-03', '2028-04-14', '2028-04-17', '2028-05-01', '2028-05-29', '2028-08-28', '2028-12-25', '2028-12-26',
  '2029-01-01', '2029-03-30', '2029-04-02', '2029-05-07', '2029-05-28', '2029-08-27', '2029-12-25', '2029-12-26']);
// weekends, bank holidays and a Christmas shutdown (24 Dec to 2 Jan)
const isWork = d => { const k = ymd(d), md = k.slice(5); return d.getDay() % 6 !== 0 && !HOLIDAYS.has(k) && !(md >= '12-24' || md <= '01-02'); };
// a bad date (from a damaged backup or sync) must never hang the app: fall back to today and cap the loops
const okDate = d => d instanceof Date && !isNaN(d) && d.getFullYear() > 1999 && d.getFullYear() < 2200;
function addWorkDays(date, n) { const d = okDate(new Date(date)) ? new Date(date) : new Date(); let k = 0, i = 0; while (k < n && i++ < 20000) { d.setDate(d.getDate() + 1); if (isWork(d)) k++; } return d; }
function nextWorkDay(date) { const d = okDate(new Date(date)) ? new Date(date) : new Date(); let i = 0; while (!isWork(d) && i++ < 60) d.setDate(d.getDate() + 1); return d; }
function defaultStart(p) {
  const at = v => { const d = new Date(String(v).slice(0, 10) + 'T12:00:00'); return okDate(d) ? d : null; };
  if (p.worksStart && at(p.worksStart)) return at(p.worksStart);
  if (p.completion && at(p.completion)) return addWorkDays(at(p.completion), 3);
  return addWorkDays(new Date(), 10);
}
function programme(P, prefs) {
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  const dayRate = num(prefs.dayRate) || 220;
  const cf = 1 + num(prefs.contingency) / 100, vf = 1 + num(prefs.vat) / 100;
  const ph = PHASES.map(x => ({ ...x, cost: 0, trades: Object.create(null) }));
  // new backing plaster after hack-off or a damp course needs 2 weeks before paint, not 3 days
  if (P.works.some(w => w.key === 'hackoff' || w.key === 'damp')) { const pl = ph.find(x => x.k === 'plaster'); pl.lag = 10; pl.lagLabel = 'drying time (new backing plaster)'; }
  const byK = Object.fromEntries(ph.map(x => [x.k, x]));
  for (const w of P.works) {
    const t = lineCost(w, roomById[w.roomId]);
    const x = byK[phaseOf(w)] || byK.second; x.cost += t;
    const tr = x.trades[w.trade || 'General'] ||= { cost: 0, lab: 0 };
    tr.cost += t; tr.lab += t * (LAB[w.key] ?? 0.6);
  }
  for (const x of ph) {
    x.days = Math.max(0, ...Object.values(x.trades).map(tr => tr.cost > 0 ? Math.max(1, Math.ceil(tr.lab / dayRate)) : 0));
    if (x.cost > 0 && x.min) x.days = Math.max(x.days, x.min);
  }
  const start = nextWorkDay(defaultStart(P.p));
  let cursor = new Date(start); cursor.setDate(cursor.getDate() - 1);
  let firstStart = null;
  for (const x of ph.filter(x => !x.parallel && x.days)) {
    x.start = addWorkDays(cursor, 1);
    x.end = addWorkDays(cursor, x.days); cursor = new Date(x.end);
    if (x.k === 'first') firstStart = x.start;
    if (x.lag) { x.lagEnd = addWorkDays(cursor, x.lag); cursor = new Date(x.lagEnd); }
  }
  const ext = byK.external;
  if (ext.days) { ext.start = firstStart || start; ext.end = addWorkDays(new Date(ext.start.getTime() - 864e5), ext.days); }
  const active = ph.filter(x => x.days);
  const end = active.reduce((m, x) => (x.lagEnd || x.end) > m ? (x.lagEnd || x.end) : m, start);
  let wd = 0; for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) if (isWork(d)) wd++;
  // spend by month: each phase's cost spread evenly over its working days, with contingency
  const months = {};
  for (const x of active) {
    const days = []; for (let d = new Date(x.start); d <= x.end; d.setDate(d.getDate() + 1)) if (isWork(d)) days.push(ymd(d).slice(0, 7));
    for (const m of days) months[m] = (months[m] || 0) + x.cost * cf * vf / days.length;
  }
  return { phases: active, start, end, workDays: wd, weeks: Math.ceil(wd / 5), months };
}
const dshort = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const monthName = m => new Date(m + '-15').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
function ganttHtml(prog) {
  if (!prog.phases.length) return '';
  const wk0 = new Date(prog.start); wk0.setDate(wk0.getDate() - ((wk0.getDay() + 6) % 7));
  const weeks = []; for (let d = new Date(wk0); d <= prog.end; d.setDate(d.getDate() + 7)) weeks.push(new Date(d));
  const cell = (x, w) => { const we = new Date(w); we.setDate(we.getDate() + 6);
    if (x.start <= we && x.end >= w) return 'on';
    if (x.lagEnd && x.end < we && x.lagEnd >= w) return 'lag';
    return ''; };
  return `<div class="gantt"><table><thead><tr><th>Phase</th>${weeks.map((w, i) => `<th>W${i + 1}<br><small>${dshort(w)}</small></th>`).join('')}</tr></thead><tbody>
  ${prog.phases.map(x => `<tr><td><b>${esc(x.short)}</b><br><small>${x.days} day${x.days > 1 ? 's' : ''}${x.lag ? ` + ${x.lag} ${x.lagLabel}` : ''}</small></td>${weeks.map(w => `<td class="${cell(x, w)} ${x.parallel ? 'par' : ''}"></td>`).join('')}</tr>`).join('')}
  </tbody></table></div>`;
}
function programmeHtml(P, prefs) {
  const prog = programme(P, prefs);
  if (!prog.phases.length) return '';
  return `<h3>Programme</h3><p class="hint">Estimated from labour content at ${gbp(prefs.dayRate)} per trade-day, with trades in the same phase working alongside each other. Starts ${dmy(prog.start)} (set the works start date in the property details). Change an item's phase with its phase menu.</p>
  <div class="kv"><div><span>Start</span>${dmy(prog.start)}</div><div><span>Finish</span>${dmy(prog.end)}</div><div><span>Duration</span>${prog.workDays} working days (~${prog.weeks} weeks)</div></div>
  ${ganttHtml(prog)}`;
}
// v56: with stages set on the chosen builder's contract, the spend by month follows the contract: each stage in the month its phase is due to finish,
// retention at completion plus the defects period, every pound of the contract sum in a month. Contingency is a row of its own
function contractFlow(P, prefs, prog) {
  const b = (P.p.builders || []).find(x => x.id === P.p.contractor), c = P.p.contract; if (!b || !c?.stages?.length || !prog.phases.length) return null;
  const { rows, ret, sum } = stagePlan(P, b), m0 = ymd(prog.start).slice(0, 7), mEnd = ymd(prog.end).slice(0, 7), months = {};
  const endOf = k => { if (k === 'none') return m0; if (k === 'external') { const x = prog.phases.find(p => p.k === 'external'); return x ? ymd(x.end).slice(0, 7) : mEnd; }
    if (!PH_ORDER.includes(k)) return mEnd; const ph = prog.phases.filter(p => PH_ORDER.includes(p.k) && PH_ORDER.indexOf(p.k) <= PH_ORDER.indexOf(k)).pop(); return ph ? ymd(ph.lagEnd || ph.end).slice(0, 7) : m0; };
  const add = (m, v, what) => { const x = months[m] ||= [m, 0, []]; x[1] += v; x[2].push(what); };
  let inRows = 0; for (const r of rows) { const v = Math.round(r.amt); inRows += v; if (v) add(endOf(stageUpTo(r.st) || 'end'), v, r.st.name); }
  const retM = addMonths(c.pcDate || ymd(prog.end), num(c.retentionMonths) || 3).slice(0, 7);
  if (ret) add(retM, ret, 'Retention');
  const left = Math.round(sum) - inRows - ret; if (left) add(mEnd, left, left > 0 ? 'Not in a stage yet' : 'Stages over 100%');
  return { c, who: b.name || 'the builder', ret, months: Object.values(months).sort((a, z) => a[0].localeCompare(z[0])), cont: contOf(Math.round(sum), prefs) };
}
function readiness(P) {
  const out = [];
  const inside = P.rooms.filter(r => r.type !== 'external');
  const unsized = inside.filter(r => !dims(r).has);
  const noPhoto = P.rooms.filter(r => !P.photos.some(p => p.roomId === r.id));
  const zero = P.works.filter(w => !num(w.rate));
  const roomOf = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  const noQty = unsizedWorks(P);
  const roomsNoWorks = inside.filter(r => !P.works.some(w => w.roomId === r.id));
  out.push(P.works.length ? ['g', `${P.works.length} works items`] : ['r', 'No works items yet: use Works → Generate a full schedule']);
  out.push(unsized.length ? ['a', `${unsized.length} room(s) not measured, so area-based quantities are missing: ${unsized.map(r => r.name).join(', ')}`] : ['g', 'All rooms measured']);
  out.push(noPhoto.length ? ['a', `No photos yet for ${noPhoto.map(r => r.name).join(', ')}`] : ['g', 'Every room has photos']);
  if (roomsNoWorks.length) out.push(['a', `No works listed for ${roomsNoWorks.map(r => r.name).join(', ')} (fine if nothing is needed)`]);
  if (zero.length) out.push(['r', `${zero.length} item(s) have no price`]);
  if (asbNeed(P)) out.push(['r', `Asbestos test not in the schedule${asbSeen(P).length ? ` (${andList([...new Set(asbSeen(P))].slice(0, 3))} mention${asbSeen(P).length === 1 ? 's' : ''} Artex, tiles or boards)` : ''}, but work that disturbs ceilings, walls or the fabric is priced. Add "Asbestos test" in Works, before strip-out`]);
  if (noQty.length) out.push(['r', `${noQty.length} item(s) have no size yet (${[...new Set(noQty.map(w => roomOf[w.roomId]?.name || 'Whole house'))].join(', ')}): measure the room or type the quantity. The builder pack prints "Measure on site" for them, so quotes won't compare`]);
  { const ls = lumpNoSpec(P); if (ls.length) out.push(['r', `${ls.length} big item${ls.length > 1 ? 's have' : ' has'} no spec, so builders will price different things: ${ls.slice(0, 4).map(w => w.desc).join(', ')}${ls.length > 4 ? '…' : ''}. Open each in Works and add a spec (standard ones are offered)`]); }
  out.push(P.p.worksStart || P.p.completion ? ['g', 'Start date set'] : ['a', 'No completion or works start date: the timeline assumes two weeks from today']);
  out.push(P.p.budget ? ['g', 'Budget set'] : ['a', 'No works budget set, so the report can\'t show variance']);
  return out;
}
// what a builder needs to price without ringing: where to send prices, by when, and how to get in
const packGaps = (P, prefs) => [!prefs.company && !prefs.preparer && 'your name or company (Settings)', !prefs.contact && 'your phone or email (Settings)', !P.p.quoteBy && 'a prices-back-by date', !P.p.access && 'access and keys'].filter(Boolean);
function readinessHtml(P) {
  const r = readiness(P);
  const reds = r.filter(x => x[0] === 'r').length, ambers = r.filter(x => x[0] === 'a').length;
  return `<h3>Report readiness ${reds ? '<span class="rag r">Not ready</span>' : ambers ? '<span class="rag a">Usable, gaps below</span>' : '<span class="rag g">Ready</span>'}</h3>
  <ul class="ready">${r.map(([c, t]) => `<li class="${c}">${esc(t)}</li>`).join('')}</ul>`;
}

async function renderSow(P, rates, prefs) {
  const t = worksTotals(P, prefs), prog = programme(P, prefs);
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  const line = w => lineCost(w, roomById[w.roomId]);
  const GA = areaOf(P.rooms), gia = GA.v;
  const budget = num(P.p.budget);
  const cf = 1 + num(prefs.contingency) / 100, vf = 1 + num(prefs.vat) / 100;
  const varRag = !budget ? '' : t.total <= budget * 0.95 ? 'g' : t.total <= budget ? 'a' : 'r';
  const byPrio = Object.fromEntries(PRIORITIES.map(([k]) => [k, 0]));
  const byTrade = {};
  for (const w of P.works) { const v = line(w); byPrio[w.priority || 'essential'] += v; byTrade[w.trade || 'General'] = (byTrade[w.trade || 'General'] || 0) + v; }
  const issues = Object.entries(P.p.checks || {}).filter(([, c]) => c.s === 'issue');
  
  const ready = readiness(P).filter(x => x[0] !== 'g');
  const prioChip = w => { const k = w.priority || 'essential'; return `<span class="chip ${k}">${(PRIORITIES.find(p => p[0] === k) || PRIORITIES[0])[1]}</span>`; };
  const mixed = new Set(P.works.map(w => w.priority || 'essential')).size > 1; // one priority throughout: the column says nothing
  const nRooms = new Set(P.works.map(w => w.roomId).filter(Boolean)).size;
  const table = (ws) => `<table class="wt sow"><thead><tr><th>Item</th>${mixed ? '<th>Priority</th>' : ''}<th class="n">Qty</th><th>Unit</th><th class="n">Rate</th><th class="n">Total</th></tr></thead><tbody>
    ${ws.map(w => `<tr><td>${esc(printDesc(w))}${w.spec ? `<br><small>${esc(w.spec)}</small>` : ''}${w.status === 'done' ? ' <small class="okc">✓ done</small>' : w.status === 'quoted' ? ' <small>(quoted)</small>' : ''}</td>${mixed ? `<td>${prioChip(w)}</td>` : ''}<td class="n">${qtyTxt(w, workQty(w, roomById[w.roomId]))}</td><td>${esc(w.unit)}</td><td class="n">${rateTxt(w.rate)}</td><td class="n">${gbp(line(w))}</td></tr>`).join('')}</tbody></table>`;
  const roomSections = [
    ...(P.works.some(w => !w.roomId) ? [{ name: 'Whole house', ws: P.works.filter(w => !w.roomId), r: null }] : []),
    ...P.rooms.map(r => ({ name: r.name, r, ws: P.works.filter(w => w.roomId === r.id) })).filter(x => x.ws.length)];
  const photosFor = r => r ? withoutMarkedOriginals(P.photos.filter(p => p.roomId === r.id && (p.stage === 'before' || p.stage === 'viewing'))).slice(-3) : [];
  $app.innerHTML = `<div class="noprint printbar"><a class="btn small" href="#/p/${P.p.id}/report">${ic('chevron-left', 's')} Back</a><button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button></div>
  <article class="print sowr">
    <header class="phead">${brandHtml(prefs)}<h1>Schedule of works and cost estimate</h1>
      <p class="addr">${esc(P.p.address)}${P.p.postcode ? ', ' + esc(P.p.postcode) : ''}</p>
      <div class="meta"><span>Prepared <b>${dmy(new Date().toISOString())}</b></span>${prefs.preparer ? `<span>By <b>${esc(prefs.preparer)}</b></span>` : ''}${P.p.price ? `<span>Purchase price <b>${gbp(P.p.price)}</b></span>` : ''}<span>Internal area <b>${GA.txt}</b></span></div></header>
    ${ready.length ? `<div class="callout a noprint"><b>Estimate gaps:</b> ${ready.map(x => esc(x[1])).join('; ')}.</div>` : ''}
    <div class="kpis">
      <div class="kpi"><span>${gbp(t.total)}</span>Total estimate (incl. ${prefs.contingency}% contingency)</div>
      ${budget ? `<div class="kpi ${varRag}"><span>${t.total > budget ? '+' : '−'}${gbp(Math.abs(t.total - budget))}</span>Our estimate, ${t.total > budget ? 'over' : 'under'} the budget of ${gbp(budget)}</div>` : ''}
      <div class="kpi"><span>${prog.weeks || 0} weeks</span>${prog.phases.length ? `${dshort(prog.start)} to ${dmy(prog.end)}` : 'No programme yet'}</div>
      <div class="kpi"><span>${gia && GA.all ? gbp(t.total / gia) : '—'}</span>per m² internal (${GA.txt})</div>
      ${mixed ? `<div class="kpi"><span>${gbp(withCont(byPrio.essential, prefs))}</span>Essential works only</div>` : `<div class="kpi"><span>${P.works.length}</span>Items across ${nRooms} room${nRooms === 1 ? '' : 's'} and the whole house</div>`}
      <div class="kpi ${issues.length ? 'r' : 'g'}"><span>${issues.length}</span>Issues flagged at viewing</div>
    </div>
    <div class="toc">${[['1', 'Cost summary'], prog.phases.length && ['2', 'Programme and spend by month'], ['3', 'Detailed schedule, room by room'], ['4', 'Risks and issues'], ['5', 'Assumptions and exclusions']].filter(Boolean).map(([n, l]) => `<div><b>${n}</b>${l}</div>`).join('')}</div>
    <h2>1. Cost summary</h2>
    <div class="two">
      <table class="wt"><thead><tr><th>Trade</th><th class="n">Cost</th><th class="n">Share</th></tr></thead><tbody>
      ${Object.entries(byTrade).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${gbp(v)}</td><td class="n">${t.sub ? Math.round(v / t.sub * 100) : 0}%</td></tr>`).join('')}</tbody></table>
      <table class="wt"><tbody>
        <tr><td>Works (${P.works.length} items)</td><td class="n">${gbp(t.sub)}</td></tr>
        <tr><td>Contingency ${prefs.contingency}%</td><td class="n">${gbp(t.cont)}</td></tr>
        <tr class="tot"><th>Total estimate</th><th class="n">${gbp(t.total)}</th></tr>
        ${mixed ? `<tr><td colspan="2" class="sub">By priority (before contingency)</td></tr>` : ''}
        ${(mixed ? PRIORITIES : []).map(([k, l]) => `<tr><td><span class="chip ${k}">${l}</span></td><td class="n">${gbp(byPrio[k])}</td></tr>`).join('')}
      </tbody></table>
    </div>
    <h3>By room</h3>
    <table class="wt keep"><thead><tr><th>Room</th><th>Size</th><th class="n">Items</th><th class="n">Cost</th></tr></thead><tbody>
    ${roomSections.map(x => { const d = x.r ? dims(x.r) : null; return `<tr><td>${esc(x.name)}</td><td>${d && d.has ? sizeTxt(d) : ''}</td><td class="n">${x.ws.length}</td><td class="n">${gbp(x.ws.reduce((s, w) => s + line(w), 0))}</td></tr>`; }).join('')}</tbody></table>
    ${prog.phases.length ? `<h2 class="pbb">2. Programme</h2>
    <p class="small">Working days, Monday to Friday, excluding bank holidays. Durations estimated from the labour content of each phase at ${gbp(prefs.dayRate)} per trade-day; trades within a phase work alongside each other. Confirm with the contractor's programme.</p>
    ${ganttHtml(prog)}
    <table class="wt"><thead><tr><th>Phase</th><th>Start</th><th>Finish</th><th class="n">Days</th><th>Trades</th><th class="n">Cost</th></tr></thead><tbody>
    ${prog.phases.map(x => `<tr><td>${esc(x.label)}${x.lag ? `<br><small>+ ${x.lag} days ${x.lagLabel}</small>` : ''}</td><td>${dshort(x.start)}</td><td>${dshort(x.end)}</td><td class="n">${x.days}</td><td>${Object.keys(x.trades).map(esc).join(', ')}</td><td class="n">${gbp(x.cost)}</td></tr>`).join('')}</tbody></table>
    ${(CF => CF ? `<section class="whole" id="cashflow"><h3>Spend by month (contract stages)</h3>
    <p class="small">For bridge drawdowns and cash planning. Each stage payment to ${esc(CF.who)} falls in the month its work is due to finish; the ${gbp(CF.ret)} retention is paid ${num(CF.c.retentionMonths) || 3} months after completion. Contingency is not in the contract: it is shown on its own, if needed.</p>
    <table class="wt"><thead><tr><th>Month</th><th>Paid for</th><th class="n">Spend</th><th class="n">Cumulative</th></tr></thead><tbody>
    ${(() => { let c = 0; return CF.months.map(([m, v, what]) => { c += v; return `<tr><td>${monthName(m)}</td><td><small>${esc(what.join(', '))}</small></td><td class="n">${gbp(v)}</td><td class="n">${gbp(c)}</td></tr>`; }).join(''); })()}
    ${CF.cont ? `<tr id="cfcont"><td>If needed</td><td><small>Contingency ${prefs.contingency}% of the contract</small></td><td class="n">${gbp(CF.cont)}</td><td class="n"></td></tr>` : ''}</tbody></table></section>` : `<section class="whole"><h3>Spend by month (with contingency)</h3>
    <p class="small">For bridge drawdowns and cash planning. Assumes trades are paid as work is done.</p>
    <table class="wt"><thead><tr><th>Month</th><th class="n">Spend</th><th class="n">Cumulative</th></tr></thead><tbody>
    ${(() => { let c = 0, shown = 0; return Object.keys(prog.months).sort().map((m, i, all) => { c += prog.months[m]; const to = i === all.length - 1 ? t.total : Math.round(c), here = to - shown; shown = to; return `<tr><td>${monthName(m)}</td><td class="n">${gbp(here)}</td><td class="n">${gbp(to)}</td></tr>`; }).join(''); })()}</tbody></table></section>`)(contractFlow(P, prefs, prog))}` : ''}
    <h2 class="pbb">3. Detailed schedule of works</h2>
    <p class="small">Quantities measured on site and approximate; contractors to verify before ordering. Rates are estimates unless marked quoted.</p>
    ${roomSections.map(x => { const ph = photosFor(x.r), d = x.r ? dims(x.r) : null; return `<section class="room-sec"><h3>${esc(x.name)} <small>${d && d.lw ? `${f2(d.L)} × ${f2(d.W)} × ${heightTxt(x.r, d, ' m')}` : d && d.has ? f1(d.floor) + ' m²' : ''}</small><span class="rtot">${gbp(x.ws.reduce((s, w) => s + line(w), 0))}</span></h3>
      ${x.r?.notes ? `<p class="small cond"><b>Notes:</b> ${esc(x.r.notes)}</p>` : ''}${x.r ? dampTxt(x.r) : ''}${table(x.ws)}
      ${ph.length ? `<div class="pgrid three">${ph.map(photoFig).join('')}</div>` : ''}</section>`; }).join('')}
    ${materials(P).length ? `<h3>Materials estimate</h3><p class="small">Rough take-off from the measured rooms, including waste allowances.</p>${materialsHtml(P)}` : ''}
    <h2 class="pbb">4. Risks and issues</h2>
    ${issues.length ? `<p class="small">Flagged on the viewing checklist. "In the schedule" means works to deal with it are priced above.</p><table class="wt"><thead><tr><th>Issue</th><th>Note</th><th>In the schedule</th></tr></thead><tbody>${issues.map(([k, c]) => { const cw = CHECK_WORKS[k] && cwOf(P, k), inS = cw && cw.some(x => cwPriced(P, k, x)); return `<tr><td>${esc(k.split('|')[1])}<br><small>${esc(k.split('|')[0])}</small></td><td>${esc(c.note || '')}</td><td>${inS ? '<span class="chip done">Priced</span>' : cw ? '<span class="chip red">Not priced</span>' : '<small>Not a works item</small>'}</td></tr>`; }).join('')}</tbody></table>` : '<p class="small">No issues flagged on the viewing checklist.</p>'}
    ${openDefects(P).length ? `<h3>Defects logged on survey</h3><table class="wt"><thead><tr><th>Rating</th><th>Element</th><th>Defect</th></tr></thead><tbody>${openDefects(P).sort((a, b) => b.sev - a.sev).map(x => `<tr><td><span class="chip ${x.sev === 3 ? 'red' : x.sev === 2 ? 'recommended' : 'optional'}">${x.sev} ${sevOf(x.sev)[0]}</span></td><td>${esc(x.element)}<br><small>${esc(P.rooms.find(r => r.id === x.roomId)?.name || 'Whole house')}</small></td><td>${esc(x.desc)}</td></tr>`).join('')}</tbody></table>` : ''}
    <h2>5. Assumptions and exclusions</h2>
    <ul class="small">
      <li id="sowrates">Rates as at ${monYr(await ratesAt())}. Prices are planning estimates from guide rates for Liverpool and must be replaced by contractor quotations. Figures are the total payable: where a contractor is VAT registered, their quote should include VAT, as it cannot be reclaimed.</li>
      <li>A ${prefs.contingency}% contingency covers hidden defects. Structural works, asbestos removal, drainage and party wall matters are excluded unless listed.</li>
      <li>Building Control notification for rewiring, boiler and window replacement to be provided by competent-person scheme installers.</li>
      <li>Electrical (EICR), gas safety and EPC certificates to be issued on completion. Smoke and CO alarms to current regulations.</li>
      <li>Programme assumes vacant possession, materials available, and no major hold-ups between trades.</li>
    </ul>
    <footer class="pfoot">${footWho(prefs, prefs.preparer && 'Prepared by ' + prefs.preparer)}Schedule of works · ${esc(P.p.address)} · Internal estimate, not a contract</footer>
  </article>`;
  document.getElementById('doprint').onclick = async () => {
    await Promise.all([...document.querySelectorAll('.print img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    printPage(`${P.p.address} - ${document.querySelector('.phead h1').textContent}`);
  };
}

// Save notes while typing (not only on blur), and flush when the app is hidden or the phone locks.
const AUTOSAVE = '#rf input, #rf textarea, #qn, .util input:not([type=date]), .cnote, #wnote, .witem [data-f=spec]';
let saveTimer;
document.addEventListener('input', e => {
  if (!e.target.matches?.(AUTOSAVE)) return;
  clearTimeout(saveTimer);
  const t = e.target; saveTimer = setTimeout(() => { if (t.isConnected) t.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: 'typing' })); }, 800);
});
// Every other field saves when you leave it, so on hiding, whatever is part-typed is saved as if you had
let typing = null;
document.addEventListener('input', e => { if (e.target.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea')) typing = e.target; }, true);
document.addEventListener('change', e => { if (e.target === typing) typing = null; }, true);
const flush = () => { const t = typing; if (t?.isConnected) { clearTimeout(saveTimer); t.dispatchEvent(new Event('change', { bubbles: true })); } };
// Words in a money or number box would be read as 0, wiping the figure that was there. They're refused before the screen's own code sees them:
// a box that saves as you go gets its old figure back, one with a Save button keeps the words until they're put right. Sizes have their own
// message, and meter readings are kept as typed.
const NUM_BOX = ':is(input[inputmode=decimal], input[inputmode=numeric]):not([data-size], [data-f=reading], [name=reading], .mval, #dampf input)';
// These can't be below nothing. The rest may (a credit from a builder, a refund, a target you'd accept a loss on), or say so themselves
const NO_NEG = `[name=asking], [name=price], [name=budget], [data-t=rent], [data-t=deposit], [data-dep], [data-och], #dff [name=cost], #offf [name=amount], #compadd [name=area], #refif input, ${['price', 'rent', 'worksManual', 'gdv', 'sdltOverride', 'reservation', 'pack', 'legal', 'survey', 'months', 'holdMonth', 'bridgeCosts', 'refiCosts', 'insurance', 'licence'].flatMap(k => [`[data-d=${k}]`, `[name=d_${k}]`]).join(', ')}`;
const RANGE_OK = '[data-t=keysN], [data-t=rentDay], [name=beds]', RANGE = /\d\s*k?\s*(?:-|–|—|to|or)\s*£?\s*\d/i;
// A rent is for a month, unless it says a week (52 of them over 12 months) or a year. Returns { month, a, said }, or null if the words after the figure aren't known
const RENT_BOX = '[data-t=rent], [data-d=rent], #ownf [name=rent]';
function rentIn(v) {
  const m = String(v).trim().toLowerCase().replace(/(\d)\s+(?=\d{3}\b)/g, '$1').match(/^([-−£\s]*[\d.,]*\d)(\s*k\b)?\s*(.*)$/); if (!m) return null;
  const n = num(m[1].replace('−', '-').replace(/\s/g, '') + (m[2] ? 'k' : '')), u = m[3].replace(/[.()]/g, '').replace(/^(?:\/|a |per |each |every )\s*/, '').trim();
  if (/^(?:|m|pm|pcm|mo|mth|month|monthly|cm|(?:cal|calendar) month)$/.test(u)) return { month: n, a: '', n };
  const a = /^(?:w|wk|week|weekly|pw|p\/w)$/.test(u) ? 'week' : /^(?:y|yr|year|yearly|pa|p\/a|annum|annually)$/.test(u) ? 'year' : ''; if (!a) return null;
  return { month: Math.round((a === 'week' ? n * 52 / 12 : n / 12) * 100) / 100, a, n };
}
// why a box can't be used as typed: '' = it can, else words | range | neg | rent
const numWhy = el => { const v = el.value?.trim(); if (!v || el.disabled || !el.matches?.(NUM_BOX)) return '';
  return !/\d/.test(v) ? 'words' : RANGE.test(v) && !el.matches(RANGE_OK) ? 'range' : /^[£\s]*[-−–]/.test(v) && el.matches(NO_NEG) ? 'neg' : el.matches(RENT_BOX) && !rentIn(v) ? 'rent' : ''; };
const notNum = el => !!numWhy(el);
// "150 a week" becomes the monthly figure, and the sum is shown. rentSaid: for Tenancy, which is drawn again after a rent is saved
let rentSaid = null;
function rentFix(el) {
  if (!el.matches?.(RENT_BOX) || !el.value.trim()) return; el._rentsaid?.remove(); rentSaid = null; const r = rentIn(el.value); if (!r) return;
  if (!r.a) { if (/[a-z]/i.test(el.value)) el.value = String(r.n); return; } // 1.2k, 700 pcm: just the figure
  el.value = String(r.month); const txt = `${rateTxt(r.n)} a ${r.a} = ${rateTxt(r.month)} a month`, p = el._rentsaid = document.createElement('p'); rentSaid = { month: r.month, txt, at: location.hash };
  p.className = 'hint rentsaid'; p.setAttribute('role', 'status'); p.textContent = txt; (el.closest('.row2, .row3') || el.closest('label') || el).after(p);
}
const lastGood = new WeakMap(), hasSave = f => !!f && [...f.elements].some(b => b.type === 'submit');
const numErrOff = el => { if (el.getAttribute('aria-invalid')) { el.removeAttribute('aria-invalid'); el._numerr?.remove(); } };
function numErr(el) {
  const bad = el.value.trim().slice(0, 40), keep = hasSave(el.form), was = lastGood.get(el) ?? el.defaultValue, why = numWhy(el), one = bad.match(/[\d.,]*\d\s*k?/i)?.[0].trim();
  numErrOff(el); if (!keep) el.value = was;
  const m = el._numerr = document.createElement('p'); m.className = 'bad small numerr'; m.setAttribute('role', 'alert');
  const now = keep ? 'Nothing has been saved.' : was ? `${was} is kept.` : 'The box is left empty.';
  m.textContent = { range: `“${bad}” is more than one figure. ${now} Type just one, like ${one}.`, neg: `“${bad}” is less than nothing. ${now} Type it without the minus.`,
    rent: `“${bad}” isn't clear. ${now} Type the rent for a month, or say a week or a year: 650, 150 a week or 7800 a year.` }[why] || `“${bad}” isn't a number. ${now} Type it in figures, like 850 or 85k.`;
  el.setAttribute('aria-invalid', 'true'); (el.closest('.row2, .row3, .wsub, .lrow, .stage-row') || el.closest('label') || el).after(m);
}
document.addEventListener('focusin', e => { if (e.target.matches?.(NUM_BOX) && !notNum(e.target)) lastGood.set(e.target, e.target.value); });
document.addEventListener('input', e => { if (e.target.matches?.(NUM_BOX) && !notNum(e.target)) numErrOff(e.target); }, true);
document.addEventListener('change', e => { const el = e.target; if (!el.matches?.(NUM_BOX)) return;
  if (notNum(el)) { e.stopImmediatePropagation(); numErr(el); } else { rentFix(el); lastGood.set(el, el.value); } }, true);
// A date typed by hand passes through years like 0002 on its way to 2026: nothing sees it until the year is finished, and one left unfinished goes back
const dateWas = new WeakMap(), partDate = el => el.type === 'date' && !!el.value && el.value < '1900';
document.addEventListener('focusin', e => { if (e.target.type === 'date' && !partDate(e.target)) dateWas.set(e.target, e.target.value); });
document.addEventListener('change', e => { if (partDate(e.target)) e.stopImmediatePropagation(); else if (e.target.type === 'date') dateWas.set(e.target, e.target.value); }, true);
document.addEventListener('focusout', e => { if (partDate(e.target)) { e.target.value = dateWas.get(e.target) ?? ''; toast('That date had no full year, so it was put back'); } });
document.addEventListener('submit', e => { const bad = [...e.target.elements].filter(notNum); if (!bad.length) return [...e.target.elements].forEach(rentFix);
  e.preventDefault(); e.stopImmediatePropagation(); bad.forEach(numErr); bad[0].focus(); }, true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
window.addEventListener('pagehide', flush);

// Report photos: a marked-up copy stands in for its original, and each photo prints with its caption and date
function withoutMarkedOriginals(list) { const marked = new Set(list.map(p => p.markedFrom).filter(Boolean)); return list.filter(p => !marked.has(p.id)); }
// photos saved before v44 have no taken field, so they keep the plain date they were added
const photoWhen = p => p.taken ? `taken ${dmyt(p.taken)}${p.takenSrc === 'file' ? ' (file date)' : ''}` : 'taken' in p ? `added ${dmy(p.created)}` : dmy(p.created);
const photoFig = p => `<figure>${p.blob ? `<img ${hi(p)} alt="">` : `<p class="small nophoto">${p.updatedAt ? 'This photo has not downloaded to this phone yet.' : 'This photo is not on this phone. It may have been deleted, or not have downloaded yet.'}</p>`}<figcaption class="pcap">${esc(p.caption || p.prompt || '')}${p.caption || p.prompt ? ' · ' : ''}${photoWhen(p)}${p.late ? ' · ' + p.late : ''}</figcaption></figure>`;

// ---------- photo markup ----------
function markupPhoto(P, p) {
  const m = modal(`<h3>Mark up photo</h3>
  <div class="seg mk-tools" role="group" aria-label="Markup tool">${[['pen', ic('pencil', 's') + ' Draw'], ['arrow', ic('move-up-right', 's') + ' Arrow'], ['circle', ic('circle', 's') + ' Circle'], ['text', ic('type', 's') + ' Text']].map(([k, l], i) => `<button data-tool="${k}" class="${i === 1 ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="btnrow mk-cols">${['#e5322d', '#f5c518', '#ffffff', '#2f7de1'].map((c, i) => `<button class="swatch ${i ? '' : 'on'}" data-col="${c}" style="background:${c}" aria-label="Colour"></button>`).join('')}<button class="btn small" id="mkundo">${ic('undo-2', 's')} Undo</button></div>
  <div class="rwrap"><canvas id="mkc"></canvas></div>
  <button class="btn primary block" id="mksave">Save as new photo</button>`, true);
  const c = m.querySelector('#mkc'), ctx = c.getContext('2d');
  let img, tool = 'arrow', col = '#e5322d', shapes = [], cur = null;
  const lw = () => Math.max(4, c.width / 180);
  const drawShape = s => {
    ctx.strokeStyle = ctx.fillStyle = s.col; ctx.lineWidth = lw(); ctx.lineCap = ctx.lineJoin = 'round';
    if (s.t === 'pen') { ctx.beginPath(); s.pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); }
    if (s.t === 'arrow') { const { a, b } = s; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const ang = Math.atan2(b.y - a.y, b.x - a.x), h = lw() * 4; ctx.beginPath(); ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - h * Math.cos(ang - 0.45), b.y - h * Math.sin(ang - 0.45)); ctx.lineTo(b.x - h * Math.cos(ang + 0.45), b.y - h * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill(); }
    if (s.t === 'circle') { const { a, b } = s; ctx.beginPath(); ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2 || 1, Math.abs(b.y - a.y) / 2 || 1, 0, 0, 7); ctx.stroke(); }
    if (s.t === 'text') { const fs = c.width / 22; ctx.font = `700 ${fs}px -apple-system, sans-serif`; ctx.lineWidth = fs / 6; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(s.text, s.a.x, s.a.y); ctx.fillText(s.text, s.a.x, s.a.y); }
  };
  const redraw = () => { if (!img) return; ctx.drawImage(img, 0, 0, c.width, c.height); shapes.forEach(drawShape); if (cur) drawShape(cur); };
  (async () => { img = await createImageBitmap(p.blob).catch(async () => { const i = new Image(); i.src = photoUrl(p, true); await i.decode(); return i; }); c.width = img.width; c.height = img.height; redraw(); })();
  const pos = e => { const b = c.getBoundingClientRect(); return { x: (e.clientX - b.left) * c.width / b.width, y: (e.clientY - b.top) * c.height / b.height }; };
  c.style.touchAction = 'none';
  c.onpointerdown = e => {
    e.preventDefault(); const a = pos(e);
    if (tool === 'text') { askText({ title: 'Label', label: 'Label text', ok: 'Add label' }).then(t => { if (t) { shapes.push({ t: 'text', col, a, text: t }); redraw(); } }); return; }
    cur = tool === 'pen' ? { t: 'pen', col, pts: [a] } : { t: tool, col, a, b: a }; c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = e => { if (!cur) return; const q = pos(e); if (cur.t === 'pen') cur.pts.push(q); else cur.b = q; redraw(); };
  c.onpointerup = () => { if (cur) { shapes.push(cur); cur = null; redraw(); } };
  m.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { tool = b.dataset.tool; m.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x === b)); });
  m.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { col = b.dataset.col; m.querySelectorAll('[data-col]').forEach(x => x.classList.toggle('on', x === b)); });
  m.querySelector('#mkundo').onclick = () => { shapes.pop(); redraw(); };
  m.querySelector('#mksave').onclick = async () => {
    if (!shapes.length) { m.close(); return; }
    const blob = await toBlob(c, 0.85); const thumb = await toBlob(scaled(c, 360), 0.7);
    const { id, blob: _b, thumb: _t, uploaded, updatedAt, ...meta } = p;
    await db.put('photos', { ...meta, id: uid(), created: new Date().toISOString(), caption: p.caption ? p.caption + ' (marked up)' : 'Marked up', markedFrom: p.id, blob, thumb });
    toast('Marked-up copy saved'); m.close(); render();
  };
}

// ---------- materials ----------
function materials(P) {
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  const sum = keys => P.works.filter(w => keys.includes(w.key)).reduce((s, w) => s + workQty(w, roomById[w.roomId]), 0);
  const out = [];
  const add = (item, qty, unit, note) => { if (qty > 0) out.push({ item, qty, unit, note }); };
  const paint = sum(['paint']);
  if (paint) { const l = paint * 2 / 12; add('Emulsion (2 coats)', Math.ceil(l), 'litres', `≈ ${Math.ceil(l / 10)} × 10 L tubs; plus ${Math.ceil(paint / 12 / 10)} × 10 L for mist coat`); }
  const skim = sum(['skimw', 'skimc', 'ceilpb']), hack = sum(['hackoff']);
  add('Multi-finish plaster 25 kg', Math.ceil((skim + hack) / 10), 'bags', 'about 10 m² per bag at 2 mm');
  add('Hardwall / bonding 25 kg', Math.ceil(hack / 3), 'bags', 'about 3 m² per bag at 11 mm');
  add('Plasterboard 2400 × 1200 × 12.5 mm', Math.ceil(sum(['ceilpb']) * 1.1 / 2.88), 'sheets', 'ceilings, 10% waste');
  const carpet = sum(['carpet']); add('Carpet', Math.ceil(carpet * 1.15), 'm²', '15% waste (4 m / 5 m roll widths)'); add('Underlay', Math.ceil(carpet * 1.1), 'm²', '');
  const lvt = sum(['lvt']); add('LVT / vinyl', Math.ceil(lvt * 1.1), 'm²', `≈ ${Math.ceil(lvt * 1.1 / 2.2)} packs of 2.2 m²`);
  const sk = sum(['skirting']); add('Skirting board', Math.ceil(sk * 1.1 / 4.2), 'lengths', '4.2 m lengths, 10% waste');
  const doors = sum(['door']); add('Internal doors and lining sets', Math.round(doors), 'each', 'plus hinges, handles, latches'); add('Architrave', Math.ceil(doors) * 3, 'lengths', '3 × 4.2 m per door, both sides');
  add('Wall tiles', Math.ceil(sum(['tiling']) * 1.1), 'm²', '10% waste; adhesive and grout');
  add('DPC injection cream 1 L', Math.ceil(sum(['damp']) / 6), 'cartridges', 'about 6 m of single-brick wall each');
  add('Radiators with TRVs', Math.round(sum(['rad'])), 'each', 'size to room heat loss');
  add('Sockets / light fittings', Math.round(sum(['socket']) + sum(['light'])), 'each', '');
  add('Interlinked smoke / heat alarms', Math.round(sum(['alarm'])), 'each', 'plus CO alarm by boiler');
  return out;
}
function materialsHtml(P) {
  const ms = materials(P); if (!ms.length) return '';
  return `<table class="wt"><thead><tr><th>Material</th><th class="n">Qty</th><th>Unit</th><th>Notes</th></tr></thead><tbody>${ms.map(x => `<tr><td>${esc(x.item)}</td><td class="n">${x.qty}</td><td>${esc(x.unit)}</td><td class="small">${esc(x.note)}</td></tr>`).join('')}</tbody></table>`;
}

// ---------- snagging ----------
async function tabSnags(P, el) {
  const snags = (await db.byProp('snags', P.p.id)).sort((a, b) => a.created.localeCompare(b.created)); track(...snags);
  const room = id => P.rooms.find(r => r.id === id)?.name || 'General';
  const group = st => snags.filter(s => (s.status || 'open') === st);
  const keep = routeState.snagKeep?.pid === P.p.id ? routeState.snagKeep : {}; // the room and trade stay as they were for the next one
  const card = s => { const ph = P.photos.find(p => p.id === s.photoId), af = P.photos.find(p => p.id === s.afterId), st = s.status || 'open';
    return `<div class="card snag ${s.rag}" data-sid="${s.id}">
      ${ph ? `<img src="${photoUrl(ph)}" data-view="${ph.id}" alt="">` : ''}
      <div class="snag-b">${st === 'signed' ? `<b>${esc(s.desc)}</b>` : `<button type="button" class="snagedit" data-act="edit" aria-label="Edit: ${esc(s.desc)}"><b>${esc(s.desc)}</b>${ic('pencil', 's')}</button>`}<div class="muted">${esc(room(s.roomId))}${s.trade ? ' · ' + esc(s.trade) : ''} · ${dmy(s.created)}${s.due && s.status !== 'signed' ? ` · <span class="${s.due < today() ? 'bad' : ''}">fix by ${dmy(s.due)}</span>` : ''}</div>
      ${af ? `<div class="snagaf"><img src="${photoUrl(af)}" data-view="${af.id}" alt=""><small class="okc">After</small></div>` : ''}
      <div class="btnrow">${s.status === 'signed' ? `<span class="tag ok">${ic('check')}Signed off ${dmy(s.signedAt)}</span>` : s.status === 'fixed' ? `<button class="btn small primary" data-act="sign">Sign off</button>${af ? '' : `<button class="btn small" data-act="after">${ic('camera', 's')} After photo</button>`}<button class="btn small" data-act="reopen">Reopen</button>` : `<button class="btn small primary" data-act="fixed">Mark fixed</button><button class="btn small" data-act="fixedph">${ic('camera', 's')} Fixed, with photo</button>`}<button class="x" data-act="del" aria-label="Delete snag">${ic('trash-2')}</button></div></div></div>`; };
  el.innerHTML = `<p class="hint">Log defects during works and at handover. Must fix means before letting.</p>
  <form id="snf" class="form inline">
    <label>What's wrong?<input name="desc" placeholder="e.g. socket loose" required></label>
    <div class="row2"><select name="roomId" aria-label="Room"><option value="">General</option>${P.rooms.map(r => `<option value="${r.id}" ${keep.roomId === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
    <select name="rag" aria-label="Priority"><option value="r">Must fix</option><option value="a" selected>Fix soon</option><option value="g">Cosmetic</option></select></div>
    <div class="row2"><label>Trade<input name="trade" placeholder="Any" list="trades" value="${esc(keep.trade || '')}"></label><label>Fix by<input type="date" name="due"></label></div>${keep.pid ? '<p class="hint">The room and trade stay as they were, for the next one.</p>' : ''}<datalist id="trades">${[...new Set(WORK_ITEMS.map(w => w.trade).filter(Boolean))].map(t => `<option>${esc(t)}</option>`).join('')}</datalist>
    <div class="btnrow grow"><button class="btn primary" name="act" value="photo">${ic('camera')} Add with photo</button><button class="btn" name="act" value="nophoto">Add without</button></div>
  </form>
  ${[['open', 'Open'], ['fixed', 'Fixed, awaiting sign-off'], ['signed', 'Signed off']].map(([k, l]) => group(k).length ? `<h3>${l} <span class="pill plain ${k === 'open' ? 'bought' : k === 'signed' ? 'let' : ''}">${group(k).length}</span></h3><div class="cards">${group(k).map(card).join('')}</div>` : '').join('')}
  ${snags.length ? `<a class="btn block" href="#/p/${P.p.id}/print/snags">${ic('file-text')} Snagging list PDF for the builder</a>` : `<div class="empty" style="margin-top:14px">${ic('clipboard-check')}<b>No snags logged</b><p>Add defects as you find them during works and at handover.</p></div>`}`;
  const f = document.getElementById('snf'), drop = keepDraft(f, `snag:${P.p.id}`);
  f.onsubmit = async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(f));
    const s = { id: uid(), propertyId: P.p.id, desc: fd.desc, roomId: fd.roomId || null, rag: fd.rag, trade: fd.trade, due: fd.due || '', status: 'open', created: new Date().toISOString() };
    if (e.submitter?.value === 'photo') {
      const files = await pickPhotos();
      if (files.length) { const before = new Set(P.photos.map(p => p.id)); await savePhotoFiles(files, { propertyId: P.p.id, roomId: s.roomId, stage: 'during', prompt: 'Snag', snagId: s.id });
        const ph = (await db.byProp('photos', P.p.id)).find(p => !before.has(p.id) && p.snagId === s.id); if (ph) s.photoId = ph.id; }
    }
    await db.put('snags', s); drop(); routeState.snagKeep = { pid: P.p.id, roomId: s.roomId, trade: s.trade }; render();
  };
  const edit = s => {
    const m = modal(`<h3>Edit this snag</h3><form class="form" id="sned"><label>What's wrong?<textarea name="desc" rows="2" required>${esc(s.desc)}</textarea></label>
      <label>Room<select name="roomId"><option value="">General</option>${P.rooms.map(r => `<option value="${r.id}" ${s.roomId === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>
      <label>Priority<select name="rag">${[['r', 'Must fix'], ['a', 'Fix soon'], ['g', 'Cosmetic']].map(([k, l]) => `<option value="${k}" ${s.rag === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="row2"><label>Trade<input name="trade" list="trades" value="${esc(s.trade || '')}"></label><label>Fix by<input type="date" name="due" value="${esc(s.due || '')}"></label></div><button class="btn primary block">Save</button></form>`);
    m.querySelector('#sned').onsubmit = async e => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target)); if (!fd.desc.trim()) return;
      Object.assign(s, fd, { desc: fd.desc.trim(), roomId: fd.roomId || null }); await saveRec('snags', s); for (const p of P.photos.filter(p => p.snagId === s.id && (p.roomId || null) !== s.roomId)) { p.roomId = s.roomId; await saveRec('photos', p); } m.close(); toast('Saved'); render(); };
  };
  // the photo of the fix is stage 'during', like the one of the snag: an 'after' one would go into the check-in inventory
  const afterShot = async s => { const files = await pickPhotos(); if (!files.length) return false; const pid = uid();
    await savePhotoFiles(files.slice(0, 1), { id: pid, propertyId: P.p.id, roomId: s.roomId || null, stage: 'during', prompt: 'Snag fixed', snagId: s.id }); if (!await db.get('photos', pid)) return false; s.afterId = pid; return true; };
  el.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
    const s = snags.find(x => x.id === b.closest('[data-sid]').dataset.sid), a = b.dataset.act;
    if (a === 'del') return delUndo('snags', s, 'Snag');
    if (a === 'edit') return edit(s);
    if (['after', 'fixedph'].includes(a) && !await afterShot(s)) return;
    if (a === 'fixed' || a === 'fixedph') { s.status = 'fixed'; s.fixedAt = new Date().toISOString(); }
    if (a === 'sign') { s.status = 'signed'; s.signedAt = new Date().toISOString(); }
    if (a === 'reopen') { s.status = 'open'; }
    await saveRec('snags', s); render();
  });
  bindViewer(P);
}

// ---------- inventory: condition and cleanliness per item, then check-out against it ----------
const COND = ['New', 'Good', 'Fair', 'Poor'], CLEAN = ['Professionally cleaned', 'Clean', 'Fair', 'Dirty'];
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const invEls = r => r.type === 'external' ? INV_ELEMENTS.external : [...INV_ELEMENTS.base, ...(INV_ELEMENTS[r.type] || [])];
function invOf(P) { return P.p.inv || (P.p.inv = { date: '', rooms: {}, out: { date: '', items: {} } }); }
// a room's items, made from the standard list the first time (kept once anything is recorded)
function invItems(P, r) { const inv = invOf(P); return inv.rooms[r.id] || (inv.rooms[r.id] = invEls(r).map(n => ({ id: uid(), name: n }))); }
const invRecorded = it => !!(it.c || it.cl || it.n);
const outChanged = (it, o) => !!o && (COND.indexOf(o.c) > COND.indexOf(it.c) || CLEAN.indexOf(o.cl) > CLEAN.indexOf(it.cl) || num(o.charge) > 0);
// the check-in's rooms for the locked views: as locked with corrections applied, then any room made since
const lockRooms = P => { const inv = P.p.inv || {}, L = lockOf(P), l = L?.rooms || []; return L ? [...l, ...P.rooms.filter(r => !l.some(x => x.id === r.id))].map((r, i) => ({ ...r, since: i >= l.length, items: nowItems(inv, i < l.length ? r : { id: r.id }) })) : P.rooms.map(r => ({ ...r, items: inv.rooms?.[r.id] || [] })); };
const CORR_F = { c: 'Condition', cl: 'Cleanliness', n: 'Notes', item: 'Item added', date: 'Check-in date', sign: 'Signed again' };
const tenSay = x => `${TEN_LOCK[x.k] || 'Tenancy detail'} changed from ${esc(tenVal(x.k, x.from) || 'blank')} to ${esc(tenVal(x.k, x.to) || 'blank')} on ${dmy(x.at)}`;
const recSay = (x, P) => `${esc(recLabel(x.k))} changed from ${esc(recVal(P, x.k, x.from) || 'blank')} to ${esc(recVal(P, x.k, x.to) || 'blank')} on ${dmy(x.at)}`;
const corrCells = (x, P) => { if (x.f === 'tc') return `<td colspan="3" class="tcrow"><small>Tenant's comment</small><br>${esc(x.to || '')}</td>`; if (x.f === 'ten' || x.f === 'rec') return `<td colspan="3">${x.f === 'ten' ? tenSay(x) : recSay(x, P)}</td>`; const v = t => x.f === 'date' && t ? dmy(t) : esc(t || (x.f === 'item' ? '' : 'blank')); return `<td>${x.item ? esc(x.item) + '<br>' : ''}<small>${CORR_F[x.f] || ''}</small></td><td>${v(x.from)}</td><td>${v(x.to)}${x.f === 'sign' ? '<br>' + signImg({ ...x, name: x.to }) : ''}</td>`; };
async function tabInventory(P, el) {
  const inv = invOf(P), L = lockOf(P), locked = !!L, late = L ? lateOf(P, L) : [];
  const mode = locked && routeState.invMode === 'out' ? 'out' : 'in', fix = locked && mode === 'in' && routeState.invFix === P.p.id, ro = locked && !fix;
  const out = inv.out || (inv.out = { date: '', items: {} }), oSigns = signsOf(out), oro = mode === 'out' && oSigns.length > 0, seen = outNow(P), later = mode === 'out' ? outLater(P) : []; // a signed check-out is read-only until somebody says it has to change
  const rooms = locked ? lockRooms(P) : P.rooms.map(r => ({ ...r, items: invItems(P, r) })), roomName = id => rooms.find(r => r.id === id)?.name || '';
  const inPh = L ? L.photos : tenPhotos(P, 'after'), outPh = tenPhotos(P, 'checkout');
  // typed on another phone after the lock: the merge kept it out of the locked copy, so say so rather than lose it quietly
  const stray = L ? Object.values(inv.rooms || {}).flat().filter(x => { const y = rooms.flatMap(r => r.items).find(z => z.id === x.id); return y ? ['c', 'cl', 'n'].some(k => (x[k] || '') !== (y[k] || '') && !corrOf(inv).some(c => c.itemId === x.id && c.f === k)) : invRecorded(x); }) : [];
  const sel = (attr, id, list, v, dis) => `<select data-${attr}="${id}" aria-label="${attr === 'c' || attr === 'oc' ? 'Condition' : 'Cleanliness'}" ${dis ? 'disabled' : ''}><option value="">${attr.endsWith('c') ? 'Condition' : 'Clean?'}</option>${list.map(x => `<option ${v === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  const charges = outDed(P);
  // v55: photos of the item itself (itemId), and for a charge at check-out the claim behind it
  const itemBtns = (it, r, o) => { const st = mode === 'in' ? 'after' : 'checkout', n = P.photos.filter(p => p.itemId === it.id && p.stage === st && (mode === 'in' || tenPhotos(P, 'checkout').includes(p))).length, c = o?.claim;
    const ph = !oro && P.rooms.some(x => x.id === r.id) && (mode === 'out' || !ro || locked) ? `<button type="button" class="btn small" data-itph="${it.id}" data-rid="${r.id}" aria-label="Photo of ${esc(it.name)}">${ic('camera', 's')}${n ? ` ${n}` : ''}</button>` : '';
    const cl = mode === 'out' && (!oro || c) ? `<button type="button" class="btn small" data-claim="${it.id}" data-rid="${r.id}">${c ? `Claim: ${esc(c.cat || 'Other')}` : num(o?.charge) ? 'Say why' : 'Claim from deposit'}</button>` : '';
    return ph || cl || (mode === 'out' && num(o?.charge) && !c?.why) ? `<div class="itbtns">${ph}${cl}${mode === 'out' && num(o?.charge) && !String(c?.why || '').trim() ? '<small class="warn noreason">No reason given yet</small>' : ''}</div>` : ''; };
  // v55: what the tenant says about a room once they have the record. Each comment is an addendum entry with its date; the locked entries don't change
  const tcHtml = r => { const l = corrOf(inv).filter(x => x.f === 'tc' && x.roomId === r.id); return `<div class="tcom">${l.map(x => `<p class="small"><b>Tenant, ${dmyt(x.at)}:</b> ${esc(x.to)}</p>`).join('')}<form class="inline" data-tc="${r.id}"><input name="t" maxlength="500" placeholder="Tenant comments on this room" aria-label="Tenant comments on ${esc(r.name)}" required><button class="btn small">Add</button></form></div>`; };
  const corrHtml = () => { const C = corrOf(inv); return C.length ? `<h3>Corrections since the lock</h3><div class="tablewrap"><table class="wt"><thead><tr><th>Made on</th><th>What</th><th>Was</th><th>Now</th></tr></thead><tbody>${C.map(x => `<tr><td>${dmyt(x.at)}<br><small>${esc(roomName(x.roomId))}</small></td>${corrCells(x, P)}</tr><tr class="why"><td colspan="4">${fix ? `<label>Why (optional)<input data-why="${x.id}" value="${esc(x.why || '')}" maxlength="200" placeholder="Printed beside the correction"></label>` : x.why ? `<small>Why: ${esc(x.why)}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>` : ''; };
  // who has signed, and the buttons to sign. Only once it is locked: what they sign then can't change
  const signsHtml = () => { const S = mode === 'out' ? oSigns : signsOf(L), again = corrOf(inv).filter(x => x.f === 'sign'), has = r => S.some(x => x.role === r);
    return `<div class="formcard" id="signs"><b>Sign on the phone</b><p class="hint">${mode === 'out' ? 'Optional, once everything is noted. Signing holds the check-out as it is.' : 'Optional. They sign the locked record above, and it prints in the signature boxes.'} Otherwise the PDF has boxes to sign by hand.</p>
      ${S.map(x => `<div class="signrow">${signImg(x)}<span><b>${esc(x.name)}</b><small>${SIGN_ROLE[x.role] || ''} · ${dmyt(x.at)}${again.some(c => c.signId === x.id) ? ' · signed again since' : ''}</small></span>${mode === 'in' ? `<button type="button" class="btn small" data-resign="${x.id}">Sign again</button>` : ''}</div>`).join('')}
      <div class="btnrow grow"><button type="button" class="btn" data-sign="tenant">${ic('pencil', 's')} ${has('tenant') ? 'Another tenant signs' : 'Tenant signs'}</button>${has('landlord') ? '' : `<button type="button" class="btn" data-sign="landlord">${ic('pencil', 's')} Landlord or agent signs</button>`}</div>
      ${oro ? '<button type="button" class="btn small" id="ochange">Change the check-out</button><p class="hint">They would have to sign again. What they signed stays in the report, marked as signed before the change.</p>' : ''}</div>`; };
  el.innerHTML = `
  <div class="seg" role="group" aria-label="Inventory stage"><button data-im="in" aria-pressed="${mode === 'in'}" class="${mode === 'in' ? 'on' : ''}">Check-in</button><button data-im="out" aria-pressed="${mode === 'out'}" class="${mode === 'out' ? 'on' : ''}" ${locked ? '' : 'disabled'}>Check-out</button></div>
  <div class="formcard" id="invhead">${mode === 'in' ? `
    <div class="row2"><label>Check-in date<input type="date" data-ih="date" value="${esc((L ? nowDate(inv, L) : inv.date) || '')}" ${ro ? 'disabled' : ''}></label><label>Tenant(s)<input value="${esc(P.p.tenancy?.tenants || '')}" disabled placeholder="Set in Tenancy"></label></div>
    ${locked ? `<p class="okc small">${ic('check', 's')} Check-in locked ${dmyt(L.at)}, with ${L.photos.length} photo${L.photos.length === 1 ? '' : 's'}.</p>
      ${fix ? `<div class="callout a"><b>Making corrections.</b> The locked entry stays on the record. Each change you make is listed under it with today's date, and prints on the inventory.</div>`
        : `<p class="hint">The app keeps the items and photos as they were when you locked them. A correction, a photo added now, or a change to the tenancy details, meter readings or documents given, is listed separately with its own date.</p>`}
      <button type="button" class="btn small" id="invfix">${fix ? 'Finish corrections' : 'Correct a mistake'}</button>
      <div class="row2" id="invsent"><label>Sent to the tenant on<input type="date" data-sent="date" value="${esc(inv.sent?.date || '')}"></label><label>How<select data-sent="how"><option value="">—</option>${DOC_HOW.map(([k, l]) => `<option value="${k}" ${inv.sent?.how === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      ${inv.sent?.date ? `<p class="hint">Comments asked for by ${dmy(addDays(inv.sent.date, 7))}. The tenant's comments go in each room below, dated, as an addendum.</p>` : ''}`
      : `<p class="hint">Record each item's condition and cleanliness on the day, with After photos. Take the meter readings too, on Utilities. Then lock it: the items, photos, readings and tenancy details are kept as they are, the PDF shows the lock date, and check-out compares against it. Once it is locked, the tenant and you can sign on this phone.</p><button type="button" class="btn primary block" id="invlock" ${inv.date ? '' : 'disabled'}>${ic('check')} Lock the check-in record${inv.date ? '' : ' (set the date first)'}</button>`}`
    : `<div class="row2"><label>Check-out date<input type="date" data-oh="date" value="${esc(seen.date)}" ${oro ? 'disabled' : ''}></label><label>Proposed deductions<input value="${gbpp(charges)}" disabled></label></div>
    <div class="row2"><label>Keys returned<input data-ok="n" inputmode="numeric" value="${esc(seen.keys.n ?? '')}" placeholder="e.g. 4" ${oro ? 'disabled' : ''}></label><label>Which keys<input data-ok="what" value="${esc(seen.keys.what ?? '')}" placeholder="e.g. 2 front, 1 back, 1 window" ${oro ? 'disabled' : ''}></label></div>
    <p class="hint">Note what's worse than at check-in, allowing for fair wear and tear, then tap Same as check-in for the rest of the room. Put a figure against anything you'll claim from the deposit.</p>`}</div>
  ${stray.length ? `<div class="callout a" id="invstray"><b>${stray.length} item${stray.length === 1 ? ' was' : 's were'} changed on another phone after the lock:</b> ${esc(stray.map(x => x.name + (invRecorded(x) ? ` (${[x.c, x.cl, x.n].filter(Boolean).join(', ')})` : '')).join('; '))}. ${stray.length === 1 ? "It isn't" : "They aren't"} in the locked record. If ${stray.length === 1 ? "it's" : "they're"} right, add ${stray.length === 1 ? 'it' : 'them'} as corrections.</div>` : ''}
  ${mode === 'in' && (inv.lockAlt || []).length ? `<div class="callout a" id="invalt"><span><b>This check-in was locked on two phones before they synced.</b> The ${signsOf(L).length ? 'signed' : 'earlier'} one, locked ${dmyt(L.at)}, stands. The other is kept, and the inventory PDF lists what differs.</span></div>` : ''}
  ${later.length ? `<div class="callout a" id="outstray"><span><b>${later.length} thing${later.length === 1 ? ' was' : 's were'} changed after this was signed:</b> ${esc(later.map(x => `${x[1]} (${x[3] || 'blank'})`).join('; '))}. What was signed is shown here and in the report, with the change${later.length === 1 ? '' : 's'} listed after it. To take ${later.length === 1 ? 'it' : 'them'} in, tap Change the check-out, then have it signed again.</span></div>` : ''}
  ${locked && mode === 'in' ? signsHtml() : ''}
  <div id="corrs">${mode === 'in' ? corrHtml() : ''}</div>
  ${rooms.map(r => { const items = r.items, done = items.filter(mode === 'in' ? invRecorded : it => outDone(seen.items[it.id])).length, nph = (mode === 'in' ? inPh : outPh).filter(p => p.roomId === r.id).length, nl = mode === 'in' ? late.filter(p => p.roomId === r.id).length : 0;
    return `<details class="card invroom" data-rid="${r.id}" ${routeState.openInv === r.id ? 'open' : ''}><summary><b>${esc(r.name)}</b><small class="muted">${r.since ? 'not in the locked check-in' : `${done}/${items.length} ${mode === 'in' ? 'recorded' : 'checked'}`} · ${nph} ${mode === 'in' ? 'After' : 'check-out'} photo${nph === 1 ? '' : 's'}${nl ? `, ${nl} added since` : ''}</small></summary>
      ${mode === 'in' && !locked ? `<button type="button" class="btn small" data-iall="${r.id}">${ic('check', 's')} Fill blanks as Good and Clean</button>` : ''}
      ${mode === 'out' && !oro && items.some(it => invRecorded(it) && !outDone(out.items[it.id])) ? `<button type="button" class="btn small" data-osame="${r.id}">${ic('check', 's')} ${done ? 'The rest is' : 'All'} the same as check-in</button>` : ''}
      <div class="invitems">${items.map(it => { const o = seen.items[it.id] || {};
        return `<div class="invit ${mode === 'out' && outChanged(it, seen.items[it.id]) ? 'worse' : ''}" data-iid="${it.id}"><b>${esc(it.name)}</b>
        ${mode === 'in' ? `<div class="row2">${sel('c', it.id, COND, it.c, ro)}${sel('cl', it.id, CLEAN, it.cl, ro)}</div><input data-n="${it.id}" value="${esc(it.n || '')}" placeholder="Notes: marks, make, colour" aria-label="Notes" ${ro ? 'disabled' : ''}>`
          : `<small class="muted">In: ${esc([it.c, it.cl, it.n].filter(Boolean).join(', ') || 'not recorded')}${it.fixed ? ` (corrected ${dmy(it.fixed)})` : ''}</small><div class="row2">${sel('oc', it.id, COND, o.c, oro)}${sel('ocl', it.id, CLEAN, o.cl, oro)}</div><div class="row2"><input data-on="${it.id}" value="${esc(o.n || '')}" placeholder="What's changed" aria-label="Check-out notes" ${oro ? 'disabled' : ''}><input data-och="${it.id}" inputmode="decimal" value="${esc(o.charge || '')}" placeholder="Charge £" aria-label="Deduction £" ${oro ? 'disabled' : ''}></div>`}
        ${itemBtns(it, r, o)}</div>`; }).join('')}</div>
      ${mode === 'in' && locked ? tcHtml(r) : ''}
      ${mode === 'in' && !ro ? `<form class="inline invadd" data-radd="${r.id}"><input name="name" placeholder="e.g. Curtain pole" aria-label="Add an item to ${esc(r.name)}" required><button class="btn small">${ic('plus', 's')} Add</button></form>` : ''}
      ${!oro && P.rooms.some(x => x.id === r.id) ? `<button type="button" class="btn small block" data-iph="${r.id}">${ic('camera', 's')} Add ${mode === 'in' ? locked ? 'photos (dated after check-in)' : 'After photos' : 'check-out photos'}</button>` : ''}</details>`; }).join('')}
  ${mode === 'out' ? signsHtml() : ''}
  <div class="btnrow grow"><a class="btn" href="#/p/${P.p.id}/print/inventory">${ic('file-text')} Inventory PDF</a>${locked ? `<a class="btn" href="#/p/${P.p.id}/print/checkout">${ic('file-text')} Check-out report</a>` : ''}</div>`;
  // one locked before v44 gets its own copy the first time anything is saved to it
  const save = () => { const i = invOf(P); if (lockAt(i) && !i.lock) i.lock = structuredClone(L); return saveProp(P, ['inv']); };
  const correct = x => { const i = invOf(P), id = uid(); i.corr = [...(i.corr || []), { id, at: nowIso(), ...x }]; return id; };
  el.querySelectorAll('[data-im]').forEach(b => b.onclick = () => { routeState.invMode = b.dataset.im; render(); });
  el.querySelectorAll('details.invroom').forEach(d => d.addEventListener('toggle', () => { if (d.open) routeState.openInv = d.dataset.rid; }));
  const item = id => { const all = locked ? lockRooms(P) : Object.values(invOf(P).rooms).map(items => ({ items })); for (const r of all) { const it = r.items.find(x => x.id === id); if (it) return { it, r }; } return {}; };
  el.addEventListener('focusin', e => { e.target._corr = null; });
  // signed since this screen was drawn, here or on another phone? Then nothing more goes into it
  const nowSigned = async () => { const p = await db.get('properties', P.p.id); if (!p || !outSigned({ p }) || outSigned(P)) return false; toast(SIGNED_OUT, undefined, undefined, FAIL_MS); render(); return true; };
  el.onchange = async e => {
    if (oro || mode === 'out' && await nowSigned()) return;
    const t = e.target, ds = t.dataset, inv = invOf(P), out = inv.out || (inv.out = { date: '', items: {} }); out.items ||= {}; // read again: a save or a sync can replace them
    if (ds.ih && t.value && out.date && t.value > out.date && !sureOf(`Check-in on ${dmy(t.value)} is after check-out, on ${dmy(out.date)}.`)) { t.value = (L ? nowDate(inv, L) : inv.date) || ''; return; }
    if (ds.ih && !sureOf(dateDoubt('checkin', t.value))) { t.value = (L ? nowDate(inv, L) : inv.date) || ''; return; }
    if (ds.sent) { if (ds.sent === 'date' && t.value > today() && !sureOf(`${dmy(t.value)} is in the future.`)) { t.value = inv.sent?.date || ''; return; } inv.sent = { ...(inv.sent || {}), [ds.sent]: t.value }; await save(); toast('Saved'); render(); return; }
    if (ds.why) { const c = inv.corr?.find(x => x.id === ds.why); if (c) { c.why = t.value.trim(); await save(); toast('Saved'); } return; }
    if (locked && (ds.ih || ds.c || ds.cl || ds.n)) {
      if (!fix) return;
      const f = ds.ih ? 'date' : ds.c ? 'c' : ds.cl ? 'cl' : 'n', { it, r } = ds.ih ? {} : item(ds[f]), old = inv.corr?.find(x => x.id === t._corr); if (!ds.ih && !it) return;
      const from = old ? old.from : (ds.ih ? nowDate(inv, L) : it[f]) || '';
      // a date wheel, or the app being hidden mid-word, saves more than once: still the one correction
      if (old && t.value !== from) Object.assign(old, { to: t.value, at: nowIso() });
      else if (old) inv.corr = inv.corr.filter(x => x !== old);
      else if (t.value !== from) t._corr = correct({ f, from, to: t.value, ...(it ? { itemId: it.id, item: it.name, roomId: r.id } : {}) });
      await save(); document.getElementById('corrs').innerHTML = corrHtml(); const id = t._corr || corrOf(invOf(P)).pop()?.id; if (t.tagName === 'SELECT') t._corr = null;
      toast('Correction recorded', { label: 'Say why', fn: () => { const i = document.querySelector(`[data-why="${CSS.escape(id || '')}"]`); i?.scrollIntoView({ block: 'center' }); i?.focus({ preventScroll: true }); } }); return;
    }
    if (ds.ih) inv.date = t.value;
    else if (ds.ok) { out.keys = { ...(out.keys || {}), [ds.ok]: t.value.trim() }; }
    else if (ds.oh) { const d = nowDate(inv, L); if (t.value && d && t.value < d && !sureOf(`Check-out on ${dmy(t.value)} is before check-in, on ${dmy(d)}.`)) { t.value = out.date || ''; return; } out.date = t.value; }
    else if (ds.c) item(ds.c).it.c = t.value; else if (ds.cl) item(ds.cl).it.cl = t.value; else if (ds.n) item(ds.n).it.n = t.value;
    else { const id = ds.oc || ds.ocl || ds.on || ds.och; if (!id) return; const o = Object.hasOwn(out.items, id) ? out.items[id] : out.items[id] = {};
      if (ds.oc) o.c = t.value; else if (ds.ocl) o.cl = t.value; else if (ds.on) o.n = t.value; else o.charge = decNum(t.value) || '';
      t.closest('.invit').classList.toggle('worse', outChanged(item(id).it, o)); }
    await save();
    if (ds.ih || ds.och) render();
  };
  el.querySelectorAll('[data-iall]').forEach(b => b.onclick = async () => { const n = inPh.filter(p => p.roomId === b.dataset.iall).length;
    if (n < 2 && !confirm(`${rooms.find(r => r.id === b.dataset.iall)?.name || 'This room'} has ${n ? 'only 1 photo' : 'no photos'}. A "Good and Clean" with no photo behind it carries little weight in a deposit dispute.\n\nFill the blanks as Good and Clean anyway?`)) return;
    for (const it of invOf(P).rooms[b.dataset.iall] || []) { it.c ||= 'Good'; it.cl ||= 'Clean'; } routeState.openInv = b.dataset.iall; await save(); render(); });
  // what's been noted already stays; an item with nothing recorded at check-in has nothing to be the same as
  el.querySelectorAll('[data-osame]').forEach(b => b.onclick = async () => { if (await nowSigned()) return; const o = invOf(P).out.items;
    for (const it of lockRooms(P).find(r => r.id === b.dataset.osame)?.items || []) if (invRecorded(it) && !outDone(o[it.id])) o[it.id] = { c: it.c || '', cl: it.cl || '', ...(it.c || it.cl ? {} : { n: 'Same as check-in' }) };
    routeState.openInv = b.dataset.osame; await save(); render(); });
  el.querySelectorAll('[data-tc]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const v = new FormData(f).get('t').trim(), rid = f.dataset.tc; if (!v) return;
    correct({ f: 'tc', roomId: rid, item: "Tenant's comment", from: '', to: v }); routeState.openInv = rid; await save(); toast("Added to the addendum as the tenant's comment"); render(); });
  el.querySelectorAll('[data-radd]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const n = new FormData(f).get('name').trim(), rid = f.dataset.radd; if (!n) return;
    if (locked) correct({ f: 'item', itemId: uid(), item: n, roomId: rid, from: '', to: n }); else invOf(P).rooms[rid].push({ id: uid(), name: n }); routeState.openInv = rid; await save(); render(); });
  el.querySelectorAll('[data-iph]').forEach(b => b.onclick = async () => {
    const files = await pickPhotos({ multiple: true }); if (!files.length) return;
    await savePhotoFiles(files, { propertyId: P.p.id, roomId: b.dataset.iph, stage: mode === 'in' ? 'after' : 'checkout', prompt: mode === 'in' ? 'Inventory' : 'Check-out' });
    routeState.openInv = b.dataset.iph; render();
  });
  el.querySelectorAll('[data-itph]').forEach(b => b.onclick = async () => { if (mode === 'out' && await nowSigned()) return;
    const files = await pickPhotos({ multiple: true }); if (!files.length) return; const it = item(b.dataset.itph).it;
    await savePhotoFiles(files, { propertyId: P.p.id, roomId: b.dataset.rid, itemId: b.dataset.itph, stage: mode === 'in' ? 'after' : 'checkout', prompt: mode === 'in' ? 'Inventory' : 'Check-out', caption: it?.name || '' });
    routeState.openInv = b.dataset.rid; render(); });
  el.querySelectorAll('[data-claim]').forEach(b => b.onclick = async () => { const id = b.dataset.claim, it = item(id).it; if (!it) return; routeState.openInv = b.dataset.rid;
    if (oro) return void modal(`<h3>Claim: ${esc(it.name)}</h3>${claimTxt(seen.items[id]) ? `<p>${claimTxt(seen.items[id])}</p>` : ''}<p class="hint">The check-out is signed. To change the claim, tap Change the check-out.</p>`);
    if (await nowSigned()) return; const y = await claimSheet(P, it, b.dataset.rid, invOf(P).out.items[id]); if (!y) return;
    const o2 = invOf(P).out, x = (o2.items ||= {})[id] ||= {}; x.claim = y.claim; x.charge = y.charge; await save(); render(); });
  const lk = document.getElementById('invlock'); if (lk) lk.onclick = async () => {
    // photos taken or added more than a day after the check-in date: say so, and mark them or move the date, before they go into the record as check-in photos
    const d0 = invOf(P).date, lateIn = d0 ? inPh.filter(p => !p.lateIn && photoDay(p) > addDays(d0, 1)) : [];
    if (lateIn.length) { const last = lateIn.map(photoDay).sort().pop(), how = await choose(`<h3>${lateIn.length} photo${lateIn.length === 1 ? ' is' : 's are'} dated after check-in</h3><p>The check-in date is ${dmy(d0)}, but ${lateIn.length === 1 ? 'this photo was' : 'these photos were'} taken or added more than a day later (up to ${dmy(last)}). A tenant's representative checks this first.</p>`,
        [['mark', `Mark ${lateIn.length === 1 ? 'it' : 'them'} "added after check-in"`], ['date', `Change the check-in date to ${dmy(last)}`]]);
      if (!how) return;
      if (how === 'mark') { for (const p of lateIn) await db.update('photos', p.id, cur => cur && { ...cur, lateIn: true }); }
      else { invOf(P).date = last; await save(); } }
    // a photo marked "added after check-in" that is within a day of the check-in date as it is now (the date was corrected since): unmark it, so it goes in the record (v55)
    const d1 = invOf(P).date; if (d1) for (const p of inPh.filter(p => p.lateIn && photoDay(p) <= addDays(d1, 1))) await db.update('photos', p.id, cur => cur && { ...cur, lateIn: false });
    const all = rooms.flatMap(r => r.items), blank = all.filter(x => !invRecorded(x)).length, soon = dateDoubt('checkin', invOf(P).date);
    if (!confirm(`${soon ? `${soon}\n\n` : ''}Lock the check-in record?${blank ? `\n\n${blank} of ${all.length} items have nothing recorded.` : ''}${Object.keys(recNow(P)).some(k => k[0] === 'm') ? '' : '\n\nNo check-in meter reading has been added on Utilities.'}\n\nIt can't be unlocked. After this a change is listed as a correction with its date, and the photos in it can't be deleted.`)) return;
    await save(); const F = await loadProp(P.p.id); if (!F) return; // what's stored now, so photos and rooms from another phone are in it
    if (!lockAt(F.p.inv)) { for (const r of F.rooms) invItems(F, r); F.p.inv.lock = { ...mkLock(F, F.p.inv.lockedAt = nowIso(), p => !p.lateIn, await getPrefs()), rec: recNow(F) }; await saveProp(F, ['inv']); toast('Check-in record locked'); }
    render(); };
  // the record as stored now, not the screen's copy: the pad can be open while a sync brings something in, even the end of the tenancy
  const sign = async (role, old) => {
    const outG = old || mode !== 'out' ? [] : outGaps(P), gaps = old ? '' : mode === 'out' ? [outBlank(P), ...outG].filter(Boolean).join('; ') : inBlank(L); if (gaps && !confirm(`${cap1(gaps)}. ${mode === 'out' ? 'These are' : 'The count is'} printed beside the signature.\n\nSign anyway?`)) return;
    const isOut = mode === 'out', tn = P.p.tenancy?.tenants || '', prefs = await getPrefs(), one = !/[,&/]|\band\b/i.test(tn) && !signsOf(isOut ? out : L).some(x => x.role === 'tenant');
    const s = await signPad({ role, again: !!old, name: old ? old.name : role === 'tenant' ? one ? tn : '' : prefs.preparer || '', choice: isOut && role === 'tenant' && !old, read: () => readFirst(P, isOut),
      what: isOut ? `I have seen this check-out report, with proposed deductions of <b>${gbpp(charges)}</b>.` : `I agree that the check-in inventory, as locked on <b>${dmyt(L.at)}</b>, is a fair record of the property and its contents at the start of the tenancy.` });
    if (!s) return; const F = await loadProp(P.p.id), i = F?.p.inv; if (!F) return;
    if (lockAt(i) !== L.at) return void modal('<h3>Not saved</h3><p>This inventory was changed on another phone while you were signing. Look at it again, then sign.</p>');
    if (isOut && !alike(outNow(F).items, outNow(P).items)) { render(); return void modal('<h3>Not saved</h3><p>The check-out was changed on another phone while you were signing. Look at it again, then sign.</p>'); }
    if (!i.lock) i.lock = lockOf(F); // one locked before v44 gets its own copy first
    const x = { id: uid(), at: nowIso() }, o = i.out ||= { date: '', items: {} };
    if (isOut && !(outSigned(F) && o.rec)) o.rec = outRec(F, prefs); // what they are signing for: these entries, photos and readings
    if (!isOut && !i.lock.rec) Object.assign(i.lock, { rec: recNow(F), recAt: x.at });
    if (old) i.corr = [...(i.corr || []), { ...x, f: 'sign', signId: old.id, item: SIGN_ROLE[old.role] || '', from: `${old.name}, ${dmyt(old.at)}`, to: s.name, img: s.img, ...(s.why ? { why: s.why } : {}) }];
    else { const to = isOut ? o : i.lock; to.signs = [...(to.signs || []), { ...x, role, name: s.name, img: s.img, ...(isOut ? { rec: o.rec.at, ded: Object.values((o.rec.items || o.items || {})).reduce((t, y) => t + num(y?.charge), 0), ...(outG.length ? { gaps: outG } : {}), ...(s.say ? { say: s.say } : {}) } : {}) }]; }
    if (!isOut && role === 'tenant') { F.p.tenancy ||= { docs: {} }; (F.p.tenancy.docs ||= {}).inv = true; }
    await saveProp(F, ['inv', 'tenancy']); toast('Signature saved'); render(); };
  el.querySelectorAll('[data-sign]').forEach(b => b.onclick = () => sign(b.dataset.sign));
  el.querySelectorAll('[data-resign]').forEach(b => b.onclick = () => { const x = signsOf(L).find(y => y.id === b.dataset.resign); if (x) sign(x.role, x); });
  const oc = document.getElementById('ochange'); if (oc) oc.onclick = async () => {
    if (!confirm('Change the check-out? It has been signed, so it will need signing again. The signatures it has stay in the report, marked as signed before the change.')) return;
    const at = nowIso(); for (const x of invOf(P).out.signs || []) if (!x.off) x.off = at; invOf(P).out.rec = null; delete invOf(P).out.recAlt; await save(); render(); };
  const fx = document.getElementById('invfix'); if (fx) fx.onclick = () => { routeState.invFix = fix ? null : P.p.id; render(); };
}

// ---------- tenancy: who's in, the deposit and the paperwork ----------
const TEN_DOCS = [['statement', 'Written statement of tenancy terms given (on or before the start)'], ['gsc', 'Gas safety certificate given'], ['eicr', 'EICR given'], ['epc', 'EPC given'], ['h2r', 'How to Rent guide given (if still required for this tenancy)'], ['pi', 'Deposit prescribed information served'], ['inv', 'Inventory signed by the tenant'], ['alarms', 'Smoke and CO alarms tested on day one'], ['meters', 'Meter readings taken and suppliers told'], ['keys', 'Keys handed over and recorded']];
// The paperwork list follows the tenancy's start date (v54). From the Renters' Rights Act start date: written information before the tenancy is agreed, no How to Rent.
// Before it: How to Rent at the start, and the Information Sheet for tenancies already running. The wording is kept neutral: it couldn't be checked against GOV.UK when
// this was written, so the screen says to check there
const RRA_START = '2026-05-01';
const tenDocs = (t, wales) => { const L = TEN_DOCS.filter(([k]) => !['statement', 'h2r'].includes(k)), rest = L.slice(0, 3), after = L.slice(3);
  if (wales) return [['statement', 'Written statement of the occupation contract given'], ...rest, ...after.filter(([k]) => k !== 'info')];
  return t?.start && t.start < RRA_START ? [['statement', 'Written statement of tenancy terms given'], ...rest, ['h2r', 'How to Rent guide given at the start'], ['info', 'Information Sheet given (tenancy agreed before 1 May 2026)'], ...after]
    : [['statement', 'Written information given before the tenancy was agreed'], ...rest, ...after]; };
// a tick on the list: when and how it was given. Kept beside the ticks (docs stays true/false, so older copies read it as before)
const DOC_HOW = [['email', 'email'], ['hand', 'hand'], ['post', 'post']];
const docAt = (t, k) => t?.docsAt?.[k] || null, docAtTxt = x => x ? `${x.date ? dmy(x.date) : 'date not recorded'}${x.how ? ` by ${({ email: 'email', hand: 'hand', post: 'post' })[x.how] || esc(x.how)}` : ''}` : '';
const CERT_FOR = { gsc: ['gsc', 'gas safety certificate'], eicr: ['eicr', 'EICR'], epc: ['epc', 'EPC'] };
const SCHEMES = ['DPS', 'TDS', 'mydeposits'];
const RTR_HOW = ['Online check (share code)', 'Manual check of original documents', 'Identity service provider (digital check)'];
// v55: the deposit at the end. t.depEnd = { s: '' proposed | agreed | disputed, on, ref }. Agreed: back to the tenant within 10 days (check the scheme's rules on GOV.UK)
// the current tenancy's, and any ended with the deposit agreed but not yet recorded as returned: the reminder outlives End tenancy (CTO v55 check F7)
const depRets = p => [{ t: p.tenancy || {}, past: false }, ...(Array.isArray(p.pastTen) ? p.pastTen : []).filter(x => x?.id).map(t => ({ t, past: true }))].map(x => ({ ...x, by: depRetBy(x.t) })).filter(x => x.by);
const depEndOf = t => t?.depEnd || {}, depRetBy = t => { const d = depEndOf(t); return d.s === 'agreed' && /^\d{4}-\d{2}-\d{2}$/.test(d.on || '') && !t.depReturnedOn ? addDays(d.on, 10) : ''; };
const depOver = P => { const d = num(P.p.tenancy?.deposit), x = outDed(P); return d > 0 && x > d ? `The proposed deductions (${gbpp(x)}) are more than the deposit (${gbpp(d)}). The scheme can only pay out what it holds: anything over that would have to be asked of the tenant separately.` : ''; };
function depEndHtml(P) {
  const t = P.p.tenancy || {}, d = depEndOf(t), ded = outDed(P), by = depRetBy(t);
  return `<h3>Deposit at the end</h3><div class="card form" id="depend"><p>Proposed deductions <b>${gbpp(ded)}</b>${num(t.deposit) ? ` from a <b>${gbpp(num(t.deposit))}</b> deposit` : ''}.</p>${depOver(P) ? `<p class="hint warn" id="depover">${depOver(P)}</p>` : ''}
    <div class="row2"><label>Where it stands<select data-de="s"><option value="">Proposed to the tenant</option><option value="agreed" ${d.s === 'agreed' ? 'selected' : ''}>Agreed</option><option value="disputed" ${d.s === 'disputed' ? 'selected' : ''}>Disputed</option></select></label>${d.s ? `<label>${d.s === 'agreed' ? 'Agreed on' : 'Disputed on'}<input type="date" data-de="on" value="${esc(d.on || '')}"></label>` : ''}</div>
    ${d.s === 'disputed' ? `<label>Scheme case reference<input data-de="ref" value="${esc(d.ref || '')}"></label><p class="hint">The scheme's dispute service decides. Send it the check-in, the check-out report and the claim summary.</p>` : ''}
    ${by ? `<p class="hint" id="retby">Return the deposit by <b>${dmy(by)}</b>: 10 days from agreement. It is on Home and in the calendar file. Check the scheme's rules on GOV.UK.</p>` : ''}</div>`;
}
// Housing Act 2004 s.213: within 30 days beginning with the day it was received, so that day is day 1
const depositBy = received => addDays(received, 29);
// Tenant Fees Act caps, weeks of rent to the penny below (never rounded up past the cap)
const rentWeeks = (rent, n) => Math.floor(rent * 12 * n * 100 / 52 + 1e-6) / 100;
// the most deposit that can be taken in England: 5 weeks' rent, or 6 where the rent is £50,000 a year or more
const depCap = rent => { const n = Math.round(rent * 1200) >= 5000000 ? 6 : 5; return { n, cap: rentWeeks(rent, n) }; };
// Dates that are possible but unlikely are asked about, never refused. '' = nothing to ask
const FAR = 10, farDate = d => !!d && (d < addMonths(today(), -12 * FAR) || d > addMonths(today(), 12 * FAR));
function dateDoubt(k, d, start = '') {
  if (!d) return '';
  if (k === 'depProtected' && d > today()) return `${dmy(d)} is in the future. Is the deposit protected yet?`;
  if (k === 'depReturnedOn' && d > today()) return `${dmy(d)} is in the future. Has the deposit gone back yet?`;
  if (['rtr', 'depReturnedOn'].includes(k) && start && (k === 'rtr' ? d > start : d < start)) return k === 'rtr' ? `The right to rent check is dated ${dmy(d)}, after the tenancy started on ${dmy(start)}. It is normally done before the tenancy starts. Check the date.` : `${dmy(d)} is before the tenancy started, on ${dmy(start)}.`;
  if (k === 'rtr' && d > today()) return `${dmy(d)} is in the future. Has the right to rent check been done yet?`;
  if (k === 'cert' && d > today()) return `${dmy(d)} is in the future. A certificate carries the date it was issued. Check the date.`;
  if (k === 'checkin' && d > today()) return `Check-in on ${dmy(d)} is in the future. Check the date.`;
  if (k === 'end' && start && d < start) return `${dmy(d)} is before the tenancy started, on ${dmy(start)}.`;
  if (['start', 'end'].includes(k) && farDate(d)) return `${dmy(d)} is more than ${FAR} years from today. Check the year.`;
  return '';
}
// the day a photo was taken, else the day it was added
const photoDay = p => String(p.taken || p.created || '').slice(0, 10);
// a question with two or more answers, in the app's own dialog. Resolves to the key picked, or null if it is closed
function choose(html, opts) {
  return new Promise(res => { let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    const m = modal(`${html}<div class="btnrow grow" id="choose">${opts.map(([k, l], i) => `<button type="button" class="btn ${i ? '' : 'primary'} block" data-choose="${k}">${esc(l)}</button>`).join('')}<button type="button" class="btn block" data-choose="">Cancel</button></div>`);
    m.querySelectorAll('[data-choose]').forEach(b => b.onclick = () => { fin(b.dataset.choose || null); m.close(); }); m.addEventListener('close', () => fin(null)); });
}
const sureOf = q => !q || confirm(`${q}\n\nTap OK to keep it, or Cancel to change it.`);
// What happened to the deposit when a tenancy ended: sent back, when, and kept. Kept with the tenancy, so with the past record too
const typedNum = v => String(v ?? '').trim() !== '';
const depBack = (t, id = '') => { const f = (k, l, x) => `<label>${l}<input data-dep="${k}" value="${esc(t[k] ?? '')}" ${x}></label>`;
  return `<div class="row2">${f('depReturned', 'Deposit returned £', 'inputmode="decimal"')}${f('depReturnedOn', 'Date returned', 'type="date"')}</div>${f('depKept', 'Amount kept £', 'inputmode="decimal"')}${depOdd(t) ? `<p class="hint warn"${id && ` id="${id}"`}>${depOdd(t)}</p>` : ''}`; };
const depOdd = t => { const d = num(t.deposit), sum = num(t.depReturned) + num(t.depKept); return d > 0 && (typedNum(t.depReturned) || typedNum(t.depKept)) && Math.abs(sum - d) >= .005 ? `Returned and kept come to ${rateTxt(sum)}, but the deposit was ${rateTxt(d)}. Check the figures.` : ''; };
const depTxt = t => [typedNum(t.depReturned) && `${rateTxt(num(t.depReturned))} returned${t.depReturnedOn ? ` on ${dmy(t.depReturnedOn)}` : ''}`, typedNum(t.depKept) && `${rateTxt(num(t.depKept))} kept`].filter(Boolean).join(', ').replace(/^(.+)$/, 'Deposit: $1');
// one of those boxes changed. false: they took it back
function depSet(t, x) {
  const k = x.dataset.dep; if (k === 'depReturnedOn' && !sureOf(dateDoubt(k, x.value, t.start))) { x.value = t[k] || ''; return false; }
  t[k] = k === 'depReturnedOn' ? x.value : typedNum(x.value) ? decNum(x.value) : ''; return true;
}
// what is still open as a tenancy ends. Said, never refused
function endDoubts(P) {
  const t = P.p.tenancy || {}, inv = P.p.inv, out = inv?.out || {}, ded = outDed(P), kept = num(t.depKept);
  return [lockAt(inv) && !signsOf(out).length && (hasOut({ inv }) ? "The check-out isn't signed." : 'No check-out has been recorded.'),
    ded > 0 && (!typedNum(t.depKept) ? `${gbpp(ded)} of proposed deductions is still open: no amount kept is recorded.` : Math.abs(kept - ded) >= .5 && `The proposed deductions are ${gbpp(ded)}, but ${gbpp(kept)} is down as kept.`),
    num(t.deposit) > 0 && !typedNum(t.depReturned) && Math.abs(kept - num(t.deposit)) >= .005 && `Nothing is recorded as returned from the ${rateTxt(num(t.deposit))} deposit.`, depOdd(t)].filter(Boolean);
}
const pastTen = P => (P.p.pastTen || []).filter(x => x && x.id);
// The deposit against its deadline. bad = missed, whether it is still unprotected or was protected late; null = nothing to say
function depositCheck(t) {
  if (!(num(t.deposit) > 0)) return null;
  const got = t.depReceived, prot = t.depProtected, due = got ? depositBy(got) : '', claim = 'The tenant can claim one to three times the deposit';
  if (!got) return prot ? null : { tone: 'warn', due: '9998', what: 'Deposit not protected', sub: 'Add the date it was received to see the deadline', m: 'Add the date the deposit was received: it has to be protected within 30 days of that.' };
  if (prot && prot < got) return { tone: 'warn', due: '9998', what: 'Deposit dates', sub: `Protected ${dmy(prot)}, before it was received`, m: `The deposit is down as protected on ${dmy(prot)}, before it was received on ${dmy(got)}. Check the dates.` };
  if (prot && prot > due) return { tone: 'bad', due, what: 'Deposit protected late', sub: `Protected ${dmy(prot)}, deadline was ${dmy(due)}`, m: `Deposit protected late: on ${dmy(prot)}, after the deadline of ${dmy(due)}. ${claim}, even though it is protected now. Take advice.` };
  const pi = t.docs?.pi && t.docsAt?.pi?.date; // the prescribed information has the same 30 days
  if (prot && pi && pi > due) return { tone: 'bad', due, what: 'Prescribed information served late', sub: `Served ${dmy(pi)}, deadline was ${dmy(due)}`, m: `Prescribed information served late: on ${dmy(pi)}, after the deadline of ${dmy(due)}. ${claim}. Take advice.` };
  if (prot) return null;
  return due < today() ? { tone: 'bad', due, what: 'Deposit not protected', sub: `Overdue: the deadline was ${dmy(due)}`, m: `Deposit overdue. Protect the deposit and serve the prescribed information now: it had to be done by ${dmy(due)} (30 days, counting the day you received it). ${claim}.` }
    : { tone: 'warn', due, what: 'Deposit not protected', sub: `Protect it by ${dmy(due)}`, m: `Protect the deposit and serve the prescribed information by ${dmy(due)} (30 days, counting the day you received it).` };
}
function tenancyChecks(P) { return [...tenancyChecks0(P), ...(t => { const e = inWales(P.p) ? '' : t.rtrEnds, out = []; // no right to rent checks in Wales
  if (/^\d{4}-\d{2}-\d{2}$/.test(e || '') && e <= addDays(today(), 28)) out.push(['warn', `Right to rent: permission ${e < today() ? 'ended' : 'ends'} ${dmy(e)}. Do a follow-up check${e < today() ? ' now' : ' before then'}. Check what is needed on GOV.UK.`]);
  return out; })(P.p.tenancy || {})]; }
function tenancyChecks0(P) {
  const t = P.p.tenancy || {}, out = [];
  const old = pastTen(P).filter(x => x.deleteAfter && x.deleteAfter <= today()).length;
  if (old) out.push(['warn', `${old} past tenancy record${old > 1 ? 's are' : ' is'} over six years old. Delete ${old > 1 ? 'them' : 'it'} below.`]);
  const rent = num(t.rent), { n, cap } = rent ? depCap(rent) : { cap: 0 };
  if (cap && !inWales(P.p) && Math.round(num(t.deposit) * 100) > Math.round(cap * 100)) out.push(['bad', `Deposit ${rateTxt(t.deposit)} is over the ${n}-week cap of ${rateTxt(cap)} for this rent in England.`]);
  const dep = depositCheck(t); if (dep) out.push([dep.tone, dep.m, dep.tone === 'bad']);
  if (t.start && t.start <= today()) { const miss = tenDocs(t, inWales(P.p)).filter(([k]) => !t.docs?.[k] && k !== 'h2r'); if (miss.length) out.push(['warn', `${miss.length} item${miss.length > 1 ? 's' : ''} on the move-in list not ticked.`]); }
  return out;
}
// ---------- mid-term inspections: { id, date, who, notes, rooms: [{ id, name, text }] } ----------
// Kept inside the tenancy, so they go with it: into the past record when it ends, and out of a deleted property's cloud copy
const inspOf = t => (t?.inspections || []).filter(x => x?.id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
// An inspection: the date, notice given, a note and photos for each room, and when the next is due. A room note can go on Defects (v55)
const inspNotice = (date, time, notice) => { if (!notice || !date) return ''; const h = (new Date(`${date}T${time || '09:00'}`) - new Date(notice)) / 36e5;
  return h < 24 ? `Notice was given ${h < 0 ? 'after the visit' : `${Math.max(0, Math.round(h))} hour${Math.round(h) === 1 ? '' : 's'} before`}. Tenants are normally owed at least 24 hours' written notice: check the tenancy agreement and GOV.UK.` : ''; };
async function inspForm(P, x) {
  const prefs = await getPrefs(), iid = x?.id || uid(), said = id => x?.rooms?.find(r => r.id === id) || {}, gone = (x?.rooms || []).filter(r => !P.rooms.some(y => y.id === r.id)); // a room deleted since keeps its note
  const nph = rid => P.photos.filter(p => p.inspId === iid && p.roomId === rid).length;
  const m = modal(`<h3>${x ? 'Edit the inspection' : 'Add an inspection'}</h3><form class="form" id="inspf"><div class="row2"><label>Date<input type="date" name="date" value="${esc(x?.date || today())}" required></label><label>Time (optional)<input type="time" name="time" value="${esc(x?.time || '')}"></label></div>
    <div class="row2"><label>Notice given on<input type="datetime-local" name="notice" value="${esc(x?.notice || '')}"></label><label>Who inspected<input name="who" value="${esc(x ? x.who || '' : prefs.preparer || '')}"></label></div>
    <p class="hint warn" id="inotice" role="status">${inspNotice(x?.date, x?.time, x?.notice)}</p>
    <label>Notes<textarea name="notes" rows="3" placeholder="e.g. clean and well kept, small leak under the sink">${esc(x?.notes || '')}</textarea></label>
    ${P.rooms.length ? `<details ${x?.rooms?.length ? 'open' : ''}><summary>Room by room: notes and photos</summary>${P.rooms.map(r => { const o = said(r.id); return `<div class="iroom"><label>${esc(r.name)}<input data-ir="${r.id}" value="${esc(o.text || '')}"></label><div class="btnrow"><button type="button" class="btn small" data-irph="${r.id}">${ic('camera', 's')} Photo <span>${nph(r.id) || ''}</span></button>${o.defectId ? '<small class="okc">On Defects</small>' : `<label class="tick small"><input type="checkbox" data-idef="${r.id}"> Log as a defect</label>`}</div></div>`; }).join('')}</details>` : ''}
    <label>Next inspection due<input type="date" name="next" value="${esc(x?.next || '')}" placeholder="${esc(addMonths(x?.date || today(), 3))}"></label>
    <button class="btn primary block">Save</button></form>`);
  const f = m.querySelector('#inspf'), warn = () => { const v = Object.fromEntries(new FormData(f)); m.querySelector('#inotice').textContent = inspNotice(v.date, v.time, v.notice); };
  f.addEventListener('change', e => { if (['date', 'time', 'notice'].includes(e.target.name)) warn(); if (e.target.name === 'date' && !f.next.value) f.next.value = addMonths(e.target.value, 3); });
  if (!x?.next) f.next.value = addMonths(x?.date || today(), 3);
  m.querySelectorAll('[data-irph]').forEach(b => b.onclick = async () => { const files = await pickPhotos({ multiple: true }); if (!files.length) return; const rid = b.dataset.irph, n = m.querySelector(`[data-ir="${CSS.escape(rid)}"]`).value.trim();
    await savePhotoFiles(files, { propertyId: P.p.id, roomId: rid, stage: 'inspection', inspId: iid, prompt: 'Inspection', caption: n }); P.photos = await db.byProp('photos', P.p.id); b.querySelector('span').textContent = nph(rid); });
  f.onsubmit = async e => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target));
    if (!sureOf(fd.date > today() ? `${dmy(fd.date)} is in the future.` : dateDoubt('start', fd.date))) return;
    const T = P.p.tenancy ||= { docs: {} }, newD = [];
    const rooms = P.rooms.map(r => { const text = m.querySelector(`[data-ir="${CSS.escape(r.id)}"]`).value.trim(), o = said(r.id), y = { id: r.id, name: r.name, text, ...(o.defectId ? { defectId: o.defectId } : {}) };
      if (text && m.querySelector(`[data-idef="${CSS.escape(r.id)}"]`)?.checked) { const ph = P.photos.filter(p => p.inspId === iid && p.roomId === r.id).sort((a, b) => String(b.created).localeCompare(String(a.created)))[0];
        const d = { id: uid(), element: /mould|damp|condensation|leak/i.test(text) ? 'Damp' : 'Other', roomId: r.id, desc: text, sev: 2, created: nowIso(), from: 'inspection', ...(ph ? { photoId: ph.id } : {}) }; newD.push(d); y.defectId = d.id; }
      return y; }).filter(r => r.text || nph(r.id));
    const y = { id: iid, date: fd.date, ...(fd.time ? { time: fd.time } : {}), ...(fd.notice ? { notice: fd.notice } : {}), ...(fd.next ? { next: fd.next } : {}), who: fd.who.trim(), notes: fd.notes.trim(), rooms: [...rooms, ...gone] };
    T.inspections = [...(T.inspections || []).filter(z => z.id !== y.id), y]; if (newD.length) P.p.defects = [...(P.p.defects || []), ...newD];
    await saveProp(P, newD.length ? ['tenancy', 'defects'] : ['tenancy']); m.close(); toast(newD.length ? `Inspection saved, and ${newD.length === 1 ? 'a defect' : newD.length + ' defects'} logged` : 'Inspection saved'); render(); };
}
async function renderInspection(P, prefs, id) {
  const past = pastTen(P).find(t => inspOf(t).some(x => x.id === id)), t = past || P.p.tenancy, x = inspOf(t).find(y => y.id === id); if (!x) { location.replace(`#/p/${P.p.id}/let`); return; }
  if (past) { P = pastP(P, past); prefs = { ...prefs, ...past.snap?.who }; }
  $app.innerHTML = `<div class="noprint printbar"><a class="btn small" href="#/p/${P.p.id}/let">${ic('chevron-left', 's')} Back</a><button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button></div>
  <article class="print"><header class="phead">${brandHtml(prefs)}<h1>Property inspection</h1><p class="addr">${esc(P.p.address)}${P.p.postcode ? ', ' + esc(P.p.postcode) : ''}</p><p>Inspected ${dmy(x.date)}${x.who ? ' by ' + esc(x.who) : ''}</p></header>${pastNote(P)}
    <table class="wt"><tbody>${t.tenants ? `<tr><td>Tenant(s)</td><td>${esc(t.tenants)}</td></tr>` : ''}${t.start ? `<tr><td>Tenancy start</td><td>${dmy(t.start)}</td></tr>` : ''}<tr><td>Date of inspection</td><td>${dmy(x.date)}${x.time ? ' ' + esc(x.time) : ''}</td></tr>${x.notice ? `<tr><td>Notice given</td><td>${dmyt(x.notice)}</td></tr>` : ''}${x.who ? `<tr><td>Inspected by</td><td>${esc(x.who)}</td></tr>` : ''}${x.next ? `<tr><td>Next inspection due</td><td>${dmy(x.next)}</td></tr>` : ''}</tbody></table>
    <h2>Notes</h2><p>${x.notes ? esc(x.notes).replace(/\n/g, '<br>') : 'No general notes.'}</p>
    ${x.rooms?.length ? `<h2>Room by room</h2><table class="wt"><thead><tr><th>Room</th><th>Note</th></tr></thead><tbody>${x.rooms.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(r.text)}${r.defectId ? '<br><small>Logged as a defect</small>' : ''}</td></tr>`).join('')}</tbody></table>` : ''}
    ${(ph => ph.length ? `<h2>Photographs</h2><div class="pgrid">${ph.map(photoFig).join('')}</div>` : '')(P.photos.filter(p => p.inspId === x.id && p.stage === 'inspection'))}
    <footer class="pfoot">${footWho(prefs)}Inspection · ${esc(P.p.address)}</footer></article>`;
  document.getElementById('doprint').onclick = () => { printPage(`${P.p.address} - Inspection ${x.date}`); };
}
async function tabLet(P, el) {
  const t = P.p.tenancy || (P.p.tenancy = { docs: {} }), W = inWales(P.p);
  const inp = (k, label, extra = '') => `<label>${label}<input data-t="${k}" value="${esc(t[k] ?? '')}" ${extra}></label>`;
  const rentDefault = P.p.deal?.rent ? num(P.p.deal.rent) : '';
  el.innerHTML = `
  ${P.p.status === 'let' ? '' : `<div class="callout i">${ic('info')}<span>Fill this in when you find a tenant. <button type="button" class="btn small" id="setlet">Mark the property as Let</button></span></div>`}
  ${tenancyChecks(P).map(([tone, m]) => `<div class="callout ${tone === 'bad' ? 'r' : 'a'}">${ic('triangle-alert')}<span>${esc(m)}</span></div>`).join('')}
  <a class="todo-row certlink" href="#/p/${P.p.id}/checks/certs"><b>${ic('clipboard-check')}</b><span>Certificates: dates and expiry<br><small>${LET_CERTS.map(([k, l]) => { const v = (P.p.compliance || {})[k] || {}, dd = certDue(COMPLIANCE.find(c => c.key === k), v); return `${l[0].toUpperCase() + l.slice(1)}: ${v.s === 'na' ? 'N/A' : dd ? dd.over ? `<span class="bad">overdue ${dmy(dd.due)}</span>` : `due ${dmy(dd.due)}` : v.s === 'done' ? 'done, no date' : 'not recorded'}${k === 'epc' && epcLow(P.p) ? `, <span class="bad">rated ${epcLow(P.p)}, below E</span>` : ''}`; }).join(' · ')}</small></span>${ic('chevron-right')}</a>
  <form id="tenf" class="form">
    <h3>${W ? 'Contract holder' : 'Tenant'}</h3><div class="formcard">
    ${W ? `<p class="hint" id="walesnote">This house is in Wales, where lettings are occupation contracts with their own rules, including a written statement of the contract and Rent Smart Wales registration and licensing. Check GOV.WALES before each new let.</p>` : ''}
    ${lockAt(P.p.inv) ? '<p class="hint" id="tenlock">The check-in is locked. If you change the name, start date, deposit, keys or documents given here, the inventory keeps what was there and lists the change with today\'s date.</p>' : ''}
    ${inp('tenants', W ? 'Contract holder name(s)' : 'Tenant name(s)')}
    <div class="row2">${inp('phone', 'Phone', 'type="tel"')}${inp('email', 'Email', 'type="email"')}</div>
    ${W ? `<div class="row2">${inp('start', 'Occupation date (contract start)', 'type="date"')}</div>` : `<div class="row2">${inp('start', 'Tenancy start', 'type="date"')}${glWrap(inp('rtr', 'Right to rent checked', 'type="date"'), 'rtr')}</div>
    <div class="row2"><label>How it was checked<select data-t="rtrHow"><option value="">—</option>${RTR_HOW.map(x => `<option ${t.rtrHow === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${inp('rtrEnds', 'Permission ends (if time-limited)', 'type="date"')}</div>`}
    <div class="row2">${inp('keysN', 'Number of keys handed over', 'inputmode="numeric" placeholder="e.g. 4"')}${inp('keysWhat', 'Which keys', 'placeholder="e.g. 2 front, 1 back, 1 window"')}</div></div>
    <h3>Rent and deposit</h3><div class="formcard">
    <div class="row2">${inp('rent', 'Rent £/month', `inputmode="decimal" placeholder="${rentDefault || ''}"`)}${inp('rentDay', 'Rent due day', 'inputmode="numeric" placeholder="e.g. 1"')}</div>
    <div class="row2">${inp('deposit', 'Deposit £', 'inputmode="decimal"')}<label>Scheme<select data-t="scheme"><option value="">—</option>${SCHEMES.map(x => `<option ${t.scheme === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <div class="row2">${inp('depReceived', 'Deposit received', 'type="date"')}${glWrap(inp('depProtected', 'Deposit protected', 'type="date"'), 'protection')}</div>
    ${inp('depRef', 'Scheme reference')}
    ${inp('rentReview', 'Next rent review', 'type="date"')}
    ${rentSaid?.at === location.hash && num(t.rent) === rentSaid.month ? `<p class="hint rentsaid" role="status">${esc(rentSaid.txt)}</p>` : ''}${num(t.rent) && !W ? `<p class="hint" id="depcap">${(({ n, cap }) => `${n}-week deposit cap at this rent in England: ${rateTxt(cap)}${n > 5 ? " (6 weeks' rent, as the rent is £50,000 a year or more)" : ''}`)(depCap(num(t.rent)))}. Holding deposit cap: ${rateTxt(rentWeeks(num(t.rent), 1))}.</p>` : ''}${W ? '<p class="hint" id="depwales">The deposit still goes into an approved scheme. Check GOV.WALES for any limits that apply.</p>' : ''}</div>
    <h3>Licence</h3><div class="formcard">${W ? `<div class="row2" id="rsw">${inp('rswReg', 'Rent Smart Wales registration number')}${inp('rswLic', 'Rent Smart Wales licence number')}</div>${inp('licenceNo', 'Council licence number (if in a licensing area)')}` : glWrap(inp('licenceNo', 'Selective licence number (if in a licensing area)'), 'licence')}</div>
    <h3>Move-in paperwork</h3><div class="formcard tenchk">${tenDocs(t, W).map(([k, l]) => glWrap(`<label class="tick"><input type="checkbox" data-doc="${k}" ${t.docs?.[k] ? 'checked' : ''}> ${l}</label>${t.docs?.[k] ? (x => `<div class="row2 docat" data-docrow="${k}"><label>${k === 'pi' ? 'Served on' : 'Given on'}<input type="date" data-docat="${k}" data-f="date" value="${esc(x.date || '')}"></label><label>How<select data-docat="${k}" data-f="how">${DOC_HOW.map(([v, l]) => `<option value="${v}" ${(x.how || '') === v ? 'selected' : ''}>By ${l}</option>`).join('')}</select></label></div>`)(docAt(t, k) || {}) : ''}`, glFind(l)[0])).join('')}
      ${W ? '<p class="hint" id="docsrule">In Wales: the written statement of the occupation contract, the safety certificates and the EPC, and the deposit information. Check GOV.WALES for the current list and deadlines.</p>' : `<p class="hint" id="docsrule">This list follows the tenancy start date: ${t.start && t.start < RRA_START ? 'a tenancy that started before' : 'tenancies from'} 1 May 2026${t.start && t.start < RRA_START ? ' keeps How to Rent and needs the Information Sheet' : ' get written information before the tenancy is agreed, with no How to Rent guide'}. Check the current list on GOV.UK.</p>`}</div>
    ${inp('notes', 'Notes')}
  </form>
  ${P.p.status === 'let' || t.tenants || t.start ? `<h3>Inspections</h3><div class="cards" id="insps">${inspOf(t).map(x => `<div class="card" data-insp="${x.id}"><b>${dmy(x.date)}</b><div class="muted">${[x.who && `By ${esc(x.who)}`, x.rooms?.length ? `notes on ${x.rooms.length} room${x.rooms.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ')}</div>${x.notes ? `<div class="small">${esc(x.notes)}</div>` : ''}
    <div class="btnrow"><a class="btn small" href="#/p/${P.p.id}/print/inspection/${x.id}">${ic('file-text', 's')} PDF</a><button type="button" class="btn small" data-iedit>${ic('pencil', 's')} Edit</button><button type="button" class="x" data-idel aria-label="Delete this inspection">${ic('trash-2')}</button></div></div>`).join('')}</div>
    <p class="hint">A dated note of how the property looked part way through. Give the tenant proper notice before you visit.</p><button type="button" class="btn block" id="inspadd">${ic('plus')} Add an inspection</button>` : ''}
  ${lockAt(P.p.inv) && (outDed(P) > 0 || P.p.inv?.out?.date || depEndOf(t).s) ? depEndHtml(P) : ''}
  ${t.tenants || t.start || lockAt(P.p.inv) ? `<h3>End this tenancy</h3><div class="card form" id="endten"><p class="hint">When the tenant has moved out and the deposit is settled: the tenancy, inventory and check-out report are kept as a past record you can open and print (for disputes and your accounts), and these fields are cleared for the next tenant. Personal details should go after six years; the app reminds you.</p>
    <label>Date the tenancy ended<input type="date" id="tenend" value="${today()}"></label>
    <label>Forwarding address<textarea id="fwdaddr" rows="2" placeholder="Where the tenant is moving to, for the deposit and any letters">${esc(t.fwdAddress || '')}</textarea></label>
    <div class="row2"><label>Phone after moving<input id="fwdphone" type="tel" value="${esc(t.fwdPhone || t.phone || '')}"></label><label>Email after moving<input id="fwdemail" type="email" value="${esc(t.fwdEmail || t.email || '')}"></label></div>${num(t.deposit) > 0 || typedNum(t.depReturned) || typedNum(t.depKept) ? depBack(t, 'depodd') : ''}<button type="button" class="btn small" id="tenendb">End tenancy and archive it</button></div>` : ''}
  ${pastTen(P).length ? `<h3>Past tenancies</h3><div class="cards">${pastTen(P).map(x => `<div class="card" data-pt="${x.id}"><b>${esc(x.tenants || 'Tenant')}</b><div class="muted">${x.start ? dmy(x.start) : '?'} to ${dmy(x.endedAt)} · ${x.rent ? gbp(num(x.rent)) + '/month · ' : ''}${hasInv(x) ? `inventory kept${lockAt(x.inv) ? '' : ' (never locked)'}` : 'no inventory'}</div>
    ${hasInv(x) && !x.snap ? '<div class="small muted">Photos and meter readings not kept: it was ended before version 44</div>' : ''}
    ${x.phone || x.email || x.fwdAddress || x.fwdPhone || x.fwdEmail ? `<div class="small muted pastcon">${[x.fwdAddress && `Forwarding address: ${esc(x.fwdAddress)}`, (x.fwdPhone || x.phone) && `Phone ${esc(x.fwdPhone || x.phone)}`, (x.fwdEmail || x.email) && `Email ${esc(x.fwdEmail || x.email)}`].filter(Boolean).join(' · ')}</div>` : ''}
    ${depTxt(x) ? `<div class="small muted">${depTxt(x)}</div>` : ''}${num(x.deposit) > 0 ? `<details class="form"><summary>${depTxt(x) ? 'Change what' : 'What'} happened to the deposit</summary>${depBack(x)}</details>` : ''}
    <div class="small ${x.deleteAfter <= today() ? 'bad' : 'muted'}">${x.deleteAfter <= today() ? 'Over six years old: delete it now' : 'Keep until ' + dmy(x.deleteAfter)}</div><div class="btnrow">${hasInv(x) ? `<a class="btn small" href="#/p/${P.p.id}/print/inventory/${x.id}">${ic('file-text', 's')} Inventory</a>` : ''}${hasOut(x) ? `<a class="btn small" href="#/p/${P.p.id}/print/checkout/${x.id}">${ic('file-text', 's')} Check-out report</a>` : ''}${inspOf(x).map(y => `<a class="btn small" href="#/p/${P.p.id}/print/inspection/${y.id}">${ic('file-text', 's')} Inspection ${dmy(y.date)}</a>`).join('')}<button type="button" class="btn small ${x.deleteAfter <= today() ? 'danger' : ''}" data-ptdel="${x.id}">Delete record</button></div></div>`).join('')}</div>` : ''}
  <p class="hint">${W ? 'This house is in Wales: lettings are occupation contracts. Check current guidance on GOV.WALES before each new let. A record, not legal advice.' : "Rules here follow England's Renters' Rights Act changes from May 2026 as best we know: tenancies are periodic and the tenant gets a written statement of terms. Check current guidance on GOV.UK before each new let. A record, not legal advice."}</p>`;
  const sl = document.getElementById('setlet'); if (sl) sl.onclick = async () => { P.p.status = 'let'; await saveProp(P, ['status']); toast('Marked as Let'); render(); };
  document.getElementById('depend')?.addEventListener('change', async e => { const k = e.target.dataset.de; if (!k) return; const T = P.p.tenancy ||= { docs: {} }, d = T.depEnd = { ...depEndOf(T) };
    if (k === 'on' && e.target.value > today() && !sureOf(`${dmy(e.target.value)} is in the future.`)) { e.target.value = d.on || ''; return; }
    d[k] = e.target.value.trim(); if (k === 's') { if (d.s && !d.on) d.on = today(); if (!d.s) { delete d.on; delete d.ref; } }
    await saveProp(P, ['tenancy']); toast('Saved'); render(); });
  let tenSaving = Promise.resolve(); // tapping End straight after typing saves that box first
  document.getElementById('endten')?.addEventListener('change', e => { if (!e.target.dataset.dep || !depSet(P.p.tenancy ||= { docs: {} }, e.target)) return; tenSaving = saveProp(P, ['tenancy']).then(() => {
    const o = document.getElementById('depodd'), say = depOdd(P.p.tenancy); if (o) { o.textContent = say; o.hidden = !say; } else if (say) document.getElementById('tenendb')?.insertAdjacentHTML('beforebegin', `<p class="hint warn" id="depodd">${say}</p>`); toast('Saved'); }); });
  el.querySelectorAll('[data-pt] details').forEach(d => d.addEventListener('change', async e => { const x = pastTen(P).find(r => r.id === d.closest('[data-pt]').dataset.pt); if (!x || !e.target.dataset.dep || !depSet(x, e.target)) return; await saveProp(P, ['pastTen']); toast('Saved'); render(); }));
  const eb = document.getElementById('tenendb'); if (eb) eb.onclick = async () => {
    const end = document.getElementById('tenend').value || today(); if (!sureOf(dateDoubt('end', end, P.p.tenancy?.start))) return;
    await tenSaving; const E = await loadProp(P.p.id), odd = E ? endDoubts(E) : [];
    if (!confirm(`${odd.length ? `Before you end it:\n${odd.map(x => `• ${x}`).join('\n')}\n\n` : ''}End the tenancy for ${P.p.tenancy?.tenants || 'this tenant'} on ${dmy(end)}? It moves to Past tenancies with the inventory, and the fields here are cleared.`)) return;
    const F = await loadProp(P.p.id); if (!F) return; // as stored now, with anything another phone has sent
    const was = plain(F.p), y = new Date(end + 'T12:00:00'); y.setFullYear(y.getFullYear() + 6);
    if (lockAt(F.p.inv)) F.p.inv.lock = lockOf(F);
    const fwd = { fwdAddress: document.getElementById('fwdaddr')?.value.trim() || '', fwdPhone: document.getElementById('fwdphone')?.value.trim() || '', fwdEmail: document.getElementById('fwdemail')?.value.trim() || '' };
    const now = { ...was, pastTen: [...(was.pastTen || []), { ...was.tenancy, ...fwd, id: uid(), endedAt: end, deleteAfter: ymd(y), inv: F.p.inv ? plain(F.p.inv) : null, snap: tenSnap(F, await getPrefs()) }], tenancy: { docs: {} }, inv: null, invFrom: new Date().toISOString() };
    // the readings are marked as this tenancy's in the same step, so the next check-in can't start with them
    await db.batch([['properties', was, cur => cur && mergeInto(cur, was, now)], ...F.utils.filter(u => u.readings?.length).map(u => ['utilities', u, cur => cur && { ...cur, readings: (cur.readings || []).map(x => ({ ...x, id: x.id || uid(), past: true })) }])]);
    routeState.invFix = null; routeState.invMode = 'in'; clearCal(); toast('Tenancy archived'); render();
  };
  el.querySelectorAll('[data-ptdel]').forEach(b => b.onclick = async () => {
    const x = pastTen(P).find(r => r.id === b.dataset.ptdel);
    if (!await sure({ title: `Delete the record for ${x.tenants || 'this tenant'}?`, body: `Their details and the archived inventory go from this phone and from sync${x.deleteAfter > today() ? `, though its keep-until date is ${dmy(x.deleteAfter)}` : ''}. Photos stay in Photos, where you can then delete them.`, ok: 'Delete record' })) return;
    P.p.pastTen = pastTen(P).filter(r => r !== x); await saveProp(P, ['pastTen']); toast('Record deleted'); render();
  });
  document.getElementById('inspadd')?.addEventListener('click', () => inspForm(P));
  el.querySelectorAll('[data-insp]').forEach(c => { const x = inspOf(t).find(y => y.id === c.dataset.insp);
    c.querySelector('[data-iedit]').onclick = () => inspForm(P, x);
    c.querySelector('[data-idel]').onclick = async () => { if (!await sure({ title: `Delete the inspection of ${dmy(x.date)}?`, body: 'It goes from the tenancy record.', ok: 'Delete inspection' })) return; const T = P.p.tenancy; T.inspections = (T.inspections || []).filter(y => y.id !== x.id); await saveProp(P, ['tenancy']); toast('Inspection deleted'); render(); }; });
  document.getElementById('tenf').onchange = async e => {
    const x = e.target, k = x.dataset.t, t = P.p.tenancy ||= { docs: {} }; let listed = false;
    if (x.dataset.docat) { const k = x.dataset.docat; if (x.dataset.f === 'date' && x.value > today() && !sureOf(`${dmy(x.value)} is in the future.`)) { x.value = docAt(t, k)?.date || ''; return; }
      t.docsAt = { ...(t.docsAt || {}), [k]: { ...(docAt(t, k) || {}), [x.dataset.f]: x.value } }; await saveProp(P, ['tenancy']); toast('Saved'); if (k === 'pi') render(); return; }
    // a tick with no date takes today, except the prescribed information: the day the deposit was protected, else blank (v55). A back-filled tick mustn't read as served late
    if (x.dataset.doc) { const k = x.dataset.doc, cf = CERT_FOR[k];
      // a certificate given that isn't recorded: offer to record it first
      if (x.checked && cf && !(P.p.compliance || {})[cf[0]]?.date && confirm(`There's no ${cf[1]} recorded under Certificates. Add it first?\n\nOK takes you there. Cancel ticks it anyway.`)) { x.checked = false; location.hash = `#/p/${P.p.id}/checks/certs`; return; }
      const was = recNow(P); (t.docs ||= {})[k] = x.checked; if (x.checked && !docAt(t, k)?.date) t.docsAt = { ...(t.docsAt || {}), [k]: { date: k === 'pi' ? t.depProtected || '' : today(), how: 'email', ...(docAt(t, k) || {}) } }; listed = recChange(P, was); }
    else if (k) { if (!sureOf(dateDoubt(k, x.value, t.start) || (k === 'start' && x.value && t.rtr > x.value ? dateDoubt('rtr', t.rtr, x.value) : ''))) { x.value = t[k] || ''; return; }
      const v = ['rent', 'deposit'].includes(k) ? decNum(x.value) || '' : x.value; listed = tenChange(P, k, v); t[k] = v; }
    await saveProp(P, listed ? ['tenancy', 'inv'] : ['tenancy']); if (listed) toast('Saved, and listed as a change on the inventory');
    if (['rent', 'deposit', 'depReceived', 'depProtected', 'start'].includes(x.dataset.t) || x.dataset.doc) render(); else if (!listed) toast('Saved');
  };
  document.getElementById('tenf').addEventListener('focusin', e => { if (tenEdit && e.target.dataset.t !== tenEdit.k && 'd.' + e.target.dataset.doc !== tenEdit.k) tenEdit = null; }); // another box: the next change to the first is a new one
}

// ---------- defects log: what's wrong with the building, by element ----------
const ELEMENTS = ['Roof', 'Chimney', 'Gutters and downpipes', 'External walls and pointing', 'Lintels and structure', 'Windows and doors', 'Damp', 'Floors and joists', 'Walls and ceilings (inside)', 'Stairs', 'Electrics', 'Heating and gas', 'Plumbing and drainage', 'Kitchen', 'Bathroom', 'Fire safety', 'Yard, walls and paths', 'Other'];
const sevOf = s => SEV[s] || SEV[2]; // one the app didn't write shows as Repair
const SEV = { 3: ['Urgent', 'Serious or urgent: repair, replace or investigate now'], 2: ['Repair', 'Needs repair or replacing, not urgent'], 1: ['Monitor', 'No repair needed now: keep an eye on it'] };
const openDefects = P => (P.p.defects || []).filter(d => !d.done);
const defectWorks = (P, d) => P.works.filter(w => w.defectId === d.id || w.id === d.workId || (d.workIds || []).includes(w.id));
// Put a defect's fix in the schedule: the cost typed for it, else the usual works for its element at your rates,
// else one line to price in Works. Returns the ids added.
// save a new defect: pick its works (repair and urgent), schedule them, then store it. Used by the Defects tab and the walkthrough.
async function saveDefect(P, d) {
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  let ids = [];
  if (d.sev >= 2) {
    if (d.element === 'Damp' && !(num(d.cost) > 0) && !d.cause) { const c = await pickDampCause(d); if (c) d.cause = c; }
    const pick = num(d.cost) > 0 ? null : await pickDefectWorks(P, d);
    try { ids = await scheduleDefect(P, d, await getRates(), pick); } catch { // a write failed partway: take back what was added
      for (const w of await db.byProp('works', P.p.id)) if (w.defectId === d.id) await db.del('works', w.id).catch(() => {});
      toast("Couldn't save that. Check the phone has free space, then try again.", undefined, undefined, FAIL_MS); return false; }
    if (ids.length) d.workIds = ids; }
  P.p.defects = [...(P.p.defects || []), d];
  try { await saveProp(P, ['defects']); } catch (err) { // don't leave works pointing at a defect that wasn't saved
    for (const id of ids) { const w = await db.get('works', id); if (w?.defectId === d.id) await db.del('works', id); }
    P.p.defects = P.p.defects.filter(x => x !== d); toast("Couldn't save that. Check the phone has free space, then try again.", undefined, undefined, FAIL_MS); return false; }
  P.works = await db.byProp('works', P.p.id);
  if (ids.length) { const t = defectWorks(P, d).reduce((s, x) => s + lineCost(x, roomById[x.roomId]), 0); toast(defectToast(P, d, ids, t)); }
  else toast('Defect logged');
  return true;
}
// "Problem here" from the walkthrough: room filled in, the last photo offered, typed or dictated
function problemHere(P, r, lastPhoto, after) {
  const els = r.type === 'external' ? ['Roof', 'Chimney', 'Gutters and downpipes', 'External walls and pointing', 'Yard, walls and paths', 'Windows and doors', 'Other'] : ELEMENTS;
  const pre = routeState.lastElRoom === r.id ? routeState.lastEl : { kitchen: 'Kitchen', bathroom: 'Bathroom' }[r.type]; // what this room had last, else its own part, else choose
  const m = modal(`<h3>Problem in ${esc(r.name)}</h3>
    <form id="phf" class="form"><label>What part<select name="element" required><option value="">Choose…</option>${els.map(e => `<option ${pre === e ? 'selected' : ''}>${e}</option>`).join('')}</select></label>
    <label>What's wrong<textarea name="desc" rows="3" required placeholder="Tap the mic on the keyboard to dictate"></textarea></label>
    <div class="seg sevseg" role="radiogroup" aria-label="Severity">${[3, 2, 1].map(k => `<label><input type="radio" name="sev" value="${k}" ${k === 2 ? 'checked' : ''}><span>${SEV[k][0]}</span></label>`).join('')}</div>
    ${lastPhoto ? `<label class="tick"><input type="checkbox" name="usePh" checked> Use the last photo <img src="${photoUrl(lastPhoto)}" alt="" class="phthumb"></label>` : ''}
    <div class="btnrow grow"><button class="btn primary" name="act" value="save">Save</button><button class="btn" name="act" value="photo">${ic('camera', 's')} Save + new photo</button></div></form>`);
  const f = m.querySelector('#phf'), drop = keepDraft(f, `problem:${P.p.id}:${r.id}`, ['usePh']);
  f.onsubmit = async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(f)), act = e.submitter?.value;
    if (!fd.desc.trim()) return;
    routeState.lastEl = fd.element; routeState.lastElRoom = r.id;
    const d = { id: uid(), element: fd.element, roomId: r.id, desc: fd.desc.trim(), sev: +fd.sev || 2, created: new Date().toISOString() };
    m.close();
    if (act === 'photo') { const files = await pickPhotos(); if (files.length) { const pid = uid(); if (await savePhotoFiles(files.slice(0, 1), { id: pid, propertyId: P.p.id, roomId: r.id, stage: defaultStage(P), prompt: 'Defect: ' + d.element, caption: d.desc, defectId: d.id })) d.photoId = pid; } }
    else if (fd.usePh && lastPhoto) d.photoId = lastPhoto.id;
    if (await saveDefect(P, d)) { drop(); after?.(); }
  };
}
function defectToast(P, d, ids, t) {
  const n = P.works.filter(w => ids.includes(w.id) && w.defectId === d.id).length;
  return !t ? 'Added to works: set its price there' : n ? `${n} added to works · ${gbp(t)}` : `Already in the works · ${gbp(t)}`;
}
// The works a defect could need, for the user to tick before anything is added: one defect ("rear door
// sticks") must never quietly add every window and door. Items already in the schedule are offered for
// linking instead of adding. Whole-house defects never pick up another room's items by default.
const ELEMENT_COVERED_BY = { 'Electrics': ['rewire'], 'Heating and gas': ['ch', 'boiler'] };
// damp is fixed by its cause: injection only suits true rising damp, which is rarer than it's sold
const DAMP_CAUSES = {
  rising: ['Rising damp (tide mark up to about 1 m, ground floor walls)', [{ key: 'damp', room: true }, { key: 'hackoff', room: true }]],
  penetrating: ['Penetrating (water getting in: gutters, pointing, render, roof)', [{ key: 'gutters' }, { key: 'repoint', qty: 10 }, { key: 'hackoff', room: true }]],
  bridging: ['Bridging (high ground, render over the DPC, blocked airbricks)', [{ key: 'ground' }, CX('Cut back render to above the DPC', 400, 'Builder')]],
  condensation: ['Condensation and mould (cold walls, no extraction)', [{ key: 'fan', room: true }, CX('Positive input ventilation (PIV) unit in the loft', 650, 'Electrician')]],
  chimney: ['Chimney breast salts (patches on the breast, often dry to touch)', [CX('Hack off chimney breast, replaster with salt-resistant plaster', 450, 'Plasterer'), { key: 'chimney' }]],
  leak: ['Plumbing leak (near pipes, bathroom or kitchen)', [CX('Trace and repair the leak', 250, 'Plumber'), { key: 'hackoff', room: true }]],
  unknown: ['Not sure yet', [CX('Independent damp survey (CSRT surveyor, not a damp contractor)', 350, 'Surveyor')]],
};
function pickDampCause(d) {
  return new Promise(res => {
    let done = false; const finish = v => { if (!done) { done = true; res(v); } };
    const m = modal(`<h3>What's causing the damp?</h3><p class="hint">The fix depends on the cause. If you can't tell, pick "Not sure yet": it adds an independent survey, not an injection.</p>
      <form id="dcf" class="form">${Object.entries(DAMP_CAUSES).map(([k, [l]]) => `<label class="tick"><input type="radio" name="cause" value="${k}" ${k === (d.cause || 'unknown') ? 'checked' : ''}> ${esc(l)}</label>`).join('')}
      <button class="btn primary block">Next</button></form>`);
    m.querySelector('#dcf').onsubmit = e => { e.preventDefault(); finish(new FormData(e.target).get('cause')); m.close(); };
    m.addEventListener('close', () => finish(null));
  });
}
function defectOptions(P, d) {
  const usual = (d.element === 'Damp' && DAMP_CAUSES[d.cause] ? DAMP_CAUSES[d.cause][1] : DEFECT_WORKS[d.element]) || [], list = OLD_FUSES.test(d.desc || '') && !usual.some(x => x.key === 'cu') ? [...usual, DEFECT_WORKS.Electrics[0]] : usual, opts = [], house = P.rooms.filter(r => r.type !== 'external');
  const small = list.filter(x => !BIG_WORKS.has(x.key)), single = small.length === 1 && !small[0].room;
  for (const x of list) {
    if (x.room) {
      const rooms = d.roomId ? P.rooms.filter(r => r.id === d.roomId) : x.auto ? P.rooms.filter(r => x.auto === 'bedrooms' ? r.type === 'bedroom' : winCount(r) > 0) : house;
      for (const r of rooms) {
        const have = P.works.find(w => w.roomId === r.id && sameItem(w, x)), n = x.key === 'window' ? Math.max(1, winCount(r)) : 0;
        opts.push({ x, roomId: r.id, have: have?.id || null, label: `${cwLabel(x)}${n > 1 ? ` (${n})` : ''} · ${r.name}`, tick: !!have || !!d.roomId && !BIG_WORKS.has(x.key), big: !have && BIG_WORKS.has(x.key) });
      }
    } else {
      const have = P.works.find(w => sameItem(w, x) || (x.covers || []).includes(w.key));
      opts.push({ x, roomId: null, have: have?.id || null, label: `${cwLabel(x)}${d.roomId ? ' (whole house)' : ''}`, tick: !!have || !BIG_WORKS.has(x.key) && (x.when ? x.when.test(d.desc || '') : single || (!!d.roomId && list.every(y => !y.room))), big: !have && BIG_WORKS.has(x.key) });
    }
  }
  for (const k of ELEMENT_COVERED_BY[d.element] || []) { const w = P.works.find(w => w.key === k); if (w && !opts.some(o => o.have === w.id)) opts.push({ x: { key: k }, roomId: w.roomId || null, have: w.id, label: `${w.desc || cwLabel({ key: k })}`, tick: true }); }
  return opts.filter((o, i) => !o.have || !opts.slice(i + 1).some(y => y.have === o.have)); // one line in the works that answers two suggestions is offered once, under its own name
}
async function pickDefectWorks(P, d) {
  const rates = await getRates(), price = x => { const v = cwRate(x, rates), u = x.key === 'custom' ? 'item' : ITEM[x.key]?.unit; return v > 0 ? `${gbp(v)}${['item', 'each'].includes(u) ? '' : ` per ${u}`}` : ''; };
  const opts = defectOptions(P, d), anyTick = opts.some(o => o.tick);
  return new Promise(res => {
    let done = false; const finish = v => { if (!done) { done = true; res(v); } };
    const m = modal(`<h3>Works for this defect</h3><p class="hint">${esc(d.element)}: ${esc(d.desc || '')}. Tick what the fix needs. Items already in the schedule are linked, not added twice.</p>${opts.some(o => o.big) ? '<p class="hint" id="dwbig">A whole replacement or a whole room isn\'t ticked for you. Tick it only if a repair won\'t do.</p>' : ''}${['cu', 'rewire'].every(k => opts.some(o => o.x.key === k)) ? '<p class="hint" id="dwcu">An old fuse box usually needs only a new one. An electrical test (EICR) shows whether the wiring needs doing too.</p>' : ''}
      <form id="dwf" class="form">${opts.map((o, i) => `<label class="tick"><input type="checkbox" name="o${i}" ${o.tick ? 'checked' : ''}> ${esc(o.label)}${o.have ? ' <small class="muted">(already in the schedule)</small>' : price(o.x) ? ` <small class="muted dwp">${price(o.x)}</small>` : ''}</label>`).join('')}
      <label class="tick"><input type="checkbox" name="custom" ${anyTick ? '' : 'checked'}> One line to price later: ${esc(d.element)}</label>
      ${opts.length > 2 ? '<div class="btnrow"><button type="button" class="btn small" id="dwall">Tick all</button><button type="button" class="btn small" id="dwnone">Untick all</button></div>' : ''}
      <button class="btn primary block">Save works</button><button type="button" class="btn block" id="dwskip">No works for now</button></form>`);
    const f = m.querySelector('#dwf'), boxes = () => [...f.querySelectorAll('input[type=checkbox]')];
    m.querySelector('#dwall')?.addEventListener('click', () => boxes().forEach(b => { if (b.name !== 'custom') b.checked = true; }));
    m.querySelector('#dwnone')?.addEventListener('click', () => boxes().forEach(b => { b.checked = false; }));
    m.querySelector('#dwskip').onclick = () => { finish({ opts: [], custom: false }); m.close(); };
    f.onsubmit = e => { e.preventDefault(); finish({ opts: opts.filter((o, i) => f.elements['o' + i].checked), custom: f.elements.custom.checked }); m.close(); };
    m.addEventListener('close', () => finish(null));
  });
}
// Put a defect's fix in the schedule: the cost typed for it as one line, else what was ticked. Returns the ids.
async function scheduleDefect(P, d, rates, pick) {
  const tag = { defectId: d.id }, cost = Math.max(0, num(d.cost));
  if (cost) return [await addWork(P, 'custom', d.roomId || null, rates, { desc: `${d.element}: ${d.desc}`, qty: 1, unit: 'item', rate: cost, trade: '', ...tag })];
  if (!pick) return [];
  const ids = pick.opts.filter(o => o.have).map(o => o.have);
  for (const o of pick.opts.filter(o => !o.have)) ids.push(...await addSuggested(P, [o.x], rates, tag, o.roomId));
  if (pick.custom) ids.push(await addWork(P, 'custom', d.roomId || null, rates, { desc: `${d.element}: ${d.desc}`, qty: 1, unit: 'item', rate: 0, trade: '', ...tag }));
  return [...new Set(ids)];
}
async function tabDefects(P, el) {
  const D = P.p.defects || [];
  const room = id => P.rooms.find(r => r.id === id)?.name || 'Whole house';
  const byEl = ELEMENTS.map(e => [e, D.filter(d => d.element === e).sort((a, b) => (b.sev - a.sev) || a.created.localeCompare(b.created))]).filter(([, l]) => l.length);
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  const card = d => { const ph = P.photos.find(p => p.id === d.photoId), ws = defectWorks(P, d), w = ws[0], cost = ws.reduce((s, x) => s + lineCost(x, roomById[x.roomId]), 0);
    return `<div class="card snag sev${d.sev} ${d.done ? 'done' : ''}" data-did="${d.id}">${ph ? `<img src="${photoUrl(ph)}" data-view="${ph.id}" alt="">` : ''}
      <div class="snag-b"><b><span class="sevb s${d.sev}">${sevOf(d.sev)[0]}</span> ${esc(d.desc)}</b><div class="muted">${esc(room(d.roomId))} · ${dmy(d.created)}${d.cause && DAMP_CAUSES[d.cause] ? ' · ' + esc(DAMP_CAUSES[d.cause][0].split(' (')[0]) : ''}</div>
      ${w ? `<div class="tags"><span class="tag ${cost ? 'ok' : 'warn'}">${ic('hammer')}${ws.length > 1 ? `In schedule: ${ws.length} items` : `In schedule: ${esc(w.desc)}`}${cost ? ` · ${gbp(cost)}` : ': set its price in Works'}</span></div>` : ''}
      <div class="btnrow"><a class="btn small" href="#/p/${P.p.id}/print/repair/${d.id}">${ic('file-text', 's')} Repair report</a>${w ? '' : `<button class="btn small primary" data-dact="sched">${ic('plus', 's')} Add to schedule</button>`}${d.done ? `<span class="tag ok">${ic('check')}Dealt with ${dmy(d.doneAt)}</span><button class="btn small" data-dact="reopen">Reopen</button>` : `<button class="btn small" data-dact="done">Dealt with</button>`}<button class="x" data-dact="del" aria-label="Delete defect">${ic('trash-2')}</button></div></div></div>`; };
  const n3 = openDefects(P).filter(d => d.sev === 3).length;
  el.innerHTML = `<p class="hint">Log what's wrong with the building as you survey it, element by element. Urgent and repair defects go straight into the schedule of works and the estimate, at the cost you type or your usual rates. They print in the builder pack and owner report.</p>
  ${D.length ? `<div class="stats"><div class="stat ${n3 ? 'bad' : ''}"><span>${n3}</span>urgent open</div><div class="stat"><span>${openDefects(P).length}</span>open in total</div><div class="stat"><span>${D.filter(d => defectWorks(P, d).length).length}</span>in the schedule</div></div>` : ''}
  <form id="dff" class="form inline">
    <div class="row2"><select name="element" aria-label="Element">${ELEMENTS.map(e => `<option ${routeState.lastEl === e ? 'selected' : ''}>${e}</option>`).join('')}</select>
    <select name="roomId" aria-label="Room"><option value="">Whole house</option>${P.rooms.map(r => `<option value="${r.id}" ${routeState.lastDRoom === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>
    <label>What's wrong?<input name="desc" placeholder="e.g. slipped slates at the rear" required></label>
    <label>Cost £ (blank uses your rates)<input name="cost" inputmode="decimal"></label>
    <div class="seg sevseg" role="radiogroup" aria-label="Severity">${[3, 2, 1].map(k => `<label><input type="radio" name="sev" value="${k}" ${k === 2 ? 'checked' : ''}><span>${SEV[k][0]}</span></label>`).join('')}</div>
    <div class="btnrow grow"><button class="btn primary" name="act" value="photo">${ic('camera')} Add with photo</button><button class="btn" name="act" value="nophoto">Add without</button></div>
  </form>
  ${byEl.map(([e, l]) => `<h3>${esc(e)} <span class="pill plain">${l.length}</span></h3><div class="cards">${l.map(card).join('')}</div>`).join('')}
  ${D.length ? '' : `<div class="empty" style="margin-top:14px">${ic('triangle-alert')}<b>No defects logged</b><p>Roof, chimney, damp, lintels: note each one as you find it, with a photo.</p></div>`}`;
  const f = document.getElementById('dff'), drop = keepDraft(f, `defect:${P.p.id}`);
  f.onsubmit = async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(f));
    routeState.lastEl = fd.element; routeState.lastDRoom = fd.roomId;
    const d = { id: uid(), element: fd.element, roomId: fd.roomId || null, desc: fd.desc.trim(), sev: +fd.sev || 2, created: new Date().toISOString(), ...(decNum(fd.cost) > 0 ? { cost: decNum(fd.cost) } : {}) };
    if (e.submitter?.value === 'photo') {
      const files = await pickPhotos();
      if (files.length) { const pid = uid(); if (await savePhotoFiles(files.slice(0, 1), { id: pid, propertyId: P.p.id, roomId: d.roomId, stage: defaultStage(P), prompt: 'Defect: ' + d.element, caption: d.desc, defectId: d.id })) d.photoId = pid; }
    }
    if (await saveDefect(P, d)) drop();
    render();
  };
  el.querySelectorAll('[data-dact]').forEach(b => b.onclick = async () => {
    if (b.disabled) return; b.disabled = true; // one tap at a time: a double tap can't schedule twice
    const id = b.closest('[data-did]').dataset.did, a = b.dataset.dact;
    const list = P.p.defects || [], d = list.find(x => x.id === id); if (!d) return;
    if (a === 'del') { // its works go too, unless they've been quoted or done
      const gone = defectWorks(P, d).filter(w => (w.defectId === d.id || w.id === d.workId) && (!w.status || w.status === 'planned') && !(P.p.builders || []).some(b => b.lines?.[w.id])
        && !list.some(o => o !== d && (o.workIds || []).includes(w.id))); // not works it was only linked to, another defect also uses, or a builder has priced
      P.p.defects = list.filter(x => x !== d); await saveProp(P, ['defects']); // save first: if this fails the works are untouched
      for (const w of gone) await db.del('works', w.id);
      render();
      return toast(gone.length ? `Defect and ${gone.length} works item${gone.length > 1 ? 's' : ''} deleted` : 'Defect deleted', { label: 'Undo', fn: async () => { const cur = await db.get('properties', P.p.id); if (!cur) return; cur.defects = [...(cur.defects || []), d]; await db.put('properties', cur);
        for (const w of gone) { const { updatedAt, ...rest } = w; await db.put('works', rest); } render(); } }); }
    if (a === 'done') { d.done = true; d.doneAt = new Date().toISOString(); }
    if (a === 'reopen') { d.done = false; }
    if (a === 'sched') { if (d.element === 'Damp' && !(num(d.cost) > 0)) { const c = await pickDampCause(d); if (!c) { b.disabled = false; return; } d.cause = c; } const pick = num(d.cost) > 0 ? null : await pickDefectWorks(P, d); const ids = await scheduleDefect(P, d, await getRates(), pick); d.workIds = [...new Set([...(d.workIds || []), ...ids])];
      P.works = await db.byProp('works', P.p.id); const t = defectWorks(P, d).reduce((s, x) => s + lineCost(x, roomById[x.roomId]), 0);
      if (ids.length) toast(defectToast(P, d, ids, t)); }
    await saveProp(P, ['defects']); render();
  });
  bindViewer(P);
}

// ---------- builders: quotes and payments ----------
// who a payment went to: a builder taken off the list keeps their name on what they were paid
const paidTo = (B, x) => B.find(b => b.id === x.builderId)?.name || (x.builderName ? `${x.builderName} (removed)` : '');
async function tabBuilders(P, el) {
  const prefs = await getPrefs();
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  const line = w => lineCost(w, roomById[w.roomId]);
  const sections = [{ id: 'house', name: 'Whole house' }, ...P.rooms.filter(r => P.works.some(w => w.roomId === r.id)).map(r => ({ id: r.id, name: r.name }))];
  const B = P.p.builders || (P.p.builders = []);
  // our estimate for the comparison: only what the builders were asked for. A line marked done counts as asked for unless a builder who prices line by line has left it blank
  const secsBy = B.filter(b => !num(b.lump) && !byTradeMode(b)).map(b => lineSecs(P, b)), asked = w => !packOut(w) || B.some(b => num(b.lines?.[w.id]?.p) > 0) || w.status === 'done' && !forSpecialist(w) && !secsBy.some(x => x.has(secOfWork(w)));
  const estOf = f => Object.fromEntries(sections.map(s => [s.id, P.works.filter(w => secOfWork(w) === s.id && f(w)).reduce((t, w) => t + line(w), 0)])), est = estOf(asked), estPack = estOf(w => !packOut(w)), estSum = sections.reduce((t, s) => t + est[s.id], 0), notAsked = P.works.filter(w => !asked(w));
  const pays = P.p.payments || (P.p.payments = []);
  const qTotal = b => builderTotal(P, b);
  // complete = lump sum, or a price for every section with estimated work
  const secVal = (b, sid) => builderSection(P, b, sid);
  const gaps = Object.fromEntries(B.map(b => [b.id, builderGaps(P, b)]));
  const tEst = tradeEst(P, asked), trades = Object.keys(tEst).sort((a, b) => tEst[b] - tEst[a]);
  const complete = b => !!num(b.lump) || (byTradeMode(b) ? gaps[b.id].gap < 1 : sections.every(s => !estPack[s.id] || secVal(b, s.id)) && !gaps[b.id].nGap);
  const chosen = B.find(b => b.id === P.p.contractor);
  const contract = chosen ? contractSum(P) : 0;
  // only payments to the chosen builder count against their contract (older payments with no builder count too)
  const toChosen = x => !x.builderId || (chosen && x.builderId === chosen.id), dueOther = sumAmt(duePays(P.p).filter(x => !toChosen(x)));
  const paid = sumAmt(paidPays(P.p).filter(toChosen)), due = sumAmt(duePays(P.p).filter(toChosen));
  const paidOther = sumAmt(paidPays(P.p).filter(x => !toChosen(x)));
  const wt = worksTotals(P, prefs);
  const donePct = wt.sub ? wt.done / wt.sub : 0, paidPct = contract ? paid / contract : 0;
  const lows = {}; for (const s of sections) { const v = B.map(b => secVal(b, s.id)).filter(Boolean); lows[s.id] = v.length ? Math.min(...v) : 0; }
  const quoted = B.filter(b => qTotal(b));
  const full = quoted.filter(complete);
  const lowTot = full.length ? Math.min(...full.map(b => qTotal(b) + gaps[b.id].exc)) : 0; // like for like: excluded lines added back
  const anyLines = B.some(b => lineSecs(P, b).size || byTradeMode(b) || (qTotal(b) && gaps[b.id].nGap)); // a quote that leaves work out, or could, gets the like-for-like rows
  const nos = new Map(packLines(P).map(l => [l.w.id, l.no])), sizeOfLine = w => { const q = workQty(w, roomById[w.roomId]); return needsSize(w, q) ? 'no size yet' : `${qtyTxt(w, q)} ${w.unit}${w.unit === 'item' && q !== 1 ? 's' : ''}`; };
  const lineRows = b => { const ls = lineSecs(P, b); return sections.map(s => { const ws = P.works.filter(w => secOfWork(w) === s.id); if (!ws.length) return ''; return `<div class="lsec"><b>${esc(s.name)}</b>${ws.map(w => { const l = b.lines?.[w.id] || {}, e = line({ ...w }); return `<div class="lrow ${l.s === 'exc' ? 'exc' : ''}" data-wid="${w.id}"><span>${esc(w.desc)}<small class="muted"><b class="lqty">${esc(sizeOfLine(w))}</b> · est. ${gbp(e)}${nos.has(w.id) ? ` · pack no. ${nos.get(w.id)}` : w.status === 'done' ? ' · already done, not in the pack' : ' · for a specialist, not in the pack'}</small></span><input data-lp="${w.id}" inputmode="decimal" placeholder="£" aria-label="Price for ${esc(w.desc)}" value="${esc(l.p || '')}" ${l.s === 'exc' ? 'disabled' : ''}><select data-ls="${w.id}" aria-label="Included or not">${LINE_ST.map(([k, t]) => `<option value="${k}" ${(l.s || 'inc') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`; }).join('')}${ls.has(s.id) ? '' : '<small class="muted">Not priced line by line: the room price above is used.</small>'}</div>`; }).join(''); };
  el.innerHTML = `
  <h3>Quotes</h3>
  ${B.length ? '' : '<p class="hint">Add each builder, then type their price per room (or one lump sum). Send them the Builder pack PDF and the price sheet from Reports first.</p>'}
  ${B.map(b => `<details class="card bq" ${b.id === routeState.openB ? 'open' : ''} data-bid="${b.id}"><summary><b>${esc(b.name || 'Builder')}</b> ${b.id === P.p.contractor ? '<span class="pill let">Chosen</span>' : ''} <span class="muted">${qTotal(b) ? gbp(qTotal(b)) : 'no price yet'}</span></summary>
    <div class="form"><div class="row2"><label>Name<input data-bf="name" value="${esc(b.name)}"></label><label>Phone / email<input data-bf="contact" value="${esc(b.contact || '')}"></label></div>
    <div class="row2"><label>Lump sum £ (optional)<input data-bf="lump" inputmode="decimal" value="${esc(b.lump || '')}"></label><label>Duration (weeks)<input data-bf="weeks" inputmode="decimal" value="${esc(b.weeks || '')}"></label></div>
    ${P.works.length ? `<button type="button" class="btn small" data-sheet="${b.id}">${ic('clipboard-check', 's')} Read prices from a sheet</button>` : ''}
    <p class="hint warn" data-lumpnote>${lumpNote(P, b)}</p>
    ${(() => { const ls = lineSecs(P, b); return sections.map(s => ls.has(s.id) ? `<label class="rate"><span>${esc(s.name)} <small class="muted">est. ${gbp(est[s.id])} · from lines</small></span><input data-sec="${s.id}" value="${secVal(b, s.id) ? Math.round(secVal(b, s.id)) : ''}" disabled></label>` : `<label class="rate"><span>${esc(s.name)} <small class="muted">est. ${gbp(est[s.id])}</small></span><input data-bq="${s.id}" inputmode="decimal" value="${esc(b.quote?.[s.id] || '')}"></label>`).join(''); })()}
    ${P.works.length ? `<details class="lines" data-lines="${b.id}" ${routeState.openLines === b.id ? 'open' : ''}><summary>${ic('list-checks', 's')} Price line by line <small class="muted" data-lsum>${(() => { const g = gaps[b.id]; return g.nLines || g.nExc ? `${g.nLines} priced, ${g.nExc} excluded${g.nGap ? `, ${g.nGap} not priced` : ''}` : 'copy each line from their quote'; })()}</small></summary>
      ${num(b.lump) ? '<p class="hint"><b>A lump sum is set, so it stays the total.</b> Still mark anything their quote leaves out as Excluded so the comparison adds it back.</p>' : ''}<p class="hint">Type each price from their quote and mark anything they've left out as Excluded, or a guess as Provisional sum. Once a line in a room is priced, that room's total comes from its lines. Excluded and unpriced lines are added back at our estimate in the comparison, so quotes compare like for like.</p>${lineRows(b)}</details>` : ''}
    ${P.works.length ? `<details class="lines" data-tr="${b.id}" ${byTradeMode(b) ? 'open' : ''}><summary>${ic('hammer', 's')} Price by trade <small class="muted">${byTradeMode(b) ? `${trades.filter(k => num(b.trades[k]) > 0).length} of ${trades.length} trades priced` : 'for quotes split by trade'}</small></summary>
      <p class="hint">Type each trade's price from their quote. Trade prices replace the room and line prices for this builder${num(b.lump) ? ', but the lump sum above still sets the total' : ''}. A trade left blank counts as left out, at our estimate.</p>
      ${trades.map(k => `<label class="rate"><span>${esc(k)} <small class="muted">est. ${gbp(tEst[k])}</small></span><input data-bt="${esc(k)}" inputmode="decimal" value="${esc(b.trades?.[k] || '')}"></label>`).join('')}</details>` : ''}
    <label>Their prices are<select data-bf="vat">${[['', 'Including any VAT (or they don\'t charge VAT)'], ['20', 'Plus VAT at 20%'], ['5', 'Plus VAT at 5% (house empty 2+ years)']].map(([k, l]) => `<option value="${k}" ${String(b.vat || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${num(b.vat) ? `<p class="hint">Totals here include VAT at ${num(b.vat)}%.${num(b.vat) === 5 ? ' The 5% rate needs the house to have been empty for two years or more: confirm with the builder or your accountant.' : ''}</p>` : ''}
    <label>Notes (exclusions, start date)<textarea data-bf="notes" rows="2">${esc(b.notes || '')}</textarea></label>
    <div class="btnrow"><button type="button" class="btn small ${b.id === P.p.contractor ? 'tint' : 'primary'}" data-bact="choose">${b.id === P.p.contractor ? ic('check', 's') + ' Chosen' : 'Choose this builder'}</button><button type="button" class="btn small danger" data-bact="del">Remove</button></div></div></details>`).join('')}
  ${B.length ? '' : `<div class="empty">${ic('hard-hat')}<b>No quotes yet</b><p>Send builders the Builder pack PDF from Reports, then add each quote here to compare.</p></div>`}
  <button class="btn ${B.length ? '' : 'primary'} block" id="addb">${ic('plus')} Add builder</button>
  ${quoted.length ? fold(P, 'cmp', !chosen, `<b>Comparison</b><span class="muted">${quoted.length} quote${quoted.length === 1 ? '' : 's'}${lowTot ? `, lowest complete ${gbp(lowTot)}` : ''}${estSum ? ` · our estimate ${gbp(estSum)}` : ''}</span>`, `${`<div class="qsum" id="qsum">${[...quoted.map(b => { const g = gaps[b.id], v = g.exc + g.gap; return [esc(b.name || 'Builder') + (b.id === P.p.contractor ? ' <span class="pill let">Chosen</span>' : ''), gbp(qTotal(b)), [num(b.lump) ? 'lump sum' : byTradeMode(b) ? 'by trade' : '', !complete(b) && 'partial', v >= 1 && `${gbp(qTotal(b) + v)} like for like`].filter(Boolean).join(', ')]; }), ['Our estimate', gbp(estSum), '']].map(([l, v, sub]) => `<div><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`).join('')}</div>`}<div class="tablewrap"><table class="wt cmpq"><thead><tr><th>Section</th><th class="n">Our estimate</th>${B.map(b => `<th class="n">${esc(b.name || 'Builder')}</th>`).join('')}</tr></thead><tbody>
    ${sections.map(s => `<tr><td>${esc(s.name)}</td><td class="n">${gbp(est[s.id])}</td>${B.map(b => { const v = secVal(b, s.id); return `<td class="n ${v && v === lows[s.id] && B.length > 1 ? 'low' : ''} ${v && est[s.id] && v > est[s.id] * 1.3 ? 'hi' : ''}">${v ? gbp(v) : '—'}</td>`; }).join('')}</tr>`).join('')}
    <tr class="tot"><th>Total</th><th class="n">${gbp(estSum)}</th>${B.map(b => `<th class="n">${qTotal(b) ? gbp(qTotal(b)) : '—'}${num(b.lump) ? '<br><small>lump sum</small>' : byTradeMode(b) ? `<br><small>by trade${complete(b) ? '' : ', partial'}</small>` : qTotal(b) && !complete(b) ? '<br><small>partial</small>' : ''}</th>`).join('')}</tr>
    ${anyLines ? `<tr><td>Provisional sums in that total${gl('ps')}</td><td class="n"></td>${B.map(b => `<td class="n">${gaps[b.id].ps ? gbp(gaps[b.id].ps) : '—'}</td>`).join('')}</tr>
    <tr><td>Left out, at our estimate</td><td class="n"></td>${B.map(b => { const g = gaps[b.id], v = qTotal(b) ? g.exc + g.gap : 0; return `<td class="n ${v ? 'hi' : ''}">${v ? gbp(v) + `<br><small>${g.nExc + g.nGap} line${g.nExc + g.nGap > 1 ? 's' : ''}</small>` : '—'}</td>`; }).join('')}</tr>
    <tr class="tot"><th>Like for like</th><th class="n">${gbp(estSum)}</th>${B.map(b => { const g = gaps[b.id]; return `<th class="n">${qTotal(b) ? gbp(qTotal(b) + g.exc + g.gap) : '—'}</th>`; }).join('')}</tr>` : ''}
    <tr><td>Weeks</td><td class="n">${programme(P, prefs).weeks || '—'}</td>${B.map(b => `<td class="n">${esc(b.weeks || '—')}</td>`).join('')}</tr>
    </tbody></table></div><p class="hint">Green = cheapest for that section. Red = more than 30% over our estimate: check what's included.${anyLines ? ' Like for like adds back anything a builder excluded or didn\'t price, at our estimate.' : ''} ${lowTot ? `Lowest complete quote${anyLines ? ' (like for like)' : ''} ${gbp(lowTot)}${estSum ? `, ${lowTot > estSum ? 'above' : 'below'} our estimate by ${gbp(Math.abs(lowTot - estSum))}` : ''}.` : 'No complete quote yet: a partial quote leaves some rooms unpriced.'}</p>${notAsked.length ? `<p class="hint" id="notasked">Not compared, as the pack tells builders not to price ${notAsked.length === 1 ? 'it' : 'them'}: ${esc(lineNames(P, notAsked))} (${gbp(notAsked.reduce((t, w) => t + line(w), 0))} at our estimate).</p>` : ''}`) : ''}
  ${B.some(byTradeMode) ? `<h3>By trade</h3><div class="tablewrap"><table class="wt cmpq"><thead><tr><th>Trade</th><th class="n">Our estimate</th>${B.filter(byTradeMode).map(b => `<th class="n">${esc(b.name || 'Builder')}</th>`).join('')}</tr></thead><tbody>
    ${trades.map(k => `<tr><td>${esc(k)}</td><td class="n">${gbp(tEst[k])}</td>${B.filter(byTradeMode).map(b => { const v = num(b.trades[k]) * vatF(b); return `<td class="n ${v && tEst[k] && v > tEst[k] * 1.3 ? 'hi' : ''}">${v ? gbp(v) : '—'}</td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div><p class="hint">Our estimate by trade comes from the Works tab. Red = more than 30% over it.</p>` : ''}
  ${chosen ? contractHtml(P, chosen) : ''}
  ${chosen && lineSecs(P, chosen).size && !num(chosen.lump) ? `<button type="button" class="btn block" id="ratesq">${ic('refresh-cw')} Update my default rates from this quote</button>` : ''}
  <h3>Payments</h3>
  ${chosen ? `<p class="owed ${paidPct > donePct + 0.1 ? 'bad' : ''}" id="owed"><b>${gbp(contract - paid)}</b> still owed to ${esc(chosen.name || 'the builder')} of ${gbp(contract)}${due ? ` (${gbp(due)} of it has a date)` : ''}. Paid ${gbp(paid)} (${Math.round(paidPct * 100)}%), ${Math.round(donePct * 100)}% of the works marked done${paidPct > donePct + 0.1 ? ': paid ahead of work' : ''}.</p>${paidOther || dueOther ? `<p class="hint" id="oldpaid">${prevTxt(P, moneyOf(P, []))}</p>` : ''}` : '<p class="muted">Choose a builder above to track payments against their price.</p>'}
  ${pays.length ? `<div class="tablewrap"><table class="wt"><thead><tr><th>Date</th><th>For</th><th class="n">Amount</th><th></th></tr></thead><tbody>${pays.slice().sort((a, b) => a.date.localeCompare(b.date)).map(x => `<tr><td>${isDue(x) ? '<b class="warn">Due</b> ' : ''}${dmy(x.date)}</td><td>${esc(x.desc)}<br><small class="muted">${esc(paidTo(B, x))}</small></td><td class="n">${gbp(x.amount)}</td><td><button class="x" data-pdel="${x.id}" aria-label="Delete payment">${ic('trash-2')}</button></td></tr>`).join('')}</tbody></table></div>` : ''}
  <form id="payf" class="form inline"><b>Record a payment</b><div class="row2"><input type="date" name="date" value="${today()}" aria-label="Payment date" required><input name="amount" inputmode="decimal" placeholder="Amount £" aria-label="Amount paid" required></div>
    <input name="desc" placeholder="What for, e.g. first fix" aria-label="What the payment is for" required>
    ${B.length ? `<select name="builderId" aria-label="Builder">${B.map(b => `<option value="${b.id}" ${b.id === P.p.contractor ? 'selected' : ''}>${esc(b.name || 'Builder')}</option>`).join('')}</select>` : ''}
    <button class="btn primary">Add payment</button></form>`;
  const save = async () => { await saveProp(P, ['builders', 'payments', 'contractor', 'contract']); };
  document.getElementById('addb').onclick = async () => { const b = { id: uid(), name: `Builder ${B.length + 1}`, quote: {} }; B.push(b); routeState.openB = b.id; await save(); render(); };
  el.querySelectorAll('details.bq').forEach(d => {
    const b = B.find(x => x.id === d.dataset.bid);
    d.addEventListener('toggle', () => { if (d.open) routeState.openB = b.id; else if (routeState.linesDirty) { routeState.linesDirty = false; render(); } });
    const ld = d.querySelector('details.lines');
    if (ld) ld.addEventListener('toggle', e => { e.stopPropagation(); routeState.openLines = ld.open ? b.id : null; if (!ld.open && routeState.linesDirty) { routeState.linesDirty = false; render(); } });
    d.onchange = async e => {
      const t = e.target;
      if (t.dataset.lp || t.dataset.ls) { // line prices save in place so the keyboard stays up between lines
        const wid = t.dataset.lp || t.dataset.ls, l = { ...((b.lines ||= {})[wid] || {}) };
        if (t.dataset.lp) l.p = decNum(t.value) || ''; else l.s = t.value;
        if (l.s === 'exc') l.p = '';
        b.lines[wid] = l; routeState.openB = b.id; routeState.linesDirty = true; await save();
        const row = t.closest('.lrow'); row.classList.toggle('exc', l.s === 'exc'); const pin = row.querySelector('[data-lp]'); pin.disabled = l.s === 'exc'; if (l.s === 'exc') pin.value = '';
        const g = builderGaps(P, b); d.querySelector('[data-lsum]').textContent = `${g.nLines} priced, ${g.nExc} excluded${g.nGap ? `, ${g.nGap} not priced` : ''}`;
        const tot = builderTotal(P, b); d.querySelector('summary > .muted').textContent = tot ? gbp(tot) : 'no price yet'; d.querySelector('[data-lumpnote]').innerHTML = lumpNote(P, b);
        return;
      }
      if (t.dataset.bf === 'lump' && num(t.value) && !num(b.lump)) { // it would take over from prices already typed: ask first
        const own = builderTotal(P, b), lump = num(t.value) * vatF(b), vat = num(b.vat) ? ' including VAT' : '';
        if (own && Math.abs(own - lump) >= 1 && !confirm(`Use the ${gbp(lump)} lump sum${vat} as ${b.name || 'this builder'}'s price? The prices you've typed for them come to ${gbp(own)}${vat}. They're kept, but the lump sum is the price that counts until you clear it.`)) { t.value = ''; return; }
      }
      if (t.dataset.bf) b[t.dataset.bf] = ['lump', 'weeks'].includes(t.dataset.bf) ? num(t.value) || '' : t.value;
      if (t.dataset.bq) (b.quote ||= {})[t.dataset.bq] = num(t.value) || '';
      if (t.dataset.bt) (b.trades ||= {})[t.dataset.bt] = num(t.value) || '';
      routeState.openB = b.id; await save(); render();
    };
    d.querySelectorAll('[data-bact]').forEach(btn => btn.onclick = async () => {
      if (btn.dataset.bact === 'choose') { P.p.contractor = b.id; await save(); return render(); }
      const name = b.name || 'Builder', was = structuredClone(P.p), theirs = pays.filter(x => x.builderId === b.id), sum = theirs.reduce((t, x) => t + num(x.amount), 0);
      if (theirs.length && !await sure({ title: `Remove ${name}?`, body: `Their prices go. The ${gbp(sum)} you paid them stays in Payments and Costs under their name.`, ok: 'Remove builder' })) return;
      for (const x of theirs) x.builderName = name;
      P.p.builders = B.filter(x => x !== b); if (P.p.contractor === b.id) P.p.contractor = null;
      await save(); const now = structuredClone(P.p); scheduleSync(9000); render(); // hold the upload while Undo is on screen
      toast(`${name} removed${sum ? `. ${gbp(sum)} paid is kept` : ''}`, { label: 'Undo', fn: () => undoProp(was, now) });
    });
  });
  el.querySelectorAll('[data-sheet]').forEach(b => b.onclick = () => pickPriceSheet(P, b.dataset.sheet));
  if (chosen) bindContract(P, chosen, save);
  const rq = document.getElementById('ratesq'); if (rq) rq.onclick = () => ratesFromQuote(P, chosen);
  bindFolds(P, el);
  const pdrop = keepDraft(document.getElementById('payf'), `pay:${P.p.id}`);
  document.getElementById('payf').onsubmit = async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target));
    pays.push({ id: uid(), date: fd.date, amount: num(fd.amount), desc: fd.desc, builderId: fd.builderId || null }); await save(); pdrop(); render();
  };
  el.querySelectorAll('[data-pdel]').forEach(b => b.onclick = async () => { const gone = pays.find(x => x.id === b.dataset.pdel); P.p.payments = pays.filter(x => x !== gone); await save(); render(); toast('Payment deleted', { label: 'Undo', fn: async () => { const cur = await db.get('properties', P.p.id); if (!cur) return; cur.payments = [...(cur.payments || []), gone]; await db.put('properties', cur); render(); } }); });
}

// Real prices feed back into the default rates: line price ÷ quantity, averaged per item, shown old and new before saving
async function ratesFromQuote(P, b) {
  const rates = await getRates(), roomById = Object.fromEntries(P.rooms.map(r => [r.id, r])), acc = {};
  for (const w of P.works) {
    const l = b.lines?.[w.id], q = workQty(w, roomById[w.roomId]);
    if (!l || l.s === 'exc' || l.s === 'ps' || !(num(l.p) > 0) || !(q > 0) || !WORK_ITEMS.some(x => x.key === w.key)) continue; // provisional sums are guesses
    (acc[w.key] ||= { sum: 0, qty: 0, n: 0 }); acc[w.key].sum += num(l.p) * vatF(b); acc[w.key].qty += q; acc[w.key].n++;
  }
  const rows = Object.entries(acc).map(([k, a]) => ({ k, it: WORK_ITEMS.find(x => x.key === k), old: num(rates[k]), nw: Math.round(a.sum / a.qty * 100) / 100, n: a.n })).filter(r => Math.abs(r.nw - r.old) >= 0.5);
  if (!rows.length) return toast('Their line prices match your rates already');
  const m = modal(`<h3>Update default rates</h3><p class="hint">From ${esc(b.name || 'the builder')}'s line prices${num(b.vat) ? `, including ${num(b.vat)}% VAT` : ''}: price ÷ quantity, averaged where an item appears more than once. Untick any that were one-offs. Existing items keep their own rate.</p>
    <form id="rqf" class="form">${rows.map(r => `<label class="tick"><input type="checkbox" name="${esc(r.k)}" checked> ${esc(r.it.desc)}: ${gbp(r.old)} → <b>${gbp(r.nw)}</b> per ${esc(r.it.unit)} <small class="muted">${r.n} line${r.n > 1 ? 's' : ''}, ${r.nw > r.old ? '+' : '−'}${Math.round(Math.abs(r.nw - r.old) / (r.old || r.nw) * 100)}%</small></label>`).join('')}
    <button class="btn primary block">Save ticked rates</button></form>`);
  m.querySelector('#rqf').onsubmit = async e => {
    e.preventDefault(); const on = new Set(Object.keys(Object.fromEntries(new FormData(e.target))));
    const cur = (await db.get('settings', 'rates'))?.values || {};
    for (const r of rows) if (on.has(r.k)) cur[r.k] = r.nw;
    await db.put('settings', { ...((await db.get('settings', 'rates')) || {}), id: 'rates', at: today().slice(0, 7), values: cur }); m.close(); toast(`${on.size} rate${on.size === 1 ? '' : 's'} updated`);
  };
}

// ---------- builder contract: stage payments, retention, extras ----------
const STAGE_TEMPLATE = [['Deposit on start', 10, 'Builder on site, skip delivered'], ['Strip-out complete', 15, 'House stripped and cleared'], ['First fix complete', 20, 'Electrics, heating and plumbing first fix inspected'], ['Plastered', 20, 'All plastering finished'], ['Second fix complete', 20, 'Kitchen, bathroom, joinery and radiators in'], ['Practical completion', 15, 'Snag list agreed, certificates handed over']];
const HANDOVER_DOCS = [['eicr', 'Electrical installation certificate / EICR'], ['gsc', 'Gas safety certificate and boiler commissioning'], ['bc', 'Building control sign-off (if needed)'], ['warr', 'Boiler, windows and damp guarantees'], ['manuals', 'Manuals and keys handed over']];
// When the retention is paid: the one wording for the agreement, the snag list, the builder pack and the Builders tab
const retWhen = c => `paid ${num(c.retentionMonths) || 3} months after practical completion${c.pcDate ? ` (${dmy(c.pcDate)}, so due ${dmy(addMonths(c.pcDate, num(c.retentionMonths) || 3))})` : ''}, once the snagging list is signed off`;
// a new contract has a 6-month defects period (from v54; 12 is standard in JCT Minor Works). A contract saved before keeps its own
function contractOf(P) { return P.p.contract || (P.p.contract = { stages: [], retentionPct: 5, retentionMonths: 6, variations: [], handover: {} }); }
function extrasAgreed(P) { return (P.p.contract?.variations || []).filter(v => v.status === 'agreed').reduce((t, v) => t + num(v.amount), 0); }
// contract sum = chosen builder's price plus agreed extras
function contractSum(P) { const b = (P.p.builders || []).find(x => x.id === P.p.contractor); return b ? builderTotal(P, b) + extrasAgreed(P) : 0; }
// What each stage costs and what is still to pay. Stages are shares of the contract sum (quote plus agreed
// extras). Money already paid to this builder outside the stages (e.g. a deposit) counts towards the
// first unpaid stages, so the stages can't add up to more than the contract. The first unpaid stage also carries anything
// the paid stages fell short by, such as an extra agreed after they were paid: what's paid, due and held always adds up.
function stagePlan(P, chosen) {
  const c = contractOf(P), sum = contractSum(P), ret = Math.round(sum * num(c.retentionPct) / 100), pays = P.p.payments || [];
  const paidFor = st => pays.find(x => x.id === st.payId) || (st.coveredAt ? { date: st.coveredAt, covered: true, amount: 0 } : null);
  const mine = pays.filter(x => !x.builderId || x.builderId === chosen.id); // paid before any builder was added: theirs, as everywhere else
  // everything paid to this builder so far (except retention) is set against the stages in order
  const paidExRet = mine.filter(x => x.id !== c.retPayId).reduce((t, x) => t + num(x.amount), 0);
  const looseTotal = mine.filter(x => !x.stageId && x.id !== c.retPayId).reduce((t, x) => t + num(x.amount), 0);
  let cum = 0, first = true;
  const whole = Math.round(c.stages.reduce((t, st) => t + num(st.pct), 0)) === 100 && !c.stages.some(st => num(st.amount));
  const rows = c.stages.map((st, i) => {
    // the last stage takes up the odd pound from rounding the others
    const last = i === c.stages.length - 1, amt = last && whole ? Math.round(sum) - ret - cum : (num(st.amount) || Math.round(sum * num(st.pct) / 100)) - (last ? ret : 0), pd = paidFor(st);
    cum += amt;
    const left = cum - paidExRet, due = pd ? 0 : Math.max(0, first ? left : Math.min(amt, left));
    const short = pd || !first ? 0 : Math.max(0, cum - amt - (paidExRet - looseTotal)); // what the paid stages fell short by
    if (!pd) first = false;
    return { st, last, amt, pd, short, used: pd ? 0 : amt + short - due, due };
  });
  const paidTotal = mine.reduce((t, x) => t + num(x.amount), 0);
  const next = rows.find(r => !r.pd && (r.amt >= 1 || r.due >= 1 || num(r.st.pct) > 0)); // an optional 0% stage (materials) is never the next payment
  return { c, sum, ret, rows, paidFor, looseTotal, paidTotal, next, owed: rows.length && !next ? Math.max(0, sum - ret - paidExRet) : 0 }; // owed: agreed after the last stage was paid
}
// ---------- v56: stages from the priced schedule, work done (interim valuation), payments against work ----------
// The lines this builder's price covers, done or not: their own line prices, or (lump sum, trades, rooms) the lines it was asked to cover. A line done
// before the contract (done, never marked through a valuation) isn't theirs, as the agreement says
function contractLines(P, b) {
  const ls = lineSecs(P, b), trade = byTradeMode(b);
  return P.works.filter(w => { const l = b.lines?.[w.id] || {}; if (l.s === 'exc') return false; if (num(l.p) > 0 && !trade) return true;
    if (forSpecialist(w) || (w.status === 'done' && w.prog == null)) return false;
    return !!(num(b.lump) || (trade ? num(b.trades[tradeOfW(w)]) > 0 : !ls.has(secOfWork(w)) && num(b.quote?.[secOfWork(w)]) > 0)); });
}
// What each of those lines is worth in this contract, in whole pounds: the builder's own price where given, otherwise our estimate scaled so the
// lines add up to their price (the odd pound goes on the biggest line). Extras aren't lines: they are valued when agreed and paid through the stages
function lineValues(P, b) {
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r])), ws = contractLines(P, b), trade = byTradeMode(b), own = w => !trade && num(b.lines?.[w.id]?.p) > 0;
  const total = Math.round(builderTotal(P, b)), fixed = ws.filter(own).reduce((t, w) => t + Math.round(num(b.lines[w.id].p) * vatF(b)), 0);
  const est = ws.filter(w => !own(w)), estSum = est.reduce((t, w) => t + lineCost(w, roomById[w.roomId]), 0), rest = Math.max(0, total - fixed);
  const v = new Map(ws.map(w => [w.id, own(w) ? Math.round(num(b.lines[w.id].p) * vatF(b)) : estSum ? Math.round(lineCost(w, roomById[w.roomId]) * rest / estSum) : 0]));
  if (est.length && estSum) { const odd = rest - est.reduce((t, w) => t + v.get(w.id), 0), big = est.reduce((m, w) => v.get(w.id) > v.get(m.id) ? w : m, est[0]); v.set(big.id, v.get(big.id) + odd); }
  return { ws, v, total: [...v.values()].reduce((t, x) => t + x, 0) };
}
// How far along a line is: 0, 25, 50, 75 or 100%. Done is always 100%
const PROG = [0, 25, 50, 75, 100];
const progOf = w => w.status === 'done' ? 100 : PROG.includes(num(w.prog)) ? num(w.prog) : 0;
function workDone(P, b) {
  const L = lineValues(P, b), rows = L.ws.map(w => ({ w, value: L.v.get(w.id), pct: progOf(w), done: Math.round(L.v.get(w.id) * progOf(w) / 100) }));
  return { rows, total: L.total, done: rows.reduce((t, r) => t + r.done, 0), marked: rows.some(r => r.pct > 0) };
}
// Payments made (not just due) to this builder, retention apart, against the value of the work done
function paidAhead(P, b) {
  const c = contractOf(P), W = workDone(P, b), paid = paidPays(P.p).filter(x => (!x.builderId || x.builderId === b.id) && x.id !== c.retPayId).reduce((t, x) => t + num(x.amount), 0);
  const sum = contractSum(P), pp = sum ? paid / sum * 100 : 0, wp = W.total ? W.done / W.total * 100 : 0;
  return { ...W, paid, sum, paidPct: pp, donePct: wp, ahead: paid > W.done + 0.5 && paid > 0, far: pp - wp > 10 };
}
// Each phase's share of the priced work: the builder's line prices where they gave them, our estimate for the rest
function phaseShares(P, b) {
  const L = b ? lineValues(P, b) : null, roomById = Object.fromEntries(P.rooms.map(r => [r.id, r])), out = {};
  const ws = L && L.total ? L.ws : P.works.filter(w => !packOut(w)), val = w => L && L.total ? L.v.get(w.id) : lineCost(w, roomById[w.roomId]);
  for (const w of ws) out[phaseOf(w)] = (out[phaseOf(w)] || 0) + val(w);
  const t = Object.values(out).reduce((a, x) => a + x, 0); for (const k in out) out[k] = t ? out[k] / t : 0;
  return out;
}
// What each stage is paid for. upTo: the last phase finished at that stage ('none' before any work, 'end' at practical completion). Stages made
// before v56 have no upTo: their names are read
const PH_ORDER = ['pre', 'strip', 'first', 'plaster', 'second', 'decor', 'floor', 'handover'];
// read in this order: "Strip-out complete" is strip-out, not completion
const STAGE_NAMES = [[/material|deposit|on start|mobilis/i, 'none'], [/strip|clear/i, 'strip'], [/first fix/i, 'first'], [/plaster|skim/i, 'plaster'], [/second fix|kitchen|bathroom/i, 'second'], [/decorat|paint/i, 'decor'], [/floor|carpet/i, 'floor'], [/external|roof|outside/i, 'external'], [/practical|complet|handover|snag|final/i, 'end']];
const stageUpTo = st => st.upTo || STAGE_NAMES.find(([re]) => re.test(st.name || ''))?.[1] || null;
const SCHED_STAGES = [
  ['Materials ordered (against supplier invoices)', 'none', 'Optional: only against supplier invoices for materials delivered to site', []],
  ['Strip-out complete', 'strip', 'House stripped and cleared; surveys and tests done', ['pre', 'strip']],
  ['First fix complete', 'first', 'Electrics, heating, plumbing and damp first fix inspected', ['first']],
  ['Plastered', 'plaster', 'All plastering finished and dry', ['plaster']],
  ['Second fix complete', 'second', 'Kitchen, bathroom, joinery and radiators in', ['second']],
  ['External works complete', 'external', 'Roof, gutters, walls and yard finished', ['external']],
  ['Practical completion', 'end', 'Decorated and floored, snag list agreed, certificates handed over', ['decor', 'floor', 'handover']]];
// "Stages from the schedule": each stage is its phases' share of the priced lines, in whole per cent adding to 100. Materials stays at 0% unless typed;
// the last stage is never less than the retention, which comes off it
function schedStages(P, b) {
  const sh = phaseShares(P, b), c = contractOf(P);
  const L = SCHED_STAGES.map(([name, upTo, trigger, ks]) => ({ id: uid(), name, upTo, trigger, raw: ks.reduce((t, k) => t + (sh[k] || 0), 0) * 100 })).filter((x, i, a) => i === 0 || i === a.length - 1 || x.raw > 0);
  for (const x of L) x.pct = x.raw > 0 ? Math.max(1, Math.round(x.raw)) : 0;
  const last = L[L.length - 1], floor = Math.ceil(num(c.retentionPct)) + 1;
  if (last.pct < floor) last.pct = floor;
  let odd = 100 - L.reduce((t, x) => t + x.pct, 0);
  while (odd) { const big = L.slice(1).reduce((m, x) => x.pct > m.pct ? x : m, L[1]); const step = odd > 0 ? 1 : -1; if (big.pct + step < 1) break; big.pct += step; odd -= step; }
  return L.map(({ raw, ...x }) => x);
}
// Where the stages run ahead of the work: at each stage, the share of the contract paid by then against the share of the priced work finished by then.
// More than 10 points ahead is flagged. A stage whose name says nothing about the work isn't judged
function stagesAhead(P, b, stages = contractOf(P).stages) {
  const sh = phaseShares(P, b), out = []; let pay = 0, upto = -1, ext = false, end = false;
  for (const st of stages) {
    pay += num(st.pct); const k = stageUpTo(st);
    if (k === 'end') end = true; else if (k === 'external') ext = true; else if (PH_ORDER.includes(k)) upto = Math.max(upto, PH_ORDER.indexOf(k));
    const work = end ? 100 : (PH_ORDER.slice(0, upto + 1).reduce((t, x) => t + (sh[x] || 0), 0) + (ext ? sh.external || 0 : 0)) * 100;
    if (k) out.push({ st, pay, work, ahead: pay - work > 10 });
  }
  return out;
}
const aheadSay = x => `${Math.round(x.pay)}% paid for about ${Math.round(x.work)}% of the work`;
// why a stage isn't just its share: the same words on the screen and in the agreement
const stageNote = ({ amt, short, used }) => [short >= 1 && `plus ${gbp(short)} not covered by the stages already paid`, used >= 1 && `less ${gbp(used)} paid ${short >= 1 ? 'outside the stages' : 'earlier'}`].filter(Boolean).join(', ').replace(/^/, `${gbp(amt)} `);
// A section folded to one line that opens (v55). It opens by itself when it needs doing (open), and remembers being opened or shut for the session
const foldOpen = (P, k, open) => routeState.folds?.[P.p.id + ':' + k] ?? open;
const fold = (P, k, open, sum, inner, id = '') => `<details class="card fold" data-fold="${k}" ${id ? `id="${id}"` : ''} ${foldOpen(P, k, open) ? 'open' : ''}><summary>${sum}</summary><div class="foldin">${inner}</div></details>`;
const bindFolds = (P, el) => el.querySelectorAll('details.fold[data-fold]').forEach(d => d.addEventListener('toggle', () => { (routeState.folds ||= {})[P.p.id + ':' + d.dataset.fold] = d.open; }));
function contractHtml(P, chosen) {
  const c = contractOf(P), base = builderTotal(P, chosen), pays = P.p.payments || [];
  const { sum, ret, rows, looseTotal, paidTotal, owed, next: nx } = stagePlan(P, chosen), next = nx?.st;
  const retDue = c.pcDate ? addMonths(c.pcDate, num(c.retentionMonths) || 3) : '';
  const retPaid = pays.find(x => x.id === c.retPayId);
  const vars = c.variations || [], dueTotal = sumAmt(duePays(P.p).filter(x => !x.builderId || x.builderId === chosen.id)); // paidTotal counts these, as they are spoken for
  const room = id => P.rooms.find(r => r.id === id)?.name || 'Whole house';
  return `<h3>Contract with ${esc(chosen.name || 'builder')}</h3>
  <div class="stats">
    <div class="stat"><span>${gbp(sum)}</span>contract sum<br><small>${gbp(base)} quote${extrasAgreed(P) ? ` + ${gbp(extrasAgreed(P))} extras` : ''}</small></div>
    <div class="stat ${next || owed >= 1 ? '' : 'good'}"><span>${next ? gbp(nx.due) : owed >= 1 ? gbp(owed) : '—'}</span>${!next && owed >= 1 ? 'still to pay<br><small>agreed after the last stage was paid: use Record a payment</small>' : next ? `next payment<br><small>when: ${esc(next.trigger || next.name)}</small>` : c.stages.length ? 'all stages paid' : 'no stages set'}</div>
    <div class="stat"><span>${gbp(ret)}</span>retention ${num(c.retentionPct)}%${gl('retention')}<br><small>${retPaid ? (isDue(retPaid) ? 'to be released ' : 'released ') + dmy(retPaid.date) : retDue ? 'release ' + dmy(retDue) : 'held after completion'}</small></div>
  </div>
  <div class="card form" id="ctr">
    <b>Stage payments</b>
    ${c.stages.length ? '<p class="hint">Pay only for a stage that is finished and seen. Stages share the contract sum, extras included; retention comes off the last.</p>' : ''}
    ${looseTotal && c.stages.length ? `<p class="small">${gbp(looseTotal)} ${(L => !L.some(isDue) ? 'already paid' : L.every(isDue) ? 'due' : 'paid or due')(pays.filter(x => !x.stageId && x.id !== c.retPayId && (!x.builderId || x.builderId === chosen.id)))} to ${esc(chosen.name || 'this builder')} outside the stages counts towards the first unpaid stages.</p>` : ''}
    <p class="small ${paidTotal > sum ? 'bad' : 'muted'}">Paid so far ${gbp(paidTotal - dueTotal)} of ${gbp(sum)}${dueTotal ? `, with ${gbp(dueTotal)} more due` : ''}${paidTotal > sum ? `: ${gbp(paidTotal - sum)} more than the contract sum` : ''}.</p>
    ${(A => A.marked || A.far ? `<p class="small ${A.ahead ? A.far ? 'bad' : 'warn' : 'muted'}" id="workdone">Work done ${gbp(A.done)} of ${gbp(A.total)} (${Math.round(A.donePct)}%)${A.marked ? '' : ', nothing marked yet under Work done below'}, against ${gbp(A.paid)} paid (${Math.round(A.paidPct)}%)${A.ahead ? `: ${gbp(A.paid - A.done)} paid ahead of the work${A.far ? '. Hold the next payment until the work catches up' : ''}` : ''}.</p>` : '')(paidAhead(P, chosen))}
    ${(x => x ? `<p class="small bad" id="stahead">${esc(x.st.name)}: ${aheadSay(x)}. Payments this far ahead leave you out of pocket if the builder stops. "Stages from the schedule" sets each stage to the work it pays for.</p>` : '')(c.stages.length && !rows.some(r => r.pd) ? stagesAhead(P, chosen).find(x => x.ahead) : null)}
    ${c.stages.length ? `<label>Date for the next payment<input type="date" id="spdate" value="${today()}"></label><div class="stages">
    ${rows.map(row => { const { st, last, amt, pd, short, used, due } = row; return `<div class="stage ${pd ? 'paid' : st === next ? 'next' : ''}" data-st="${st.id}">
      <input data-sf="name" value="${esc(st.name)}" aria-label="Stage name">
      <small class="muted">${esc(st.trigger || '')}</small>
      <div class="stage-row"><label class="pctl"><input data-sf="pct" inputmode="decimal" value="${esc(st.pct)}" aria-label="Percent of contract sum"> %</label><b>${pd ? (pd.covered ? '—' : gbp(num(pd.amount))) : gbp(due)}</b>${last && ret && !pd ? `<small class="muted">less ${gbp(ret)} retention</small>` : ''}${!pd && (short >= 1 || used >= 1) ? `<small class="muted">${stageNote(row)}</small>` : ''}
      ${pd ? `<span class="okc small">${ic('check', 's')} ${pd.covered ? 'Covered by earlier payments' : isDue(pd) ? 'Due' : 'Paid'} ${dmy(pd.date)}</span>` : amt < 1 && due < 1 && !num(st.pct) ? '<small class="muted">Optional: type a % only if you agree to pay for materials against invoices</small>' : `<button type="button" class="btn small ${st === next ? 'primary' : ''}" data-spay="${st.id}" data-amt="${due}">${due > 0 ? 'Mark paid' : 'Mark done (already paid)'}</button>`}</div></div>`; }).join('')}
    </div>
    <p class="small ${Math.round(c.stages.reduce((t, st) => t + num(st.pct), 0)) === 100 ? 'muted' : 'bad'}">Stages add up to ${c.stages.reduce((t, st) => t + num(st.pct), 0)}% of the contract sum.</p>
    ${rows.some(r => r.pd) ? '' : `<button type="button" class="btn small" id="stsched">${ic('list-checks', 's')} Redo as stages from the schedule</button>`}` : `<p class="hint">Stages from the schedule follow the priced work, so you never pay far ahead of it.</p><div class="btnrow grow stbtns"><button type="button" class="btn primary" id="stsched">From the schedule</button><button type="button" class="btn" id="ststd" aria-label="Standard stages: 10, 15, 20, 20, 20 and 15 percent">Standard 10–20%</button></div>`}
    ${fold(P, 'ret', false, `<b>Retention, defects period and terms</b><span class="muted">${esc(c.retentionPct ?? 5)}% held for ${esc(c.retentionMonths ?? 3)} months · terms ${termsOn(c) ? 'printed' : 'off'}</span>`, `<div class="row2"><label>Retention %<input data-cf="retentionPct" inputmode="decimal" value="${esc(c.retentionPct ?? 5)}"></label><label>Defects period (months)<input data-cf="retentionMonths" inputmode="decimal" value="${esc(c.retentionMonths ?? 3)}"></label></div>
    <p class="hint" id="dlphint">12 months is standard in JCT Minor Works; new contracts here start at 6.</p>
    <b>Standard terms on the agreement</b><label class="tick"><input type="checkbox" id="termson" ${termsOn(c) ? 'checked' : ''}> Print the standard terms (payment notices, disputes, safety, insurance, Building Regulations, hours, delays, ending it)</label>
    <label>Delay damages £ a week (blank = none)<input data-cf="ldWeek" inputmode="decimal" value="${esc(c.ldWeek || '')}"></label>
    <p class="hint">Template terms, not legal advice: have a solicitor check them before you rely on them.${contractSum(P) > JCT_OVER ? ' Over £25,000, a published form such as JCT Minor Works is worth considering.' : ''}</p>`)}
  </div>
  ${fold(P, 'vars', vars.some(v => (v.status || 'proposed') === 'proposed'), `<b>Extras and variations</b><span class="muted">${vars.length ? `${vars.length} · ${gbp(extrasAgreed(P))} agreed${vars.filter(v => (v.status || 'proposed') === 'proposed').length ? `, ${vars.filter(v => (v.status || 'proposed') === 'proposed').length} to agree` : ''}` : 'none yet'}</span>`, `
  <div class="card form" id="vars">
    <p class="hint">Agree a price before the work is done. Agreed extras add to the contract sum and the forecast.</p>
    ${vars.length ? `<div class="tablewrap"><table class="wt"><thead><tr><th>Extra</th><th class="n">£</th><th>Status</th><th></th></tr></thead><tbody>${vars.map(v => `<tr data-v="${v.id}"><td>${esc(v.desc)}<br><small class="muted">${esc(room(v.roomId))} · ${dmy(v.date)}</small></td><td class="n">${gbp(num(v.amount))}</td><td><select data-vf="status" aria-label="Status">${[['proposed', 'Proposed'], ['agreed', 'Agreed'], ['rejected', 'Rejected']].map(([k, l]) => `<option value="${k}" ${v.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td><td><button type="button" class="icon-btn" data-vdel="${v.id}" aria-label="Delete extra">${ic('trash-2', 's')}</button></td></tr>`).join('')}</tbody></table></div>` : ''}
    <form id="varf"><input name="desc" placeholder="e.g. replace joist ends" aria-label="What the extra is" required>
    <div class="row2"><input name="amount" inputmode="decimal" placeholder="Price £" aria-label="Price of the extra" required><select name="roomId" aria-label="Room"><option value="">Whole house</option>${P.rooms.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select></div>
    <button class="btn small">${ic('plus', 's')} Add extra</button></form>
  </div>
`)}
  ${(W => W.rows.length ? fold(P, 'val', false, `<b>Work done (interim valuation)</b><span class="muted">${gbp(W.done)} of ${gbp(W.total)}</span>`, `<div class="card form" id="valf">
    <p class="hint">How far along each line is. Value of work done is each line's price times that share; compare it with what you've paid before paying a stage. 100% marks the line done.</p>
    ${W.rows.map(({ w, value, pct, done }) => `<div class="vrow" data-vw="${w.id}"><span>${esc(w.desc || ITEM[w.key]?.desc || '')}<br><small class="muted">${esc(P.rooms.find(r => r.id === w.roomId)?.name || 'Whole house')} · ${gbp(value)}${done ? ` · ${gbp(done)} done` : ''}</small></span><select aria-label="Per cent complete: ${esc(w.desc || '')}" data-prog="${w.id}">${PROG.map(v => `<option value="${v}" ${v === pct ? 'selected' : ''}>${v}%</option>`).join('')}</select></div>`).join('')}
    <a class="btn block" href="#/p/${P.p.id}/print/valuation">${ic('file-text')} Valuation (PDF)</a></div>`) : '')(workDone(P, chosen))}
  <a class="btn block" href="#/p/${P.p.id}/print/contract">${ic('file-text')} Agreement and payment schedule (PDF)</a>
  ${fold(P, 'pc', !!(c.pcDate && ret && !retPaid) || (P.works.length > 0 && P.works.every(w => w.status === 'done')), `<b>Practical completion</b><span class="muted">${c.pcDate ? `finished ${dmy(c.pcDate)}${ret && !retPaid ? ' · retention to release' : ''}` : 'not yet'}</span>`, `
  <div class="card form" id="pc">
    <label>Date the works were finished<input type="date" data-cf="pcDate" value="${esc(c.pcDate || '')}"></label>
    ${HANDOVER_DOCS.map(([k, l]) => `<label class="tick"><input type="checkbox" data-hd="${k}" ${c.handover?.[k] ? 'checked' : ''}> ${esc(l)}</label>`).join('')}
    ${c.pcDate && ret && !retPaid ? `<p class="hint">Retention is ${retWhen(c)}.</p><label>Date paid<input type="date" id="retdate" value="${today()}"></label><button type="button" class="btn small" id="retpay">Mark retention paid (${gbp(ret)})</button>` : ''}
  </div>`)}`;
}
function bindContract(P, chosen, save) {
  const c = contractOf(P), ctr = document.getElementById('ctr'); if (!ctr) return;
  const sum = () => contractSum(P);
  const std = document.getElementById('ststd');
  if (std) std.onclick = async () => { c.stages = STAGE_TEMPLATE.map(([name, pct, trigger]) => ({ id: uid(), name, pct, trigger })); await save(); render(); };
  const sch = document.getElementById('stsched');
  if (sch) sch.onclick = async () => { c.stages = schedStages(P, chosen); await save(); render(); toast(`${c.stages.length} stages set from the schedule`); };
  const vf = document.getElementById('valf');
  if (vf) vf.onchange = async e => { const id = e.target.dataset.prog, w = id && P.works.find(x => x.id === id); if (!w) return;
    const v = num(e.target.value); w.prog = v; if (v === 100) w.status = 'done'; else if (w.status === 'done') w.status = (P.p.builders || []).some(b => lineUsed(b.lines?.[w.id])) ? 'quoted' : 'planned';
    w.progAt = today(); await saveRec('works', w); toast('Saved'); render(); };
  ctr.onchange = async e => {
    const t = e.target, row = t.closest('[data-st]');
    if (row && t.dataset.sf) { const st = c.stages.find(x => x.id === row.dataset.st); st[t.dataset.sf] = t.dataset.sf === 'pct' ? num(t.value) : t.value; }
    else if (t.id === 'termson') c.terms = t.checked;
    else if (t.dataset.cf) c[t.dataset.cf] = t.dataset.cf === 'ldWeek' && t.value.trim() === '' ? '' : num(t.value);
    await save(); render();
  };
  ctr.querySelectorAll('[data-spay]').forEach(b => b.onclick = async () => {
    const st = c.stages.find(x => x.id === b.dataset.spay), when = document.getElementById('spdate')?.value || today();
    const plan = stagePlan(P, chosen), row = plan.rows.find(r => r.st === st), amt = row ? row.due : num(b.dataset.amt);
    if (amt <= 0) { st.coveredAt = when; await save(); render(); return toast(`${st.name}: covered by earlier payments`); }
    const cap = plan.sum - (c.retPayId ? 0 : plan.ret);
    if (plan.paidTotal + amt > cap + 1 && !confirm(`This takes payments to ${chosen.name || 'the builder'} to ${gbp(plan.paidTotal + amt)}, more than the ${gbp(cap)} due before retention. Pay it anyway?`)) return;
    const pay = { id: uid(), date: when, amount: amt, desc: st.name, builderId: chosen.id, stageId: st.id };
    (P.p.payments ||= []).push(pay); st.payId = pay.id; await save(); render(); toast(`${st.name}: ${gbp(pay.amount)} recorded`);
  });
  const vars = document.getElementById('vars');
  document.getElementById('varf').onsubmit = async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target));
    (c.variations ||= []).push({ id: uid(), date: today(), desc: fd.desc, amount: num(fd.amount), roomId: fd.roomId || null, status: 'proposed' }); await save(); render();
  };
  vars.onchange = async e => { const row = e.target.closest('[data-v]'); if (!row || !e.target.dataset.vf) return; c.variations.find(v => v.id === row.dataset.v)[e.target.dataset.vf] = e.target.value; await save(); render(); };
  vars.querySelectorAll('[data-vdel]').forEach(b => b.onclick = async () => { if (!await sure({ title: 'Delete this extra?', body: (c.variations.find(v => v.id === b.dataset.vdel) || {}).desc || '', ok: 'Delete extra' })) return; c.variations = c.variations.filter(v => v.id !== b.dataset.vdel); await save(); render(); });
  const pc = document.getElementById('pc');
  pc.onchange = async e => { const t = e.target; if (t.dataset.hd) (c.handover ||= {})[t.dataset.hd] = t.checked; else if (t.dataset.cf === 'pcDate') c.pcDate = t.value; await save(); if (!t.dataset.hd) render(); else toast('Saved'); };
  const rp = document.getElementById('retpay');
  if (rp) rp.onclick = async () => {
    // retention is the only hold the builder has to come back: check before letting it go
    const due = addMonths(c.pcDate, num(c.retentionMonths) || 3), when = document.getElementById('retdate')?.value || today();
    const open = (await db.byProp('snags', P.p.id)).filter(x => x.status !== 'signed' && (x.rag === 'r' || x.rag === 'a')).length;
    const why = [when < due ? `it isn't due until ${dmy(due)}` : '', open ? `${open} red or amber snag${open === 1 ? ' is' : 's are'} still open` : ''].filter(Boolean);
    if (why.length && !confirm(`Release retention early? ${why.join(' and ').replace(/^./, c => c.toUpperCase())}. Once paid, the builder has less reason to come back.`)) return;
    const amt = Math.round(sum() * num(c.retentionPct) / 100); const pay = { id: uid(), date: when, amount: amt, desc: 'Retention released', builderId: chosen.id }; (P.p.payments ||= []).push(pay); c.retPayId = pay.id; await save(); render(); };
}

function quoteSections(P) { return ['house', ...P.rooms.filter(r => P.works.some(w => w.roomId === r.id)).map(r => r.id)]; }
// Line-item quotes: b.lines[workId] = { p: price, s: 'inc' | 'ps' | 'exc' }. A section with any line priced or excluded
// is totalled from its lines; other sections keep the per-room price. A lump sum still wins over both.
const LINE_ST = [['inc', 'Included'], ['ps', 'Provisional sum'], ['exc', 'Excluded']];
const secOfWork = w => w.roomId || 'house';
const lineUsed = l => !!l && (num(l.p) > 0 || l.s === 'exc');
function lineSecs(P, b) { const s = new Set(); for (const w of P.works) if (lineUsed(b.lines?.[w.id])) s.add(secOfWork(w)); return s; }
// a quote "plus VAT" is grossed up everywhere it's used, so it compares with quotes from builders who don't charge VAT
const vatF = b => 1 + ([5, 20].includes(num(b.vat)) ? num(b.vat) : 0) / 100;
function builderSection(P, b, sid, ls = lineSecs(P, b)) {
  if (byTradeMode(b)) return 0; // priced by trade: there are no room figures
  if (!ls.has(sid)) return num(b.quote?.[sid]) * vatF(b);
  return P.works.filter(w => secOfWork(w) === sid).reduce((t, w) => { const l = b.lines?.[w.id]; return t + (l && l.s !== 'exc' ? num(l.p) : 0); }, 0) * vatF(b);
}
// Price by trade (how most quotes arrive): b.trades[trade] = price. A lump sum still wins; trade prices win over rooms and lines.
const tradeOfW = w => w.trade || 'General';
const byTradeMode = b => !num(b.lump) && Object.values(b.trades || {}).some(v => num(v) > 0);
function tradeEst(P, count = () => true) { const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r])), t = {}; for (const w of P.works) if (count(w)) t[tradeOfW(w)] = (t[tradeOfW(w)] || 0) + lineCost(w, roomById[w.roomId]); return t; }
// said wherever a lump sum is standing in for prices that add up to something else
function lumpNote(P, b) {
  const own = num(b.lump) ? builderTotal(P, { ...b, lump: '' }) : 0; if (!own || Math.abs(own - builderTotal(P, b)) < 1) return '';
  return `<b>The ${gbp(builderTotal(P, b))} lump sum is the price being used.</b> The prices typed below come to ${gbp(own)}. They're kept: clear the lump sum to use them.`;
}
function builderTotal(P, b) { if (num(b.lump)) return num(b.lump) * vatF(b); if (byTradeMode(b)) return Object.values(b.trades).reduce((t, v) => t + num(v), 0) * vatF(b); const ls = lineSecs(P, b); return quoteSections(P).reduce((t, id) => t + builderSection(P, b, id, ls), 0); }
// What the chosen builder's price covers, line by line, for the agreement: priced (ps: the ones that are a provisional sum), left out by them, already done, for a specialist, or never priced
function scopeOf(P, b) {
  const g = { priced: [], ps: [], exc: [], done: [], other: [], none: [] }, ls = lineSecs(P, b), trade = byTradeMode(b);
  for (const w of P.works) { const l = b.lines?.[w.id] || {}, own = num(l.p) > 0 && !trade;
    if (l.s === 'exc') g.exc.push(w);
    else if (own) { g.priced.push(w); if (l.s === 'ps') g.ps.push(w); } // done or not: they priced it
    else if (w.status === 'done') g.done.push(w);
    else if (forSpecialist(w)) g.other.push(w);
    else (num(b.lump) || (trade ? num(b.trades[tradeOfW(w)]) > 0 : !ls.has(secOfWork(w)) && num(b.quote?.[secOfWork(w)]) > 0) ? g.priced : g.none).push(w); }
  return g;
}
// what a line-priced quote leaves out, valued at our own estimate, so cheap quotes can be compared like for like
function builderGaps(P, b, count = w => !packOut(w) || num(b.lines?.[w.id]?.p) > 0) { // count: which works to look at. What the pack said not to price is no gap in a quote
  const g = { exc: 0, nExc: 0, gap: 0, nGap: 0, ps: 0, nLines: 0 };
  const lump = !!num(b.lump), ls = lineSecs(P, b), roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  if (byTradeMode(b)) { // a trade they didn't price is left out, at our estimate
    for (const w of P.works) if (!count(w)) continue; else if (b.lines?.[w.id]?.s === 'exc') { g.exc += lineCost(w, roomById[w.roomId]); g.nExc++; } else if (!(num(b.trades[tradeOfW(w)]) > 0)) { g.gap += lineCost(w, roomById[w.roomId]); g.nGap++; }
    return g;
  }
  for (const w of P.works) {
    if (!count(w)) continue;
    if (forSpecialist(w) && !lineUsed(b.lines?.[w.id])) { g.gap += lineCost(w, roomById[w.roomId]); g.nGap++; continue; } // never in a lump sum or a room price: the pack left it out
    if (!ls.has(secOfWork(w))) { // no line prices here: one price covers the whole section, and no price at all leaves it all out
      const v = lump || num(b.quote?.[secOfWork(w)]) > 0 ? 0 : lineCost(w, roomById[w.roomId]); if (v) { g.gap += v; g.nGap++; }
      continue;
    }
    if (lump && b.lines?.[w.id]?.s !== 'exc') { if (num(b.lines?.[w.id]?.p)) { g.nLines++; if (b.lines[w.id].s === 'ps') g.ps += num(b.lines[w.id].p); } continue; } // a lump sum covers every line it doesn't exclude
    const l = b.lines?.[w.id], est = lineCost(w, roomById[w.roomId]);
    if (l?.s === 'exc') { g.exc += est; g.nExc++; }
    else if (!num(l?.p)) { g.gap += est; g.nGap++; }
    else { g.nLines++; if (l.s === 'ps') g.ps += num(l.p); }
  }
  return g;
}
// work the chosen builder's price doesn't cover, at our estimate. It costs money whoever does it, so it's all here; asked: only what the pack asked them to price. open: only what's still to be done, for a figure that already has the money spent in it
function contractGap(P, open = false, asked = false) {
  const b = (P.p.builders || []).find(x => x.id === P.p.contractor); if (!b || !contractSum(P) || (open && (P.p.status === 'let' || P.p.contract?.pcDate))) return 0;
  const g = builderGaps(P, b, w => (!open || w.status !== 'done') && !(asked && packOut(w))); return g.exc + g.gap;
}
// ---------- deal appraisal ----------
// lending terms and targets that are the same for every deal: set once in Settings, overridden per property on the Deal tab
// [field, label, glossary entry]
const DEAL_SETTINGS = [['legal', 'Legal and searches £', 'searches'], ['survey', 'Survey £'], ['deposit', 'Buy-to-let deposit % of price', 'deposit'], ['refiRate', 'Mortgage rate % a year', 'io'], ['productFee', 'Mortgage product fee %', 'productfee'], ['refiLtv', 'Refinance loan, % of end value (LTV)', 'ltv'], ['refiCosts', 'Refinance costs £', 'refi'], ['months', 'Months to refinance', 'refi'], ['bridgeLtv', 'Bridge loan, % of price (LTV)', 'ltv'], ['bridgeRate', 'Bridge interest % a month', 'bridge'], ['bridgeFee', 'Bridge fee %', 'bridge'], ['bridgeCosts', 'Bridge valuation, legal, admin £', 'bridge'], ['bridgeWorks', 'Bridge pays for works, % of works', 'bridgeworks'], ['bridgeExit', 'Bridge exit fee %', 'bridgeworks'], ['bridgeMin', 'Bridge minimum months of interest', 'bridgeworks'], ['holdMonth', "Monthly bills while it's empty £", 'holding'], ['running', 'Management and running costs, % of rent', 'running'], ['voids', 'Empty weeks and repairs, % of rent', 'voids'], ['stressRate', 'Lender stress rate % (blank = mortgage rate)', 'stress'], ['stressCover', 'Rent cover needed %', 'cover'], ['insurance', 'Insurance £ a year'], ['licence', 'Licence £ a year', 'licence'], ['target', 'Target: most money left in £', 'leftin'], ['minNet', 'Target: least profit £ a month', 'profit'], ['minRoi', 'Target: least return % a year (mortgage or cash)', 'roi']];
const DEAL_FLAGS = [['productFeeAdd', 'Add the product fee to the loan'], ['bridgeRetained', 'Bridge interest is retained (taken from the loan at the start)', 'retained']];
// How the purchase is paid for. Stored per property (deal.fund); a property without one is a bridge, as every deal was before v45.
// The default in Settings is copied onto new properties when they're made, so changing it never moves an existing property's figures.
const FUNDS = [['bridge', 'Bridge, then refinance'], ['btl', 'Buy-to-let mortgage'], ['cash', 'Cash']], isFund = v => FUNDS.some(([k]) => k === v), isSimple = d => d.fund === 'btl' || d.fund === 'cash';
const dealOf = (P, prefs) => ({ ...DEAL_DEFAULTS, ...(prefs?.deal || {}), ...(P.p.deal || {}), fund: isFund(P.p.deal?.fund) ? P.p.deal.fund : 'bridge' });
const DEAL_DEFAULTS = { reservation: 0, pack: 0, sdltOverride: '', legal: 2000, survey: 700, holdMonth: 290, months: 6, bridgeLtv: 70, bridgeRate: 0.69, bridgeFee: 2, bridgeCosts: 1300, bridgeWorks: 0, bridgeExit: 0, bridgeMin: 0, gdv: '', refiLtv: 75, refiRate: 6.44, refiCosts: 1000, rent: '', running: 8, insurance: 350, licence: 199, stressRate: '', stressCover: 125, target: 25000, minNet: 100, minRoi: 5, deposit: 25, voids: 5, productFee: 0, productFeeAdd: false, bridgeRetained: false, worksSource: 'estimate', worksManual: '' };
// SDLT for a company buying residential property (higher rates: standard bands + 5% surcharge), England from April 2025.
function sdltCompany(price) {
  if (price < 40000) return 0;
  const bands = [[125000, 0.05], [250000, 0.07], [925000, 0.10], [1500000, 0.15], [Infinity, 0.17]];
  let tax = 0, lo = 0; for (const [hi, r] of bands) { if (price > lo) tax += (Math.min(price, hi) - lo) * r; lo = hi; }
  return Math.floor(tax);
}
// Wales: Land Transaction Tax higher residential rates (companies and additional homes), from 11 Dec 2024. Check gov.wales before relying on it.
function lttHigher(price) {
  if (price < 40000) return 0;
  const bands = [[180000, 0.05], [250000, 0.085], [400000, 0.10], [750000, 0.125], [1500000, 0.15], [Infinity, 0.17]];
  let tax = 0, lo = 0; for (const [hi, r] of bands) { if (price > lo) tax += (Math.min(price, hi) - lo) * r; lo = hi; }
  return Math.floor(tax);
}
const WALES_PC = /^(CF|SA|NP|LL|LD)\d/i;
// v56: a property in Wales, by the same test as LTT on the Deal (the tick there, or a Welsh postcode). Lettings there are occupation contracts
const inWales = p => isWales({ ...(p?.deal || {}), _pc: p?.postcode });
const isWales = d => d.wales === true || d.wales === 'true' || (d.wales === undefined && WALES_PC.test(String(d._pc || '').trim()));
const taxAuto = (d, price) => isWales(d) ? lttHigher(price) : sdltCompany(price);
// lenders on short fixes often test the rent against a notional rate above the pay rate: blank = pay rate
const stressAt = d => num(d.stressRate) || num(d.refiRate);
// actual works cost so far plus what is still owed to the chosen builder, so a part-paid job isn't counted as cheaper than it is
// A payment or a receipt dated ahead is due, not spent. P.recDue: the works receipts still to come, which the deal on actual spend counts too
const isDue = x => String(x.date || '').slice(0, 10) > today(), sumAmt = L => L.reduce((t, x) => t + num(x.amount), 0), paidPays = p => (p.payments || []).filter(x => !isDue(x)), duePays = p => (p.payments || []).filter(isDue);
function worksActual(P, spentW) {
  const paidChosen = (P.p.payments || []).filter(x => !x.builderId || x.builderId === P.p.contractor).reduce((t, x) => t + num(x.amount), 0);
  const chosen = (P.p.builders || []).some(b => b.id === P.p.contractor), dueNow = duePays(P.p).filter(x => !chosen || !x.builderId || x.builderId === P.p.contractor); // nothing still down as due to a builder who has been replaced
  return spentW + sumAmt(dueNow) + num(P.recDue) + Math.max(0, contractSum(P) - paidChosen);
}
function appraise(d, price, works) {
  const v = k => num(d[k]);
  const sdltBase = price; // SDLT on the purchase price only (reservation fee excluded, Daniel 15 Dec 2026)
  const sdlt = d.sdltOverride !== '' && d.sdltOverride != null ? v('sdltOverride') : taxAuto(d, sdltBase);
  const simple = isSimple(d); // a mortgage or cash from day one: no bridge, no refinance
  // v56 refurbishment bridge: the lender can also pay a share of the works (drawn as they're done; interest charged on it for the whole term here, to be safe),
  // take an exit fee when it's repaid, and charge a minimum number of months' interest. All 0 by default: the figures as before
  const worksLoan = simple ? 0 : Math.max(0, works) * Math.min(100, Math.max(0, v('bridgeWorks'))) / 100;
  const bridgeLoan = simple ? 0 : price * v('bridgeLtv') / 100 + worksLoan, intMonths = Math.max(v('months'), v('bridgeMin'));
  const bridgeInterest = bridgeLoan * v('bridgeRate') / 100 * intMonths;
  const bridgeFee = bridgeLoan * v('bridgeFee') / 100, exitFee = simple ? 0 : bridgeLoan * Math.max(0, v('bridgeExit')) / 100;
  // v55: a mortgage or cash buy with big works sits empty while they are done: the bills, and on a mortgage its interest, for those months.
  // v56 (CTO v55 check F10): not a step at 10% of the price, where £200 more works added about £4,200, but in proportion: none at 5% of the price or less,
  // all the months at 15% or more, and a share of them between (works of 10% count half). holdShare is that share, holdMonths the months counted
  const holdShare = simple && price > 0 ? Math.min(1, Math.max(0, (works / price - .05) / .1)) : simple ? 0 : 1, holdMonths = v('months') * holdShare;
  const big = simple && holdShare > 0, refiCosts = simple ? 0 : v('refiCosts');
  // the lender lends the lower of LTV and what the rent covers at the stress rate
  const ltvLoan = d.fund === 'btl' ? price * Math.max(0, 100 - v('deposit')) / 100 : simple ? 0 : v('gdv') * v('refiLtv') / 100, sAt = stressAt(d), cover = (v('stressCover') > 0 ? v('stressCover') : 125) / 100;
  const rentLoan = v('rent') > 0 && sAt > 0 ? v('rent') * 12 / (cover * sAt / 100) : Infinity;
  const actualLoan = num(d._loan) > 0; // refinance done: the loan you got, not a forecast
  const refiLoan = actualLoan ? num(d._loan) : Math.min(ltvLoan, rentLoan), loanBy = actualLoan ? 'actual' : rentLoan < ltvLoan ? 'rent' : 'ltv';
  const holdBills = v('holdMonth') * holdMonths, holdInt = big && d.fund === 'btl' ? refiLoan * v('refiRate') / 100 / 12 * holdMonths : 0, holding = holdBills + holdInt;
  // product fee: paid in cash, or added to the loan (no cash now, but interest on it for ever)
  const productFee = refiLoan * Math.max(0, v('productFee')) / 100, feeAdded = !!d.productFeeAdd && d.productFeeAdd !== 'false', feeCash = feeAdded ? 0 : productFee;
  // costs you've recorded can replace the estimates, group by group (purchase, holding, finance). Until a group is marked
  // all paid the higher of the two is used, so bills still to come don't drop out of a part-paid deal
  const act = d._act || {}, est = { purchase: v('reservation') + v('pack') + sdlt + v('legal') + v('survey'), holding, finance: simple ? feeCash : bridgeFee + v('bridgeCosts') + bridgeInterest + exitFee };
  const useAct = k => act[k] > 0 && (!!d._paid?.[k] || act[k] >= est[k]), used = k => useAct(k) ? act[k] : est[k];
  const allIn = price + used('purchase') + works + used('holding') + used('finance') + refiCosts + (simple ? 0 : feeCash);
  // retained interest is held back from the bridge advance on day one, so more cash is needed up front
  const retained = !!d.bridgeRetained && d.bridgeRetained !== 'false';
  const leftIn = allIn - refiLoan;
  const peak = simple ? leftIn : allIn - (retained || useAct('finance') ? 0 : bridgeInterest) - (useAct('finance') ? 0 : exitFee) - refiCosts - feeCash - bridgeLoan; // interest and the exit fee are paid from the refinance
  const rentY = v('rent') * 12, interest = (refiLoan + (feeAdded ? productFee : 0)) * v('refiRate') / 100;
  const net = rentY - interest - rentY * (v('running') + Math.max(0, v('voids'))) / 100 - v('insurance') - v('licence');
  return { big, holdShare, holdMonths, holdBills, holdInt, equity: v('gdv') > 0 ? v('gdv') - allIn : null, sdlt, sdltBase, bridgeLoan, worksLoan, intMonths, exitFee, bridgeInterest, bridgeFee, holding, allIn, refiLoan, peak, leftIn, rentY, interest, net, roi: leftIn > 0 ? net / leftIn : Infinity, gross: allIn ? rentY / allIn : 0, stressAt: sAt, stress: refiLoan * sAt / 100 * cover / 12, ltvLoan, loanBy, productFee, feeAdded, retained, est, act, useAct };
}
// One works number: say how the figure the deal uses compares with the budget and the schedule.
// Which of the two is used when there's a budget and a schedule, with one tap to use the other
const monthsTxt = a => { const m = Math.round(a.holdMonths * 10) / 10; return `${m} month${m === 1 ? '' : 's'}`; };
const worksBtn = (to, label) => `<button type="button" class="linkb" data-usework="${to}">${label}</button>`;
// "Type my own" with nothing typed is not £0: the deal goes on using the figure it would have used. A typed 0 is used, and said out loud
const worksSay = ({ worksBlank, worksZero, noWorks, onBudget, works, sched, d, budget }) => worksBlank ? noWorks ? 'No works figure typed, and nothing is priced yet.' : `No works figure typed, so this uses ${onBudget ? `your ${gbp(budget)} budget` : d.worksSource === 'contract' ? `your builder's price with contingency, ${gbp(works)}` : `the schedule total, ${gbp(works)}`}.`
  : worksZero ? `£0 works: are you sure? You typed 0 as the works figure${sched >= 1 ? `, but the schedule of works comes to ${gbp(sched)}` : ''}.` : '';
// an accepted contract that is more than the works figure picked for the deal
const contractSay = c => c.contractLow ? `Your builder's contract is ${gbp(c.contractLow)}; this deal uses ${c.onBudget ? `your ${gbp(c.works)} budget` : c.d.worksSource === 'manual' ? `your ${gbp(c.works)}` : `the schedule total, ${gbp(c.works)}`}.` : '';
const worksWhy = c => [worksSay(c), contractSay(c)].filter(Boolean).join(' ');
// which works figure the deal is using, for papers that print it beside other works figures
const worksIs = ({ d, onBudget }) => onBudget ? 'works budget' : { contract: "builder's price with contingency", manual: 'own works figure', actual: 'spent so far plus what is left to pay' }[d.worksSource] || 'schedule estimate with contingency';
// Which target no price can meet, or '' if there is a price that meets them all. Said wherever a highest price is given
function capSay({ meets, low, d, simple, hasGdv, hasRent, noWorks }) {
  if (meets || !low || !hasGdv || noWorks) return '';
  if (!hasRent) return simple ? '' : 'The profit target isn\'t checked, as there is no rent yet.';
  const m = Math.round(low.net / 12), short = low.net < num(d.minNet) * 12 || low.net <= 0, out = [];
  if (!simple && low.leftIn > num(d.target)) out.push(`the money left in would be ${gbp(low.leftIn)}, against ${gbp(num(d.target))} or less`);
  if (short) out.push(`the profit ${simple ? 'would be' : 'is'} ${gbp(m)} a month, against ${gbp(num(d.minNet))} or more${simple ? '' : ', and on a bridge deal a lower price doesn\'t change it'}`);
  if (simple && low.roi * 100 < num(d.minRoi)) out.push(`the return would be ${pcR(low.roi, num(d.minRoi) / 100)}, against ${pcR(num(d.minRoi) / 100)} or more`);
  return `No price meets ${out.length > 1 ? 'these targets' : 'every target'}: ${andList(out)}.`;
}
function budgetTxt({ d, onBudget, budget, sched, src, past, worksBlank }) {
  if (!(budget > 0) || !(sched > 0)) return onBudget && !worksBlank ? `Works use your ${gbp(budget)} budget until the schedule is priced.` : '';
  if (onBudget) return `Using your ${gbp(budget)} budget; the schedule so far adds up to ${gbp(sched)}. ${worksBtn('estimate', 'Use the schedule total')}`;
  return !src && !past && d.worksSource === 'estimate' ? `Works use the schedule total, ${gbp(sched)}, not your ${gbp(budget)} budget. ${worksBtn('budget', 'Use my budget')}` : '';
}
function worksNote(P, c) {
  const { d, works, gap, onBudget, budget, sched } = c, out = [], left = gap >= 1 ? `<p class="hint warn" id="gapnote">Includes ${gbp(gap)} of work your builder hasn't priced, at our estimate.</p>` : '';
  if (worksSay(c)) out.push(worksSay(c));
  else if (d.worksSource === 'manual' && P.works.length && Math.abs(works - sched) >= 1) out.push(`You've typed your own figure. The schedule of works comes to ${gbp(sched)}.`);
  if (contractSay(c)) out.push(`${contractSay(c)} ${worksBtn('contract', 'Use the contract')}`);
  const say = budgetTxt(c); if (say) out.push(say);
  if (budget && !onBudget) out.push(`<span id="dealbudget">${cap1(worksIs(c))}, ${gbp(works)}: ${gbp(Math.abs(works - budget))} ${Math.round(works) > budget ? 'over' : 'under'} your ${gbp(budget)} works budget.</span>`);
  if (budget && !onBudget && !say && d.worksSource === 'estimate') out.push(worksBtn('budget', 'Use my budget'));
  return left + (out.length ? `<p class="hint ${budget && works > budget ? 'bad' : worksWhy(c) ? 'warn' : ''}">${out.join(' ')}</p>` : '');
}
// Until there is an offer, the asking price stands in for the price, and every screen that uses it says so.
const dealPrice = p => num(p.price) || num(p.asking), onAsking = p => !num(p.price) && num(p.asking) > 0;
const acceptedOf = p => (p.offers || []).filter(o => o.status === 'accepted').pop(), madeOf = p => (p.offers || []).filter(o => o.status === 'made').pop();
// What the price is: '' none, asking, paid (it's yours), agreed (an offer was accepted), offer (one you've made, no more than that) or mine (a figure of your own)
const priceIs = p => !dealPrice(p) ? '' : onAsking(p) ? 'asking' : isOwned(p) || p.owned ? 'paid' : (acceptedOf(p) ? (p.offers || []).some(o => o.status === 'accepted' && num(o.amount) === num(dealPrice(p))) : p.status === 'accepted') ? 'agreed' : (p.offers || []).some(o => o.status === 'made' && num(o.amount) === num(p.price)) ? 'offer' : 'mine';
// The deal's figures, with what has really happened over the estimates: the tenancy rent once let, and the refinance once it's done
const isLetAt = p => p.status === 'let' && num(p.tenancy?.rent) > 0;
function dealFacts(P, prefs) {
  const d = dealOf(P, prefs), rf = P.p.refi || {};
  if (isLetAt(P.p)) d.rent = num(P.p.tenancy.rent);
  if (num(rf.loan) > 0) { d._loan = num(rf.loan); if (num(rf.valuation) > 0) d.gdv = num(rf.valuation); if (num(rf.rate) > 0) d.refiRate = num(rf.rate); }
  return d;
}
// Rooms somebody has looked at: a condition tap, works chosen for that room or a problem logged there. The standard items added to the
// whole house in one go (bulk) don't count until they're quoted or done: nobody looked at the room to add them.
const COVER_MIN = .75; // under this share of the rooms, a GO is held at MAYBE until you've bought
const lookedAt = (P, r) => Object.values(r.cond || {}).some(Boolean) || P.works.some(w => w.roomId === r.id && (!w.bulk || ['quoted', 'done'].includes(w.status))) || (P.p.defects || []).some(x => x.roomId === r.id);
const CHECKS_MIN = .5; // under this share of the viewing checks answered, the same
// unknown: open problems with only a survey priced, so what they will cost isn't in the figures.
// low: too few rooms. few: too few viewing checks. flags: problems marked on the viewing checks. None of them matter once the house is yours
function coverage(P) {
  const of = P.rooms.length, n = P.rooms.filter(r => lookedAt(P, r)).length, ch = P.p.checks || {}, all = checksFor(P.p).flatMap(([g, i]) => i.map(x => [x, ch[g + '|' + x]?.s])), checks = all.length, answered = all.filter(([, s]) => s).length, mine = isOwned(P.p) || !!P.p.owned;
  return { n, of, checks, answered, mine, low: !mine && (!of || n / of < COVER_MIN), few: !mine && answered / checks < CHECKS_MIN, flags: mine ? [] : all.filter(([, s]) => s === 'issue').map(([x]) => x), unknown: mine ? [] : openDefects(P).filter(d => noCause(P, d)) };
}
const flagTxt = f => `there's a problem marked on ${f.length > 3 ? `${f.slice(0, 2).map(x => `“${x}”`).join(', ')} and ${f.length - 2} other checks` : andList(f.map(x => `“${x}”`))}`;
const causeTxt = L => { const n = L.map(d => `“${d.desc && d.desc.length <= 60 ? d.desc : d.element}”`); return `the cause isn't known yet for ${n.length > 3 ? `${n.slice(0, 2).join(', ')} and ${n.length - 2} other problems` : andList(n)}, so the repair isn't in the figures`; };
const partTxt = c => [c.low && (c.of ? `${c.n} of ${c.of} rooms looked at` : 'no rooms added'), c.few && `${c.answered} of ${c.checks} viewing checks answered`].filter(Boolean).join(' and ');
// How far a deal is from each target it misses, and whether that is near enough to call close. Worked out from the whole pounds on the screen, so it can be checked by hand
const CLOSE_BY = .1; // within this share of every target it misses
function misses(d, a) {
  const out = [], minY = num(d.minNet) * 12, tgt = num(d.target), min = num(d.minRoi), roi = a.roi * 100, R = Math.round, pounds = v => gbp(Math.max(1, v)), eps = 1e-9, s = isSimple(d);
  if (!s && a.leftIn > tgt) out.push([`${pounds(R(a.leftIn) - tgt)} too much left in`, a.leftIn <= tgt * (1 + CLOSE_BY) + eps]);
  if (a.net < minY || a.net <= 0) out.push([s ? `${pounds(R(minY / 12) - R(a.net / 12))} a month short on profit` : `${pounds(minY - R(a.net))} a year short on profit`, a.net > 0 && a.net >= minY * (1 - CLOSE_BY) - eps]);
  if (s && roi < min) { const gap = min - roi, by = gap >= .05 ? (Math.round(gap * 10) / 10).toFixed(1) : Math.max(.01, Math.round(gap * 100) / 100).toFixed(2); out.push([`${by} percentage points short on return`, roi >= min * (1 - CLOSE_BY) - eps]); }
  return { txt: andList(out.map(x => x[0])), close: out.length > 0 && out.every(x => x[1]) };
}
// Go, maybe or no, before unknown costs are allowed for. Bridge: money left in, then the monthly profit. Mortgage or cash: the monthly profit and the return
// v55: the same house on a bridge, when that gives another verdict: say so, and why the two differ, so the funding picked isn't the one that gives the answer wanted
function fundWhy({ d, a, rag, works, hasRent }, price) {
  if (!rag || !hasRent || num(d._loan) > 0 || !num(d.gdv)) return ''; const bd = { ...d, fund: 'bridge' }, b = appraise(bd, price, works), r = ragOf(bd, b); if (r === rag) return '';
  return `<p class="hint" id="fundwhy">On a bridge, then a refinance, the same house says <b>${VERDICT[r]}</b>: ${b.leftIn < 0 ? `${gbp(-b.leftIn)} cash out` : `${gbp(b.leftIn)} left in`} against a ${gbp(num(d.target))} target, ${gbp(b.net / 12)} a month. They judge different things: ${d.fund === 'btl' ? 'a mortgage from day one' : 'cash'} is judged on the return on the ${gbp(a.leftIn)} you put in (${pcR(a.roi, num(d.minRoi) / 100)} against ${pcR(num(d.minRoi) / 100)}), a bridge on the money left in after the refinance and the profit on the bigger loan.</p>`;
}
function ragOf(d, a) {
  const minY = num(d.minNet) * 12, tgt = num(d.target), min = num(d.minRoi) / 100;
  if (isSimple(d)) return a.net > 0 && a.net >= minY && a.roi >= min ? 'g' : a.net > 0 && a.roi * 1.5 >= min ? 'a' : 'r';
  return a.leftIn <= tgt && a.net > 0 && a.net >= minY ? 'g' : a.leftIn <= tgt * 1.5 && a.net > 0 ? 'a' : 'r';
}
function dealCalc(P, prefs, spentW = 0, actuals = null) {
  const contract = contractSum(P), t = worksTotals(P, prefs), price = dealPrice(P.p);
  const d = dealFacts(P, prefs);
  d._pc = P.p.postcode;
  d._paid = Object.fromEntries(['purchase', 'holding', 'finance'].map(k => [k, !!d['act_' + k + '_all'] && d['act_' + k + '_all'] !== 'false']));
  if (actuals) d._act = Object.fromEntries(['purchase', 'holding', 'finance'].filter(k => d['act_' + k] && d['act_' + k] !== 'false').map(k => [k, num(actuals[k])]));
  const worksBlank = P.p.deal?.worksSource === 'manual' && String(d.worksManual ?? '').trim() === '';
  const budget = num(P.p.budget), src = worksBlank || (P.p.deal?.worksSource === 'budget' && !(budget > 0)) ? '' : P.p.deal?.worksSource; // 'budget': the works budget typed on the property, picked on purpose
  d.worksSource = src || (contract ? 'contract' : 'estimate'); // once a builder is chosen, their price is the default
  const gapOf = asked => d.worksSource === 'actual' ? contractGap(P, true, asked) : d.worksSource === 'contract' ? contractGap(P, false, asked) : 0, gap = gapOf(), gapAsked = gapOf(true); // gapAsked: what they were asked to price and didn't. The rest costs money too, but is no hole in the quote
  // a part-priced quote doesn't make the rest free
  let works = d.worksSource === 'manual' ? num(d.worksManual) : d.worksSource === 'actual' ? worksActual(P, spentW) + gap : d.worksSource === 'contract' && contract ? (contract + gap) * (1 + num(prefs.contingency) / 100) : t.total;
  const unsized = unsizedWorks(P).length, zeroLines = P.works.filter(w => !(num(w.rate) > 0)).length, cov = coverage(P);
  // a schedule that is only part done must not take over from a bigger budget: that stands until every room is looked at and every line has a price and a size,
  // or until the schedule is picked on purpose. A house that is let, or was already owned, is past being surveyed
  const partDone = cov.n < cov.of || !!unsized || !!zeroLines, past = P.p.status === 'let' || !!P.p.owned, keepBudget = !src && d.worksSource === 'estimate' && t.total > 0 && t.total < budget && partDone && !past;
  const onBudget = budget > 0 && (d.worksSource === 'budget' || keepBudget || (!(works > 0) && d.worksSource !== 'manual')); // nothing priced yet: the budget stands in
  if (onBudget) works = budget;
  const contractLow = contract > 0 && ['manual', 'budget', 'estimate'].includes(d.worksSource) && Math.round(works) < Math.round(contract) ? contract : 0; // a figure picked by hand that is under what has been agreed
  const a = appraise(d, price, works); d._big = a.big;
  // highest price that keeps cash left in at or under target (bridge), or still meets the profit and return targets (mortgage or cash)
  const simple = isSimple(d), fits = p => { const x = appraise(d, p, works); return simple ? ragOf(d, x) === 'g' : x.leftIn <= num(d.target); };
  let maxOffer = 0; const noCap = simple && num(d.rent) > 0 && fits(1e7); // targets low enough that any price meets them
  if (simple ? num(d.rent) && !noCap : num(d.gdv)) { let lo = 0, hi = simple ? 1e7 : num(d.gdv) * 1.5; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } maxOffer = Math.floor(lo / 500) * 500; }
  // whether that price really meets every target. On a bridge the price moves the money left in, never the profit
  const meets = noCap || maxOffer > 0 && ragOf(d, appraise(d, maxOffer, works)) === 'g', low = meets ? null : appraise(d, maxOffer || 500, works);
  // a ceiling over the asking price (or, with none, over the price typed) is never shown as something to offer
  const ask = num(P.p.asking) || price, over = ask > 0 && maxOffer > ask, askOk = over && ragOf(d, appraise(d, ask, works)) === 'g';
  const hasGdv = simple || !!num(d.gdv), hasRent = !!num(d.rent);
  const noWorks = !(works > 0) && d.worksSource !== 'manual', worksZero = d.worksSource === 'manual' && !(works > 0); // an empty schedule isn't a £0 refurb
  const minNetY = num(d.minNet) * 12, cashOk = a.net > 0 && a.net >= minNetY;
  let rag = !hasGdv || !price || !hasRent || noWorks ? '' : ragOf(d, a);
  // unknown costs: hold a GO at MAYBE until they're priced
  const bad = openDefects(P).filter(x => num(x.sev) === 3), urgent = bad.filter(x => !num(x.cost) && !defectWorks(P, x).some(w => num(w.rate) > 0)).length, open = cov.mine ? 0 : bad.length - urgent; // open: priced, but still a serious problem with a house you haven't bought
  const costs = [unsized && `${unsized} works line${unsized === 1 ? ' has' : 's have'} no size yet`, zeroLines && `${zeroLines} works line${zeroLines === 1 ? ' has' : 's have'} no price`, urgent && `${urgent} urgent defect${urgent === 1 ? ' is' : 's are'} not priced`].filter(Boolean);
  const flags = [cov.flags.length && flagTxt(cov.flags), cov.unknown.length && causeTxt(cov.unknown), open && `${open} urgent defect${open === 1 ? ' is' : 's are'} still open`].filter(Boolean);
  const held = [cov.low && (cov.of ? cov.n ? `only ${cov.n} of ${cov.of} rooms ${cov.n === 1 ? 'has' : 'have'} been looked at` : 'no rooms have been looked at yet' : 'no rooms have been added yet'),
    cov.few && (cov.answered ? `only ${cov.answered} of ${cov.checks} viewing checks ${cov.answered === 1 ? 'has' : 'have'} been answered` : `none of the ${cov.checks} viewing checks have been answered`),
    ...flags, worksBlank && 'no works figure has been typed', contractLow && `your builder's contract is more than the works figure used here`, gapAsked >= 1 && `${gbp(gapAsked)} of work isn't priced by your builder`, ...costs].filter(Boolean), capped = rag === 'g' ? held : [];
  if (capped.length) rag = 'a';
  // the refinance is done: what was planned before it, for "left in against planned"
  const plan = num(d._loan) > 0 ? (() => { const d0 = dealOf(P, prefs), dp = { ...d, _loan: '', gdv: num(d0.gdv) || num(d.gdv), refiRate: num(d0.refiRate) || num(d.refiRate), rent: num(d0.rent) || num(d.rent) }; return { a: appraise(dp, price, works), gdv: num(dp.gdv) }; })() : null;
  return { plan, d, works, gap: gap >= 1 ? gap : 0, a, maxOffer, ask, over, askOk, hasGdv, hasRent, rag, noWorks, held, costs, flags, capped, unsized, cashOk, minNetY, onBudget, budget, src, past, sched: t.total, cov, simple, noCap, worksBlank, worksZero, meets, low, contract, contractLow };
}
// receipts that aren't works costs, added up by group: the Deal tab and the portfolio both use it, so they agree
const actualsOf = R => Object.fromEntries(['purchase', 'holding', 'finance'].map(k => [k, sumAmt(R.filter(x => x.cat === k && !isDue(x)))]));
// the three things that usually go wrong, one line each
const monthsWarn = d => num(d.months) > 0 && num(d.months) < 6 ? '<p class="hint warn">Under 6 months: many lenders want six months of ownership before they lend on the new value. Some now go sooner, so check with your broker.</p>' : '';
// a higher rate goes through the lender's rent-cover test too: a typed stress rate rises with it, so the loan the rent supports falls
const rateUp = d => ({ ...d, refiRate: num(d.refiRate) + 1, ...(num(d.stressRate) ? { stressRate: num(d.stressRate) + 1 } : {}) });
function whatIfs(d, price, works, held = []) { // held: unknown costs keep these at MAYBE too
  const rows = isSimple(d) ? [['Rent comes in 10% low', { ...d, rent: num(d.rent) * .9 }, works], ['Works run 20% over', d, works * 1.2], ...(d.fund === 'btl' ? [['Mortgage rate is 1% higher', rateUp(d), works]] : [])] // buy-to-let too: a typed stress rate rises with the rate (v55)
    : [['Valuation comes in 10% low', { ...d, gdv: num(d.gdv) * 0.9 }, works], ['Works run 20% over', d, works * 1.2], ['Takes three months longer', { ...d, months: num(d.months) + 3 }, works], ['Mortgage rate is 1% higher', rateUp(d), works], ['Rent comes in 10% low', { ...d, rent: num(d.rent) * .9 }, works],
      ['All of these at once', { ...rateUp(d), gdv: num(d.gdv) * 0.9, months: num(d.months) + 3, rent: num(d.rent) * .9 }, works * 1.2]];
  return rows.map(([l, dd, w]) => { const a = appraise(dd, price, w), r = ragOf(dd, a); return { l, a, rag: r === 'g' && held.length ? 'a' : r }; });
}
// the one-page summary has room for six what-ifs only in short words (v54)
const WHAT_SHORT = { 'Valuation comes in 10% low': 'valued 10% low', 'Works run 20% over': 'works 20% over', 'Takes three months longer': '3 months longer', 'Mortgage rate is 1% higher': 'rate 1% higher', 'Rent comes in 10% low': 'rent 10% low', 'All of these at once': 'all at once' };
function whatIfHtml(d, price, works, a0, held) {
  const s = isSimple(d);
  return `<h3>What if</h3><div class="kv whatif">${whatIfs(d, price, works, held).map(({ l, a, rag }) => `<div><p><span>${l}</span><b class="vb ${rag}">${{ g: 'GO', a: 'MAYBE', r: 'NO' }[rag]}</b></p><p>${a.leftIn < 0 ? gbp(-a.leftIn) + ' cash out' : gbp(a.leftIn) + (s ? ' put in' : ' left in')}${Math.round(a.leftIn - a0.leftIn) ? ` <small>(${a.leftIn > a0.leftIn ? '+' : '−'}${gbp(Math.abs(a.leftIn - a0.leftIn))})</small>` : ''}${!s && a.refiLoan && Math.round(a.refiLoan) !== Math.round(a0.refiLoan) ? ` · <span class="wloan">loan ${gbp(a.refiLoan)}</span>` : ''} · <b class="nw">${s ? `${gbp(a.net / 12)} a month` : `${gbp(a.net)} a year`}</b></p></div>`).join('')}</div>`;
}
// The lines of the workings, as [label, amount, note]. The Deal tab, its spreadsheet and the lender summary all draw these, so they can't disagree.
// Every list ends in its own rounding line, so the whole pounds shown add up to the total under them
const withOdd = (L, total) => { const odd = Math.round(total) - L.reduce((t, [, v]) => t + Math.round(v), 0); if (odd) L.push(['Rounding to whole pounds', odd]); return L; };
const cap1 = k => k[0].toUpperCase() + k.slice(1);
function costRows(P, { works, gap, a, d, simple }) {
  const price = dealPrice(P.p), rec = k => [`${cap1(k)} costs: using what you've recorded`, a.act[k], `(estimate ${gbp(a.est[k])})`];
  const L = [simple && a.refiLoan ? ['Deposit', price - a.refiLoan, `(price less the ${gbp(a.refiLoan)} mortgage)`, 1] : [onAsking(P.p) ? 'Asking price' : 'Price', price, '', 1],
    ...(a.useAct('purchase') ? [rec('purchase')] : [[`Stamp duty, ${isWales(d) ? 'LTT' : 'SDLT'} (higher rates on ${gbp(a.sdltBase)})`, a.sdlt, '', 1], ['Reservation fee', num(d.reservation)], ['Pack / other fees', num(d.pack)], ['Legal and searches', num(d.legal)], ['Survey', num(d.survey)]]),
    ['Works', works, gap ? `(includes ${gbp(gap)} your builder hasn't priced)` : '', 1],
    ...(a.useAct('holding') ? [rec('holding')] : simple ? [[`Bills while it's empty (${monthsTxt(a)})`, a.holdBills], ...(a.holdInt ? [[`Mortgage interest while it's empty (${monthsTxt(a)})`, a.holdInt]] : [])] : [['Holding', a.holding]]),
    ...(a.useAct('finance') ? [rec('finance')] : simple ? [['Mortgage product fee', a.est.finance]] : [['Bridge fee', a.bridgeFee], [`Bridge interest${a.intMonths > num(d.months) ? ` (minimum ${a.intMonths} months)` : ''}`, a.bridgeInterest, a.worksLoan ? `(includes interest on ${gbp(a.worksLoan)} lent for the works)` : ''], ['Bridge exit fee', a.exitFee], ['Bridge valuation, legal, admin', num(d.bridgeCosts)]]),
    ...(simple ? [] : [['Refinance costs', num(d.refiCosts)], ['Mortgage product fee', a.feeAdded ? 0 : a.productFee]])].filter(([, v, , keep]) => keep || Math.round(v));
  return simple ? { L: withOdd(L, a.leftIn), total: a.leftIn, id: 'allin', label: 'Cash you need' } : { L: withOdd(L, a.allIn), total: a.allIn, id: 'allin', label: 'All-in cost' };
}
function monthRows({ a, d }) {
  const m = v => v / 12, L = [['Rent', m(a.rentY)], ...(a.refiLoan ? [['Mortgage interest', -m(a.interest)]] : []), [`Management and running costs (${num(d.running)}% of rent)`, -m(a.rentY * num(d.running) / 100)], [`Empty weeks and repairs (${num(d.voids)}% of rent)`, -m(a.rentY * Math.max(0, num(d.voids)) / 100)], ['Insurance', -m(num(d.insurance))], ['Licence', -m(num(d.licence))]].filter(([, v]) => Math.round(v));
  return { L: withOdd(L, m(a.net)), total: m(a.net), id: 'mprofit', label: 'Profit a month' };
}
// the rest of the workings: [label, [amounts], note, labels for each amount when there are several, '%' if they are percentages]. null prints as a dash
function workRest(P, { a, d, simple }, spentW, A) {
  const price = dealPrice(P.p), gdv = num(d.gdv), pc = (x, dp) => Number((x * 100).toFixed(dp));
  return [...(simple ? [['Price, costs and works', [price ? a.allIn : null]], a.refiLoan && ['Mortgage', [a.refiLoan]]] : [['Bridge loan', [a.bridgeLoan]], ['Refinance loan', [a.refiLoan]]]),
    a.productFee && a.feeAdded && ['Product fee', [a.productFee], '(added to the loan)'],
    simple && !a.refiLoan ? ['Rent a year', [a.rentY]] : ['Rent / interest a year', [a.rentY, a.interest], '', ['Rent a year', 'Interest a year']],
    (spentW || Object.values(A).some(Boolean)) && ['Actual so far: works / purchase / holding / finance', [spentW, A.purchase, A.holding, A.finance], '', ['Actual so far: works', 'Actual so far: purchase', 'Actual so far: holding', 'Actual so far: finance']],
    ...['purchase', 'holding', 'finance'].map(k => a.act?.[k] > 0 && !a.useAct(k) && [`${cap1(k)} costs: using the estimate until it's all paid (${gbp(a.act[k])} recorded so far)`, [], `(estimate ${gbp(a.est[k])})`]),
    !simple && ['All-in as % of end value', [gdv ? Math.round(a.allIn / gdv * 100) : null], '', 0, '%'],
    [`Gross yield on purchase price${simple ? '' : ' / end value'}`, [price && num(d.rent) ? pc(a.rentY / price, 1) : null, ...(simple ? [] : [gdv && num(d.rent) ? pc(a.rentY / gdv, 1) : null])], '', ['Gross yield on purchase price', 'Gross yield on end value'], '%']].filter(Boolean);
}
const rowsHtml = L => L.map(([l, v, note]) => `<div data-cost="${Math.round(v)}"><span>${l}</span>${gbp(v)}${note ? ` <small class="muted">${note}</small>` : ''}</div>`).join('');
const sumHtml = ({ L, total, id, label }, shown = true) => `${rowsHtml(L)}<div id="${id}"><span><b>${label}</b></span><b>${shown ? gbp(total) : '—'}</b></div>`;
const restHtml = R => R.map(([l, v, note, , u]) => `<div><span>${l}</span>${v.map(x => x == null ? '—' : u ? `${u === '%' && !Number.isInteger(x) || /yield/.test(l) ? x.toFixed(1) : x}%` : gbp(x)).join(' / ')}${note ? ` <small class="muted">${note}</small>` : ''}</div>`).join('');
const FUND_ONLY = { bridge: ['refiLtv', 'refiCosts', 'months', 'bridgeLtv', 'bridgeRate', 'bridgeFee', 'bridgeCosts', 'bridgeWorks', 'bridgeExit', 'bridgeMin', 'holdMonth', 'target'], btl: ['deposit'], loan: ['refiRate', 'productFee', 'stressRate', 'stressCover'], simple: ['minRoi'] };
const usesSetting = (d, k) => { const s = isSimple(d); return !(s && FUND_ONLY.bridge.includes(k) && !(d._big && ['months', 'holdMonth'].includes(k))) && !(d.fund !== 'btl' && FUND_ONLY.btl.includes(k)) && !(d.fund === 'cash' && !d._loan && FUND_ONLY.loan.includes(k)) && !(!s && FUND_ONLY.simple.includes(k)); };
const VERDICT = { g: 'GO', a: 'MAYBE', r: 'NO' };
// One property's deal as a spreadsheet: the results, every line of the workings, and the figures they were worked out from
async function dealCsv(P) {
  const prefs = await getPrefs(), Rnon = (await db.byProp('receipts', P.p.id).catch(() => [])).filter(x => !isWorksCost(x)), A = actualsOf(Rnon), spentW = await worksSpent(P);
  const c = dealCalc(P, prefs, spentW, A), { d, a } = c, r = pfRow(P.p, c, spentW), price = dealPrice(P.p), block = ({ L, total, label }) => [...L.map(([l, v, n]) => [l, Math.round(v), '£', n || '']), [label, Math.round(total), '£', '']];
  saveCsv([[`Deal workings: ${[P.p.address, P.p.postcode].filter(Boolean).join(', ')}`], ['Date', today()], ['Paid for with', FUNDS.find(f => f[0] === d.fund)[1]], [],
    ['Results', 'Figure', 'Unit', 'Note'], ['Verdict', VERDICT[c.rag] || 'None yet', '', c.capped.length ? `Held at MAYBE: ${andList(c.capped)}` : ''],
    ['All-in cost', price ? Math.round(a.allIn) : '', '£', ''], ...(c.simple ? [] : [['Cash needed before refinance', price ? Math.round(a.peak) : '', '£', '']]), [c.simple ? 'Cash you need' : 'Money left in after refinance', r.ready ? Math.round(a.leftIn) : '', '£', ''],
    ['Profit a month', r.netOk ? Math.round(a.net / 12) : '', '£', ''], ['Return on that cash', r.roi, r.roi === 'All out' ? '' : '%', ''], ['Yield on all-in cost', r.yld, '%', ''], ...(capSay(c) && c.hasRent ? [['Highest price that meets the targets', 'None', '', capSay(c)]] : []), ...(!c.meets && (c.simple || !c.maxOffer) ? c.hasRent && capSay(c) ? [] : [['Highest price that meets the targets', '', '', '']] : [[c.meets ? 'Highest price that meets the targets' : 'Highest price that meets the money left in target only', c.maxOffer || '', c.maxOffer ? '£' : '', c.over ? `A limit, not an offer to make${partTxt(c.cov) ? `. Based on a part survey: ${partTxt(c.cov)}` : ''}` : c.noCap ? 'No limit from these targets' : c.hasRent ? '' : capSay(c)]]), [],
    ...(price ? [['Costs', 'Amount', 'Unit', 'Note'], ...block(costRows(P, c)), []] : []), ...(r.netOk ? [['Each month', 'Amount', 'Unit', 'Note'], ...block(monthRows(c)), []] : []),
    ['Other workings', 'Amount', 'Unit', 'Note'], ...workRest(P, c, spentW, A).flatMap(([l, v, n, names, u]) => v.length ? v.map((x, i) => [names ? names[i] : l, x == null ? '' : u ? x : Math.round(x), u || '£', n || '']) : [[l, '', '', n || '']]), [],
    ['Figures used', 'Figure', '', ''], ...(c.simple ? [] : [['End value £', num(d.gdv) || '']]), ['Rent £ a month', num(d.rent) || ''], ['Works £', Math.round(c.works), '', worksWhy(c)],
    ...DEAL_SETTINGS.filter(([k]) => usesSetting(d, k)).map(([k, l]) => [l, d[k] === '' ? '' : num(d[k])])], `${slug(P.p.address)}-deal-workings`);
}
async function tabDeal(P, el) {
  const prefs = await getPrefs();
  const B = P.p.builders || []; const chosen = B.find(b => b.id === P.p.contractor);
  const contract = chosen ? contractSum(P) : 0;
  const t = worksTotals(P, prefs);
  let price, asking; const readPrice = () => { price = dealPrice(P.p); asking = onAsking(P.p); }; readPrice(); // the price can be changed on this screen
  const spentW = await worksSpent(P);
  const Rnon = (await db.byProp('receipts', P.p.id).catch(() => [])).filter(x => !isWorksCost(x));
  const actualBy = k => num(actualsOf(Rnon)[k]);
  // once it's let the deal uses the tenancy's rent, so this box is that rent: typing it anywhere else would do nothing
  const tenRent = () => isLetAt(P.p) || P.p.status === 'let' && !!P.p.owned;
  const calc = () => dealCalc(P, prefs, spentW, actualsOf(Rnon));
  // what the verdict is judged against, and whether anyone chose it
  const targetHtml = d => { const own = [isSimple(d) ? 'minRoi' : 'target', 'minNet'].filter(k => (P.p.deal?.[k] ?? prefs.deal[k]) !== undefined).length;
    return `<p id="vtarget">${own ? 'Your targets' : "The app's starting targets, until you set your own"}: <b>${isSimple(d) ? `${pcR(num(d.minRoi) / 100)} or more return` : `${gbp(num(d.target))} or less left in`}</b> and <b>${gbp(num(d.minNet))} or more a month</b>. <button type="button" class="linkb" data-goto="${isSimple(d) ? 'minRoi' : 'target'}">Change targets</button></p>`; };
  const covHtml = c => { const left = c.of - c.n; return `<p id="vcover">${c.of ? `Based on ${c.n} of ${c.of} rooms and ${c.answered} of ${c.checks} viewing checks.${left ? ` <a class="linkb" href="#/p/${P.p.id}/rooms/todo">See the ${left} room${left === 1 ? '' : 's'} not looked at yet</a>` : ''}${c.few || c.flags.length ? ` <a class="linkb" href="#/p/${P.p.id}/checks">Open the viewing checks</a>` : ''}` : `Based on no rooms. <a class="linkb" href="#/p/${P.p.id}/rooms">Add the rooms</a>`}</p>`; };
  const prov = ({ cov, unsized, gap }) => unsized ? `<br><small>provisional: ${unsized} works line${unsized === 1 ? ' has' : 's have'} no size yet</small>` : gap ? `<br><small>provisional: ${gbp(gap)} of work is our estimate</small>` : cov.low ? `<br><small>provisional: ${cov.of ? `${cov.n} of ${cov.of} rooms looked at` : 'no rooms added yet'}</small>` : cov.few ? `<br><small>provisional: ${cov.answered} of ${cov.checks} viewing checks answered</small>` : '';
  // over the asking price: that price is the headline, and the ceiling comes second, as a limit
  const askName = () => num(P.p.asking) ? 'the asking price' : 'your price';
  const ceilTxt = c => ` ${c.askOk ? 'The numbers work' : 'The money left in is within your target'} at ${askName()} of ${gbp(c.ask)}. ${c.askOk ? 'They would still work' : 'It would still be'} up to ${gbp(c.maxOffer)}, but that is a limit, not an offer to make${partTxt(c.cov) ? `, and it is based on a part survey: ${partTxt(c.cov)}` : ''}.`;
  const ceilStat = (c, id = '') => `<div class="stat good"${id}><span>${gbp(c.ask)}</span>${c.askOk ? 'the numbers work at' : 'money left in is within target at'} ${askName()}<br><small>limit ${gbp(c.maxOffer)}${partTxt(c.cov) ? ', based on a part survey' : ''}</small>${prov(c)}</div>`;
  // mortgage or cash: what goes in, what comes out each month, and what that makes
  const simpleHtml = c => { const { d, a, maxOffer, hasRent, rag, works } = c, dash = '—', m = v => v / 12, bad = price && maxOffer < price, netOk = hasRent && (price || a.loanBy === 'actual' || d.fund === 'cash'); // with a real loan, or none, the profit doesn't need the price
    return `<div class="stats">
    <div class="stat"><span>${price ? gbp(a.leftIn) : dash}</span>cash you need${gl('cashneeded')}</div>
    <div class="stat ${netOk ? (a.net < c.minNetY || a.net <= 0 ? 'bad' : 'good') : ''}"><span>${netOk ? gbp(m(a.net)) : dash}</span>profit a month${gl('profit')}</div>
    <div class="stat ${hasRent && price ? (a.roi * 100 < num(d.minRoi) ? 'bad' : 'good') : ''}"><span>${hasRent && price ? pcR(a.roi, num(d.minRoi) / 100) : dash}</span>return on your cash${gl('roi')}</div>
    <div class="stat"><span>${hasRent && price ? pc1(a.gross) : dash}</span>yield on cost${gl('yield')}</div>
    ${hasRent && works && !c.plan ? c.over ? ceilStat(c, ' id="maxoffer"') : `<div class="stat ${price ? bad ? 'bad' : 'good' : ''}" id="maxoffer"><span>${maxOffer ? gbp(maxOffer) : dash}</span>${maxOffer ? 'offer up to' : c.noCap ? 'no limit from these targets' : 'no price meets your targets'}${maxOffer ? prov(c) + (bad ? `<br><small>${gbp(price - maxOffer)} under ${asking ? 'the asking' : 'your'} price</small>` : '') : ''}</div>` : ''}</div>
  ${price && capSay(c) && !c.plan ? `<p class="hint warn" id="capnote">${capSay(c)}</p>` : planHtml(c)}
  ${a.loanBy === 'actual' ? doneHtml(a, 'Mortgage in place') : d.fund !== 'btl' || !hasRent || !price ? '' : a.loanBy === 'rent' ? `<div class="callout r" id="stress"><b>The rent doesn't cover this mortgage.</b>${gl('stress')} At ${a.stressAt}% (${num(d.stressRate) ? 'the stress rate' : 'the pay rate'}) and ${num(d.stressCover) || 125}% rent cover, ${gbp(num(d.rent))} a month supports a ${gbp(a.refiLoan)} loan, not ${gbp(a.ltvLoan)}. So these figures use a ${gbp(price - a.refiLoan)} deposit (${pc1(1 - a.refiLoan / price)}), not ${num(d.deposit)}%.</div>` : `<div class="callout i" id="stress"><b>The rent covers the mortgage.</b>${gl('stress')} The lender needs at least ${gbp(a.stress)} a month (${num(d.stressCover) || 125}% of the interest at ${a.stressAt}%${num(d.stressRate) ? ', the stress rate' : ', the pay rate'}).</div>`}
  ${price ? `<h3>Cash you need</h3><div class="kv" id="cashin">${sumHtml(costRows(P, c))}</div>${a.big ? `<p class="hint" id="holdnote">${a.holdShare >= 1 ? `The works are more than 15% of the price, so this counts all ${num(d.months)} months empty while they are done` : `The works are ${pc1(works / price)} of the price, so this counts ${Math.round(a.holdMonths * 10) / 10} of the ${num(d.months)} months empty while they are done (none at 5% of the price or less, all of them at 15% or more, in proportion between)`}: ${gbp(a.holding)} of bills${a.holdInt ? ' and mortgage interest' : ''}.</p>${num(d.gdv) ? `<div class="kv" id="equity"><div><span>Value after works</span>${gbp(num(d.gdv))}</div><div><span><b>Equity created</b></span><b>${gbp(num(d.gdv) - a.allIn)}</b></div></div>` : ''}${d.fund === 'btl' ? '<p class="hint warn" id="habitable">Most buy-to-let lenders need the house habitable when the purchase completes: a working kitchen and bathroom. A house that needs this much work may need a bridge or cash first.</p>' : ''}` : `<p class="hint">Bills and lost rent while the works are done aren't included.</p>`}${fundWhy(c, price)}` : ''}
  ${netOk ? `<h3>Each month</h3><div class="kv" id="monthly">${sumHtml(monthRows(c))}</div>` : ''}`; };
  // a house you already owned, with no price typed: nothing is being bought, so there is no verdict and no price to ask for. What it's worth, owes and makes
  const own0 = () => !!P.p.owned && !price;
  const ownedCard = (c, r = pfRow(P.p, c, 0)) => `<div class="verdict own" id="ownedcard"><div><b>A house you already own</b><p>${[!r.value && 'Add what it is worth under Valuation below.', !r.loanOk && 'Add the loan below, or pick Cash if there is none.', !c.hasRent && 'Add the rent to see the profit.'].filter(Boolean).join(' ') || 'These figures feed Portfolio numbers.'}</p></div></div>`;
  const ownedHtml = c => { const r = pfRow(P.p, c, 0), dash = '—', stat = (v, l, bad) => `<div class="stat ${bad ? 'bad' : ''}"><span>${v}</span>${l}</div>`;
    return `${ownedCard(c)}
  <div class="stats">${stat(r.value ? gbp(r.value) : dash, 'value')}${stat(r.loanOk ? gbp(r.loan) : dash, 'mortgage')}${stat(r.hold ? gbp(r.equity) : dash, `equity${gl('equity')}`)}${stat(c.hasRent && r.loanOk ? gbp(c.a.net / 12) : dash, `profit a month${gl('profit')}`, c.hasRent && r.loanOk && c.a.net < 0)}</div>
  ${c.hasRent && r.loanOk ? `<h3>Each month</h3><div class="kv" id="monthly">${sumHtml(monthRows(c))}</div>` : ''}`; };
  // refinance or mortgage done: the money left in against what was planned, and why they differ
  const planHtml = ({ plan, a, simple }) => { if (!plan) return ''; const why = [Math.round(a.refiLoan) !== Math.round(plan.a.refiLoan) && `the loan was ${gbp(a.refiLoan)}, not the ${gbp(plan.a.refiLoan)} planned`, num(P.p.refi?.valuation) > 0 && plan.gdv > 0 && Math.round(num(P.p.refi.valuation)) !== Math.round(plan.gdv) && `it was valued at ${gbp(num(P.p.refi.valuation))} against the ${gbp(plan.gdv)} end value planned`, Math.round(a.interest) !== Math.round(plan.a.interest) && `the interest is ${gbp(a.interest)} a year against ${gbp(plan.a.interest)} planned`].filter(Boolean), diff = Math.round(a.leftIn) - Math.round(plan.a.leftIn);
    return `<p class="hint ${diff > 0 ? 'warn' : ''}" id="planvs"><b>${simple ? 'Put in' : 'Left in'} ${gbp(a.leftIn)} against ${gbp(plan.a.leftIn)} planned.</b> ${diff ? `That is ${gbp(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than planned${why.length ? ` because ${andList(why)}` : ''}.` : 'As planned.'} The highest price and the what-ifs are for before you buy, so they're not shown now.</p>`; };
  const doneHtml = (a, what) => `<div class="callout i"><b>${what}${P.p.refi?.lender ? ' with ' + esc(P.p.refi.lender) : ''}${P.p.refi?.date ? ' on ' + dmy(P.p.refi.date) : ''}.</b> These figures use the actual loan of ${gbp(a.refiLoan)}${num(P.p.refi?.rate) ? ` at ${num(P.p.refi.rate)}%` : ''}${num(P.p.refi?.valuation) ? ` and the ${gbp(num(P.p.refi.valuation))} valuation` : ''}.</div>`;
  const VB = { g: 'GO', a: 'MAYBE', r: 'NO' };
  const stickHtml = ({ d, rag, a, simple, hasRent }) => own0() || P.p.owned && !rag ? `<b class="vb">Owned</b><span>${hasRent ? `${gbp(a.net / 12)} a month` : 'No rent typed'}</span>` : `<b class="vb ${rag}">${VB[rag] || '—'}</b><span>${!rag ? 'No verdict yet' : simple ? `${gbp(a.net / 12)} a month · ${pcR(a.roi, num(d.minRoi) / 100)} return` : `${a.leftIn < 0 ? gbp(-a.leftIn) + ' cash out' : gbp(a.leftIn) + ' left in'} · ${gbp(a.net)} a year`}</span>`;
  const outHtml = c => { const { d, a, gap, maxOffer, hasGdv, hasRent, rag, noWorks, held, costs, flags, capped, unsized, cashOk, minNetY, onBudget, works, cov, simple } = c;
    if (own0()) return ownedHtml(c);
    const missing = [!price && 'the price', !hasGdv && 'the end value', !hasRent && 'the rent', noWorks && 'a works cost'].filter(Boolean);
    const dash = '—', est = d.worksSource === 'estimate' && !onBudget, un = rag && unsized ? unsizedWorks(P) : [], r0 = P.rooms.find(r => un.some(w => w.roomId === r.id));
    const more = rag && !capped.length ? andList(costs) : '', off = rag && !capped.length && rag !== 'g' ? misses(d, a) : null, also = rag && !capped.length && flags.length ? ` Also, ${esc(andList(flags))}.` : '';
    const unknown = more ? ` ${more[0].toUpperCase() + more.slice(1)}, so ${est ? 'the real cost is higher' : 'check the works figure covers it'}.` : '';
    const made = `At ${gbp(price)} this ${a.net < 0 ? `loses about ${gbp(-a.net / 12)}` : `makes about ${gbp(a.net / 12)}`} a month after costs${a.leftIn > 0 ? `, ${/^-?(8|11\.|18\.)/.test(pcR(a.roi, num(d.minRoi) / 100)) ? 'an' : 'a'} ${pcR(a.roi, num(d.minRoi) / 100)} return on the ${gbp(a.leftIn)} you put in` : ''}.${!maxOffer || cov.mine || c.plan ? '' : c.over ? ceilTxt(c) : ` Offer up to ${gbp(maxOffer)} to meet your targets.`}`;
    return `${P.p.owned && !rag ? ownedCard(c) : `<div class="verdict ${rag}"><span class="vbadge">${VB[rag] || dash}</span><div>
    <b>${!rag ? `Add ${missing.join(', ').replace(/, ([^,]*)$/, ' and $1')} to get a verdict` : rag === 'g' ? simple ? 'Meets your targets' : 'Works against your target' : rag === 'a' ? (capped.length ? flags.length ? cov.unknown.length && flags.length === 1 ? 'Could work, once you know what the problem is' : 'Could work, but there are red flags' : cov.low ? 'Could work, once the rest of the house is looked at' : cov.few ? 'Could work, once the viewing checks are done' : c.contractLow ? 'Could work, but your builder\'s price is higher than the works figure' : c.worksBlank ? 'Could work, once you type the works figure' : unsized ? 'Could work, once everything is measured and priced' : 'Could work, once everything is priced' : off.close ? 'Close: check the numbers' : 'Not there yet: check how far short it is') : simple ? 'Misses your targets' : 'Misses your target'}${gl('verdict')}</b>
    <p>${rag ? `${simple ? made : `${a.leftIn < 0 ? gbp(-a.leftIn) + ' cash out' : gbp(a.leftIn) + ' left in'} after refinance against a ${gbp(num(d.target))} target, ${gbp(a.net)} net cash a year${!cashOk && a.net > 0 ? ` (under your ${gbp(minNetY)} minimum)` : ''}.${num(d.gdv) && a.allIn / num(d.gdv) > .85 ? ` All-in is <span id="allinpc">${Math.round(a.allIn / num(d.gdv) * 100)}% of end value</span>, so there is little room if the valuation comes in low.` : ''}`}${off?.txt ? ` Against your targets: ${off.txt}.` : ''}${capped.length ? ` Held at MAYBE: ${esc(andList(capped))}.` : ''}${also}${(t => t && ` ${t}`)(worksSay(c))}${(t => t && ` ${t}`)(budgetTxt(c))}${unknown}${r0 ? ` <a href="#/p/${P.p.id}/r/${r0.id}">Measure rooms</a>` : ''}` : noWorks ? `${c.worksBlank ? 'No works figure has been typed. ' : ''}Nothing is priced yet, so a £0 refurb would make any deal look good. Add works, set a works budget on the property, or type your own figure below.` : simple ? 'The verdict compares the monthly profit and the return on your cash with your targets.' : 'The verdict compares cash left in after refinance with your target, and needs the rent to check the cash flow.'}</p></div><div class="vfoot">${rag ? covHtml(cov) : ''}${targetHtml(d)}</div></div>`}
  ${c.contractLow ? `<div class="callout a" id="contractlow"><b>${contractSay(c)}</b> <button type="button" class="btn small" data-usework="contract">Use the contract${num(prefs.contingency) ? ` (${gbp((contract + contractGap(P)) * (1 + num(prefs.contingency) / 100))} with contingency)` : ''}</button></div>` : ''}
  ${simple ? simpleHtml(c) + (rag && !c.plan ? whatIfHtml(d, price, works, a, held) : '') : `
  <div class="stats">
    <div class="stat"><span>${price ? gbp(a.allIn) : dash}</span>all-in cost${gl('allin')}</div>
    <div class="stat"><span>${price ? gbp(a.peak) : dash}</span>cash needed before refinance${gl('peak')}</div>
    <div class="stat ${hasGdv ? (a.leftIn > num(d.target) ? 'bad' : 'good') : ''}"><span>${hasGdv && price ? gbp(Math.abs(a.leftIn)) : dash}</span>${hasGdv && price && a.leftIn < 0 ? 'cash out at refinance' : 'left in after refinance'}${gl('leftin')}${rag && unsized && est ? '<br><small>provisional: some works have no size yet</small>' : ''}</div>
    <div class="stat ${hasRent && a.net < 0 ? 'bad' : ''}"><span>${hasRent && hasGdv ? gbp(a.net) : dash}</span>net cash a year${gl('profit')}</div>
    <div class="stat"><span>${!hasRent || !hasGdv || !price ? dash : a.leftIn > 0 ? (a.roi * 100).toFixed(1) + '%' : a.net > 0 ? 'All cash out' : dash}</span>return on cash left in${gl('roi')}</div>
    ${hasGdv && price ? `<div class="stat ${a.equity < 0 ? 'bad' : 'good'}" id="equity"><span>${gbp(a.equity)}</span>equity created<br><small>end value less all-in</small></div>` : ''}
    ${c.plan ? '' : c.over ? ceilStat(c) : maxOffer ? `<div class="stat ${price && maxOffer < price || hasRent && !c.meets ? 'bad' : 'good'}"><span>${gbp(maxOffer)}</span>${c.meets || !hasRent ? 'max price for target' : 'max price for the money left in target only'}${prov(c)}${price && maxOffer < price ? `<br><small>${gbp(price - maxOffer)} under ${asking ? 'the asking' : 'your'} price</small>` : ''}</div>` : ''}
    <div class="stat"><span>${hasRent && price ? (a.gross * 100).toFixed(1) + '%' : dash}</span>gross yield on all-in${gl('yield')}</div>
  </div>
  ${price && capSay(c) && !c.plan ? `<p class="hint warn" id="capnote">${capSay(c)}</p>` : planHtml(c)}
  ${a.loanBy === 'actual' ? doneHtml(a, 'Refinanced') : hasRent && hasGdv ? (a.loanBy === 'rent' ? `<div class="callout r"><b>The rent limits the mortgage.</b>${gl('stress')} At ${a.stressAt}% (${num(d.stressRate) ? 'the stress rate' : 'the pay rate'}) and ${num(d.stressCover) || 125}% rent cover, ${gbp(num(d.rent))} a month supports a ${gbp(a.refiLoan)} loan, not the ${gbp(a.ltvLoan)} that ${num(d.refiLtv)}% LTV would give. These figures use the lower loan.</div>` : `<div class="callout i"><b>Lender stress test passes.</b>${gl('stress')} Rent needs to be at least ${gbp(a.stress)} a month (${num(d.stressCover) || 125}% of interest at ${a.stressAt}%${num(d.stressRate) ? ' stress rate' : ', the pay rate'}).</div>`) : ''}
  ${rag && !c.plan ? whatIfHtml(d, price, works, a, held) : ''}`}`;
  };
  const workHtml = c => (c.simple ? '' : sumHtml(costRows(P, c), !!price)) + restHtml(workRest(P, c, spentW, actualsOf(Rnon)));
  const c = calc(), d = c.d, a = c.a, simple = c.simple, own = c.worksBlank || d.worksSource === 'manual'; // own: a works figure of their own, typed or still to type
  const on = k => !!d[k] && d[k] !== 'false';
  const inp = (k, label, extra = '', g = '') => glWrap(`<label>${label}<input data-d="${k}" inputmode="decimal" value="${esc(d[k])}" ${extra}></label>`, g);
  const S = Object.fromEntries(DEAL_SETTINGS.map(x => [x[0], x])), std = (k, extra) => inp(k, S[k][1], extra, S[k][2]); // same label and explanation as in Settings
  const tick = ([k, l, g]) => glWrap(`<label class="tick"><input type="checkbox" data-d="${k}" ${on(k) ? 'checked' : ''}> ${l}</label>`, g);
  const askHtml = () => own0() ? '' : asking ? `<button type="button" class="callout i block-link" id="onasking" data-goto="price">${ic('info')}<span><b>Using the asking price, ${gbp(price)}.</b> Tap to type the price you'd offer or have agreed.</span></button>` : price ? '' : `<button type="button" class="callout a block-link" data-goto="price">${ic('triangle-alert')}<span>There's no price yet. Tap to type what you'd pay.</span></button>`;
  const targets = `<h3>Your targets</h3><div class="formcard"><p class="hint">The verdict is judged on these.</p>
    <div class="row2">${std(simple ? 'minRoi' : 'target')}${std('minNet')}</div></div>`, rentBox = () => inp('rent', `Rent £ a month${tenRent() ? ' (the tenancy rent)' : ''}`);
  const feeBits = `${inp('reservation', 'Reservation fee £ (auction)', '', 'reservation')}${inp('pack', 'Pack / other fees £', '', 'pack')}`;
  el.innerHTML = `
  <div id="vstick" class="vstick" role="status" hidden></div>
  <div class="form fund">${glWrap(`<label>${P.p.owned ? 'How is it paid for?' : 'How are you paying for it?'}<select id="fund" data-d="fund">${FUNDS.map(([k, l]) => `<option value="${k}" ${d.fund === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`, 'fund')}</div>
  <div id="askout">${askHtml()}</div>
  <div id="dealout">${outHtml(c)}</div>
  <form id="dealf" class="form">
    ${own0() ? '<details id="ownmore"><summary>What you paid, works and targets (optional)</summary>' : ''}<h3>Purchase</h3><div class="formcard">
    <label>${P.p.owned ? 'Price you paid £' : simple ? 'Price you would pay £' : 'Price £'}<input data-d="price" inputmode="decimal" value="${price ? price.toLocaleString('en-GB') : ''}"></label>
    ${inp('sdltOverride', `Stamp duty, <span id="taxname">${isWales(d) ? 'LTT' : 'SDLT'}</span> £ (blank = auto <span id="sdltauto">${gbp(taxAuto(d, a.sdltBase))}</span>)`, '', 'sdlt')}
    <label class="tick"><input type="checkbox" data-d="wales" ${isWales(d) ? 'checked' : ''}> In Wales: Land Transaction Tax, not SDLT</label>
    <div class="row2">${std('legal')}${std('survey')}</div>
    ${simple ? `<details ${num(d.reservation) || num(d.pack) ? 'open' : ''}><summary>Buying at auction, or other fees</summary><div class="row2">${feeBits}</div></details>` : `<div class="row2">${feeBits}</div>`}</div>
    <h3>Works</h3><div class="formcard">
    <label>Works figure<select data-d="worksSource">${c.budget ? `<option value="budget" ${c.onBudget && !own ? 'selected' : ''}>My works budget (${gbp(c.budget)})</option>` : ''}<option value="estimate" ${d.worksSource === 'estimate' && !c.onBudget && !own ? 'selected' : ''}>Schedule estimate incl. contingency (${gbp(t.total)})</option>${contract ? `<option value="contract" ${d.worksSource === 'contract' && !own ? 'selected' : ''}>Chosen builder + contingency (${gbp((contract + contractGap(P)) * (1 + num(prefs.contingency) / 100))})</option>` : ''}${spentW ? `<option value="actual" ${d.worksSource === 'actual' ? 'selected' : ''}>Actual spend plus what's left on the contract (${gbp(worksActual(P, spentW) + contractGap(P, true))})</option>` : ''}<option value="manual" ${own ? 'selected' : ''}>Type my own</option></select></label>
    ${own ? inp('worksManual', 'Works £', 'placeholder="e.g. 12000"') : ''}
    <div id="wnote">${worksNote(P, c)}</div>
    ${simple ? c.a.big ? `<div class="row2" id="bigworks">${inp('months', 'Months the works take', '', 'refi')}${std('holdMonth')}</div>${inp('gdv', 'Value after works £', '', 'gdv')}` : '' : `<div class="row2">${std('months')}${std('holdMonth')}</div>
    <div id="mwarn">${monthsWarn(d)}</div>`}</div>
    ${own0() ? targets + '</details>' : ''}
    ${simple ? `${d.fund === 'btl' ? `<h3>Mortgage</h3><div class="formcard">
    <div class="row2">${std('deposit')}${std('refiRate')}</div>
    ${std('productFee')}${tick(DEAL_FLAGS[0])}
    <div class="row2">${std('stressRate', 'placeholder="e.g. 5.5"')}${std('stressCover')}</div>
    <p class="hint">Worked out as interest-only, as most buy-to-let mortgages are: the payments don't pay the loan off.</p></div>` : ''}
    <h3>Rent and running costs</h3><div class="formcard">
    ${rentBox()}` : `<h3>Bridge</h3><div class="formcard">
    <div class="row2">${std('bridgeLtv')}${std('bridgeRate')}</div>
    <div class="row2">${std('bridgeFee')}${std('bridgeCosts')}</div>
    <div class="row2">${std('bridgeWorks', 'placeholder="0"')}${std('bridgeExit', 'placeholder="0"')}</div>
    ${std('bridgeMin', 'placeholder="0"')}
    ${tick(['bridgeRetained', 'Interest is retained (taken from the loan at the start)', 'retained'])}</div>
    <h3>Refinance and let</h3><div class="formcard">
    <div class="row2">${inp('gdv', 'End value £', '', 'gdv')}${std('refiLtv')}</div>
    <div class="row2">${std('refiRate')}${std('refiCosts')}</div>
    ${std('productFee')}${tick(DEAL_FLAGS[0])}
    <div class="row2">${std('stressRate', 'placeholder="e.g. 5.5"')}${std('stressCover')}</div>
    ${rentBox()}`}
    <div class="row2">${std('running')}${std('voids')}</div>
    <div class="row2">${std('insurance')}${std('licence')}</div></div>
    ${own0() ? '' : targets}
    ${Rnon.length ? `<h3>Use what you've spent</h3><div class="formcard"><p class="hint">Swap an estimate for the receipts you've logged in Costs, group by group. The higher of the two is used until you tick <b>All paid</b>.</p>${['purchase', 'holding', 'finance'].map(k => `<label class="tick"><input type="checkbox" data-d="act_${k}" ${on('act_' + k) ? 'checked' : ''} ${actualBy(k) ? '' : 'disabled'}> ${{ purchase: 'Purchase (SDLT, legal, fees)', holding: 'Holding (council tax, utilities, insurance)', finance: simple ? 'Finance (mortgage fees)' : 'Finance (bridge interest and fees)' }[k]}: ${gbp(actualBy(k))} recorded</label>
      <label class="tick sub" data-all="${k}" ${on('act_' + k) && actualBy(k) ? '' : 'hidden'}><input type="checkbox" data-d="act_${k}_all" ${on(`act_${k}_all`) ? 'checked' : ''}> All paid: nothing more to come</label>`).join('')}</div>` : ''}
    <p class="hint">Lending terms and targets come from <a href="#/settings">Settings</a>. Change one here and it applies to this property only; clear it to go back to your default.</p>
  </form>
  ${['bought', 'works', 'let'].includes(P.p.status) || P.p.refi ? refiDoneHtml(P, simple) : offersHtml(P, c)}
  <h3>Comparables and valuation evidence${gl('comps')}</h3>
  <div class="card form" id="compsf">
    <div class="row2"><label>Tenure<select data-pf="tenure"><option value="">—</option>${['Freehold', 'Leasehold', 'Long leasehold'].map(x => `<option ${P.p.tenure === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Title number<input data-pf="title" value="${esc(P.p.title || '')}"></label></div>
    <label>Rent evidence<input data-pf="rentEvidence" value="${esc(P.p.rentEvidence || '')}" placeholder="e.g. 3 similar lets on Rightmove at £825 to £875"></label>
    ${(P.p.comps || []).length ? `<div class="tablewrap"><table class="wt"><thead><tr><th>Comparable</th><th class="n">Price</th><th class="n">£/m²</th><th></th></tr></thead><tbody>${P.p.comps.map((c, i) => `<tr><td>${esc(c.address)}<br><small class="muted">${dmy(c.date)}${c.beds ? ' · ' + esc(c.beds) + ' bed' : ''}${num(c.area) ? ' · ' + f1(num(c.area)) + ' m²' : ''}</small></td><td class="n">${gbp(num(c.price))}</td><td class="n">${num(c.area) ? gbp(num(c.price) / num(c.area)) : '—'}</td><td><button type="button" class="icon-btn" data-cdel="${i}" aria-label="Delete comparable">${ic('trash-2', 's')}</button></td></tr>`).join('')}</tbody></table></div>
    ${(() => { const w = P.p.comps.filter(c => num(c.area)); if (!w.length) return ''; const avg = w.reduce((t, c) => t + num(c.price) / num(c.area), 0) / w.length; const GA = areaOf(P.rooms), gia = GA.v; return `<p class="hint">Average ${gbp(avg)}/m² (${gbp(avg / 10.764)}/ft²)${gia && GA.all ? `. At that rate this house's ${f1(gia)} m² is about ${gbp(avg * gia)}` : ''}. Floor areas differ by source, so treat this as a check, not a value.</p>`; })()}` : ''}
    <form id="compadd"><input name="address" placeholder="Address (sold)" aria-label="Comparable address (sold)" required>
    <div class="row2"><input name="price" inputmode="decimal" placeholder="Sold £" aria-label="Sold price" required><input name="date" type="date" aria-label="Sold date"></div>
    <div class="row2"><input name="beds" inputmode="decimal" placeholder="Beds" aria-label="Bedrooms"><input name="area" inputmode="decimal" placeholder="m² on EPC" aria-label="Floor area in square metres, from the EPC"></div>
    <button class="btn small">${ic('plus', 's')} Add comparable</button></form>
  </div>
  <h3>Workings</h3>
  <div class="kv" id="dealwork">${workHtml(c)}</div>
  <div class="btnrow grow"><button type="button" class="btn" id="dealcsv">${ic('download')} Workings as a spreadsheet</button><a class="btn" href="#/p/${P.p.id}/print/deal">${ic('file-text')} Summary for a lender</a></div>
  <p class="hint">SDLT uses the higher rates for companies and extra homes (standard bands plus 5%) and ignores the 17% flat rate above £500k. In Wales, LTT uses the higher residential rates from December 2024. ${simple && !a.refiLoan ? 'Profit is before tax.' : 'Net cash is before tax, with an interest-only mortgage.'} Check with your solicitor. A planning tool, not advice.</p>`;
  bindOffers(P);
  document.getElementById('dealcsv').onclick = async () => dealCsv(await loadProp(P.p.id) || P);
  const rff = document.getElementById('refif');
  if (rff) rff.onchange = async e => { const k = e.target.name; if (!k) return; if (k === 'date' && e.target.value && P.p.completion && e.target.value < P.p.completion && !sureOf(`The refinance date ${dmy(e.target.value)} is before completion on ${dmy(P.p.completion)}.`)) { e.target.value = P.p.refi?.date || ''; return; } const v = ['valuation', 'loan', 'rate'].includes(k) ? (e.target.value === '' ? '' : num(e.target.value)) : e.target.value;
    P.p.refi = { ...(P.p.refi || {}), [k]: v }; await saveProp(P, ['refi']); render(); };
  const cf = document.getElementById('compsf');
  cf.onchange = async e => { const k = e.target.dataset.pf; if (!k) return; P.p[k] = e.target.value; await saveProp(P, [k]); toast('Saved'); };
  const cdrop = keepDraft(document.getElementById('compadd'), `comp:${P.p.id}`);
  document.getElementById('compadd').onsubmit = async e => { e.preventDefault(); e.stopPropagation(); const fd = Object.fromEntries(new FormData(e.target)); P.p.comps = [...(P.p.comps || []).map(c => c.id ? c : { ...c, id: uid() }), { id: uid(), address: fd.address.trim(), price: num(fd.price), date: fd.date, beds: fd.beds, area: num(fd.area) || '' }]; await saveProp(P, ['comps']); cdrop(); render(); };
  cf.querySelectorAll('[data-cdel]').forEach(b => b.onclick = async () => { P.p.comps = P.p.comps.map(c => c.id ? c : { ...c, id: uid() }); const was = structuredClone(P.p);
    P.p.comps = P.p.comps.filter((_, i) => i !== +b.dataset.cdel); await saveProp(P, ['comps']); const now = structuredClone(P.p); scheduleSync(9000); render();
    toast('Comparable deleted', { label: 'Undo', fn: () => undoProp(was, now) }); });
  // the verdict in one line under the tabs, while the card itself is off the screen
  const stick = document.getElementById('vstick'), card = document.getElementById('dealout'); stick.innerHTML = stickHtml(c);
  if (window.IntersectionObserver) { const io = new IntersectionObserver(([x]) => { if (!stick.isConnected) return io.disconnect(); const bar = document.querySelector('.tabs') || document.querySelector('.top');
    stick.style.top = bar.offsetHeight + parseFloat(getComputedStyle(bar).top || 0) + 'px'; stick.hidden = x.isIntersecting || x.boundingClientRect.top > innerHeight / 2; }, { rootMargin: '-120px 0px 0px' }); io.observe(card.querySelector('.verdict')); el._io = io; }
  el.addEventListener('click', e => { const g = e.target.closest('[data-goto]'), i = g && el.querySelector(`[data-d="${g.dataset.goto}"]`); if (i) { i.scrollIntoView({ block: 'center' }); i.focus({ preventScroll: true }); i.select?.(); } });
  el.addEventListener('click', async e => { const b = e.target.closest('[data-usework]'); if (!b || b.disabled) return; b.disabled = true; const v = b.dataset.usework; P.p.deal = { ...(P.p.deal || {}), worksSource: v }; await saveProp(P, ['deal']); toast(v === 'contract' ? "Using your builder's contract" : v === 'budget' ? 'Using your works budget' : 'Using the schedule total'); render(); });
  // Update the results in place so the keyboard stays open while moving between fields
  let queue = Promise.resolve();
  document.getElementById('dealf').onchange = document.getElementById('fund').onchange = async e => {
    const k = e.target.dataset.d; if (!k) return;
    let v = e.target.type === 'checkbox' ? e.target.checked : ['worksSource', 'fund'].includes(k) ? e.target.value : (e.target.value === '' ? '' : num(e.target.value));
    const useDefault = v === '' && k in DEAL_DEFAULTS && !['gdv', 'rent', 'worksManual', 'reservation', 'pack'].includes(k); // blank = back to your Settings default
    if (['bridgeLtv', 'refiLtv', 'bridgeFee', 'bridgeWorks', 'bridgeExit', 'running', 'bridgeRate', 'refiRate', 'stressRate', 'productFee', 'voids', 'deposit', 'minRoi'].includes(k) && v !== '' && (v < 0 || v > 100)) { v = Math.min(100, Math.max(0, v)); e.target.value = v; toast('Percentages run from 0 to 100'); }
    if (k === 'price') { if (v > 0 && v < 1000 && confirm(`Price ${gbp(v)} looks low. Did you mean ${gbp(v * 1000)}?`)) v *= 1000; v = v || ''; }
    // saves run one after another, each on the latest record, so quick edits across fields can't overwrite each other
    let ok = true;
    queue = queue.then(async () => { if (k === 'price') { P.p.price = v; return saveProp(P, ['price']); } if (k === 'rent' && tenRent()) { P.p.tenancy = { docs: {}, ...(P.p.tenancy || {}), rent: v }; P.p.deal = { ...(P.p.deal || {}), rent: v }; return saveProp(P, ['tenancy', 'deal']); } const nd = { ...(P.p.deal || {}), [k]: v }; if (useDefault) delete nd[k]; P.p.deal = nd; await saveProp(P, ['deal']); }).catch(err => { ok = false; saveErr(err); }); // one failure mustn't block later saves
    await queue;
    if (!ok || !document.getElementById('dealout')) return; // not saved, or the screen has changed meanwhile
    if (k === 'worksSource' || k === 'fund') return render();
    if (k === 'price') { const was = own0(); readPrice(); if (was !== own0()) return render(); e.target.value = price ? price.toLocaleString('en-GB') : ''; document.getElementById('askout').innerHTML = askHtml(); const h = document.getElementById('pricehere'); if (h) h.innerHTML = priceHere(P); }
    { const sub = document.querySelector(`[data-all="${k.slice(4)}"]`); if (sub && k.startsWith('act_')) sub.hidden = !v; }
    const n = calc();
    card.innerHTML = outHtml(n); stick.innerHTML = stickHtml(n); { const vc = card.querySelector('.verdict'); if (el._io && vc) { el._io.disconnect(); el._io.observe(vc); } }
    document.getElementById('dealwork').innerHTML = workHtml(n);
    document.getElementById('wnote').innerHTML = worksNote(P, n);
    { const mw = document.getElementById('mwarn'); if (mw) mw.innerHTML = monthsWarn(n.d); }
    if (useDefault) e.target.value = n.d[k]; // show the default it went back to
    const sa = document.getElementById('sdltauto'); if (sa) sa.textContent = gbp(taxAuto(n.d, n.a.sdltBase));
    const tn = document.getElementById('taxname'); if (tn) tn.textContent = isWales(n.d) ? 'LTT' : 'SDLT';
  };
}

// ---------- purchase tracker: offer accepted to completion ----------
const MILESTONES = [['accepted', 'Offer accepted'], ['mos', 'Memorandum of sale issued'], ['solicitor', 'Solicitor instructed, ID and funds checks done'], ['searches', 'Searches ordered'], ['survey', 'Survey done'], ['valuation', 'Bridge valuation done'], ['loan', 'Loan offer issued'], ['enquiries', 'Enquiries answered'], ['exchange', 'Exchange'], ['completion', 'Completion']];
const CONTACT_ROLES = ['Solicitor', 'Agent', 'Broker', 'Lender', 'Surveyor', "Seller's solicitor", 'Other'];
// checks worth paying for before you're committed: rough Liverpool fees
const BEFORE_X = [['Drainage CCTV survey', 200], ['Electrical test (EICR)', 150], ['Gas and boiler check', 90], ['Independent damp survey (not a damp contractor)', 350], ['Structural engineer visit', 450], ['Asbestos test (artex, tiles, boards)', 250], ['Roof inspection', 150], ['Japanese knotweed survey', 300]];
const SOL_Q = ['Is there a rentcharge? Can it be redeemed before completion?', 'Any council notices, enforcement or works in default on the property?', 'Is it in a selective licensing area, and is a licence in place?', 'Who owns and maintains the rear alley or passage? Any rights of way?', 'Building regs or FENSA sign-off for the windows, boiler and any rewire?', 'Any extension or loft work without planning or building control sign-off?', 'Is it in a conservation area or under an Article 4 direction?', 'Is indemnity insurance offered for anything missing, and should we accept it?'];
// an address in a mailto link: nothing in it can add a second recipient or a subject
const mailTo = a => encodeURIComponent(String(a).trim()).replace(/%40/g, '@');
const buyOf = p => ({ contacts: [], ms: {}, before: [], qs: [], ...(p.purchase || {}) });
const msDate = (p, k) => k === 'completion' ? p.completion || '' : buyOf(p).ms[k]?.date || '';
const msDone = (p, k) => !!buyOf(p).ms[k]?.done;
const nextMilestone = p => MILESTONES.find(([k]) => !msDone(p, k));
function daysSinceAccepted(p) { const d = buyOf(p).ms.accepted?.date; return d && okDate(new Date(d)) ? Math.max(0, Math.round((Date.parse(today()) - Date.parse(d)) / 864e5)) : null; }
// flagged checks and urgent defects that aren't on the before-exchange list yet
function beforeSuggest(P) {
  const have = new Set(buyOf(P.p).before.map(x => x.src).filter(Boolean)), out = [];
  for (const [k, c] of Object.entries(P.p.checks || {})) if (c.s === 'issue' && !k.startsWith('Legal') && !have.has('chk:' + k)) out.push({ src: 'chk:' + k, text: `Investigate: ${k.split('|')[1]}${c.note ? ` (${c.note})` : ''}` });
  for (const d of openDefects(P)) if (num(d.sev) === 3 && !have.has('def:' + d.id)) out.push({ src: 'def:' + d.id, text: `Investigate: ${d.element}, ${d.desc}` });
  return out;
}
// legal items flagged on the checklist become questions for the solicitor
function solSuggest(P) {
  const have = new Set(buyOf(P.p).qs.map(x => x.src).filter(Boolean)), out = [];
  for (const [k, c] of Object.entries(P.p.checks || {})) if (c.s === 'issue' && k.startsWith('Legal') && !have.has('chk:' + k)) out.push({ src: 'chk:' + k, text: `${k.split('|')[1]}: ${c.note ? c.note + '. ' : ''}What does this mean for us, and what should we ask for?` });
  return out;
}
function solText(P) {
  const qs = buyOf(P.p).qs.filter(q => !q.done);
  return `Questions about ${P.p.address}${P.p.postcode ? ', ' + P.p.postcode : ''}\n\n${qs.map((q, i) => `${i + 1}. ${q.text}`).join('\n')}\n\nThank you.`;
}
async function shareText(title, text) {
  if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into an email.'); }
  catch { modal(`<h3>${esc(title)}</h3><p class="hint">Select all and copy.</p><textarea rows="12" class="full">${esc(text)}</textarea>`); }
}
// A problem nobody knows the cause of yet: all that is priced is the survey that will find it, or damp was logged as "not sure yet" and has no repair. The line carrying the problem's own words isn't a repair
const noCause = (P, d) => { if (num(d.cost) > 0) return false; const W = defectWorks(P, d), fix = W.filter(w => !isLook(w) && !(w.desc === `${d.element}: ${d.desc}` && !(num(w.rate) > 0))); return !fix.length && (W.some(isLook) || d.element === 'Damp' && d.cause === 'unknown'); };
// what fixing a defect costs: the figure typed for it, else its works
function defectCost(P, d) { if (num(d.cost) > 0) return num(d.cost); const rb = Object.fromEntries(P.rooms.map(r => [r.id, r])); return defectWorks(P, d).reduce((t, w) => t + lineCost(w, rb[w.roomId]), 0); }
// survey findings as a note to the agent: open repair and urgent defects with what they cost
function renegText(P) {
  const ds = openDefects(P).filter(d => num(d.sev) >= 2).sort((a, b) => b.sev - a.sev), room = id => P.rooms.find(r => r.id === id)?.name;
  const lines = ds.map((d, i) => { const u = noCause(P, d), c = u ? 0 : defectCost(P, d); return `${i + 1}. ${sevOf(d.sev)[0]}: ${d.element}${room(d.roomId) ? ` (${room(d.roomId)})` : ''}, ${d.desc}${u ? ". The cause isn't known yet, so it needs a survey and the repair isn't priced" : c ? `. About ${gbp(c)}` : ''}`; });
  // a survey's fee isn't the cost of the repair
  const seen = ds.filter(d => noCause(P, d)).length, tot = ds.reduce((t, d) => t + (noCause(P, d) ? 0 : defectCost(P, d)), 0), is = priceIs(P.p), made = madeOf(P.p), of = (l, v) => `${l}${v ? ` of ${gbp(v)}` : ''}`;
  const against = is === 'agreed' || is === 'paid' ? of('the agreed price', num(P.p.price)) : made ? of('my offer', num(made.amount)) : is === 'asking' || num(P.p.asking) ? of('the asking price', num(P.p.asking)) : of('my figure', num(P.p.price));
  return { n: ds.length, tot, seen, text: `${P.p.address}${P.p.postcode ? ', ' + P.p.postcode : ''}\n\nI found the following at the property, which ${against} did not allow for:\n\n${lines.join('\n')}\n\n${tot ? `${seen ? 'The repairs priced so far' : 'Together these'} come to about ${gbp(tot)}. ` : ''}I would like to discuss ${is === 'agreed' || is === 'paid' || made ? 'a reduction' : 'the price'} to reflect them. Photos are available.` };
}
const OFFER_ST = [['made', 'Made'], ['rejected', 'Rejected'], ['accepted', 'Accepted'], ['withdrawn', 'Withdrawn']];
// a refinance dated before completion, or a completion in the future on a house marked Bought: said, never refused
const refiBefore = p => { const r = p.refi?.date, c = p.completion; return r && c && r < c ? `The refinance is dated ${dmy(r)}, before completion on ${dmy(c)}. A lender can't refinance a house before you own it: check both dates.` : isOwned(p) && c && c > today() ? `Completion is dated ${dmy(c)}, in the future, but the property is marked ${statusLabel(p.status)}. Check the completion date.` : ''; };
// once the refinance completes, the real loan replaces the forecast here and in Portfolio numbers
function refiDoneHtml(P, simple) {
  const r = P.p.refi || {};
  return `<h3>${simple ? 'Mortgage completed' : 'Refinance done'}</h3><form id="refif" class="formcard form"><p class="hint">Fill this in when the mortgage completes. The verdict, ${simple ? 'cash you put in' : 'cash left in'} and Portfolio numbers then use the real loan.</p>
    <div class="row2"><label>Date<input type="date" name="date" value="${esc(r.date || '')}"></label><label>Lender<input name="lender" value="${esc(r.lender || '')}"></label></div>
    <div class="row3"><label>Valuation £<input name="valuation" inputmode="decimal" value="${esc(r.valuation ?? '')}"></label><label>Loan £<input name="loan" inputmode="decimal" value="${esc(r.loan ?? '')}"></label><label>Rate %<input name="rate" inputmode="decimal" value="${esc(r.rate ?? '')}"></label></div>
    ${refiBefore(P.p) ? `<p class="hint warn" id="refiearly">${refiBefore(P.p)}</p>` : ''}
    <label>Fixed rate ends<input type="date" name="productEnd" value="${esc(r.productEnd || '')}"></label>
    ${r.productEnd ? `<p class="hint">A reminder goes in your calendar four months before, on ${dmy(addMonths(r.productEnd, -4))}, to line up the next deal.</p>` : ''}</form>`;
}
const priceHere = P => `<span>Price used here</span>${num(P.p.price) ? gbp(num(P.p.price)) + (num(P.p.asking) ? ` <small class="muted">(${Math.round((1 - num(P.p.price) / num(P.p.asking)) * 100)}% under asking)</small>` : '') : '—'}`;
function offersHtml(P, c) {
  const O = P.p.offers || [];
  // v55: each offer worked out on its own, at that price, with everything else as the deal has it
  const at = amt => { if (!c || !(num(amt) > 0) || !c.hasRent || !c.hasGdv || c.noWorks) return ''; const a = appraise(c.d, num(amt), c.works), r0 = ragOf(c.d, a), r = r0 === 'g' && c.held.length ? 'a' : r0;
    return `<br><small class="offv" data-offv="${VERDICT[r]}"><b class="vb ${r}">${VERDICT[r]}</b> ${a.leftIn < 0 ? gbp(-a.leftIn) + ' cash out' : gbp(a.leftIn) + (c.simple ? ' put in' : ' left in')} · ${gbp(a.net / 12)} a month</small>`; };
  return `<h3>Asking and offers</h3><div class="card" id="offers">
    <div class="kv"><div><span>Asking</span>${num(P.p.asking) ? gbp(num(P.p.asking)) : '<a href="#/p/' + P.p.id + '/edit">Add it</a>'}</div><div id="pricehere">${priceHere(P)}</div></div>
    ${O.length ? `<div class="tablewrap"><table class="wt"><thead><tr><th>Date</th><th class="n">Offer</th><th>Status</th><th></th></tr></thead><tbody>${O.map(o => `<tr data-id="${o.id}"><td>${dmy(o.date)}${o.note ? `<br><small class="muted">${esc(o.note)}</small>` : ''}${at(o.amount)}</td><td class="n">${gbp(num(o.amount))}</td><td><select data-of="status" aria-label="Status">${OFFER_ST.map(([k, l]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td><td><button type="button" class="icon-btn" data-odel aria-label="Delete offer">${ic('trash-2', 's')}</button></td></tr>`).join('')}</tbody></table></div>` : ''}
    <form id="offf" class="form"><div class="row2"><input name="amount" inputmode="decimal" placeholder="Offer £" aria-label="Offer amount" required><input name="date" type="date" value="${today()}" aria-label="Date"></div>
    <input name="note" placeholder="Note, e.g. subject to survey, cash buyer" aria-label="Note"><button class="btn small">${ic('plus', 's')} Add offer</button></form>
    <p class="hint">Marking an offer Accepted makes it the price the deal uses. Until then it doesn't change the deal: each offer shows its own verdict, money ${c?.simple ? 'put' : 'left'} in and profit a month.</p></div>`;
}
// The accepted offer is no longer accepted and no other is: the purchase clock shouldn't run on a dead deal, so offer to put the status and tracker step 1 back
function unAccept(P, keys) {
  if (P.p.status !== 'accepted' || acceptedOf(P.p) || !confirm('No offer is accepted now. Move the property back to "Offer made" and untick step 1 of the Purchase tracker?')) return;
  const b = buyOf(P.p); P.p.status = 'offer'; P.p.purchase = { ...b, ms: { ...b.ms, accepted: { done: false } } }; keys.push('status', 'purchase');
}
function bindOffers(P) {
  const f = document.getElementById('offf'); if (!f) return; const drop = keepDraft(f, `offer:${P.p.id}`);
  f.onsubmit = async e => { e.preventDefault(); const fd = Object.fromEntries(new FormData(f)); let amt = num(fd.amount); if (amt > 0 && amt < 1000 && confirm(`${gbp(amt)} looks low. Did you mean ${gbp(amt * 1000)}?`)) amt *= 1000;
    P.p.offers = [...(P.p.offers || []), { id: uid(), amount: amt, date: fd.date, note: fd.note.trim(), status: 'made' }]; // an offer you've made is only an offer: the price stays as it is until one is accepted
    await saveProp(P, ['offers']); drop(); render(); };
  const box = document.getElementById('offers');
  box.onchange = async e => { const k = e.target.dataset.of; if (!k) return; const id = e.target.closest('[data-id]').dataset.id, v = e.target.value;
    const old = (P.p.offers || []).find(o => o.id === id); P.p.offers = (P.p.offers || []).map(o => o.id === id ? { ...o, [k]: v } : o); const keys = ['offers'];
    if (k === 'status' && v === 'accepted') { const o = P.p.offers.find(o => o.id === id); P.p.price = num(o.amount); keys.push('price');
      // one tap more starts the purchase: the status, and step 1 of the tracker dated the day of the offer
      const st = P.p.status || 'viewing', on = o.date || today();
      if (['viewing', 'offer', 'accepted'].includes(st) && !msDone(P.p, 'accepted') && confirm(`Offer of ${gbp(num(o.amount))} accepted. Also mark the property "Offer accepted" and tick step 1 of the Purchase tracker, dated ${dmy(on)}?`)) {
        const b = buyOf(P.p); P.p.status = 'accepted'; P.p.purchase = { ...b, ms: { ...b.ms, accepted: { ...(b.ms.accepted || {}), date: on, done: true } } }; keys.push('status', 'purchase'); } }
    // no longer accepted: its price was only the deal's because it was, so back to another that is, else the asking price
    else if (k === 'status' && old?.status === 'accepted' && num(old.amount) === num(P.p.price)) { const x = num(acceptedOf(P.p)?.amount); if (x || num(P.p.asking)) { P.p.price = x || ''; keys.push('price'); } }
    if (k === 'status' && old?.status === 'accepted' && v !== 'accepted') unAccept(P, keys);
    await saveProp(P, keys); render(); };
  box.querySelectorAll('[data-odel]').forEach(b => b.onclick = async () => { const id = b.closest('[data-id]').dataset.id;
    const all = P.p.offers || [], gone = all.find(o => o.id === id), was = structuredClone(P.p), keys = ['offers'];
    P.p.offers = all.filter(o => o.id !== id);
    // the working price came from this offer: back to another that was accepted, else the asking price. A price that's been agreed stays
    if (num(gone?.amount) === num(P.p.price) && ((gone.status === 'accepted' || !acceptedOf(P.p)) && ['viewing', 'offer'].includes(P.p.status || 'viewing') || gone.status === 'accepted' && P.p.status === 'accepted')) { P.p.price = num(acceptedOf(P.p)?.amount) || ''; keys.push('price'); } // v54: accepting can set the status to accepted too, so deleting the accepted offer itself still goes back
    if (gone?.status === 'accepted') unAccept(P, keys);
    await saveProp(P, keys); const now = structuredClone(P.p); scheduleSync(9000); render(); // hold the upload while Undo is on screen
    toast(`Offer deleted. ${num(P.p.price) ? `The deal ${keys.includes('price') ? 'now' : 'still'} uses ${gbp(num(P.p.price))}` : onAsking(P.p) ? `The deal now uses the asking price, ${gbp(num(P.p.asking))}` : 'Add a price for the deal to use'}`, { label: 'Undo', fn: () => undoProp(was, now) }); });
}
async function tabBuy(P, el) {
  const B = buyOf(P.p), now = today();
  const days = daysSinceAccepted(P.p), nx = nextMilestone(P.p);
  const doneN = MILESTONES.filter(([k]) => msDone(P.p, k)).length;
  const late = MILESTONES.filter(([k]) => !msDone(P.p, k) && msDate(P.p, k) && msDate(P.p, k) < now).length;
  const openB = B.before.filter(x => !x.done), fees = openB.reduce((t, x) => t + num(x.fee), 0);
  const sol = B.contacts.find(c => c.role === 'Solicitor' && c.email);
  const qOpen = B.qs.filter(q => !q.done);
  const sugB = beforeSuggest(P), sugQ = solSuggest(P);
  const presetsB = BEFORE_X.filter(([t]) => !B.before.some(x => x.text === t));
  const presetsQ = SOL_Q.filter(t => !B.qs.some(x => x.text === t));
  el.innerHTML = `
  <div class="stats">
    <div class="stat"><span>${days ?? '—'}</span>${days === null ? 'set the date the offer was accepted' : `day${days === 1 ? '' : 's'} since the offer was accepted`}</div>
    <div class="stat ${late ? 'bad' : doneN === MILESTONES.length ? 'good' : ''}"><span>${doneN} of ${MILESTONES.length}</span>steps done${late ? `<br><small>${late} past its date</small>` : nx ? `<br><small>Next: ${esc(nx[1])}</small>` : ''}</div>
    <div class="stat"><span>${openB.length}</span>check${openB.length === 1 ? '' : 's'} before exchange${fees ? `<br><small>about ${gbp(fees)} in fees</small>` : ''}</div>
    <div class="stat"><span>${qOpen.length}</span>question${qOpen.length === 1 ? '' : 's'} for the solicitor</div>
  </div>
  <h3>Steps to completion</h3>
  <p class="hint">Tick each step when it happens. Give a date to the ones still to come: they show on the Overview and go in your calendar.</p>
  <div class="card list" id="bms">${MILESTONES.map(([k, l]) => { const d = msDate(P.p, k), done = msDone(P.p, k), over = !done && d && d < now;
    return `<div class="ms ${done ? 'done' : ''} ${over ? 'bad' : ''}" data-k="${k}"><label class="tick"><input type="checkbox" data-f="done" ${done ? 'checked' : ''}> ${esc(l)}</label>${glFor(l)}<input type="date" data-f="date" value="${esc(d)}" aria-label="${esc(l)} date"></div>`; }).join('')}</div>
  <h3>Contacts</h3>
  <div class="card list" id="bcon">${B.contacts.length ? B.contacts.map(c => `<div class="contact" data-id="${c.id}"><div><b>${esc(c.name || c.role)}</b><small class="muted">${esc(c.role)}${c.firm ? ' · ' + esc(c.firm) : ''}</small></div>
    <div class="btnrow">${c.phone ? `<a class="btn small" href="tel:${esc(c.phone.replace(/[^0-9+]/g, ''))}">${ic('phone', 's')} Call</a>` : ''}${c.email ? `<a class="btn small" href="mailto:${mailTo(c.email)}">${ic('mail', 's')} Email</a>` : ''}<button class="x" data-del="contacts" aria-label="Delete contact">${ic('x')}</button></div></div>`).join('') : '<p class="muted">Add your solicitor, the agent and your broker, so they are one tap away.</p>'}
    <details class="addcon"><summary>${ic('plus', 's')} Add contact</summary><form id="bconf" class="form"><div class="row2"><select name="role" aria-label="Role">${CONTACT_ROLES.map(r => `<option>${r}</option>`).join('')}</select><input name="name" placeholder="Name" aria-label="Name"></div>
    <input name="firm" placeholder="Firm (optional)" aria-label="Firm">
    <div class="row2"><input name="phone" type="tel" placeholder="Phone" aria-label="Phone"><input name="email" type="email" placeholder="Email" aria-label="Email"></div>
    <button class="btn small">${ic('plus', 's')} Add contact</button></form></details></div>
  <h3>Before exchange</h3>
  <p class="hint">Things to check or test while you can still walk away or renegotiate. Fees are rough guides.</p>
  ${glWords([...glFind(BEFORE_X.map(([t]) => t).join(' | ')), 'exchange', 'mos'].filter((k, i, a) => a.indexOf(k) === i))}
  <div class="card list" id="bbx">${B.before.map(x => `<div class="bx ${x.done ? 'done' : ''}" data-id="${x.id}"><label class="tick"><input type="checkbox" data-f="done" ${x.done ? 'checked' : ''}> ${esc(x.text)}</label>
    <div class="row2"><input data-f="fee" inputmode="decimal" placeholder="Fee £" value="${esc(x.fee ?? '')}" aria-label="Fee"><input data-f="note" placeholder="Result or booking" value="${esc(x.note || '')}" aria-label="Result"></div><button class="x" data-del="before" aria-label="Delete">${ic('x')}</button></div>`).join('')}
    ${sugB.length ? `<p class="hint">From your checks and urgent defects:</p><div class="chips wrap">${sugB.map((s, i) => `<button data-sb="${i}">${ic('plus', 's')} ${esc(s.text)}</button>`).join('')}</div>` : ''}
    ${presetsB.length ? `<div class="chips wrap">${presetsB.map(([t, f]) => `<button data-pb="${esc(t)}">${ic('plus', 's')} ${esc(t)} <small>~${gbp(f)}</small></button>`).join('')}</div>` : ''}
    <form id="bbxf" class="form inline"><div class="row2"><input name="text" placeholder="Something else to check" aria-label="Something else to check" required><input name="fee" inputmode="decimal" placeholder="Fee £" aria-label="Fee"></div><button class="btn small">${ic('plus', 's')} Add</button></form></div>
  ${(() => { const rn = renegText(P); return rn.n ? `<h3>Renegotiate after the survey</h3><div class="card"><p>${rn.n} repair or urgent defect${rn.n === 1 ? '' : 's'} logged${rn.tot ? `, about <b>${gbp(rn.tot)}</b> to put right` : ''}${rn.seen ? `, ${rn.seen} with the cause not known yet, so not priced` : ''}. Send the agent a summary to ask for a reduction.</p><button class="btn primary block" id="reneg">${ic('share', 's')} Share the summary</button></div>` : ''; })()}
  <h3>Questions for my solicitor</h3>
  ${glWords(glFind(SOL_Q.join(' | ')))}
  <div class="card list" id="bq">${B.qs.map(q => `<div class="bx ${q.done ? 'done' : ''}" data-id="${q.id}"><label class="tick"><input type="checkbox" data-f="done" ${q.done ? 'checked' : ''}> ${esc(q.text)}</label>
    <input data-f="ans" placeholder="Answer" value="${esc(q.ans || '')}" aria-label="Answer"><button class="x" data-del="qs" aria-label="Delete">${ic('x')}</button></div>`).join('')}
    ${sugQ.length ? `<p class="hint">Flagged on your checklist:</p><div class="chips wrap">${sugQ.map((s, i) => `<button data-sq="${i}">${ic('plus', 's')} ${esc(s.text)}</button>`).join('')}</div>` : ''}
    ${presetsQ.length ? `<div class="chips wrap">${presetsQ.map(t => `<button data-pq="${esc(t)}">${ic('plus', 's')} ${esc(t)}</button>`).join('')}</div>` : ''}
    <form id="bqf" class="form inline"><input name="text" placeholder="Your own question" aria-label="Your own question" required><button class="btn small">${ic('plus', 's')} Add</button></form>
    ${qOpen.length ? `<div class="btnrow grow">${sol ? `<a class="btn primary" href="mailto:${mailTo(sol.email)}?subject=${encodeURIComponent('Questions: ' + P.p.address)}&body=${encodeURIComponent(solText(P))}">${ic('mail', 's')} Email ${qOpen.length} to ${esc(sol.name || 'solicitor')}</a>` : ''}<button class="btn ${sol ? '' : 'primary'}" id="bqshare">${ic('share', 's')} Share ${qOpen.length} question${qOpen.length === 1 ? '' : 's'}</button></div>` : ''}</div>`;
  const save = async (fn, rerender = true) => { const b = buyOf(P.p); fn(b); P.p.purchase = b; await saveProp(P, ['purchase']); if (rerender) render(); };
  const add = (list, item) => save(b => { b[list] = [...b[list], { id: uid(), ...item }]; });
  document.getElementById('bconf').onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (!f.name.trim() && !f.phone.trim() && !f.email.trim()) { toast('Add a name, phone or email'); return; } add('contacts', { role: f.role, name: f.name.trim(), firm: f.firm.trim(), phone: f.phone.trim(), email: f.email.trim() }); };
  document.getElementById('bbxf').onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); add('before', { text: f.text.trim(), fee: f.fee === '' ? '' : num(f.fee) }); };
  document.getElementById('bqf').onsubmit = e => { e.preventDefault(); add('qs', { text: new FormData(e.target).get('text').trim() }); };
  el.querySelectorAll('[data-pb]').forEach(b => b.onclick = () => add('before', { text: b.dataset.pb, fee: BEFORE_X.find(([t]) => t === b.dataset.pb)[1] }));
  el.querySelectorAll('[data-sb]').forEach(b => b.onclick = () => add('before', { ...sugB[+b.dataset.sb], fee: '' }));
  el.querySelectorAll('[data-pq]').forEach(b => b.onclick = () => add('qs', { text: b.dataset.pq }));
  el.querySelectorAll('[data-sq]').forEach(b => b.onclick = () => add('qs', sugQ[+b.dataset.sq]));
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { const list = b.dataset.del, id = b.closest('[data-id]').dataset.id, was = structuredClone(P.p);
    await save(x => { x[list] = x[list].filter(i => i.id !== id); }, false); const now = structuredClone(P.p); scheduleSync(9000); render(); // hold the upload while Undo is on screen
    toast(`${{ contacts: 'Contact', before: 'Check', qs: 'Question' }[list]} deleted`, { label: 'Undo', fn: () => undoProp(was, now) }); });
  document.getElementById('bqshare')?.addEventListener('click', () => shareText(`Questions: ${P.p.address}`, solText(P)));
  document.getElementById('reneg')?.addEventListener('click', () => shareText(`Survey findings: ${P.p.address}`, renegText(P).text));
  document.getElementById('bms').onchange = async e => {
    const k = e.target.closest('[data-k]').dataset.k, f = e.target.dataset.f, v = f === 'done' ? e.target.checked : e.target.value;
    if (k === 'completion' && f === 'date') { P.p.completion = v; await saveProp(P, ['completion']); return render(); }
    if (k === 'completion' && f === 'done' && v && !P.p.completion) { P.p.completion = now; await saveProp(P, ['completion']); } // completion's date lives on the property
    await save(b => { const m = { ...(b.ms[k] || {}), [f]: v }; if (f === 'done' && v && !m.date && k !== 'completion') m.date = now; b.ms = { ...b.ms, [k]: m }; }); // ticking a step with no date records today
  };
  for (const id of ['bbx', 'bq']) document.getElementById(id).onchange = async e => {
    const f = e.target.dataset.f; if (!f) return; const row = e.target.closest('[data-id]'), list = id === 'bbx' ? 'before' : 'qs';
    const v = f === 'done' ? e.target.checked : f === 'fee' ? (e.target.value === '' ? '' : num(e.target.value)) : e.target.value;
    await save(b => { b[list] = b[list].map(x => x.id === row.dataset.id ? { ...x, [f]: v } : x); }, f === 'done');
    if (f !== 'done') toast('Saved');
  };
}

// ---------- snagging list PDF ----------
// One-page agreement and payment schedule for the chosen builder, with the variations log. Stands in for a
// minor works contract on small jobs: price, scope, stages, retention, defects period, dates and extras.
// v56: standard terms on the agreement. Plain template terms for a small refurbishment, printed with this contract's own figures, switched per contract
// (on unless switched off). They are not legal advice and say so; nothing here claims to meet any Act. Over £25,000, a pointer to JCT Minor Works
const termsOn = c => c.terms !== false;
const JCT_OVER = 25000;
function termsHtml(P, c, { sum, ret, rows, b }) {
  const ld = num(c.ldWeek), n = rows.length, retPct = num(c.retentionPct), months = num(c.retentionMonths) || 3, who = esc(b.name || 'The builder');
  const T = [
    ['Payment', `Each stage in section 2 (${n} stage${n === 1 ? '' : 's'}, ${gbp(sum - ret)} before retention) falls due when the client has seen that stage finished. The final date for payment is 7 days after it falls due. If the client means to pay less than a stage, the client tells the builder in writing, at least 2 days before the final date, how much will be paid and why (a pay less notice). Retention of ${retPct}% (${gbp(ret)}) is held as in section 3.`],
    ['Disputes', 'Either side raises a problem in writing first and both try to settle it within 14 days. Either side may refer a dispute to adjudication at any time, with an adjudicator both agree or, failing that, one nominated by the Royal Institution of Chartered Surveyors. The adjudicator\'s decision is followed until any court or agreed settlement says otherwise.'],
    ['Health and safety', `${who} is the principal contractor for these works: plans, manages and monitors them so they are done safely, writes a construction phase plan before work starts, and keeps the site safe, secure and tidy. Any design the builder does is the builder\'s responsibility.`],
    ['Insurance', `Before starting, ${who} shows the client current public liability insurance of at least £2 million, and employer\'s liability insurance if they employ anyone. The client insures the existing building. The builder is responsible for the works, materials and tools until practical completion.`],
    ['Building Regulations', 'The builder gives building control the notices the works need, or uses a registered competent person for electrics, gas, heating and windows, and hands over every certificate at practical completion (section 3). Nothing is covered up before an inspection that is needed.'],
    ['Working hours', 'Work is done 8am to 6pm Monday to Friday and 8am to 1pm on Saturday, with no noisy work on Sundays or bank holidays, unless agreed in writing. Neighbours are told before noisy or messy work.'],
    ['Delays', `The builder tells the client in writing as soon as they know the works will be late, and why. The finish date moves only by written agreement.${ld ? ` If the works are not finished by the agreed finish date, the builder pays the client ${gbp(ld)} for each week or part week of delay, unless the delay was caused by the client or by an agreed extra.` : ''}`],
    ['Ending the contract', `Either side may end this agreement by written notice if the other seriously breaks it and hasn\'t put it right within 7 days of a written warning, or becomes insolvent. The client then pays for work properly done up to that date, less the extra cost of having it finished by someone else. Defects found in the ${months}-month defects period are put right as in section 3.`]];
  return `<section class="whole" id="terms"><h2>5. Standard terms</h2>
  <p class="tterms" id="termsnote"><b>Template terms, not legal advice: have a solicitor check them.</b> They are written for a small refurbishment and have not been checked for this job. Change or remove any term before signing if both sides agree.${sum > JCT_OVER ? ` <span id="jct">For a contract of ${gbp(sum)}, consider a published standard form such as the JCT Minor Works Building Contract instead: it covers these points in full.</span>` : ''}</p>
  <ol class="terms">${T.map(([h, t]) => `<li><b>${h}.</b> ${t}</li>`).join('')}</ol></section>`;
}
function renderContractPrint(P, prefs) {
  const b = (P.p.builders || []).find(x => x.id === P.p.contractor);
  const back = `<div class="noprint printbar"><a class="btn small" href="#/p/${P.p.id}/builders">${ic('chevron-left', 's')} Back</a>${b ? `<button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button>` : ''}</div>`;
  if (!b) { $app.innerHTML = back + `<main class="pad"><div class="empty">${ic('hard-hat')}<b>No builder chosen</b><p>Choose a builder on the Builders tab first.</p></div></main>`; return; }
  const { c, sum, ret, rows, looseTotal, owed } = stagePlan(P, b), base = builderTotal(P, b), vars = c.variations || [];
  const room = id => P.rooms.find(r => r.id === id)?.name || 'Whole house';
  const start = P.p.worksStart ? dmy(P.p.worksStart) : '', weeks = num(b.weeks);
  const finish = P.p.worksStart && weeks ? dmy(addWorkDays(new Date(P.p.worksStart + 'T12:00:00'), weeks * 5 - 1).toISOString()) : '';
  const vatTxt = num(b.vat) ? ` (builder's price plus ${num(b.vat)}% VAT)` : '';
  // the amounts come from stagePlan, as on the Builders tab, with every other pound of the contract on a line of its own, so the column adds up to the contract sum
  const retPaid = (P.p.payments || []).find(x => x.id === c.retPayId), retAmt = retPaid ? num(retPaid.amount) : ret, loose = (P.p.payments || []).filter(x => (!x.builderId || x.builderId === b.id) && !x.stageId && x.id !== c.retPayId);
  const inRows = rows.reduce((t, r) => t + Math.round(r.pd ? num(r.pd.amount) : r.due), 0) + Math.round(looseTotal) + Math.round(retAmt) + Math.round(owed), left = Math.round(sum) - inRows, over = left <= -1, tot = inRows;
  const moreRows = [looseTotal && ['Paid outside the stages', loose.map(x => esc(x.desc || '')).filter(Boolean).join('; '), looseTotal, loose.map(x => (isDue(x) ? 'Due ' : '') + dmy(x.date)).join('<br>')], Math.round(owed) && ['Agreed after the last stage', 'Payable now', owed], left >= 1 && ['Not in a stage yet', 'To be agreed', left],
    retAmt && ['Retention', 'See section 3', retAmt, retPaid ? (isDue(retPaid) ? 'Due ' : '') + dmy(retPaid.date) : '']].filter(Boolean);
  // what the price covers, counted and named, so nobody signs for a line they left out
  const S = scopeOf(P, b), n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`, begun = !!c.pcDate || rows.some(r => r.pd) || paidPays(P.p).some(x => x.builderId === b.id), known = P.works.some(w => num(b.lines?.[w.id]?.p) > 0), unsure = begun && !known; // no line prices and work under way: some of what is done may be theirs
  const out = [S.exc.length && `${S.exc.length} excluded by the builder`, S.done.length && (unsure ? `${S.done.length} marked done` : `${S.done.length} already done and not included`), S.other.length && `${S.other.length} for an independent specialist`, S.none.length && `${S.none.length} not priced`].filter(Boolean);
  const rowsS = [S.ps.length && ['Provisional sums', `${S.ps.map(w => `${esc(lineNames(P, [w]))}, ${gbp(num(b.lines[w.id].p) * vatF(b))}`).join('; ')}. ${S.ps.length === 1 ? 'This is a guess' : 'These are guesses'} for now: agree the final price in writing before the work starts.`],
    S.exc.length && ['Excluded by the builder', `${esc(lineNames(P, S.exc))}. Not in this price.`],
    S.done.length && [unsure ? 'Marked done' : 'Already done, not included', `${esc(lineNames(P, S.done))}.${unsure ? ' Anything done before the pack was sent is not in this price.' : ''}`],
    S.other.length && ['For an independent specialist', `${esc(lineNames(P, S.other))}. Not in this price.`], S.none.length && ['Not priced', `${esc(lineNames(P, S.none))}. Not included until a price is agreed.`]].filter(Boolean);
  const line = l => `<div class="sigl"><span>${l}</span></div>`;
  $app.innerHTML = back + `<article class="print sowr"><header class="phead">${brandHtml(prefs)}<h1>Agreement and payment schedule</h1><p class="addr">${esc(P.p.address)}${P.p.postcode ? ', ' + esc(P.p.postcode) : ''}</p><p>${dmy(today())}</p></header>
  <div class="kv"><div><span>Client</span>${[prefs.company, prefs.preparer].filter(Boolean).map(esc).join(', ')}${prefs.contact ? '<br>' + esc(prefs.contact) : ''}</div><div><span>Builder</span>${esc(b.name || 'Builder')}${b.contact ? '<br>' + esc(b.contact) : ''}</div>
  <div><span>Contract sum</span><b>${gbp(sum)}</b><br><small>${gbp(base)} quote${vatTxt}${extrasAgreed(P) ? ` + ${gbp(extrasAgreed(P))} agreed extras` : ''}</small></div><div><span>Start / finish</span>${start || 'to be agreed'}${finish ? ' to ' + finish : weeks ? `, ${weeks} weeks` : ''}</div></div>
  <h2>1. Scope</h2><p>The works in the builder pack (schedule of works for pricing) for this address. <b id="scopen">${n(S.priced.length, 'line')} priced${S.ps.length ? `, ${S.ps.length} of them provisional` : ''}.${out.length ? ` ${out.join(', ')}.` : ''}</b></p>
  ${rowsS.length ? `<table class="wt" id="scopet"><tbody>${rowsS.map(([l, t]) => `<tr><td class="nw">${l}</td><td>${t}</td></tr>`).join('')}</tbody></table>` : ''}
  <p>${b.notes ? `Quote notes: ${esc(b.notes)}. ` : ''}Anything not in the schedule is an extra and is only paid if agreed in writing before the work is done (section 4).</p>
  <h2>2. Stage payments</h2>
  ${rows.length ? `<table class="wt" id="stagest"><thead><tr><th>#</th><th>Stage</th><th>Due when</th><th class="n">%</th><th class="n">Amount</th><th>Paid</th></tr></thead><tbody>${rows.map((r, i) => { const { st, last, pd, due } = r; return `<tr><td>${i + 1}</td><td>${esc(st.name)}</td><td>${esc(st.trigger || '')}</td><td class="n">${num(st.pct)}</td><td class="n">${pd ? (pd.covered ? '—' : gbp(num(pd.amount))) : gbp(due)}${!pd && (r.short >= 1 || r.used >= 1) ? `<br><small>${stageNote(r)}</small>` : ''}${last && ret && !pd ? `<br><small>after ${gbp(ret)} retention</small>` : ''}</td><td class="nw">${pd ? (!pd.covered && isDue(pd) ? 'Due ' : '') + dmy(pd.date) : ''}</td></tr>`; }).join('')}
    ${moreRows.map(([l, w, v, d]) => `<tr><td></td><td>${l}</td><td>${w}</td><td></td><td class="n">${gbp(v)}</td><td class="nw">${d || ''}</td></tr>`).join('')}<tr class="tot"><th></th><th>${over ? 'Paid and due' : 'Contract sum'}</th><th></th><th></th><th class="n">${gbp(over ? tot : sum)}</th><th></th></tr></tbody></table>
  <p class="small">Each stage is paid within 7 days of the client seeing it finished. Stages are shares of the contract sum, so agreed extras are paid through the stages that follow.</p>` : '<p>Payment stages to be agreed.</p>'}
  <h2>3. Retention and defects</h2><p>${num(c.retentionPct)}% of the contract sum (${gbp(ret)}) is held back from the last stage. It is ${retWhen(c)}. The builder puts right defects reported in that period at no extra cost. At handover the builder provides: ${HANDOVER_DOCS.map(([, l]) => l.toLowerCase()).join('; ')}.</p>
  ${vars.length > 8 ? '' : '<section class="whole">'}<h2>4. Extras and variations</h2>
  ${vars.length ? `<table class="wt"><thead><tr><th>Date</th><th>Extra</th><th>Room</th><th class="n">£</th><th>Status</th></tr></thead><tbody>${vars.map(v => `<tr><td class="nw">${dmy(v.date)}</td><td>${esc(v.desc)}</td><td>${esc(room(v.roomId))}</td><td class="n">${gbp(num(v.amount))}</td><td>${{ proposed: 'Proposed', agreed: 'Agreed', rejected: 'Rejected' }[v.status] || esc(v.status)}</td></tr>`).join('')}</tbody></table>` : '<p class="small">None so far.</p>'}
  <p class="small">An extra is agreed only when both sides have confirmed the price in writing (text or email is fine) before the work starts.</p>
  ${termsOn(c) ? termsHtml(P, c, { sum, ret, rows, b }) : ''}
  ${vars.length > 8 ? '<section class="whole">' : ''}<h2>${termsOn(c) ? 6 : 5}. Signed</h2><div class="sigs">${line('Client')}${line('Builder')}</div><div class="sigs">${line('Date')}${line('Date')}</div></section>
  <footer class="pfoot">${footWho(prefs)}Agreement and payment schedule · ${esc(P.p.address)}</footer></article>`;
  document.getElementById('doprint').onclick = () => { printPage(`${P.p.address} - Agreement and payment schedule`); };
}
// v56: a dated one-page interim valuation: each line's price and how far along it is, the value of the work done, less retention and what's been paid
function renderValuation(P, prefs) {
  const b = (P.p.builders || []).find(x => x.id === P.p.contractor);
  const back = `<div class="noprint printbar"><a class="btn small" href="#/p/${P.p.id}/builders">${ic('chevron-left', 's')} Back</a>${b ? `<button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button>` : ''}</div>`;
  if (!b) { $app.innerHTML = back + `<main class="pad"><div class="empty">${ic('hard-hat')}<b>No builder chosen</b><p>Choose a builder on the Builders tab first.</p></div></main>`; return; }
  const c = contractOf(P), A = paidAhead(P, b), room = id => P.rooms.find(r => r.id === id)?.name || 'Whole house';
  const extras = extrasAgreed(P), gross = A.done, retPct = num(c.retentionPct), ret = Math.round(gross * retPct / 100), net = gross - ret, due = net - A.paid;
  const shown = A.rows.filter(r => r.pct > 0 || r.value >= 1);
  $app.innerHTML = back + `<article class="print sowr valr"><header class="phead">${brandHtml(prefs)}<h1>Interim valuation</h1><p class="addr">${esc(P.p.address)}${P.p.postcode ? ', ' + esc(P.p.postcode) : ''}</p><p>Valued ${dmy(today())} · ${esc(b.name || 'Builder')}</p></header>
  <div class="kv"><div><span>Contract sum</span>${gbp(A.sum)}${extras ? `<br><small>includes ${gbp(extras)} agreed extras, valued when done</small>` : ''}</div><div><span>Work done</span><b>${gbp(gross)}</b> (${Math.round(A.donePct)}% of ${gbp(A.total)} priced lines)</div><div><span>Paid to date</span>${gbp(A.paid)} (${Math.round(A.paidPct)}%)</div></div>
  <table class="wt" id="valt"><thead><tr><th>Room</th><th>Item</th><th class="n">Price</th><th class="n">Done</th><th class="n">Value done</th></tr></thead><tbody>
  ${shown.map(r => `<tr><td>${esc(room(r.w.roomId))}</td><td>${esc(printDesc(r.w))}</td><td class="n">${gbp(r.value)}</td><td class="n">${r.pct}%</td><td class="n">${gbp(r.done)}</td></tr>`).join('')}
  <tr class="tot"><th></th><th>Value of work done</th><th class="n">${gbp(A.total)}</th><th class="n">${Math.round(A.donePct)}%</th><th class="n">${gbp(gross)}</th></tr></tbody></table>
  <table class="wt keep" id="valsum"><tbody><tr><td>Value of work done</td><td class="n">${gbp(gross)}</td></tr><tr><td>Less retention ${retPct}%</td><td class="n">−${gbp(ret)}</td></tr><tr><td>Less paid to date</td><td class="n">−${gbp(A.paid)}</td></tr>
  <tr class="tot"><th>${due >= 0 ? 'Due on this valuation' : 'Paid ahead of the work'}</th><th class="n">${gbp(Math.abs(due))}</th></tr></tbody></table>
  ${due < 0 ? `<p class="small" id="valahead"><b>Nothing is due:</b> ${gbp(-due)} has been paid ahead of the work valued here. Hold further payments until the work catches up.</p>` : ''}
  <p class="small">Each line's price is the builder's own line price where they gave one; otherwise it is our estimate for that line scaled to their price. Per cent complete was judged on site on the date above. Agreed extras are valued when done and are not in this table.</p>
  <div class="sigs"><div class="sigl"><span>Valued by</span></div><div class="sigl"><span>Builder</span></div></div>
  <footer class="pfoot">${footWho(prefs)}Interim valuation · ${esc(P.p.address)}</footer></article>`;
  document.getElementById('doprint').onclick = () => { printPage(`${P.p.address} - Interim valuation ${today()}`); };
}
async function renderSnagsPrint(P, prefs) {
  const snags = (await db.byProp('snags', P.p.id)).sort((a, b) => (a.rag + a.created).localeCompare(b.rag + b.created)).filter(s => s.status !== 'signed');
  const order = { r: 0, a: 1, g: 2 }, nOpen = snags.filter(s => s.status !== 'fixed').length; snags.sort((a, b) => order[a.rag] - order[b.rag]);
  const room = id => P.rooms.find(r => r.id === id)?.name || 'General';
  const builder = (P.p.builders || []).find(b => b.id === P.p.contractor), c = P.p.contract || {};
  const ret = builder ? Math.round(contractSum(P) * num(c.retentionPct ?? 5) / 100) : 0, retPaid = c.retPayId && (P.p.payments || []).some(x => x.id === c.retPayId);
  $app.innerHTML = `<div class="noprint printbar"><a class="btn small" href="#/p/${P.p.id}/snags">${ic('chevron-left', 's')} Back</a><button class="btn primary small" id="doprint">${ic('download', 's')} Save PDF</button></div>
  <article class="print sowr"><header class="phead">${brandHtml(prefs)}<h1>Snagging list</h1><p class="addr">${esc(P.p.address)}${P.p.postcode ? ', ' + esc(P.p.postcode) : ''}</p><p>${dmy(new Date().toISOString())} · ${nOpen} open item${nOpen === 1 ? '' : 's'}${snags.length > nOpen ? `, ${snags.length - nOpen} fixed and waiting to be checked` : ''}</p>${builder ? `<p><b>Issued to:</b> ${esc(builder.name || 'Builder')}</p>` : ''}</header>
  <table class="wt snagt"><thead><tr><th>#</th><th>Priority</th><th>Room</th><th>Item</th><th>Trade</th><th>Status</th><th>Target date</th><th>Done / initials</th><th>Photo</th></tr></thead><tbody>
  ${snags.map((s, i) => { const ph = P.photos.find(p => p.id === s.photoId); return `<tr><td>${i + 1}</td><td><span class="chip ${s.rag === 'r' ? 'essential' : s.rag === 'a' ? 'recommended' : 'optional'}">${{ r: 'Must fix', a: 'Fix soon', g: 'Cosmetic' }[s.rag]}</span></td><td>${esc(room(s.roomId))}</td><td>${esc(s.desc)}</td><td class="nw">${esc(s.trade || '')}</td><td>${s.status === 'fixed' ? 'Fixed, to check' : 'Open'}</td><td class="nw">${s.due ? dmy(s.due) : ''}</td><td class="sign"></td><td>${ph ? `<img class="snagimg" ${hi(ph)}>` : ''}${(af => af ? `<br><small>After</small><br><img class="snagimg" ${hi(af)}>` : '')(P.photos.find(p => p.id === s.afterId))}</td></tr>`; }).join('')}</tbody></table>
  ${ret && !retPaid ? `<p class="small" style="margin-top:12px">Retention of ${gbp(ret)} is ${retWhen(c)}.</p>` : ''}
  <footer class="pfoot">${footWho(prefs)}Please confirm each item when complete</footer></article>`;
  document.getElementById('doprint').onclick = () => { printPage(`${P.p.address} - Snagging list`); };
}

// ---------- demo property ----------
function demoImage(room, prompt, o = {}) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 900; const g = c.getContext('2d');
  const poly = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); };
  const wall = o.wall || '#d9cfbf', shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const r = Math.min(255, (n >> 16) * f), gg = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f); return `rgb(${r | 0},${gg | 0},${b | 0})`; };
  poly([[0, 0], [1200, 0], [900, 200], [300, 200]], o.ceiling || '#efece6');
  poly([[0, 0], [300, 200], [300, 620], [0, 900]], shade(wall, 0.85));
  poly([[1200, 0], [900, 200], [900, 620], [1200, 900]], shade(wall, 0.92));
  poly([[300, 200], [900, 200], [900, 620], [300, 620]], wall);
  poly([[0, 900], [300, 620], [900, 620], [1200, 900]], o.floor || '#8a6f52');
  if (o.window !== false) { g.fillStyle = '#ffffff'; g.fillRect(470, 270, 260, 210); g.fillStyle = o.after ? '#bfe3ff' : '#a9c4d6'; g.fillRect(482, 282, 236, 186); g.fillStyle = '#ffffff'; g.fillRect(596, 282, 8, 186); }
  if (o.units) { g.fillStyle = o.after ? '#2f4d6e' : '#b89b6e'; g.fillRect(300, 520, 600, 100); g.fillStyle = '#e8e2d6'; g.fillRect(300, 505, 600, 18); }
  if (o.bath) { g.fillStyle = '#f7f7f7'; g.fillRect(320, 540, 380, 80); g.fillStyle = '#e4e4e4'; g.fillRect(760, 520, 70, 100); }
  if (o.damp) { const grd = g.createRadialGradient(150, 760, 10, 150, 760, 170); grd.addColorStop(0, 'rgba(110,80,40,.75)'); grd.addColorStop(1, 'rgba(110,80,40,0)'); g.fillStyle = grd; g.fillRect(0, 560, 330, 340); }
  if (o.crack) { g.strokeStyle = '#6b5a45'; g.lineWidth = 4; g.beginPath(); g.moveTo(860, 220); g.lineTo(830, 300); g.lineTo(850, 360); g.lineTo(820, 440); g.stroke(); }
  if (o.boiler) { g.fillStyle = '#f2f2f2'; g.fillRect(760, 260, 110, 170); g.fillStyle = '#ccc'; g.fillRect(790, 430, 8, 60); }
  if (o.fusebox) { g.fillStyle = '#3d3d3d'; g.fillRect(520, 300, 160, 110); g.fillStyle = '#eee'; for (let i = 0; i < 6; i++) g.fillRect(532 + i * 24, 330, 16, 50); }
  g.fillStyle = 'rgba(15,46,42,.88)'; g.fillRect(0, 820, 1200, 80);
  g.fillStyle = '#fff'; g.font = '600 34px -apple-system, Helvetica, sans-serif'; g.fillText(`DEMO PHOTO · ${room} · ${prompt}${o.after ? ' · AFTER' : ''}`, 28, 872);
  return c;
}
async function addDemoPhoto(pid, roomId, stage, prompt, room, o, extra = {}) {
  const c = demoImage(room, prompt, o);
  const blob = await toBlob(c, 0.8), thumb = await toBlob(scaled(c, 360), 0.7);
  const id = uid();
  await db.put('photos', { id, propertyId: pid, roomId, stage, prompt, caption: '', created: new Date().toISOString(), blob, thumb, ...extra });
  return id;
}
let demoBusy = false;
async function loadDemo() {
  if (demoBusy) throw new Error('already building');
  demoBusy = true;
  const pid = uid();
  try { await db.put('properties', { id: pid, demo: true, created: new Date().toISOString(), address: 'DEMO 23 Example Street', status: 'bought', checks: {}, compliance: {} }); return await buildDemo(pid); }
  catch (e) { for (const s of ['rooms', 'photos', 'utilities', 'works', 'snags']) for (const x of await db.byProp(s, pid).catch(() => [])) await db.del(s, x.id).catch(() => {}); await db.del('properties', pid).catch(() => {}); throw e; }
  finally { demoBusy = false; }
}
async function buildDemo(pid) {
  const rates = await getRates();
  const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return ymd(x); };
  const p = { id: pid, demo: true, created: new Date().toISOString(), address: 'DEMO 23 Example Street', postcode: 'L13 0XX', status: 'bought', price: 92000, budget: 40000,
    viewDate: d(-60), completion: d(-10), worksStart: d(-7), agent: 'Demo Estates', notes: 'Demo property to show how the app works. Delete it from ✎ when done.',
    quickNotes: 'Vacant 2 years. Neighbours at 21 helpful. Strong smell of damp in rear reception.', checks: {}, compliance: {} };
  const ROOMS = [
    ['Front reception', 'living', 'Ground', 3.6, 3.4, 2.6, 0, 0, { damp: false }],
    ['Hall', 'hall', 'Ground', 1.0, 3.4, 2.6, 3.6, 0, { window: false, floor: '#6d5a45' }],
    ['Rear reception', 'living', 'Ground', 3.6, 3.6, 2.6, 0, 3.4, { damp: true }],
    ['Kitchen', 'kitchen', 'Ground', 2.6, 3.0, 2.5, 0, 7.0, { units: true, boiler: true, floor: '#9a9a9a' }],
    ['Bedroom 1', 'bedroom', 'First', 4.6, 3.4, 2.5, 0, 0, { crack: true }],
    ['Landing', 'landing', 'First', 1.2, 2.0, 2.5, 3.4, 3.4, { window: false }],
    ['Bedroom 2', 'bedroom', 'First', 3.4, 3.6, 2.5, 0, 3.4, {}],
    ['Bathroom', 'bathroom', 'First', 2.6, 2.4, 2.4, 0, 7.0, { bath: true, wall: '#e6e6e0', floor: '#b5b5b5' }],
    ['Exterior and yard', 'external', 'External', '', '', '', null, null, { wall: '#b0583c', floor: '#7d7d7d', window: true }],
  ];
  const notes = { 'Rear reception': 'Rising damp to chimney breast, tide marks to 1 m. Artex ceiling.', 'Kitchen': 'Dated units, Worcester combi approx 2012, no extractor.', 'Bedroom 1': 'Hairline crack above window, probably settlement. Single glazed.', 'Bathroom': 'Avocado suite, mould on ceiling, no extractor.' };
  const P = { p, rooms: [], works: [] };
  let order = 0;
  for (const [name, type, floor, L, W, H, px, py, look] of ROOMS) {
    const r = { id: uid(), propertyId: pid, name, type, floor, length: L, width: W, height: H || 2.4, hOk: !!H, order: order++, notes: notes[name] || '', ...(px != null ? { px, py } : {}) };
    await db.put('rooms', r); P.rooms.push(r);
    for (const pr of ROOM_TYPES[type].prompts) await addDemoPhoto(pid, r.id, 'viewing', pr, name, look);
    if (name === 'Front reception' || name === 'Kitchen') for (const pr of ROOM_TYPES[type].prompts.slice(0, 3)) await addDemoPhoto(pid, r.id, 'after', pr, name, { ...look, after: true, wall: '#eeeae4', floor: name === 'Kitchen' ? '#c9c3b8' : '#9c8f80', damp: false });
  }
  const R = n => P.rooms.find(r => r.name === n);
  for (const k of HOUSE_STD) await addWork(P, k, null, rates);
  P.works = await db.byProp('works', pid);
  for (const r of P.rooms) { await addStandardPack(P, r, rates); }
  await addWork(P, 'damp', R('Rear reception').id, rates, { qty: 1 }); await addWork(P, 'hackoff', R('Rear reception').id, rates);
  P.works = await db.byProp('works', pid);
  for (const w of P.works) { if (['eicr', 'gsc', 'epc'].includes(w.key)) { w.priority = 'essential'; } if (w.key === 'carpet' && w.roomId === R('Bedroom 2').id) w.priority = 'optional'; if (['strip', 'clear', 'skip'].includes(w.key)) w.status = 'done'; if (['rewire', 'boiler'].includes(w.key)) w.status = 'quoted'; await db.put('works', w); }
  const est = id => P.works.filter(w => (w.roomId || 'house') === id).reduce((t, w) => t + lineCost(w, P.rooms.find(r => r.id === w.roomId)), 0);
  const secs = ['house', ...P.rooms.filter(r => P.works.some(w => w.roomId === r.id)).map(r => r.id)];
  const bA = { id: uid(), name: 'Demo Builder A', contact: '0151 000 0000', lump: 36500, weeks: 10, quote: {}, notes: 'Lump sum, excludes kitchen appliances. Not VAT registered.' };
  const bB = { id: uid(), name: 'Demo Builder B', contact: 'builderb@example.com', weeks: 8, quote: Object.fromEntries(secs.map((id, i) => [id, Math.round(est(id) * (0.95 + (i % 3) * 0.1) / 10) * 10])), notes: 'Priced per room. Includes skips.' };
  p.builders = [bA, bB]; p.contractor = bA.id; p.payments = [{ id: uid(), date: d(-7), amount: 3000, desc: 'Deposit on start', builderId: bA.id }];
  p.deal = { reservation: 0, pack: 0, gdv: 150000, rent: 950, running: 8 };
  const ck = { 'Damp and timber|Rising damp tide marks': { s: 'issue', note: 'Rear reception chimney breast, about 1 m' }, 'Services|Consumer unit type (RCD? old fuse wire?)': { s: 'issue', note: 'Old rewireable fuse box, no RCD' }, 'Windows and doors|Window condition (uPVC / timber / single glazed)': { s: 'issue', note: 'Front bedroom single glazed' }, 'Structure|Roof line straight, no missing slates': { s: 'ok' }, 'Structure|Chimney stack and flashing sound': { s: 'ok' }, 'Lettability|Bedroom sizes OK': { s: 'ok' }, 'Legal and other|Selective licence area': { s: 'ok', note: 'Yes, licence needed' } };
  p.checks = ck; p.compliance = { ins: { s: 'done', date: d(-10) } }; // bought ten days ago (v55): a future completion on a Bought house trips the date warning
  await db.put('properties', p);
  const U = (type, roomName, location, more = {}) => db.put('utilities', { id: pid + ':' + type, propertyId: pid, type, roomId: R(roomName)?.id || '', location, ...more });
  await U('stopcock', 'Kitchen', 'Under the sink, behind the panel');
  await U('gasmeter', 'Hall', 'Under the stairs', { serial: 'G4A 123456', reading: '04512', readingDate: d(-10) });
  await U('elecmeter', 'Hall', 'Cupboard above front door', { serial: 'E10K 998877', reading: '33120', readingDate: d(-10) });
  await U('cu', 'Hall', 'Cupboard above front door', { notes: 'Old rewireable fuses, no RCD' });
  await U('boiler', 'Kitchen', 'Wall cupboard left of window', { model: 'Worcester Greenstar 24i', age: '2012' });
  await U('loft', 'Landing', 'Hatch above landing');
  await U('extstop', 'Exterior and yard', 'Pavement outside front door');
  const boilerPh = await addDemoPhoto(pid, R('Kitchen').id, 'utility', 'Boiler', 'Kitchen', { boiler: true, window: false }, { utilityId: 'boiler' });
  await addDemoPhoto(pid, R('Hall').id, 'utility', 'Consumer unit / fuse board', 'Hall', { fusebox: true, window: false }, { utilityId: 'cu' });
  const sn = async (desc, roomName, rag, trade, status, look) => { const s = { id: uid(), propertyId: pid, desc, roomId: R(roomName)?.id || null, rag, trade, status, created: new Date().toISOString() };
    if (look) s.photoId = await addDemoPhoto(pid, s.roomId, 'during', 'Snag', roomName, look, { snagId: s.id }); await db.put('snags', s); };
  await sn('Plaster blown on chimney breast after damp course', 'Rear reception', 'r', 'Plasterer', 'open', { damp: true });
  await sn('Extractor fan not connected to light switch', 'Bathroom', 'a', 'Electrician', 'fixed', { bath: true });
  await sn('Paint missed behind door', 'Bedroom 2', 'g', 'Decorator', 'open');
  void boilerPh;
  return pid;
}

// ---------- 3D view ----------
const LEVEL = { Basement: -1, Ground: 0, First: 1, Second: 2 };
let v3 = null, v3token = 0;
function disposeObj(o) {
  o.traverse(x => {
    x.geometry?.dispose?.();
    for (const m of [].concat(x.material || [])) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose?.(); }
  });
}
function dispose3d() {
  v3token++;
  if (!v3) return;
  const s = v3; v3 = null;
  s.alive = false; cancelAnimationFrame(s.raf); removeEventListener('resize', s.onResize);
  try { s.controls?.dispose(); } catch {}
  try { disposeObj(s.scene); } catch {}
  for (const t of s.texCache?.values() || []) t.dispose();
  for (const u of s.urls || []) URL.revokeObjectURL(u);
  try { s.renderer.dispose(); s.renderer.forceContextLoss(); s.renderer.domElement.remove(); } catch {}
}
async function render3d(P, scanId) {
  const my = v3token;
  $app.innerHTML = `<div class="v3d"><header class="top"><a class="back" href="#/p/${P.p.id}/plan" aria-label="Back">${ic('chevron-left', 'l')}</a><h1>${scanId ? '3D scan' : '3D view'}<small>${esc(P.p.address)}</small></h1></header>
    <div id="v3c"></div>
    ${scanId ? `<div class="v3bar" id="v3scanbar" hidden><div class="seg" id="v3st" role="group" aria-label="Storeys shown"></div>
    <label class="v3cut">Cut-away <input type="range" id="v3cut" min="0" max="100" value="100" aria-label="Cut-away height"></label>
    <div class="btnrow"><button class="btn small" id="v3meas">${ic('ruler')} Measure</button></div></div>` : `<div class="v3bar"><div class="seg" id="v3f" role="group" aria-label="Floors shown"><button data-f="all" class="on" aria-pressed="true">All</button>${FLOORS.filter(f => f !== 'External' && P.rooms.some(r => r.floor === f && dims(r).has)).map(f => `<button data-f="${f}">${f}</button>`).join('')}</div>
    <div class="btnrow"><button class="btn small" id="v3walls">Walls: low</button><button class="btn small" id="v3ph">Photos: on</button><button class="btn small" id="v3x">Stack floors</button></div></div>`}
    <div id="v3sheet" class="v3sheet" hidden></div><p id="v3msg" class="v3msg">Loading 3D…</p></div>`;
  let T;
  try { T = await import('./vendor/three-bundle.js'); } catch (e) { const m = document.getElementById('v3msg'); if (m) m.textContent = 'Could not load the 3D engine. Open the app once with signal so it can be saved for offline use.'; return; }
  const host = document.getElementById('v3c');
  if (my !== v3token || !host || !host.isConnected) return;
  const msg = t => { const m = document.getElementById('v3msg'); if (m) { m.textContent = t || ''; m.hidden = !t; } };
  const W = () => host.clientWidth, H = () => host.clientHeight;
  const renderer = new T.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(W(), H()); host.appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); S.alive = false; msg('This model is too big for this phone to show. Its sizes and the scan itself are still saved.'); });
  const scene = new T.Scene(); scene.background = new T.Color('#eef4f1');
  const camera = new T.PerspectiveCamera(45, W() / H(), 0.1, 500);
  const controls = new T.OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.49;
  scene.add(new T.HemisphereLight(0xffffff, 0x8899aa, 1.6)); const sun = new T.DirectionalLight(0xffffff, 1.4); sun.position.set(8, 15, 6); scene.add(sun);
  const box = new T.Box3();
  const S = v3 = { alive: true, raf: 0, renderer, scene, controls, texCache: new Map(), urls: [], onResize: null };
  const loop = () => { if (!S.alive) return; controls.update(); renderer.render(scene, camera); S.raf = requestAnimationFrame(loop); };
  const fit = () => { const s = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3()); const r = Math.max(s.x, s.z, 4); camera.position.set(c.x + r * 0.9, c.y + r * 1.1, c.z + r * 1.3); controls.target.copy(c); controls.update(); };
  S.onResize = () => { if (!S.alive || !W() || !H()) return; camera.aspect = W() / H(); camera.updateProjectionMatrix(); renderer.setSize(W(), H()); };
  addEventListener('resize', S.onResize);
  if (scanId) {
    const sc = await db.get('scans', scanId).catch(() => null);
    if (!S.alive) return;
    if (!sc?.blob) { msg('This scan is no longer on this phone.'); return; }
    let why = null; const gltf = await loadScanGltf(T, sc, { lean: true }).catch(e => { why = e; return null; });
    if (!S.alive) { if (gltf) disposeObj(gltf.scene); return; }
    if (!gltf) { msg(scanErr(why)); return; }
    // show the photos as they are: scan textures are lit already, and a missing metalness value would make them black
    gltf.scene.traverse(o => { if (!o.isMesh) return; const ms = [].concat(o.material).map(m => { if (!m?.map) return m; const b = new T.MeshBasicMaterial({ map: m.map, side: T.DoubleSide }); m.dispose(); return b; }); o.material = Array.isArray(o.material) ? ms : ms[0]; });
    await fitTextures(T, gltf.scene);
    if (!S.alive) { disposeObj(gltf.scene); return; }
    scene.add(gltf.scene); box.setFromObject(gltf.scene); fit(); msg(''); loop();
    scanTools(T, { scene, camera, renderer, controls, root: gltf.scene, alive: () => S.alive, floor: sc.floor });
    return;
  }
  const COL = { kitchen: '#f6e2b3', bathroom: '#cfe6f7', bedroom: '#dcd0f3', hall: '#e4e4e4', landing: '#e4e4e4', living: '#c9eedd', utility: '#e4e4e4', other: '#e4e4e4' };
  const rooms = P.rooms.filter(r => r.floor !== 'External' && dims(r).has);
  if (!rooms.length) { msg('Measure some rooms first: the 3D view is built from room sizes and the floor plan.'); return; }
  // lay out rooms that have no plan position yet, for this view only (nothing is saved)
  for (const r of rooms) if (!onPlan(r.px) || !onPlan(r.py)) r.px = r.py = null;
  for (const f of FLOORS) { if (f === 'External') continue; const unplaced = rooms.filter(r => r.floor === f && r.px == null); let x = Math.max(0, ...rooms.filter(r => r.floor === f && r.px != null).map(r => r.px + (dims(r).L || Math.sqrt(dims(r).floor)))) + (unplaced.length ? 0.5 : 0); for (const r of unplaced) { r.px = x; r.py = 0; x += (dims(r).L || Math.sqrt(dims(r).floor)) + 0.3; } }
  let wallMode = 'low', showPh = true, spread = 2.5, only = 'all';
  const groups = []; const pickables = [];
  const loader = new T.TextureLoader();
  const cached = (k, make) => { if (!S.texCache.has(k)) S.texCache.set(k, make()); return S.texCache.get(k); };
  const label = (text, sub) => { const tex = cached('l:' + text + sub, () => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = 'rgba(15,46,42,.85)'; g.beginPath(); g.roundRect(0, 0, 512, 160, 30); g.fill(); g.fillStyle = '#fff'; g.font = '700 54px -apple-system, sans-serif'; g.textAlign = 'center'; g.fillText(text.slice(0, 18), 256, 70); g.font = '40px -apple-system, sans-serif'; g.fillText(sub, 256, 128); return new T.CanvasTexture(c); }); const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false })); s.scale.set(1.6, 0.5, 1); s.renderOrder = 10; return s; };
  const build = () => {
    // textures are cached and freed on exit; geometries and materials are freed here
    groups.forEach(g => { scene.remove(g); g.traverse(x => { x.geometry?.dispose(); for (const m of [].concat(x.material || [])) m.dispose(); }); }); groups.length = 0; pickables.length = 0; box.makeEmpty();
    for (const r of rooms) {
      if (only !== 'all' && r.floor !== only) continue;
      const d = dims(r), lvl = LEVEL[r.floor] ?? 0, y0 = lvl * (2.9 + spread);
      const L = d.L || Math.sqrt(d.floor), Wd = d.W || Math.sqrt(d.floor), h = wallMode === 'low' ? 1.0 : d.H;
      const g = new T.Group(); g.position.set(r.px, y0, r.py);
      const S = scanOf(r), outline = S && Array.isArray(S.shape) && S.shape.length >= 3 && S.shape.every(q => isFinite(+q[0]) && isFinite(+q[1])) ? S.shape.map(q => [+q[0], +q[1]]) : null;
      const fm = new T.MeshStandardMaterial({ color: COL[r.type] || '#e4e4e4' });
      let floor;
      if (outline) { const sh = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, -y))); floor = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), fm); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.04; }
      else { floor = new T.Mesh(new T.BoxGeometry(L, 0.08, Wd), fm); floor.position.set(L / 2, 0, Wd / 2); }
      floor.userData.room = r; g.add(floor); pickables.push(floor);
      const wm = new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: wallMode === 'low' ? 0.95 : 0.55 });
      if (S) for (const m of scanWalls(T, S, outline || [[0, 0], [L, 0], [L, Wd], [0, Wd]], h, d.H, wm)) g.add(m);
      else for (const [w, dd, x, z] of [[L, 0.08, L / 2, 0], [L, 0.08, L / 2, Wd], [0.08, Wd, 0, Wd / 2], [0.08, Wd, L, Wd / 2]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, dd), wm); m.position.set(x, h / 2, z); g.add(m); }
      const lb = label(r.name, `${f1(d.floor)} m²`); lb.position.set(L / 2, h + 0.5, Wd / 2); g.add(lb);
      const ph = P.photos.filter(p => p.roomId === r.id && p.stage !== 'utility' && p.stage !== 'receipt').slice(-1)[0];
      if (showPh && ph?.thumb instanceof Blob) { const url = photoUrl(ph); if (url) { const tex = cached('p:' + ph.id, () => { const t = loader.load(url); t.colorSpace = T.SRGBColorSpace; return t; }); const pl = new T.Mesh(new T.PlaneGeometry(Math.min(L, Wd) * 0.7, Math.min(L, Wd) * 0.525), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide })); pl.rotation.x = -Math.PI / 2; pl.position.set(L / 2, 0.06, Wd / 2); pl.userData.room = r; g.add(pl); pickables.push(pl); } }
      scene.add(g); groups.push(g); box.expandByObject(g);
    }
  };
  build(); fit(); msg(''); loop();
  const sheet = document.getElementById('v3sheet');
  const ray = new T.Raycaster(), v = new T.Vector2(); let down;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const b = renderer.domElement.getBoundingClientRect(); v.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
    ray.setFromCamera(v, camera); const hit = ray.intersectObjects(pickables)[0]; if (!hit) { sheet.hidden = true; return; }
    const r = hit.object.userData.room, d = dims(r), ps = P.photos.filter(p => p.roomId === r.id);
    sheet.innerHTML = `<div class="v3sh"><b>${esc(r.name)}</b> <span class="muted">${sizeTxt(d)} · ${ps.length} photos</span><button class="x" id="v3close" aria-label="Close">${ic('x')}</button></div>
      <div class="thumbs">${ps.slice(-8).map(p => `<img src="${photoUrl(p)}" data-view="${p.id}">`).join('')}</div><a class="btn small primary" href="#/p/${P.p.id}/r/${r.id}">Open room</a>`;
    sheet.hidden = false; bindViewer(P); document.getElementById('v3close').onclick = () => { sheet.hidden = true; };
  });
  document.querySelectorAll('#v3f [data-f]').forEach(b => b.onclick = () => { only = b.dataset.f; document.querySelectorAll('#v3f button').forEach(x => x.classList.toggle('on', x === b)); build(); fit(); });
  document.getElementById('v3walls').onclick = e => { wallMode = wallMode === 'low' ? 'full' : 'low'; e.target.textContent = `Walls: ${wallMode}`; build(); };
  document.getElementById('v3ph').onclick = e => { showPh = !showPh; e.target.textContent = `Photos: ${showPh ? 'on' : 'off'}`; build(); };
  document.getElementById('v3x').onclick = e => { spread = spread ? 0 : 2.5; e.target.textContent = spread ? 'Stack floors' : 'Spread floors'; build(); fit(); };
}

// Scan viewer tools: a button per storey, a cut-away height to look inside, and tap-to-measure.
function scanTools(T, { scene, camera, renderer, controls, root, alive, floor }) {
  const bar = document.getElementById('v3scanbar'); if (!bar) return;
  const storeys = []; root.traverse(o => { if (isStoreyNode(o)) storeys.push(o); });
  const top = storeys.filter(o => !storeys.some(p => p !== o && p.getObjectById(o.id))).map(o => ({ o, b: new T.Box3().setFromObject(o) })).sort((p, q) => p.b.min.y - q.b.min.y);
  const all = new T.Box3().setFromObject(root), plane = new T.Plane(new T.Vector3(0, -1, 0), all.max.y + 1);
  renderer.clippingPlanes = [plane];
  const cut = document.getElementById('v3cut'); let lo = all.min.y, hi = all.max.y;
  const setCut = () => { plane.constant = lo + (hi - lo) * cut.value / 100 + (cut.value >= 100 ? 1 : 0); };
  // one storey: cut just under its ceiling so you look down into the rooms
  // frame what's shown, a little high on the screen so the bar below doesn't cover it
  const frame = b => { const sz = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), r = Math.max(sz.x, sz.z, 3); camera.position.set(c.x + r * .85, c.y + r * 1.4, c.z + r * 1.15); controls.target.set(c.x, c.y - r * .25, c.z); controls.update(); };
  const show = i => { top.forEach((t, k) => { t.o.visible = i < 0 || k === i; }); const b = i < 0 ? all : top[i].b; lo = b.min.y; hi = b.max.y; frame(b);
    cut.value = i < 0 ? 100 : Math.round(Math.min(100, Math.max(0, (Math.min(hi - .35, lo + 1.7) - lo) / Math.max(.01, hi - lo) * 100))); setCut();
    document.querySelectorAll('#v3st button').forEach((x, k) => x.classList.toggle('on', k === i + 1)); };
  const seg = document.getElementById('v3st');
  if (top.length >= 2) { seg.innerHTML = `<button class="on">All</button>${top.map((_, k) => { const i = Math.max(0, STOREYS.indexOf(floor || 'Ground')) + k; return `<button>${esc(STOREYS[i] || `Floor ${i}`)}</button>`; }).join('')}`; seg.querySelectorAll('button').forEach((x, k) => x.onclick = () => show(k - 1)); }
  else seg.remove();
  cut.oninput = setCut; bar.hidden = false; frame(all);
  // measuring: tap one point, then another; the distance shows between them
  const mb = document.getElementById('v3meas'), sheet = document.getElementById('v3sheet'), ray = new T.Raycaster(), v = new T.Vector2();
  let on = false, pts = [], marks = [], down = null;
  const clear = () => { for (const m of marks) { scene.remove(m); m.geometry?.dispose(); m.material?.dispose(); } marks = []; pts = []; };
  const dot = p => { const m = new T.Mesh(new T.SphereGeometry(.03, 12, 8), new T.MeshBasicMaterial({ color: '#f59e0b', depthTest: false })); m.renderOrder = 20; m.position.copy(p); scene.add(m); marks.push(m); };
  const say = t => { sheet.innerHTML = `<div class="v3sh"><b>${t}</b><button class="x" id="v3close" aria-label="Close">${ic('x')}</button></div>`; sheet.hidden = false; document.getElementById('v3close').onclick = () => { sheet.hidden = true; }; };
  mb.onclick = () => { on = !on; mb.classList.toggle('primary', on); clear(); if (on) say('Tap the first point'); else sheet.hidden = true; };
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!on || !alive() || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const r = renderer.domElement.getBoundingClientRect(); v.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(v, camera);
    const shown = o => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };
    const hit = ray.intersectObject(root, true).find(h => h.point.y <= plane.constant + 1e-6 && shown(h.object));
    if (!hit) return;
    if (pts.length === 2) clear();
    pts.push(hit.point.clone()); dot(hit.point);
    if (pts.length === 1) { say('Tap the second point'); return; }
    const g = new T.BufferGeometry().setFromPoints(pts), l = new T.Line(g, new T.LineBasicMaterial({ color: '#f59e0b', depthTest: false })); l.renderOrder = 20; scene.add(l); marks.push(l);
    const d = pts[0].distanceTo(pts[1]), dh = Math.abs(pts[0].y - pts[1].y);
    say(`${d.toFixed(2)} m <span class="muted">(${Math.round(d * 1000)} mm${dh > .05 && d - dh > .05 ? `, ${dh.toFixed(2)} m of it up or down` : ''})</span>`);
  });
}

// Walls of a scanned room for the 3D view, following its outline, with gaps for doors and windows.
// h is how high the walls are drawn (1 m in low mode), H the room's real height.
function scanWalls(T, S, outline, h, H, wm) {
  const out = [], ok = a => Array.isArray(a) ? a.filter(q => Array.isArray(q) && q.length === 4 && q.every(v => isFinite(+v))).map(q => q.map(Number)) : [];
  const ops = [...ok(S.doors).map((q, i) => ({ q, door: true, top: +(S.dsz?.[i]?.[1]) || 2.0, sill: 0 })),
    ...ok(S.windows).map((q, i) => { const z = S.wsz?.[i] || []; const sill = isFinite(+z[2]) ? +z[2] : .9; return { q, door: false, sill, top: sill + (+z[1] || 1.2) }; })];
  const piece = (x1, z1, x2, z2, b, t) => { t = Math.min(t, h); if (t - b < .02) return; const len = Math.hypot(x2 - x1, z2 - z1); if (len < .02) return;
    const m = new T.Mesh(new T.BoxGeometry(len, t - b, 0.08), wm); m.position.set((x1 + x2) / 2, (b + t) / 2, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); out.push(m); };
  for (let i = 0; i < outline.length; i++) {
    const [x1, z1] = outline[i], [x2, z2] = outline[(i + 1) % outline.length], len = Math.hypot(x2 - x1, z2 - z1); if (len < .05) continue;
    const ux = (x2 - x1) / len, uz = (z2 - z1) / len, along = (x, z) => (x - x1) * ux + (z - z1) * uz, off = (x, z) => Math.abs(-(x - x1) * uz + (z - z1) * ux);
    // openings that sit on this edge, as spans along it
    const spans = ops.filter(o => off(o.q[0], o.q[1]) < .2 && off(o.q[2], o.q[3]) < .2).map(o => { const a = along(o.q[0], o.q[1]), b = along(o.q[2], o.q[3]); return { ...o, a: Math.max(0, Math.min(a, b)), b: Math.min(len, Math.max(a, b)) }; }).filter(o => o.b - o.a > .05).sort((p, q) => p.a - q.a);
    const at = t => [x1 + ux * t, z1 + uz * t];
    let pos = 0;
    for (const o of spans) {
      if (o.a > pos) piece(...at(pos), ...at(o.a), 0, h);
      if (!o.door) piece(...at(o.a), ...at(o.b), 0, o.sill);
      piece(...at(o.a), ...at(o.b), Math.min(o.top, H), H);
      pos = Math.max(pos, o.b);
    }
    if (pos < len) piece(...at(pos), ...at(len), 0, h);
  }
  return out;
}

// ---------- LiDAR scans and scan files ----------
const scanUrls = new Map();
const scanUrl = s => { if (!scanUrls.has(s.id)) scanUrls.set(s.id, URL.createObjectURL(s.blob)); return scanUrls.get(s.id); };
const isUsdz = s => /\.usdz$/i.test(s.name);
const floorTxt = f => /floor/i.test(f) || f === 'Basement' ? f.toLowerCase() : `${f.toLowerCase()} floor`;
// What a saved scan is and what it holds. A room's size is shown on the newest scan it came from, while it is still the scan's
function scanCard(P, s, newest) {
  const rooms = [...new Set([...(s.links || []), s.roomId].filter(Boolean))].map(id => P.rooms.find(r => r.id === id)).filter(Boolean), n = rooms.length;
  const fls = [...new Set(rooms.map(r => r.floor).filter(Boolean))], fl = fls.length > 1 ? `, ${fls.length} floors` : fls[0] || s.floor ? `, ${floorTxt(fls[0] || s.floor)}` : '';
  const title = s.capture ? `3D model${fl}` : s.roomplan ? `${s.roomplan.house ? 'House' : 'Room'} scan${fl}` : s.name.replace(/\.[a-z0-9]+$/i, '');
  const size = r => { const d = dims(r); return newest[r.id] === s.id && r.sizeSrc === 'scan' && d.lw ? `<span>${f2(d.L)} × ${f2(d.W)} m</span>` : ''; };
  const holds = n ? rooms.slice(0, 6).map(r => `<li><span>${esc(r.name)}</span>${size(r)}</li>`).join('') + (n > 6 ? `<li>and ${n - 6} more</li>` : '') : `<li>${isUsdz(s) && !s.roomplan ? 'To look at only. Export it as GLB to read its sizes' : 'No room sizes used from it yet'}</li>`;
  return `<div class="card scan"><b>${esc(title)}</b><small class="muted">${dmy(s.created)}${n ? ` · ${n} room${n === 1 ? '' : 's'} read` : ''}</small><ul>${holds}</ul>
    <div class="btnrow">${s.nativePath && RoomScan() ? `<button class="btn small primary" data-scprev="${s.id}">View in 3D</button>` : isUsdz(s) ? `<a class="btn small primary" rel="ar" href="${scanUrl(s)}"><img src="icon-192.png" alt="" style="width:1px;height:1px">View in AR</a>` : `<a class="btn small primary" href="#/p/${P.p.id}/scan/${s.id}">View in 3D</a><button class="btn small" data-sclink="${s.id}">${ic('refresh-cw')} ${s.capture && !n ? 'Read sizes from this model' : 'Link again'}</button>${n === 1 || (!n && !s.capture) ? `<button class="btn small" data-scread="${s.id}">Change room</button>` : ''}`}<button class="btn small danger" data-scdel="${s.id}">Remove</button></div></div>`;
}
async function scansHtml(P, floor) {
  const scans = (await db.byProp('scans', P.p.id)).sort((a, b) => String(a.created).localeCompare(String(b.created))), newest = {};
  for (const s of scans) for (const id of [...(s.links || []), s.roomId]) if (id) newest[id] = s.id;
  const cards = scans.map(s => scanCard(P, s, newest)).join('');
  const poly = `<p class="hint">Have a 3D scan of a room or a whole floor? Save it to Files as <b>GLB</b> (or glTF), then upload it here. You see its sizes next to yours and pick which to use before anything is saved.</p>
    <button class="btn block" id="addscan">${ic('box')} Upload a scan file${floor ? ` for ${esc(floorTxt(floor))}` : ''}</button>`;
  const photos = `<div class="callout i"><b>Scans don't add photos to your rooms.</b> They give you sizes and a 3D model. Room photos are taken separately.${P.rooms.length ? `<a class="btn block" id="scanphotos" href="#/p/${P.p.id}/walk">${ic('camera')} Add photos room by room</a>` : ''}</div>`;
  const keep = '<p class="hint">Scans stay on this phone: they\'re too big to sync. Back up with 3D scans (Settings) to keep a copy.</p>';
  if (!RoomScan()) return `<h3>3D scans</h3>${poly}${photos}${cards}${keep}`;
  const opt = (id, icon, title, text, cls = '') => `<button class="btn block scanopt ${cls}" id="${id}">${ic(icon)}<span><b>${title}</b><small>${text}</small></span></button>`;
  return `<h3>Scan this property</h3>
  ${opt('lidarhouse', 'house', 'Scan the whole house', 'Walk room to room. You get sizes for every room, laid out on the plan. Best for exact sizes.', 'primary')}
  ${opt('lidarscan', 'ruler', 'Scan one room', 'Walk round one room. You get sizes for that room, with its doors and windows.')}
  ${opt('capmodel', 'box', 'Make a 3D model', 'Cover every surface with triangles. You get a photo-real model to look at, and it reads the room sizes it can see. Best for seeing the place.')}
  <p class="hint">${floor ? `Scans start on the ${esc(floorTxt(floor))}, picked above. ` : ''}You check the sizes before anything changes.</p>
  ${photos}
  ${cards ? `<h3>Saved scans</h3>${cards}` : ''}
  <details class="card scanup"><summary>Already have a scan file?</summary>${poly}</details>${keep}`;
}
function bindScans(P, floor) {
  const b = document.getElementById('addscan'); if (!b) return;
  b.onclick = () => uploadScan(P, null, floor);
  const ls = document.getElementById('lidarscan'); if (ls) ls.onclick = () => lidarScan(P, null, floor);
  const lh = document.getElementById('lidarhouse'); if (lh) lh.onclick = () => lidarHouse(P, floor);
  const cm = document.getElementById('capmodel'); if (cm) cm.onclick = () => captureModel(P, floor);
  document.querySelectorAll('[data-scprev]').forEach(x => x.onclick = async () => { const s = await db.get('scans', x.dataset.scprev).catch(() => null); try { await RoomScan()?.preview({ path: s?.nativePath }); } catch (e) { alert(e?.message || e); } });
  const get = id => db.get('scans', id).catch(() => null);
  document.querySelectorAll('[data-scread]').forEach(x => x.onclick = async () => { const s = await get(x.dataset.scread); if (s?.blob) readScanSizes(P, s, s.roomId); });
  document.querySelectorAll('[data-sclink]').forEach(x => x.onclick = async () => { const s = await get(x.dataset.sclink); if (s?.blob) linkScan(P, s, { floor }); });
  document.querySelectorAll('[data-scdel]').forEach(x => x.onclick = async () => { if (await sure({ title: 'Remove this scan?', body: "The room sizes stay. The scan file can't be recovered.", ok: 'Remove scan' })) { const u = scanUrls.get(x.dataset.scdel); if (u) { URL.revokeObjectURL(u); scanUrls.delete(x.dataset.scdel); } await db.del('scans', x.dataset.scdel); render(); } });
}

// Scan files: GLB, a zipped glTF export, or a .gltf with its data built in
const scanHead = async b => new Uint8Array(await b.slice(0, 4).arrayBuffer());
const isGlb = h => h[0] === 0x67 && h[1] === 0x6c && h[2] === 0x54 && h[3] === 0x46, isZip = h => h[0] === 0x50 && h[1] === 0x4b, isJson = h => h[0] === 0x7b;
// a scan from outside can be made to unpack to far more than a phone can hold, so only the parts of a model are unpacked, up to a limit
const SCAN_PART = /\.(glb|gltf|bin|jpe?g|png|webp|ktx2?)$/i, UNZIP_MAX = 500e6, TRI_MAX = 6e6, WORK_MAX = 2e8;
const tooBig = () => new Error('too big');
async function unzipBlob(blob) {
  let total = 0; const unpacked = n => { if ((total += n) > UNZIP_MAX) throw tooBig(); };
  const u8 = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(u8.buffer), files = new Map();
  let eocd = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('not a zip');
  let p = dv.getUint32(eocd + 16, true); const n = dv.getUint16(eocd + 10, true);
  for (let e = 0; e < n && p + 46 <= u8.length; e++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen)); p += 46 + nlen + xlen + clen;
    if (!SCAN_PART.test(name) || /(^|\/)(__MACOSX|\._)/.test(name)) continue;
    const ds = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), data = u8.subarray(ds, ds + csize);
    let out = null;
    if (method === 0) { unpacked(data.length); out = new Blob([data]); }
    else if (method === 8) {
      const rd = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), got = [];
      try { for (let x; !(x = await rd.read()).done;) { unpacked(x.value.length); got.push(x.value); } } catch (e) { rd.cancel().catch(() => {}); throw e; }
      out = new Blob(got);
    }
    if (out) files.set(name.split('/').pop(), out);
  }
  return files;
}
// A .glb with its pictures taken out, for measuring: a model with 100 photos would otherwise decode them all just to read the walls,
// and a phone runs out of memory. Returned as it came if it can't be read this way.
function bareGlb(buf) {
  try {
    const dv = new DataView(buf), n = dv.getUint32(12, true); if (dv.getUint32(16, true) !== 0x4E4F534A) return buf;
    const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n)));
    if (!j.images?.length) return buf;
    delete j.images; delete j.textures; delete j.samplers;
    for (const m of j.materials || []) { for (const k of ['normalTexture', 'occlusionTexture', 'emissiveTexture']) delete m[k]; const pb = m.pbrMetallicRoughness; if (pb) { delete pb.baseColorTexture; delete pb.metallicRoughnessTexture; } }
    let js = new TextEncoder().encode(JSON.stringify(j)); const pad = (4 - js.length % 4) % 4, rest = new Uint8Array(buf, 20 + n);
    const out = new Uint8Array(20 + js.length + pad + rest.length), ov = new DataView(out.buffer);
    out.set(new Uint8Array(buf, 0, 12)); ov.setUint32(8, out.length, true); ov.setUint32(12, js.length + pad, true); ov.setUint32(16, 0x4E4F534A, true);
    out.set(js, 20); out.fill(0x20, 20 + js.length, 20 + js.length + pad); out.set(rest, 20 + js.length + pad);
    return out.buffer;
  } catch { return buf; }
}
const scanBudget = () => (Number(window.PS_SCAN_MB) || (navigator.maxTouchPoints > 0 ? 220 : 900)) * 1048576; // memory for a model's pictures
// Keep a model's pictures within what a phone's 3D view can hold: past the budget every picture is made smaller by the same amount,
// one at a time, before any of them reaches the graphics memory. Without this a big capture closes the app's page.
async function fitTextures(T, root) {
  const maps = new Set(); root.traverse(o => { for (const m of [].concat(o.material || [])) if (m?.map?.image) maps.add(m.map); });
  const size = t => (t.image.naturalWidth || t.image.width || 0) * (t.image.naturalHeight || t.image.height || 0) * 4 * 1.34; // with its smaller copies
  const total = [...maps].reduce((n, t) => n + size(t), 0), budget = scanBudget();
  if (total <= budget) return 1;
  const k = Math.max(.12, Math.sqrt(budget / total));
  const small = new Map(); // two materials can share one picture: shrink it once, and only then let it go
  for (const t of maps) {
    const im = t.image, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; if (!w || !h) continue;
    let c = small.get(im);
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.max(64, Math.round(w * k)); c.height = Math.max(64, Math.round(h * k));
      try { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); } catch { continue; }
      small.set(im, c);
      if (im.close) im.close(); else if ('src' in im) im.src = ''; // let the full-size picture go
      await new Promise(r => setTimeout(r)); // one at a time, so the full-size ones are never all in memory together
    }
    t.image = c; t.needsUpdate = true;
  }
  return k;
}
// A .glb with many pictures (the app's own capture keeps up to 150): the shape is loaded without them, then each picture is decoded
// straight to a size that fits the budget, one after another. Null if this file can't be done that way.
async function leanGlb(T, buf, parse) {
  try {
    const dv = new DataView(buf), n = dv.getUint32(12, true); if (dv.getUint32(16, true) !== 0x4E4F534A) return null;
    const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), imgs = j.images || [];
    if (imgs.length < 12 || imgs.some(i => i.bufferView == null) || !window.createImageBitmap) return null;
    const bin = 20 + n + 8, budget = scanBudget();
    const wide = Math.round(Math.min(4096, Math.max(128, Math.sqrt(budget / (imgs.length * 4 * 1.34) * 4 / 3)))); // each picture's share, as a 4:3 photo
    const gltf = await parse(bareGlb(buf)), texOf = new Map(); let widest = 0;
    // one picture that can't be read leaves its part of the model plain: it must never send the whole file back through the full-size load
    const tex = async si => {
      if (texOf.has(si)) return texOf.get(si);
      texOf.set(si, null);
      const im = imgs[si], v = j.bufferViews[im.bufferView], blob = new Blob([new Uint8Array(buf, bin + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType || 'image/jpeg' });
      let bm = await createImageBitmap(blob);
      if (bm.width > wide) { const sm = await createImageBitmap(bm, { resizeWidth: wide, resizeHeight: Math.round(bm.height * wide / bm.width), resizeQuality: 'medium' }).catch(() => null); if (sm) { bm.close(); bm = sm; } } // only one full-size picture is ever held
      const t = new T.Texture(bm); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; texOf.set(si, t); widest = Math.max(widest, bm.width); return t;
    };
    const mats = new Set(); gltf.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m) mats.add(m); });
    for (const m of mats) {
      const mi = gltf.parser.associations.get(m)?.materials, ti = j.materials?.[mi]?.pbrMetallicRoughness?.baseColorTexture?.index;
      const si = j.textures?.[ti]?.source; if (!imgs[si]) continue;
      const t = await tex(si).catch(() => null); if (!t) continue;
      m.map = t; m.color?.set?.('#ffffff'); m.needsUpdate = true;
    }
    document.documentElement.dataset.scanTex = `${[...texOf.values()].filter(Boolean).length} pictures, ${widest}px at most`; // for the tests, and for a bug report
    return gltf;
  } catch { return null; }
}
async function loadScanGltf(T, s, { bare = false, lean = false } = {}) {
  const h = await scanHead(s.blob);
  const parse = (data, mgr) => new Promise((ok, no) => new T.GLTFLoader(mgr).parse(data, '', ok, no));
  if (isGlb(h)) { const buf = await s.blob.arrayBuffer(); return (lean && await leanGlb(T, buf, parse)) || parse(bare ? bareGlb(buf) : buf); }
  if (isJson(h)) return parse(await s.blob.text());
  if (isZip(h) && !isUsdz(s)) {
    const files = await unzipBlob(s.blob), names = [...files.keys()];
    const glb = names.find(k => /\.glb$/i.test(k)); if (glb) return parse(await files.get(glb).arrayBuffer());
    const gl = names.find(k => /\.gltf$/i.test(k)); if (!gl) throw new Error('no gltf in zip');
    const urls = new Map(); for (const [k, b] of files) urls.set(k, URL.createObjectURL(b));
    const mgr = new T.LoadingManager(); mgr.setURLModifier(u => urls.get(decodeURIComponent(String(u).split(/[\\/]/).pop().split('?')[0])) || u);
    try { return await parse(await files.get(gl).text(), mgr); } finally { setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 60000); }
  }
  throw new Error(isUsdz(s) ? 'usdz' : 'format');
}
const scanErr = e => { const m = String(e?.message || e || '');
  if (m === 'too big') return 'This scan is too big or too detailed for the phone to read. Export a lower-detail version and try again.';
  if (/draco|meshopt|basisu|KHR_|EXT_/i.test(m)) return 'This scan was exported compressed. Export it again as GLB with compression turned off.';
  if (/usdz/.test(m)) return 'USDZ files can only be viewed in AR. Export the scan as GLB (or glTF) to read its sizes.';
  if (/import|module|dynamically/i.test(m)) return "The 3D engine isn't saved on this phone yet. Open the app once with signal, then try again.";
  return "This file isn't a 3D scan Point Survey can open. Export it as GLB and try again."; };

// pick a scan file, keep it with the property, then read it and link it to rooms
function uploadScan(P, roomId, floor) {
  // no file-type filter: on iPhone it greys out .glb files in the Files picker
  const i = document.createElement('input'); i.type = 'file'; i.style.display = 'none'; document.body.appendChild(i);
  i.addEventListener('cancel', () => i.remove());
  i.onchange = async () => {
    const f = i.files[0]; i.remove(); if (!f) return;
    const h = await scanHead(f), usdz = /\.usdz$/i.test(f.name);
    if (!usdz && !isGlb(h) && !isZip(h) && !isJson(h)) { alert("That file isn't a 3D scan. Export the scan as GLB, save it to Files, and pick that file here."); return; }
    const mb = f.size / 1048576;
    if (!usdz && mb > 80 && !confirm(`This scan is ${mb.toFixed(0)} MB. Big files can make the phone close the app. Export a lower-detail version if you can. Upload anyway?`)) return;
    const s = { id: uid(), propertyId: P.p.id, roomId: roomId || null, floor: floor || null, name: f.name, blob: new Blob([f], { type: usdz ? 'model/vnd.usdz+zip' : isGlb(h) ? 'model/gltf-binary' : (f.type || 'application/octet-stream') }), created: new Date().toISOString() };
    try { await db.put('scans', s); } catch (e) { alert('Could not save the scan: ' + e.message); return; }
    if (usdz) { toast('Scan saved. Export it as GLB to read its sizes.'); render(); return; }
    linkScan(P, s, { roomId, floor });
  };
  i.click();
}

// rough size and shape of each room type, for matching scanned rooms to rooms not measured yet
const TYPE_SIZE = { hall: [5, 2.8], landing: [4, 2.5], living: [14, 1.3], kitchen: [9, 1.4], bathroom: [4, 1.4], bedroom: [10, 1.3], utility: [3, 1.5], other: [8, 1.4], external: [20, 1.5] };
const aspectOf = x => Math.max(x.L, x.W) / Math.max(.1, Math.min(x.L, x.W));
function scanCost(room, sc) {
  const d = dims(room), [A, a] = TYPE_SIZE[room.type] || TYPE_SIZE.other;
  const byType = .6 + Math.abs(Math.log(sc.area / A)) + .5 * Math.abs(Math.log(aspectOf(sc) / a));
  // a room typed in by hand may be well off, so its type still counts
  return d.has ? Math.min(byType, Math.abs(Math.log(sc.area / d.floor)) + (d.lw ? .5 * Math.abs(Math.log(aspectOf(sc) / aspectOf(d))) : 0)) : byType;
}
// Read a scan, match its rooms to the property's rooms, show what would change, then write the ticked sizes (with Undo).
// From a room screen the scan goes into that room. From the Plan tab: a file named after a room goes in that room;
// otherwise measured rooms are matched by size and shape, unmeasured ones by what that type of room is usually like,
// and anything left over is added as a new room. A whole-floor scan also lays the rooms out on the plan.
// ---------- in-app LiDAR scanner (iPhone app only) ----------
// The iPhone app (native/ in the repo) adds a RoomScan plugin that runs Apple's RoomPlan scanner.
// In the browser or the home-screen web app this is absent and the buttons don't show.
const RoomScan = () => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.RoomScan : null;
// RoomPlan gives walls and (iOS 17+) the floor outline in metres on the floor plane (x, z)
const rpPts = d => (d.floor?.length >= 3 ? d.floor : (d.walls || []).flatMap(w => [[w.x1, w.z1], [w.x2, w.z2]])).filter(p => isFinite(p[0]) && isFinite(p[1]));
const rpBox = (pts, t) => { const cs = Math.cos(t), sn = Math.sin(t); let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity; for (const [x, z] of pts) { const u = x * cs + z * sn, w = -x * sn + z * cs; u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w); } return { u0, w0, du: u1 - u0, dw: w1 - w0 }; };
// Apple's room label first, then what's in the room (a toilet or bath means a bathroom, a cooker a kitchen)
const RP_LABEL = { bedroom: 'bedroom', kitchen: 'kitchen', livingRoom: 'living', diningRoom: 'living', bathroom: 'bathroom' };
function rpType(d) {
  if (RP_LABEL[d.label]) return RP_LABEL[d.label];
  const has = c => (d.objects || []).some(o => o.category === c);
  if (has('toilet') || has('bathtub')) return 'bathroom';
  if (has('stove') || has('oven') || has('refrigerator') || has('dishwasher')) return 'kitchen';
  if (has('bed')) return 'bedroom';
  return null;
}
// a LiDAR scan that knows what a room is (Apple's label, or a toilet, bed or cooker) is never matched to a different kind of room
const typeClash = (st, rt) => !!st && !!rt && st !== rt && rt !== 'other' && !(st === 'living' && rt === 'kitchen') && !(st === 'bathroom' && rt === 'utility');
// one scanned room, measured square to angle t (radians)
function rpRoom(d, t) {
  const pts = rpPts(d); if (pts.length < 3) return null;
  const e = rpBox(pts, t), r2 = x => Math.round(x * 100) / 100, u = r2(e.du), w = r2(e.dw), rect = r2(u * w);
  let area = rect;
  if (d.floor?.length >= 3) { let s = 0; for (let k = 0; k < d.floor.length; k++) { const [x1, z1] = d.floor[k], [x2, z2] = d.floor[(k + 1) % d.floor.length]; s += x1 * z2 - x2 * z1; } area = r2(Math.abs(s) / 2); }
  if (area < .8) return null;
  return { u, w, L: Math.max(u, w), W: Math.min(u, w), H: r2(d.height || 0), area, rect, u0: e.u0, w0: e.w0, px: 0, py: 0, irregular: rect - area > Math.max(rect * .06, .6),
    doors: (d.doors || []).length, windows: (d.windows || []).length, type: rpType(d), y: d.floorY ?? 0, geo: rpGeo(d, t, e) };
}
// The scan's own shape, doors and windows in the room's frame (metres from its corner, x along u), plus exact quantities:
// wall area less every door, window and opening, and skirting length less the door widths.
function rpGeo(d, t, e) {
  const cs = Math.cos(t), sn = Math.sin(t), r3 = x => Math.round(x * 1000) / 1000;
  const loc = (x, z) => [r3(x * cs + z * sn - e.u0), r3(-x * sn + z * cs - e.w0)];
  const seg = o => [...loc(o.x1, o.z1), ...loc(o.x2, o.z2)], segs = a => (a || []).map(seg).filter(q => q.every(isFinite));
  const len = o => { const v = o.width > 0 ? +o.width : Math.hypot(o.x2 - o.x1, o.z2 - o.z1); return isFinite(v) ? v : 0; };
  const hgt = o => o.height > 0 ? o.height : (d.height || 2.4);
  const walls = d.walls || [], holes = [...(d.doors || []), ...(d.windows || []), ...(d.openings || [])];
  if (!walls.length) return null;
  const wallM2 = walls.reduce((a, o) => a + len(o) * hgt(o), 0) - holes.reduce((a, o) => a + len(o) * hgt(o), 0);
  const skirt = walls.reduce((a, o) => a + len(o), 0) - [...(d.doors || []), ...(d.openings || [])].reduce((a, o) => a + len(o), 0);
  const fy = d.floorY ?? 0, sz = (a, sill) => (a || []).map(o => { const w = len(o), h = o.height > 0 ? +o.height : 0; return sill && isFinite(+o.bottom) ? [r3(w), r3(h), r3(Math.max(0, o.bottom - fy))] : [r3(w), r3(h)]; }).filter(x => x[0] > 0);
  return { shape: d.floor?.length >= 3 ? d.floor.map(([x, z]) => loc(x, z)) : null, doors: segs(d.doors), windows: segs(d.windows), dsz: sz(d.doors), wsz: sz(d.windows, true),
    walls: Math.round(Math.max(0, wallM2) * 10) / 10, perim: Math.round(Math.max(0, skirt) * 10) / 10 };
}
// a scan's geometry turned to match the way the room's length and width were written in (x along length)
function scanFor(r, sc) {
  const g = sc.geo; if (!g) return null;
  const swap = Math.abs(dnum(r.length) - sc.u) > .02 && Math.abs(dnum(r.length) - sc.w) <= .02;
  const f = swap ? p => [p[1], p[0]] : p => p, fs = swap ? s => [s[1], s[0], s[3], s[2]] : s => s;
  return { L: r.length, W: r.width, H: r.height ?? '', shape: g.shape?.map(f) || null, doors: g.doors.map(fs), windows: g.windows.map(fs), dsz: g.dsz || [], wsz: g.wsz || [], walls: g.walls, perim: g.perim, ...(g.raw ? { raw: true } : {}) };
}
function resFromRoomPlan(d) {
  const pts = rpPts(d); if (pts.length < 3) return null;
  let best = 0, bestA = Infinity;
  for (let a = 0; a < 90; a += .5) { const t = a * Math.PI / 180, e = rpBox(pts, t); if (e.du * e.dw < bestA) { bestA = e.du * e.dw; best = t; } }
  const room = rpRoom(d, best); if (!room) return null;
  return { rooms: [room], single: true, named: true, doors: room.doors, windows: room.windows, floorFound: true, unit: 1, ...room };
}
// A whole-house walk-through: every room shares one coordinate space, so rooms keep their real positions.
// All rooms are squared to the house's main wall direction, and split into storeys by floor height.
function resFromHouse(h) {
  const list = (h.rooms || []).filter(d => rpPts(d).length >= 3); if (!list.length) return [];
  // main wall direction: length-weighted average of wall angles folded onto 90 degrees (angle x 4 on the circle)
  let sx = 0, sy = 0;
  for (const d of list) for (const w of d.walls || []) { const dx = w.x2 - w.x1, dz = w.z2 - w.z1, len = Math.hypot(dx, dz); if (len > .3) { const a4 = 4 * Math.atan2(dz, dx); sx += len * Math.cos(a4); sy += len * Math.sin(a4); } }
  let t = Math.atan2(sy, sx) / 4;
  if (!sx && !sy) { const pts = list.flatMap(rpPts); let bestA = Infinity; for (let a = 0; a < 90; a += .5) { const e = rpBox(pts, a * Math.PI / 180); if (e.du * e.dw < bestA) { bestA = e.du * e.dw; t = a * Math.PI / 180; } } }
  const rooms = list.map(d => rpRoom(d, t)).filter(Boolean).sort((a, b) => a.y - b.y);
  // a step of 1.5 m or more in floor height is a new storey
  const storeys = [];
  for (const r of rooms) { const last = storeys[storeys.length - 1]; if (last && r.y - last.y < 1.5) last.rooms.push(r); else storeys.push({ y: r.y, rooms: [r] }); }
  return storeys.map(st => {
    const mu = Math.min(...st.rooms.map(r => r.u0)), mw = Math.min(...st.rooms.map(r => r.w0));
    for (const r of st.rooms) { r.px = Math.round((r.u0 - mu) * 100) / 100; r.py = Math.round((r.w0 - mw) * 100) / 100; }
    return { rooms: st.rooms, single: st.rooms.length === 1, named: true, floorFound: true, unit: 1, house: true, ...st.rooms[0] };
  });
}
// A scan gives sizes and a 3D model but no room photos, so every scan ends by offering them (not in the walkthrough, which is already taking them)
const photosNext = (P, s) => location.hash.split('/')[3] === 'walk' ? undefined : { href: `#/p/${P.p.id}/walk`, label: 'Add photos room by room',
  text: s?.capture ? "Next: room photos. The pictures in a 3D model stay in the model and don't go into your rooms." : "Next: room photos. Scans don't add photos to your rooms." };
const lidarOk = async RS => {
  try { const r = await RS.isSupported(); if (!r.supported) { alert('LiDAR scanning needs an iPhone or iPad Pro with a LiDAR sensor. You can still upload a scan file.'); return null; } return r; } catch { return {}; }
};
const fileBlob = async path => { try { return await (await fetch(window.Capacitor.convertFileSrc(path))).blob(); } catch { return null; } };
async function lidarScan(P, roomId, floor) {
  const RS = RoomScan(); if (!RS || !(await lidarOk(RS))) return;
  let d;
  try { d = await RS.scanRoom(); } catch (e) { if (!/cancel/i.test(e?.code || e?.message || '')) alert('The scan stopped: ' + (e?.message || e)); return; }
  const res = resFromRoomPlan(d);
  if (!res) { alert("The scan didn't find enough walls. Try again, walking slowly round the whole room."); return; }
  const blob = d.usdzPath ? await fileBlob(d.usdzPath) : null;
  const s = { id: uid(), propertyId: P.p.id, roomId: roomId || null, floor: floor || null, name: `LiDAR scan ${dmy(new Date().toISOString())}.usdz`, blob: blob || new Blob([], { type: 'model/vnd.usdz+zip' }), nativePath: d.usdzPath, roomplan: { walls: d.walls, floor: d.floor, height: d.height, doors: d.doors, windows: d.windows, objects: d.objects, label: d.label }, created: new Date().toISOString() };
  try { await db.put('scans', s); } catch (e) { alert('Could not save the scan: ' + e.message); return; }
  return reviewAndApply(P, s, res, { roomId, floor, native: true });
}
// Photo-real 3D model: the phone's LiDAR mesh with its own photos laid on. Kept for viewing, and measured like any raw mesh:
// the sizes it shows go through the review sheet.
async function captureModel(P, floor) {
  const RS = RoomScan(); if (!RS) return;
  const ok = await lidarOk(RS); if (!ok) return;
  if (ok.model === false) { alert('A photo-real 3D model needs an iPhone or iPad Pro with a LiDAR sensor.'); return; }
  let d;
  try { d = await RS.captureModel(); } catch (e) { if (!/cancel/i.test(e?.code || e?.message || '')) alert('The capture stopped: ' + (e?.message || e)); return; }
  const blob = d?.glbPath ? await fileBlob(d.glbPath) : null;
  if (!blob?.size) { alert("The 3D model couldn't be saved. Try again."); return; }
  const s = { id: uid(), propertyId: P.p.id, roomId: null, floor: floor || null, capture: true, name: `3D model ${dmy(new Date().toISOString())}${floor ? ` (${floor.toLowerCase()} floor)` : ''}.glb`, blob: new Blob([blob], { type: 'model/gltf-binary' }), created: new Date().toISOString(), meta: { triangles: +d.triangles || 0, photos: +d.photos || 0 } };
  try { await db.put('scans', s); } catch (e) { alert('Could not save the 3D model: ' + e.message); return; }
  // The model is the same kind of mesh as an uploaded scan file, so read the rooms and sizes it shows and offer them for review.
  // If it shows no whole room (one wall, a detail), just open it in 3D as before.
  const busy = modal(`<h3>Measuring the rooms…</h3><p class="hint">This takes a few seconds for a big model.</p>`);
  let res = null;
  try { const T = await import('./vendor/three-bundle.js'); res = analyseScan(T, (await loadScanGltf(T, s, { bare: true })).scene); } catch (e) { res = null; }
  if (busy.open) busy.close();
  if (!res) { addEventListener('hashchange', () => setTimeout(() => toast('3D model saved in Plan', undefined, photosNext(P, s))), { once: true }); location.hash = `#/p/${P.p.id}/scan/${s.id}`; return; }
  if (res.storeys) return applyStoreys(P, s, res.storeys, floor);
  return reviewAndApply(P, s, res, { floor });
}
// Walk the whole house room after room; each storey lands on its own floor of the plan, starting at `floor`.
const STOREYS = ['Basement', 'Ground', 'First', 'Second'];
async function lidarHouse(P, floor) {
  const RS = RoomScan(); if (!RS) return;
  const ok = await lidarOk(RS); if (!ok) return;
  if (ok.multiRoom === false) { alert('Scanning a whole house in one go needs iOS 17 or later. Update the phone, or scan one room at a time.'); return; }
  let h;
  try { h = await RS.scanHouse(); } catch (e) { if (!/cancel/i.test(e?.code || e?.message || '')) alert('The scan stopped: ' + (e?.message || e)); return; }
  const groups = resFromHouse(h);
  if (!groups.length) { alert("The scan didn't find enough walls. Try again, walking slowly round each room."); return; }
  const blob = h.usdzPath ? await fileBlob(h.usdzPath) : null;
  // the storey the walk-through started on is the floor picked on the Plan tab; lower storeys go below it, higher ones above
  const y0 = h.rooms?.[0]?.floorY ?? groups[0].y, si = groups.reduce((b, g, i) => Math.abs(g.y - y0) < Math.abs(groups[b].y - y0) ? i : b, 0);
  const k0 = Math.max(0, STOREYS.indexOf(floor || 'Ground'));
  const flOf = gi => { const k = k0 + gi - si; return STOREYS[k] || (k < 0 ? `Lower floor ${-k}` : `Floor ${k}`); };
  const mk = (fl, withBlob, n) => ({ id: uid(), propertyId: P.p.id, roomId: null, floor: fl, name: `LiDAR house scan ${dmy(new Date().toISOString())}${n > 1 ? ` (${fl.toLowerCase()} floor)` : ''}.usdz`, blob: (withBlob && blob) || new Blob([], { type: 'model/vnd.usdz+zip' }), nativePath: h.usdzPath, roomplan: { house: true, rooms: (h.rooms || []).length }, created: new Date().toISOString() });
  const plans = groups.map((res, gi) => matchScan(P, { name: '' }, res, { floor: flOf(gi) }));
  if (!(await reviewScan(plans, true))) { // not used: the scan itself is still kept, to look at in 3D
    try { await db.put('scans', mk(flOf(0), true, 1)); toast('Scan saved. No sizes were changed.', undefined, photosNext(P)); } catch (e) { alert('Could not save the scan: ' + e.message); }
    render(); return; }
  const undos = [], sum = { updated: 0, added: 0 }, floors = [];
  const saved = [], rollback = async () => { for (const u of undos.reverse()) await u(); undos.length = 0; for (const id of saved) await db.del('scans', id).catch(() => {}); saved.length = 0; };
  for (const gi of groups.keys()) {
    const fl = flOf(gi), s = mk(fl, !undos.length, groups.length);
    // if any storey can't be saved, put back the storeys already done so the house isn't half changed
    try { await db.put('scans', s); saved.push(s.id); } catch (e) { await rollback().catch(saveErr); render(); alert('Could not save the scan: ' + e.message); return; }
    const out = await applyScanResult(P, s, plans[gi], { silent: true });
    if (out) undos.push(out.undo);
    if (out?.failed) { await rollback().catch(saveErr); render(); alert('Could not save the sizes: ' + (out.failed?.message || out.failed)); return; }
    if (out) { sum.updated += out.updated; sum.added += out.added; floors.push(fl); }
  }
  routeState.floor = floors[0]; render();
  toast(`House scan: ${sum.updated} room${sum.updated === 1 ? '' : 's'} updated, ${sum.added} added${floors.length > 1 ? ` across ${floors.length} floors` : ''}`, { label: 'Undo', ms: UNDO_MS, within: P.p.id, fn: async () => { await rollback(); render(); } }, photosNext(P));
}

async function linkScan(P, s, { roomId = null, floor = null } = {}) {
  const busy = modal(`<h3>Reading the scan…</h3><p class="hint">This takes a few seconds for a big scan.</p>`);
  let res = null, err = null;
  try { const T = await import('./vendor/three-bundle.js'); res = analyseScan(T, (await loadScanGltf(T, s, { bare: true })).scene); } catch (e) { err = e; }
  if (!busy.open) return;
  busy.close();
  if (!res) { modal(`<h3>Couldn't read sizes</h3><p>${err ? scanErr(err) : "No floor or walls were found in this scan. Scan again and include the floor and the walls."}</p><p class="hint">The scan is still saved${err ? '' : ' and you can view it in 3D'}.</p>`); render(); return; }
  if (res.storeys && !roomId) return applyStoreys(P, s, res.storeys, floor);
  return reviewAndApply(P, s, res, { roomId, floor });
}
// Several storeys in one scan: the lowest goes on the floor picked (Ground if none), each one above on the next floor up.
async function applyStoreys(P, s, storeys, floor) {
  const k0 = Math.max(0, STOREYS.indexOf(floor || s.floor || 'Ground')), undos = [], sum = { updated: 0, added: 0 }, floors = [], links = [];
  const plans = storeys.map((res, i) => matchScan(P, s, res, { floor: STOREYS[k0 + i] || `Floor ${k0 + i}` }));
  if (!(await reviewScan(plans))) { render(); toast(`${s.capture ? '3D model' : 'Scan'} saved. No sizes were changed.`, undefined, photosNext(P, s)); return; }
  for (const plan of plans) {
    const fl = plan.floor, out = await applyScanResult(P, s, plan, { silent: true });
    if (out) undos.push(out.undo);
    // a storey that couldn't be saved: put back every storey done so far, so the house isn't left half changed
    if (out?.failed) { for (const u of undos.reverse()) await u().catch(saveErr); render(); alert('Could not save the sizes: ' + (out.failed?.message || out.failed)); return; }
    if (out) { sum.updated += out.updated; sum.added += out.added; sum.skipped = (sum.skipped || 0) + (out.skipped || 0); floors.push(fl); links.push(...(s.links || [])); }
  }
  s.links = links; s.roomId = null; s.floor = floors[0] || s.floor; await db.put('scans', s).catch(() => {});
  routeState.floor = floors[0]; render();
  toast(`Scan read: ${sum.updated} room${sum.updated === 1 ? '' : 's'} updated, ${sum.added} added across ${floors.length} floor${floors.length === 1 ? '' : 's'}${sum.skipped ? `, ${sum.skipped} small bit${sum.skipped === 1 ? '' : 's'} left out` : ''}`, { label: 'Undo', ms: UNDO_MS, within: P.p.id, fn: async () => { for (const u of undos.reverse()) await u(); render(); } }, photosNext(P, s));
}
// Match a scan's rooms to the rooms on one floor. Nothing is written until the review sheet is confirmed.
// Returns the pairs to offer (r0: the room it matched, or null for a new one), ticked unless the change needs a closer look.
function matchScan(P, s, res, { roomId = null, floor = null } = {}) {
  const fixed = roomId ? P.rooms.find(r => r.id === roomId) : null;
  floor = fixed?.floor || floor || s.floor || FLOORS.find(f => P.rooms.some(r => r.floor === f)) || FLOORS[0];
  const pool = P.rooms.filter(r => r.floor === floor);
  const pairs = [], left = Array(res.left || 0).fill(0); // left: pieces of floor left out, by area (0: too small to have been sized)
  if (fixed) { pairs.push([0, fixed]); left.push(...res.rooms.slice(1).map(sc => sc.area)); }
  else {
    const used = new Set(), done = new Set();
    if (res.single && !res.house) {
      const fn = normName(s.name.replace(/\.[a-z0-9]+$/i, ''));
      const hit = pool.filter(r => normName(r.name).length > 1 && fn.includes(normName(r.name))).sort((a, b) => normName(b.name).length - normName(a.name).length)[0];
      if (hit) { pairs.push([0, hit]); used.add(hit.id); done.add(0); }
    }
    const cand = [];
    res.rooms.forEach((sc, i) => { if (done.has(i)) return; for (const r of pool) { if (used.has(r.id)) continue; if (typeClash(sc.type, r.type)) continue; const c = scanCost(r, sc); if (c < 1.6) cand.push([c, i, r]); } });
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, i, r] of cand) if (!done.has(i) && !used.has(r.id)) { pairs.push([i, r]); done.add(i); used.add(r.id); }
    // a raw LiDAR mesh leaves small bits of floor (a stairwell, a cupboard seen through a door): one that matches no
    // room is left out rather than added as a room
    res.rooms.forEach((sc, i) => { if (done.has(i)) return; if (res.raw && sc.area < 2) { left.push(sc.area); return; } pairs.push([i, null]); });
  }
  let n = 0;
  const rows = pairs.map(([i, r0]) => {
    const sc = res.rooms[i], area = sc.irregular ? sc.area : sc.L * sc.W;
    if (!r0) { n++; const ty = sc.type || (aspectOf(sc) > 2.2 && sc.W < 1.6 ? 'hall' : 'other'), tn = { bedroom: 'Bedroom', kitchen: 'Kitchen', living: 'Living room', bathroom: 'Bathroom', hall: 'Hall' }[ty];
      return { sc, r0, area, type: ty, name: tn ? `${tn} (scanned)` : res.single ? 'Scanned room' : `Scanned room ${n}`, on: !sc.open }; }
    // a size confirmed on site, or one the scan disagrees with by more than 15%, is only replaced by a yes
    const d = dims(r0), off = (x, y) => Math.abs(x - y) / y, ok = d.has && !!r0.sizeOk;
    const far = d.has && (off(area, d.floor) > .15 || (d.lw && (off(sc.L, Math.max(d.L, d.W)) > .15 || off(sc.W, Math.min(d.L, d.W)) > .15)));
    return { sc, r0, area, d, name: r0.name, ok, far, on: !ok && !far && !sc.open };
  });
  const ord = x => x.r0 ? P.rooms.indexOf(x.r0) : Infinity; rows.sort((a, b) => ord(a) === ord(b) ? 0 : ord(a) - ord(b)); // in the order of the rooms list, new ones last
  return { res, fixed, floor, pool, rows, left };
}
// "You have / Scan says", room by room, with a tick for each. Resolves true once confirmed (the ticks are left on the rows), false if closed.
// native: an in-app scan, whose sizes can't be read again from the saved file, so leaving is confirmed first.
const okHeight = h => h > 1.8 && h < 5; // the only heights a scan may write
function reviewScan(plans, native = false) {
  const all = plans.flatMap(p => p.rows), left = plans.flatMap(p => p.left), sized = left.filter(Boolean), pct = (x, y) => Math.round(Math.abs(x - y) / y * 100);
  const row = (x, i) => { const { sc, d } = x, p = d?.has ? pct(x.area, d.floor) : 0;
    const why = [x.ok && 'You confirmed this size', x.far && (p > 15 ? `The scan is ${p}% ${x.area > d.floor ? 'bigger' : 'smaller'}` : 'The length or width is more than 15% different'), sc.open && 'One side has no wall in the scan: it may be only part of the room'].filter(Boolean).join('. ');
    return `<label class="srow"><input type="checkbox" data-sr="${i}" ${x.on ? 'checked' : ''}><span class="srb"><b>${esc(x.name)}</b>${x.r0 ? '' : ' <span class="tag ok">New room</span>'}${sc.two ? ' <span class="tag warn">May be two rooms</span>' : ''}
      <span class="srv"><span>You have</span><span>${d?.has ? sizeTxt(d) : x.r0 ? 'no size yet' : 'not in your list'}</span><span>Scan says</span><span><b>${f2(sc.L)} × ${f2(sc.W)} m · ${f1(x.area)} m²</b></span><span>Height</span><span>${okHeight(sc.H) ? `<b>${f2(sc.H)} m</b>${d?.has ? `, you have ${f2(d.H)} m` : ''}` : 'not read, so yours is kept'}</span></span>
      ${sc.two ? '<small class="warn">Over 20 m² or 6.5 m long. Check it isn\'t two rooms joined by an opening.</small>' : ''}${why ? `<small class="warn">${why}${x.on ? '' : ', so it\'s not ticked'}.</small>` : ''}</span></label>`; };
  let i = 0;
  const m = modal(`<h3>Check the scan sizes</h3><p class="hint">Nothing is saved yet. Ticked rooms take the scan's size. Rooms you leave unticked keep theirs.</p>
    ${plans.some(p => p.res.low) ? '<div class="callout a">This scan shows little of the walls above the doors, so rooms joined by a wide opening may have been read as one. Next time, point the phone at the tops of the walls too.</div>' : ''}
    ${plans.some(p => p.res.unread) ? '<div class="callout a">This scan shows another floor level that couldn\'t be measured. The sizes below are for one floor only. Scan the other floor on its own.</div>' : plans.length === 1 && plans[0].res.storeys ? '<div class="callout a">This scan covers more than one floor. The size below is from the lowest one. To use every floor, upload it on the Plan tab.</div>' : ''}
    ${all.length > 2 ? '<button type="button" class="btn small" id="srall"></button>' : ''}
    ${plans.map(p => p.rows.length ? `${plans.length > 1 ? `<h4>${esc(p.floor)} floor</h4>` : ''}<div class="srows">${p.rows.map(x => row(x, i++)).join('')}</div>` : '').join('')}
    ${left.length ? `<p class="hint">Left out: ${left.length} ${plans.some(p => p.fixed) ? 'other' : 'small'} piece${left.length === 1 ? '' : 's'} of floor${sized.length ? ` (${sized.map(v => f1(v) + ' m²').join(', ')})` : ''}.</p>` : ''}
    ${plans.some(p => !p.res.single && !p.fixed) ? '<p class="hint">Rooms on the plan are moved to match the scan\'s layout, ticked or not.</p>' : ''}
    ${plans.some(p => !p.fixed && p.rows.filter(x => x.r0 && !x.d.has).length > 1) ? '<p class="hint">Rooms with no size yet are matched by the usual size of that kind of room, so check that similar rooms aren\'t swapped.</p>' : ''}
    <div class="aifoot"><button type="button" class="btn primary block" id="srok"></button><button type="button" class="btn ghost block" id="srno">Don't use these sizes</button></div>`);
  const ok = m.querySelector('#srok'), tick = m.querySelector('#srall'), boxes = [...m.querySelectorAll('[data-sr]')];
  const show = () => { const n = boxes.filter(b => b.checked).length; ok.disabled = !n; ok.textContent = n ? `Use ${n === 1 ? 'this size' : `these ${n} sizes`}` : 'Tick a room to use its size'; if (tick) tick.textContent = n === boxes.length ? 'Untick all' : 'Tick all'; };
  boxes.forEach(b => b.onchange = show); show();
  if (tick) tick.onclick = () => { const v = boxes.some(b => !b.checked); boxes.forEach(b => { b.checked = v; }); show(); };
  return new Promise(res => {
    let yes = false;
    const leave = () => { if (!native || confirm("Leave without using these sizes? They can't be read from this scan again, so you would have to scan again.")) m.close(); };
    ok.onclick = () => { boxes.forEach(b => { all[+b.dataset.sr].on = b.checked; }); yes = true; m.close(); };
    m.querySelector('.mclose').onclick = m.querySelector('#srno').onclick = leave;
    m.addEventListener('cancel', e => { e.preventDefault(); leave(); });
    m.addEventListener('close', () => res(yes));
  });
}
async function reviewAndApply(P, s, res, { roomId = null, floor = null, native = false } = {}) {
  const plan = matchScan(P, s, res, { roomId, floor });
  if (!(await reviewScan([plan], native))) { render(); toast(`${s.capture ? '3D model' : 'Scan'} saved. No sizes were changed.`, undefined, photosNext(P, s)); return; }
  return applyScanResult(P, s, plan);
}
const UNDO_MS = 30000; // long enough to look at the rooms before deciding
// Undo a scan: only what the scan set goes back, and only where it still holds the scan's value. list: [the room as it was
// (null if the scan added it), the room as the scan left it]. An added room goes, unless it has been changed or used since
async function undoRooms(pid, list) {
  const parts = (await Promise.all(['photos', 'works', 'voice', 'receipts', 'snags'].map(s => db.byProp(s, pid)))).flat(), prop = JSON.stringify(await db.get('properties', pid) || {});
  const puts = [], dels = [], spot = ({ px, py, ...x }) => x; // the Plan tab gives a room a place by itself
  for (const [was, now] of list) {
    const cur = await db.get('rooms', now.id); if (!cur) continue;
    if (!was && alike(spot(cur), spot(now)) && !parts.some(x => x.roomId === now.id) && !prop.includes(now.id)) { dels.push(['rooms', now.id]); continue; }
    const { id, propertyId, name, type, floor, order } = now, old = was || { id, propertyId, name, type, floor, order, height: 2.4 };
    puts.push(['rooms', now, c => c && mergeInto(c, now, old, false)]);
  }
  if (puts.length || dels.length) await db.batch(puts, dels);
}
// Put the ticked rooms' sizes into the property and place them on the plan, with one Undo.
async function applyScanResult(P, s, plan, { silent = false } = {}) {
  let failed = false;
  const { res, fixed, floor, pool } = plan, pairs = plan.rows.filter(x => x.on), skipped = plan.left.length;
  if (!pairs.length) return null;
  const whole = !res.single && !fixed, created = [], sets = []; // sets: [room before, room after], for Undo
  let order = P.rooms.length;
  try {
    for (const x of pairs) {
      const { sc, r0 } = x;
      let r = r0 ? await db.get('rooms', r0.id) : null;
      const was = r && plain(r);
      if (!r) {
        r = { id: uid(), propertyId: P.p.id, name: x.name, type: x.type, floor, height: 2.4, order: order++ }; created.push(r.id);
      }
      if (whole) { r.length = f2(sc.u); r.width = f2(sc.w); r.px = sc.px; r.py = sc.py; }
      else { const flip = dnum(r.length) && dnum(r.width) && dnum(r.length) < dnum(r.width); r.length = f2(flip ? sc.W : sc.L); r.width = f2(flip ? sc.L : sc.W); }
      if (okHeight(sc.H)) r.height = f2(sc.H);
      r.areaOverride = sc.irregular ? sc.area.toFixed(1) : ''; r.areaSrc = sc.irregular ? 'scan' : ''; // so a size typed later can drop it
      const dw = sc.doors != null ? sc : res.single && res.named ? res : null; if (dw) { if (dw.doors != null && (dw.doors || !r.doors)) r.doors = String(dw.doors); if (dw.windows != null && (dw.windows || !r.windows)) r.windows = String(dw.windows); } // a 0 may be a missed door, so it only fills a blank
      const g = scanFor(r, sc); if (g) r.scan = g; else delete r.scan;
      r.sizeOk = true; r.sizeSrc = 'scan'; await db.put('rooms', r); sets.push([was, plain(r)]);
    }
    if (whole) {
      // a room left unticked keeps its size but takes its place in the scan's layout; rooms on this floor that weren't in
      // the scan move to the right of it so nothing overlaps
      const linked = new Set(plan.rows.map(p => p.r0?.id).filter(Boolean));
      for (const { r0, sc } of plan.rows.filter(x => x.r0 && !x.on)) { const r = await db.get('rooms', r0.id); if (!r) continue; const was = plain(r); r.px = sc.px; r.py = sc.py; await db.put('rooms', r); sets.push([was, plain(r)]); }
      let x = Math.max(...res.rooms.map(sc => sc.px + sc.u)) + .6;
      for (const r0 of pool) { if (linked.has(r0.id)) continue; const r = await db.get('rooms', r0.id); if (!r) continue; const was = plain(r); r.px = Math.round(x * 100) / 100; r.py = 0; x += (dims(r).L || 3) + .3; await db.put('rooms', r); sets.push([was, plain(r)]); }
    }
  } catch (e) { failed = true; if (!silent) alert('Could not save the sizes: ' + (e?.message || e)); else failed = e; }
  const ids = pairs.map(x => x.r0?.id).filter(Boolean).concat(created);
  s.links = ids; s.roomId = res.single || fixed ? ids[0] : null; s.floor = floor;
  await db.put('scans', s).catch(() => {});
  routeState.floor = floor; scheduleSync(UNDO_MS + 3000); // hold the upload while Undo is on screen
  const undo = async () => {
    await undoRooms(P.p.id, sets);
    s.links = []; s.roomId = null; if (await db.get('scans', s.id)) await db.put('scans', s).catch(() => {}); // not if it was removed since
  };
  if (silent) return { undo, updated: pairs.length - created.length, added: created.length, failed, skipped };
  // a save that failed part-way is put back as it was: the scan isn't linked and nothing claims it worked
  if (failed) { document.querySelectorAll('.toast.act').forEach(x => x.remove()); await undo().catch(saveErr); render(); return; } // nor does an earlier scan's message
  render();
  const one = res.single || fixed ? (await db.get('rooms', ids[0]).catch(() => null))?.name || 'the room' : '';
  toast(one ? `Sizes added to ${one}` : `Scan linked: ${pairs.length - created.length} room${pairs.length - created.length === 1 ? '' : 's'} updated, ${created.length} added${skipped ? `, ${skipped} small bit${skipped === 1 ? '' : 's'} left out` : ''}`, { label: 'Undo', ms: UNDO_MS, within: P.p.id, fn: async () => { await undo(); render(); } }, photosNext(P, s));
}

// Work out room sizes from a scan. glTF is Y-up and in metres.
// Named parts (Wall, Door, Window, Floor, as Apple's RoomPlan-style exports use) are counted when present.
// The floor is found (named Floor parts, or flat surfaces at the lowest level), drawn onto a 5 cm grid with gaps
// under furniture filled in, and anything seen through a doorway (joined by a gap narrower than ~70 cm) is cut off.
// A whole-floor scan is split into rooms at the doorways. Length and width come from the tightest rectangle around
// each room (all rooms share one orientation so they line up on the plan); area from the floor itself.
// a storey group in a whole-house scan, such as "Story 0" (three.js writes it "Story_0")
const isStoreyNode = o => !o.isMesh && /^(story|storey|floor|level)[\s_-]*\d+$/i.test((o.name || '').trim());
// A whole-house scan file can come as one group per storey ("Story 0", "Story 1"...): read each storey on its own.
// Returns the lowest storey's result, with every storey in .storeys when there is more than one, or .unread: how many
// more floor levels were seen but had no room that could be measured.
function analyseScan(T, root) {
  root.updateMatrixWorld(true);
  let tris = 0; root.traverse(o => { const g = o.isMesh && o.geometry; if (g?.attributes?.position) tris += (g.index || g.attributes.position).count / 3; }); if (tris > TRI_MAX) throw tooBig(); // a real house scan is under a million
  const st = []; root.traverse(o => { if (isStoreyNode(o)) st.push(o); });
  const top = st.filter(o => !st.some(p => p !== o && p.getObjectById(o.id)));
  if (top.length > 8) throw tooBig(); // no house has that many storeys, and each is read in full
  const pool = { work: 0 }; // one allowance for the whole file, however many storeys it is split into
  if (top.length >= 2) {
    const res = top.map(o => analyseOne(T, o, pool)).filter(Boolean).sort((p, q) => p.y - q.y);
    if (res.length >= 2) return { ...res[0], storeys: res };
    if (res.length) return res[0];
  }
  // one mesh with no storey groups, such as the app's own capture: cut it apart by floor level
  const levels = splitLevels(T, root), res = levels.map(o => analyseOne(T, o, pool)).filter(Boolean);
  if (res.length >= 2) return { ...res[0], storeys: res };
  return levels.length ? res[0] && { ...res[0], unread: levels.length - 1 } : analyseOne(T, root, pool);
}
// A raw mesh that spans more than one floor level, cut into one group per storey, lowest first; [] when it has only one.
// A level is a good spread of upward surface at least 1.8 m above the one below with walls standing round it at chest height,
// so a wardrobe or cupboard top isn't one. The cut follows the upper floor, which may be a step or two lower at the back.
function splitLevels(T, root) {
  let named = false; const meshes = [], v = new T.Vector3();
  root.traverse(o => { if (!isStoreyNode(o) && /door|window|opening|wall|floor/i.test(o.name || '')) named = true; if (o.isMesh && o.geometry?.attributes?.position) meshes.push(o); });
  if (named || !meshes.length) return [];
  const cnt = o => { const g = o.geometry; return Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3) * 3; };
  let A = new Float32Array(meshes.reduce((t, o) => t + cnt(o), 0) * 3), n = 0, lo = Infinity, hi = -Infinity;
  for (const o of meshes) { const pos = o.geometry.attributes.position, idx = o.geometry.index;
    for (let j = 0, m = cnt(o); j < m; j++) { v.fromBufferAttribute(pos, idx ? idx.getX(j) : j).applyMatrix4(o.matrixWorld); A[n++] = v.x; A[n++] = v.y; A[n++] = v.z; if (v.y < lo) lo = v.y; if (v.y > hi) hi = v.y; } }
  const unit = hi - lo >= 1500 ? 1000 : hi - lo >= 150 ? 100 : 1, m2 = unit * unit, bin = .05 * unit;
  if (hi - lo < 3.6 * unit) return []; // not tall enough for two storeys
  // which way a triangle faces (1 up, 0 upright, -1 anything else) and its area
  const face = i => { const ux = A[i + 3] - A[i], uy = A[i + 4] - A[i + 1], uz = A[i + 5] - A[i + 2], vx = A[i + 6] - A[i], vy = A[i + 7] - A[i + 1], vz = A[i + 8] - A[i + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); return [l && ny > .8 * l ? 1 : l && Math.abs(ny) < .4 * l ? 0 : -1, l / 2]; };
  if (hi - lo > 200 * unit) return [];
  let work = 0; const nb = Math.ceil((hi - lo) / bin) + 1, up = new Float64Array(nb), wl = new Float64Array(nb), at = y => Math.min(nb - 1, Math.max(0, Math.floor((y - lo) / bin)));
  for (let i = 0; i < n; i += 9) { const [f, a] = face(i); if (f === 1) up[at((A[i + 1] + A[i + 4] + A[i + 7]) / 3)] += a;
    else if (f === 0) { const b0 = at(Math.min(A[i + 1], A[i + 4], A[i + 7])), b1 = at(Math.max(A[i + 1], A[i + 4], A[i + 7])); if ((work += b1 - b0) > WORK_MAX) throw tooBig(); for (let b = b0; b <= b1; b++) wl[b] += a / (b1 - b0 + 1); } }
  const spread = b => up[b] + (up[b + 1] || 0), sum = (a, y0, y1) => { let t = 0; for (let b = y0; b < y1 && b < nb; b++) t += a[b]; return t; };
  const most = up.reduce((m, _, b) => Math.max(m, spread(b)), 0), min = Math.max(2 * m2, most * .1), lv = [];
  for (let b = 0; b < nb; b++) { if (spread(b) < min || (lv.length && b - lv.at(-1) < 36)) continue;
    const w = sum(wl, b + 18, b + 34); if (w >= 2 * m2 && (!lv.length || w >= .2 * sum(wl, lv[0] + 18, lv[0] + 34))) lv.push(b); }
  if (lv.length < 2) return [];
  const out = [], c = .2 * unit; let rest = A.subarray(0, n);
  for (const b of lv.slice(1)) {
    // the upper floor's own height, square by square; a square with none (a stairwell) takes its neighbour's
    let main = b; for (let k = b; k <= b + 14 && k < nb; k++) if (up[k] > up[main]) main = k;
    const y0 = lo + (b - 1) * bin, y1 = lo + (main + 1) * bin; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < rest.length; i += 3) { x0 = Math.min(x0, rest[i]); x1 = Math.max(x1, rest[i]); z0 = Math.min(z0, rest[i + 2]); z1 = Math.max(z1, rest[i + 2]); }
    const nu = Math.floor((x1 - x0) / c) + 1, nw = Math.floor((z1 - z0) / c) + 1; if (nu * nw > 1e6) return [];
    const cut = new Float32Array(nu * nw).fill(Infinity), ci = i => Math.floor(((rest[i + 2] + rest[i + 5] + rest[i + 8]) / 3 - z0) / c) * nu + Math.floor(((rest[i] + rest[i + 3] + rest[i + 6]) / 3 - x0) / c);
    A = rest; for (let i = 0; i < rest.length; i += 9) { const y = (rest[i + 1] + rest[i + 4] + rest[i + 7]) / 3; if (y >= y0 && y <= y1 && face(i)[0] === 1) { const k = ci(i); cut[k] = Math.min(cut[k], y); } }
    let q = []; cut.forEach((y, k) => { if (y < Infinity) q.push(k); });
    while (q.length) { const nx = []; for (const k of q) { const i = k % nu; for (const j of [i > 0 ? k - 1 : -1, i < nu - 1 ? k + 1 : -1, k - nu, k + nu]) if (j >= 0 && j < cut.length && cut[j] === Infinity) { cut[j] = cut[k]; nx.push(j); } } q = nx; }
    const below = [], above = [];
    for (let i = 0; i < rest.length; i += 9) {
      const y = cut[ci(i)] - .08 * unit, a = rest[i + 1], b = rest[i + 4], d = rest[i + 7];
      if (a >= y && b >= y && d >= y) { for (let k = 0; k < 9; k++) above.push(rest[i + k]); continue; }
      if (a <= y && b <= y && d <= y) { for (let k = 0; k < 9; k++) below.push(rest[i + k]); continue; }
      // a wall that runs through both storeys is cut in two
      for (const [to, sg] of [[below, -1], [above, 1]]) { const p = [];
        for (const [e, f] of [[0, 3], [3, 6], [6, 0]]) { const E = [rest[i + e], rest[i + e + 1], rest[i + e + 2]], F = [rest[i + f], rest[i + f + 1], rest[i + f + 2]], de = (E[1] - y) * sg, df = (F[1] - y) * sg;
          if (de >= 0) p.push(E); if ((de > 0 && df < 0) || (de < 0 && df > 0)) p.push(E.map((x, k) => x + (F[k] - x) * de / (de - df))); }
        for (let k = 1; k + 1 < p.length; k++) to.push(...p[0], ...p[k], ...p[k + 1]); }
    }
    out.push(below); rest = Float32Array.from(above);
  }
  out.push(rest);
  return out.map(a => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(a), 3)); const o = new T.Mesh(g); o.updateMatrixWorld(true); return o; });
}
function analyseOne(T, root, pool = { work: 0 }) {
  const spend = n => { if ((pool.work += n) > WORK_MAX) throw tooBig(); }; // grid squares looked at: a few huge triangles repeated can't tie up the phone
  const KINDS = [['door', /door/], ['window', /window/], ['opening', /opening/], ['wall', /wall/], ['floor', /floor/]];
  // a storey group ("Floor 1") names a level, not a floor surface, so it never makes its meshes floor
  const kindOf = o => { for (let n = o, d = 0; n && d < 4; n = n.parent, d++) { if (isStoreyNode(n)) break; const nm = (n.name || '').toLowerCase(); for (const [k, re] of KINDS) if (re.test(nm)) return k; } return null; };
  const meshes = []; let total = 0;
  root.traverse(o => { if (o.isMesh && o.geometry?.attributes?.position) { meshes.push(o); total += o.geometry.attributes.position.count; } });
  if (!meshes.length) return null;
  const step = Math.max(1, Math.ceil(total / 150000)), tstep = Math.max(1, Math.ceil(total / 150000));
  const v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const xs = [], ys = [], zs = [], tris = [], counts = { door: new Set(), window: new Set(), wall: 0, floor: 0 };
  const parts = new Map();
  for (const o of meshes) {
    const pos = o.geometry.attributes.position, k = kindOf(o);
    if (k === 'door' || k === 'window') counts[k].add(o.parent && kindOf(o.parent) === k ? o.parent.uuid : o.uuid);
    if (k === 'wall') counts.wall++; if (k === 'floor') counts.floor++;
    // named walls, doors, windows and openings are kept as parts, for exact wall areas and the plan (a door or window may be several meshes)
    const part = k && k !== 'floor' ? (() => { const id = (k === 'door' || k === 'window') && o.parent && kindOf(o.parent) === k ? o.parent.uuid : o.uuid; let q = parts.get(id); if (!q) parts.set(id, q = { k, x: [], y: [], z: [] }); return q; })() : null;
    for (let i = 0; i < pos.count; i += step) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); xs.push(v.x); ys.push(v.y); zs.push(v.z); if (part) { part.x.push(v.x); part.y.push(v.y); part.z.push(v.z); } }
    const idx = o.geometry.index, n = idx ? idx.count : pos.count, get = j => idx ? idx.getX(j) : j;
    for (let j = 0; j + 2 < n; j += 3 * tstep) {
      a.fromBufferAttribute(pos, get(j)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(pos, get(j + 1)).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(pos, get(j + 2)).applyMatrix4(o.matrixWorld);
      tris.push([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, k]);
    }
  }
  const pct = (arr, p) => { const s = Float64Array.from(arr).sort(); return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]; };
  // units: scan files are normally in metres; guard against centimetre or millimetre files
  let unit = 1; const span = Math.max(pct(xs, .99) - pct(xs, .01), pct(zs, .99) - pct(zs, .01), pct(ys, .99) - pct(ys, .01));
  // ceiling height is the clearest clue (2-4 m), then plan size
  const ySpan = pct(ys, .99) - pct(ys, .01);
  if (ySpan >= 1500 && ySpan <= 8000) unit = 1000; else if (ySpan >= 150 && ySpan <= 800) unit = 100; else if (ySpan > 8) unit = span > 1500 ? 1000 : 100;
  const named = counts.wall >= 3;
  const cell = .05 * unit;
  let yLo = pct(ys, named ? 0 : .01); const band = yLo + .15 * unit;
  const flat = t => { const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2], vx = t[6] - t[0], vy = t[7] - t[1], vz = t[8] - t[2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) > .8 * Math.hypot(nx, ny, nz); };
  // A raw LiDAR mesh (no named walls): read every triangle, since they're only a few cm across.
  // The floor is the lowest level with a good spread of upward-facing surface, plus any level a step or two below it.
  // Rooms are cut apart by the wall surface above the door heads, where doorways and wide openings are closed. With too
  // little mesh that high, walls between knee and head height are used instead, and only narrow doorways come apart.
  let cutWalls = null, rawHigh = false, rawUp = [], rawDn = [], wallSeen = null; // wallSeen: where any upright surface stands, at any height a wall would
  const rawFloor = () => {
    const up = [], dn = [], wl = [], bin = .05 * unit, hUp = new Map(), hDn = new Map(), add = (m, y, v) => { const h = Math.floor(y / bin); m.set(h, (m.get(h) || 0) + v); };
    for (const o of meshes) { const k = kindOf(o); if (k && k !== 'floor') continue;
      const pos = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : pos.count, get = j => idx ? idx.getX(j) : j;
      for (let j = 0; j + 2 < n; j += 3) {
        a.fromBufferAttribute(pos, get(j)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(pos, get(j + 1)).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(pos, get(j + 2)).applyMatrix4(o.matrixWorld);
        const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, len = Math.hypot(nx, ny, nz); if (!len) continue;
        const to = Math.abs(ny) > .8 * len ? (ny > 0 ? up : dn) : Math.abs(ny) < .4 * len ? wl : null; if (!to) continue;
        to.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
        if (to !== wl) add(to === up ? hUp : hDn, (a.y + b.y + c.y) / 3, len / 2);
      } }
    rawUp = up; rawDn = dn; if (!up.length) return [];
    // upward area in 5 cm steps; the main floor is the lowest step with at least a quarter of the biggest step's area
    const most = m => Math.max(...m.values()), at = h => hUp.get(h) || 0, m2 = unit * unit;
    const peak = most(hUp), main = Math.min(...[...hUp].filter(([, v]) => v >= peak * .25).map(([h]) => h));
    // a floor a step or two down (10 to 60 cm) counts from 1.2 m² of it, so a small lower room isn't lost; a big raised one is noted too
    let base = main, top = main; for (let h = main - 2; h >= main - 13; h--) if (at(h) + at(h - 1) >= 1.2 * m2) base = h;
    for (let h = main + 1; h <= base + 13; h++) if (at(h) >= peak * .25) top = h;
    const y0 = yLo = base * bin, y1 = top * bin;
    // the ceiling: the lowest big spread of downward-facing surface above head height
    const tall = new Map([...hDn].filter(([h]) => h * bin - y0 > 1.9 * unit)), ceil = tall.size ? (Math.min(...[...tall].filter(([, v]) => v >= most(tall) * .25).map(([h]) => h)) * bin - y0) / unit : 9;
    const hiBand = [Math.min(2.05, ceil - .25), Math.min(2.45, ceil - .05)];
    // where the floor steps, heights are taken from the lowest floor within a metre
    let near = null;
    const floorAt = k => near ? near[k] : y0;
    const steps = (nu, nw, ci) => { if (top - base < 2) return;
      const N = nu * nw, R = 20, lv = new Float32Array(N).fill(Infinity), t = new Float32Array(N); near = new Float32Array(N);
      for (let i = 0; i < up.length; i += 9) { const y = (up[i + 1] + up[i + 4] + up[i + 7]) / 3; if (y < y0 - bin || y > y1 + bin) continue; const k = ci((up[i] + up[i + 3] + up[i + 6]) / 3, (up[i + 2] + up[i + 5] + up[i + 8]) / 3); if (k >= 0 && k < N) lv[k] = Math.min(lv[k], Math.max(y0, y)); }
      for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { let m = Infinity; for (let q = Math.max(0, i - R); q <= Math.min(nu - 1, i + R); q++) m = Math.min(m, lv[j * nu + q]); t[j * nu + i] = m; }
      for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { let m = Infinity; for (let q = Math.max(0, j - R); q <= Math.min(nw - 1, j + R); q++) m = Math.min(m, t[q * nu + i]); near[j * nu + i] = m === Infinity ? y0 : m; } };
    // wall lines on the grid: the walls sliced level every 8 cm through a height band, so big and small triangles both draw a whole line
    const slice = (band, nu, nw, ci) => { const w = new Uint8Array(nu * nw), s0 = y0 + band[0] * unit, s1 = y1 + band[1] * unit, dy = .08 * unit; let count = 0;
      for (let i = 0; i < wl.length; i += 9) {
        const lo = Math.min(wl[i + 1], wl[i + 4], wl[i + 7]), hi = Math.max(wl[i + 1], wl[i + 4], wl[i + 7]); if (hi < s0 || lo > s1) continue;
        for (let n = Math.max(0, Math.ceil((lo - s0) / dy)); s0 + n * dy <= Math.min(hi, s1); n++) { const y = s0 + n * dy, q = [];
          for (const [p, r] of [[0, 3], [3, 6], [6, 0]]) { const ya = wl[i + p + 1], yb = wl[i + r + 1]; if ((ya < y) === (yb < y)) continue; const f = (y - ya) / (yb - ya); q.push(wl[i + p] + (wl[i + r] - wl[i + p]) * f, wl[i + p + 2] + (wl[i + r + 2] - wl[i + p + 2]) * f); }
          if (q.length < 4) continue;
          const m = Math.ceil(Math.hypot(q[2] - q[0], q[3] - q[1]) / (cell / 2)) + 1; spend(m);
          for (let z = 0; z <= m; z++) { const k = ci(q[0] + (q[2] - q[0]) * z / m, q[1] + (q[3] - q[1]) * z / m); if (k < 0 || k >= w.length || w[k] || y < floorAt(k) + band[0] * unit - 1e-9) continue; w[k] = 1; count++; } } }
      return { w, count }; };
    cutWalls = (nu, nw, ci) => { steps(nu, nw, ci); return rawHigh ? slice(hiBand, nu, nw, ci).w : slice([.9, 1.7], nu, nw, ci).w; };
    wallSeen = (nu, nw, ci) => slice([.3, Math.max(1.7, hiBand[1])], nu, nw, ci).w;
    // enough wall up there? compare the length of wall line at one height in each band
    { let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity; for (let i = 0; i < wl.length; i += 3) { mnx = Math.min(mnx, wl[i]); mxx = Math.max(mxx, wl[i]); mnz = Math.min(mnz, wl[i + 2]); mxz = Math.max(mxz, wl[i + 2]); }
      const nu = Math.ceil((mxx - mnx) / cell) + 1, nw = Math.ceil((mxz - mnz) / cell) + 1, ci = (x, z) => Math.floor((z - mnz) / cell) * nu + Math.floor((x - mnx) / cell);
      if (nu * nw < 6e6 && hiBand[1] > hiBand[0]) { const one = v => slice([v, v - (y1 - y0) / unit], nu, nw, ci).count, h = one((hiBand[0] + hiBand[1]) / 2), l = one(1.3); rawHigh = h > l * .4; } }
    // what shows where a room is: the floor itself, or (cut above the door heads) also furniture tops and the ceiling over it
    const out = [], lo = y0 - bin, hi = rawHigh ? y0 + 1.3 * unit : y1 + bin + .1 * unit, take = (l, ok) => { for (let i = 0; i < l.length; i += 9) if (ok(l[i + 1]) && ok(l[i + 4]) && ok(l[i + 7])) out.push(l.slice(i, i + 9)); };
    take(up, y => y >= lo && y <= hi); if (rawHigh) take(dn, y => y >= y0 + hiBand[0] * unit);
    return out;
  };
  let ft = counts.floor ? tris.filter(t => t[9] === 'floor') : named ? tris.filter(t => (!t[9] || t[9] === 'floor') && t[1] < band && t[4] < band && t[7] < band && flat(t)) : rawFloor();
  if (!ft.length && named) ft = null;
  // floor grid
  let region = null, regionN = 0, nu = 0, nw = 0, x0 = 0, z0 = 0;
  if (ft && ft.length) {
    let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
    for (const t of ft) for (const i of [0, 3, 6]) { mnx = Math.min(mnx, t[i]); mxx = Math.max(mxx, t[i]); mnz = Math.min(mnz, t[i + 2]); mxz = Math.max(mxz, t[i + 2]); }
    x0 = mnx - 2 * cell; z0 = mnz - 2 * cell; nu = Math.ceil((mxx - x0) / cell) + 3; nw = Math.ceil((mxz - z0) / cell) + 3;
    if (nu * nw > 6e6) return null;
    const N = nu * nw, g = new Uint8Array(N), ci = (x, z) => Math.floor((z - z0) / cell) * nu + Math.floor((x - x0) / cell);
    // a cell is floor when its centre lies on a floor triangle (so overlaps don't double count)
    for (const t of ft) {
      const ax = t[0], az = t[2], bx = t[3], bz = t[5], cx = t[6], cz = t[8], den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(den) < 1e-12) continue;
      const i0 = Math.floor((Math.min(ax, bx, cx) - x0) / cell), i1 = Math.floor((Math.max(ax, bx, cx) - x0) / cell), j0 = Math.floor((Math.min(az, bz, cz) - z0) / cell), j1 = Math.floor((Math.max(az, bz, cz) - z0) / cell); spend((i1 - i0 + 1) * (j1 - j0 + 1));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + (i + .5) * cell, z = z0 + (j + .5) * cell;
        const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den;
        if (l1 >= -1e-9 && l2 >= -1e-9 && l1 + l2 <= 1 + 1e-9) g[j * nu + i] = 1; }
    }
    // fill gaps under furniture: anything the outside can't reach is floor
    const out = new Uint8Array(N), st = [];
    for (let i = 0; i < nu; i++) st.push(i, (nw - 1) * nu + i); for (let j = 0; j < nw; j++) st.push(j * nu, j * nu + nu - 1);
    while (st.length) { const k = st.pop(); if (out[k] || g[k]) continue; out[k] = 1; const i = k % nu, j = (k - i) / nu; if (i > 0) st.push(k - 1); if (i < nu - 1) st.push(k + 1); if (j > 0) st.push(k - nu); if (j < nw - 1) st.push(k + nu); }
    const fill = new Uint8Array(N); for (let k = 0; k < N; k++) fill[k] = out[k] ? 0 : 1;
    // walls cut the floor into rooms
    const floorAll = cutWalls ? fill.slice() : null;
    if (cutWalls) { const w = cutWalls(nu, nw, ci); for (let k = 0; k < N; k++) if (w[k]) fill[k] = 0; }
    // chamfer distance (in cells) to the nearest non-floor cell, or to the nearest core cell
    const dist = (src, inside) => { const d = new Float32Array(N); for (let k = 0; k < N; k++) d[k] = inside ? (src[k] ? 1e9 : 0) : (src[k] ? 0 : 1e9);
      for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { const k = j * nu + i; if (!d[k]) continue; let m = d[k]; if (i > 0) m = Math.min(m, d[k - 1] + 1); if (j > 0) m = Math.min(m, d[k - nu] + 1); if (i > 0 && j > 0) m = Math.min(m, d[k - nu - 1] + 1.414); if (i < nu - 1 && j > 0) m = Math.min(m, d[k - nu + 1] + 1.414); d[k] = m; }
      for (let j = nw - 1; j >= 0; j--) for (let i = nu - 1; i >= 0; i--) { const k = j * nu + i; if (!d[k]) continue; let m = d[k]; if (i < nu - 1) m = Math.min(m, d[k + 1] + 1); if (j < nw - 1) m = Math.min(m, d[k + nu] + 1); if (i < nu - 1 && j < nw - 1) m = Math.min(m, d[k + nu + 1] + 1.414); if (i > 0 && j < nw - 1) m = Math.min(m, d[k + nu - 1] + 1.414); d[k] = m; }
      return d; };
    // split the floor into rooms. Named scans: each separate floor piece is a room. Raw meshes: shrink the floor by
    // ~15 cm so small gaps in the wall lines close (~40 cm in the knee-to-head fallback, where doorways up to ~80 cm
    // are still open), label each piece, then grow the pieces back over the floor.
    const lab = new Int32Array(N); let nl = 0;
    const flood = (mask, k0, id) => { const q = [k0]; lab[k0] = id; while (q.length) { const k = q.pop(), i = k % nu; for (const nk of [i > 0 ? k - 1 : -1, i < nu - 1 ? k + 1 : -1, k - nu, k + nu]) if (nk >= 0 && nk < N && mask[nk] && !lab[nk]) { lab[nk] = id; q.push(nk); } } };
    if (named) { for (let k = 0; k < N; k++) if (fill[k] && !lab[k]) flood(fill, k, ++nl); }
    else {
      const R = rawHigh ? 2.5 : 8.5, din = dist(fill, true), core = new Uint8Array(N); for (let k = 0; k < N; k++) core[k] = din[k] > R ? 1 : 0;
      for (let k = 0; k < N; k++) if (core[k] && !lab[k]) flood(core, k, ++nl);
      let front = []; for (let k = 0; k < N; k++) if (lab[k]) front.push(k);
      for (let step = 0; step < R + 2 && front.length; step++) { const nx = []; for (const k of front) { const i = k % nu; for (const nk of [i > 0 ? k - 1 : -1, i < nu - 1 ? k + 1 : -1, k - nu, k + nu]) if (nk >= 0 && nk < N && fill[nk] && !lab[nk]) { lab[nk] = lab[k]; nx.push(nk); } } front = nx; }
      // and back over the strip of floor the walls were drawn on, so rooms reach their walls' faces
      if (floorAll) for (let step = 0; step < (rawHigh ? 1 : 6); step++) { const nx = []; for (let k = 0; k < N; k++) if (floorAll[k] && !lab[k]) { const i = k % nu; for (const nk of [i > 0 ? k - 1 : -1, i < nu - 1 ? k + 1 : -1, k - nu, k + nu]) if (nk >= 0 && nk < N && lab[nk]) { nx.push([k, lab[nk]]); break; } } for (const [k, l] of nx) lab[k] = l; }
    }
    region = lab; regionN = nl;
  }
  const r2 = x => Math.round(x * 100) / 100, cellA = cell * cell / (unit * unit);
  let comps = [], left = 0; // left: pieces of floor too small to be offered as rooms
  if (region) {
    const cnt = new Array(regionN + 1).fill(0); for (let k = 0; k < region.length; k++) if (region[k]) cnt[region[k]]++;
    for (let id = 1; id <= regionN; id++) if (cnt[id] * cellA >= (named ? .8 : 1.2)) comps.push({ id, area: cnt[id] * cellA });
    comps.sort((p, q) => q.area - p.area);
    // one room plus scraps seen through doorways, or a whole floor of rooms
    if (comps.length > 1 && (comps[1].area < 3 && comps[1].area < comps[0].area * .25)) { left = comps.length - 1; comps = comps.slice(0, 1); }
  }
  if (region && !comps.length) return null; // floor found, but no piece big enough to be a room
  // outline points: per room from the floor, or from the walls if there's no floor
  const keep = new Map(comps.map((c, i) => [c.id, i])), pts = comps.map(() => ({ x: [], z: [], y: [] }));
  if (region) { for (let k = 0; k < region.length; k++) { const ix = keep.get(region[k]); if (ix === undefined) continue; const i = k % nu, j = (k - i) / nu; pts[ix].x.push(x0 + (i + .5) * cell); pts[ix].z.push(z0 + (j + .5) * cell); } }
  else { const p = { x: [], z: [], y: [] }; for (const t of tris) if (t[9] === 'wall') for (const i of [0, 3, 6]) { p.x.push(t[i]); p.z.push(t[i + 2]); } if (!p.x.length) return null; pts.push(p); comps = [{ id: 0, area: 0 }]; }
  const ext = (ang, X, Z) => { const cs = Math.cos(ang), sn = Math.sin(ang); let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity; for (let i = 0; i < X.length; i++) { const u = X[i] * cs + Z[i] * sn, w = -X[i] * sn + Z[i] * cs; if (u < u0) u0 = u; if (u > u1) u1 = u; if (w < w0) w0 = w; if (w > w1) w1 = w; } return { u0, u1, w0, w1, du: u1 - u0, dw: w1 - w0 }; };
  // one shared orientation (the tightest fit around the biggest room) so rooms line up on the plan
  const AX = pts[0].x, AZ = pts[0].z; let best = 0, bestA = Infinity;
  for (let d = 0; d < 90; d += 1) { const e = ext(d * Math.PI / 180, AX, AZ), A = e.du * e.dw; if (A < bestA) { bestA = A; best = d; } }
  const b0 = best; for (let d = b0 - 1; d <= b0 + 1; d += .1) { const e = ext(d * Math.PI / 180, AX, AZ), A = e.du * e.dw; if (A < bestA) { bestA = A; best = d; } }
  const ang = best * Math.PI / 180, pad = region ? cell : 0;
  // heights: floor-to-ceiling over each room's own footprint
  if (region) for (let i = 0; i < xs.length; i++) { const ii = Math.floor((xs[i] - x0) / cell), jj = Math.floor((zs[i] - z0) / cell); if (ii < 0 || jj < 0 || ii >= nu || jj >= nw) continue; const ix = keep.get(region[jj * nu + ii]); if (ix !== undefined) pts[ix].y.push(ys[i]); }
  // a doorway's strip of floor sticks out of the room by a wall's thickness: trim thin, short strips off each side
  const trimmed = (X, Z) => {
    const cs = Math.cos(ang), sn = Math.sin(ang), U = X.map((x, k) => x * cs + Z[k] * sn), Wv = X.map((x, k) => -x * sn + Z[k] * cs);
    const cut = V => { let lo = Infinity, hi = -Infinity; for (const v of V) { if (v < lo) lo = v; if (v > hi) hi = v; }
      const nb = Math.max(1, Math.ceil((hi - lo) / cell) + 1), h = new Array(nb).fill(0); for (const v of V) h[Math.floor((v - lo) / cell)]++;
      const nz = h.filter(Boolean).sort((p, q) => p - q), med = nz[nz.length >> 1] || 0, lim = Math.ceil((rawHigh ? .1 : .3) * unit / cell);
      let a = 0, b = nb - 1; for (let k = 0; k < lim && k < nb && h[k] < med * .5; k++) if (h[k + 1] >= med * .5) { a = k + 1; break; }
      for (let k = 0; k < lim && nb - 1 - k > 0 && h[nb - 1 - k] < med * .5; k++) if (h[nb - 2 - k] >= med * .5) { b = nb - 2 - k; break; }
      return [lo + a * cell, lo + (b + 1) * cell - 1e-9]; };
    const [ua, ub] = cut(U), [wa, wb] = cut(Wv); let kept = 0, u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity;
    for (let k = 0; k < U.length; k++) if (U[k] >= ua - 1e-9 && U[k] <= ub && Wv[k] >= wa - 1e-9 && Wv[k] <= wb) { kept++; u0 = Math.min(u0, U[k]); u1 = Math.max(u1, U[k]); w0 = Math.min(w0, Wv[k]); w1 = Math.max(w1, Wv[k]); }
    return { u0, w0, du: u1 - u0, dw: w1 - w0, kept };
  };
  // A raw mesh: each room's own ceiling level less its own floor level, from the surfaces over its footprint. The spread of
  // every point would add a stairwell, a light fitting or noise. Two levels a metre or more apart are never both ceilings here:
  // the lower counts, so a floor above can't be measured through.
  const level = (list, ix, ok, pick) => { const h = new Map(), bin = .05 * unit;
    for (let i = 0; i < list.length; i += 9) { const y = (list[i + 1] + list[i + 4] + list[i + 7]) / 3; if (!ok(y)) continue;
      const k = Math.floor(((list[i + 2] + list[i + 5] + list[i + 8]) / 3 - z0) / cell) * nu + Math.floor(((list[i] + list[i + 3] + list[i + 6]) / 3 - x0) / cell); if (keep.get(region[k]) !== ix) continue;
      const a = Math.abs((list[i + 5] - list[i + 2]) * (list[i + 6] - list[i]) - (list[i + 3] - list[i]) * (list[i + 8] - list[i + 2])) / 2, b = Math.floor(y / bin), q = h.get(b) || [0, 0]; q[0] += a; q[1] += a * y; h.set(b, q); }
    const near = (b, w = 1) => { let a = 0, ay = 0; for (let k = b - w; k <= b + w; k++) { const q = h.get(k); if (q) { a += q[0]; ay += q[1]; } } return [a, ay]; };
    const all = [...h.keys()].sort((p, q) => p - q), most = Math.max(0, ...all.map(b => near(b)[0])), big = all.filter(b => near(b)[0] >= most * .25);
    if (!big.length) return null;
    const [a, ay] = near(pick(big, b => near(b)[0]), 3); return { y: ay / a, a }; };
  const top = lim => (bs, area) => bs.filter(b => b - bs[0] <= lim).reduce((m, b) => area(b) > area(m) + 1e-9 ? b : m); // the biggest within lim steps of the lowest
  const surfaceH = (ix, area) => { if (!region || !rawUp.length) return 0;
    const f = level(rawUp, ix, y => y < yLo + .8 * unit, top(6)), c = f && level(rawDn, ix, y => y > f.y + 1.8 * unit, top(20));
    return c && c.a >= Math.max(.5, area * .15) * unit * unit ? (c.y - f.y) / unit : 0; }; // too little ceiling seen: the walls' height stands in
  const rooms = comps.map((c, i) => {
    const e = region ? trimmed(pts[i].x, pts[i].z) : ext(ang, pts[i].x, pts[i].z), yy = region ? pts[i].y : ys;
    if (region) c.area = e.kept * cellA;
    const H = surfaceH(i, c.area) || (yy.length > 20 ? (pct(yy, named ? 1 : .99) - pct(yy, named ? 0 : .01)) / unit : 0);
    const du = r2((e.du + pad) / unit), dw = r2((e.dw + pad) / unit), rect = r2(du * dw);
    return { id: c.id, u: du, w: dw, L: Math.max(du, dw), W: Math.min(du, dw), H: r2(H), area: r2(c.area || rect), rect, u0: (e.u0 - pad / 2) / unit, w0: (e.w0 - pad / 2) / unit };
  }).filter(r => r.L > 0 && r.W > 0);
  if (!rooms.length) return null;
  const mu = Math.min(...rooms.map(r => r.u0)), mw = Math.min(...rooms.map(r => r.w0));
  for (const r of rooms) { r.px = r2(r.u0 - mu); r.py = r2(r.w0 - mw); r.irregular = !!region && r.rect - r.area > (rawHigh ? Math.max(r.rect * .04, .15) : Math.max(r.rect * .06, .6)); } // cut above the door heads, the area is close enough to use for small differences too
  const single = rooms.length === 1;
  if (named && region) namedGeo(rooms, parts, ang, unit, yLo / unit);
  const raw = !named && !counts.floor;
  const wallAt = raw && region && wallSeen ? wallSeen(nu, nw, (x, z) => Math.floor((z - z0) / cell) * nu + Math.floor((x - x0) / cell)) : null;
  if (raw && region) for (const r of rooms) { rawGeo(r, region, nu, nw, x0, z0, cell, ang, unit, wallAt); r.two = r.area > 20 || r.L > 6.5; }
  for (const r of rooms) delete r.id;
  return { rooms, single, floorFound: !!region, named, doors: named && single ? counts.door.size : null, windows: named && single ? counts.window.size : null, unit, raw, low: raw && !rawHigh, left, ...rooms[0], y: yLo / unit };
}
// A raw scan's room outline: the edge of its floor cells, traced, straightened and turned into the room's own frame
// (x along u from the room's corner). The room's wall area is worked out in dims(), from this outline.
function rawGeo(r, lab, nu, nw, x0, z0, cell, ang, unit, wallAt) {
  const id = r.id, inR = (i, j) => i >= 0 && j >= 0 && i < nu && j < nw && lab[j * nu + i] === id;
  // directed boundary edges around the room's cells, keyed by their start corner
  const next = new Map(), key = (i, j) => j * (nu + 1) + i;
  for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { if (!inR(i, j)) continue;
    if (!inR(i, j - 1)) next.set(key(i, j), key(i + 1, j));
    if (!inR(i + 1, j)) next.set(key(i + 1, j), key(i + 1, j + 1));
    if (!inR(i, j + 1)) next.set(key(i + 1, j + 1), key(i, j + 1));
    if (!inR(i - 1, j)) next.set(key(i, j + 1), key(i, j)); }
  // the longest loop is the outside edge (inner loops are holes, such as a chimney breast in the middle)
  const seen = new Set(); let best = [];
  for (const k0 of next.keys()) { if (seen.has(k0)) continue; const loop = []; let k = k0; while (k !== undefined && !seen.has(k)) { seen.add(k); loop.push(k); k = next.get(k); } if (loop.length > best.length) best = loop; }
  if (best.length < 4) return;
  // how far round the edge there's no wall: a long gap means the scan only covers part of the room
  if (wallAt) { const R = 4, bare = best.map(k => { const i = k % (nu + 1), j = (k - i) / (nu + 1); for (let y = Math.max(0, j - R); y < Math.min(nw, j + R); y++) for (let x = Math.max(0, i - R); x < Math.min(nu, i + R); x++) if (wallAt[y * nu + x]) return 0; return 1; });
    let run = 0, mx = 0; for (const x of [...bare, ...bare]) mx = Math.max(mx, run = x ? run + 1 : 0); r.open = Math.min(mx, bare.length) * cell / unit >= 1.2; }
  // corners of the cell outline (grid units), then square it off: the shortest jog under 30 cm is taken out by moving
  // the shorter of its two side walls onto the line of the longer, until none is left. A room scanned square to its
  // walls (the grid follows the main wall angle) comes out as clean right-angled walls, not a staircase.
  let q = best.map(k => { const i = k % (nu + 1); return [i, (k - i) / (nu + 1)]; });
  const tidy = () => { let ch = true; while (ch && q.length > 4) { ch = false; for (let i = 0; i < q.length; i++) { const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length];
    if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) { q.splice(i, 1); ch = true; break; } } } };
  tidy();
  const tol = .3 / (cell / unit), len = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  for (let guard = 0; q.length > 4 && guard < 500; guard++) {
    const m = q.length; let bi = -1, bl = Infinity;
    for (let i = 0; i < m; i++) { const l = len(q[i], q[(i + 1) % m]); if (l < bl) { bl = l; bi = i; } }
    if (bl >= tol) break;
    const i0 = (bi + m - 1) % m, i1 = bi, i2 = (bi + 1) % m, i3 = (bi + 2) % m, ax = q[i1][0] === q[i2][0] ? 1 : 0; // the jog changes coordinate ax; both side walls are moved to one value of it
    const pre = len(q[i0], q[i1]), post = len(q[i2], q[i3]), v = pre >= post ? q[i1][ax] : q[i2][ax];
    for (const k of [i0, i1, i2, i3]) q[k] = ax ? [q[k][0], v] : [v, q[k][1]];
    q = q.filter((p, i) => i === 0 || p[0] !== q[i - 1][0] || p[1] !== q[i - 1][1]); if (q.length > 1 && q[0][0] === q[q.length - 1][0] && q[0][1] === q[q.length - 1][1]) q.pop();
    tidy();
  }
  const cs = Math.cos(ang), sn = Math.sin(ang);
  let pts = q.map(([i, j]) => { const x = x0 + i * cell, z = z0 + j * cell; return [(x * cs + z * sn) / unit - r.u0, (-x * sn + z * cs) / unit - r.w0]; });
  if (pts.length < 3) return;
  const r3 = x => Math.round(x * 1000) / 1000; pts = pts.map(([u, w]) => [r3(Math.min(r.u, Math.max(0, u))), r3(Math.min(r.w, Math.max(0, w)))]);
  let perim = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; perim += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const H = r.H > 1.8 && r.H < 5 ? r.H : 2.4;
  r.geo = { shape: pts, doors: [], windows: [], dsz: [], wsz: [], walls: Math.round(perim * H * .9 * 10) / 10, perim: Math.round(perim * 10) / 10, raw: true };
}
// Named parts (as Apple's RoomPlan gives) give each room its exact wall area less doors, windows and
// openings, its skirting length, and where its doors and windows are. Each part is laid flat as a line along its
// longest side; a wall counts for every room it bounds (both faces get painted), clipped to that room's length.
function namedGeo(rooms, parts, ang, unit, yFloor = 0) {
  const cs = Math.cos(ang), sn = Math.sin(ang), segs = [];
  for (const q of parts.values()) {
    if (q.x.length < 2) continue;
    const U = q.x.map((x, i) => (x * cs + q.z[i] * sn) / unit), W = q.x.map((x, i) => (-x * sn + q.z[i] * cs) / unit);
    const mn = a => a.reduce((m, v) => Math.min(m, v), Infinity), mx = a => a.reduce((m, v) => Math.max(m, v), -Infinity);
    const u0 = mn(U), u1 = mx(U), w0 = mn(W), w1 = mx(W), h = (mx(q.y) - mn(q.y)) / unit;
    // rooms share one orientation, so walls run along u or along w
    const alongU = u1 - u0 >= w1 - w0, mid = alongU ? (w0 + w1) / 2 : (u0 + u1) / 2;
    segs.push({ k: q.k, alongU, a: alongU ? u0 : w0, b: alongU ? u1 : w1, mid, h: h > 0 ? h : 0, y0: mn(q.y) / unit });
  }
  const r3 = x => Math.round(x * 1000) / 1000, near = .3;
  for (const r of rooms) {
    const doors = [], windows = [], dsz = [], wsz = []; let wallM2 = 0, holeM2 = 0, run = 0, doorRun = 0, nd = 0, nwin = 0;
    for (const sg of segs) {
      // the room's frame: u from r.u0 over r.u, w from r.w0 over r.w
      const lo = sg.alongU ? r.u0 : r.w0, len = sg.alongU ? r.u : r.w, plo = sg.alongU ? r.w0 : r.u0, plen = sg.alongU ? r.w : r.u;
      const p = sg.mid - plo; if (p < -near || p > plen + near) continue;          // not on this room's edge
      const edge = Math.min(Math.abs(p), Math.abs(p - plen)) <= near;               // on one of its walls, not across the room
      const a = Math.max(sg.a - lo, 0), b = Math.min(sg.b - lo, len), l = b - a; if (l < .1) continue;
      const pt = Math.min(Math.max(p, 0), plen), seg = sg.alongU ? [r3(a), r3(pt), r3(b), r3(pt)] : [r3(pt), r3(a), r3(pt), r3(b)];
      if (sg.k === 'wall') { if (!edge) continue; wallM2 += l * sg.h; run += l; }
      else if (edge) {
        holeM2 += l * sg.h;
        if (sg.k === 'door') { doors.push(seg); dsz.push([r3(l), r3(sg.h)]); doorRun += l; nd++; }
        else if (sg.k === 'window') { windows.push(seg); wsz.push([r3(l), r3(sg.h), r3(Math.max(0, sg.y0 - yFloor))]); nwin++; }
        else doorRun += l;
      }
    }
    if (run > 0) { r.geo = { shape: null, doors, windows, dsz, wsz, walls: Math.round(Math.max(0, wallM2 - holeM2) * 10) / 10, perim: Math.round(Math.max(0, run - doorRun) * 10) / 10 }; r.doors = nd; r.windows = nwin; }
  }
}


// pick the room by hand (the scan card's Change room button)
async function readScanSizes(P, s, roomId) {
  const m = modal(`<h3>Reading the scan…</h3><p class="hint">This takes a few seconds for a big scan.</p>`);
  let res = null, err = '';
  try {
    const T = await import('./vendor/three-bundle.js');
    res = analyseScan(T, (await loadScanGltf(T, s, { bare: true })).scene);
  } catch (e) { err = e; }
  if (!m.open) return;
  if (!res || !res.L || !res.W) {
    m.innerHTML = `<button class="mclose" aria-label="Close">${ic('x')}</button><h3>Couldn't read sizes</h3><p>${err ? scanErr(err) : 'No floor or walls were found in this scan. Scan again and include the floor and the walls.'}</p><p class="hint">The scan is still saved and you can view it in 3D.</p>`;
    m.querySelector('.mclose').onclick = () => { m.close(); render(); }; return;
  }
  const irregular = !!res.irregular;
  const big = res.area > 45 || res.L > 12;
  const sel = roomId || s.roomId || '';
  m.innerHTML = `<button class="mclose" aria-label="Close">${ic('x')}</button><h3>Sizes from the scan</h3>
  <div class="kv">
    <div><span>Length</span>${res.L.toFixed(2)} m</div>
    <div><span>Width</span>${res.W.toFixed(2)} m</div>
    <div><span>Height</span>${res.H > 1.8 && res.H < 5 ? res.H.toFixed(2) + ' m' : 'not read, so the room keeps its height'}</div>
    <div><span>Floor area</span>${res.area.toFixed(1)} m²${irregular ? ` <small class="muted">(L × W is ${res.rect.toFixed(1)} m²)</small>` : ''}</div>
    ${res.named ? `<div><span>Doors</span>${res.doors}</div><div><span>Windows</span>${res.windows}</div>` : ''}
  </div>
  ${big ? `<div class="callout a">This looks bigger than one room. For sizes, scan one room at a time.</div>` : ''}
  ${res.unit !== 1 ? `<div class="callout a">The file wasn't in metres, so it was converted. Check the sizes look right.</div>` : ''}
  <p class="hint">${res.raw ? 'This is a plain 3D mesh, read in 5 cm steps.' : 'Scans are usually within a few centimetres.'} Check anything you'll order to size, such as a kitchen or windows, with a tape.</p>
  <form id="scform">
    <label>Put these sizes in<select name="room" id="scroom">${!sel && P.rooms.length ? '<option value="" selected disabled>Choose a room…</option>' : ''}${P.rooms.map(r => `<option value="${r.id}" ${r.id === sel ? 'selected' : ''}>${esc(r.name)} (${esc(r.floor || '')})</option>`).join('')}<option value="new" ${!sel && !P.rooms.length ? 'selected' : ''}>New room…</option></select></label>
    <p class="hint" id="scnow"></p>
    <div id="scnew" hidden><label>Room name<input name="name" placeholder="e.g. Back bedroom"></label>
      <div class="row2"><label>Type<select name="type">${Object.entries(ROOM_TYPES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></label>
      <label>Floor<select name="floor">${FLOORS.map(f => `<option>${f}</option>`).join('')}</select></label></div></div>
<label id="sckeep" style="display:flex;gap:10px;align-items:center;font-weight:500" hidden><input type="checkbox" name="clearArea" checked style="width:auto"> Clear this room's old floor area (<span id="scold"></span> m²) so the new sizes count</label>
        ${irregular ? `<label style="display:flex;gap:10px;align-items:center;font-weight:500"><input type="checkbox" name="useArea" checked style="width:auto"> Not a plain rectangle: use ${res.area.toFixed(1)} m² as the floor area</label>` : ''}
    <div class="btnrow"><button class="btn primary" type="submit">${ic('check')} Use these sizes</button><button class="btn" type="button" id="sccancel">Not now</button></div>
  </form>`;
  const f = m.querySelector('#scform'), rs = m.querySelector('#scroom'), nw = m.querySelector('#scnew');
  const sync = () => { nw.hidden = rs.value !== 'new'; const cur = P.rooms.find(x => x.id === rs.value), cd = cur && dims(cur), ov = cur?.areaOverride; m.querySelector('#scnow').textContent = !cur ? '' : cd.has ? `You have ${sizeTxt(cd)}${cur.sizeOk ? ', which you confirmed' : ''}. The scan replaces it.` : 'This room has no size yet.'; const k = m.querySelector('#sckeep'); k.hidden = irregular || !dnum(ov); m.querySelector('#scold').textContent = ov || ''; }; rs.onchange = sync; sync();
  m.querySelector('.mclose').onclick = () => { m.close(); render(); };
  m.querySelector('#sccancel').onclick = () => { m.close(); render(); };
  let saving = false;
  f.onsubmit = async ev => {
    ev.preventDefault();
    if (saving) return; saving = true; f.querySelector('button[type=submit]').disabled = true;
    const fd = Object.fromEntries(new FormData(f));
    if (!fd.room) { saving = false; f.querySelector('button[type=submit]').disabled = false; alert('Choose which room these sizes are for.'); return; }
    let r;
    if (fd.room === 'new') {
      r = { id: uid(), propertyId: P.p.id, name: (fd.name || '').trim() || 'Scanned room', type: fd.type, floor: fd.floor, height: 2.4, order: P.rooms.length };
    } else r = P.rooms.find(x => x.id === fd.room);
    if (!r) { saving = false; f.querySelector('button[type=submit]').disabled = false; return; }
    const was = fd.room === 'new' ? null : plain(r), link = [s.roomId, s.links];
    r.length = res.L.toFixed(2); r.width = res.W.toFixed(2); if (res.H > 1.8 && res.H < 5) r.height = res.H.toFixed(2);
    if (irregular && fd.useArea) { r.areaOverride = res.area.toFixed(1); r.areaSrc = 'scan'; } else if (irregular || fd.clearArea) { r.areaOverride = ''; r.areaSrc = ''; }
    if (res.named) { if (res.doors) r.doors = String(res.doors); if (res.windows) r.windows = String(res.windows); }
    r.sizeOk = true; r.sizeSrc = 'scan';
    try { await saveRec('rooms', r); } catch (e) { alert('Could not save the sizes: ' + (e?.message || e)); saving = false; f.querySelector('button[type=submit]').disabled = false; return; }
    s.roomId = r.id; s.links = [r.id]; await db.put('scans', s).catch(() => {}); const now = plain(r);
    m.close(); toast(`Sizes added to ${r.name}`, { label: 'Undo', ms: UNDO_MS, within: P.p.id, fn: async () => { await undoRooms(P.p.id, [[was, now]]); [s.roomId, s.links] = link; if (await db.get('scans', s.id)) await db.put('scans', s).catch(() => {}); render(); } }, photosNext(P, s)); render();
  };
}


// ---------- costs: actual spend against the estimate ----------
const COST_CATS = [['labour', 'Labour'], ['materials', 'Materials'], ['skip', 'Skips and waste'], ['fees', 'Certificates and fees'], ['other', 'Other works costs'], ['purchase', 'Purchase: SDLT, legal, auction fees'], ['holding', 'Holding: council tax, utilities, insurance'], ['finance', 'Finance: bridge interest and fees']];
const NON_WORKS = ['purchase', 'holding', 'finance'];
const isWorksCost = x => !NON_WORKS.includes(x.cat);
// money actually spent on the works so far: builder payments plus works receipts, up to today
const spentOf = (P, R) => { const W = R.filter(isWorksCost); P.recDue = sumAmt(W.filter(isDue)); return sumAmt(paidPays(P.p)) + sumAmt(W.filter(x => !isDue(x))); };
// Everything spent and still to come on the works. The forecast is the contract with the builder you have now, extras in, plus receipts. Money paid to a builder who is no longer the chosen
// one is spent, so it is in spent, but it buys nothing in this contract: it stands on its own (old). A payment still due to them is in neither
function moneyOf(P, R) {
  const W = R.filter(isWorksCost), chosen = (P.p.builders || []).find(b => b.id === P.p.contractor), prev = x => !!chosen && !!x.builderId && x.builderId !== chosen.id, now = paidPays(P.p), later = duePays(P.p);
  const paid = sumAmt(now), old = sumAmt(now.filter(prev)), oldDue = sumAmt(later.filter(prev)), due = sumAmt(later) - oldDue, rec = sumAmt(W.filter(x => !isDue(x))), recDue = sumAmt(W.filter(isDue)), contract = chosen ? contractSum(P) : 0;
  const forecast = Math.max(contract, paid - old + due) + rec + recDue, names = L => andList([...new Set(L.filter(prev).map(x => paidTo(P.p.builders || [], x) || 'another builder'))]);
  return { chosen, contract, paid, due, old, oldDue, rec, recDue, spent: paid + rec, forecast, whole: forecast + old, oldNames: names(now), dueNames: names(later) };
}
// whole: with the forecast beside it
const prevTxt = (P, M, whole) => [M.old && `${gbp(M.old)} paid to another builder (${esc(M.oldNames)}). It is money spent, but it isn't part of ${esc(M.chosen.name || 'your builder')}'s contract${whole ? ` or the forecast. With it, the job comes to ${gbp(M.whole)}` : ''}.`,
  M.oldDue && `${gbp(M.oldDue)} is still down as due to ${esc(M.dueNames)}, who isn't your chosen builder now. It isn't counted${whole ? ' in the forecast' : ''}. Delete it under Payments${whole ? ' in Builders' : ''} if you won't be paying it.`].filter(Boolean).join(' ');
// The works against the budget, on every screen: the estimate, and once there is a builder the forecast too, each by name, so two screens can't seem to disagree
// One line a figure, each labelled with what it is and coloured by whether it is over or under the budget. Works, Overview and Costs all use these lines
function budgetLines(t, M, budget, cont = 0) {
  if (!budget) return { tone: '', L: [] };
  const say = (l, v, id) => `<small class="bline ${Math.round(v) > budget ? 'bad' : 'okc'}"${id ? ` data-bl="${id}"` : ''}><b>${l}:</b> ${gbp(v)}, ${gbp(Math.abs(v - budget))} ${Math.round(v) > budget ? 'over' : 'under'} the ${gbp(budget)} budget.</small>`, f = M.contract > 0, more = Math.round(M.whole) !== Math.round(M.contract);
  return { tone: !t.sub ? '' : Math.round(t.total) > budget ? 'bad' : 'good', L: [t.sub ? say('Our estimate', t.total, 'est') : `<small class="bline" data-bl="est">${gbp(budget)} budget, nothing priced yet.</small>`, f && say(`Contract${more ? ` plus extras and receipts${M.old ? ', and the builder before' : ''}` : ''}`, M.whole, 'con'), f && num(cont) > 0 && say(`Contract with ${num(cont)}% contingency`, M.contract * (1 + num(cont) / 100), 'cont')].filter(Boolean) };
}
// The lines under a budget tile. On a narrow phone (320 px) only the first shows, and the rest are one tap away (v55): the tile isn't most of a screen tall
const blMore = n => `${n} more line${n === 1 ? '' : 's'}`;
const blHtml = L => !L.length ? '' : `<br>${L[0]}${L.length > 1 ? `<button type="button" class="blmore" aria-expanded="false">${blMore(L.length - 1)}</button><span class="blrest">${L.slice(1).map(x => `<br>${x}`).join('')}</span>` : ''}`;
document.addEventListener('click', e => { const b = e.target.closest?.('.blmore'); if (!b) return; const rest = b.nextElementSibling, open = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', String(open)); rest?.classList.toggle('open', open); b.textContent = open ? 'Fewer lines' : blMore(rest?.querySelectorAll('.bline').length || 0); });
const worksSpent = async P => spentOf(P, await db.byProp('receipts', P.p.id).catch(() => []));
async function tabCosts(P, el) {
  const prefs = await getPrefs();
  const Rall = (await db.byProp('receipts', P.p.id).catch(() => [])).sort((a, b) => a.created.localeCompare(b.created)), pays = P.p.payments || [], B = P.p.builders || [];
  const R = Rall.filter(x => isWorksCost(x) && !isDue(x)), Rnon = Rall.filter(x => !isWorksCost(x) && !isDue(x)), Rdue = Rall.filter(isDue), recDue = sumAmt(Rdue.filter(isWorksCost));
  const t = worksTotals(P, prefs);
  const M = moneyOf(P, Rall), { chosen, paid, rec, spent, forecast } = M, due = M.due + recDue;
  const nonBy = {}; for (const x of Rnon) nonBy[x.cat] = (nonBy[x.cat] || 0) + num(x.amount);
  const roomById = Object.fromEntries(P.rooms.map(r => [r.id, r]));
  const wById = Object.fromEntries(P.works.map(w => [w.id, w]));
  const sectionOf = x => x.workId ? (wById[x.workId]?.roomId || 'house') : (x.roomId || 'house');
  const sec = {}; for (const x of R) { const k = sectionOf(x); sec[k] = (sec[k] || 0) + num(x.amount); }
  const estBy = {}; for (const w of P.works) { const k = w.roomId || 'house'; estBy[k] = (estBy[k] || 0) + lineCost(w, roomById[w.roomId]); }
  const byCat = {}; for (const x of [...R, ...Rnon]) byCat[x.cat || 'other'] = (byCat[x.cat || 'other'] || 0) + num(x.amount);
  if (paid) byCat.builder = paid;
  const list = [...Rall.map(x => ({ ...x, kind: 'r', due: isDue(x) })), ...pays.map(x => ({ ...x, kind: 'p', supplier: paidTo(B, x) || 'Builder', cat: 'builder', due: isDue(x) }))].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const ph = id => P.photos.find(p => p.id === id);
  const catLabel = k => k === 'builder' ? 'Builder payments' : (COST_CATS.find(c => c[0] === k)?.[1] || 'Other');
  el.innerHTML = `
  <div class="stats">
    <div class="stat"><span>${gbp(t.total)}</span>estimate incl. contingency${gl('contingency')}</div>
    <div class="stat"><span>${gbp(spent)}</span>spent so far<br><small>${gbp(paid)} builder · ${gbp(rec)} receipts${due ? ` · ${gbp(due)} due later` : ''}</small></div>
    <div class="stat ${forecast > t.total ? 'bad' : 'good'}"><span>${gbp(forecast)}</span>forecast final cost${gl('forecast')}<br><small>${chosen ? 'contract + extras' : 'no builder chosen yet'}</small></div>
    ${chosen ? `<div class="stat ${forecast > t.total ? 'bad' : 'good'}"><span>${gbp(Math.abs(t.total - forecast))}</span>${forecast > t.total ? 'over' : 'under'} estimate</div>` : `<div class="stat"><span>${t.total ? Math.round(spent / t.total * 100) : 0}%</span>of the estimate spent<br><small>choose a builder for a forecast</small></div>`}
    ${num(P.p.budget) ? `<div class="stat ${(chosen ? M.whole : t.total) > num(P.p.budget) ? 'bad' : 'good'}" id="wbudget"><span>${gbp(num(P.p.budget))}</span>works budget${blHtml(budgetLines(t, chosen ? M : { ...M, contract: 0 }, num(P.p.budget), prefs.contingency).L)}</div>` : ''}
    ${M.old ? `<div class="stat" id="oldstat"><span>${gbp(M.old)}</span>paid to another builder<br><small>in spent so far, not in the forecast</small></div>` : ''}
  </div>
  ${prevTxt(P, M, 1) ? `<p class="hint" id="oldpaid">${prevTxt(P, M, 1)}</p>` : ''}
  ${Rnon.length ? `<div class="kv">${NON_WORKS.filter(k => nonBy[k]).map(k => `<div><span>${esc(COST_CATS.find(c => c[0] === k)[1])}</span>${gbp(nonBy[k])}</div>`).join('')}</div><p class="hint">Purchase, holding and finance costs are kept out of the works figures above. The Deal tab shows them as "Actual so far" next to its estimates.</p>` : ''}
  <form id="rcf" class="card form rcf">
    <b>Add a receipt or invoice</b>
    <div class="row2"><label>Amount £<input name="amount" inputmode="decimal" required></label><label>Date<input name="date" type="date" value="${today()}"></label></div>
    <label>Supplier<input name="supplier" list="suppliers" placeholder="e.g. Screwfix, Toolstation, electrician"></label>
    <datalist id="suppliers">${[...new Set(Rall.filter(isWorksCost).map(x => x.supplier).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <label>What for<input name="desc" placeholder="e.g. paint and fillers"></label>
    <div class="row2"><label>Type<select name="cat">${COST_CATS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
    <label>Room / item<select name="link"><option value="">Whole house</option>${P.rooms.map(r => `<option value="r:${r.id}">${esc(r.name)}</option>`).join('')}${P.works.length ? `<optgroup label="Works item">${P.works.map(w => `<option value="w:${w.id}">${esc((roomById[w.roomId]?.name || 'House') + ': ' + w.desc)}</option>`).join('')}</optgroup>` : ''}</select></label></div>
    <div class="btnrow grow"><button class="btn primary" name="go" value="photo">${ic('camera')} Save with photo</button><button class="btn" name="go" value="plain">Save</button></div>
  </form>
  ${list.length ? `<h3>Spend log</h3><div class="cards">${list.map(x => { const p = x.photoId && ph(x.photoId);
    return `<div class="card rc">${p ? `<img src="${photoUrl(p)}" data-view="${p.id}" alt="">` : `<span class="rc-ico">${ic(x.kind === 'p' ? 'hard-hat' : 'receipt')}</span>`}<div><b>${gbp(num(x.amount))}</b> <span class="muted">${esc(x.supplier || '')}</span><small>${x.due ? '<b class="warn">Due</b> ' : ''}${dmy(x.date)} · ${esc(catLabel(x.cat))}${x.desc ? ' · ' + esc(x.desc) : ''}${x.kind === 'r' && sectionOf(x) !== 'house' ? ' · ' + esc(roomById[sectionOf(x)]?.name || '') : ''}</small></div>
      ${x.kind === 'r' ? `<button class="x" data-rdel="${x.id}" aria-label="Delete receipt">${ic('trash-2')}</button>` : ''}</div>`; }).join('')}</div>
    <h3>By type</h3><div class="kv">${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><span>${esc(catLabel(k))}</span>${gbp(v)}</div>`).join('')}</div>
    ${Object.keys(sec).length ? `<h3>Receipts against the estimate</h3><div class="tablewrap"><table class="wt"><thead><tr><th>Section</th><th class="n">Estimate</th><th class="n">Receipts</th></tr></thead><tbody>${Object.entries(sec).map(([k, v]) => `<tr><td>${k === 'house' ? 'Whole house' : esc(roomById[k]?.name || '?')}</td><td class="n">${gbp(estBy[k] || 0)}</td><td class="n ${v > (estBy[k] || 0) ? 'bad' : ''}">${gbp(v)}</td></tr>`).join('')}</tbody></table></div>
    <p class="hint">Receipts are on top of the builder's price, so this shows where extras and materials you bought yourself are going.</p>` : ''}
    <button class="btn block" id="rccsv">${ic('download')} Spend log CSV for your accountant</button>` : `<p class="hint">Log every invoice and receipt here as you go. With the builder payments from the Builders tab, it gives you the real cost for the refinance and for your accounts.</p>`}${glWords(['holding', 'refi', 'bridge', 'retention'])}`;
  const f = el.querySelector('#rcf'), drop = keepDraft(f, `receipt:${P.p.id}`);
  f.onsubmit = async e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(f)), mode = e.submitter?.value || 'plain';
    if (!num(fd.amount)) { toast('Enter the amount'); return; }
    const x = { id: uid(), propertyId: P.p.id, date: fd.date || today(), amount: num(fd.amount), supplier: fd.supplier.trim(), desc: fd.desc.trim(), cat: fd.cat, created: new Date().toISOString() };
    if (fd.link.startsWith('w:')) x.workId = fd.link.slice(2); else if (fd.link.startsWith('r:')) x.roomId = fd.link.slice(2);
    await db.put('receipts', x); drop(); // saved before the camera opens, so nothing is lost if iOS closes the app
    if (mode === 'photo') {
      const files = await pickPhotos();
      if (files.length) { const pid = uid(); await savePhotoFiles(files.slice(0, 1), { id: pid, propertyId: P.p.id, roomId: x.roomId || null, stage: 'receipt', prompt: x.supplier || 'Receipt' }); if (await db.get('photos', pid)) { x.photoId = pid; await db.put('receipts', x); } }
    }
    toast('Receipt saved'); render();
  };
  el.querySelectorAll('[data-rdel]').forEach(b => b.onclick = async () => { const x = Rall.find(y => y.id === b.dataset.rdel); if (x) delUndo('receipts', x, 'Receipt'); });
  const csv = el.querySelector('#rccsv');
  if (csv) csv.onclick = () => {
    const rows = [['Date', 'Supplier', 'Description', 'Type', 'Room / item', 'Amount', 'Property']];
    const put = x => rows.push([x.date, x.supplier, x.desc || '', catLabel(x.cat), x.kind === 'r' ? (x.workId ? wById[x.workId]?.desc : roomById[x.roomId]?.name) || 'Whole house' : 'Builder contract', num(x.amount).toFixed(2), P.p.address]);
    list.slice().reverse().filter(x => !x.due).forEach(put);
    rows.push([], ['', '', '', '', 'Total', (spent + Rnon.reduce((t, x) => t + num(x.amount), 0)).toFixed(2)]);
    if (list.some(x => x.due)) { rows.push([], ['Due later, not in the total']); list.slice().reverse().filter(x => x.due).forEach(put); }
    saveCsv(rows, `${slug(P.p.address)}-spend`);
  };
  bindViewer(P);
}

// ---------- voice notes ----------
const voiceUrls = new Map();
const voiceUrl = v => { if (!voiceUrls.has(v.id) && v.blob instanceof Blob) voiceUrls.set(v.id, URL.createObjectURL(v.blob)); return voiceUrls.get(v.id) || ''; };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
async function voiceHtml(P, roomId) {
  const vs = (await db.byProp('voice', P.p.id).catch(() => [])).filter(v => (v.roomId || null) === (roomId || null)).sort((a, b) => a.created.localeCompare(b.created));
  return `<div class="voice">${vs.map(v => `<div class="vnote"><audio controls preload="none" src="${voiceUrl(v)}"></audio><small>${dmy(v.created)} ${new Date(v.created).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · ${mmss(v.dur || 0)}</small><button class="x" data-vdel="${v.id}" aria-label="Delete voice note">${ic('trash-2')}</button></div>`).join('')}
    <button class="btn" data-vrec="${roomId || ''}">${ic('mic')} Record a voice note</button></div>`;
}
function bindVoice(P, root) {
  root.querySelectorAll('[data-vdel]').forEach(b => b.onclick = async () => { const v = await db.get('voice', b.dataset.vdel); if (v) delUndo('voice', v, 'Voice note'); });
  root.querySelectorAll('[data-vrec]').forEach(b => b.onclick = () => recordVoice(P, b.dataset.vrec || null));
}
async function mountVoice(P, el, roomId) { if (!el) return; el.innerHTML = await voiceHtml(P, roomId); if (el.isConnected) bindVoice(P, el); }
async function recordVoice(P, roomId) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { alert('Voice recording needs iOS 14.5 or later.'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { alert(e.name === 'NotAllowedError' ? 'Microphone access was refused. On iPhone: Settings → Safari → Microphone → Ask, then try again (the app will ask once).' : 'Could not start the microphone: ' + (e.message || e.name)); return; }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
  let rec; const chunks = [], t0 = Date.now();
  try { rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 }); }
  catch (e) { stream.getTracks().forEach(t => t.stop()); alert('Recording isn\'t supported here: ' + e.message); return; }
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const m = modal(`<h3><span class="recdot"></span>Recording</h3><p class="vtime" id="vt">0:00</p><p class="hint">Up to 5 minutes. Say the room and what you see.</p><div class="btnrow"><button class="btn" id="vcancel">Cancel</button><button class="btn primary" id="vstop">${ic('square', 's')} Stop and save</button></div>`);
  const tick = setInterval(() => { const s = (Date.now() - t0) / 1000; const el = m.querySelector('#vt'); if (el) el.textContent = mmss(s); if (s > 300) stop(true); }, 250);
  let done = false;
  const stop = save => { if (done) return; done = true; clearInterval(tick);
    rec.onstop = async () => { stream.getTracks().forEach(t => t.stop()); m.close();
      if (!save || !chunks.length) return;
      const mt = (rec.mimeType || type || 'audio/mp4').split(';')[0], blob = new Blob(chunks, { type: mt });
      await db.put('voice', { id: uid(), propertyId: P.p.id, roomId: roomId || null, created: new Date().toISOString(), dur: (Date.now() - t0) / 1000, ext: /webm/.test(mt) ? 'webm' : /ogg/.test(mt) ? 'ogg' : 'm4a', blob });
      toast('Voice note saved'); render(); };
    if (rec.state !== 'inactive') rec.stop(); else rec.onstop(); };
  m.addEventListener('close', () => stop(false)); // closed with ✕ or Esc: discard
  m.querySelector('#vstop').onclick = () => stop(true);
  m.querySelector('#vcancel').onclick = () => stop(false);
  try { rec.start(1000); } catch (e) { done = true; clearInterval(tick); stream.getTracks().forEach(t => t.stop()); m.close(); alert('Could not start recording: ' + e.message); }
}

// ---------- walkthrough: one full-screen step at a time ----------
const TIPS = {
  'Wide from doorway': 'Stand in the doorway, phone landscape, get floor and ceiling in.',
  'From front door': 'Stand just inside the front door, phone landscape.',
  'Opposite corner': 'Go to the far corner and shoot back towards the door.',
  'Window wall': 'Get the whole window, frame and sill. Look for condensation and rot.',
  'Fireplace / chimney breast': 'Get the whole breast, floor to ceiling. Damp often shows here.',
  'Ceiling': 'Point straight up. Look for cracks, stains, Artex and sagging.',
  'Floor': 'Point down at the worst area. Lift a carpet corner if you can.',
  'Boiler / appliances': 'Get the boiler data plate in focus if you can.',
};
const walkStage = P => routeState.stage || defaultStage(P);
// The services stop at the end of a viewing or before walkthrough: where things are, a photo, and meter readings
const SVC = { id: 'services', name: 'Services', type: 'services' };
const SVC_KEYS = ['boiler', 'cu', 'gasmeter', 'elecmeter', 'water', 'stopcock'];
// Quick: the wide photo of each room (front and back outside) and its condition, then the boiler and the fuse box. Problems are logged from any step
const QUICK_SVC = ['boiler', 'cu'], quickShots = r => (ROOM_TYPES[r.type]?.prompts || []).slice(0, r.type === 'external' ? 2 : 1);
const walkQuick = () => { try { return localStorage.getItem('ps-walkquick') === '1'; } catch { return false; } };
function walkSteps(P, stage, quick = false) {
  const steps = [], survey = stage === 'viewing' || stage === 'before';
  for (const r of P.rooms) {
    const prompts = quick ? quickShots(r) : ROOM_TYPES[r.type]?.prompts || [];
    prompts.forEach((pr, i) => steps.push({ r, i, pr }));
    if (survey) steps.push({ r, i: 'size' }); // sizes (inside rooms) and condition
  }
  if (survey && P.rooms.length) for (const k of quick ? QUICK_SVC : SVC_KEYS) steps.push({ r: SVC, i: k, pr: UTILITY_TYPES.find(t => t.key === k).label });
  return steps;
}
const svcDone = (P, k) => !!P.utils.find(u => u.type === k)?.location || P.photos.some(p => p.utilityId === k);
const stepDone = (P, st, stage, quick = false) => st.r === SVC ? svcDone(P, st.i)
  : st.i === 'size' ? (quick || st.r.type === 'external' ? condEls(st.r).every(el => st.r.cond?.[el]) : dims(st.r).has && !sizeFromPlan(st.r))
  : P.photos.some(p => p.roomId === st.r.id && p.stage === stage && p.prompt === st.pr);
async function renderWalk(P, rid, step) {
  const stage = walkStage(P), quick = walkQuick() && (rid === 'done' || !rid || walkSteps(P, stage, true).some(st => st.r.id === rid && String(st.i) === String(step))), steps = walkSteps(P, stage, quick), base = `#/p/${P.p.id}/walk`;
  const done = steps.filter(st => stepDone(P, st, stage, quick)).length;
  if (!rid) { // start screen
    const first = steps.find(st => !stepDone(P, st, stage, quick));
    $app.innerHTML = topbar('Walkthrough', `#/p/${P.p.id}/rooms`) + `<main class="pad walk">
      <div class="seg" id="wmode" role="group" aria-label="How much to cover"><button data-q="" class="${quick ? '' : 'on'}" aria-pressed="${!quick}">Full: ${walkSteps(P, stage).length} steps</button><button data-q="1" class="${quick ? 'on' : ''}" aria-pressed="${quick}">Quick: ${walkSteps(P, stage, true).length} steps</button></div>
      <p class="hint">${quick ? `The essentials: one wide photo of each room${stage === 'viewing' || stage === 'before' ? ' and its condition, then the boiler and the fuse box' : ''}. Tap Problem here for anything wrong. You can switch to Full later and it carries on from what you've done.` : "One step at a time: each prompted photo, then the room's sizes, then on to the next room."} Everything saves as you go, so you can stop any time and pick up where you left off.</p>
      <div class="seg" id="wstage" role="group" aria-label="Photo stage">${[['viewing', 'Viewing'], ['before', 'Before'], ['during', 'During'], ['after', 'After']].map(([k, l]) => `<button data-v="${k}" class="${stage === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="wprog"><i style="width:${steps.length ? Math.round(done / steps.length * 100) : 0}%"></i></div><p class="muted">${done} of ${steps.length} steps done</p>
      ${P.rooms.length ? `<a class="btn primary block big" href="${first ? `${base}/${first.r.id}/${first.i}` : `${base}/done/0`}">${first ? (done ? 'Carry on' : 'Start walkthrough') : 'All done'}${ic('chevron-right')}</a>` : `<p>Add rooms first.</p>`}
      <div class="cards">${[...P.rooms, ...(steps.some(st => st.r === SVC) ? [SVC] : [])].map(r => { const rs = steps.filter(st => st.r === r), rd = rs.filter(st => stepDone(P, st, stage, quick)).length;
        return `<a class="card wroomc" href="${base}/${r.id}/${rs[0]?.i ?? 0}"><b>${esc(r.name)}</b><span class="tag ${rd === rs.length ? 'ok' : rd ? 'warn' : ''}">${rd === rs.length ? ic('check') + 'Done' : `${rd}/${rs.length}`}</span></a>`; }).join('')}</div>
    </main>`;
    document.querySelectorAll('#wmode [data-q]').forEach(b => b.onclick = () => { try { localStorage.setItem('ps-walkquick', b.dataset.q); } catch { /* private mode: full */ } render(); });
    document.querySelectorAll('#wstage [data-v]').forEach(b => b.onclick = () => { routeState.stage = b.dataset.v; render(); });
    return;
  }
  if (rid === 'done') {
    const miss = steps.filter(st => !stepDone(P, st, stage, quick));
    $app.innerHTML = topbar('Walkthrough done', base) + `<main class="pad walk"><h2>${miss.length ? `${miss.length} step${miss.length > 1 ? 's' : ''} skipped` : 'Every room captured'}</h2>${miss.length ? '<p class="hint">Tap one to go back to it.</p>' : `<div class="allgood">${ic('circle-check')}${quick ? 'The quick walkthrough is done.' : 'Photos and sizes are in for every room.'}</div>`}
      ${miss.length ? `<div class="todo-list">${[...new Set(miss.map(st => st.r))].map(r => { const ms = miss.filter(st => st.r === r), ph = ms.filter(st => r !== SVC && st.i !== 'size').length;
        const what = r === SVC ? ms.map(st => st.pr).join(', ') : [ph && `${ph} photo${ph > 1 ? 's' : ''}`, ms.some(st => st.i === 'size') && (quick || r.type === 'external' ? 'condition' : 'sizes and condition')].filter(Boolean).join(', ');
        return `<a class="todo-row" href="${base}/${r.id}/${ms[0].i}"><b>${ic(r === SVC ? 'plug' : ph ? 'camera' : 'ruler')}</b><span>${esc(r.name)}: ${esc(what)}</span>${ic('chevron-right')}</a>`; }).join('')}</div>` : ''}
      <h3>Next</h3><div class="todo-list">
      ${quick ? `<button class="todo-row" id="wfull"><b>${ic('footprints')}</b><span>Go on to the full walkthrough: the other photos and the sizes</span>${ic('chevron-right')}</button>` : ''}
      <a class="todo-row" href="#/p/${P.p.id}/works"><b>${ic('hammer')}</b><span>Check the works your condition taps added</span>${ic('chevron-right')}</a>
      <a class="todo-row" href="#/p/${P.p.id}/checks"><b>${ic('list-checks')}</b><span>Run through the viewing checklist</span>${ic('chevron-right')}</a>
      <a class="todo-row" href="#/p/${P.p.id}/overview"><b>${ic('house')}</b><span>Back to the property</span>${ic('chevron-right')}</a></div></main>`;
    document.getElementById('wfull')?.addEventListener('click', () => { try { localStorage.setItem('ps-walkquick', ''); } catch { /* private mode */ } location.hash = base; });
    return;
  }
  const idx = steps.findIndex(st => st.r.id === rid && String(st.i) === String(step));
  if (idx < 0) { location.hash = base; return; }
  const st = steps[idx], r = st.r, nextSt = steps[idx + 1], prevSt = steps[idx - 1];
  const href = x => x ? `${base}/${x.r.id}/${x.i}` : `${base}/done/0`;
  const backHref = prevSt ? href(prevSt) : base; // from the first step, back to the start
  const rs = steps.filter(x => x.r === r), ri = rs.indexOf(st);
  const head = `<div class="whead"><a class="back" href="${base}" aria-label="Exit walkthrough">${ic('x')}</a><div><b>${esc(r.name)}</b><small>${r === SVC ? 'Last stop' : `Room ${P.rooms.indexOf(r) + 1} of ${P.rooms.length}`} · step ${ri + 1} of ${rs.length}</small></div>${r === SVC ? '' : `<a class="wexit" href="#/p/${P.p.id}/r/${r.id}">Room${ic('chevron-right')}</a>`}</div>
    <div class="wprog"><i style="width:${Math.round((idx + 1) / steps.length * 100)}%"></i></div>`;
  const probBtn = r === SVC ? '' : `<button class="btn warnb" id="wprob">${ic('triangle-alert', 's')} Problem here</button>`;
  const bindProb = () => { const b = document.getElementById('wprob'); if (b) b.onclick = () => problemHere(P, r, P.photos.filter(p => p.roomId === r.id).sort((a, b) => (a.created || '').localeCompare(b.created || '')).pop()); };
  const foot = `<div class="wfoot"><a class="btn wback" href="${backHref}" aria-label="Back a step">${ic('chevron-left', 's')}</a>${probBtn}<button class="btn grow2" id="wnext"></button></div>`;
  // the thumb button saves and moves on: "Skip" until something is entered, then a green "Next"
  const paintNext = has => { const b = document.getElementById('wnext'); if (!b) return; b.classList.toggle('primary', !!has); b.innerHTML = `${!has ? 'Skip' : !nextSt ? 'Finish' : nextSt.r !== r && r !== SVC ? 'Next: ' + esc(nextSt.r.name) : 'Next'}${ic('chevron-right', 's')}`; };
  if (r === SVC) {
    const t = UTILITY_TYPES.find(x => x.key === st.i), u = P.utils.find(x => x.type === st.i) || { id: P.p.id + ':' + st.i, propertyId: P.p.id, type: st.i }, ph = P.photos.filter(p => p.utilityId === st.i);
    $app.innerHTML = `<div class="walkfs">${head}<main class="pad walk"><p class="wstage">Services</p><h2>${esc(t.label)}</h2>
      <p class="hint">${esc({ boiler: 'Photo the data plate if you can: make, model and age.', cu: 'Photo it with the cover open. Note any old rewireable fuses or no RCD.', gasmeter: 'Photo the dial so the reading and serial number show.', elecmeter: 'Photo the display and the serial number.', water: 'Often in the pavement outside, or under the kitchen sink.', stopcock: 'Usually under the kitchen sink or by the front door.' }[t.key] || '')}</p>
      ${ph.length ? `<div class="wshot"><img src="${photoUrl(ph[ph.length - 1])}" data-view="${ph[ph.length - 1].id}" alt=""><span class="okc">${ic('check')}Taken</span></div>` : ''}
      <button class="btn ${ph.length ? '' : 'primary'} block big" id="wcam">${ic('camera')} ${ph.length ? 'Another photo' : 'Take photo'}</button>
      <form id="wsv" class="form"><div class="row2"><label>Room<select name="roomId"><option value="">Choose…</option>${P.rooms.map(x => `<option value="${x.id}" ${u.roomId === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <label>Where exactly<input name="location" value="${esc(u.location || '')}" placeholder="e.g. under the stairs"></label></div>
      <div class="btnrow"><button type="button" class="btn small" data-uloc="Not present">Not present</button><button type="button" class="btn small" data-uloc="Couldn't find it">Couldn't find it</button></div>
      ${t.meter ? `<label>Reading<input name="reading" inputmode="decimal" value="${esc(u.reading || '')}"></label>` : ''}
      ${t.key === 'boiler' ? `<div class="row2"><label>Make / model<input name="model" value="${esc(u.model || '')}"></label><label>Age / year<input name="age" value="${esc(u.age || '')}"></label></div>` : ''}</form>
      </main>${foot}</div>`;
    const f = document.getElementById('wsv'); drawn.set(f, formVals(f));
    const save = async () => {
      const fd = typedIn(f, formVals(f)), was = recNow(P); Object.assign(u, fd); if (!P.utils.includes(u)) P.utils.push(u);
      if (!u.location && u.roomId) u.location = P.rooms.find(x => x.id === u.roomId)?.name || ''; // a room is enough to count as found
      if (fd.reading) u.readingDate = today();
      const listed = recChange(P, was); await saveRec('utilities', u); if (listed) await saveProp(P, ['inv']);
    };
    f.onchange = save;
    (f.oninput = () => paintNext(ph.length || f.roomId.value || f.location.value.trim() || f.reading?.value.trim()))();
    f.querySelectorAll('[data-uloc]').forEach(b => b.onclick = async () => { f.location.value = b.dataset.uloc; await save(); location.hash = href(nextSt); });
    document.getElementById('wcam').onclick = async () => { const files = await pickPhotos({ camera: true }); if (!files.length) return; await save(); toast('Saving…');
      await savePhotoFiles(files.slice(0, 1), { propertyId: P.p.id, roomId: f.roomId.value || null, utilityId: st.i, stage: 'utility', prompt: t.label }); render(); };
    document.getElementById('wnext').onclick = async () => { await save(); location.hash = href(nextSt); };
    bindViewer(P);
    return;
  }
  if (st.i === 'size') {
    const d = dims(r), ext = r.type === 'external', fromPlan = sizeFromPlan(r);
    $app.innerHTML = `<div class="walkfs">${head}<main class="pad walk"><h2>${ext || quick ? 'Condition' : 'Sizes and condition'}</h2>
      ${quick && !ext ? condHtml(r) : ''}
      ${ext ? '' : `${quick ? '<details><summary>Sizes (they can wait)</summary>' : ''}${fromPlan ? `<div class="callout a">${ic('ruler')}<span>These sizes came from the agent's plan. Check them, then tap <b>Sizes are right</b> or type what you measure.</span></div>` : `<p class="hint">${ftIn() ? `${RoomScan() ? 'Scan it, or type' : 'Type'} the sizes in feet, or in metres with an m after them.` : RoomScan() ? 'Scan it, or type metres, e.g. 3.65.' : 'Metres, e.g. 3.65. Use a laser or the Measure app.'} Skip if you can't get in.</p>`}
      ${RoomScan() ? `<button class="btn block" id="wscan">${ic('box')} Scan this room</button>` : ''}
      <form id="wsz" class="wsz"><label>Length<input name="length" ${sizeKb()} value="${esc(sizeOut(r.length || ''))}"></label><label>Width<input name="width" ${sizeKb()} value="${esc(sizeOut(r.width || ''))}"></label><label>Height<input name="height" ${sizeKb()} value="${esc(sizeOut(r.height || ''))}"></label></form>
      ${ftinHtml()}
      <p id="wszout" class="muted"></p>
      ${fromPlan ? `<button class="btn block" id="wszok">${ic('check')} Sizes are right</button>` : ''}${quick ? '</details>' : ''}`}
      ${ext || quick ? '' : '<h3>Condition</h3>'}<p class="hint">Tired or Replace adds the usual works for it. Tap again to clear.</p>
      ${quick && !ext ? '' : condHtml(r)}
      <label class="form">Notes<textarea id="wnote" rows="3" placeholder="Tap the mic on the keyboard to dictate">${esc(r.notes || '')}</textarea></label>
      <div id="wvoice"></div>
      </main>${foot}</div>`;
    mountVoice(P, document.getElementById('wvoice'), r.id);
    const f = document.getElementById('wsz'), wn = document.getElementById('wnote');
    const seen = () => paintNext(condEls(r).some(k => r.cond?.[k]) || (f && ['length', 'width'].some(k => f.querySelector(`[name=${k}]`).value.trim())) || wn.value.trim());
    bindCond(P, $app, seen); seen(); wn.oninput = seen;
    const out = document.getElementById('wszout');
    const show = () => { if (!f) return; paintFt(); const v = sizeEdited(r, formVals(f)), x = dims({ ...r, ...v }); out.innerHTML = ['length', 'width', 'height'].some(k => sizeUnread(v[k])) ? `<span class="bad">Can't read that size. ${esc(sizeEg())}</span>` : x.big ? '<span class="bad">Check the units: ' + (ftIn() ? 'this' : 'sizes are in metres (e.g. 3.65). This') + ' looks too big, so it is left out of totals.</span>' : x.has ? `<b>${f1(x.floor)} m²</b> · walls ${f1(x.walls)} m²${r.type === 'bedroom' && x.floor < ROOM_MIN.single ? ' · <span class="bad">below bedroom minimum</span>' : ''}` : ''; };
    show(); if (f) f.oninput = () => { show(); seen(); };
    const metric = () => { if (!f) return; const c = []; for (const k of ['length', 'width', 'height']) { const el = f.querySelector(`[name=${k}]`); const m = el && typedFt(el.value); if (m != null) { c.push(`${typedFtTxt(el.value)} = ${m.toFixed(2)} m`); el.value = sizeOut(m.toFixed(2)); } } if (c.length) { show(); toast(ftIn() ? `Converted ${c.join(', ')}` : 'Converted feet and inches to metres'); } };
    const note = document.getElementById('wnote'); let noted = note.value; if (f) drawn.set(f, formVals(f));
    const keep = async e => { metric(); if (f) { const x = sizeEdited(r, { ...r, ...typedIn(f, formVals(f)) }); if (String(x.areaOverride ?? '') !== String(r.areaOverride ?? '')) x.areaSrc = ''; Object.assign(r, x); } if (e?.target?.form === f && ['length', 'width'].includes(e.target.name)) r.sizeOk = true; if (e?.target?.form === f && e.target.name === 'height') r.hOk = !!e.target.value.trim();
      if (note.value !== noted) r.notes = noted = note.value;
      await saveRec('rooms', r); if (f) { showSaved(f, r); show(); } if (note !== document.activeElement && note.value === noted) noted = note.value = r.notes || ''; };
    if (f) f.onchange = keep; note.onchange = keep; // saved as you go, so a voice note re-render loses nothing
    const ok = document.getElementById('wszok'); if (ok) ok.onclick = async () => { await keep(); r.sizeOk = true; await saveRec('rooms', r); ok.remove(); document.querySelector('.walk .callout')?.remove(); toast('Sizes confirmed'); };
    document.getElementById('wnext').onclick = async () => { await keep(); location.hash = href(nextSt); };
    const ws = document.getElementById('wscan'); if (ws) ws.onclick = async () => { await keep(); await lidarScan(P, r.id); };
    bindProb();
    return;
  }
  const have = P.photos.filter(p => p.roomId === r.id && p.stage === stage && p.prompt === st.pr);
  const last = have[have.length - 1];
  const before = stage !== 'viewing' && stage !== 'before' ? P.photos.filter(p => p.roomId === r.id && (p.stage === 'before' || p.stage === 'viewing') && p.prompt === st.pr).slice(-1)[0] : null;
  $app.innerHTML = `<div class="walkfs${last ? '' : ' wfocus'}">${head}<main class="pad walk">
    <p class="wstage">${esc(stage[0].toUpperCase() + stage.slice(1))} photo</p><h2>${esc(st.pr)}</h2>
    <p class="hint">${esc(TIPS[st.pr] || (before ? 'Match the angle of the earlier photo.' : 'Phone landscape, get as much of it in as you can.'))}</p>
    ${before ? `<div class="wref"><small>Earlier photo, match this angle</small><img src="${photoUrl(before)}" alt=""></div>` : ''}
    ${last ? `<div class="wshot"><img src="${photoUrl(last)}" data-view="${last.id}" alt=""><span class="okc">${ic('check')}Taken</span></div>` : ''}
    ${last ? `<div class="btnrow grow"><button class="btn" id="wadd">${ic('plus', 's')} Add another</button><button class="btn" id="wcam">${ic('rotate-cw', 's')} Retake</button></div>` : ''}
    <div class="btnrow grow">${last ? '' : probBtn}<button class="btn ghost" id="wlib">${ic('image')} From library</button></div>
    <div id="wvoice" class="wvoice"></div>
    </main><div class="wfoot"><a class="btn wback" href="${backHref}" aria-label="Back a step">${ic('chevron-left', 's')}</a>${last ? `${probBtn}<a class="btn primary" href="${href(nextSt)}">Next${ic('chevron-right', 's')}</a>` : `<button class="btn primary grow2" id="wcamb">${ic('camera')} Take photo</button><a class="btn wskip" href="${href(nextSt)}">Skip${ic('chevron-right', 's')}</a>`}</div></div>`;
  // the camera button sits at thumb height; Retake replaces, Add another keeps both
  const go = async (camera, replace) => {
    const files = await pickPhotos({ camera, title: st.pr, tip: TIPS[st.pr] || '' }); if (!files.length) return;
    let shot = document.querySelector('main .wshot');
    if (!shot) { shot = document.createElement('div'); shot.className = 'wshot'; document.querySelector('main')?.prepend(shot); }
    previewInto(shot, files[0]); shot.scrollIntoView?.({ block: 'nearest' });
    const n = await savePhotoFiles(files.slice(0, 1), { propertyId: P.p.id, roomId: r.id, stage, prompt: st.pr });
    if (n) { if (replace) for (const old of have) if (await heldNow(P.p.id, old.id)) toast('The earlier photo is part of a locked record, so it was kept'); else await db.del('photos', old.id); location.replace(replace || !last ? href(nextSt) : location.hash); if (!replace && last) render(); }
    else render(); // not saved: take the preview off so the screen shows what's really stored
  };
  // v56, in the iPhone app: the camera stays open for the rest of this room's photos, one tap a shot, each saved to its own prompt
  const run = []; for (let k = idx; k < steps.length && steps[k].r === r && steps[k].i !== 'size'; k++) run.push(steps[k]);
  const goRun = async () => {
    const res = await cameraShots(run.map(x => ({ title: x.pr, tip: TIPS[x.pr] || '', place: r.name })));
    if (!res) return go(true, false); // no camera of our own here: the system one, one photo
    if (res.got.length) toast('Saving…');
    let n = 0; for (const { i, file } of res.got) n += await savePhotoFiles([file], { propertyId: P.p.id, roomId: r.id, stage, prompt: run[i].pr });
    if (n) haptic();
    const land = res.closed ? steps[idx + Math.min(res.at, run.length - 1)] : steps[idx + run.length];
    if (land === st) render(); else location.replace(href(land));
  };
  document.getElementById('wcam')?.addEventListener('click', () => go(true, true));
  document.getElementById('wcamb')?.addEventListener('click', () => PSCamera() ? goRun() : go(true, false));
  document.getElementById('wadd')?.addEventListener('click', () => go(true, false));
  document.getElementById('wlib').onclick = () => go(false, false);
  bindProb();
  mountVoice(P, document.getElementById('wvoice'), r.id);
  bindViewer(P);
}

// ---------- AI reading: floor plans -> rooms and sizes, photos -> condition notes and works ----------
// The server function (supabase/functions/ps-ai) reads the images with Claude. Nothing is written
// to the property until the user ticks the suggestions and taps Apply, and Apply can be undone.
async function freshAuth() {
  const get = async () => (await db.get('settings', 'auth'))?.value || null;
  let a = await get(); if (!a) return null;
  if (Date.now() < a.exp - 60000) return a;
  await syncNow(); // sync.js owns the token refresh (refresh tokens rotate): let it run, then read the new token
  for (let i = 0; i < 240 && syncState.running; i++) await new Promise(r => setTimeout(r, 500));
  a = await get();
  if (a && Date.now() < a.exp - 30000) return a;
  if (a) throw new Error(`Couldn't refresh your sign-in${syncState.error ? `: ${syncState.error}` : ''}. Try again when the signal is better.`);
  return null;
}
const blobB64 = b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = () => rej(fr.error); fr.readAsDataURL(b); });
async function aiRead(mode, blobs, extra = {}, signal) {
  if (!syncConfigured()) throw new Error('AI reading needs cloud sync, which is off in this version.');
  if (!navigator.onLine) throw new Error("No signal. AI reading needs a connection: try again when you're back online.");
  const images = [];
  for (const b of blobs) images.push(await blobB64(await shrink(b, mode === 'plan' ? 2000 : 1400, 0.85)));
  const a = await freshAuth();
  if (!a) throw new Error('Sign in to cloud sync in Settings to use AI reading.');
  if (signal?.aborted) throw new DOMException('cancelled', 'AbortError');
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 150000);
  signal?.addEventListener('abort', () => ac.abort());
  try {
    const r = await fetch(`${CONFIG.supabaseUrl}/functions/v1/ps-ai`, { method: 'POST', signal: ac.signal,
      headers: { apikey: CONFIG.supabaseKey, Authorization: `Bearer ${a.access}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, images, ...extra }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || (r.status === 404 ? 'AI reading isn’t switched on on the server yet.' : `AI reading failed (${r.status}). Try again.`));
    return j.result;
  } catch (e) {
    if (e.name === 'AbortError') { if (signal?.aborted) throw e; throw new Error('The AI took too long to answer. Try again.'); }
    if (/failed to fetch|load failed|network/i.test(e.message)) throw new Error('The connection dropped. Keep the app open and try again.');
    throw e;
  } finally { clearTimeout(timer); }
}
// Busy dialog. Closing it cancels the read, so a late answer never pops up on another screen.
async function aiRun(title, sub, mode, blobs, extra) {
  const ac = new AbortController(); let finished = false;
  const m = modal(`<h3>${esc(title)}</h3><div class="aibusy">${ic('sparkles', 'spin')}<p>${esc(sub)}</p></div><div class="aisteps"><span class="on">Sending</span><span>Reading</span><span>Writing suggestions</span><b id="aisec">0s</b></div><div class="aibar"><i></i></div><p class="hint">Usually 20–60 seconds, longer if the app syncs first. Keep the app open.</p>`);
  // Doherty threshold: a read takes far longer than 0.4s, so show it moving: a clock and the likely step (by time taken, not reported by the server)
  const t0 = Date.now(), steps = m.querySelectorAll('.aisteps span'), sec = m.querySelector('#aisec'), bar = m.querySelector('.aibar i');
  const tick = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); sec.textContent = s + 's'; const k = s < 4 ? 0 : s < 30 ? 1 : 2; steps.forEach((x, i) => { x.classList.toggle('on', i === k); x.classList.toggle('done', i < k); }); bar.style.width = Math.min(92, 100 * (1 - Math.exp(-s / 25))) + '%'; }, 500);
  m.addEventListener('close', () => { clearInterval(tick); if (!finished) ac.abort(); });
  try { return await aiRead(mode, blobs, extra, ac.signal); }
  catch (e) { if (ac.signal.aborted && e.name === 'AbortError') return null; finished = true; m.close(); modal(`<h3>Couldn't read ${mode === 'plan' ? 'the plan' : 'the photos'}</h3><p>${esc(e.message)}</p>`); return null; }
  finally { if (!finished) { finished = true; m.close(); } }
}
const normName = s => String(s || '').toLowerCase().replace(/\b(room|the)\b/g, '').replace(/[^a-z0-9]/g, '');
const mval = v => (typeof v === 'number' && isFinite(v) && v > 0 && v < 30) ? f2(v) : '';
const aval = v => (typeof v === 'number' && isFinite(v) && v > 0 && v < 400) ? f2(v) : '';

// --- floor plan ---
async function aiReadPlan(P) {
  const plans = P.photos.filter(p => p.stage === 'plan' && p.blob instanceof Blob);
  let chosen;
  if (plans.length) {
    chosen = await new Promise(res => {
      const m = modal(`<h3>Read rooms from a plan</h3><p class="hint">Pick the floor plan to read. If each floor is on its own image, tick them all (up to 4).</p>
        <div class="thumbs aipick">${plans.map(p => `<label><input type="checkbox" value="${p.id}" ${plans.length === 1 ? 'checked' : ''}><img src="${photoUrl(p)}" alt="Plan"></label>`).join('')}</div>
        <div class="btnrow grow aifoot"><button class="btn" id="aiup">${ic('plus')} Another plan</button><button class="btn primary" id="aigo" ${plans.length === 1 ? '' : 'disabled'}>${ic('sparkles')} Read plan</button></div>`, true);
      let done = false;
      const boxes = [...m.querySelectorAll('input[type=checkbox]')];
      m.querySelector(".aipick").onchange = ev => { if (boxes.filter(b => b.checked).length > 4) ev.target.checked = false; m.querySelector('#aigo').disabled = !boxes.some(b => b.checked); };
      m.querySelector('#aigo').onclick = () => { const ids = boxes.filter(b => b.checked).map(i => i.value).slice(0, 4); if (!ids.length) return; done = true; m.close(); res(plans.filter(p => ids.includes(p.id)).map(p => p.blob)); };
      m.querySelector('#aiup').onclick = async () => { const f = await pickPhotos({ camera: false, multiple: true }); if (!f.length) return; await savePhotoFiles(f, { propertyId: P.p.id, roomId: null, stage: 'plan', prompt: '' }); done = true; m.close(); res(f.slice(0, 4)); };
      m.addEventListener('close', () => { if (!done) res(null); });
    });
  } else {
    const f = await pickPhotos({ camera: false, multiple: true });
    if (!f.length) return;
    await savePhotoFiles(f, { propertyId: P.p.id, roomId: null, stage: 'plan', prompt: '' });
    chosen = f.slice(0, 4);
  }
  if (!chosen?.length) return;
  const out = await aiRun('Reading the plan…', 'Finding the rooms and their sizes.', 'plan', chosen);
  render();
  if (out) await reviewPlan(P, out);
}
async function reviewPlan(P, out) {
  const rooms = (Array.isArray(out?.rooms) ? out.rooms : []).filter(r => r && typeof r.name === 'string' && r.name.trim()).slice(0, 40)
    .map(r => ({ ...r, name: r.name.trim().slice(0, 60), type: ROOM_TYPES[r.type] ? r.type : 'other', floor: FLOORS.includes(r.floor) ? r.floor : 'Ground', note: String(r.note || '').slice(0, 120) }));
  if (!rooms.length) { modal(`<h3>No rooms found</h3><p>The plan couldn't be read. ${esc(String(out?.notes || 'Try a clearer image, or type the sizes in.').slice(0, 300))}</p>`); return; }
  // Match plan rows to existing rooms: exact names first, then a room that's the only one of its type on that
  // floor, and only when the plan also has just one of that type there. Bedrooms are never guessed.
  const taken = new Set(), into = new Array(rooms.length).fill(null), fuzzy = new Set();
  rooms.forEach((r, i) => { const x = P.rooms.find(e => !taken.has(e.id) && normName(e.name) === normName(r.name)); if (x) { into[i] = x; taken.add(x.id); } });
  rooms.forEach((r, i) => {
    if (into[i] || r.type === 'bedroom') return;
    const same = (a, b) => a.type === b.type && a.floor === b.floor;
    const c = P.rooms.filter(e => same(e, r) && !taken.has(e.id));
    if (c.length === 1 && P.rooms.filter(e => same(e, r)).length === 1 && rooms.filter(x => same(x, r)).length === 1) { into[i] = c[0]; taken.add(c[0].id); fuzzy.add(i); }
  });
  const roomOpts = sel => `<option value="">Add as a new room</option>${P.rooms.map(e => `<option value="${e.id}" ${sel === e.id ? 'selected' : ''}>Update ${esc(e.name)}</option>`).join('')}`;
  const m = modal(`<h3>Rooms found on the plan</h3>
    <p class="muted">${esc(P.p.address || P.p.name || '')}</p>
    <p class="hint">Check each row and fix anything misread. Ticked rows are added as new rooms, or update the room picked under the name. Rooms you've already measured start unticked. Nothing changes until you tap Apply.</p>
    ${out.notes ? `<div class="callout i">${esc(String(out.notes).slice(0, 300))}</div>` : ''}
    <div class="airows">${rooms.map((r, i) => { const x = into[i], cur = x ? dims(x) : null, sized = cur?.has;
      return `<div class="airow" data-i="${i}">
      <label class="aichk"><input type="checkbox" data-f="on" ${sized || fuzzy.has(i) ? '' : 'checked'} aria-label="Use this room"></label>
      <div class="aibody">
        <input data-f="name" value="${esc(r.name)}" aria-label="Room name">
        <select data-f="into" aria-label="Add as a new room or update one">${roomOpts(x?.id)}</select>
        <div class="row3"><label>Length m<input data-f="length" inputmode="decimal" value="${mval(r.length_m)}"></label><label>Width m<input data-f="width" inputmode="decimal" value="${mval(r.width_m)}"></label><label>Area m²<input data-f="area" inputmode="decimal" value="${aval(r.area_m2) || (x && dnum(x.areaOverride) ? f2(dnum(x.areaOverride)) : '')}" placeholder="${mval(r.length_m) && mval(r.width_m) ? f2(r.length_m * r.width_m) : ''}"></label></div>
        <div class="row2 newonly"><select data-f="type" aria-label="Type">${Object.entries(ROOM_TYPES).map(([k, v]) => `<option value="${k}" ${r.type === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select><select data-f="floor" aria-label="Floor">${FLOORS.map(f => `<option ${r.floor === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
        ${sized ? `<div class="aiwarn">${ic('triangle-alert')}Replaces ${esc(sizeTxt(cur))}</div>` : ''}
        ${r.note ? `<small class="muted">${esc(r.note)}</small>` : ''}
      </div></div>`; }).join('')}</div>
    <p class="bad" id="aierr"></p>
    <div class="btnrow grow aifoot"><button class="btn" id="aicancel">Cancel</button><button class="btn primary" id="aiapply">${ic('check')} Apply</button></div>`, true);
  // name, type and floor only apply to new rooms
  const syncRow = row => { const upd = !!row.querySelector('[data-f=into]').value; row.querySelectorAll('[data-f=name],[data-f=type],[data-f=floor]').forEach(el => { el.disabled = upd; }); };
  m.querySelectorAll('.airow').forEach(syncRow);
  m.querySelector('.airows').onchange = e => { const row = e.target.closest('.airow'); if (row && e.target.dataset.f === 'into') syncRow(row); };
  m.querySelector('#aicancel').onclick = () => m.close();
  m.querySelector('#aiapply').onclick = async e => {
    const picks = [];
    for (const row of m.querySelectorAll('.airow')) {
      const v = f => row.querySelector(`[data-f=${f}]`);
      if (!v('on').checked) continue;
      picks.push({ into: v('into').value, name: v('name').value.trim() || 'Room', type: v('type').value, floor: v('floor').value, L: dnum(v('length').value), W: dnum(v('width').value), A: dnum(v('area').value) });
    }
    const targets = picks.filter(p => p.into).map(p => p.into);
    if (new Set(targets).size !== targets.length) { m.querySelector('#aierr').textContent = 'Two ticked rows update the same room. Change one of them.'; return; }
    if (picks.some(p => (p.L > 30 || p.W > 30 || p.A > 400))) { m.querySelector('#aierr').textContent = 'A size looks too big: sizes are in metres.'; return; }
    e.currentTarget.disabled = true; m.close();
    const before = [], created = [];
    let order = P.rooms.length;
    for (const p of picks) {
      const sizes = {};
      if (p.L && p.W) {
        const x = p.into ? await db.get('rooms', p.into) : null;
        const flip = x && dnum(x.length) && dnum(x.width) && dnum(x.length) < dnum(x.width); // keep the room's way round on the plan
        sizes.length = f2(flip ? Math.min(p.L, p.W) : Math.max(p.L, p.W)); sizes.width = f2(flip ? Math.max(p.L, p.W) : Math.min(p.L, p.W));
        sizes.areaOverride = p.A && Math.abs(p.A - p.L * p.W) > 0.3 ? f2(p.A) : '';
      } else if (p.A) sizes.areaOverride = f2(p.A);
      if (p.into) {
        const cur = await db.get('rooms', p.into); // fresh copy: the room may have changed while the plan was read
        if (!cur || !Object.keys(sizes).length) continue;
        before.push({ id: cur.id, length: cur.length ?? '', width: cur.width ?? '', areaOverride: cur.areaOverride ?? '', sizeSrc: cur.sizeSrc ?? '', areaSrc: cur.areaSrc ?? '', sizeOk: !!cur.sizeOk });
        await db.put('rooms', { ...cur, ...sizes, sizeSrc: 'plan', areaSrc: '', sizeOk: false });
      } else {
        const id = uid();
        await db.put('rooms', { id, propertyId: P.p.id, name: p.name, type: p.type, floor: p.floor, height: 2.4, order: order++, ...sizes, sizeSrc: 'plan' });
        created.push(id);
      }
    }
    if (!before.length && !created.length) { toast('Nothing to apply'); return; }
    scheduleSync(9000); render(); // hold the upload while Undo is on screen
    toast(`${created.length} room${created.length === 1 ? '' : 's'} added, ${before.length} updated`, { label: 'Undo', fn: async () => {
      for (const id of created) await db.del('rooms', id);
      for (const b of before) { const cur = await db.get('rooms', b.id); if (cur) await db.put('rooms', { ...cur, length: b.length, width: b.width, areaOverride: b.areaOverride, sizeSrc: b.sizeSrc, areaSrc: b.areaSrc, sizeOk: b.sizeOk }); }
      render();
    } });
  };
}

// --- room photos ---
async function aiSuggestRoom(P, r, photos) {
  const ps = photos.filter(p => p.blob instanceof Blob).slice(-4);
  if (!ps.length) { toast('Take some photos of this room first'); return; }
  const rates = await getRates();
  const catalogue = WORK_ITEMS.filter(w => w.key !== 'custom').map(w => ({ key: w.key, desc: w.desc, unit: w.unit }));
  const rw = P.works.filter(w => w.roomId === r.id || !w.roomId);
  const d = dims(r);
  const out = await aiRun('Looking at the photos…', `${ps.length} photo${ps.length > 1 ? 's' : ''} of ${r.name}.`, 'photo', ps.map(p => p.blob),
    { catalogue, context: { room: r.name, type: ROOM_TYPES[r.type]?.label || r.type, size: d.has ? sizeTxt(d) : '', notes: r.notes || '', existing: [...new Set(rw.map(w => w.desc))].join('; ') } });
  if (!out) return;
  const obs = (Array.isArray(out.observations) ? out.observations : []).filter(s => typeof s === 'string' && s.trim()).map(s => s.trim().slice(0, 120)).slice(0, 8);
  const works = await db.byProp('works', P.p.id);
  const have = new Set(works.filter(w => w.roomId === r.id).map(w => w.key)), haveH = new Set(works.filter(w => !w.roomId).map(w => w.key)), seen = new Set();
  const sug = (Array.isArray(out.works) ? out.works : []).filter(w => ITEM[w?.key] && w.key !== 'custom' && !seen.has(w.key) && seen.add(w.key)).slice(0, 8).map(w => {
    const house = ITEM[w.key].scope === 'house';
    return { key: w.key, house, dup: house ? haveH.has(w.key) : have.has(w.key), reason: String(w.reason || '').slice(0, 160),
      priority: PRIORITIES.some(p => p[0] === w.priority) ? w.priority : 'recommended',
      qty: ITEM[w.key].unit === 'each' && w.qty > 1 ? Math.min(20, Math.round(w.qty)) : 0 };
  });
  if (!obs.length && !sug.length) { modal(`<h3>Nothing to add</h3><p>No new condition notes or works stood out in these photos.</p>`); return; }
  const prioL = k => PRIORITIES.find(p => p[0] === k)?.[1] || k;
  const m = modal(`<h3>Suggestions for ${esc(r.name)}</h3>
    <div class="thumbs">${ps.map(p => `<img src="${photoUrl(p)}" alt="">`).join('')}</div>
    <p class="hint">Untick anything that's wrong. Nothing is added until you tap Apply. Prices are your guide rates.</p>
    ${obs.length ? `<h4>Condition notes</h4><div class="aisug">${obs.map((s, i) => `<label><input type="checkbox" data-obs="${i}" checked><span>${esc(s)}</span></label>`).join('')}</div>` : ''}
    ${sug.length ? `<h4>Works items</h4><div class="aisug">${sug.map((w, i) => { const t = ITEM[w.key]; return `<label><input type="checkbox" data-wk="${i}" ${w.dup ? '' : 'checked'}><span><b>${esc(t.desc)}</b>${w.house ? ' <span class="tag">Whole house</span>' : ''} <span class="dot ${w.priority}" title="${prioL(w.priority)}"></span><small>${esc(w.reason)}${w.dup ? ' · <b>already in the schedule</b>' : ''} · ${gbp(rates[w.key])}/${esc(t.unit)}${w.qty ? ` × ${w.qty}` : ''}</small></span></label>`; }).join('')}</div>` : ''}
    <div class="btnrow grow aifoot"><button class="btn" id="aicancel">Cancel</button><button class="btn primary" id="aiapply">${ic('check')} Apply</button></div>`, true);
  m.querySelector('#aicancel').onclick = () => m.close();
  m.querySelector('#aiapply').onclick = async e => {
    e.currentTarget.disabled = true;
    const pickObs = [...m.querySelectorAll('[data-obs]:checked')].map(i => obs[+i.dataset.obs]);
    const pickW = [...m.querySelectorAll('[data-wk]:checked')].map(i => sug[+i.dataset.wk]);
    m.close();
    if (!pickObs.length && !pickW.length) return;
    let added = '';
    if (pickObs.length) {
      const cur = await db.get('rooms', r.id); // fresh copy, in case the notes were edited meanwhile
      if (cur) { added = pickObs.join('; '); cur.notes = [String(cur.notes || '').trim(), added].filter(Boolean).join('; '); await db.put('rooms', cur); }
    }
    const newIds = [];
    for (const w of pickW) newIds.push(await addWork(P, w.key, w.house ? null : r.id, rates, { priority: w.priority, ...(w.qty ? { qty: w.qty } : {}) }));
    scheduleSync(9000); render();
    toast(`${pickObs.length} note${pickObs.length === 1 ? '' : 's'}, ${pickW.length} works item${pickW.length === 1 ? '' : 's'} added`, { label: 'Undo', fn: async () => {
      for (const id of newIds) await db.del('works', id);
      if (added) { const cur = await db.get('rooms', r.id); if (cur) { cur.notes = String(cur.notes || '').replace('; ' + added, '').replace(added, '').trim(); await db.put('rooms', cur); } }
      render();
    } });
  };
}

// ---------- cloud sync UI ----------
function syncBadge() {
  if (syncConfigured() && !syncState.user && syncState.signedOut) return `<a class="icon-btn sync err" href="#/settings" aria-label="Signed out: sign in again to keep syncing">${ic('cloud-alert')}</a>`;
  if (!syncConfigured() || !syncState.user) return '';
  const s = syncState;
  const icon = s.running ? ic('refresh-cw', 'spin') : s.error ? ic('cloud-alert') : s.pending ? ic('cloud') + s.pending : ic('cloud-check');
  return `<a class="icon-btn sync ${s.error ? 'err' : ''}" href="#/settings" aria-label="${s.running ? 'Syncing' : s.error ? 'Sync problem' : s.pending ? s.pending + ' changes waiting to sync' : 'Synced'}">${icon}</a>`;
}
// The phone holds data from another sign-in. Nothing is uploaded unless they choose to: closing this leaves them signed out.
function askAccount({ email, pending }, now) {
  return new Promise(res => {
    const old = email ? `<b>${esc(email)}</b>` : 'another account';
    const m = modal(`<h3>Different account</h3><p>This phone holds data from ${old}. Keep it separate, or add it to ${esc(now)}?</p>
      <button class="btn primary block" id="acsep">Keep it separate: erase this phone's copy</button><p class="hint">Removes every property, photo and scan from this phone, then loads this account's. What was synced stays in the other account's cloud.${pending ? ` <b>${pending} change${pending === 1 ? " hasn't" : "s haven't"} uploaded and would be lost.</b> To keep ${pending === 1 ? 'it' : 'them'}, cancel and sign in to that account first.` : ''}</p>
      <button class="btn block" id="acadd">Add it to this account</button><p class="hint">Uploads everything on this phone, tenant details included, to ${esc(now)}.</p>
      <button class="btn ghost block" id="accan">Cancel</button>`);
    m.querySelector('#acsep').onclick = () => { if (confirm(`Erase every property and photo on this phone?${pending ? ` ${pending} change${pending === 1 ? '' : 's'} not uploaded yet will be lost.` : ''}`)) { res('erase'); m.close(); } };
    m.querySelector('#acadd').onclick = () => { res('add'); m.close(); };
    m.querySelector('#accan').onclick = () => m.close();
    m.addEventListener('close', () => res(null));
  });
}
// The 6-digit code, for an account with an authenticator app. err: why the last one was refused. Resolves to what was typed, or null
function askCode(err = '') {
  return new Promise(res => {
    const m = modal(`<h3>Enter your code</h3><p>Open your authenticator app and type the 6-digit code it shows for this account.</p>
      <form class="form" id="codef"><label>6-digit code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,8}" maxlength="8" title="The 6 digits your authenticator app shows" required></label>
      <p class="bad small" id="codeerr" role="alert">${esc(err)}</p><button class="btn primary block">Confirm</button><button type="button" class="btn ghost block" id="codecan">Cancel</button></form>
      <p class="hint">Any other phone or computer that signed in here with only the password is signed out. Nothing on it is lost: sign in there again with a code.</p>`);
    let out = null; m.addEventListener('close', () => res(out)); m.querySelector('#codecan').onclick = () => m.close();
    m.querySelector('#codef').onsubmit = e => { e.preventDefault(); out = new FormData(e.target).get('code'); m.close(); };
    m.querySelector('input').focus();
  });
}
const PRIVACY = '<a class="btn ghost block" id="privlink" href="./privacy.html">Privacy policy: what is kept, and where</a>';
function renderSyncBox() {
  const box = document.getElementById('syncbox'); if (!box) return;
  if (!syncConfigured()) { box.innerHTML = `<p class="hint">Cloud sync isn't switched on in this version yet.</p>${PRIVACY}${eraseHtml()}`; bindErase(); return; }
  const s = syncState;
  if (!s.user) {
    box.innerHTML = `<div class="formcard">${syncState.signedOut ? '<p class="bad" id="wasout"><b>You were signed out.</b> Sign in again to keep syncing. Changes made meanwhile are kept on this phone and will upload.</p>' : ''}<p class="hint">Sign in to back up every property and photo automatically and see them on other devices. The phone keeps working offline; changes upload when there's signal.</p>
    <form id="authf" class="form"><label>Email<input name="email" type="email" autocomplete="username" required></label>
    <label>Password<input name="password" type="password" autocomplete="current-password" minlength="8" required></label>
    <button class="btn primary block" name="act" value="in">Sign in</button></form>
    <p class="hint">Use the email and password you were given (your Lettfolio login). Sync is limited to approved accounts.</p>
    <p id="autherr" class="bad"></p>${PRIVACY}</div>${eraseHtml()}`;
    bindErase();
    const f = document.getElementById('authf');
    f.onsubmit = async e => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(f));
      const err = document.getElementById('autherr'); err.textContent = '';
      try {
        const how = await signIn(fd.email.trim(), fd.password, async x => { const a = await askAccount(x, fd.email.trim()); if (a) tellTabs('account'); if (a === 'erase') { dropDrafts(() => true); await clearCal(); await removeScanFiles(); } return a; }, askCode);
        if (how === 'cancelled') { err.textContent = 'Not signed in. Nothing was uploaded.'; return; }
        render();
      } catch (x) { err.className = 'bad'; err.textContent = x.message; }
    };
    return;
  }
  box.innerHTML = `${s.second ? `<div class="callout a" id="second"><span><b>Finish signing in.</b> Your account uses an authenticator app, but this phone signed in with the password alone. Enter a code once and it is done.</span></div><button class="btn primary block" id="secondgo">Enter the code</button>` : ''}<div class="kv">
    <div><span>Signed in</span>${esc(s.user)}</div>
    <div><span>Status</span>${s.running ? 'Syncing…' : s.error ? `<span class="bad">${esc(s.error)}</span>` : s.pending ? `${s.pending} change(s) waiting to upload` : '<span class="okc">Up to date</span>'}</div>
    <div><span>Last sync</span>${s.lastSync ? new Date(s.lastSync).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never'}</div>
    ${s.missing ? `<div><span>Not downloaded</span><span class="warn">${s.missing} photo${s.missing === 1 ? '' : 's'} or voice note${s.missing === 1 ? '' : 's'}. Tries again on later syncs, or tap Sync now.</span></div>` : ''}</div>
    <div class="btnrow grow"><button class="btn primary" id="syncnow">${ic('refresh-cw', 's')} Sync now</button><button class="btn" id="signout">${ic('log-out', 's')} Sign out</button></div>
    <details class="lost"><summary>Lost a phone, or handing this one on?</summary>
    <p class="hint"><b>Lost phone:</b> on this phone, tap Sign out everywhere. The lost phone can't sync any more, though what's already on it stays there.</p>
    <button class="btn block" id="signoutall">${ic('log-out', 's')} Sign out everywhere</button>
    ${eraseHtml()}</details>${PRIVACY}`;
  document.getElementById('syncnow').onclick = () => syncNow(true);
  const sg = document.getElementById('secondgo'); if (sg) sg.onclick = async () => { sg.disabled = true; try { if (await secondStep(askCode)) toast('Sign-in confirmed'); } catch (e) { toast(e.message, undefined, undefined, FAIL_MS); } renderSyncBox(); };
  document.getElementById('signout').onclick = async () => { if (confirm('Sign out? Data stays on this phone; new changes upload when you sign in again.')) { await signOut(); clearCal(); renderSyncBox(); } };
  document.getElementById('signoutall').onclick = async () => { if (confirm('Sign out on every phone and computer signed in to this account? You will need to sign in again here too.')) { await signOut('global'); clearCal(); renderSyncBox(); toast('Signed out everywhere'); } };
  bindErase();
}
// Erase this phone: offered signed in or out, as signing out comes first when a phone is handed on
const eraseHtml = () => syncState.user ? `<p class="hint"><b>Selling or passing on this phone:</b> erase removes every property, photo, 3D scan and setting from this phone. Your synced copy in the cloud is kept.</p>
    <button class="btn danger block" id="erase">${ic('trash-2', 's')} Sign out and erase this phone</button>`
  : `<details class="lost"><summary>Selling or passing on this phone?</summary>
    <p class="hint">Erase removes every property, photo, 3D scan and setting from this phone. Anything not backed up or synced is gone for good.</p>
    <button class="btn danger block" id="erase">${ic('trash-2', 's')} Erase this phone</button></details>`;
// The iPhone app keeps its scans' 3D models as files of their own, outside the database. Does nothing in the web app
async function removeScanFiles() {
  const RS = RoomScan(); if (!RS) return;
  try { await RS.deleteScans(); } catch (e) { console.error(e); alert("The 3D scan files couldn't be removed from this phone. Delete the Point Survey app to remove them."); } // an older build has no deleteScans
}
function bindErase() {
  document.getElementById('erase').onclick = async () => {
    const n = (await db.outbox().catch(() => [])).length; // counted now: with no signal, or signed out, the sync count is out of date
    if (!await sure({ title: 'Erase this phone?', body: `${n ? `${n} change${n === 1 ? " hasn't" : "s haven't"} uploaded yet and will be lost. ` : ''}This deletes every property, photo and setting on this phone.`, ok: 'Erase everything', word: 'ERASE' })) { toast('Nothing erased'); return; }
    tellTabs('erase'); await stopSync(); // a sync still running, here or in another window, would go on writing what it has downloaded
    await signOut('local');
    await removeScanFiles();
    for (let i = 0; i < 3 && await db.left().catch(() => 1); i++) await db.wipe().catch(() => {}); // empty it first: another open window can hold up deleting the database itself
    try { for (const k of await caches.keys()) if (/^ps-/.test(k)) await caches.delete(k); } catch {}
    try { await (await navigator.serviceWorker?.getRegistration?.())?.unregister(); } catch {}
    try { for (const k of Object.keys(localStorage)) if (/^ps-/.test(k)) localStorage.removeItem(k); } catch {} // only this app's own: other sites can share the address
    await new Promise(res => { const q = indexedDB.deleteDatabase('point-survey'); q.onsuccess = q.onerror = q.onblocked = () => res(); setTimeout(res, 3000); });
    if (await db.left().catch(() => 1)) { resumeSync(); tellTabs('account'); alert('This phone could not be fully erased. Close any other Point Survey windows and try again, or delete the app.'); location.hash = '#/'; render(); return; }
    location.replace(location.pathname);
  };
}
// Other windows of the app on this phone. 'erase': stop everything and show nothing. 'account': start again, as whoever is signed in now
const tabs = 'BroadcastChannel' in window ? new BroadcastChannel('point-survey') : null, tellTabs = m => { try { tabs?.postMessage(m); } catch {} };
if (tabs) tabs.onmessage = e => {
  if (e.data === 'account') { unsaved = null; location.reload(); }
  else if (e.data === 'erase') { erased = true; unsaved = null; stopSync(); document.querySelectorAll('dialog').forEach(d => d.remove());
    const show = () => { $app.innerHTML = '<div class="pad" id="erased"><h2>This phone has been erased</h2><p class="muted">It was done from another window of Point Survey. You can close this one.</p></div>'; };
    show(); rendering?.finally(show); } // a screen still being drawn would paint over the notice: say it again once that finishes (v55)
};
let wasSyncing = false, syncKind = '';
onSyncState(() => {
  // a sign-in form on screen stays as it is, or coming back from a password manager would find it emptied
  if (syncState.user || !document.getElementById('authf') || syncState.signedOut !== !!document.getElementById('wasout')) renderSyncBox();
  // crossfade with blur when the icon changes (cloud, spinner, tick, warning), not on every redraw
  const kind = syncState.running ? 'run' : syncState.error ? 'err' : syncState.pending ? 'pend' : 'ok';
  const b = document.querySelector('.icon-btn.sync'); if (b) { b.outerHTML = syncBadge(); if (kind !== syncKind) document.querySelector('.icon-btn.sync')?.classList.add('swap'); }
  syncKind = kind;
  const done = wasSyncing && !syncState.running && !syncState.error;
  wasSyncing = !!syncState.running;
  if (done) pulse(document.querySelector('.icon-btn.sync'));
});
// pulled changes from another device: refresh, unless you're mid-typing
window.addEventListener('sync-changed', async () => {
  const [, scr, pid] = location.hash.split('/'); if (scr === 'p' && pid && !await db.get('properties', pid).catch(() => true)) return propGone(pid).catch(() => {}); // the property on screen went, even mid-typing
  const a = document.activeElement;
  if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { a.addEventListener('blur', () => setTimeout(() => { if (!unsaved?.dirty()) render(); }, 300), { once: true }); return; }
  if (!document.querySelector('dialog[open]') && !unsaved?.dirty()) render(); // a redraw would wipe a half-filled form
});
setOnChange(() => scheduleSync());
// links that pre-pick a room on the Photos compare view (no inline handlers: the CSP blocks them)
document.addEventListener('click', e => { const a = e.target.closest?.('[data-cmproom]'); if (a) sessionStorage.cmpRoom = a.dataset.cmproom; });

// ---------- boot ----------
if ('serviceWorker' in navigator) {
  const hadSw = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then(reg => {
    // iPhone home-screen apps rarely look for updates on their own: check each time the app comes back
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  // A new version took over: the page still runs the old code until it reloads, so say so
  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    if (!hadSw || document.getElementById('updbar')) return;
    const v = await swVersion(), bar = document.createElement('div');
    bar.id = 'updbar'; bar.className = 'updbar'; bar.setAttribute('role', 'status');
    bar.innerHTML = `${ic('refresh-cw')}<span>Update ready (version ${esc(v)}). Reload to use it.</span><button class="btn primary" type="button">Reload</button>`;
    bar.querySelector('button').onclick = () => location.reload();
    document.body.appendChild(bar);
  });
}
navigator.storage?.persist?.().catch(() => {});
applyTextSize();
render();
initSync();

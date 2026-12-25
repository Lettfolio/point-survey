// The browser the suites run in (v57). BROWSER=webkit runs them in WebKit, the engine every iPhone browser uses; the default is Chromium.
// Suites take { chromium, devices } from here instead of from playwright: "chromium.launch()" then starts whichever browser BROWSER names.
//   isWebKit: true under WebKit, for the few checks that need Chromium's own tools (the DevTools protocol: heap figures, CPU throttling).
//   Those checks say "skipped in WebKit" and why; they still run in the Chromium jobs.
// v57 folded the Deal tab's groups, the Checks groups and certificates, and the Works headline's workings into rows that open. The suites written
// before v57 expect them open, so every new browser context opens those rows as they appear, unless PS_FOLDS=shut (test/v57.test.cjs checks them shut).
// v59: under WebKit, what the browser itself prints is kept aside (the last lines), so a page that crashes leaves something to go on: mock-supabase.cjs
// prints them as DIAG lines. Playwright writes them to stderr when DEBUG names pw:browser; it has to be set before playwright loads
const said = [], KEEP = (/^webkit$/i.test(process.env.BROWSER || '') || process.env.PS_PERSIST === '1') && !process.env.DEBUG;
if (KEEP) { process.env.DEBUG = 'pw:browser'; const w = process.stderr.write.bind(process.stderr);
  // v60: line by line. One write can hold the browser's lines and ours: only the browser's are kept aside, the rest is printed as it came
  process.stderr.write = (b, ...a) => { const t = String(b); if (!t.includes('pw:browser')) return w(b, ...a); const L = t.split(/(?<=\n)/), theirs = l => l.includes('pw:browser'), ours = L.filter(l => !theirs(l)).join('');
    said.push(...L.filter(l => theirs(l) && !/<launching>|command line/.test(l)).map(l => l.trimEnd().slice(0, 300))); said.splice(0, said.length - 200); return ours ? w(ours, ...a) : (a.find(x => typeof x === 'function')?.(), true); }; }
const pw = require('playwright');
const BROWSER = String(process.env.BROWSER || 'chromium').toLowerCase(), type = pw[BROWSER] || pw.chromium, isWebKit = type === pw.webkit;
const OPEN_FOLDS = () => { const sel = 'details.dsec, details.chkgrp, details.certrow, details.bhow';
  const go = () => { for (const d of document.querySelectorAll(sel)) if (!d.open && !d.dataset.auto) { d.dataset.auto = '1'; d.open = true; } };
  new MutationObserver(go).observe(document, { childList: true, subtree: true }); };
// WebKit in CI (v57.1): a throwaway (private) WebKit context refuses Blobs in IndexedDB ("Error preparing Blob/File data to be stored in
// object store"), and the app keeps every photo as a Blob, so under WebKit each "context" is a persistent one with its own empty temporary
// profile folder (deleted when it closes). That is how the phone keeps its data too. PS_PERSIST=1 does the same in Chromium, to try this path
// where WebKit can't be downloaded. The suites only use browser.newContext() and browser.close(), so those are all this stands in for.
const fs = require('fs'), os = require('os'), path = require('path');
const PERSIST = isWebKit || process.env.PS_PERSIST === '1';
// v61: WebKit on a Mac has the system's share sheet (Linux's has none), and the app hands a file to it when it is there. No test can press a button in that sheet, so
// it is taken away and the app saves the file instead, as on Linux. The suites that check sharing put their own navigator.share in afterwards
const NO_SHEET = () => { for (const k of ['share', 'canShare']) delete Navigator.prototype[k]; };
const folds = async c => { if (isWebKit) await c.addInitScript(NO_SHEET); if (process.env.PS_FOLDS !== 'shut') await c.addInitScript(OPEN_FOLDS); return c; };
async function launch(o = {}) {
  const lo = isWebKit ? { ...o, args: undefined } : o; // Chromium's command-line flags mean nothing to WebKit
  if (PERSIST) return persistent(lo);
  const b = await type.launch(lo), nc = b.newContext.bind(b);
  b.newContext = async (opts = {}) => folds(await nc(opts));
  return b;
}
function persistent(lo) {
  const open = new Set();
  const b = {
    async newContext(opts = {}) {
      const { defaultBrowserType, ...co } = opts, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-profile-'));
      const c = await type.launchPersistentContext(dir, { ...lo, ...co }), shut = c.close.bind(c);
      // it opens with a blank page. Closing it can end a persistent WebKit context (CI: "Target page, context or browser has been closed"),
      // so the suite's first newPage() is handed that page instead; init scripts and bindings added later still apply on its next navigation
      // v58: for the same reason a suite's page.close() must never close the context's last page (sw-release closes its tab, then opens a fresh one,
      // and WebKit ended the context there: one check, then nothing). So closing the last open page first opens a blank spare, and the next newPage()
      // is handed that spare. The suite still gets a brand-new tab each time, as it asked for
      const first = c.pages()[0], np = c.newPage.bind(c), spare = []; let handed = !first;
      const live = () => c.pages().filter(x => !x.isClosed());
      const guard = p => { const shut = p.close.bind(p); p.close = async (...a) => { if (!p.isClosed() && !live().some(x => x !== p)) spare.push(await np()); return shut(...a); }; return p; };
      c.newPage = async (...a) => { if (!handed && !first.isClosed()) { handed = true; return guard(first); } handed = true;
        while (spare.length) { const s = spare.shift(); if (!s.isClosed()) return guard(s); } return guard(await np(...a)); };
      c.close = async (...a) => { open.delete(c); try { await shut(...a); } finally { fs.rmSync(dir, { recursive: true, force: true }); } };
      open.add(c); return folds(c);
    },
    async close() { for (const c of [...open]) await c.close().catch(() => {}); },
    contexts: () => [...open], isConnected: () => true, browserType: () => type, version: () => 'persistent'
  };
  return b;
}
module.exports = { chromium: { launch, name: () => type.name() }, webkit: pw.webkit, devices: pw.devices, request: pw.request, BROWSER, isWebKit, said };

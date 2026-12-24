// The browser the suites run in (v57). BROWSER=webkit runs them in WebKit, the engine every iPhone browser uses; the default is Chromium.
// Suites take { chromium, devices } from here instead of from playwright: "chromium.launch()" then starts whichever browser BROWSER names.
//   isWebKit: true under WebKit, for the few checks that need Chromium's own tools (the DevTools protocol: heap figures, CPU throttling).
//   Those checks say "skipped in WebKit" and why; they still run in the Chromium jobs.
// v57 folded the Deal tab's groups, the Checks groups and certificates, and the Works headline's workings into rows that open. The suites written
// before v57 expect them open, so every new browser context opens those rows as they appear, unless PS_FOLDS=shut (test/v57.test.cjs checks them shut).
const pw = require('playwright');
const BROWSER = String(process.env.BROWSER || 'chromium').toLowerCase(), type = pw[BROWSER] || pw.chromium, isWebKit = type === pw.webkit;
const OPEN_FOLDS = () => { const sel = 'details.dsec, details.chkgrp, details.certrow, details.bhow';
  const go = () => { for (const d of document.querySelectorAll(sel)) if (!d.open && !d.dataset.auto) { d.dataset.auto = '1'; d.open = true; } };
  new MutationObserver(go).observe(document, { childList: true, subtree: true }); };
async function launch(o = {}) {
  const b = await type.launch(isWebKit ? { ...o, args: undefined } : o), nc = b.newContext.bind(b); // Chromium's command-line flags mean nothing to WebKit
  b.newContext = async (opts = {}) => { const c = await nc(opts); if (process.env.PS_FOLDS !== 'shut') await c.addInitScript(OPEN_FOLDS); return c; };
  return b;
}
module.exports = { chromium: { launch, name: () => type.name() }, webkit: pw.webkit, devices: pw.devices, request: pw.request, BROWSER, isWebKit };

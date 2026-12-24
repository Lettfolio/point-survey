// v56 "the big ones": the iPhone app's own camera with the prompt on screen, stages from the priced schedule, standard terms on the agreement,
// interim valuation, cash flow from the contract, a refurbishment bridge, text size, the app's own dialogs for what can't be undone, alarms one by one
// and Wales, and the reports' logo, plan dimensions, stairs and light taps.
//   test/run-all.sh v56      or      python3 -m http.server 8123 &   then   node test/v56.test.cjs   (ONLY=4 runs the parts whose names start with 4)
// Emulated iPhone 14, service workers blocked, Supabase answered by mock-supabase.cjs. The iPhone plugins (PSCamera, PSDevice) are faked in the page,
// as test/lidar.test.cjs fakes RoomScan: the Swift can't run here, so these check the web side and that the Swift is there and registered.
const { Cloud, phone, prop, room, nap, close, readBackup } = require('./mock-supabase.cjs');
const fs = require('fs'), os = require('os'), path = require('path');
let fails = 0, checks = 0; const ok = (n, c, x) => { checks++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : '  ' + JSON.stringify(x ?? '').slice(0, 900))); if (!c) fails++; };
const U0 = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
async function app(name = 'A', cloud = new Cloud(), init) {
  const A = await phone(cloud, name); const pg = A.pg; pg.setDefaultTimeout(15000);
  A.native = []; pg.on('dialog', d => A.native.push(d.message())); // the browser's own pop-ups: none of the v56 flows should raise one
  if (init) { await A.ctx.addInitScript(init); await pg.reload(); await nap(300); }
  // v58: CI also runs this suite with the rows shut (PS_FOLDS=shut). What a check waits for is then opened the way a person would: the rows around it
  A.open = async (h, sel) => { await pg.goto(U0 + '#/' + h); await pg.reload(); const s = sel || (/^p\/\w+\/print/.test(h) ? 'article.print' : /^p\//.test(h) ? '#tab > :not([hidden])' : 'main');
    await pg.waitForSelector(s, { state: 'attached' }); await pg.evaluate(s => { for (let d = document.querySelector(s)?.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true; }, s); await pg.waitForSelector(s); };
  A.text = async s => (await pg.locator(s).first().innerText()).replace(/\s+/g, ' ');
  A.prop = (id = 'p1') => A.get('properties', id);
  A.until = async (f, ms = 6000) => { const t = Date.now(); let v; do { v = await f(); if (v) return v; await nap(60); } while (Date.now() - t < ms); return v; };
  A.demo = async () => { await pg.goto(U0); await pg.waitForSelector('#demo'); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await nap(1500); return (await A.all('properties'))[0].id; };
  // a tap that counts: on screen already, no scrolling to reach it
  A.taps = 0; A.tap = async sel => { const l = pg.locator(sel).first(); await l.waitFor(); const seen = await l.evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }); A.taps++; A.noScroll &&= seen; await l.click({ noWaitAfter: true }); return seen; };
  return A;
}
const part = async (n, f) => { if (process.env.ONLY && !n.startsWith(process.env.ONLY)) return; try { await f(); } catch (e) { ok(`${n}: ran to the end`, false, e.stack.slice(0, 700)); } };
const d2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`, day = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const gbpN = t => +String(t).replace(/[£,\s]/g, '');

// The iPhone app, faked: PSCamera runs a script of what the person taps in the viewfinder (shoot, skip, back, done), the way the Swift does;
// PSDevice counts the light taps and reports the phone's text size. A file input opened instead is counted, and doesn't open
const NATIVE = () => {
  const jpeg = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.fillStyle = '#7a8'; g.fillRect(0, 0, 64, 48); return c.toDataURL('image/jpeg', .8).split(',')[1]; })();
  window.__cam = []; window.__shutter = 0; window.__haptic = []; window.__files = 0;
  const realClick = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { window.__files++; setTimeout(() => this.dispatchEvent(new Event('cancel')), 30); return; } return realClick.call(this); };
  window.Capacitor = { isNativePlatform: () => true, convertFileSrc: p => p, Plugins: {
    PSCamera: { capture: async o => { window.__cam.push({ n: o.shots.length, titles: o.shots.map(s => s.title), place: o.shots[0]?.place, maxSize: o.maxSize });
      if (window.__camThrow) throw new Error('Camera access was not allowed.');
      const script = (window.__camScript || []).slice(), shots = {}; let at = o.start || 0;
      while (true) { const a = script.shift() || 'shoot';
        if (a === 'done') return { shots: Object.keys(shots).map(i => ({ i: +i, data: shots[i] })), at, closed: true };
        if (a === 'shoot') { window.__shutter++; shots[at] = jpeg; at++; } else if (a === 'skip') at++; else if (a === 'back') at = Math.max(0, at - 1);
        if (at >= o.shots.length) return { shots: Object.keys(shots).map(i => ({ i: +i, data: shots[i] })), at: o.shots.length, closed: false }; } } },
    PSDevice: { haptic: async o => { window.__haptic.push(o?.style || 'light'); }, textScale: async () => ({ scale: window.__scale || 1 }) } } };
};
const BED = (o = {}) => room({ id: 'r1', name: 'Bedroom 1', type: 'bedroom', floor: 'First', length: '', width: '', ...o });
const HOUSE = o => prop({ status: 'viewing', price: 95000, ...o, deal: { gdv: 150000, rent: 850, worksSource: 'manual', worksManual: 40000, ...o?.deal } });

(async () => {
  const t0 = Date.now(); let demoA; const demo = async () => { if (!demoA) { demoA = await app('D'); demoA.pid = await demoA.demo(); } return demoA; };

  await part('1 native camera', async () => {
    const A = await app('A', new Cloud(), NATIVE), pg = A.pg; await A.put('properties', HOUSE()); await A.put('rooms', BED());
    const prompts = ['Wide from doorway', 'Opposite corner', 'Window wall', 'Ceiling', 'Floor'];
    await A.open('p/p1/walk/r1/0', '#wcamb'); A.taps = 0; A.noScroll = true;
    await A.tap('#wcamb'); await pg.waitForFunction(() => /\/walk\/r1\/size$/.test(location.hash));
    A.taps += await pg.evaluate(() => window.__shutter); // each shutter press in the viewfinder is a tap
    const ph = (await A.all('photos')).filter(p => p.roomId === 'r1');
    const cam = await pg.evaluate(() => ({ cam: window.__cam, shutter: window.__shutter, files: window.__files }));
    ok('1 "Take photo" opens the camera once for the room\'s 5 prompts, in order, with the room named', cam.cam.length === 1 && cam.cam[0].n === 5 && cam.cam[0].titles.join('|') === prompts.join('|') && cam.cam[0].place === 'Bedroom 1', cam);
    ok('1 five shots are five shutter presses and no file input', cam.shutter === 5 && cam.files === 0, cam);
    ok('1 each photo lands in Bedroom 1 under its own prompt, as a viewing photo', ph.length === 5 && prompts.every(pr => ph.some(p => p.prompt === pr && p.stage === 'viewing')), ph.map(p => [p.prompt, p.stage]));
    ok('1 the photos are real pictures with thumbnails', ph.every(p => p.blob && p.thumb), ph.length);
    await pg.waitForSelector('#wsz'); await A.tap('#wsz [name=length]'); await pg.keyboard.type('3.6'); await A.tap('#wsz [name=width]'); await pg.keyboard.type('3.1'); A.taps++; await pg.evaluate(() => document.activeElement.blur()); await nap(150); /* the tap that puts the number pad away (it has no return key) */ await A.tap('#wnext');
    const r = await A.until(async () => { const x = await A.get('rooms', 'r1'); return x?.length && x?.width ? x : null; });
    ok(`1 a room of 5 shots plus its sizes takes ${A.taps} taps (12 or fewer), with nothing scrolled`, A.taps <= 12 && A.noScroll && String(r?.length) === '3.6' && String(r?.width) === '3.1', { taps: A.taps, noScroll: A.noScroll, r });
    ok('1 the camera is asked for JPEGs of a sensible size', cam.cam[0].maxSize >= 1200 && cam.cam[0].maxSize <= 2400, cam.cam[0]);

    await A.put('rooms', BED({ id: 'r2', name: 'Bedroom 2', order: 1 })); 
    await A.open('p/p1/walk/r2/0', '#wcamb'); await pg.evaluate(() => { window.__cam = []; window.__shutter = 0; window.__files = 0; window.__camScript = ['shoot', 'shoot', 'back', 'shoot', 'skip', 'done']; }); await pg.click('#wcamb'); await pg.waitForFunction(() => /\/walk\/r2\/3$/.test(location.hash));
    const p2 = (await A.all('photos')).filter(p => p.roomId === 'r2');
    ok('1 Skip moves on, Back goes back and a new shot replaces the one there, Done keeps what was taken and stops on the prompt it was at', p2.length === 2 && p2.some(p => p.prompt === prompts[0]) && p2.some(p => p.prompt === prompts[1]), p2.map(p => p.prompt));
    ok('1 three shutter presses, still no file input', await pg.evaluate(() => window.__shutter === 3 && window.__files === 0));

    await A.open('p/p1/walk/r2/2', '#wcamb'); await pg.evaluate(() => { window.__camThrow = true; window.__files = 0; }); await pg.click('#wcamb'); await nap(500);
    ok('1 if the camera plugin fails, the file input (the system camera) opens instead', await pg.evaluate(() => window.__files === 1));
    const log = await pg.evaluate(() => JSON.parse(localStorage.getItem('ps-errors') || '[]').map(x => x.kind + ':' + x.msg));
    ok('1 and the failure is kept in the error log', log.some(x => /^camera:Camera access/.test(x)), log);
    
    await A.open('p/p1/walk/r1/0', '#wcam'); await pg.evaluate(() => { window.__camThrow = false; window.__cam = []; window.__camScript = ['shoot']; }); await pg.click('#wcam'); await nap(800);
    const c1 = await pg.evaluate(() => window.__cam[0]);
    ok('1 Retake takes one shot through the same camera, with the prompt on screen', c1?.n === 1 && c1.titles[0] === 'Wide from doorway', c1);
    ok('1 no browser pop-ups, no page errors', !A.native.length && !A.errs.length, { native: A.native, errs: A.errs }); await A.ctx.close();

    const B = await app('B'), pb = B.pg; await B.put('properties', HOUSE()); await B.put('rooms', BED()); await B.open('p/p1/walk/r1/0', '#wcamb');
    const fc = pb.waitForEvent('filechooser', { timeout: 4000 }).then(() => true).catch(() => false); await pb.click('#wcamb');
    ok('1 in the browser, Take photo still opens the file input', await fc); await B.ctx.close();

    const sw = read('native/ios/App/App/CapacitorView.swift'), plist = read('native/ios/App/App/Info.plist');
    ok('1 the Swift camera plugin sits beside RoomScan and PrintShare and is registered the same way', /registerPluginInstance\(PrintSharePlugin\(\)\)\s*\n\s*bridge\?\.registerPluginInstance\(CameraPlugin\(\)\)/.test(sw) && /jsName = "PSCamera"/.test(sw) && /CAPPluginMethod\(name: "capture"/.test(sw), '');
    ok('1 it uses AVFoundation: a live preview, a photo output, JPEG, and the prompt, Back, Skip and Done over the viewfinder', ['import AVFoundation', 'AVCaptureVideoPreviewLayer', 'AVCapturePhotoOutput', 'AVVideoCodecType.jpeg', 'jpegData(withCompressionQuality', '"Back"', '"Skip"', '"Done"', 'titleL.text = p.title'].every(k => sw.includes(k)), '');
    ok('1 Info.plist says why the camera is used', /<key>NSCameraUsageDescription<\/key>\s*<string>[^<]*photos[^<]*<\/string>/.test(plist));
  });

  await part('2 stages from the priced schedule', async () => {
    const D = await demo(), pg = D.pg, id = D.pid; await D.open(`p/${id}/builders`, '#ctr');
    ok('2 with no stages, "Stages from the schedule" comes first and the old template is still offered', await pg.locator('#stsched.primary').count() === 1 && await pg.locator('#ststd').count() === 1);
    await pg.click('#stsched'); await pg.waitForSelector('[data-st]'); const st = (await D.prop(id)).contract.stages;
    const sum = st.reduce((t, x) => t + x.pct, 0), strip = st.find(x => /strip/i.test(x.name));
    ok('2 demo: the stages add to 100%', sum === 100, st.map(x => [x.name, x.pct]));
    ok('2 strip-out is 5% or less (the strip-out here was done before the builder)', !strip || strip.pct <= 5, st.map(x => [x.name, x.pct]));
    ok('2 stage 1 is "Materials ordered (against supplier invoices)", optional, at 0%', /^Materials ordered \(against supplier invoices\)$/.test(st[0].name) && st[0].pct === 0 && /Optional/.test(st[0].trigger), st[0]);
    ok('2 each stage knows the work it pays for, and the last is practical completion', st.every(x => x.upTo) && st.at(-1).upTo === 'end' && /Practical completion/.test(st.at(-1).name), st.map(x => x.upTo));
    ok('2 no stage runs ahead of the work, so no warning', await pg.locator('#stahead').count() === 0);
    const t = await D.text('#ctr'); ok('2 the optional materials stage asks for nothing and is not the next payment', /Optional: type a %/.test(t) && !/next payment<br><small>when: Optional/.test(await pg.locator('.stats').innerHTML()), t.slice(0, 400));
    await D.patch('properties', id, { contract: { ...(await D.prop(id)).contract, stages: [] } }); await D.open(`p/${id}/builders`, '#ctr'); await pg.click('#ststd'); await pg.waitForSelector('#stahead');
    const w = await D.text('#stahead'); const m = w.match(/(\d+)% paid for about (\d+)% of the work/);
    ok('2 the old 10/15/20 template shows "25% paid for about 2% of the work" at strip-out', !!m && m[1] === '25' && +m[2] <= 5 && /Strip-out complete/.test(w), w);
    // a contract made before v56 keeps its stages, and a stage named in words is still judged
    const A = await app(); await A.put('properties', prop({ builders: [{ id: 'b1', name: 'Ace', lump: 20000 }], contractor: 'b1', contract: { stages: [{ id: 's1', name: 'Start', pct: 30 }, { id: 's2', name: 'Plastered', pct: 30 }, { id: 's3', name: 'Done', pct: 40 }], retentionPct: 5, retentionMonths: 3 } }));
    await A.put('rooms', room()); await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'paint', qty: 40, rate: 10, status: 'planned', created: '2026-01-01T00:00:00.000Z' });
    await A.open('p/p1/builders', '#ctr'); const kept = (await A.prop()).contract.stages;
    ok('2 an existing contract keeps its stages as they were', kept.map(x => `${x.name}:${x.pct}`).join(',') === 'Start:30,Plastered:30,Done:40' && kept.every(x => !x.upTo), kept);
    ok('2 and no page errors', !A.errs.length && !D.errs.length, [A.errs, D.errs]); await A.ctx.close();
  });

  await part('3 standard terms', async () => {
    const D = await demo(), pg = D.pid && D.pg, id = D.pid; const p = await D.prop(id); if (!p.contract?.stages?.length) { await D.open(`p/${id}/builders`, '#ctr'); await pg.click('#stsched'); await nap(500); }
    await D.patch('properties', id, { contract: { ...(await D.prop(id)).contract, stages: [] } }); await D.open(`p/${id}/builders`, '#ctr'); await pg.click('#stsched'); await nap(500);
    await D.open(`p/${id}/print/contract`); let t = await D.text('article');
    ok('3 the agreement prints "5. Standard terms" headed as template terms to have a solicitor check', await pg.locator('#terms').count() === 1 && /5\. Standard terms/.test(t) && /Template terms, not legal advice: have a solicitor check them\./.test(t), t.slice(t.indexOf('Standard terms') - 20, t.indexOf('Standard terms') + 200));
    const st = (await D.prop(id)).contract.stages.length, terms = await D.text('#terms');
    ok('3 with this contract\'s own stages and retention figures', terms.includes(`(${st} stages, £34,675 before retention)`) && terms.includes('Retention of 5% (£1,825)') && terms.includes('6-month defects period'), terms.slice(0, 600));
    ok('3 payment notices, disputes, principal contractor and a construction phase plan, insurance before start, Building Regulations notices, ending it, working hours, delays', ['pay less notice', 'adjudication', 'principal contractor', 'construction phase plan', 'public liability insurance', 'building control', 'Ending the contract', '8am to 6pm', 'Delays'].every(k => terms.toLowerCase().includes(k.toLowerCase())), terms);
    ok('3 the JCT Minor Works pointer shows at £36,500', /JCT Minor Works/.test(await D.text('#jct')) && /£36,500/.test(await D.text('#jct')));
    ok('3 it claims to comply with no Act and names no Act as met', !/compl(y|ies|iant)|in accordance with|satisf(y|ies) the/i.test(terms), terms);
    ok('3 no delay damages unless typed', !/for each week or part week/.test(terms));
    ok('3 signatures move to section 6', /6\. Signed/.test(t));
    await D.open(`p/${id}/builders`, '#ctr'); await pg.evaluate(() => { document.querySelector('details[data-fold=ret]').open = true; }); await pg.fill('[data-cf=ldWeek]', '150'); await pg.press('[data-cf=ldWeek]', 'Tab'); await nap(500);
    await D.open(`p/${id}/print/contract`); ok('3 delay damages typed as £150 a week are printed', /pays the client £150 for each week or part week of delay/.test(await D.text('#terms')));
    await D.open(`p/${id}/builders`, '#ctr'); await pg.evaluate(() => { document.querySelector('details[data-fold=ret]').open = true; }); await pg.uncheck('#termson'); await nap(500);
    await D.open(`p/${id}/print/contract`); t = await D.text('article');
    ok('3 switched off for this contract, the section goes and Signed is section 5 again', await pg.locator('#terms').count() === 0 && /5\. Signed/.test(t) && (await D.prop(id)).contract.terms === false, t.slice(-300));
    const A = await app(); await A.put('properties', prop({ builders: [{ id: 'b1', name: 'Ace', lump: 10000 }], contractor: 'b1', contract: { stages: [{ id: 's1', name: 'Start', pct: 50 }, { id: 's2', name: 'Practical completion', pct: 50 }], retentionPct: 5, retentionMonths: 6 } }));
    await A.open('p/p1/print/contract'); ok('3 at £10,000 the terms print without the JCT pointer', await A.pg.locator('#terms').count() === 1 && await A.pg.locator('#jct').count() === 0);
    await A.ctx.close();
  });

  await part('4 interim valuation', async () => {
    const A = await app(), pg = A.pg; const W = (id, key, p) => ({ id, propertyId: 'p1', roomId: 'r1', key, qty: 10, rate: 10, status: 'quoted', created: `2026-01-0${id.slice(1)}T00:00:00.000Z` });
    await A.put('properties', prop({ builders: [{ id: 'b1', name: 'Ace', lines: { w1: { p: 1000 }, w2: { p: 2000 }, w3: { p: 3000 }, w4: { p: 4000 } } }], contractor: 'b1', contract: { stages: [{ id: 's1', name: 'Strip-out complete', pct: 50 }, { id: 's2', name: 'Practical completion', pct: 50 }], retentionPct: 5, retentionMonths: 6 }, payments: [{ id: 'pay1', date: day(-3), amount: 4000, builderId: 'b1', desc: 'On account' }] }));
    await A.put('rooms', room()); for (const [i, k] of [['w1', 'paint'], ['w2', 'skimw'], ['w3', 'carpet'], ['w4', 'kitchen']]) await A.put('works', W(i, k));
    await A.open('p/p1/builders', '#ctr'); await pg.evaluate(() => { document.querySelector('details[data-fold=val]').open = true; });
    ok('4 Work done lists each line of the contract with its price and 0, 25, 50, 75 or 100%', await pg.locator('#valf [data-prog]').count() === 4 && (await pg.locator('#valf [data-prog=w1] option').allInnerTexts()).join(',') === '0%,25%,50%,75%,100%');
    for (const [w, v] of [['w1', '100'], ['w2', '50'], ['w3', '25']]) { await pg.evaluate(() => { document.querySelector('details[data-fold=val]').open = true; }); await pg.selectOption(`#valf [data-prog=${w}]`, v); await nap(500); }
    const t = await A.text('#workdone');
    ok('4 marked to a known total: value of work done is £1,000 + £1,000 + £750 = £2,750, to the pound, beside what is paid', /Work done £2,750 of £10,000 \(28%\)/.test(t) && /against £4,000 paid \(40%\)/.test(t), t);
    ok('4 paid more than done shows the warning, red when more than 10 points ahead', /£1,250 paid ahead of the work\. Hold the next payment/.test(t) && await pg.locator('#workdone.bad').count() === 1, t);
    const w1 = await A.get('works', 'w1'), w2 = await A.get('works', 'w2'); ok('4 100% marks the line done; less than 100% leaves it as it was', w1.status === 'done' && w1.prog === 100 && w2.status === 'quoted' && w2.prog === 50, [w1, w2]);
    await A.patch('works', 'w4', { status: 'done' }); await A.open('p/p1/builders', '#ctr');
    ok('4 a line marked done elsewhere still counts as 100%', /Work done £6,750 of £10,000/.test(await A.text('#workdone')), await A.text('#workdone'));
    await A.open('p/p1/print/valuation'); const v = await A.text('article');
    ok('4 the valuation PDF is dated, one table of lines, and the sums: work done, less retention, less paid, due', /Interim valuation/.test(v) && new RegExp(`Valued ${new Date().getDate()} `).test(v) && await pg.locator('#valt tbody tr:not(.vgrp):not(.vsub)').count() === 5 /* v57: lines are grouped by stage with subtotal rows */ && /Value of work done £6,750 Less retention \(5%, held from the last stage only\) £0 Less paid to date −£4,000 Due on this valuation £2,750/ /* v58: retention as the agreement says it, from the last stage */.test(await A.text('#valsum')), await A.text('#valsum'));
    await A.patch('works', 'w4', { status: 'quoted' }); await A.open('p/p1/print/valuation');
    ok('4 paid ahead, the PDF says nothing is due and by how much it is ahead', /Paid ahead of the work £1,250/.test(await A.text('#valsum')) && /Nothing is due/.test(await A.text('#valahead')), await A.text('#valsum'));
    ok('4 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('5 cash flow from the contract', async () => {
    const D = await demo(), pg = D.pg, id = D.pid; await D.patch('properties', id, { contract: { ...(await D.prop(id)).contract, stages: [], terms: true } }); await D.open(`p/${id}/builders`, '#ctr'); await pg.click('#stsched'); await nap(600);
    await D.open(`p/${id}/print/sow`); await pg.waitForSelector('#cashflow');
    const rows = await pg.$$eval('#cashflow tbody tr', T => T.map(r => [...r.cells].map(c => c.innerText.trim())));
    const months = rows.filter(r => r[0] !== 'If needed'), last = months.at(-1), mon = s => { const d = new Date('1 ' + s); return d.getFullYear() * 12 + d.getMonth(); };
    ok('5 the months add up to the contract sum, £36,500', gbpN(last[3]) === 36500 && months.reduce((t, r) => t + gbpN(r[2]), 0) === 36500, rows);
    ok('5 the £1,825 retention is paid on its own, 6 months after the month of practical completion', /^Retention$/.test(last[1]) && gbpN(last[2]) === 1825 && mon(last[0]) - mon(months.find(r => /Practical completion/.test(r[1]))[0]) === 6, rows);
    ok('5 each stage is in the month its work is due to finish, in order', months.slice(0, -1).every((r, i, a) => !i || mon(r[0]) >= mon(a[i - 1][0])) && months.some(r => /First fix/.test(r[1])), rows);
    ok('5 contingency is its own "if needed" row, not in the total', /If needed/.test(rows.at(-1)[0]) && gbpN(rows.at(-1)[2]) === 3650 && rows.at(-1)[3] === '', rows.at(-1));
    const A = await app(); await A.put('properties', HOUSE({ status: 'works' })); await A.put('rooms', room()); await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'paint', qty: 40, rate: 10, status: 'planned', created: '2026-01-01T00:00:00.000Z' });
    await A.open('p/p1/print/sow'); const t = await A.text('article');
    ok('5 without stages the table is as before: spread over the work, with contingency', /Spend by month \(with contingency\)/.test(t) && await A.pg.locator('#cashflow').count() === 0); await A.ctx.close();
  });

  await part('6 refurbishment bridge', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE());
    const read = async () => { await A.open('p/p1/deal', '#allin'); return { allIn: gbpN((await pg.locator('#allin b').last().innerText())), peak: gbpN(await pg.locator('.stat', { hasText: 'cash needed before refinance' }).locator('span').first().innerText()) }; };
    // by hand: £95,000 price, SDLT £4,750, legal £2,000, survey £700, works £40,000, 6 months' bills £1,740, refinance £1,000;
    // bridge £66,500 (70%): fee 2% £1,330, interest 0.69% a month for 6 months £2,753.10, valuation and legal £1,300
    const base = 95000 + 4750 + 2000 + 700 + 40000 + 1740 + 1000 + 1330 + 2753.1 + 1300, r0 = await read();
    ok('6 all three at their defaults give the figures as before, to the pound', r0.allIn === Math.round(base) && r0.peak === Math.round(base - 2753.1 - 1000 - 66500), [r0, Math.round(base)]);
    const set = async (k, v) => { await A.patch('properties', 'p1', { deal: { ...(await A.prop()).deal, [k]: v } }); };
    await set('bridgeWorks', 100); const r1 = await read();
    // the lender also pays the £40,000 works: £800 more fee (2%) and £1,656 more interest (0.69% × 6 on £40,000); interest is paid from the refinance
    ok('6 with 100% of the works funded, cash needed before refinance falls by the works less the fee on them (£39,200), and the all-in rises by fee and interest (£2,456)', r0.peak - r1.peak === 39200 && r1.allIn - r0.allIn === 2456, [r0, r1]);
    await set('bridgeWorks', 0); await set('bridgeExit', 1); const r2 = await read();
    ok('6 a 1% exit fee adds 1% of the £66,500 bridge (£665) to the all-in, paid from the refinance', r2.allIn - r0.allIn === 665 && r2.peak === r0.peak, [r0, r2]);
    await set('bridgeExit', 0); await set('bridgeMin', 9); const r3 = await read();
    ok('6 a 9-month minimum on a 6-month plan adds 3 months\' interest (£1,376.55, so £1,377)', r3.allIn - r0.allIn === 1377, [r0, r3]);
    const t = await A.text('#tab'); ok('6 the workings name the minimum term', /Bridge interest \(minimum 9 months\)/.test(t), t.slice(0, 200));
    await A.open('p/p1/deal', '#allin'); const lab = await pg.evaluate(() => [...document.querySelectorAll('input[data-d]')].filter(i => /bridgeWorks|bridgeExit|bridgeMin/.test(i.dataset.d)).map(i => [i.dataset.d, parseFloat(getComputedStyle(i).fontSize)]));
    ok('6 the three settings are on the Deal tab, 16 px or more', lab.length === 3 && lab.every(([, f]) => f >= 16), lab);
    await set('fund', 'btl'); await set('bridgeWorks', 100); await A.open('p/p1/deal', '#allin'); ok('6 a buy-to-let mortgage ignores them', await pg.locator('input[data-d=bridgeWorks]').count() === 0);
    await A.open('settings', '#sf'); ok('6 and Settings has their defaults', await pg.locator('[name=d_bridgeWorks]').count() === 1 && await pg.locator('[name=d_bridgeExit]').count() === 1 && await pg.locator('[name=d_bridgeMin]').count() === 1);
    ok('6 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('7 text size', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ status: 'let', builders: [{ id: 'b1', name: 'Ace', lump: 20000 }], contractor: 'b1', tenancy: { tenants: 'Sam Obi', start: day(-30), rent: 800, docs: {} } })); await A.put('rooms', room());
    await A.open('settings', '#tsize'); ok('7 Settings offers Standard, Large and Larger (no phone setting in a browser)', (await pg.locator('#tsize button').allInnerTexts()).join('|') === 'Standard|Large|Larger');
    await pg.click('#tsize [data-ts=xl]'); await nap(300);
    ok('7 Larger sets the root size to 130% and is kept', await pg.evaluate(() => document.documentElement.style.fontSize === '130%' && document.documentElement.classList.contains('ts-big') && localStorage.getItem('ps-textsize') === 'xl'));
    const fit = () => pg.evaluate(() => {
      const bar = document.querySelector('.bnav'), b = bar.getBoundingClientRect(), A = [...bar.querySelectorAll('a')], out = { clipped: [], over: [], bar: [b.left, b.right, b.bottom, innerWidth, innerHeight] };
      for (const a of A) { if (a.scrollWidth > a.clientWidth + 1 || a.scrollHeight > a.clientHeight + 1) out.clipped.push(a.textContent); const r = a.getBoundingClientRect(); if (r.right > innerWidth + .5 || r.left < -.5) out.over.push(a.textContent); }
      for (let i = 1; i < A.length; i++) if (A[i].getBoundingClientRect().left < A[i - 1].getBoundingClientRect().right - .5) out.over.push(A[i].textContent);
      out.ok = !out.clipped.length && !out.over.length && b.bottom <= innerHeight + .5; return out; });
    // what sticks out to the side of the screen, apart from things inside a box that scrolls sideways on purpose (tables, chips)
    const side = () => pg.evaluate(() => { const bad = []; for (const e of document.querySelectorAll('main *, .top *, .tabs *, .bnav *')) { const r = e.getBoundingClientRect(); if (!r.width || r.right <= innerWidth + 1) continue;
      let p = e.parentElement, inBox = false; while (p && p !== document.body) { const s = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(s.overflowX) && p.getBoundingClientRect().right <= innerWidth + 1) { inBox = true; break; } p = p.parentElement; } if (!inBox) bad.push((e.id || e.className || e.tagName) + ':' + Math.round(r.right)); } return { bad: bad.slice(0, 6), sw: document.documentElement.scrollWidth, w: innerWidth }; });
    const tabs = ['overview', 'rooms', 'works', 'builders', 'deal', 'let'];
    for (const [label, w, setup] of [['at Larger, 390 px wide', 390, 'xl'], ['at 200% zoom (195 px wide, Standard)', 195, 'std']]) {
      await pg.evaluate(k => localStorage.setItem('ps-textsize', k), setup); await pg.setViewportSize({ width: w, height: 664 });
      await A.open('p/p1/overview'); const f = await fit(); ok(`7 ${label}: every bottom-bar label is whole, nothing clipped or covered, the bar on screen`, f.ok, f);
      const bad = []; for (const t of tabs) { await A.open(`p/p1/${t}`); await nap(200); const s = await side(); if (s.bad.length || s.sw > s.w + 1) bad.push([t, s]); }
      ok(`7 ${label}: no sideways scroll on ${tabs.join(', ')}`, !bad.length, bad);
      await A.open('p/p1/overview'); const cov = await pg.evaluate(() => { scrollTo(0, 1e6); const m = document.querySelector('main.has-bnav'), last = [...m.children].filter(e => e.offsetParent).pop(), bar = document.querySelector('.bnav').getBoundingClientRect(); return { last: last.getBoundingClientRect().bottom, bar: bar.top }; });
      ok(`7 ${label}: the end of the page scrolls clear of the bottom bar`, cov.last <= cov.bar + 1, cov);
    }
    await pg.setViewportSize({ width: 390, height: 664 }); await pg.evaluate(() => localStorage.setItem('ps-textsize', 'xl'));
    await A.open('p/p1/let'); const small = await pg.evaluate(() => [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]), select, textarea')].filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).length);
    const big = await pg.evaluate(() => parseFloat(getComputedStyle(document.querySelector('input:not([type=checkbox])')).fontSize));
    ok('7 at Larger every input is still 16 px or more, and grows with the text', !small && big >= 20, { small, big });
    ok('7 no page errors', !A.errs.length, A.errs); await A.ctx.close();
    const B = await app('B', new Cloud(), NATIVE); await B.ctx.addInitScript(() => { window.__scale = 1.4; }); await B.pg.reload(); await nap(600);
    ok('7 in the iPhone app it follows the phone\'s Larger Text (140% here) until a size is picked', await B.pg.evaluate(() => document.documentElement.style.fontSize === '140%'));
    await B.open('settings', '#tsize'); ok('7 and Settings shows "Follow the phone" as chosen', /Follow the phone/.test(await B.text('#tsize .on')));
    await B.ctx.close();
  });

  await part('8 the app\'s own dialogs', async () => {
    ok('8 no prompt() left in app.js', !/\bprompt\(/.test(read('app.js')));
    const A = await app(), pg = A.pg; A.sureAuto = false; await A.put('properties', prop()); await A.put('rooms', room()); await A.put('rooms', room({ id: 'r2', name: 'Back room', order: 1 }));
    await A.open('settings', '#syncbox'); await pg.waitForSelector('#erase', { state: 'attached' }); await pg.locator('#erase').evaluate(e => e.click()); await pg.waitForSelector('dialog.sure[open]');
    const d0 = await pg.evaluate(() => { const d = document.querySelector('dialog.sure[open]'); return { focus: document.activeElement?.name, off: d.querySelector('[data-yes]').disabled, red: getComputedStyle(d.querySelector('[data-yes]')).backgroundColor, text: d.innerText }; });
    ok('8 Erase opens the app\'s own dialog: what goes, a field to type ERASE in (focused), a red button that waits for the word', d0.focus === 'w' && d0.off && /rgb\(185, 28, 28\)/.test(d0.red) && /Type ERASE to confirm/.test(d0.text), d0);
    await pg.keyboard.type('nope'); ok('8 the wrong word leaves the button off', await pg.evaluate(() => document.querySelector('dialog.sure [data-yes]').disabled));
    await pg.keyboard.press('Enter'); await nap(200); ok('8 and Enter with the wrong word erases nothing', (await A.all('properties')).length === 1 && await pg.locator('dialog.sure[open]').count() === 1);
    await pg.click('dialog.sure [data-no]'); await nap(300); ok('8 Cancel closes it and says nothing was erased', await pg.locator('dialog.sure').count() === 0 && (await A.all('properties')).length === 1 && /Nothing erased/.test(await pg.locator('.toast').innerText()));
    await pg.locator('#erase').evaluate(e => e.click()); await pg.waitForSelector('dialog.sure[open] [name=w]'); await pg.keyboard.type('ERASE'); await pg.keyboard.press('Enter');
    // v58.1: erasing ends by opening the app afresh (location.replace, no hash). Waits for that page and its Home screen, so nothing below runs in
    // the page being left (WebKit in CI: "Execution context was destroyed" on the next database write)
    await pg.waitForURL(u => !u.hash, { timeout: 15000, waitUntil: 'load' }); await pg.waitForSelector('#demo', { timeout: 15000 });
    await A.until(async () => !(await A.all('properties').catch(() => [1])).length, 8000);
    ok('8 by keyboard: typing ERASE and Enter erases the phone', !(await A.all('properties')).length);
    await A.put('properties', prop()); await A.put('rooms', room()); await A.put('rooms', room({ id: 'r2', name: 'Back room', order: 1 }));
    await A.open('p/p1/r/r2', '#rf'); await pg.locator('#delroom').evaluate(e => { e.closest('details').open = true; }); await pg.click('#delroom'); await pg.waitForSelector('dialog.sure[open]');
    ok('8 Delete room asks in the app\'s dialog, naming the room, with the focus on Cancel', /Delete Back room\?/.test(await A.text('dialog.sure[open]')) && await pg.evaluate(() => document.activeElement?.hasAttribute('data-no')));
    await pg.click('dialog.sure [data-yes]'); await A.until(async () => !(await A.get('rooms', 'r2')));
    ok('8 by tap: the red button deletes it', !(await A.get('rooms', 'r2')) && !!(await A.get('rooms', 'r1')));
    await A.open('p/p1/edit', '#delp'); await pg.click('#delp'); await pg.waitForSelector('dialog.sure[open] [name=w]');
    ok('8 Delete property asks for a word from the address in the app\'s dialog', /Type Test to confirm/.test(await A.text('dialog.sure[open]')));
    await pg.fill('dialog.sure [name=w]', 'test'); await pg.click('dialog.sure [data-yes]'); await A.until(async () => (await A.prop())?.deleted || !(await A.prop()), 8000);
    ok('8 by tap: the word (any case) and the red button delete it', !!((await A.prop())?.deleted || !(await A.prop())));
    // markup label: a line of text in the app's dialog
    await A.put('properties', prop({ id: 'p2', address: '2 Test Street' })); await A.put('rooms', room({ id: 'r9', propertyId: 'p2' })); await A.photo({ id: 'ph1', propertyId: 'p2', roomId: 'r9' });
    await A.open('p/p2/photos'); await pg.click('img[data-view="ph1"]'); await pg.click('#mkup'); await pg.click('[data-tool=text]'); await nap(400);
    const c = await pg.locator('#mkc').boundingBox(); await pg.mouse.click(c.x + c.width / 2, c.y + c.height / 2); await pg.waitForSelector('#askf [name=t]');
    ok('8 the markup label is asked for in the app\'s dialog, with the field focused', await pg.evaluate(() => document.activeElement?.name === 't'));
    await pg.keyboard.type('Crack here'); await pg.keyboard.press('Enter'); await nap(300); ok('8 Enter adds it and closes the dialog, back to the markup', await pg.locator('#askf').count() === 0 && await pg.locator('#mkc').count() === 1);
    ok('8 none of these raised a browser pop-up', !A.native.length, A.native);
    ok('8 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('9 alarms and Wales', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop({ status: 'let', postcode: 'L13 0XX', tenancy: { tenants: 'Sam Obi', start: day(-5), rent: 800, docs: {} }, inv: { date: day(-5), rooms: { r1: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean' }] } } })); await A.put('rooms', room());
    await A.open('p/p1/utilities'); await pg.evaluate(() => { document.querySelector('[data-ut=alarms]').open = true; }); await pg.click('#aladd'); await pg.waitForSelector('[data-al]'); await pg.click('#aladd'); await A.until(async () => (await pg.locator('[data-al]').count()) === 2);
    const fillA = async (i, f) => { const row = pg.locator('[data-al]').nth(i); for (const [k, v] of Object.entries(f)) { const el = row.locator(`[data-af=${k}]`); if (k === 'type') await el.selectOption(v); else await el.fill(v); await el.dispatchEvent('change'); await nap(350); } };
    await fillA(0, { type: 'smoke', place: 'Hall ceiling', expiry: '2034-06-01', tested: day(-5) }); await fillA(1, { type: 'co', place: 'Kitchen by boiler', expiry: day(-40), tested: day(-5) });
    const al = (await A.all('utilities')).find(u => u.type === 'alarms')?.alarms || [];
    ok('9 Utilities lists each alarm with type, place, expiry and the day it was tested working', al.length === 2 && al[0].type === 'smoke' && al[0].place === 'Hall ceiling' && al[0].expiry === '2034-06-01' && al[1].type === 'co' && al[1].tested === day(-5), al);
    ok('9 an expired alarm is flagged on the screen, the other not', /Expired/.test(await pg.locator('[data-al]').nth(1).innerText()) && !/Expired/.test(await pg.locator('[data-al]').nth(0).innerText()));
    const fz = await pg.evaluate(() => [...document.querySelectorAll('[data-af]')].map(e => parseFloat(getComputedStyle(e).fontSize))); ok('9 alarm fields are 16 px or more', fz.length === 8 && fz.every(f => f >= 16), fz);
    await A.open('p/p1/inventory', '#invlock'); await pg.click('#invlock'); await A.until(async () => (await A.prop()).inv?.lock);
    ok('9 the check-in lock keeps the alarms', (await A.prop()).inv.lock.alarms?.length === 2, (await A.prop()).inv.lock?.alarms);
    await A.open('p/p1/utilities'); await pg.evaluate(() => { document.querySelector('[data-ut=alarms]').open = true; }); await pg.click('[data-aldel]'); await nap(500);
    await A.open('p/p1/print/inventory'); const rows = await pg.$$eval('#invalarms tbody tr', T => T.map(r => r.innerText.replace(/\s+/g, ' ')));
    ok('9 the inventory prints a row each for the two alarms locked, with their dates', rows.length === 2 && /Smoke Hall ceiling 1 Jun 2034/.test(rows[0]) && /Carbon monoxide Kitchen by boiler/.test(rows[1]), rows);
    ok('9 and the expired one is flagged', /Expired/.test(rows[1]) && !/Expired/.test(rows[0]), rows);
    await A.open('p/p1/let'); let t = await A.text('#tab'); ok('9 an English house keeps Right to rent and the England deposit cap', /Right to rent/.test(t) && /in England/.test(t), '');
    await A.patch('properties', 'p1', { postcode: 'CF10 1AA' }); await A.open('p/p1/let'); t = await A.text('#tab');
    ok('9 a Welsh postcode: no "Right to rent" and no "in England" on Tenancy', !/right to rent/i.test(t) && !/in England/.test(t), t.match(/.{60}(right to rent|in England).{60}/i));
    ok('9 occupation-contract wording, Rent Smart Wales numbers and "check GOV.WALES"', /occupation contract/.test(t) && /Contract holder/.test(t) && await pg.locator('#rsw [data-t=rswReg]').count() === 1 && await pg.locator('#rsw [data-t=rswLic]').count() === 1 && /GOV\.WALES/.test(t), t.slice(0, 500));
    ok('9 the move-in list asks for the written statement of the occupation contract, with no How to Rent or Information Sheet', /Written statement of the occupation contract given/.test(t) && !/How to Rent|Information Sheet/.test(t));
    await A.open('p/p1/checks'); ok('9 Checks names Rent Smart Wales with a licence number field', /Rent Smart Wales: landlord registration and licence/.test(await A.text('#tab')) && await pg.locator('[data-c=prs] [data-f=lic]').count() === 1);
    await A.patch('properties', 'p1', { postcode: 'L13 0XX', deal: { wales: true } }); await A.open('p/p1/let'); ok('9 the LTT tick on the Deal (the same test as before) makes it Welsh too', /occupation contract/.test(await A.text('#tab')));
    ok('9 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('10 logo, plan, taps', async () => {
    const D = await demo(), pg = D.pg, id = D.pid; await D.open('settings', '#logoadd');
    const png = path.join(os.tmpdir(), 'ps-v56-logo.png'); const b64 = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#0a7'; g.fillRect(0, 0, 900, 300); g.fillStyle = '#fff'; g.font = '120px sans-serif'; g.fillText('PPM', 60, 200); return c.toDataURL('image/png').split(',')[1]; }); fs.writeFileSync(png, Buffer.from(b64, 'base64'));
    const fc = pg.waitForEvent('filechooser'); await pg.click('#logoadd'); await (await fc).setFiles(png); await D.until(async () => (await D.get('settings', 'prefs'))?.values?.logo);
    const logo = (await D.get('settings', 'prefs')).values.logo, dim = await pg.evaluate(src => new Promise(r => { const i = new Image(); i.onload = () => r([i.width, i.height]); i.src = src; }), logo);
    ok('10 the logo is kept, shrunk to fit 480 × 160', /^data:image\/png;base64,/.test(logo) && dim[0] <= 480 && dim[1] <= 160, dim);
    const shown = []; for (const m of ['sow', 'contract', 'plan', 'owner']) { await D.open(`p/${id}/print/${m}`); if (await pg.locator('.phead img.plogo').count() === 1 && await pg.locator('.phead img.plogo').evaluate(i => i.complete && i.naturalWidth > 0)) shown.push(m); }
    ok('10 the logo is at the top of the schedule of works, the agreement, the plan and the owner report', shown.length === 4, shown);
    await D.open('settings', '#exp'); await pg.click('#exp'); await pg.waitForSelector('#shareb', { timeout: 60000 }); const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#shareb')]);
    const bk = readBackup(fs.readFileSync(await dl.path())); ok('10 and it is in the backup', (bk.settings || []).some(x => x.id === 'prefs' && x.values?.logo === logo));
    await D.open(`p/${id}/print/plan`); const pl = await pg.evaluate(() => [...document.querySelectorAll('svg.plan .proom')].map(g => ({ name: g.querySelector('text:not(.dims text)')?.textContent, dims: g.querySelectorAll('.dims text').length, txt: [...g.querySelectorAll('.dims text')].map(t => t.textContent), stair: !!g.querySelector('.stair') })));
    ok('10 the plan PDF shows two dimension labels outside each measured room (length and width)', pl.length >= 6 && pl.every(r => r.dims === 2 && r.txt.every(x => /^\d+\.\d\d m$/.test(x))), pl);
    ok('10 and a stair symbol in the hall and the landing, nowhere else', pl.filter(r => r.stair).map(r => r.name).sort().join(',') === 'Hall,Landing', pl.filter(r => r.stair));
    await D.open(`p/${id}/plan`); ok('10 the plan on the phone stays as it was: no dimension strings or stairs', await pg.locator('svg.plan .dims, svg.plan .stair').count() === 0);
    const A = await app('T', new Cloud(), NATIVE), pa = A.pg; await A.put('properties', HOUSE()); await A.put('rooms', room({ type: 'living', name: 'Front' }));
    await A.open('p/p1/walk/r1/size', '[data-cel]'); await pa.evaluate(() => { window.__haptic = []; }); await pa.click('[data-cel] >> nth=0'); await nap(900);
    ok('10 with the iPhone plugin faked, a condition tap calls haptic once', (await pa.evaluate(() => window.__haptic)).length === 1, await pa.evaluate(() => window.__haptic));
    await A.put('works', { id: 'w9', propertyId: 'p1', roomId: 'r1', key: 'paint', qty: 1, rate: 1, status: 'planned', created: '2026-01-01T00:00:00.000Z' }); await A.open('p/p1/works'); await pa.evaluate(() => { document.querySelector('[data-wid=w9]').open = true; }); await nap(800);
    await pa.evaluate(() => { window.__haptic = []; }); await pa.locator('[data-del=w9]').evaluate(e => e.click()); await pa.waitForSelector('.toast button'); await nap(800); await pa.locator('.toast button', { hasText: 'Undo' }).click(); await nap(400);
    ok('10 Undo gives a light tap too', (await pa.evaluate(() => window.__haptic)).length >= 1);
    const sw = read('native/ios/App/App/CapacitorView.swift');
    ok('10 the taps come from our own Swift plugin (PSDevice: haptic, textScale), registered with the others', /registerPluginInstance\(DevicePlugin\(\)\)/.test(sw) && /jsName = "PSDevice"/.test(sw) && /CAPPluginMethod\(name: "haptic"/.test(sw) && /CAPPluginMethod\(name: "textScale"/.test(sw) && /UIImpactFeedbackGenerator\(style: \.light\)/.test(sw));
    ok('10 no page errors', !A.errs.length && !D.errs.length, [A.errs, D.errs]); if (A.errs.length || D.errs.length) console.log('DIAG 10 ' + JSON.stringify({ n: [A.errs.length, D.errs.length], first: [...A.errs, ...D.errs].slice(0, 3) })); await A.ctx.close();
  });

  await part('11 standing rules and old data', async () => {
    const a = read('app.js'), sw = read('sw.js'), html = read('index.html');
    ok('11 VERSION in sw.js and RELEASE in app.js match, ps-v56 or later (v57 moved both on)', (v => !!v && +v >= 56 && new RegExp(`const RELEASE = 'ps-v${v}'`).test(a))(sw.match(/const VERSION = 'ps-v(\d+)'/)?.[1]));
    ok('11 no inline handlers or eval', !/\son[a-z]+="/i.test(html) && !/<[^>]+\son(click|load|change|input|error)=/i.test(a) && !/\beval\(|new Function\(/.test(a));
    ok('11 no other scanning app named', !/polycam|magicplan|canvas\.io|scaniverse|cubicasa|roomscan\s?pro/i.test(a + read('native/ios/App/App/CapacitorView.swift')));
    ok('11 SDLT on the purchase price only, still', /const sdltBase = price; \/\/ SDLT on the purchase price only/.test(a));
    ok('11 no VAT on own figures: prefs still force vat 0', /company, vat: 0 \}/.test(a));
    ok('11 nothing new talks to the network: no fetch( added outside sync, AI and scans', (a.match(/\bfetch\(/g) || []).length <= 2, (a.match(/\bfetch\(/g) || []).length);
    // a property saved by v55: stages without upTo, no prog, no alarms, no terms switch, deal without the bridge settings
    const A = await app(); await A.put('properties', prop({ status: 'let', fmt: 1, builders: [{ id: 'b1', name: 'Ace', lump: 20000 }], contractor: 'b1', contract: { stages: [{ id: 's1', name: 'Deposit on start', pct: 10 }, { id: 's2', name: 'Strip-out complete', pct: 15 }, { id: 's3', name: 'Practical completion', pct: 75 }], retentionPct: 5, retentionMonths: 3, variations: [], handover: {} }, deal: { gdv: 120000, rent: 700 }, tenancy: { tenants: 'Old Tenant', start: '2025-06-01', rent: 700, docs: { gsc: true } }, inv: { date: '2025-06-01', lockedAt: '2025-06-01T10:00:00.000Z', rooms: {}, lock: { at: '2025-06-01T10:00:00.000Z', date: '2025-06-01', rooms: [], photos: [], ten: { tenants: 'Old Tenant' } } } }));
    await A.put('rooms', room()); await A.put('utilities', { id: 'p1:alarms', propertyId: 'p1', type: 'alarms', location: 'Hall' });
    for (const t of ['builders', 'deal', 'let', 'utilities', 'inventory', 'checks']) await A.open(`p/p1/${t}`);
    for (const m of ['contract', 'valuation', 'sow', 'inventory', 'plan']) await A.open(`p/p1/print/${m}`);
    ok('11 a property saved by v55 opens on every changed screen and PDF without an error', !A.errs.length, A.errs);
    await A.open('p/p1/print/inventory'); ok('11 a check-in locked before v56 prints no alarm table rather than today\'s', await A.pg.locator('#invalarms').count() === 0);
    await A.ctx.close();
  });

  // ---- After the CTO's v55 check and the PR 54 review: F1 to F10 and the two review comments ----
  await part('12 F1 purge list', async () => {
    const c = new Cloud(), A = await app('A', c); await A.signIn(); await A.put('properties', prop()); await A.put('rooms', room());
    for (let i = 0; i < 12; i++) await A.photo({ id: 'pd' + i, propertyId: 'p1', roomId: 'r1' });
    let s = await A.sync(); ok('12 F1 twelve photos upload', [...Array(12).keys()].every(i => c.files.has(`u-dan/pd${i}.jpg`)) && !s.error, s);
    await A.run(async (_, { db }) => { for (let i = 0; i < 12; i++) await db.del('photos', 'pd' + i); }); s = await A.sync();
    const rows = [...Array(12).keys()].map(i => c.row('photos', 'pd' + i)), tr = (await A.get('settings', 'fileTrash'))?.items || [];
    ok('12 F1 all 12 rows are marked deleted in the cloud', rows.every(r => r?.deleted) && !s.error, rows.map(r => r?.deleted));
    ok('12 F1 and all 12 are on the list of files to purge after 30 days (4 uploads at once no longer overwrite it)', tr.length === 12 && [...Array(12).keys()].every(i => tr.some(t => t.id === 'pd' + i && t.files.includes(`u-dan/pd${i}.jpg`) && t.files.includes(`u-dan/pd${i}_t.jpg`))), tr.map(t => t.id));
    // 30 days on: every one of them is purged, and the list empties
    await A.put('settings', { id: 'fileTrash', items: tr.map(t => ({ ...t, at: new Date(Date.now() - 31 * 864e5).toISOString() })) }); await A.sync();
    ok('12 F1 after 30 days all 24 files go from the bucket and the list is empty', [...Array(12).keys()].every(i => !c.files.has(`u-dan/pd${i}.jpg`) && !c.files.has(`u-dan/pd${i}_t.jpg`)) && !((await A.get('settings', 'fileTrash'))?.items || []).length, [...c.files.keys()].filter(k => /pd/.test(k)));
    ok('12 F1 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('12 F2 Settings in every backup file', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE()); await A.put('properties', HOUSE({ id: 'p2', address: '4 Two Street' }));
    await A.put('settings', { id: 'rates', at: '2026-11', values: { paint: 55 } }); await A.put('settings', { id: 'prefs', values: { company: 'Point Property Management Ltd', contact: '0151 000 0000', deal: { minRoi: 6 } } });
    await A.open('settings', '#exp'); await pg.selectOption('#expwhat', 'p1'); await pg.click('#exp'); await pg.waitForSelector('#shareb'); const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#shareb')]);
    const raw = fs.readFileSync(await dl.path()), back = readBackup(raw), file = path.join(os.tmpdir(), `ps-v56-${process.pid}-point-survey-backup-one.json`); fs.writeFileSync(file, raw);
    ok('12 F2 a one-property file carries the price list and Settings', back.property === 'p1' && back.properties?.length === 1 && back.settings?.some(x => x.id === 'rates' && x.values.paint === 55) && back.settings?.some(x => x.id === 'prefs' && x.values.company === 'Point Property Management Ltd'), back.settings);
    await nap(300); ok('12 F2 and says so after saving', /Only that property and your Settings are in the file/.test(await A.text('#bkok')), await A.text('#bkok')); await A.ctx.close();
    // a clean phone: the file brings the company details, price list and deal targets back
    const B = await app('B'); await B.open('settings', '#imp'); const fc = B.pg.waitForEvent('filechooser'); await B.pg.click('#imp'); await (await fc).setFiles(file); await B.pg.waitForSelector('#rsmiss'); await B.pg.click('#rsmiss');
    await B.until(async () => (await B.all('properties')).length === 1 && !!(await B.get('settings', 'rates')) && !!(await B.get('settings', 'prefs'))); // v58.1: the settings are written after the property (Chromium read them too soon once)
    const br = await B.get('settings', 'rates'), bp = await B.get('settings', 'prefs');
    ok('12 F2 restored into a clean profile, the price list, company details and deal targets come back', br?.values?.paint === 55 && bp?.values?.company === 'Point Property Management Ltd' && bp.values.deal?.minRoi === 6, { br, bp });
    await B.open('settings', '#sf'); ok('12 F2 and Settings shows them', await B.pg.inputValue('#sf [name=company]') === 'Point Property Management Ltd'); await B.ctx.close();
    // a phone with Settings of its own keeps them, even on "Replace with the backup"
    const C = await app('C'); await C.put('settings', { id: 'rates', at: '2026-12', values: { paint: 70 } }); await C.put('settings', { id: 'prefs', values: { company: 'Other Lettings Ltd' } });
    await C.open('settings', '#imp'); const fc2 = C.pg.waitForEvent('filechooser'); await C.pg.click('#imp'); await (await fc2).setFiles(file); await C.pg.waitForSelector('#rsall'); await C.pg.click('#rsall');
    await C.until(async () => (await C.all('properties')).length === 1);
    const cr = await C.get('settings', 'rates'), cp = await C.get('settings', 'prefs');
    ok('12 F2 a phone that has its own Settings keeps them: a one-property file never overwrites them, not even on Replace', cr.values.paint === 70 && cp.values.company === 'Other Lettings Ltd' && !cp.values.deal, { cr, cp });
    ok('12 F2 no page errors', !C.errs.length, C.errs); await C.ctx.close(); fs.unlinkSync(file);
  });

  const TEN = { tenants: 'Sam Obi', start: day(-200), rent: 800, deposit: 865, scheme: 'DPS', depRef: 'R1', depReceived: day(-200), depProtected: day(-195), docs: {} };
  const ITEMS = { r1: [{ id: 'i1', name: 'Walls', c: 'Good', cl: 'Clean' }, { id: 'i2', name: 'Carpet', c: 'Good', cl: 'Clean' }] };
  const LOCKED = o => prop({ status: 'let', tenancy: { ...TEN }, inv: { date: day(-200), lockedAt: new Date(Date.now() - 199 * 864e5).toISOString(), rooms: ITEMS, lock: { at: new Date(Date.now() - 199 * 864e5).toISOString(), date: day(-200), rooms: [{ id: 'r1', name: 'Front', items: ITEMS.r1 }], photos: [], ten: { tenants: 'Sam Obi', start: day(-200), deposit: 865 } }, out: { date: day(-1), items: {} } }, ...o });
  const draw = async pg => { await pg.waitForSelector('.signpad canvas'); await pg.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const c = document.querySelector('.signpad canvas'), b = c.getBoundingClientRect(), fire = (t, [x, y]) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: b.left + x * b.width, clientY: b.top + y * b.height }));
    const l = [[.1, .6], [.25, .2], [.35, .7], [.5, .25], [.62, .65], [.85, .35]]; fire('pointerdown', l[0]); for (let i = 1; i < l.length; i++) for (let k = 1; k <= 8; k++) fire('pointermove', [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 8]); fire('pointerup', l.at(-1)); }); };

  await part('12 claims that stand up (F3, F4, F7, F8)', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', LOCKED()); await A.put('rooms', room());
    await A.open('p/p1/inventory'); await pg.click('[data-im=out]'); await pg.click('details.invroom summary');
    await pg.click('[data-claim=i2]'); await pg.waitForSelector('#claimf'); await pg.fill('#claimf [name=why]', 'Burn by the window');
    await pg.fill('#claimf [name=cost]', '450'); await pg.fill('#claimf [name=age]', '4'); await pg.fill('#claimf [name=life]', '10');
    ok('12 F3 the worked figure (£270) fills the claim, no warning', await pg.inputValue('#claimf [name=amt]') === '270' && await pg.locator('#claimover').isHidden());
    await pg.fill('#claimf [name=amt]', '450'); const w = await A.text('#claimover');
    ok('12 F3 overtyped as £450, the sheet warns it is more than the worked figure', await pg.locator('#claimover').isVisible() && /more than the worked figure for its age \(£270\)/.test(w) && /£450/.test(w), w);
    const fz = await pg.evaluate(() => [...document.querySelectorAll('#claimf input, #claimf select')].map(e => parseFloat(getComputedStyle(e).fontSize))); ok('12 F3 claim fields still 16 px or more', fz.every(f => f >= 16), fz);
    await pg.click('#claimf .primary'); await nap(500);
    A.dialogs.length = 0; A.yes = false; await pg.click('[data-sign=tenant]'); await A.until(async () => A.dialogs.length); A.yes = true;
    ok('12 F3 and it is on the list shown before signing', A.dialogs.some(d => /1 claim is more than the worked figure for the item's age \(Carpet\)/.test(d)), A.dialogs);
    // F4 and F8: £333.33 at 2.5 of 7 years is £214.28; a quote photo behind it
    await A.run(async (_, { db }) => { const c = document.createElement('canvas'); c.width = 1200; c.height = 900; c.getContext('2d').fillRect(0, 0, 1200, 900); const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .8));
      await db.put('photos', { id: 'pq', propertyId: 'p1', roomId: 'r1', itemId: 'i2', stage: 'quote', prompt: 'Quote or invoice', created: new Date().toISOString(), blob, thumb: blob }); });
    await A.put('properties', { ...(await A.prop()), inv: { ...(await A.prop()).inv, out: { date: day(-1), keys: { n: 2 }, items: { i1: { c: 'Poor', charge: 1050, claim: { cat: 'Redecoration', why: 'Walls marked throughout' } }, i2: { c: 'Poor', charge: 214.28, claim: { cat: 'Damage', why: 'Burn', cost: 333.33, age: 2.5, life: 7, photoId: 'pq' } } } } } });
    await A.open('p/p1/print/checkout'); let s = await A.text('#claimsum');
    ok('12 F4 claims, workings and totals print to the penny', /£333\.33 × 4\.5\/7 years left = £214\.28/.test(s) && /£214\.28/.test(s) && /Total proposed £1,264\.28/.test(s) && /£1,050/.test(s), s);
    ok('12 F8 the quote or invoice photo is printed under its claim row', await pg.locator('[data-claimrow=i2] figure.claimph img').count() === 1 && !/Quote or invoice photo kept/.test(s), s);
    ok('12 F8 and is not taken for the item\'s check-out photo', !(await pg.locator('[data-pair=i2] img[data-hi=pq]').count()));
    await A.open('p/p1/let'); const dep = await A.text('#depend');
    ok('12 F4 the Let tab gives the deductions and the over-the-deposit warning to the penny', /Proposed deductions £1,264\.28 from a £865 deposit/.test(dep) && /\(£1,264\.28\) are more than the deposit \(£865\)/.test(dep), dep);
    // sign it: the quote photo is held with the signed record
    await A.open('p/p1/inventory'); await pg.click('[data-im=out]'); A.yes = true; await pg.click('[data-sign=landlord]'); await pg.waitForSelector('#signf'); await pg.fill('#signf [name=name]', 'Dan Agent'); await draw(pg); if (await pg.locator('#signf [name=say]').count() && !await pg.locator('#signf [name=say]:checked').count()) await pg.check('#signf [name=say][value=none]'); await pg.click('#signf .primary'); await pg.waitForSelector('#signf', { state: 'detached' }); await nap(500);
    const p = await A.prop(), held = await A.run(async (p, { S }) => S.heldPhoto(p, 'pq'), p);
    ok('12 F8 signed, the quote photo is in the signed record and held (can\'t be deleted)', p.inv.out.rec?.photos?.some(x => x.id === 'pq' && x.stage === 'quote') && held === true, p.inv.out.rec?.photos);
    await A.open('p/p1/print/checkout'); ok('12 F8 the signed report still prints it, and not as a check-out photo', await pg.locator('[data-claimrow=i2] figure.claimph img').count() === 1 && !(await pg.locator('.pgrid img[data-hi=pq], [data-pair] img[data-hi=pq]').count()));
    ok('12 claims: no page errors', !A.errs.length, A.errs); await A.ctx.close();
    // F7: deposit agreed, not returned, then the tenancy ended: the reminder stays on Home and in the calendar until a return date is recorded
    const B = await app('B'), pb = B.pg; await B.put('properties', prop({ status: 'let', tenancy: { docs: {} }, pastTen: [{ ...TEN, id: 't0', tenants: 'Old Tenant', depEnd: { s: 'agreed', on: day(-2) }, endedAt: day(-1), deleteAfter: '2032-12-01' }] })); await B.put('rooms', room());
    await B.open('', 'main'); const home = await B.text('main');
    ok('12 F7 after End tenancy, Home still says return the deposit, by 10 days from agreement', /Return the deposit/.test(home) && /Old Tenant/.test(home) && home.includes(`return it by ${new Date(Date.now() + 8 * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`), home.slice(0, 600));
    await B.open('p/p1/overview'); const evs = await pb.evaluate(() => [...document.querySelectorAll('.kv.dates > div')].map(d => d.innerText));
    ok('12 F7 and the calendar keeps it', evs.some(x => /Return the deposit to Old Tenant/.test(x)), evs);
    await B.put('properties', { ...(await B.prop()), pastTen: [{ ...(await B.prop()).pastTen[0], depReturnedOn: day(0), depReturned: 865 }] }); await B.open('', 'main');
    ok('12 F7 once the return date is recorded, it goes', !/Return the deposit/.test(await B.text('main')));
    await B.ctx.close();
  });

  await part('12 F5 F6 quick add', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', prop()); await A.put('rooms', room()); await A.put('rooms', room({ id: 'r2', name: 'Back room', order: 1 }));
    await A.open('p/p1/overview'); await pg.click('#qaplus'); await pg.waitForSelector('[data-qa=problem]');
    ok('12 F5 Room starts at Whole house', await pg.inputValue('#qaroom') === '');
    const sv = await pg.evaluate(() => document.querySelector('[data-qa=receipt] svg')?.innerHTML || '');
    ok('12 F6 the Receipt icon has no dollar sign: a plain receipt with lines', !!sv && !/M12 17V7|M16 8h-6a2 2/.test(sv) && /M8 8h8/.test(sv), sv.slice(0, 200));
    await pg.click('[data-qa=problem]'); await nap(300);
    ok('12 F5 Problem with Whole house picked asks for a room, the sheet stays open and no room is chosen for you', await pg.locator('#qaask').isVisible() && /Pick a room for a problem/.test(await A.text('#qaask')) && !(await pg.locator('#phf').count()) && await pg.evaluate(() => document.activeElement?.id === 'qaroom'));
    await pg.selectOption('#qaroom', 'r2'); ok('12 F5 picking a room clears the question', !(await pg.locator('#qaask').count()));
    await pg.click('[data-qa=problem]'); await pg.waitForSelector('#phf'); ok('12 F5 then the problem opens in the room picked', /Problem in Back room/.test(await A.text('dialog[open]')));
    ok('12 F5 F6 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('12 F9 and the hiRes review comment', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ status: 'works' })); await A.put('rooms', room());
    const big = id => A.run(async (id, { db }) => { const c = document.createElement('canvas'); c.width = 1800; c.height = 1200; c.getContext('2d').fillRect(0, 0, 1800, 1200); const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .8)), s = document.createElement('canvas'); s.width = 360; s.height = 240; s.getContext('2d').drawImage(c, 0, 0, 360, 240); const thumb = await new Promise(r => s.toBlob(r, 'image/jpeg', .7));
      await db.put('photos', { id, propertyId: 'p1', roomId: 'r1', stage: 'after', prompt: id === 'pa1' ? 'Overall view' : 'Window wall', created: new Date().toISOString(), blob, thumb }); }, id);
    const sizes = () => pg.evaluate(() => [...document.querySelectorAll('.print img[data-hi]')].map(x => [x.dataset.hi, x.complete ? x.naturalWidth : 0]));
    const allHi = async n => A.until(async () => { const s = await sizes(); return s.length === n && s.every(x => x[1] === 1000) && s; }, 15000);
    const go = async h => { await pg.evaluate(h => { location.hash = h; }, h); await pg.waitForFunction(h => location.hash === h && !!document.querySelector('main, article'), h); await nap(500); };
    await big('pa1'); await A.open('p/p1/print/after'); ok('12 hiRes the report\'s photo goes to 1000 px', !!await allHi(1));
    // a report with nothing to upgrade finishes at once; it used to leave hiRun set, so the next report kept its thumbnails
    await go('#/p/p1/print/contract'); ok('12 hiRes (a report with no photos in between)', await pg.locator('.print img[data-hi]').count() === 0);
    await go('#/p/p1/print/after'); await big('pa2'); await go('#/p/p1/print/contract'); await go('#/p/p1/print/after');
    const s2 = await allHi(2); ok('12 hiRes after one print with nothing to upgrade, a later report still gets its new photo at 1000 px, not the 360 px thumbnail', !!s2, await sizes());
    // F9: leaving the reports lets the 1000 px copies go
    await pg.evaluate(() => { window.__rev = 0; const r = URL.revokeObjectURL; URL.revokeObjectURL = u => { window.__rev++; return r.call(URL, u); }; });
    // v58: they are let go once the next screen is drawn and nothing can still load them (WebKit refuses a withdrawn address), so this waits for that
    await go('#/p/p1/overview'); const rev = await A.until(async () => { const n = await pg.evaluate(() => window.__rev); return n >= 2 && n; }, 6000) || await pg.evaluate(() => window.__rev);
    ok('12 F9 leaving the reports releases the 1000 px copies', rev >= 2, rev);
    await go('#/p/p1/print/after'); ok('12 F9 and opening a report again makes them again', !!await allHi(2), await sizes());
    ok('12 F9 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('12 F10 return to one decimal, holding cost without a step', async () => {
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ deal: { fund: 'btl' } })); await A.put('rooms', room());
    const hold = async w => { await A.patch('properties', 'p1', { deal: { ...(await A.prop()).deal, worksManual: w } }); await A.open('p/p1/deal', '#cashin');
      return { hold: await pg.evaluate(() => [...document.querySelectorAll('#cashin [data-cost]')].filter(d => /empty/.test(d.innerText)).reduce((t, d) => t + +d.dataset.cost, 0)), allIn: gbpN(await pg.locator('#allin b').last().innerText().catch(() => '0')), note: await pg.locator('#holdnote').count() ? await A.text('#holdnote') : '' }; };
    const h40 = await hold(40000); ok('12 F10 works of 42% of the price still count all 6 months (about £4,034)', Math.abs(h40.hold - 4034) <= 2 && /more than 15% of the price/.test(h40.note), h40);
    const t = await A.text('#tab'); ok('12 F10 the return set against its target shows the decimals: 4.97%, not 5%', /4\.97%/.test(t) && /0\.03 percentage points short on return/.test(t) && !/\(5% against 5%\)/.test(t), t.match(/.{40}(4\.97|percentage points).{40}/g));
    // by hand, £95,000 on a 75% mortgage at 6.44%: share of the 6 months = (works ÷ price − 5%) ÷ 10%; bills £290 a month, interest £71,250 × 6.44% ÷ 12 a month
    const byHand = w => { const m = 6 * Math.min(1, Math.max(0, (w / 95000 - .05) / .1)); return 290 * m + 71250 * .0644 / 12 * m; };
    const a = await hold(9400), b = await hold(9600);
    ok(`12 F10 works £9,400 count £${Math.round(byHand(9400))} and £9,600 count £${Math.round(byHand(9600))} of empty months, by hand`, Math.abs(a.hold - byHand(9400)) <= 2 && Math.abs(b.hold - byHand(9600)) <= 2, { a, b });
    ok('12 F10 so £200 more works adds about £285 to the cost, not about £4,200', b.hold - a.hold < 120 && b.hold - a.hold > 0, { a: a.hold, b: b.hold });
    ok('12 F10 the note says how many months are counted and why', /of the 6 months? empty/.test(b.note) && /in proportion/.test(b.note), b.note);
    const c = await hold(4000); ok('12 F10 works of 5% of the price or less count no empty months', c.hold === 0 && !c.note, c);
    ok('12 F10 no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('12 refurb bridge with interest retained', async () => {
    // CTO plan v56 item 6 says cash needed before refinance "falls by the works less interest". With interest rolled up it is paid from the refinance,
    // so it falls by the works less the fee on them (part 6). With the interest retained, held back from the advance on day one, the interest on the
    // works comes off too: £40,000 − £800 fee − £1,656 interest (0.69% × 6 months on £40,000) = £37,544
    const A = await app(), pg = A.pg; await A.put('properties', HOUSE({ deal: { bridgeRetained: true } }));
    const read = async () => { await A.open('p/p1/deal', '#allin'); return gbpN(await pg.locator('.stat', { hasText: 'cash needed before refinance' }).locator('span').first().innerText()); };
    const r0 = await read(); await A.patch('properties', 'p1', { deal: { ...(await A.prop()).deal, bridgeWorks: 100 } }); const r1 = await read();
    ok('12 bridge: interest retained, 100% of the works funded: cash needed falls by the works less fee and interest on them (£37,544)', r0 - r1 === 37544, [r0, r1]);
    ok('12 bridge: no page errors', !A.errs.length, A.errs); await A.ctx.close();
  });

  await part('12 Swift: share and camera clean up', async () => {
    const sw = read('native/ios/App/App/CapacitorView.swift'), pres = sw.slice(sw.indexOf('private func present(_ url: URL'), sw.indexOf('let sheet = UIActivityViewController'));
    ok('12 Swift: when the share sheet can\'t open, the written file is removed before it rejects', /guard let host = top, host\.view\.window != nil else \{\s*try\? FileManager\.default\.removeItem\(at: url\)\s*call\.reject/.test(pres), pres);
    ok('12 Swift: the camera cleans up if taken away other than by Done (stops, answers once with the shots)', /override func viewDidDisappear[\s\S]{0,400}stop\(\)[\s\S]{0,200}finish\?\(shots, at, true\); finish = nil/.test(sw) && /private func stop\(\) \{[\s\S]{0,80}session\.stopRunning\(\)/.test(sw));
  });

  if (demoA) await demoA.ctx.close();
  await close(); console.log(`\n${checks - fails} of ${checks} passed in ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(fails ? 1 : 0);
})();

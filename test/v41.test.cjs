// v41 "scanning journey and polish": what each scan does and the photos that come next, scan cards, photos added and moved from the Photos tab,
// the walkthrough's scan button, leaving a half-filled property form, the verdict on missing sizes, focus after a tap, and Undo on the last deletes.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/v41.test.cjs
const fs = require('fs'), path = require('path');
const { Cloud, phone, prop, room, nap, close } = require('./mock-supabase.cjs');
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)?.slice(0, 700)}`); if (!cond) fails++; };
const seen = [], png = path.join(__dirname, '..', 'icon-192.png');
// the capture file and the faked iPhone plugin of the LiDAR suite
const src = fs.readFileSync(path.join(__dirname, 'lidar.test.cjs'), 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
const captureGlb = new Function('require', '__dirname', cut('function roomMesh', '(async () =>') + ';return captureGlb;')(require, __dirname);
const plugin = cut('await pg.addInitScript(() => {', "  await pg.goto(U); await pg.click('#demo')").trim().replace('await pg.addInitScript(', '').replace(/\);$/, '');
async function make({ native = false, p = {}, rooms = [room(), room({ id: 'r2', name: 'Kitchen', type: 'kitchen' })] } = {}) {
  const A = await phone(new Cloud()); seen.push(A);
  if (native) {
    await A.ctx.addInitScript(`(${plugin})()`);
    await A.pg.route('**/capture-room.glb', r => r.fulfill({ body: captureGlb(true), contentType: 'model/gltf-binary' })); await A.pg.route('**/capture-test.glb', r => r.fulfill({ body: captureGlb(), contentType: 'model/gltf-binary' }));
  }
  await A.put('properties', prop(p)); for (const r of rooms) await A.put('rooms', r);
  await A.pg.goto('about:blank'); await A.pg.goto((process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`)); await nap(700);
  return A;
}
const hash = A => A.pg.evaluate(() => location.hash);
const text = (A, s) => A.pg.locator(s).first().innerText().catch(() => '');
const y = (A, s) => A.pg.locator(s).first().evaluate(e => e.getBoundingClientRect().top + scrollY);
const use = async A => { await A.pg.waitForSelector('#srok', { timeout: 30000 }); for (const c of await A.pg.locator('[data-sr]').all()) await c.check(); await A.pg.click('#srok'); await A.pg.waitForSelector('.toast.act', { timeout: 10000 }); await nap(300); };
const undo = async A => { await A.pg.locator('.toast button', { hasText: /^Undo$/ }).click(); await nap(700); };
const pick = async (A, sel, files = png) => { const [f] = await Promise.all([A.pg.waitForEvent('filechooser'), A.pg.click(sel)]); await f.setFiles(files); await nap(1500); };

(async () => {
  // ---- UX2-1 and UX2-3: the three scans, what each gives, and photos next
  { const A = await make({ native: true, p: { status: 'viewing' } }); await A.go('p/p1/plan'); await nap(500);
    const t = { house: await text(A, '#lidarhouse'), one: await text(A, '#lidarscan'), model: await text(A, '#capmodel') };
    ok('whole house says you walk room to room and get every size', /walk room to room/i.test(t.house) && /sizes for every room/i.test(t.house), t.house);
    ok('one room says it gives that room', /sizes for that room/i.test(t.one), t.one);
    ok('3D model says it is a photo-real model that reads sizes too', /photo-real model/i.test(t.model) && /reads the room sizes/i.test(t.model), t.model);
    const at = await Promise.all(['#lidarhouse', '#lidarscan', '#capmodel', '.scanup'].map(s => y(A, s))), an = await A.pg.locator('h3', { hasText: 'Analysis' }).evaluate(e => e.getBoundingClientRect().top + scrollY);
    ok('the scan buttons come first, then the file upload, then the analysis', at.every((v, i) => !i || v > at[i - 1]) && an > at[3], [at, an]);
    ok('the scan file upload is folded away', !await A.pg.locator('#addscan').isVisible());
    ok('it says scans do not add photos, before you scan', /don't add photos to your rooms/.test(await text(A, '#scans')));
    await A.pg.click('#lidarhouse'); await use(A);
    const next = A.pg.locator('.toast.next'), said = await next.innerText();
    ok('after a scan: Undo, and photos offered next', /Undo/.test(said) && /don't add photos/.test(said) && await next.locator('a', { hasText: 'Add photos room by room' }).count() === 1, said);
    ok('scan card: what it is, its rooms and sizes, no file details', /^House scan/.test(await text(A, '.card.scan')) && /4\.00 × 3\.50 m/.test(await text(A, '#scans')) && !/MB|\.usdz|\.glb/.test(await text(A, '#scans')), await text(A, '.card.scan'));
    await next.locator('a').click(); await nap(900);
    ok('the next step opens the walkthrough', await hash(A) === '#/p/p1/walk', await hash(A));
    ok('Undo is still there, on its own', await A.pg.locator('.toast.act button').allInnerTexts().then(x => x.join() === 'Undo') && await A.pg.locator('.toast a').count() === 0);
    await A.go('p/p1/plan'); await nap(300); await A.pg.click('#capmodel'); await A.pg.waitForFunction(() => location.hash.includes('/scan/'), null, { timeout: 15000 }); await A.pg.waitForSelector('.toast.next');
    const cap = await text(A, '.toast.next'); ok('a saved 3D model does not claim photos', /^3D model saved/.test(cap) && /don't go into your rooms/.test(cap) && !/MB|\d+ photo/.test(cap), cap);
    // ---- UX2-6: scan inside the walkthrough
    await A.go('p/p1/walk/r1/size'); await nap(400); ok('the walkthrough can scan the room', await A.pg.locator('#wscan').count() === 1, [await hash(A), await text(A, 'main')]);
    await A.pg.click('#wscan'); await use(A); const r = (await A.all('rooms')).find(x => x.id === 'r1');
    ok('the scan fills that room and stays in the walkthrough', r.length === '4.20' && /walk\/r1\/size/.test(await hash(A)) && await A.pg.inputValue('#wsz [name=length]') === '4.20', [r, await hash(A)]);
    ok('only Undo is offered there', await A.pg.locator('.toast.next').count() === 0);
    // ---- UX2-13
    await A.go(''); await nap(300); ok('the iPhone app does not say to install from Safari', !/Add to Home Screen/.test(await text(A, 'main'))); }

  { const A = await make({ p: { status: 'viewing' } }); await A.go(''); ok('the web app still does', /Add to Home Screen/.test(await text(A, 'main')));
    await A.go('p/p1/walk/r1/size'); await nap(300); ok('no scan button without the plugin', await A.pg.locator('#wscan, #lidarhouse').count() === 0);
    await A.go('p/p1/plan'); await nap(300); ok('the web app shows the scan file upload', await A.pg.locator('#addscan').isVisible() && await A.pg.locator('#lidarhouse').count() === 0);
    ok('the plan drawing is named', /Kitchen/.test(await A.pg.locator('svg.plan').getAttribute('aria-label')) && await A.pg.locator('svg.plan').getAttribute('role') === 'img');

    // ---- UX2-7: add and move
    await A.go('p/p1/photos'); await nap(300); await A.pg.click('#phlib'); await nap(300);
    ok('it asks for a room before taking a photo', /Pick a room first/.test(await text(A, '.toast')));
    await A.pg.selectOption('#phroom', 'r2'); await pick(A, '#phlib');
    let ph = await A.all('photos'); ok('Photos tab adds a photo to the chosen room', ph.length === 1 && ph[0].roomId === 'r2', ph.map(x => [x.roomId, x.stage]));
    if (await A.pg.locator('dialog[open]').count()) { await A.pg.locator('dialog[open] .mclose').click(); await nap(300); }
    await A.pg.locator('.gallery img').first().click(); await nap(400); await A.pg.selectOption('#phmove', 'r1'); await nap(500);
    ph = await A.all('photos'); ok('a photo moves to another room', ph[0].roomId === 'r1' && /Moved to/.test(await text(A, '#moved')), ph[0].roomId);
    await A.pg.locator('dialog[open] .mclose').click(); await nap(500); ok('and the gallery shows it there', !/Kitchen/.test(await text(A, '.gallery')), await text(A, '.gallery'));

    // ---- UX-22: a room's photos come before damp, voice notes and condition
    await A.go('p/p1/r/r1'); await nap(400); ok('room photos come straight after the sizes', await y(A, '.prompts') < await y(A, 'details.damp'), [await y(A, '.prompts'), await y(A, 'details.damp')]);
    ok('and start on the first screenful', await y(A, '.prompts') < 844, await y(A, '.prompts')); }

  // ---- UX2-8: leaving a half-filled form
  { const A = await make(); await A.go(''); await A.go('p/p1/edit'); await nap(300);
    await A.pg.evaluate(() => { location.hash = '#/'; }); await nap(500); ok('nothing typed: it just leaves', await hash(A) === '#/' && !await A.pg.locator('dialog[open]').count());
    await A.go('p/p1/edit'); await nap(300); await A.pg.fill('[name=agent]', 'Typed Agent'); await A.pg.click('.back'); await nap(500);
    ok('typed changes: it asks, and stays on the form', /Save your changes/.test(await text(A, 'dialog[open]')) && await hash(A) === '#/p/p1/edit', await hash(A));
    await A.pg.click('[data-l=stay]'); await nap(300); ok('Keep editing keeps what was typed', await A.pg.inputValue('[name=agent]') === 'Typed Agent');
    await A.pg.evaluate(() => window.dispatchEvent(new Event('sync-changed'))); await A.pg.locator('[name=agent]').blur(); await nap(600); ok('a sync does not wipe it', await A.pg.inputValue('[name=agent]') === 'Typed Agent');
    await A.pg.click('.back'); await nap(400); await A.pg.click('[data-l=save]'); await nap(700); ok('Save saves it', (await A.get('properties', 'p1')).agent === 'Typed Agent' && await hash(A) === '#/p/p1', await hash(A));
    await A.go('p/p1/edit'); await nap(300); await A.pg.fill('[name=agent]', 'Other'); await A.pg.evaluate(() => history.back()); await nap(500); await A.pg.click('[data-l=drop]'); await nap(600);
    ok('Discard leaves without saving', (await A.get('properties', 'p1')).agent === 'Typed Agent' && await hash(A) === '#/p/p1', await hash(A));
    await A.go('new'); await nap(300); await A.pg.fill('[name=address]', '2 New Road'); await A.pg.evaluate(() => { location.hash = '#/'; }); await nap(500); ok('a new property asks too', await A.pg.locator('dialog.askleave[open]').count() === 1); }

  // ---- UX2-9: the verdict on missing sizes; UX2-12
  { const A = await make({ p: { price: 90000, asking: 100000, status: 'viewing', deal: { gdv: 100000, rent: 800 } }, rooms: [room({ length: '', width: '' })] });
    await A.put('works', { id: 'w1', propertyId: 'p1', roomId: 'r1', key: 'custom', desc: 'Sill', unit: 'item', qty: 1, rate: 9000, status: 'planned', qtyMode: 'manual', created: '2026-01-02T00:00:00.000Z' });
    await A.put('works', { id: 'w2', propertyId: 'p1', roomId: 'r1', key: 'skimw', desc: 'Skim walls', unit: 'm²', qty: '', rate: 12, status: 'planned', qtyMode: 'auto', created: '2026-01-02T00:00:00.000Z' });
    await A.go('p/p1/deal'); await nap(500); const v = await text(A, '.verdict');
    ok('a verdict that is not GO says sizes are missing and links to the room', !/^GO/.test(v) && /1 works line has no size yet, so the real cost is higher/i.test(v) && await A.pg.locator('.verdict a[href="#/p/p1/r/r1"]').count() === 1, v);
    ok('left in is marked provisional', /left in after refinance\s+provisional/.test(await text(A, '.stats')), await text(A, '.stats'));
    // ---- UX2-11: Undo
    await A.go('p/p1/deal'); await nap(300);
    await A.run(async (_, { db }) => { const p = await db.get('properties', 'p1'); p.comps = [{ address: '9 Sold St', price: 100 }]; await db.put('properties', p); const r = await db.get('rooms', 'r1'); r.damp = [{ wall: 'Party', h: '30', v: '25' }]; await db.put('rooms', r);
      await db.put('utilities', { id: 'u1', propertyId: 'p1', type: 'gasmeter', location: 'Hall', reading: '123', readings: [{ label: 'Now', reading: '123', date: '2026-01-01' }] }); });
    for (const [scr, sel, name, get] of [['deal', '[data-cdel]', 'a comparable', async () => (await A.get('properties', 'p1')).comps.length], ['r/r1', '[data-ddel]', 'a damp reading', async () => (await A.get('rooms', 'r1')).damp.length], ['utilities', '[data-mdel]', 'a meter reading', async () => (await A.get('utilities', 'u1')).readings.length]]) {
      await A.go(scr === 'deal' ? 'p/p1/overview' : 'p/p1/deal'); await A.go('p/p1/' + scr); await nap(400); await A.pg.locator(sel).first().evaluate(e => e.click()); await nap(600); const gone = await get(); await undo(A); ok(`Undo brings back ${name}`, gone === 0 && await get() === 1, [gone, await get()]); }
    // ---- UX2-17
    await A.pg.locator('[data-mdel]').first().evaluate(e => e.click()); await nap(500);
    await A.run(async () => {}); await A.go('p/p1/photos'); await A.pg.click('#phcam'); await nap(200); const ts = await A.pg.locator('.toast').evaluateAll(a => a.map(e => { const r = e.getBoundingClientRect(); return [e.innerText, r.top, r.bottom]; }));
    ok('a message shows above an Undo, not instead of it', ts.length === 2 && ts[1][2] <= ts[0][1], ts); }

  // ---- UX2-10: focus after a tap, names for the boxes
  { const A = await make({ p: { status: 'accepted' } });
    const taps = [['checks', '.chk .tri button'], ['buy', '#bms input[type=checkbox]'], ['r/r1', '[data-cel] [data-cv], [data-cel][data-cv]']];
    for (const [scr, sel] of taps) { await A.go('p/p1/' + scr); await nap(400); await A.pg.locator(sel).first().focus(); await A.pg.keyboard.press('Space'); await nap(700);
      ok(`${scr}: focus stays on the control you tapped`, await A.pg.evaluate(s => document.activeElement === document.querySelector(s), sel), await A.pg.evaluate(() => document.activeElement.outerHTML.slice(0, 200))); }
    const bare = []; for (const scr of ['rooms', 'defects', 'snags', 'builders', 'deal', 'checks']) { await A.go('p/p1/' + scr); await nap(400);
      bare.push(...await A.pg.$$eval('main input, main select, main textarea', a => a.filter(e => e.type !== 'hidden' && !e.labels?.length && !e.getAttribute('aria-label')).map(e => e.outerHTML.slice(0, 120)))); }
    ok('every box has a name', !bare.length, bare);
    await A.go('p/p1/r/r1'); await nap(300); ok('the photo stage says which one is picked', await A.pg.locator('.seg [data-stage][aria-pressed=true]').count() === 1 && !await A.pg.locator('[role=tablist]').count());
    await A.go('p/p1/buy'); await nap(300); ok('purchase steps come above the contacts', await y(A, '#bms') < await y(A, '#bcon'));
    await A.go('p/p1/defects'); await nap(300); ok('severity in words, not numbers', (await A.pg.locator('.sevseg').innerText()).split(/\s+/).join() === 'Urgent,Repair,Monitor', await text(A, '.sevseg')); }

  // ---- 320px: nothing sideways, 44px targets
  { const A = await make({ native: true, p: { status: 'viewing' } }); await A.pg.setViewportSize({ width: 320, height: 568 });
    const wide = [], small = []; const look = async scr => { const w = await A.pg.evaluate(() => document.documentElement.scrollWidth); if (w > 320) wide.push([scr, w]);
      small.push(...await A.pg.$$eval('.scanopt, .toast a, .toast button, #wscan, #phadd button, #phadd a, #phadd select, #phmove, #scanphotos, .scanup > summary, .tools > summary, .card.scan .btn, dialog.askleave .btn, #lidarroom, .seg button', a => a.filter(e => e.offsetParent).map(e => [e.innerText.slice(0, 20), e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.9 || r.width < 43.9).map(([t, r]) => [t, r.width, r.height]))); };
    for (const s of ['plan', 'walk/r1/size', 'r/r1', 'photos', 'edit', 'deal', 'buy', 'defects', 'snags', 'builders', 'checks']) { await A.go('p/p1/' + s); await nap(400); await look(s); }
    await A.go('p/p1/plan'); await nap(300); await A.pg.click('#lidarhouse'); await use(A); await look('next step');
    const box = await A.pg.locator('.toast.next').boundingBox(), nav = await A.pg.locator('.bnav').boundingBox(); ok('the next-step card fits above the menu at 320', box.x >= 0 && box.x + box.width <= 320 && box.y >= 0 && box.y + box.height <= nav.y, [box, nav]);
    await A.photo({ id: 'ph1', propertyId: 'p1', roomId: 'r1', stage: 'viewing' }); await A.go('p/p1/photos'); await nap(400); await A.pg.locator('.gallery img').first().click(); await nap(400); await look('viewer'); await A.pg.locator('dialog[open] .mclose').click();
    await A.go('p/p1/edit'); await nap(300); await A.pg.fill('[name=agent]', 'x'); await A.pg.evaluate(() => { location.hash = '#/'; }); await nap(400); await look('leaving');
    ok('nothing overflows sideways at 320px', !wide.length, wide); ok('new buttons are at least 44px', !small.length, small); }

  const errs = seen.flatMap(x => x.errs || []); ok('no page errors', !errs.length, errs);
  await close(); process.exit(fails ? 1 : 0);
})().catch(async e => { console.log('FAIL  crashed: ' + e.stack); await close(); process.exit(1); });

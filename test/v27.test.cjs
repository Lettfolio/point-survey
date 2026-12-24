// v27 checks (touch targets and motion), on an emulated iPhone 14 with the demo property.
//   cd point-survey && python3 -m http.server 8123 &   then   node test/v27.test.cjs
const { chromium, devices } = require('./browser.cjs'); // v57: BROWSER=webkit runs it in WebKit
const U = (process.env.PS_URL || process.env.URL || `http://localhost:${process.env.PORT || 8123}/`);
let fails = 0; const ok = (name, cond, got) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  got: ' + JSON.stringify(got)}`); if (!cond) fails++; };
let b;
(async () => {
  b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 14'], serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  pg.on('dialog', d => d.dismiss());
  await pg.goto(U); await pg.click('#demo'); await pg.waitForFunction(() => location.hash.includes('/p/')); await pg.waitForTimeout(2000);
  const pid = await pg.evaluate(() => location.hash.split('/')[2]);
  const go = async t => { await pg.goto(`${U}#/p/${pid}/${t}`); await pg.waitForTimeout(700); };
  const q = (s, f) => pg.evaluate(([s, f]) => new Function('d', 'return ' + f)(document.querySelector(s)), [s, f]);

  // Hick: the room's add-work list leads with suggestions, then trades
  await go('rooms');
  const roomHref = await q('a.card.room', 'd.getAttribute("href")');
  const rid = roomHref.split('/').pop();
  await go('r/' + rid);
  const groups = await pg.evaluate(() => [...document.querySelectorAll('#addwork optgroup')].map(g => g.label));
  ok('works list is grouped, suggestions first', groups.length > 4 && /^Suggested for /.test(groups[0]), groups);
  const flat = await pg.evaluate(() => [...document.querySelectorAll('#addwork option')].filter(o => o.value && o.parentElement.tagName === 'OPTGROUP' && !/^Suggested/.test(o.parentElement.label)).map(o => o.value));
  ok('every item still appears once outside the suggestions', new Set(flat).size === flat.length && flat.includes('custom'), flat.length);
  ok('whole-house picker is grouped too', await (async () => { await go('works'); return pg.evaluate(() => document.querySelectorAll('#addhouse optgroup').length > 2); })());

  // Fitts: tap targets at least 44px
  const small = await pg.evaluate(() => [...document.querySelectorAll('.seg button, .chips button, .btn.small, .icon-btn, .bnav a')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.className + ':' + e.textContent.trim().slice(0, 20)));
  ok('no buttons under 44px on Works', !small.length, small);

  // add a work from the bottom bar of a room: it's added and its row pulses
  await go('r/' + rid);
  ok('bottom bar has an add-work picker 44px tall', (await q('.rbar .selbtn', 'd && d.getBoundingClientRect().height')) >= 44);
  const before = await pg.evaluate(() => document.querySelectorAll('#rworks [data-wid]').length);
  const key = await pg.evaluate(() => [...document.querySelectorAll('#addwork2 option')].find(o => o.value && o.value !== 'custom').value);
  await pg.selectOption('#addwork2', key);
  await pg.waitForFunction(n => document.querySelectorAll('#rworks [data-wid]').length > n, before, { timeout: 4000 }).catch(() => {});
  ok('item added from the bottom bar', (await pg.evaluate(() => document.querySelectorAll('#rworks [data-wid]').length)) === before + 1);
  ok('new row pulses', await pg.evaluate(() => !!document.querySelector('#rworks [data-wid].pulse')));

  // works status change pulses the row
  await go('works');
  await pg.evaluate(() => { const d = document.querySelector('details.witem'); d.closest('details.wroom')?.setAttribute('open', ''); d.open = true; });
  const wid = await q('details.witem', 'd.dataset.wid');
  await pg.selectOption(`[data-wid="${wid}"] select[data-f=status]`, 'done');
  await pg.waitForTimeout(250);
  ok('status change pulses the row', await pg.evaluate(w => !!document.querySelector(`[data-wid="${w}"] > summary.pulse`), wid));

  // Doherty: the bottom-bar tab lights up on touch, before the screen changes
  const lit = await pg.evaluate(() => { const a = [...document.querySelectorAll('.bnav a')].find(x => !x.classList.contains('on')); a.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return a.classList.contains('on') && document.querySelectorAll('.bnav a.on').length === 1; });
  ok('tab lights up on touch', lit);

  // photo: the tapped tile shows the photo at once, then it pulses once saved
  await go('r/' + rid);
  const shoot = await pg.$('.prompt .shoot');
  if (shoot) {
    const [fc] = await Promise.all([pg.waitForEvent('filechooser'), shoot.click()]);
    // a JPEG drawn in the browser, so the test needs no image file
    const jpg = Buffer.from((await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#b47850'; x.fillRect(0, 0, 1600, 1200); x.fillStyle = '#285aa0'; x.fillRect(200, 200, 1200, 800); return c.toDataURL('image/jpeg', .85); })).split(',')[1], 'base64');
    await fc.setFiles({ name: 'shot.jpg', mimeType: 'image/jpeg', buffer: jpg });
    const instant = await pg.evaluate(() => !!document.querySelector('.shoot.saving img'));
    await pg.waitForFunction(() => !document.querySelector('.shoot.saving'), null, { timeout: 8000 }).catch(() => {});
    ok('photo shows in its tile straight away', instant);
    ok('saved photo pulses', await pg.evaluate(() => !!document.querySelector('.prompt img.pulse, .rbar .tag.pulse')));
  } else ok('room has an empty photo prompt to test', false);

  // photo viewer: Delete is apart from Share, and the viewer grows from the thumbnail
  await pg.click('.prompt img[data-view]');
  await pg.waitForSelector('dialog.modal[open]');
  ok('Delete is not beside Share', await pg.evaluate(() => { const d = document.querySelector('#pdel'), s = document.querySelector('#share'); return d.parentElement !== s.parentElement && d.closest('.dangerzone'); }));
  ok('viewer grows out of the photo', await pg.evaluate(() => document.querySelector('dialog.modal').getAnimations().length > 0));
  await pg.click('dialog .mclose');

  // expand in place: a room card grows into the room screen
  await go('rooms');
  const vt = pg.evaluate(() => new Promise(res => { const o = new MutationObserver(() => { if (document.documentElement.classList.contains('vt-expand')) { o.disconnect(); res(true); } }); o.observe(document.documentElement, { attributes: true }); setTimeout(() => res(false), 3000); }));
  await pg.click('a.card.room');
  ok('room card opens with an expand transition', await vt);
  await pg.waitForTimeout(600);
  ok('room screen shows after the transition', /\/r\//.test(await pg.evaluate(() => location.hash)) && !!(await pg.$('.rbar')));

  // reveal with masks: before/after becomes a wipe you can drag
  await pg.evaluate(async ([pid, rid]) => {
    const { db } = await import('/db.js');
    const ps = (await db.byProp('photos', pid)).filter(p => p.roomId === rid && (p.stage === 'before' || p.stage === 'viewing'));
    const p = ps[0]; await db.put('photos', { ...p, id: 'v27after', stage: 'after' });
  }, [pid, rid]);
  await go('photos');
  await pg.selectOption('#cmp', rid); await pg.waitForTimeout(300);
  const box = await pg.$('.wipebox');
  ok('before/after shows as a wipe', !!box);
  if (box) {
    const bb = await box.boundingBox();
    await pg.mouse.move(bb.x + bb.width * 0.5, bb.y + bb.height / 2); await pg.mouse.down(); await pg.mouse.move(bb.x + bb.width * 0.2, bb.y + bb.height / 2, { steps: 4 }); await pg.mouse.up();
    const x = parseFloat(await box.evaluate(e => e.style.getPropertyValue('--x')));
    ok('dragging moves the wipe', x > 10 && x < 30, x);
    // a drag released outside the box ends: moving over it afterwards does nothing
    await pg.mouse.move(bb.x + bb.width * 0.5, bb.y + bb.height / 2); await pg.mouse.down(); await pg.mouse.move(bb.x + bb.width * 0.7, bb.y - 40, { steps: 3 }); await pg.mouse.up();
    const x1 = parseFloat(await box.evaluate(e => e.style.getPropertyValue('--x')));
    await pg.mouse.move(bb.x + bb.width * 0.1, bb.y + bb.height / 2, { steps: 3 });
    ok('drag released outside the photo stops', parseFloat(await box.evaluate(e => e.style.getPropertyValue('--x'))) === x1, x1);
    await pg.keyboard.press('Tab'); await box.evaluate(e => e.querySelector('input').focus());
    await pg.keyboard.press('ArrowRight');
    ok('wipe shows a focus ring for the keyboard', await box.evaluate(e => getComputedStyle(e).outlineStyle !== 'none'), null);
  }

  // deal verdict wipes in when the tab opens
  await go('deal');
  ok('deal verdict reveals', await pg.evaluate(() => { const v = document.querySelector('.verdict'); return !v || getComputedStyle(v).animationName === 'ps-reveal'; }));

  // a walkthrough photo that fails to save doesn't stay on screen looking saved
  await go('walk'); await pg.click('main.walk a.btn.primary'); await pg.waitForTimeout(800);
  const cam = await pg.$('#wcamb, #wcam');
  if (cam) {
    await pg.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v) { if (v && v.blob) throw new DOMException('full', 'QuotaExceededError'); return window.__put.apply(this, arguments); }; });
    const [fc] = await Promise.all([pg.waitForEvent('filechooser'), cam.click()]);
    const jpg = Buffer.from((await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; return c.toDataURL('image/jpeg', .8); })).split(',')[1], 'base64');
    await fc.setFiles({ name: 'w.jpg', mimeType: 'image/jpeg', buffer: jpg });
    await pg.waitForTimeout(1500);
    ok('failed walkthrough save clears the preview', !(await pg.$('.wshot.saving')));
    await pg.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
  } else ok('walkthrough has a camera button', false);

  // reduced motion: no transitions or pulses
  await pg.emulateMedia({ reducedMotion: 'reduce' });
  await go('rooms'); await pg.click('a.card.room'); await pg.waitForTimeout(400);
  ok('reduced motion skips the expand', !(await pg.evaluate(() => document.documentElement.classList.contains('vt-expand'))));

  ok('no page errors during the run', !errs.length, errs);
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed');
  process.exit(fails ? 1 : 0);
})().catch(async e => { console.error(e); await b?.close(); process.exit(1); });

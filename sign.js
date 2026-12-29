// The tenant's side of a signing link (v66). Someone with no account opens this page, reads the locked check-in inventory, comments on it and signs it.
// It is on its own: it loads nothing of the app's but config.js, and never touches the app's data. linkpage.js has what it shares with the pricing page.
// It can be signed once, and only for the copy that is on the screen: the database refuses anything else (supabase/010_signs.sql).
import { $job, token, el, str, list, day, call, shut as closed, page, photo, dialog, lab, contactLinks, tidy } from './linkpage.js';

const SIGN_MAX = 16000; // as in app.js: a drawn signature is never larger
let J, D, KEY, SEEN, pad = null;
// Comments are kept on this phone; the signature itself never is. v71: once signed they stay, with the time (sent), until the link would have run out, so the tenant can see what
// they said. Unsent ones stay a month longer, as nobody else has them. t: the start of the link's token, to find them again when the link has closed. names: the rooms'. tried: it was sent, and no answer came
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...D, t: token.slice(0, 12), until: J.expires, names: Object.fromEntries(J.rooms.map(r => [r.id, str(r.name)])), at: Date.now() })); } catch { /* private browsing: it is only on the page */ } };
const obj = v => v && typeof v === 'object' ? v : {};
const read = k => { try { const x = JSON.parse(localStorage.getItem(k)); return x && typeof x === 'object' ? { name: str(x.name), all: str(x.all), rooms: obj(x.rooms), names: obj(x.names), t: str(x.t), until: str(x.until), sent: str(x.sent), tried: !!x.tried } : null; } catch { return null; } };
const load = () => { const x = read(KEY); return x ? { ...x, name: x.name || str(J.signer) } : { name: str(J.signer), all: '', rooms: {} }; };
const purge = () => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('pss:')) { const x = read(k), end = Date.parse(x?.until) + (x?.sent ? 0 : 30 * 864e5); if (x && (x.sent ? !(end > Date.now()) : end <= Date.now())) localStorage.removeItem(k); } } catch { /* no storage */ } };
// everything typed, a line for each room
const typed = x => [...Object.keys(x.rooms).map(k => [J?.rooms.find(r => r.id === k)?.name || x.names?.[k] || 'A room', x.rooms[k]]), ['Other comments', x.all]].map(([a, t]) => [str(a), str(t).trim()]).filter(y => y[1]);
function typedBox(x) {
  const L = typed(x), b = el('button.btn', { type: 'button', id: 'copysaid', onclick: async () => { const t = L.map(y => y.join(': ')).join('\n');
    try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { const i = el('textarea', { rows: 6, readonly: true, value: t }); dialog(el('p', 'Hold on the text to copy it.'), i, el('button.btn', { type: 'button', value: 'x' }, 'Close')); i.select(); } } }, 'Copy your comments');
  return L.length ? el('section', { id: 'typed' }, el('h2', x.sent ? 'What you said' : 'What you typed'), el('p.hint', x.sent ? `Sent with your signature on ${at(x.sent)}.` : x.tried ? 'It may not have been sent: no answer came back. Copy it and ask the person who sent you the link.' : 'It was not sent. Copy it if you want to send it another way.'), L.map(([a, t]) => el('p.spec', el('b', `${a}: `), t)), b) : null;
}
// the link was turned off or ran out, perhaps while they were typing: what they wrote is still theirs
function shut() {
  closed(); purge(); let x = D; try { x ||= Object.keys(localStorage).filter(k => token.length === 43 && k.startsWith('pss:')).map(read).find(y => y?.t && y.t === token.slice(0, 12)); } catch { /* no storage */ }
  const b = x && typedBox(x); if (b) $job.append(b);
}
// the browser's own print, which can save a PDF. The photos come first: they are only fetched as they are scrolled to
async function keepCopy(e) {
  const b = e.currentTarget, was = b.textContent; if (typeof window.print !== 'function') return void dialog(el('p', 'This browser can’t print. Open the link in Safari or Chrome and try again.'), el('button.btn', { type: 'button', value: 'x' }, 'Close'));
  b.disabled = true; b.textContent = 'Loading the photos…'; const P = [...document.querySelectorAll('.ph')]; for (const x of P) if (!x.querySelector('img')) { x.disabled = false; x.click(); }
  for (let i = 0; i < 150 && P.some(x => !x.firstElementChild); i++) await new Promise(r => setTimeout(r, 200));
  b.disabled = false; b.textContent = was; window.print();
}
try { const s = document.styleSheets[0]; for (const r of ['.phs { flex-wrap: wrap; overflow: visible; }', '.top { background: none; color: #000; }', '#keepcopy, #copysaid { display: none; }', '.items li, .ph, dl div { break-inside: avoid; }']) s.insertRule(`@media print { ${r} }`, s.cssRules.length); } catch { /* it prints as it looks */ }
const at = v => new Date(v).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const said = id => Object.hasOwn(D.rooms, id) ? str(D.rooms[id]) : '', comments = () => [...J.rooms.map(r => ({ r: r.id, t: said(r.id).trim() })), { r: '', t: D.all.trim() }].filter(x => x.t);
// a key for this send, so the same one sent again after a lost answer isn't taken for somebody else's
const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');

// ---------- the pad: dark ink on white, kept as strokes and drawn again at the size it is sent at (as signPad in app.js) ----------
function makePad() {
  const cv = el('canvas', { 'aria-label': 'Sign here with a finger, a stylus or the mouse' }), ctx = cv.getContext('2d'); let S = [], line = null;
  const draw = (c, at, w) => { c.strokeStyle = c.fillStyle = '#10231f'; c.lineWidth = w; c.lineCap = c.lineJoin = 'round';
    for (const s of S) { const p = s.map(at); c.beginPath(); if (p.length === 1) { c.arc(p[0][0], p[0][1], w * .7, 0, 7); c.fill(); continue; } c.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); c.lineTo(...p[p.length - 1]); c.stroke(); } };
  const paint = () => { const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h); draw(ctx, p => p, 2.4); };
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('pointerdown', e => { if (line || e.button > 0) return; e.preventDefault(); document.activeElement?.blur?.(); try { cv.setPointerCapture(e.pointerId); } catch { /* already lifted */ } line = { id: e.pointerId, s: [pt(e)] }; S.push(line.s); fail(''); paint(); });
  cv.addEventListener('pointermove', e => { if (line?.id !== e.pointerId) return; for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = pt(x), q = line.s[line.s.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.2) line.s.push(p); } paint(); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (line?.id === e.pointerId) line = null; });
  return { cv, paint, clear: () => { S = []; line = null; paint(); },
    ink: () => S.reduce((t, s) => t + s.reduce((d, p, i) => i ? d + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : d, 0), 0),
    // cropped to the ink and drawn small on a clear background, smaller still if it is a dense scribble
    png: () => { const all = S.flat(), x0 = Math.min(...all.map(p => p[0])), y0 = Math.min(...all.map(p => p[1])), w = Math.max(...all.map(p => p[0])) - x0, h = Math.max(...all.map(p => p[1])) - y0;
      for (let W = 360; ; W *= .75) { const k = Math.min(W / (w || 1), W / 3 / (h || 1), 2), c = document.createElement('canvas'); c.width = Math.ceil(w * k) + 12; c.height = Math.ceil(h * k) + 12; draw(c.getContext('2d'), p => [(p[0] - x0) * k + 6, (p[1] - y0) * k + 6], Math.max(1.6, 2.4 * Math.min(k, 1))); const u = c.toDataURL('image/png'); if (u.length <= SIGN_MAX || W < 90) return u; } } };
}

// ---------- the page ----------
const FIX = { c: 'Condition', cl: 'Cleanliness', n: 'Notes' };
const itemRow = x => el('li', el('b', str(x.name)), el('span', [str(x.c), str(x.cl)].filter(Boolean).join(', ') || (x.n ? '' : 'Nothing recorded')), x.n && el('span.note', str(x.n)),
  list(x.fix).map(f => el('span.fix', `${FIX[f.f] || 'Entry'} corrected ${day(f.at)}: ${str(f.to) || 'blank'}`)));
const kv = rows => el('dl', list(rows).map(r => el('div', el('dt', str(r.k)), el('dd', str(r.v)))));
const box = (id, text) => { const i = el('textarea', { rows: 2, maxlength: 1000, value: id === null ? D.all : said(id), oninput: () => { if (id === null) D.all = i.value; else D.rooms[id] = i.value; save(); } }); return lab(text, i); };
function draw(signedAt) {
  const p = J, from = [str(p.by), str(p.who)].filter(Boolean).join(', '), place = [str(p.address), str(p.postcode)].filter(Boolean).join(', '), W = p.words || {}, open = !signedAt, mine = t => D.sent && t.trim() ? el('p.spec.said', el('b', 'You said: '), t.trim()) : null; document.title = `Check-in inventory: ${place}`;
  const rooms = p.rooms.map(r => { const ph = p.photos.filter(x => x.room === r.id);
    return el('section', { 'data-room': r.id }, el('h2', str(r.name), r.size && el('small', ` ${str(r.size)}`)), el('ul.items', list(r.items).map(itemRow)),
      ph.length ? el('div.phs', ph.map((x, i) => photo(x, [`${str(r.name)}, photo ${i + 1}`, str(x.cap), str(x.when)].filter(Boolean).join(' · '), 'ps_sign_photo'))) : el('p.hint', 'No photos of this area.'),
      open ? box(r.id, `Anything you disagree with in ${str(r.name) || 'this area'}?`) : mine(said(r.id))); });
  pad = open ? makePad() : null;
  const name = open && el('input', { autocomplete: 'name', maxlength: 80, value: D.name, oninput: () => { D.name = name.value; save(); } });
  $job.replaceChildren(el('div.doc',
    el('div.top', el('p.from', `Check-in inventory${from ? ` from ${from}` : ''}`), el('h1', place),
      open && el('p', 'Please read it through, add a comment wherever you disagree, and sign at the end.'), p.contact && el('p.contact', 'Questions: ', contactLinks(p.contact))),
    signedAt && el('p.sent', { id: 'signed', role: 'status' }, `Signed on ${at(signedAt)}. You can read it here until ${day(p.expires)}.${D.sent && typed(D).length ? ' What you said is kept on this phone until then.' : ''}`),
    signedAt && el('button.btn', { type: 'button', id: 'keepcopy', onclick: keepCopy }, 'Save or print a copy'), signedAt && !D.sent && typedBox(D),
    el('p.hint', `The record was locked on ${at(p.locked)}: nothing in it has been changed since. ${list(p.corr).length ? 'Corrections made after that are shown under the entry and listed below. ' : ''}Condition: New is unused; Good has no marks or damage; Fair has minor marks or wear; Poor is worn, damaged or needs attention.`),
    p.gone > 0 && el('p.warn', `${p.gone} photo${p.gone === 1 ? '' : 's'} in the record could not be included here. Ask for ${p.gone === 1 ? 'it' : 'them'} before you sign.`),
    list(p.secs).map(s => el('section', el('h2', str(s.h)), list(s.rows).length ? kv(s.rows) : el('p.hint', str(s.none)))),
    list(p.corr).length ? el('section', { id: 'corr' }, el('h2', 'Corrections since it was locked'), el('ul.items', p.corr.map(x => el('li', el('b', [str(x.room), str(x.what)].filter(Boolean).join(': ')), el('span', `${day(x.at)}: was ${str(x.from) || 'blank'}, now ${str(x.to) || 'blank'}`), x.why && el('span.note', str(x.why)))))) : null,
    rooms, !open && D.sent && D.all.trim() ? el('section', el('h2', 'Any other comments'), mine(D.all)) : null,
    open && el('section', { id: 'end' }, el('h2', 'Sign'), box(null, 'Any other comments?'),
      el('p', `I agree that this check-in inventory, as locked on ${at(p.locked)}, is a fair record of the property and its contents at the start of the ${str(W.t) || 'tenancy'}, subject to my comments on this page.`),
      lab('Your full name', name), el('div.pad', pad.cv, el('span', { 'aria-hidden': 'true' }, 'Sign above the line')), el('button.link', { type: 'button', onclick: () => pad.clear() }, 'Clear the signature'),
      el('p.err', { id: 'serr', role: 'alert' }), el('button.btn.go.wide', { type: 'button', id: 'send', onclick: send }, 'Sign and send'),
      el('p.hint', `Your name, signature and comments, with the date and time, go to ${from || 'the person who sent you this'}, who keeps them with the inventory. What you type also stays on this phone until the link runs out, or for a month after that if you never sent it. Your signature doesn’t. `, el('a', { href: 'privacy.html' }, 'Privacy')))));
  pad?.paint();
}
const fail = (msg, to) => { const e = document.getElementById('serr'); if (!e) return; e.textContent = msg; to?.scrollIntoView({ block: 'center' }); if (to?.tagName === 'INPUT') to.focus({ preventScroll: true }); };
let sendKey = '', sendWas = '';
async function send() {
  const b = document.getElementById('send'); fail('');
  if (!D.name.trim()) return fail('Type your full name.', $job.querySelector('#end input')); if (pad.ink() < 30) return fail('Sign in the box first.', pad.cv);
  const C = comments(), d = dialog(el('h2', 'Sign this inventory?'), el('p', C.length ? `${C.length} comment${C.length === 1 ? ' goes' : 's go'} with your signature.` : 'You have made no comments, so you are agreeing to it as it stands.'), el('p', 'Once sent, it can’t be changed here.'),
    el('button.btn', { type: 'button', value: 'back' }, 'Go back'), el('button.btn.go', { type: 'button', value: 'send' }, 'Sign and send'));
  if (await new Promise(r => d.addEventListener('close', () => r(d.returnValue))) !== 'send') return;
  b.disabled = true; b.textContent = 'Sending…'; const frozen = [...$job.querySelectorAll('textarea, #end input')]; for (const x of frozen) x.disabled = true;
  try { let r; const before = D.tried;
    try {
      const what = { v: 1, name: D.name.trim(), img: pad.png(), comments: C }, now = JSON.stringify(what); if (now !== sendWas) { sendWas = now; sendKey = newKey(); } D.tried = true; save();
      r = await call('ps_sign_send', { p_token: token, p_seen: SEEN, p_reply: { ...what, key: sendKey } });
    } catch (e) { if (e.status === 400) { D.tried = before; save(); } return fail(e.status === 400 ? 'It could not be sent. Clear the signature, sign again, then try once more.' : 'Not sent: there may be no signal. Your signature is still here, so try again in a moment.', b); }
    if (!r) { D.tried = before; save(); return shut(); } // closed, so this one didn't go
    if (r.why === 'changed') { D.tried = false; save(); await start(); return void dialog(el('h2', 'The inventory has been updated'), el('p', 'It was changed while you were reading, so nothing has been signed. This is the new one. Your comments are still here: read it again, then sign.'), el('button.btn.go', { type: 'button', value: 'ok' }, 'Read it again')); }
    // signed here: what was said stays, with the time. Signed by somebody else: this is only shown, so it can be copied
    D.tried = false; if (r.why) try { localStorage.removeItem(KEY); } catch { /* no storage */ } else { D.sent = r.at; save(); }
    draw(r.at); scrollTo(0, 0);
    if (r.why) dialog(el('h2', 'Already signed'), el('p', `This link was signed on ${at(r.at)}, so what you typed was not sent. If that wasn’t you, tell the person who sent it.`), el('button.btn.go', { type: 'button', value: 'ok' }, 'Close'));
    else dialog(el('h2', 'Signed'), el('p', `Thank you. Your signature${C.length ? ` and ${C.length} comment${C.length === 1 ? '' : 's'}` : ''} went on ${at(r.at)}.`), el('button.btn.go', { type: 'button', value: 'ok' }, 'Done'));
  } finally { b.disabled = false; b.textContent = 'Sign and send'; for (const x of frozen) x.disabled = false; }
}
async function start() {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return shut();
  let r; try { r = await call('ps_sign_open', { p_token: token }); } catch { return page("The inventory didn't open", el('p', 'There may be no signal.'), el('button.btn.go', { type: 'button', onclick: () => location.reload() }, 'Try again')); }
  if (!r?.pack) return shut();
  const p = r.pack; J = { ...p, expires: r.expires, rooms: list(p.rooms).filter(x => typeof x.id === 'string'), photos: list(p.photos), corr: list(p.corr) };
  SEEN = r.pack_at; sendWas = ''; KEY = 'pss:' + r.id; tidy('pss:'); purge(); D ||= load(); draw(r.signed); // read again after a change: what is on the page stays, also where the browser keeps nothing
}
addEventListener('resize', () => pad?.paint());
addEventListener('hashchange', () => location.reload());
start();

// The builder's side of a pricing link (v65). Someone with no account opens this page, prices the job and sends the prices back.
// It is on its own: it loads nothing of the app's but config.js, and never touches the app's data. The token is after the # in the address, so it isn't sent to the web
// server or passed on to other sites. Everything shown came from somebody's typing, so it only ever goes in as text (el()), never as HTML.
import { CONFIG } from './config.js';

const $job = document.getElementById('job'), token = location.hash.slice(1);
// el('p.hint', 'text', child, { attributes })
function el(tag, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name); if (cls.length) e.className = cls.join(' ');
  for (const k of kids.flat(9)) { if (k == null || k === false || k === '') continue;
    if (typeof k === 'object' && !(k instanceof Node)) for (const [a, v] of Object.entries(k)) { if (v == null || v === false) continue; if (a.startsWith('on')) e.addEventListener(a.slice(2), v); else if (a === 'value') e.value = v; else e.setAttribute(a, v === true ? '' : v); }
    else e.append(k); }
  return e;
}
const str = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '', list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
const day = v => { const d = new Date(v); return Number.isNaN(+d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
const when = v => new Date(v).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const gbp = n => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
// a figure as typed: 1250, £1,250.50. '' is blank, NaN is something else
const money = v => { const t = String(v ?? '').replace(/[£\s]/g, ''); if (!t) return ''; return /^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(t) && +t.replace(/,/g, '') <= 1e7 ? +t.replace(/,/g, '') : NaN; };

async function call(fn, body) {
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 45000);
  try {
    const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/rpc/${fn}`, { method: 'POST', signal: ac.signal, cache: 'no-store', headers: { apikey: CONFIG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.message || 'refused'), { status: r.status, code: j.code }); }
    return await r.json();
  } finally { clearTimeout(timer); }
}

const page = (title, ...rest) => { document.title = title; $job.replaceChildren(el('div.top', el('h1', title), ...rest)); };
const shut = () => page('This link has closed', el('p', 'It may have run out or been turned off. Ask the person who sent it to you for a new one.'));

// ---------- what has been typed: kept on this phone until it is sent, and after, so it can be changed ----------
let J, D, KEY, sentAt = null, dirty = false;
const blank = () => ({ mode: 'lines', lines: {}, extras: [], lump: '', vat: '', weeks: '', start: '', name: '', contact: '', notes: '' });
const save = () => { dirty = true; try { localStorage.setItem(KEY, JSON.stringify({ ...D, at: Date.now() })); } catch { /* private browsing: it is only on the page */ } total(); };
const load = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && typeof x === 'object') return { ...blank(), ...x, lines: x.lines && typeof x.lines === 'object' ? x.lines : {}, extras: list(x.extras) }; } catch { /* nothing kept */ } return blank(); };
// what earlier jobs left on this phone goes after four months
const tidy = () => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('psq:') && !(JSON.parse(localStorage.getItem(k))?.at > Date.now() - 120 * 864e5)) localStorage.removeItem(k); } catch { /* no storage */ } };
const lineOf = id => Object.hasOwn(D.lines, id) ? D.lines[id] : {};
const setLine = (id, f) => { D.lines[id] = { ...lineOf(id), ...f }; save(); };

// ---------- photos: small copies, fetched as they come near the screen ----------
const seen = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); fetchPhoto(e.target); } }, { rootMargin: '400px' }) : null;
async function fetchPhoto(b) {
  try { const jpg = await call('ps_link_photo', { p_token: token, p_n: +b.dataset.n }); if (!/^[A-Za-z0-9+/]+=*$/.test(jpg || '')) throw 0; b.replaceChildren(el('img', { src: 'data:image/jpeg;base64,' + jpg, alt: b.getAttribute('aria-label') })); b.disabled = false; }
  catch { b.replaceChildren(el('small', 'Photo not loaded')); }
}
const photo = (p, room, i) => { const b = el('button.ph', { type: 'button', disabled: true, 'data-n': p.n, 'aria-label': `${room}, photo ${i + 1}`, onclick: () => { const im = b.querySelector('img'); if (im) dialog(im.cloneNode(), el('button.btn', { type: 'button', value: 'x' }, 'Close')).classList.add('pic'); } }); seen ? seen.observe(b) : fetchPhoto(b); return b; };
function dialog(...kids) {
  const d = el('dialog', ...kids); document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest?.('button')) d.close(e.target.value || ''); }); d.addEventListener('close', () => d.remove()); d.showModal(); return d;
}

// ---------- the page ----------
let nos = 0; const lab = (text, input, hint) => { const id = 'f' + (++nos); input.id = id; return el('div.f', el('label', { for: id }, text), input, hint && el('p.hint', hint)); };
// a box for an amount: says so at once if it can't be read, and never guesses
function amount(get, set, a) {
  const err = el('p.err', { role: 'alert' }), i = el('input', { inputmode: 'decimal', autocomplete: 'off', placeholder: '£', value: get() ?? '', ...a });
  const look = () => { const bad = Number.isNaN(money(i.value)); i.toggleAttribute('data-bad', bad); i.setAttribute('aria-invalid', bad); err.textContent = bad ? 'Type one figure, like 1250 or 1,250.50' : ''; };
  i.addEventListener('input', () => { set(i.value.slice(0, 20)); if (i.hasAttribute('data-bad')) look(); }); i.addEventListener('change', look); if (i.value) look(); return [i, err];
}
const STATES = [['inc', 'My price'], ['ps', 'A guess for now'], ['exc', 'Not in my price']];
function lineCard(l) {
  const v = lineOf(l.id), per = el('small.per'), rate = () => { const m = money(lineOf(l.id).p), q = +l.q; per.textContent = m > 0 && q > 0 && str(l.unit) && !/^(item|each)$/.test(l.unit) ? `${gbp(Math.round(m / q * 100) / 100)} per ${l.unit}` : ''; };
  const [i, err] = amount(() => v.p, p => { setLine(l.id, { p }); rate(); }, { 'aria-label': `Price for line ${l.no}, ${l.desc}` }); i.dataset.line = l.id;
  const st = el('select', { 'aria-label': `Line ${l.no}: is it in your price?`, onchange: () => { setLine(l.id, { s: st.value }); show(); } }, STATES.map(([k, t]) => el('option', { value: k, selected: (v.s || 'inc') === k }, t)));
  const note = el('textarea', { rows: 2, maxlength: 300, 'aria-label': `Note on line ${l.no}`, placeholder: 'Your note on this line', value: v.n || '', oninput: () => setLine(l.id, { n: note.value }) }), add = el('button.link', { type: 'button', onclick: () => { note.hidden = false; add.hidden = true; note.focus(); } }, 'Add a note');
  note.hidden = !v.n; add.hidden = !!v.n;
  const c = el('div.line', { 'data-id': l.id }, el('div.what', el('span.no', str(l.no)), el('div', el('b', str(l.desc)), el('span.qty', `${str(l.qty)}${/^\d/.test(str(l.qty)) ? ' ' + str(l.unit) : ''}`), l.spec && el('p.spec', str(l.spec)))), el('div.give', i, st), per, err, add, note);
  const show = () => { const x = lineOf(l.id).s === 'exc'; i.disabled = x || D.mode === 'lump'; i.hidden = D.mode === 'lump'; per.hidden = i.disabled; c.classList.toggle('out', x); st.options[0].textContent = D.mode === 'lump' ? 'In my price' : STATES[0][1]; st.options[1].hidden = st.options[1].disabled = D.mode === 'lump'; if (D.mode === 'lump' && st.value === 'ps') st.value = 'inc'; if (x) err.textContent = ''; };
  c.show = show; show(); rate(); return c;
}
const contactLinks = v => str(v).split(/[,;|]|\s\/\s/).map(x => x.trim()).filter(Boolean).map(x => /^\+?[\d ()-]{7,20}$/.test(x) ? el('a', { href: 'tel:' + x.replace(/[^\d+]/g, '') }, x) : /^[^\s@<>"?&]+@[^\s@<>"?&]+\.\w+$/.test(x) ? el('a', { href: 'mailto:' + x }, x) : el('span', x));
const priced = () => J.lines.filter(l => lineOf(l.id).s !== 'exc' && money(lineOf(l.id).p) > 0);
const sum = () => { const c = v => Math.round((money(v) || 0) * 100); return D.mode === 'lump' ? c(D.lump) / 100 : (priced().reduce((t, l) => t + c(lineOf(l.id).p), 0) + D.extras.reduce((t, x) => t + (x.d?.trim() ? c(x.p) : 0), 0)) / 100; };
const left = () => D.mode === 'lump' ? [] : J.lines.filter(l => lineOf(l.id).s !== 'exc' && !(money(lineOf(l.id).p) > 0));
function total() {
  const t = document.getElementById('total'); if (!t) return; const n = left().length;
  t.replaceChildren(el('b', gbp(sum())), el('small', [D.vat && `plus VAT at ${D.vat}%`, D.mode === 'lump' ? 'for the whole job' : n ? `${n} line${n === 1 ? '' : 's'} to go` : 'every line done'].filter(Boolean).join(', ')));
}
function draw() {
  const p = J, from = [str(p.by), str(p.who)].filter(Boolean).join(', '), place = [str(p.address), str(p.postcode)].filter(Boolean).join(', '); document.title = `Price this job: ${place}`;
  const roomsOf = [{ id: '', name: 'Whole house' }, ...p.rooms], cards = [];
  const secs = roomsOf.map(r => { const ls = p.lines.filter(l => str(l.room) === r.id), ph = r.id ? p.photos.filter(x => x.room === r.id) : []; if (!ls.length && !(r.asb && ph.length)) return null; const cs = ls.map(lineCard); cards.push(...cs);
    return el('section', el('h2', str(r.name), r.size && el('small', ` ${str(r.size)}`)), r.asb && el('p.warn', str(p.asb)), ph.length ? el('div.phs', ph.map((x, i) => photo(x, str(r.name), i))) : null, cs); });
  const extras = el('div'), drawExtras = () => extras.replaceChildren(...D.extras.map((x, i) => { const d = el('input', { value: x.d || '', maxlength: 200, 'aria-label': `Extra ${i + 1}: what it is`, placeholder: 'What it is', oninput: () => { x.d = d.value; save(); } }); return el('div.line', d, el('div.give', ...amount(() => x.p, v => { x.p = v; save(); }, { 'aria-label': `Extra ${i + 1}: price` }), el('button.btn', { type: 'button', onclick: () => { D.extras.splice(i, 1); save(); drawExtras(); } }, 'Remove'))); }));
  const bind = (k, i, ev = 'input') => { i.value = D[k] || ''; i.addEventListener(ev, () => { D[k] = i.value; save(); }); return i; };
  const one = el('div.f', el('label', { for: 'lump' }, 'Your price for the whole job'), ...amount(() => D.lump, v => { D.lump = v; save(); }, { id: 'lump' }), el('p.hint', 'Then go down the list and mark anything that is not in it.'));
  const modes = el('div.modes', { role: 'radiogroup', 'aria-label': 'How do you want to price it?' }, [['lines', 'Price each line'], ['lump', 'One price for it all']].map(([k, t]) => el('label', el('input', { type: 'radio', name: 'mode', value: k, checked: D.mode === k, onchange: () => { D.mode = k; save(); mode(); } }), t)));
  const more = el('section', el('h2', 'Anything we have missed?'), extras, el('button.btn', { type: 'button', onclick: () => { if (D.extras.length < 30) D.extras.push({ d: '', p: '' }); save(); drawExtras(); extras.lastElementChild?.querySelector('input').focus(); } }, 'Add a line'));
  const mode = () => { one.hidden = D.mode !== 'lump'; more.hidden = D.mode === 'lump'; cards.forEach(c => c.show()); total(); };
  $job.replaceChildren(el('div',
    el('div.top', el('p.from', from ? `${from} would like your price` : 'Please price this job'), el('h1', place),
      el('p', p.back && el('b', `Prices back by ${day(p.back)}. `), p.start && `Start wanted ${day(p.start)}. `), p.contact && el('p.contact', 'Questions, or to look round: ', contactLinks(p.contact))),
    el('p.sent', { id: 'sent', role: 'status', hidden: !sentAt }, sentAt && sentText()),
    p.asb && el('p.warn', el('b', str(p.asb))),
    p.probs.length ? el('details', el('summary', `${p.probs.length} problem${p.probs.length === 1 ? '' : 's'} found on survey`), el('p.hint', 'Allow for these in your price, or say in the notes if you have not.'), el('ul', p.probs.map(x => el('li', el('b', `${str(x.where)}, ${str(x.el)}: `), str(x.desc), x.sev && ` (${str(x.sev).toLowerCase()})`)))) : null,
    el('p.hint', 'What you type is kept on this phone until you send it. Sizes were measured on site and are approximate, so check before you order.'), modes, one, secs, more,
    el('section', el('h2', 'About your price'),
      lab('Your prices are', bind('vat', el('select', [['', 'The full amount to pay (VAT included, or not charged)'], ['20', 'Plus VAT at 20%'], ['5', 'Plus VAT at 5%']].map(([k, t]) => el('option', { value: k }, t))), 'change')),
      el('div.two', lab('Weeks on site', bind('weeks', el('input', { inputmode: 'decimal', autocomplete: 'off', maxlength: 5 }))), lab('You could start', bind('start', el('input', { type: 'date' })))),
      lab('Your name or company', bind('name', el('input', { autocomplete: 'organization', maxlength: 100 }))), lab('Your phone or email', bind('contact', el('input', { autocomplete: 'tel', maxlength: 200 }))),
      lab('Anything else they should know', bind('notes', el('textarea', { rows: 3, maxlength: 2000 })))),
    el('p.hint', `Your prices, name and contact go to ${from || 'the person who sent you this'}, who can keep them with the job. `, el('a', { href: 'privacy.html' }, 'Privacy')),
    el('p.err', { id: 'serr', role: 'alert' }),
    el('div.bar', el('div', { id: 'total' }), el('button.btn.go', { type: 'button', id: 'send', onclick: send }, sentAt ? 'Send again' : 'Send prices'))));
  drawExtras(); mode();
}
const sentText = () => `Your prices were sent on ${when(sentAt)}. You can change them and send again until ${day(J.expires)}.`;
const fail = (msg, at) => { document.getElementById('serr').textContent = msg; at?.scrollIntoView({ block: 'center' }); at?.focus({ preventScroll: true }); };
async function send() {
  const b = document.getElementById('send'), err = document.getElementById('serr'); err.textContent = '';
  const bad = [...$job.querySelectorAll('input[data-bad]')].find(i => !i.disabled && !i.closest('[hidden]')); if (bad) return fail('One of the prices needs another look.', bad);
  if (!(sum() > 0)) return fail(D.mode === 'lump' ? 'Type your price for the whole job first.' : 'Price at least one line first.', D.mode === 'lump' ? document.getElementById('lump') : $job.querySelector('.line input:not(:disabled)'));
  const nm = [...$job.querySelectorAll('input')].find(i => i.autocomplete === 'organization'); if (!D.name.trim()) return fail('Add your name or company, so they know whose prices these are.', nm);
  if (D.weeks.trim() && !(+D.weeks > 0 && +D.weeks <= 200)) return fail('Type the weeks on site as a number, like 6.', [...$job.querySelectorAll('.two input')][0]);
  const gap = left(); if (gap.length) {
    const d = dialog(el('h2', `${gap.length} line${gap.length === 1 ? ' has' : 's have'} no price`), el('ul', gap.slice(0, 8).map(l => el('li', `${l.no}. ${str(l.desc)}`)), gap.length > 8 && el('li', `and ${gap.length - 8} more`)), el('p', 'If you are leaving any out, it helps to mark them “Not in my price”.'), el('button.btn', { type: 'button', value: 'back' }, 'Go back'), el('button.btn.go', { type: 'button', value: 'send' }, 'Send anyway'));
    if (await new Promise(r => d.addEventListener('close', () => r(d.returnValue))) !== 'send') return $job.querySelector(`.line[data-id="${CSS.escape(gap[0].id)}"]`)?.scrollIntoView({ block: 'center' });
  }
  const lines = J.lines.map(l => { const v = lineOf(l.id), p = money(v.p); return { id: l.id, d: str(l.desc).slice(0, 200), q: str(l.qty), ...(v.s === 'exc' ? { s: 'exc' } : D.mode === 'lump' || !(p > 0) ? {} : { p, s: v.s === 'ps' ? 'ps' : 'inc' }), ...(v.n?.trim() ? { n: v.n.trim() } : {}) }; }).filter(x => x.s || x.n);
  const reply = { v: 1, mode: D.mode, lines, extras: D.mode === 'lump' ? [] : D.extras.filter(x => x.d?.trim()).map(x => ({ d: x.d.trim(), p: money(x.p) || 0 })), ...(D.mode === 'lump' ? { lump: money(D.lump) } : {}), vat: D.vat, weeks: +D.weeks || 0, start: D.start, name: D.name.trim(), contact: D.contact.trim(), notes: D.notes.trim() };
  const was = b.textContent; b.disabled = true; b.textContent = 'Sending…';
  try {
    const at = await call('ps_link_send', { p_token: token, p_reply: reply }); if (!at) return shut();
    sentAt = at; dirty = false; const s = document.getElementById('sent'); s.textContent = sentText(); s.hidden = false; b.textContent = 'Send again';
    dialog(el('h2', 'Prices sent'), el('p', `Your total of ${gbp(sum())}${D.vat ? ` plus VAT at ${D.vat}%` : ''} has gone. You can change it and send again until ${day(J.expires)}.`), el('button.btn.go', { type: 'button', value: 'ok' }, 'Done'));
  } catch (e) { b.textContent = was; fail(e.code === 'P0001' ? 'These prices have been changed too many times. Please ring them instead.' : 'Not sent: there may be no signal. Your prices are safe on this phone, so try again in a moment.'); err.scrollIntoView({ block: 'center' }); }
  finally { b.disabled = false; }
}
async function start() {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return shut();
  let r; try { r = await call('ps_link_open', { p_token: token }); } catch { return page("The job didn't open", el('p', 'There may be no signal.'), el('button.btn.go', { type: 'button', onclick: () => location.reload() }, 'Try again')); }
  if (!r?.pack) return shut();
  const p = r.pack; J = { ...p, expires: r.expires, rooms: list(p.rooms), lines: list(p.lines).filter(l => typeof l.id === 'string'), probs: list(p.probs), photos: list(p.photos) };
  sentAt = r.sent; KEY = 'psq:' + r.id; tidy(); D = load(); draw();
}
addEventListener('beforeunload', e => { let kept = false; try { kept = !!localStorage.getItem(KEY); } catch { /* no storage */ } if (dirty && !kept) e.preventDefault(); });
addEventListener('hashchange', () => location.reload());
start();

// The builder's side of a pricing link (v65). Someone with no account opens this page, prices the job and sends the prices back.
// It is on its own: it loads nothing of the app's but config.js, and never touches the app's data. linkpage.js has what it shares with the signing page.
import { $job, token, el, str, list, day, when, call, shut, page, photo, dialog, lab, contactLinks, tidy } from './linkpage.js';

const gbp = n => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
// a figure as typed: 1250, £1,250.50. '' is blank, NaN is something else
const money = v => { const t = String(v ?? '').replace(/[£\s]/g, ''); if (!t) return ''; return /^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(t) && +t.replace(/,/g, '') <= 1e7 ? +t.replace(/,/g, '') : NaN; };

// ---------- what has been typed: kept on this phone until it is sent, and after, so it can be changed ----------
let J, D, KEY, sentAt = null, dirty = false, other = false, fresh = new Set(), gone = 0; // v71. other: what was sent last came from somewhere else. fresh, gone: how the list has changed since it was priced here
const blank = () => ({ mode: 'lines', lines: {}, extras: [], lump: '', vat: '', weeks: '', start: '', name: '', contact: '', notes: '' });
// ids: the lines there were when they began to price, or last sent. sent: when this browser sent its prices
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...D, at: Date.now() })); } catch { /* private browsing: it is only on the page */ } };
const save = () => { dirty = true; D.ids ||= J.lines.map(l => l.id); keep(); total(); };
const load = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && typeof x === 'object') return { ...blank(), ...x, kept: true, lines: x.lines && typeof x.lines === 'object' ? x.lines : {}, extras: list(x.extras) }; } catch { /* nothing kept */ } return blank(); };
// what is kept here, set against the link as it is now
function catchUp() {
  const { kept } = D; delete D.kept; D.ids = Array.isArray(D.ids) ? D.ids : null; if (kept && !D.ids && sentAt) D.sent = sentAt; // kept by the page before v71, which didn't say who sent them
  other = !!sentAt && Date.parse(D.sent) !== Date.parse(sentAt);
  // a line they wrote in themselves that has gone on the list since: its price goes there, or it would be counted twice
  const same = v => String(v ?? '').trim().toLowerCase(), was = D.extras.length;
  D.extras = D.extras.filter(x => { const l = same(x.d) && J.lines.find(y => same(str(y.desc)) === same(x.d) && !D.ids?.includes(y.id)); if (!l) return true; const v = lineOf(l.id); if (x.p && (v.p || v.s === 'exc')) return true; /* a second price of theirs is never dropped: it stays an extra */ if (x.p) D.lines[l.id] = { ...v, p: x.p }; D.ids?.push(l.id); return false; });
  if (D.ids) { const now = new Set(J.lines.map(l => l.id)), had = new Set(D.ids); fresh = new Set([...now].filter(x => !had.has(x))); gone = D.ids.filter(x => !now.has(x)).length; }
  if (was !== D.extras.length) keep();
}
const lineOf = id => Object.hasOwn(D.lines, id) ? D.lines[id] : {};
const setLine = (id, f) => { D.lines[id] = { ...lineOf(id), ...f }; save(); };

// ---------- the page ----------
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
  const c = el('div.line', { 'data-id': l.id }, el('div.what', el('span.no', str(l.no)), el('div', fresh.has(l.id) && el('span.new', 'New'), el('b', str(l.desc)), el('span.qty', `${str(l.qty)}${/^\d/.test(str(l.qty)) ? ' ' + str(l.unit) : ''}`), l.spec && el('p.spec', str(l.spec)))), el('div.give', i, st), per, err, add, note);
  const show = () => { const s = lineOf(l.id).s || 'inc', x = s === 'exc'; i.disabled = x || D.mode === 'lump'; i.hidden = D.mode === 'lump'; per.hidden = i.disabled; c.classList.toggle('out', x); st.options[0].textContent = D.mode === 'lump' ? 'In my price' : STATES[0][1]; st.options[1].hidden = st.options[1].disabled = D.mode === 'lump'; st.value = D.mode === 'lump' && s === 'ps' ? 'inc' : s; if (x) err.textContent = ''; };
  c.show = show; show(); rate(); return c;
}
const priced = () => J.lines.filter(l => lineOf(l.id).s !== 'exc' && money(lineOf(l.id).p) > 0);
const sum = () => { const c = v => Math.round((money(v) || 0) * 100); return D.mode === 'lump' ? c(D.lump) / 100 : (priced().reduce((t, l) => t + c(lineOf(l.id).p), 0) + D.extras.reduce((t, x) => t + c(x.p), 0)) / 100; };
const left = () => D.mode === 'lump' ? [] : J.lines.filter(l => lineOf(l.id).s !== 'exc' && !(money(lineOf(l.id).p) > 0));
function total() {
  const t = document.getElementById('total'); if (!t) return; const n = left().length;
  t.replaceChildren(el('b', gbp(sum())), el('small', [D.vat && `plus VAT at ${D.vat}%`, D.mode === 'lump' ? 'for the whole job' : n ? `${n} line${n === 1 ? '' : 's'} to go` : 'every line done'].filter(Boolean).join(', ')));
}
function draw() {
  const p = J, from = [str(p.by), str(p.who)].filter(Boolean).join(', '), place = [str(p.address), str(p.postcode)].filter(Boolean).join(', '); document.title = `Price this job: ${place}`;
  const roomsOf = [{ id: '', name: 'Whole house' }, ...p.rooms], cards = [];
  const secs = roomsOf.map(r => { const ls = p.lines.filter(l => str(l.room) === r.id), ph = r.id ? p.photos.filter(x => x.room === r.id) : []; if (!ls.length && !(r.asb && ph.length)) return null; const cs = ls.map(lineCard); cards.push(...cs);
    return el('section', el('h2', str(r.name), r.size && el('small', ` ${str(r.size)}`)), r.asb && el('p.warn', str(p.asb)), ph.length ? el('div.phs', ph.map((x, i) => photo(x, `${str(r.name)}, photo ${i + 1}`, 'ps_link_photo'))) : null, cs); });
  const extras = el('div'), drawExtras = () => extras.replaceChildren(...D.extras.map((x, i) => { const d = el('input', { value: x.d || '', maxlength: 200, 'aria-label': `Extra ${i + 1}: what it is`, placeholder: 'What it is', oninput: () => { x.d = d.value; save(); } }); return el('div.line', d, el('div.give', ...amount(() => x.p, v => { x.p = v; save(); }, { 'aria-label': `Extra ${i + 1}: price` }), el('button.btn', { type: 'button', onclick: () => { D.extras.splice(i, 1); save(); drawExtras(); } }, 'Remove'))); }));
  const bind = (k, i, ev = 'input') => { i.value = D[k] || ''; i.addEventListener(ev, () => { D[k] = i.value; save(); }); return i; };
  const one = el('div.f', el('label', { for: 'lump' }, 'Your price for the whole job'), ...amount(() => D.lump, v => { D.lump = v; save(); }, { id: 'lump' }), el('p.hint', 'Then go down the list and mark anything that is not in it.'));
  const modes = el('div.modes', { role: 'radiogroup', 'aria-label': 'How do you want to price it?' }, [['lines', 'Price each line'], ['lump', 'One price for it all']].map(([k, t]) => el('label', el('input', { type: 'radio', name: 'mode', value: k, checked: D.mode === k, onchange: () => { D.mode = k; save(); mode(); } }), t)));
  const more = el('section', el('h2', 'Anything we have missed?'), extras, el('button.btn', { type: 'button', onclick: () => { if (D.extras.length < 30) D.extras.push({ d: '', p: '' }); save(); drawExtras(); extras.lastElementChild?.querySelector('input').focus(); } }, 'Add a line'));
  const mode = () => { one.hidden = D.mode !== 'lump'; more.hidden = D.mode === 'lump'; cards.forEach(c => c.show()); total(); };
  $job.replaceChildren(el('div',
    el('div.top', el('p.from', from ? `${from} would like your price` : 'Please price this job'), el('h1', place),
      el('p', p.back && el('b', `Prices back by ${day(p.back)}. `), p.start && `Start wanted ${day(p.start)}. `), p.contact && el('p.contact', 'Questions, or to look round: ', contactLinks(p.contact))),
    el('p.sent', { id: 'sent', role: 'status', hidden: !sentAt }, sentAt && (other ? [el('b', 'Prices were sent from another phone or browser.'), " They aren't shown here. If you send from here, these replace all of them."] : sentText())),
    fresh.size || gone ? el('p.sent', { id: 'listnew', role: 'status' }, el('b', 'The list has changed since you priced it:'), ` ${[fresh.size && `${fresh.size} new line${fresh.size === 1 ? '' : 's'}`, gone && `${gone} taken out`].filter(Boolean).join(', ')}.`) : null,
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
  const no = D.mode === 'lump' ? -1 : D.extras.findIndex(x => money(x.p) > 0 && !x.d?.trim()); if (no >= 0) return fail(`Say what the ${gbp(money(D.extras[no].p))} extra is for`, $job.querySelector(`[aria-label="Extra ${no + 1}: what it is"]`)); // it would be left out without a word
  if (!(sum() > 0)) return fail(D.mode === 'lump' ? 'Type your price for the whole job first.' : 'Price at least one line first.', D.mode === 'lump' ? document.getElementById('lump') : $job.querySelector('.line input:not(:disabled)'));
  const nm = [...$job.querySelectorAll('input')].find(i => i.autocomplete === 'organization'); if (!D.name.trim()) return fail('Add your name or company, so they know whose prices these are.', nm);
  if (D.weeks.trim() && !(+D.weeks > 0 && +D.weeks <= 200)) return fail('Type the weeks on site as a number, like 6.', [...$job.querySelectorAll('.two input')][0]);
  const gap = left(); if (gap.length) {
    const d = dialog(el('h2', `${gap.length} line${gap.length === 1 ? ' has' : 's have'} no price`), el('ul', gap.slice(0, 8).map(l => el('li', `${l.no}. ${str(l.desc)}`)), gap.length > 8 && el('li', `and ${gap.length - 8} more`)), el('p', 'If you are leaving any out, it helps to mark them “Not in my price”.'), el('button.btn', { type: 'button', value: 'back' }, 'Go back'), el('button.btn.go', { type: 'button', value: 'send' }, 'Send anyway'));
    if (await new Promise(r => d.addEventListener('close', () => r(d.returnValue))) !== 'send') return $job.querySelector(`.line[data-id="${CSS.escape(gap[0].id)}"]`)?.scrollIntoView({ block: 'center' });
  }
  if (other) {
    const d = dialog(el('h2', 'Replace the prices already sent?'), el('p', 'They came from another phone or browser. What is on this page takes the place of all of them.'), el('button.btn', { type: 'button', value: 'back' }, 'Go back'), el('button.btn.go', { type: 'button', value: 'send' }, 'Replace them'));
    if (await new Promise(r => d.addEventListener('close', () => r(d.returnValue))) !== 'send') return;
  }
  const lines = J.lines.map(l => { const v = lineOf(l.id), p = money(v.p); return { id: l.id, d: str(l.desc).slice(0, 200), q: str(l.qty), ...(v.s === 'exc' ? { s: 'exc' } : D.mode === 'lump' || !(p > 0) ? {} : { p, s: v.s === 'ps' ? 'ps' : 'inc' }), ...(v.n?.trim() ? { n: v.n.trim() } : {}) }; }).filter(x => x.s || x.n);
  const reply = { v: 1, mode: D.mode, lines, extras: D.mode === 'lump' ? [] : D.extras.filter(x => x.d?.trim()).map(x => ({ d: x.d.trim(), p: money(x.p) || 0 })), ...(D.mode === 'lump' ? { lump: money(D.lump) } : {}), vat: D.vat, weeks: +D.weeks || 0, start: D.start, name: D.name.trim(), contact: D.contact.trim(), notes: D.notes.trim(),
    seen: J.lines.slice(0, 2000).map(l => ({ id: l.id, q: str(l.qty) })) }; // v71: every line on the page, priced or not, so one price is only taken for the work they were shown
  const was = b.textContent; b.disabled = true; b.textContent = 'Sending…';
  try {
    const at = await call('ps_link_send', { p_token: token, p_reply: reply }); if (!at) return shut();
    sentAt = D.sent = at; other = false; D.ids = J.lines.map(l => l.id); keep(); dirty = false; document.getElementById('listnew')?.remove(); document.querySelectorAll('.line .new').forEach(x => x.remove()); fresh = new Set(); gone = 0; const s = document.getElementById('sent'); s.textContent = sentText(); s.hidden = false; b.textContent = 'Send again';
    dialog(el('h2', 'Prices sent'), el('p', `Your total of ${gbp(sum())}${D.vat ? ` plus VAT at ${D.vat}%` : ''} has gone. You can change it and send again until ${day(J.expires)}.`), el('button.btn.go', { type: 'button', value: 'ok' }, 'Done'));
  } catch (e) { b.textContent = was; fail(e.code === 'P0001' ? 'These prices have been changed too many times. Please ring them instead.' : 'Not sent: there may be no signal. Your prices are safe on this phone, so try again in a moment.'); err.scrollIntoView({ block: 'center' }); }
  finally { b.disabled = false; }
}
async function start() {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return shut();
  let r; try { r = await call('ps_link_open', { p_token: token }); } catch { return page("The job didn't open", el('p', 'There may be no signal.'), el('button.btn.go', { type: 'button', onclick: () => location.reload() }, 'Try again')); }
  if (!r?.pack) return shut();
  const p = r.pack; J = { ...p, expires: r.expires, rooms: list(p.rooms), lines: list(p.lines).filter(l => typeof l.id === 'string'), probs: list(p.probs), photos: list(p.photos) };
  sentAt = r.sent; KEY = 'psq:' + r.id; tidy('psq:'); D = load(); catchUp(); draw();
}
addEventListener('beforeunload', e => { let kept = false; try { kept = !!localStorage.getItem(KEY); } catch { /* no storage */ } if (dirty && !kept) e.preventDefault(); });
addEventListener('hashchange', () => location.reload());
start();

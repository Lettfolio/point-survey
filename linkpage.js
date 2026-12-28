// What the two private pages share (v66): the builder's pricing page (quote.js) and the tenant's signing page (sign.js). Neither loads anything of the app's but config.js.
// The token is after the # in the address, so it isn't sent to the web server or passed on to other sites. Everything shown came from somebody's typing, so it only ever
// goes in as text (el()), never as HTML.
import { CONFIG } from './config.js';

export const $job = document.getElementById('job'), token = location.hash.slice(1);
// el('p.hint', 'text', child, { attributes })
export function el(tag, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name); if (cls.length) e.className = cls.join(' ');
  for (const k of kids.flat(9)) { if (k == null || k === false || k === '') continue;
    if (typeof k === 'object' && !(k instanceof Node)) for (const [a, v] of Object.entries(k)) { if (v == null || v === false) continue; if (a.startsWith('on')) e.addEventListener(a.slice(2), v); else if (a === 'value') e.value = v; else e.setAttribute(a, v === true ? '' : v); }
    else e.append(k); }
  return e;
}
export const str = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '', list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
export const day = v => { const d = new Date(v ?? NaN); return Number.isNaN(+d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
export const when = v => new Date(v).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export async function call(fn, body) {
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 45000);
  try {
    const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/rpc/${fn}`, { method: 'POST', signal: ac.signal, cache: 'no-store', headers: { apikey: CONFIG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(j.message || 'refused'), { status: r.status, code: j.code }); }
    return await r.json();
  } finally { clearTimeout(timer); }
}

export const page = (title, ...rest) => { document.title = title; $job.replaceChildren(el('div.top', el('h1', title), ...rest)); };
export const shut = () => page('This link has closed', el('p', 'It may have run out or been turned off. Ask the person who sent it to you for a new one.'));

// ---------- photos: small copies, fetched as they come near the screen ----------
const seen = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); fetchPhoto(e.target); } }, { rootMargin: '400px' }) : null;
async function fetchPhoto(b) {
  try { const jpg = await call(b.dataset.fn, { p_token: token, p_n: +b.dataset.n }); if (!/^[A-Za-z0-9+/]+=*$/.test(jpg || '')) throw 0; b.replaceChildren(el('img', { src: 'data:image/jpeg;base64,' + jpg, alt: b.getAttribute('aria-label') })); b.disabled = false; }
  catch { b.replaceChildren(el('small', 'Photo not loaded. Tap to try again')); b.disabled = false; }
}
// fn: the database function that gives it. A tap opens it, or tries again if it didn't load
export const photo = (p, label, fn) => { const b = el('button.ph', { type: 'button', disabled: true, 'data-n': p.n, 'data-fn': fn, 'aria-label': label, onclick: () => { const im = b.querySelector('img'); if (!im) { b.disabled = true; b.replaceChildren(); return fetchPhoto(b); } dialog(im.cloneNode(), el('p', label), el('button.btn', { type: 'button', value: 'x' }, 'Close')).classList.add('pic'); } }); seen ? seen.observe(b) : fetchPhoto(b); return b; };
export function dialog(...kids) {
  const d = el('dialog', ...kids); document.body.append(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest?.('button')) d.close(e.target.value || ''); }); d.addEventListener('close', () => d.remove()); d.showModal(); return d;
}

let nos = 0;
export const lab = (text, input, hint) => { const id = 'f' + (++nos); input.id = id; return el('div.f', el('label', { for: id }, text), input, hint && el('p.hint', hint)); };
// phone numbers and emails, to tap
export const contactLinks = v => str(v).split(/[,;|]|\s\/\s/).map(x => x.trim()).filter(Boolean).map(x => /^\+?[\d ()-]{7,20}$/.test(x) ? el('a', { href: 'tel:' + x.replace(/[^\d+]/g, '') }, x) : /^[^\s@<>"?&]+@[^\s@<>"?&]+\.\w+$/.test(x) ? el('a', { href: 'mailto:' + x }, x) : el('span', x));
// what earlier links left on this phone goes after four months
export const tidy = pre => { try { for (const k of Object.keys(localStorage)) if (k.startsWith(pre) && !(JSON.parse(localStorage.getItem(k))?.at > Date.now() - 120 * 864e5)) localStorage.removeItem(k); } catch { /* no storage */ } };

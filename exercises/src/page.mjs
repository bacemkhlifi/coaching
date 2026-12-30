// The exercises page: three questions, the workout, and the library with its filters.
import { LIST } from './catalog.mjs';
import { match, wordsOf } from './search.mjs';
import { add, parse, read, STEP, STORE, today, toggle, write } from './saved.mjs';
import { draw, plan, whatsapp } from './session.mjs';
import { PATHS, QUESTIONS, WORDS } from './words.mjs';
const lang = Object.hasOwn(WORDS, document.documentElement.lang) ? document.documentElement.lang : 'fr', w = WORDS[lang];
const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let phone = '21627403004';
try { localStorage.setItem('rk-language', lang); } catch {}

// ---- cards; the 3D part loads only when the first one comes near the screen
let started = false;
const cards = LIST.map((item) => {
  const el = $(`#ex-${item.id}`), canvas = el.querySelector('canvas'), button = (n) => el.querySelector(`[data-do=${n}]`);
  const c = { ...item, el, canvas, words: wordsOf(item), near: false, shown: false, held: false, made: null, playing: !calm, speed: 1, time: calm ? null : 0, angle: item.view.angle, turned: false };
  const label = () => { button('play').textContent = c.playing ? w.pause : w.play; button('slow').setAttribute('aria-pressed', String(c.speed !== 1)); };
  button('play').onclick = () => { c.playing = !c.playing; label(); }; button('slow').onclick = () => { c.speed = c.speed === 1 ? 0.4 : 1; label(); }; button('turn').onclick = () => { c.angle = (c.angle + 45) % 360; c.turned = true; };
  // a finger or the mouse turns the figure, even when it is paused
  canvas.addEventListener('pointerdown', () => { c.held = true; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { c.held = false; }, { passive: true });
  label(); return c;
});
const watcher = new IntersectionObserver((entries) => {
  for (const e of entries) cards.find((c) => c.canvas === e.target).near = e.isIntersecting;
  if (started || !cards.some((c) => c.near)) return; started = true;
  // both files travel together
  const body = fetch(new URL('./body.dat', import.meta.url)); body.catch(() => {}); import('./stage.mjs').then((stage) => stage.run(cards, body)).catch(() => { for (const p of all('.stage p')) p.textContent = w.failed; });
}, { rootMargin: '120px' });
const screen = new IntersectionObserver((entries) => { for (const e of entries) cards.find((c) => c.canvas === e.target).shown = e.isIntersecting; });
for (const c of cards) { watcher.observe(c.canvas); screen.observe(c.canvas); }

// ---- library
const state = { query: '', session: '', group: '', muscle: '' }, search = $('#search'), muscle = $('#muscle');
function filter() {
  let n = 0; for (const c of cards) { const m = match(c, state); c.el.hidden = !m; c.el.classList.toggle('second', m === 1); if (m) n++; }
  $('#count').textContent = n ? w.count(n) : ''; $('#none').hidden = n > 0; $('#clear').hidden = !Object.values(state).some(Boolean);
  for (const b of all('[data-pick]')) b.setAttribute('aria-pressed', String(state[b.dataset.pick] === b.value));
}
search.oninput = () => { state.query = search.value; filter(); }; muscle.onchange = () => { state.muscle = muscle.value; filter(); };
for (const b of all('[data-pick]')) b.onclick = () => { state[b.dataset.pick] = b.value; filter(); };
for (const b of all('[data-clear]')) b.onclick = () => { for (const k in state) state[k] = ''; search.value = muscle.value = ''; filter(); search.focus({ preventScroll: true }); };
$('.find').onsubmit = (e) => e.preventDefault();

// ---- workout
const form = $('#ask'), grid = $('.cards'), out = $('#workout'); let view = 'build', answers = null, ids = []; const recent = [];
const find = (id) => cards.find((c) => c.id === id), given = () => Object.fromEntries(new FormData(form)), first = (a) => Object.keys(QUESTIONS).find((k) => !a[k]);
const dose = (c, x) => { const p = c.el.querySelector('.dose'); p.hidden = !x; p.textContent = x ? x.dose : ''; const n = c.el.querySelector('.note'); n.hidden = !x?.note; n.textContent = x?.note ?? ''; };
const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
/** Chooses a new workout for the answers; the last ones are not proposed again at once. */
const renew = () => { ids = draw(answers, recent); recent.push(ids.join('.')); if (recent.length > 8) recent.shift(); };
const scroll = (el) => el.scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'start' });
function show() {
  const build = view === 'build', library = view === 'library'; for (const b of all('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === view));
  $('#session').hidden = !build; $('#library').hidden = !library; $('#saved').hidden = view !== 'saved'; grid.hidden = view === 'saved'; out.hidden = !answers; for (const c of cards) dose(c);
  // the view and the answers stay in the address: they survive a reload and a change of language
  const hash = library ? '#all' : !build ? '#saved' : answers ? `#${write({ answers, ids })}` : ''; if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
  for (const a of all('[data-language]')) a.href = PATHS[a.dataset.language] + hash;
  if (view === 'saved') { listSaved(); return; }
  if (!build) { grid.append(...cards.map((c) => c.el)); filter(); return; }
  for (const c of cards) { c.el.hidden = true; c.el.classList.remove('second'); } if (!answers) return;
  const p = plan(answers, ids, lang), chosen = p.items.map((x) => { const c = find(x.id); dose(c, x); c.el.hidden = false; return c; }); grid.prepend(...chosen.map((c) => c.el));
  $('#w-title').textContent = p.title; $('#w-about').textContent = p.about; $('#w-tips').replaceChildren(...p.tips.map((t) => make('p', t)));
  $('#w-list').replaceChildren(...p.items.map((x, i) => { const li = document.createElement('li'), a = make('a', chosen[i].name[lang]); a.href = `#ex-${x.id}`; a.onclick = (e) => { e.preventDefault(); scroll(chosen[i].el); }; li.append(a, make('span', x.dose)); return li; }));
  const send = $('#w-send'); send.hidden = !phone; $('#w-send-note').hidden = !phone; send.href = whatsapp(phone, p, (id) => find(id).name[lang], lang);
  $('#w-save').textContent = load().some((x) => x.key === write({ answers, ids })) ? w.mine.see : w.mine.save;
}

// ---- saved workouts, kept in this browser only
const load = () => { try { return parse(localStorage.getItem(STORE)); } catch { return []; } };
const store = (list) => { let ok = true; try { localStorage.setItem(STORE, JSON.stringify(list)); } catch { ok = false; } count(); return ok; };
const count = () => { const n = load().length; $('#s-count').textContent = n ? ` (${n})` : ''; };
const nameOf = (id) => find(id).name[lang], dayName = (d) => (d === today() ? w.mine.now : new Date(`${d}T12:00`).toLocaleDateString(w.mine.dates, { day: 'numeric', month: 'long', ...(d.slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' }) }));
let before = null;
const say = (text, old = null) => { $('#s-note').textContent = text; before = old; $('#s-undo').hidden = !old; };
const press = (text, does, kind) => { const b = make('button', text); b.type = 'button'; if (kind) b.className = kind; b.onclick = does; return b; };
/** The link itself holds the workout, so it can be kept in a chat or a note, or opened on another phone. */
async function share(key, title) {
  const url = location.origin + PATHS[lang] + '#' + key;
  if (navigator.share) { try { await navigator.share({ title, text: title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); say(w.mine.copied); } catch { say(`${w.mine.link} ${url}`); }
}
let shownSaved = STEP;
function listSaved() {
  const every = load(), list = every.slice(0, shownSaved), day = today(); $('#s-more').hidden = every.length <= shownSaved; $('#s-empty').hidden = list.length > 0;
  $('#s-list').replaceChildren(...list.map(({ key, done }) => {
    const x = read(key), title = w.mine.name(w.goal[x.answers.goal][0], x.answers.gear === 'none' ? w.noGear : w.gear[x.answers.gear][0]), el = document.createElement('article'), h = make('h3', title), d = make('p', done.length ? w.mine.last(done.length, dayName(done.at(-1))) : w.mine.never), was = done.includes(day), row = document.createElement('div');
    el.dataset.key = key; d.className = 'when'; row.className = 's-row';
    const again = (index) => { listSaved(); all('#s-list article').find((a) => a.dataset.key === key)?.querySelectorAll('button')[index]?.focus({ preventScroll: true }); };
    row.append(press(w.mine.open, () => { ({ answers, ids } = x); tick(); view = 'build'; $('#w-new-note').textContent = ''; show(); $('#w-title').focus({ preventScroll: true }); scroll(out); }), press(w.mine.share, () => share(key, title)), press(w.mine.remove, () => { const old = load(); store(old.filter((y) => y.key !== key)); listSaved(); say(w.mine.removed, old); $('#s-undo').focus({ preventScroll: true }); }));
    el.append(h, d, make('p', x.ids.map(nameOf).join(w.comma)), press(was ? w.mine.undone : w.mine.done, () => { const ok = store(toggle(load(), key, day)); say(ok ? '' : w.mine.no); again(0); }, `button ${was ? 'button-secondary' : 'button-primary'}`), row); return el;
  }));
}
$('#s-more').onclick = () => { const n = shownSaved; shownSaved += STEP; listSaved(); all('#s-list article')[n]?.querySelector('button').focus({ preventScroll: true }); };
$('#s-undo').onclick = () => { if (before) store(before); say(''); listSaved(); $('#s-title').focus({ preventScroll: true }); };
$('#w-save').onclick = () => {
  const key = write({ answers, ids }); if (load().some((x) => x.key === key)) { view = 'saved'; say(''); show(); $('#s-title').focus({ preventScroll: true }); scroll($('.views')); return; }
  const ok = store(add(load(), key, today())) && load().some((x) => x.key === key); show(); $('#w-new-note').textContent = ok ? w.mine.ok : w.mine.no; if (ok) navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clean it up
};
addEventListener('storage', (e) => { if (e.key === STORE || e.key === null) { count(); if (view === 'saved') listSaved(); else show(); } });
const tick = () => { for (const k in answers) form.querySelector(`[name=${k}][value="${answers[k]}"]`).checked = true; };
form.onsubmit = (e) => { e.preventDefault(); const a = given(), missing = first(a); $('#ask-error').textContent = missing ? w.missing : ''; if (missing) { form.querySelector(`[name=${missing}]`).focus(); return; } answers = a; renew(); $('#w-new-note').textContent = ''; show(); $('#w-title').focus({ preventScroll: true }); scroll(out); };
form.onchange = () => { const a = given(); if (!first(a)) $('#ask-error').textContent = ''; if (answers) { answers = a; renew(); $('#w-new-note').textContent = ''; show(); } };
$('#w-new').onclick = () => { renew(); show(); $('#w-new-note').textContent = w.anotherNote; scroll(out); };
for (const b of all('[data-view]')) b.onclick = () => { view = b.dataset.view; shownSaved = STEP; say(''); show(); };
search.value = muscle.value = ''; form.reset();
if (location.hash === '#all') view = 'library'; if (location.hash === '#saved') view = 'saved';
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) $('#s-install').hidden = true;
const saved = location.hash.slice(1).split('-'), keys = Object.keys(QUESTIONS);
// addresses from before weights and machines were put together
if (saved[1] === 'free') { saved[1] = 'gym'; saved.length = 3; }
if (saved.length >= 3 && keys.every((k, i) => QUESTIONS[k].includes(saved[i]))) { answers = Object.fromEntries(keys.map((k, i) => [k, saved[i]])); tick(); const known = read(saved.join('-')); if (known) { ids = known.ids; recent.push(saved[3]); } else renew(); }
count(); show();
// a shared link opened while the page is already there
addEventListener('hashchange', () => { if (read(location.hash.slice(1))) location.reload(); });

// ---- the coach's own settings: name, WhatsApp number, sections in use
try {
  const response = await fetch('/api/content', { cache: 'no-store' }); if (!response.ok) throw new Error();
  const content = await response.json(); phone = content.contact.whatsapp; for (const n of all('[data-coach-name]')) n.textContent = content.coach.name;
  const on = { programs: content.sections.programs, approach: content.sections.about, tools: content.sections.bilan || content.sections.calories };
  for (const a of all('.desktop-nav a,.footer-inner>a')) { const id = a.getAttribute('href').split('#')[1]; if (id && on[id] === false) a.hidden = true; }
  if (answers) show();
} catch { /* the page works without them */ }

// The exercises page: three questions, the workout, and the library with its filters.
import { LIST } from './catalog.mjs';
import { match, wordsOf } from './search.mjs';
import { plan, whatsapp } from './session.mjs';
import { PATHS, QUESTIONS, WORDS } from './words.mjs';
const lang = Object.hasOwn(WORDS, document.documentElement.lang) ? document.documentElement.lang : 'fr', w = WORDS[lang];
const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let phone = '21627403004';
try { localStorage.setItem('rk-language', lang); } catch {}

// ---- cards; the 3D part loads only when the first one comes near the screen
let started = false;
const cards = LIST.map((item) => {
  const el = $(`#ex-${item.id}`), canvas = el.querySelector('canvas'), button = (n) => el.querySelector(`[data-do=${n}]`);
  const c = { ...item, el, canvas, words: wordsOf(item), near: false, made: null, playing: !calm, speed: 1, time: calm ? null : 0, angle: item.view.angle, turned: false };
  const label = () => { button('play').textContent = c.playing ? w.pause : w.play; button('slow').setAttribute('aria-pressed', String(c.speed !== 1)); };
  button('play').onclick = () => { c.playing = !c.playing; label(); }; button('slow').onclick = () => { c.speed = c.speed === 1 ? 0.4 : 1; label(); }; button('turn').onclick = () => { c.angle = (c.angle + 45) % 360; c.turned = true; };
  label(); return c;
});
const watcher = new IntersectionObserver((entries) => {
  for (const e of entries) cards.find((c) => c.canvas === e.target).near = e.isIntersecting;
  if (started || !cards.some((c) => c.near)) return; started = true;
  import('./stage.mjs').then((stage) => stage.run(cards)).catch(() => { for (const p of all('.stage p')) p.textContent = w.failed; });
}, { rootMargin: '120px' });
for (const c of cards) watcher.observe(c.canvas);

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
const form = $('#ask'), grid = $('.cards'), out = $('#workout'); let view = 'build', answers = null;
const find = (id) => cards.find((c) => c.id === id), given = () => Object.fromEntries(new FormData(form)), first = (a) => Object.keys(QUESTIONS).find((k) => !a[k]);
const dose = (c, x) => { const p = c.el.querySelector('.dose'); p.hidden = !x; p.textContent = x ? x.dose : ''; const n = c.el.querySelector('.note'); n.hidden = !x?.note; n.textContent = x?.note ?? ''; };
const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
const scroll = (el) => el.scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'start' });
function show() {
  const build = view === 'build'; for (const b of all('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === view));
  $('#session').hidden = !build; $('#library').hidden = build; out.hidden = !answers; for (const c of cards) dose(c);
  // the view and the answers stay in the address: they survive a reload and a change of language
  const hash = !build ? '#all' : answers ? `#${answers.goal}-${answers.gear}-${answers.level}` : ''; if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
  for (const a of all('[data-language]')) a.href = PATHS[a.dataset.language] + hash;
  if (!build) { grid.append(...cards.map((c) => c.el)); filter(); return; }
  for (const c of cards) { c.el.hidden = true; c.el.classList.remove('second'); } if (!answers) return;
  const p = plan(answers, lang), chosen = p.items.map((x) => { const c = find(x.id); dose(c, x); c.el.hidden = false; return c; }); grid.prepend(...chosen.map((c) => c.el));
  $('#w-title').textContent = p.title; $('#w-about').textContent = p.about; $('#w-tips').replaceChildren(...p.tips.map((t) => make('p', t)));
  $('#w-list').replaceChildren(...p.items.map((x, i) => { const li = document.createElement('li'), a = make('a', chosen[i].name[lang]); a.href = `#ex-${x.id}`; a.onclick = (e) => { e.preventDefault(); scroll(chosen[i].el); }; li.append(a, make('span', x.dose)); return li; }));
  const send = $('#w-send'); send.hidden = !phone; $('#w-send-note').hidden = !phone; send.href = whatsapp(phone, p, (id) => find(id).name[lang], lang);
}
form.onsubmit = (e) => { e.preventDefault(); const a = given(), missing = first(a); $('#ask-error').textContent = missing ? w.missing : ''; if (missing) { form.querySelector(`[name=${missing}]`).focus(); return; } answers = a; show(); $('#w-title').focus({ preventScroll: true }); scroll(out); };
form.onchange = () => { const a = given(); if (!first(a)) $('#ask-error').textContent = ''; if (answers) { answers = a; show(); } };
for (const b of all('[data-view]')) b.onclick = () => { view = b.dataset.view; show(); };
search.value = muscle.value = ''; form.reset();
if (location.hash === '#all') view = 'library';
const saved = location.hash.slice(1).split('-'), keys = Object.keys(QUESTIONS);
if (saved.length === 3 && keys.every((k, i) => QUESTIONS[k].includes(saved[i]))) { answers = Object.fromEntries(keys.map((k, i) => [k, saved[i]])); for (const k of keys) form.querySelector(`[name=${k}][value="${answers[k]}"]`).checked = true; }
show();

// ---- the coach's own settings: name, WhatsApp number, sections in use
try {
  const response = await fetch('/api/content', { cache: 'no-store' }); if (!response.ok) throw new Error();
  const content = await response.json(); phone = content.contact.whatsapp; for (const n of all('[data-coach-name]')) n.textContent = content.coach.name;
  const on = { programs: content.sections.programs, approach: content.sections.about, tools: content.sections.bilan || content.sections.calories };
  for (const a of all('.desktop-nav a,.footer-inner>a')) { const id = a.getAttribute('href').split('#')[1]; if (id && on[id] === false) a.hidden = true; }
  if (answers) show();
} catch { /* the page works without them */ }

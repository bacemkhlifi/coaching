// The visitor's saved workouts. They stay in this browser: nothing goes to the server. No screen here, so it can be tested alone.
import { LIST } from './catalog.mjs';
import { QUESTIONS } from './words.mjs';
export const STORE = 'rk-workouts', MOST = 200, STEP = 10, DAYS = 400; // at most, at a time on screen, dates kept per workout
const ids = new Set(LIST.map((x) => x.id)), keys = Object.keys(QUESTIONS), isDay = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
/** "legs-gym-2-bbsquat.rdl.calf": a workout as it is written in an address and in the store. */
export const write = ({ answers, ids: list }) => [...keys.map((k) => answers[k]), list.join('.')].join('-');
/** The answers and the exercises of such a text; null when it is not a workout. */
export function read(key) {
  const p = String(key).split('-'), list = (p[3] ?? '').split('.');
  if (p.length !== 4 || !keys.every((k, i) => QUESTIONS[k].includes(p[i])) || list.length > 8 || new Set(list).size !== list.length || !list.every((x) => ids.has(x))) return null;
  return { answers: Object.fromEntries(keys.map((k, i) => [k, p[i]])), ids: list };
}
/** The saved list, newest first, without anything damaged or unknown. */
export function parse(text) {
  let list; try { list = JSON.parse(text ?? '[]'); } catch { return []; }
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter((x) => x && typeof x.key === 'string' && read(x.key) && !seen.has(x.key) && seen.add(x.key)).slice(0, MOST)
    .map((x) => ({ key: x.key, at: isDay(x.at) ? x.at : '', done: [...new Set((Array.isArray(x.done) ? x.done : []).filter(isDay))].sort().slice(-DAYS) }));
}
/** Today for the visitor, not in Greenwich. */
export const today = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
/** Adds a workout on top. When the list is full, the one left unused for the longest makes room. */
export function add(list, key, day) {
  if (list.some((x) => x.key === key)) return list;
  const used = (x) => [x.at, x.done.at(-1) ?? ''].sort().at(-1), kept = [...list];
  while (kept.length >= MOST) { let old = kept.length - 1; for (let i = old; i >= 0; i--) if (used(kept[i]) < used(kept[old])) old = i; kept.splice(old, 1); }
  return [{ key, at: day, done: [] }, ...kept];
}
/** Marks a day as done, or takes it back. */
export const toggle = (list, key, day) => list.map((x) => (x.key !== key ? x : { ...x, done: x.done.includes(day) ? x.done.filter((d) => d !== day) : [...x.done, day].sort().slice(-DAYS) }));

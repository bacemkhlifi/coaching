// Finding exercises: no screen here, so it can be tested alone.
import { AREAS, WORDS } from './words.mjs';
/** Same letters whatever the accents, the Arabic spelling or the dashes. */
export const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/œ/g, 'oe').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Each typed word must begin a word of the exercise ("pompes" also finds "pompe"). */
export const says = (words, query) => { const text = ` ${words}`; return plain(query).split(' ').filter(Boolean).every((q) => text.includes(` ${q}`) || (q.length > 3 && /[sx]$/.test(q) && text.includes(` ${q.slice(0, -1)}`)) || (/[\u0600-\u06ff]/.test(q) && text.includes(` ال${q}`))); };
/** 0 hidden, 1 also works the muscle, 2 a full match. */
export function match(x, { query = '', session = '', group = '', muscle = '' }) {
  if ((session && !x.sessions.includes(session)) || (group && x.group !== group) || !says(x.words, query)) return 0;
  if (AREAS[muscle]) return x.main.some((m) => AREAS[muscle].includes(m)) ? 2 : 0;
  return !muscle || x.main.includes(muscle) ? 2 : x.also.includes(muscle) ? 1 : 0;
}
/** All that a visitor may type for an exercise: names and main muscles in the three languages. */
export const wordsOf = (x) => plain([...Object.values(x.name), x.extra, ...Object.values(WORDS).flatMap((w) => x.main.map((m) => w.muscles[m]))].join(' | '));

// The workout behind each set of answers. No screen here, so it can be tested alone.
// To correct the workouts, change the ids in PLANS; to correct sets and repetitions, change DOSE (beginner, intermediate, advanced).
import { WORDS } from './words.mjs';
/**
 * Goal, equipment, then beginner / intermediate / advanced. A space separates the places of the workout; "/" separates
 * exercises of the same kind for one place. Each new workout picks one per place, so it changes but stays balanced.
 */
export const PLANS = {
  push: { none: ['kneepu/inclinepu pushup/widepu benchdips plank/deadbug', 'pushup/widepu declinepu/pikepu benchdips/diamond plank/climber', 'declinepu/widepu pikepu pushup diamond/benchdips climber/plank'],
    gym: ['chestpress/dbbench/floorpress shoulderm/press pecdeck/inclinedb/lateral pushdown/ropepd/revpushdown', 'bench/dbbench incline/inclinedb shoulderm/press/dbohp lateral/crossover/dbfly ropepd/skull/pushdown/kickback', 'bench/dbbench incline/inclinedb ohp/dbohp crossover/dbfly/dips lateral/frontraise ohext/skull/closebench'] },
  pull: { none: ['superman/wraise snowangel goodmorning birddog/plank', 'superman/wraise snowangel goodmorning birddog/deadbug plank/climber', 'wraise/superman snowangel goodmorning birddog/deadbug plank/revcrunch'],
    gym: ['pulldown/neutralpd/underpd row/dbrow revpec/rearfly/facepull curl/cablecurl/hammer', 'pulldown/neutralpd/underpd row/bbrow/dbrow straightarm/pullover revpec/rearfly/facepull bbcurl/cablecurl/inclinecurl/hammer', 'deadlift pullup/chinup row/bbrow/underrow facepull/rearfly/revpec preacher/bbcurl/inclinecurl hammer/revcurl/shrug/uprightrow'] },
  legs: { none: ['squat/sumosquat lunge bridge/donkeykick wallsit/bwcalf', 'squat/sumosquat bulgarian/lunge bridge/singlebridge goodmorning/donkeykick wallsit/bwcalf', 'bulgarian/lunge squat/sumosquat singlebridge goodmorning/donkeykick jack/climber wallsit/bwcalf'],
    gym: ['legpress/goblet extension/dblunge legcurl/lyingcurl/dbrdl calf/seatedcalf', 'bbsquat/smith/hack legpress/goblet/dblunge rdl/dbrdl extension/legcurl/lyingcurl calf/seatedcalf', 'bbsquat/smith rdl/sumo hack/legpress/bulgarian legcurl/lyingcurl extension/hipthrust/cablekick/abduction/adduction calf/seatedcalf'] },
  core: { none: ['crunch/revcrunch birddog/deadbug superman/bridge plank/climber', 'crunch/revcrunch legraise/flutter climber/deadbug superman plank', 'situp/crunch legraise/flutter climber/deadbug revcrunch/superman plank'],
    gym: ['crunch/revcrunch birddog/deadbug backext/superman plank/climber', 'hangknee crunch/revcrunch/situp backext plank/deadbug', 'hangleg/hangknee legraise/flutter climber/revcrunch backext plank'] },
  full: { none: ['squat/sumosquat inclinepu/kneepu bridge/donkeykick superman/snowangel plank/deadbug', 'squat/sumosquat pushup/widepu lunge/bulgarian superman/wraise/snowangel climber/plank', 'bulgarian/lunge declinepu/pikepu squat/sumosquat wraise/snowangel climber/flutter jack'],
    gym: ['legpress/goblet chestpress/dbbench pulldown/row/neutralpd legcurl/lyingcurl/dbrdl plank/crunch', 'bbsquat/goblet/legpress bench/dbbench/inclinedb row/pulldown/bbrow shoulderm/press/dbohp rdl/legcurl/lyingcurl', 'bbsquat/smith bench/incline pullup/chinup/bbrow rdl/hipthrust/kbswing ohp/dbohp hangleg/hangknee/plank'] },
};
/** The places of a workout, each with the exercises that may fill it. */
export const places = ({ goal, gear, level }) => PLANS[goal][gear][level - 1].split(' ').map((x) => x.split('/'));
/** True when this list of exercises really is a workout for these answers. */
export const fits = (answers, ids) => { const p = places(answers); return ids.length === p.length && ids.every((id, i) => p[i].includes(id)); };
/** A new workout, different from the recent ones as long as possible and in at least two places from the last. */
export function draw(answers, recent = [], random = Math.random) {
  const p = places(answers), last = recent.at(-1)?.split('.') ?? [], need = Math.min(2, p.filter((x) => x.length > 1).length);
  const every = p.reduce((a, b) => a.flatMap((x) => b.map((y) => [...x, y])), [[]]), other = every.filter((x) => !last.length || x.filter((id, k) => id !== last[k]).length >= need);
  const fresh = other.filter((x) => !recent.includes(x.join('.'))), from = fresh.length ? fresh : other;
  return from[Math.floor(random() * from.length)];
}
const kind = (words) => new Set(words.split(' '));
const HEAVY = kind('bench incline ohp bbsquat deadlift rdl bbrow underrow sumo smith hipthrust hack pullup chinup legpress'), HOLD = kind('plank wallsit'), TIMED = kind('climber jack flutter'), SIDES = kind('lunge dblunge bulgarian birddog deadbug donkeykick singlebridge'), CALVES = kind('calf seatedcalf bwcalf'), CHAIR = kind('inclinepu declinepu benchdips bulgarian');
const BODY = kind('squat pushup inclinepu declinepu diamond benchdips superman goodmorning bridge crunch situp legraise hangknee hangleg backext widepu kneepu pikepu sumosquat snowangel wraise revcrunch dips');
const DOSE = { heavy: ['3 × 12', '4 × 8', '4 × 6'], hold: ['3 × 20', '3 × 30', '4 × 45'], timed: ['3 × 20', '3 × 30', '4 × 40'], sides: ['3 × 8', '3 × 10', '4 × 10'], calves: ['3 × 15', '4 × 15', '4 × 15'], body: ['3 × 10', '3 × 15', '4 × 15'], other: ['3 × 12', '3 × 12', '4 × 10'] };
const dose = (id, level) => DOSE[HOLD.has(id) ? 'hold' : TIMED.has(id) ? 'timed' : SIDES.has(id) ? 'sides' : CALVES.has(id) ? 'calves' : HEAVY.has(id) ? 'heavy' : BODY.has(id) ? 'body' : 'other'][level - 1];
/** Keeps "3 × 12" in this order inside Arabic text too. */
const ltr = (x, lang) => (lang === 'ar' ? `\u2066${x}\u2069` : x);
const unit = (id, w) => (HOLD.has(id) || TIMED.has(id) ? ` ${w.seconds}` : SIDES.has(id) ? ` ${w.side}` : '');
/** A workout for three answers, in one language; `ids` are the exercises that `draw` chose. */
export function plan({ goal, gear, level }, ids, lang = 'fr') {
  const w = WORDS[lang], items = ids.map((id) => ({ id, dose: ltr(dose(id, level), lang) + unit(id, w), note: gear === 'none' && CHAIR.has(id) ? w.chair : '' }));
  const tips = [w.tips.read(ltr('3 × 12', lang)), w.tips.warm, level > 1 && items.some((x) => HEAVY.has(x.id)) ? w.tips.restHeavy : w.tips.rest];
  if (goal === 'pull' && gear === 'none') tips.push(w.tips.pull);
  return { title: w.yours[goal], about: w.about(gear === 'none' ? w.noGear : w.gear[gear][0], w.level[level][0], items.length), items, tips };
}
/** A chat with the coach, the message already written. The visitor still presses send. */
export const whatsapp = (phone, p, nameOf, lang = 'fr') => `https://wa.me/${phone}?text=${encodeURIComponent(WORDS[lang].message(p.title, p.about, p.items.map((x, i) => `${i + 1}. ${nameOf(x.id)}${lang === 'fr' ? ' :' : ':'} ${x.dose}`).join('\n')))}`;

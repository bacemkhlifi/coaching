// The workout behind each set of answers. No screen here, so it can be tested alone.
// To correct a workout, change the ids in PLANS; to correct sets and repetitions, change DOSE (beginner, intermediate, advanced).
import { WORDS } from './words.mjs';
const CORE = ['crunch birddog superman plank', 'crunch legraise climber superman plank', 'situp legraise climber superman plank'];
/** Goal, equipment, then beginner / intermediate / advanced. */
export const PLANS = {
  push: { none: ['inclinepu pushup benchdips plank', 'pushup declinepu benchdips diamond', 'declinepu pushup diamond benchdips climber'],
    free: ['dbbench inclinedb press lateral', 'bench inclinedb press lateral skull', 'bench incline ohp dbfly lateral skull'],
    gym: ['chestpress shoulderm pecdeck pushdown', 'bench inclinedb shoulderm lateral ropepd', 'bench incline ohp crossover lateral ohext'] },
  pull: { none: ['superman goodmorning birddog', 'superman goodmorning birddog plank', 'superman goodmorning birddog plank'],
    free: ['dbrow rearfly curl hammer', 'bbrow pullover rearfly bbcurl hammer', 'deadlift bbrow dbrow rearfly bbcurl hammer'],
    gym: ['pulldown row revpec cablecurl', 'pulldown row straightarm facepull cablecurl', 'deadlift pullup row facepull preacher hammer'] },
  legs: { none: ['squat lunge bridge wallsit', 'squat bulgarian lunge bridge wallsit', 'bulgarian squat lunge bridge jack wallsit'],
    free: ['goblet rdl dblunge bridge', 'bbsquat rdl dblunge hipthrust', 'bbsquat rdl hipthrust bulgarian goblet'],
    gym: ['legpress extension lyingcurl seatedcalf', 'bbsquat legpress rdl extension calf', 'bbsquat rdl hack legcurl extension calf'] },
  core: { none: CORE, free: CORE, gym: ['crunch birddog backext plank', 'hangknee crunch backext plank', 'hangleg legraise climber backext plank'] },
  full: { none: ['squat inclinepu bridge superman plank', 'squat pushup lunge superman climber', 'bulgarian declinepu squat superman climber jack'],
    free: ['goblet dbbench dbrow press plank', 'bbsquat bench bbrow rdl press', 'bbsquat bench bbrow rdl ohp plank'],
    gym: ['legpress chestpress pulldown lyingcurl plank', 'bbsquat bench row shoulderm lyingcurl', 'bbsquat bench pullup rdl ohp hangleg'] },
};
const kind = (words) => new Set(words.split(' '));
const HEAVY = kind('bench incline ohp bbsquat deadlift rdl bbrow hipthrust hack pullup legpress'), HOLD = kind('plank wallsit'), TIMED = kind('climber jack'), SIDES = kind('lunge dblunge bulgarian birddog'), CALVES = kind('calf seatedcalf'), CHAIR = kind('inclinepu declinepu benchdips bulgarian');
const BODY = kind('squat pushup inclinepu declinepu diamond benchdips superman goodmorning bridge crunch situp legraise hangknee hangleg backext');
const DOSE = { heavy: ['3 × 12', '4 × 8', '4 × 6'], hold: ['3 × 20', '3 × 30', '4 × 45'], timed: ['3 × 20', '3 × 30', '4 × 40'], sides: ['3 × 8', '3 × 10', '4 × 10'], calves: ['3 × 15', '4 × 15', '4 × 15'], body: ['3 × 10', '3 × 15', '4 × 15'], other: ['3 × 12', '3 × 12', '4 × 10'] };
const dose = (id, level) => DOSE[HOLD.has(id) ? 'hold' : TIMED.has(id) ? 'timed' : SIDES.has(id) ? 'sides' : CALVES.has(id) ? 'calves' : HEAVY.has(id) ? 'heavy' : BODY.has(id) ? 'body' : 'other'][level - 1];
/** Keeps "3 × 12" in this order inside Arabic text too. */
const ltr = (x, lang) => (lang === 'ar' ? `\u2066${x}\u2069` : x);
const unit = (id, w) => (HOLD.has(id) || TIMED.has(id) ? ` ${w.seconds}` : SIDES.has(id) ? ` ${w.side}` : '');
/** The workout for three answers, in one language. */
export function plan({ goal, gear, level }, lang = 'fr') {
  const w = WORDS[lang], items = PLANS[goal][gear][level - 1].split(' ').map((id) => ({ id, dose: ltr(dose(id, level), lang) + unit(id, w), note: gear === 'none' && CHAIR.has(id) ? w.chair : '' }));
  const tips = [w.tips.read(ltr('3 × 12', lang)), w.tips.warm, level > 1 && items.some((x) => HEAVY.has(x.id)) ? w.tips.restHeavy : w.tips.rest];
  if (goal === 'pull' && gear === 'none') tips.push(w.tips.pull);
  if (goal === 'core' && gear === 'free') tips.push(w.tips.core);
  return { title: w.yours[goal], about: w.about(gear === 'none' ? w.noGear : w.gear[gear][0], w.level[level][0], items.length), items, tips };
}
/** A chat with the coach, the message already written. The visitor still presses send. */
export const whatsapp = (phone, p, nameOf, lang = 'fr') => `https://wa.me/${phone}?text=${encodeURIComponent(WORDS[lang].message(p.title, p.about, p.items.map((x, i) => `${i + 1}. ${nameOf(x.id)}${lang === 'fr' ? ' :' : ':'} ${x.dose}`).join('\n')))}`;

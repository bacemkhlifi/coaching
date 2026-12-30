// Exercises 80 to 100. Same rules as more.mjs: `a` leans the trunk forward, -90 lies on the back, 90 face down.
import { hipsAt, rep, shoulderOf, SHIN, sitFeet, THIGH, worst } from './gym.mjs';
import { arm, body, from, HEADS, leg, mix, rx, swing, V } from './moves.mjs';
const DEG = Math.PI / 180, cos = (d) => Math.cos(d * DEG), sin = (d) => Math.sin(d * DEG);
const IN = (s) => V(-s, 0, 0), OUT = (s) => V(s, 0, 0), FRONT = V(0, 0, 1);
const thighAt = (o, s) => from(o, 'pelvis', HEADS[s > 0 ? 'thighL' : 'thighR']);
const go = (seconds, pose, extra) => ({ seconds, pose, ...extra });
const both = (o, gear, f) => { const hands = []; const miss = worst((s) => f(s, hands)); return { o, miss, gear: { hands, ...gear } }; };
const grip = (o, s, at, thumb, pole, more) => arm(o, s, { grip: { at, thumb }, pole, ...more });
const feet = (o, s, x = 0.13, yaw = 9, z = 0.1) => leg(o, s, { ball: V(s * x, 0.025, z), yaw, out: 0.1 });
const stand = (o) => body(o, V(0, 0.945, 0), 0, [0, 0, 0, 0]);
const hinge = (o, a, soft = 0) => body(o, V(0, 0.945 - 0.05 * sin(a) - soft, -0.27 * sin(a)), a, [0, 0, -0.14 * a, -0.12 * a]);
/** The bar of a bent arm: `side` 1 with the palm up, -1 with the palm down. */
const curlAt = (elbow, a, side = 1) => elbow.add(V(0, -cos(a), sin(a)).multiplyScalar(0.323)).add(V(0, sin(a), cos(a)).multiplyScalar(0.031 * side));
const onFloor = (o, spine = [0, 0, 0, 0]) => body(o, V(0, 0.136, 0), -90, spine);
const bentLegs = (o, s, z = 0.5) => leg(o, s, { at: V(s * 0.15, 0.085, z), pole: V(s * 0.1, 1, 0.2) });
const handsDown = (o, s) => { const sh = shoulderOf(o, s); return arm(o, s, { wrist: V(s * 0.31, 0.032, sh.z + 0.52), flat: true, pole: V(s, 0.1, 0) }); };
/** A straight leg of someone lying on the back: 0 along the floor, 90 up. */
const straight = (o, s, f, x = 0.1) => leg(o, s, { at: thighAt(o, s).add(V(s * (x - 0.095), sin(f), cos(f)).multiplyScalar(0.838)), heel: -(90 + f) + 25, toe: -(90 + f) + 25, pole: V(0, cos(f), -sin(f)) });
const prone = (o, e) => body(o, V(0, 0.14, -0.1), 90 - 5 * e, [-6 * e, -12 * e, mix(-6, -10, e), mix(-6, -8, e)]);
const proneLegs = (o, s, f = 3) => leg(o, s, { at: thighAt(o, s).add(V(s * 0.02, sin(f) - 0.01, -cos(f)).multiplyScalar(0.835)), heel: 160 + f, toe: 160 + f, pole: V(0, -1, -0.1) });
const fours = (o) => body(o, V(0, 0.49, -0.32), 80, [0, 0, -8, -12]);
/** One side after the other within a movement. */
const turns = (t) => [t < 0.5 ? 1 : -1, rep((t * 2) % 1)];

export const EXTRA = {
  dbohp: go(3.8, (t) => { const o = {}, e = rep(t); stand(o); return both(o, {}, (s, h) => { const sh = shoulderOf(o, s), at = V(s * mix(0.37, 0.215, e), sh.y + mix(0.1, 0.615, e), sh.z + mix(0.07, 0.03, e)); h.push(at); return feet(o, s) + grip(o, s, at, IN(s), V(s, -0.6, 0.35), { lift: 0.03 * e }); }); }),
  floorpress: go(3.8, (t) => { const o = {}, e = rep(t); onFloor(o); return both(o, {}, (s, h) => { const sh = shoulderOf(o, s), at = V(s * mix(0.2, 0.4, e), mix(sh.y + 0.6, 0.39, e), sh.z + mix(0.02, 0.18, e)); h.push(at); return bentLegs(o, s) + grip(o, s, at, IN(s), V(s * 0.8, -0.8, 0.6)); }); }),
  widepu: go(3.4, (t) => { const o = {}, e = rep(t), g = mix(16.4, 3.6, e), heel = mix(70, 82, e), z0 = -0.72, ankle = HEADS.footL.clone().sub(HEADS.toeL).applyQuaternion(rx(heel)).add(V(0, 0.025, z0)), a = 90 - g;
    body(o, V(0, ankle.y, ankle.z).add(V(0, 0.868, 0.018).applyQuaternion(rx(a))), a, [0, 0, mix(-4, -7, e), mix(-6, -10, e)]); return both(o, {}, (s) => leg(o, s, { ball: V(s * 0.09, 0.025, z0), heel, out: 0 }) + arm(o, s, { wrist: V(s * 0.4, 0.03, z0 + 1.265), pole: V(s, 0.35, -0.7), flat: true })); }),
  kneepu: go(3.4, (t) => { const o = {}, e = rep(t), g = mix(32, 11.5, e), a = 90 - g, knee = V(0, 0.062, -0.4); body(o, knee.clone().add(V(0, 0.46, -0.012).applyQuaternion(rx(a))), a, [0, 0, mix(-6, -8, e), mix(-8, -10, e)]);
    return both(o, {}, (s) => leg(o, s, { at: V(s * 0.12, 0.062 + sin(14) * SHIN, -0.4 - cos(14) * SHIN), heel: 160, toe: 160, pole: V(0, -1, 0.2) }) + arm(o, s, { wrist: V(s * 0.275, 0.03, 0.44), pole: V(s * 0.75, 0.35, -1), flat: true })); }),
  pikepu: go(3.4, (t) => { const o = {}, e = rep(t), a = mix(140, 153, e); body(o, V(0, mix(0.87, 0.755, e), mix(-0.13, 0.0, e)), a, [0, 0, 4, 6]);
    return both(o, {}, (s) => leg(o, s, { ball: V(s * 0.1, 0.025, -0.44), heel: 42, out: 0 }) + arm(o, s, { wrist: V(s * 0.27, 0.03, 0.43), pole: V(s * 0.9, 0.2, -0.5), flat: true })); }),
  kickback: go(3.2, (t) => { const o = {}, e = rep(t), b = mix(-12, 68, e), axis = V(0, -sin(b), cos(b)); hinge(o, 55, 0.07); return both(o, { axis }, (s, h) => { const c = o.chest.q, el = shoulderOf(o, s).add(V(s * 0.045, -0.275, -0.07).applyQuaternion(c)), at = el.add(V(-s * 0.031, -cos(b) * 0.323, -sin(b) * 0.323)); h.push(at); return feet(o, s) + grip(o, s, at, axis, V(s * 0.1, 0.6, -1)); }); }),
  revpushdown: go(3.2, (t) => { const o = {}, e = rep(t), a = mix(104, 12, e); body(o, V(0, 0.945, -0.05), 9, [0, 1, -4, -3]); const bar = curlAt(shoulderOf(o, 1).add(V(0, -0.272, 0.055)), a).setX(0); return both(o, { bar, lift: 0.38 * e }, (s) => feet(o, s) + grip(o, s, bar.clone().setX(s * 0.165), OUT(s), V(s * 0.25, -0.2, -1))); }),
  underrow: go(3.4, (t) => { const o = {}, e = rep(t), x = 0.21; hinge(o, 48, 0.07); const sh = shoulderOf(o, 1), z = sh.z - 0.01, low = V(0, sh.y - Math.sqrt(0.606 ** 2 - (x - sh.x) ** 2 - 0.0001), z), bar = low.lerp(from(o, 'chest', V(0, 1.09, 0.16)), e); return both(o, { bar }, (s) => feet(o, s) + grip(o, s, bar.clone().setX(s * x), OUT(s), V(s * 0.15, 0.5, -1))); }),
  underpd: go(3.8, (t) => { const o = {}, e = rep(t); hipsAt(o, 0.58, -0.05, mix(-3, -16, e), [0, -4 * e, 6 * e, mix(-4, 2, e)]); const bar = V(0, mix(1.69, 1.13, e), mix(0.05, 0.15, e)); return both(o, { bar, lift: 0.55 * e }, (s) => sitFeet(o, s, 0.36) + grip(o, s, bar.clone().setX(s * 0.2), OUT(s), V(s * 0.25, -1, 0.1), { lift: mix(0.045, 0, e) })); }),
  revcurl: go(3.4, (t) => { const o = {}, e = rep(t), a = mix(16, 118, e); stand(o); const bar = curlAt(shoulderOf(o, 1).add(V(0, -0.282, mix(0.03, 0.05, e))), a, -1).setX(0); return both(o, { bar }, (s) => feet(o, s) + grip(o, s, bar.clone().setX(s * 0.22), IN(s), V(s * 0.25, -0.25, -1))); }),
  inclinecurl: go(3.6, (t) => { const o = {}, e = rep(t), a = mix(4, 128, e); hipsAt(o, 0.52, 0.12, -48, [0, 0, 6, 4]); return both(o, {}, (s, h) => { const at = curlAt(shoulderOf(o, s).add(V(s * 0.085, -0.275, mix(-0.01, 0.03, e))), a); h.push(at); return leg(o, s, { at: V(s * 0.24, 0.085, 0.52), yaw: 14 }) + grip(o, s, at, OUT(s), V(s * 0.2, -0.3, -1)); }); }),
  dbrdl: go(4.2, (t) => { const o = {}, e = rep(t); body(o, V(0, mix(0.945, 0.905, e), -0.255 * e), 66 * e, [0, 0, -9 * e, -8 * e]); const sh = shoulderOf(o, 1), z = mix(0.13, 0.115, e), y = sh.y - Math.sqrt(0.606 ** 2 - 0.04 ** 2 - (z - sh.z) ** 2); return both(o, {}, (s, h) => { const at = V(s * 0.225, y, z); h.push(at); return feet(o, s, 0.12) + grip(o, s, at, IN(s), V(s * 0.4, 0, -1)); }); }),
  snowangel: go(4.6, (t) => { const o = {}, e = rep(t), f = mix(14, 158, e); prone(o, 0.55); return both(o, {}, (s) => { const sh = shoulderOf(o, s), d = V(s * sin(f), -0.12, cos(f)).normalize(); return proneLegs(o, s, 5) + arm(o, s, { wrist: sh.add(d.clone().multiplyScalar(0.53)), open: { D: d, F: V(-s * cos(f), 0, sin(f)) }, pole: V(0, 1, 0) }); }); }),
  wraise: go(3.6, (t) => { const o = {}, e = rep(t); prone(o, mix(0.35, 0.9, e)); return both(o, {}, (s) => { const sh = shoulderOf(o, s), at = V(s * mix(0.24, 0.43, e), mix(0.13, 0.25, e), sh.z + mix(0.5, 0.1, e)); return proneLegs(o, s, 5) + arm(o, s, { wrist: at, open: { D: V(0, 0, 1), F: IN(s) }, pole: V(s, 0.15, -0.6) }); }); }),
  sumosquat: go(3.8, (t) => { const o = {}, e = rep(t); body(o, V(0, mix(0.905, 0.54, e), mix(0, -0.13, e)), mix(1, 18, e), [mix(0, 2, e), 0, mix(0, -8, e), mix(0, -7, e)]); return both(o, {}, (s) => leg(o, s, { ball: V(s * 0.36, 0.025, 0.09), yaw: 40, out: 0.1 }) + arm(o, s, swing(s, mix(5, 84, e), mix(0.16, 0.02, e), 0.53))); }),
  bwcalf: go(2.6, (t) => { const o = {}, e = rep(t), heel = mix(0, 38, e), rise = HEADS.footL.clone().sub(HEADS.toeL).applyQuaternion(rx(heel)).y - 0.06; body(o, V(0, 0.947 + rise, 0.03 * e), 1, [0, 0, 0, 0]); return both(o, {}, (s) => leg(o, s, { ball: V(s * 0.1, 0.025, 0.1), heel, yaw: 5 }) + arm(o, s, swing(s, 4, 0.17, 0.535))); }),
  singlebridge: go(3.2, (t) => { const o = {}, e = rep(t), a = mix(-90, -117, e), sp = [6 * e, 10 * e, 14 * e, 0]; body(o, V(0, 0, 0), a, sp); const p = from(o, 'chest', V(0, 1.4, -0.115)); body(o, V(0, 0.012 - p.y, -0.44 - p.z), a, sp); return both(o, {}, (s) => (s > 0 ? leg(o, s, { at: V(0.12, 0.085, 0.36), yaw: 3, pole: V(0.08, 1, 0.3) }) : straight(o, s, mix(30, 32, e))) + arm(o, s, { wrist: V(s * 0.31, 0.032, 0.035), flat: true, pole: V(s, 0.1, 0) })); }),
  donkeykick: go(5.6, (t) => { const o = {}, [side, e] = turns(t); fours(o); return both(o, {}, (s) => { const h = thighAt(o, s), l = s === side ? e : 0, sh = shoulderOf(o, s), at = V(s * 0.1, 0.075, h.z - 0.425).lerp(h.clone().add(V(0, 0.4, -0.42)), l).add(V(0, 0, -0.14 * Math.sin(Math.PI * l)));
    return leg(o, s, { at, heel: mix(152, 200, l), toe: mix(152, 200, l), pole: V(0, -1, mix(0.3, -1, l)) }) + arm(o, s, { wrist: V(s * 0.185, 0.03, sh.z), flat: true, pole: V(s * 0.6, -0.1, -1) }); }); }),
  deadbug: go(6, (t) => { const o = {}, [side, e] = turns(t); onFloor(o); return both(o, {}, (s) => { const l = s === -side ? e : 0, b = s === side ? 78 * e : 0, h = thighAt(o, s), d = V(0, cos(b), -sin(b)), at = h.clone().add(V(0, THIGH * 0.998, SHIN * 0.998)).lerp(h.clone().add(V(0, 0.09, 0.832)), l);
    return leg(o, s, { at, heel: -65, toe: -65, pole: V(s * 0.05, 1, -0.1) }) + arm(o, s, { wrist: shoulderOf(o, s).add(d.clone().multiplyScalar(0.54)), open: { D: d, F: V(0, -sin(b), -cos(b)) }, pole: V(s * 0.6, -sin(b), -cos(b) * 0.2 + 0.4) }); }); }),
  revcrunch: go(3.2, (t) => { const o = {}, e = rep(t), a = -90 - 38 * e, sp = [20 * e, 18 * e, 0, 0]; body(o, V(0, 0, 0), a, sp); const p = from(o, 'chest', V(0, 1.4, 0)); body(o, V(0, 0.136 - p.y, -0.44 - p.z), a, sp); return both(o, {}, (s) => { const f = mix(88, 134, e), k = mix(-6, 34, e); return leg(o, s, { at: thighAt(o, s).add(V(0, sin(f), cos(f)).multiplyScalar(THIGH * 0.998)).add(V(0, sin(k), cos(k)).multiplyScalar(SHIN * 0.998)), heel: -65 - k, toe: -65 - k, pole: V(0, 1, -0.4) }) + handsDown(o, s); }); }),
  flutter: go(1.3, (t) => { const o = {}; onFloor(o, [0, 4, 8, 6]); return both(o, {}, (s) => straight(o, s, 15 + s * 9 * Math.sin(t * 2 * Math.PI)) + handsDown(o, s)); }),
};

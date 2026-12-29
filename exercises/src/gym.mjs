// Gym exercises. Each pose gives the joints and, in `gear`, where the moving parts of the equipment are.
import { arm, body, ease, from, HEADS, leg, mix, rx, V } from './moves.mjs';
export const SIDES = [1, -1], X = V(1, 0, 0);
export const rep = (t) => ease(0.04, 0.46, t) - ease(0.54, 0.96, t);
export const THIGH = HEADS.thighL.distanceTo(HEADS.shinL), SHIN = HEADS.shinL.distanceTo(HEADS.footL);
/** Sits or lies with the hips at a place. */
export const hipsAt = (o, y, z, a, spine = [0, 0, 0, 0]) => body(o, V(0, 0.03, 0).applyQuaternion(rx(a)).add(V(0, y, z)), a, spine);
export const shoulderOf = (o, s) => from(o, 'chest', HEADS[s > 0 ? 'upperArmL' : 'upperArmR']);
export const worst = (f) => Math.max(...SIDES.map(f));
export const sitFeet = (o, s, z, x = 0.17) => leg(o, s, { at: V(s * x, 0.085, z), yaw: 8 });

/** The lower leg turns around the knee of someone sitting; 0 hangs, 90 points forward. */
const sittingShin = (o, s, y, z, angle) => { const a = (angle * Math.PI) / 180; return leg(o, s, { at: V(s * 0.13, y - Math.cos(a) * SHIN, z + THIGH * 0.995 + Math.sin(a) * SHIN), heel: -angle, toe: -angle, pole: V(0, 1, 0.35) }); };

export const PRESS = { u: V(0, Math.SQRT1_2, Math.SQRT1_2), w: V(0, Math.SQRT1_2, -Math.SQRT1_2), hip: V(0, 0.44, -0.12) };

export const GYM = {
  bench: { seconds: 4, main: ['chest'], also: ['triceps', 'shoulders'], pose(t) {
    const o = {}, e = rep(t); body(o, V(0, 0.575, 0.3), -90, [0, 0, 0, 0]);
    const bar = V(0, mix(1.155, 0.71, e), mix(-0.17, -0.06, e));
    return { o, miss: worst((s) => leg(o, s, { at: V(s * 0.24, 0.085, 0.66), yaw: 14 }) + arm(o, s, { grip: { at: V(s * 0.35, bar.y, bar.z), thumb: V(-s, 0, 0) }, pole: V(s * 0.7, -0.8, 0.55) })), gear: { bar } };
  } },
  deadlift: { seconds: 4.4, main: ['glutes', 'hams', 'lowback'], also: ['quads', 'traps', 'forearms', 'core'], pose(t) {
    const o = {}, e = rep(t), a = 62 * e ** 0.8, bar = V(0, mix(0.822, 0.226, e), mix(0.112, 0.085, ease(0, 0.6, e)));
    const spine = [mix(0, 2, e), mix(0, 2, e), mix(0, -10, e), mix(0, -8, e)], out = 0.265;
    body(o, V(0, 0, 0), a, spine); const sh = shoulderOf(o, 1), dz = mix(-0.128, 0.035, ease(0, 0.75, e)), dy = Math.sqrt(0.606 ** 2 - (out - sh.x) ** 2 - dz ** 2);
    body(o, V(0, bar.y + dy - sh.y, bar.z + dz - sh.z), a, spine);
    return { o, miss: worst((s) => leg(o, s, { ball: V(s * 0.125, 0.025, 0.1), yaw: 8, out: 0.1 }) + arm(o, s, { grip: { at: V(s * out, bar.y, bar.z), thumb: V(-s, 0, 0) }, pole: V(s * 0.4, 0, -1) })), gear: { bar } };
  } },
  press: { seconds: 3.8, main: ['shoulders'], also: ['triceps'], pose(t) {
    const o = {}, e = rep(t), g = []; hipsAt(o, 0.56, -0.05, -8, [2, 2, 2, 2]);
    const miss = worst((s) => { const sh = shoulderOf(o, s), at = V(s * mix(0.4, 0.215, e), sh.y + mix(0.15, 0.625, e), sh.z + mix(0.05, 0.03, e)); g.push(at); return sitFeet(o, s, 0.38, 0.2) + arm(o, s, { grip: { at, thumb: V(-s, 0, 0) }, pole: V(s, -0.55, 0.35), lift: mix(0, 0.03, e) }); });
    return { o, miss, gear: { hands: g } };
  } },
  curl: { seconds: 3.4, main: ['biceps'], also: ['forearms'], pose(t) {
    const o = {}, e = rep(t), a = (mix(14, 132, e) * Math.PI) / 180, g = []; body(o, V(0, 0.95, 0), 0, [0, 0, 0, 0]);
    const miss = worst((s) => { const at = shoulderOf(o, s).add(V(s * 0.06, -0.282, mix(0, 0.03, e))).add(V(0, -Math.cos(a), Math.sin(a)).multiplyScalar(0.323)).add(V(0, Math.sin(a), Math.cos(a)).multiplyScalar(0.031)); g.push(at);
      return leg(o, s, { ball: V(s * 0.13, 0.025, 0.1), yaw: 9 }) + arm(o, s, { grip: { at, thumb: V(s, 0, 0) }, pole: V(s * 0.12, -0.25, -1) }); });
    return { o, miss, gear: { hands: g } };
  } },
  pullup: { seconds: 4, main: ['back'], also: ['biceps', 'traps'], pose(t) {
    const o = {}, e = rep(t), y = 2.3, z = mix(-0.03, -0.17, e); body(o, V(0, mix(1.196, 1.655, e), z), mix(-2, -6, e), [0, mix(0, -5, e), mix(0, 2, e), mix(-4, -8, e)]);
    return { o, miss: worst((s) => { const hip = from(o, 'pelvis', HEADS[s > 0 ? 'thighL' : 'thighR']); return leg(o, s, { at: hip.add(V(s * 0.01, -0.72, -0.24)), heel: 62, toe: 62, pole: V(s * 0.1, 0, 1) }) + arm(o, s, { grip: { at: V(s * 0.32, y, 0), thumb: V(-s, 0, 0) }, pole: V(s * 0.9, -1, 0.1), lift: mix(0.045, 0, e) }); }) };
  } },
  plank: { seconds: 4, main: ['core'], also: ['shoulders', 'glutes'], pose(t) {
    const o = {}, z0 = -0.72, up = 8.6 + 0.35 * Math.sin(t * 2 * Math.PI), heel = 78, ankle = HEADS.footL.clone().sub(HEADS.toeL).applyQuaternion(rx(heel)).add(V(0, 0.025, z0)), a = 90 - up;
    body(o, V(0, ankle.y, ankle.z).add(V(0, 0.868, 0.018).applyQuaternion(rx(a))), a, [0, 0, -4, -6]);
    return { o, miss: worst((s) => leg(o, s, { ball: V(s * 0.09, 0.025, z0), heel, out: 0 }) + arm(o, s, { wrist: V(s * 0.17, 0.04, z0 + 1.6), open: { D: V(0, 0, 1), F: V(0, 1, 0) }, pole: V(s * 0.12, -1, -0.5) })) };
  } },
  pulldown: { seconds: 3.8, main: ['back'], also: ['biceps', 'traps', 'shoulders'], pose(t) {
    const o = {}, e = rep(t); hipsAt(o, 0.58, -0.05, mix(-3, -17, e), [0, mix(0, -4, e), mix(0, 6, e), mix(-4, 2, e)]);
    const bar = V(0, mix(1.684, 1.115, e), mix(0.05, 0.135, e));
    return { o, miss: worst((s) => sitFeet(o, s, 0.36) + arm(o, s, { grip: { at: V(s * 0.38, bar.y, bar.z), thumb: V(-s, 0, 0) }, pole: V(s * 0.75, -1, -0.15), lift: mix(0.045, 0, e) })), gear: { bar, lift: mix(0, 0.55, e) } };
  } },
  row: { seconds: 3.6, main: ['back'], also: ['biceps'], pose(t) {
    const o = {}, e = rep(t); hipsAt(o, 0.5, -0.2, mix(9, -5, e), [mix(3, 0, e), mix(5, -3, e), mix(-6, 2, e), mix(-6, 0, e)]);
    const handle = V(0, mix(0.86, 0.745, e), mix(0.47, 0.0, e));
    return { o, miss: worst((s) => leg(o, s, { at: V(s * 0.15, 0.4, 0.6), heel: -72, toe: -72, pole: V(s * 0.2, 1, 0.1) }) + arm(o, s, { grip: { at: handle.clone().add(V(s * 0.055, 0, 0)), thumb: V(0, 1, 0) }, pole: V(s * 0.3, -0.7, -1) })), gear: { handle, lift: mix(0, 0.47, e) } };
  } },
  legpress: { seconds: 4, main: ['quads', 'glutes'], also: [], pose(t) {
    const o = {}, e = rep(t), { u, w, hip } = PRESS, far = mix(0.83, 0.52, e); hipsAt(o, hip.y, hip.z, -45, [0, 0, 6, 6]);
    const miss = worst((s) => leg(o, s, { at: hip.clone().addScaledVector(u, far).addScaledVector(w, 0.09).add(V(s * 0.15, 0, 0)), heel: -135, toe: -135, pole: w.clone().add(V(s * 0.3, 0, 0)) }) + arm(o, s, { grip: { at: hip.clone().addScaledVector(u, 0.02).addScaledVector(w, 0.0).add(V(s * 0.3, 0, 0)), thumb: u }, pole: V(s * 0.6, -0.6, -1) }));
    return { o, miss, gear: { far } };
  } },
  extension: { seconds: 3.4, main: ['quads'], also: [], pose(t) {
    const o = {}, e = rep(t), y = 0.64, z = -0.12, angle = mix(-6, 82, e); hipsAt(o, y, z, -14, [2, 2, 4, 4]);
    return { o, miss: worst((s) => sittingShin(o, s, y, z, angle) + arm(o, s, { grip: { at: V(s * 0.285, y - 0.03, z + 0.1), thumb: V(0, 0, 1) }, pole: V(s * 0.3, 0, -1) })), gear: { angle, y, z, lift: mix(0, 0.4, e) } };
  } },
  legcurl: { seconds: 3.4, main: ['hams'], also: ['calves'], pose(t) {
    const o = {}, e = rep(t), y = 0.64, z = -0.12, angle = mix(74, -22, e); hipsAt(o, y, z, -14, [2, 2, 4, 4]);
    return { o, miss: worst((s) => sittingShin(o, s, y, z, angle) + arm(o, s, { grip: { at: V(s * 0.285, y - 0.03, z + 0.1), thumb: V(0, 0, 1) }, pole: V(s * 0.3, 0, -1) })), gear: { angle, y, z, lift: mix(0, 0.4, e) } };
  } },
  pecdeck: { seconds: 3.8, main: ['chest'], also: ['shoulders'], pose(t) {
    const o = {}, e = rep(t), a = (mix(4, 80, e) * Math.PI) / 180, g = []; hipsAt(o, 0.56, -0.05, -6, [1, 1, 2, 2]);
    const miss = worst((s) => { const sh = shoulderOf(o, s), at = V(s * (mix(sh.x * s, 0.0, e) + Math.cos(a) * 0.575), sh.y - 0.03, sh.z + Math.sin(a) * 0.575); at.x = s * Math.max(0.06, at.x * s); g.push(at); return sitFeet(o, s, 0.38, 0.2) + arm(o, s, { grip: { at, thumb: V(0, 1, 0) }, pole: V(s * 0.6, -0.5, -0.7) }); });
    return { o, miss, gear: { hands: g, lift: mix(0, 0.4, e) } };
  } },
  pushdown: { seconds: 3.2, main: ['triceps'], also: [], pose(t) {
    const o = {}, e = rep(t), a = (mix(104, 12, e) * Math.PI) / 180; body(o, V(0, 0.945, -0.05), 9, [0, 1, -4, -3]);
    const sh = shoulderOf(o, 1), bar = V(0, sh.y - 0.272 - Math.cos(a) * 0.323 - Math.sin(a) * 0.031, sh.z + 0.055 + Math.sin(a) * 0.323 - Math.cos(a) * 0.031);
    return { o, miss: worst((s) => leg(o, s, { ball: V(s * 0.13, 0.025, 0.1), yaw: 8 }) + arm(o, s, { grip: { at: V(s * 0.165, bar.y, bar.z), thumb: V(-s, 0, 0) }, pole: V(s * 0.25, -0.2, -1) })), gear: { bar, lift: mix(0, 0.38, e) } };
  } },
};

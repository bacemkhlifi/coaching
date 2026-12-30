// The equipment, drawn from tubes, pads and plates. Each builder returns a function that moves the moving parts.
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PRESS } from './gym.mjs';
import { HEADS, rx, V } from './moves.mjs';
const paint = (color, roughness, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
const M = { frame: paint('#6d727b', 0.5, 0.3), pad: paint('#17191c', 0.72), rubber: paint('#1d1f23', 0.85), chrome: paint('#c9ced6', 0.28, 0.85), cable: paint('#101113', 0.6), stack: paint('#4a4e56', 0.5, 0.45) };
const ROD = new CylinderGeometry(1, 1, 1, 20), UP = new Vector3(0, 1, 0);
const p = (v) => (v.isVector3 ? v : V(...v));

function kit(scene) {
  const add = (m, to = scene) => { m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const span = (m, a, b) => { a = p(a); b = p(b); const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.divideScalar(l)); m.scale.y = l; return m; };
  const tube = (a, b, r = 0.028, mat = M.frame, to) => { const m = add(new Mesh(ROD, mat), to); m.scale.set(r, 1, r); return span(m, a, b); };
  const box = (size, at, mat = M.frame, pitch = 0, to) => { const m = add(new Mesh(new RoundedBoxGeometry(...size, 3, Math.min(0.03, Math.min(...size) * 0.35)), mat), to); m.position.copy(p(at)); m.quaternion.copy(rx(pitch)); return m; };
  const across = (y, z, half, r, mat, to) => tube([-half, y, z], [half, y, z], r, mat, to);
  /** A pad behind someone whose back leans by `a`. */
  const back = (y, z, a, long = 0.66, wide = 0.3) => box([wide, long, 0.07], V(0, 0.06 + long / 2, -0.163).applyQuaternion(rx(a)).add(V(0, y, z)), M.pad, a);
  const seat = (y, z0, z1, wide = 0.36) => { box([wide, 0.07, z1 - z0], [0, y - 0.035, (z0 + z1) / 2], M.pad); };
  const barbell = () => { const g = new Group(); scene.add(g); across(0, 0, 0.62, 0.014, M.chrome, g); for (const s of [1, -1]) { tube([s * 0.62, 0, 0], [s * 0.96, 0, 0], 0.024, M.chrome, g); tube([s * 0.66, 0, 0], [s * 0.705, 0, 0], 0.225, M.rubber, g); tube([s * 0.655, 0, 0], [s * 0.71, 0, 0], 0.07, M.stack, g); tube([s * 0.71, 0, 0], [s * 0.745, 0, 0], 0.16, M.rubber, g); } return g; };
  const plain = (half = 0.6, big = false) => { const g = new Group(); scene.add(g); across(0, 0, half, 0.0145, M.chrome, g); if (big) for (const s of [1, -1]) { tube([s * (half - 0.17), 0, 0], [s * (half - 0.13), 0, 0], 0.13, M.rubber, g); tube([s * (half - 0.125), 0, 0], [s * (half - 0.09), 0, 0], 0.09, M.rubber, g); } return g; };
  const dumbbell = () => { const g = new Group(); scene.add(g); across(0, 0, 0.13, 0.0145, M.chrome, g); for (const s of [1, -1]) { tube([s * 0.062, 0, 0], [s * 0.098, 0, 0], 0.056, M.rubber, g); tube([s * 0.098, 0, 0], [s * 0.128, 0, 0], 0.044, M.rubber, g); } return g; };
  /** The column of weights: a few plates rise with the cable. */
  const stack = (x, z, height = 2.1) => {
    for (const s of [1, -1]) { box([0.05, height, 0.07], [x + s * 0.17, height / 2, z], M.frame); tube([x + s * 0.09, 0.05, z], [x + s * 0.09, height - 0.05, z], 0.009, M.chrome); }
    box([0.39, 0.06, 0.09], [x, height - 0.03, z]); box([0.46, 0.05, 0.34], [x, 0.025, z]);
    for (let i = 0; i < 9; i++) box([0.27, 0.043, 0.11], [x, 0.09 + i * 0.047, z], M.stack);
    const g = new Group(); scene.add(g); for (let i = 9; i < 14; i++) box([0.27, 0.043, 0.11], [x, 0.09 + i * 0.047, z], M.stack, 0, g);
    const c = tube([x, 0.75, z], [x, height, z], 0.005, M.cable); return (lift) => { g.position.y = lift; span(c, [x, 0.74 + lift, z], [x, height - 0.04, z]); };
  };
  const wheel = (y, z, r = 0.05) => across(y, z, 0.016, r, M.rubber);
  const slack = (r = 0.005, mat = M.cable, to) => tube([0, 0, 0], [0, 1, 0], r, mat, to);
  return { slack, tube, box, across, back, seat, barbell, plain, dumbbell, stack, wheel, span };
}

/** The leg machine: seat, two arms turning at the knees, and a roller in front of or behind the ankles. */
function legMachine(k, behind) {
  const y = 0.64, z = -0.12, thigh = HEADS.thighL.distanceTo(HEADS.shinL), shin = HEADS.shinL.distanceTo(HEADS.footL), knee = V(0, y, z + thigh);
  k.seat(y - 0.1, -0.3, 0.2, 0.4); k.back(y, z, -14); k.box([0.09, y - 0.17, 0.09], [0, (y - 0.17) / 2, -0.05]); k.box([0.5, 0.05, 0.08], [0, 0.025, 0.2]); k.box([0.5, 0.05, 0.08], [0, 0.025, -0.52]); k.box([0.08, 0.05, 0.8], [0, 0.03, -0.16]); k.tube([0, y - 0.15, -0.1], [0, 0.8, -0.42], 0.03); k.tube([0, 0.04, -0.5], [0, 0.8, -0.42], 0.03);
  for (const s of [1, -1]) { k.tube([s * 0.285, y - 0.03, -0.1], [s * 0.285, y - 0.03, 0.06], 0.015, M.rubber); k.tube([s * 0.285, y - 0.03, -0.1], [s * 0.285, y - 0.16, -0.12], 0.014); k.tube([s * 0.285, y - 0.16, -0.12], [0, y - 0.16, -0.12], 0.016); }
  k.tube([0.05, y - 0.16, 0.1], [0.27, y, knee.z], 0.022); k.across(y, knee.z, 0.02, 0.02); k.tube([0.25, y, knee.z], [0.33, y, knee.z], 0.055, M.stack);
  if (behind) { k.across(y + 0.155, 0.2, 0.2, 0.052, M.pad); k.tube([0.27, y, knee.z], [0.27, y + 0.155, 0.2], 0.014); k.across(y + 0.155, 0.2, 0.27, 0.012); }
  const arm = k.tube([0, 0, 0], [0, 1, 0], 0.02), axle = k.tube([0, 0, 0], [0, 1, 0], 0.013), roller = k.tube([0, 0, 0], [0, 1, 0], 0.05, M.pad), lift = k.stack(0.62, -0.25, 1.5);
  k.box([0.62, 0.05, 0.07], [0.31, 0.03, -0.25]);
  return ({ gear }) => { const a = (gear.angle * Math.PI) / 180, d = V(0, -Math.cos(a), Math.sin(a)), f = V(0, Math.sin(a), Math.cos(a)), c = knee.clone().addScaledVector(d, shin * 0.86).addScaledVector(f, behind ? -0.1 : 0.092), x = (v) => c.clone().add(V(v, 0, 0));
    k.span(arm, knee.clone().add(V(0.29, 0, 0)), x(0.29)); k.span(axle, x(-0.2), x(0.3)); k.span(roller, x(-0.2), x(0.24)); lift(gear.lift); };
}

const BUILD = {
  bench(k) {
    k.seat(0.45, -0.72, 0.42, 0.29); for (const z of [-0.58, 0.3]) { k.box([0.07, 0.36, 0.07], [0, 0.2, z]); k.box([0.46, 0.05, 0.07], [0, 0.025, z]); } k.box([0.07, 0.05, 0.9], [0, 0.36, -0.14]);
    for (const s of [1, -1]) { k.box([0.06, 1.16, 0.06], [s * 0.53, 0.58, -0.36]); k.box([0.06, 0.05, 0.6], [s * 0.53, 0.025, -0.36]); k.box([0.05, 0.03, 0.12], [s * 0.53, 1.02, -0.29], M.stack); k.box([0.05, 0.07, 0.025], [s * 0.53, 1.05, -0.24], M.stack); } k.box([1.06, 0.05, 0.05], [0, 0.3, -0.36]);
    const b = k.barbell(); return ({ gear }) => b.position.copy(gear.bar);
  },
  deadlift(k) { const b = k.barbell(); return ({ gear }) => b.position.copy(gear.bar); },
  press(k) { k.seat(0.46, -0.24, 0.2); k.back(0.56, -0.05, -8, 0.62); k.box([0.09, 0.38, 0.09], [0, 0.2, -0.04]); k.tube([0, 0.38, -0.1], [0, 0.95, -0.33], 0.028); k.tube([0, 0.04, -0.45], [0, 0.8, -0.3], 0.028); for (const z of [0.12, -0.46]) k.box([0.5, 0.05, 0.07], [0, 0.025, z]); k.box([0.07, 0.05, 0.6], [0, 0.03, -0.17]); const d = [k.dumbbell(), k.dumbbell()]; return ({ gear }) => d.forEach((g, i) => g.position.copy(gear.hands[i])); },
  curl(k) { const d = [k.dumbbell(), k.dumbbell()]; return ({ gear }) => d.forEach((g, i) => g.position.copy(gear.hands[i])); },
  pullup(k) { k.across(2.3, 0, 0.62, 0.0155, M.chrome); for (const s of [1, -1]) { k.box([0.07, 2.36, 0.07], [s * 0.64, 1.18, 0]); k.box([0.07, 0.05, 0.9], [s * 0.64, 0.025, 0]); k.tube([s * 0.64, 0.05, -0.4], [s * 0.64, 0.5, -0.02], 0.02); k.tube([s * 0.64, 0.05, 0.4], [s * 0.64, 0.5, 0.02], 0.02); } k.box([1.28, 0.05, 0.06], [0, 0.03, -0.42]); return () => {}; },
  plank(k) { k.box([0.66, 0.012, 1.95], [0, -0.003, 0.05], M.rubber); return () => {}; },
  pulldown(k) {
    k.seat(0.48, -0.24, 0.16); k.box([0.09, 0.4, 0.09], [0, 0.21, 0.0]); k.box([0.08, 0.05, 1.05], [0, 0.03, 0.3]); k.box([0.5, 0.05, 0.07], [0, 0.025, -0.2]); k.box([0.08, 0.74, 0.08], [0, 0.39, 0.52]); k.across(0.735, 0.2, 0.25, 0.052, M.pad); k.across(0.735, 0.2, 0.28, 0.012); k.tube([0, 0.735, 0.2], [0, 0.735, 0.52], 0.02);
    const lift = k.stack(0, 0.85, 2.2), top = 2.27; k.box([0.07, 0.07, 0.95], [0, top, 0.46]); k.wheel(top - 0.06, 0.09); k.wheel(top - 0.06, 0.8);
    const bar = [k.tube([0, 0, 0], [0, 1, 0], 0.0145, M.chrome), k.tube([0, 0, 0], [0, 1, 0], 0.0145, M.chrome), k.tube([0, 0, 0], [0, 1, 0], 0.0145, M.chrome)], c = k.tube([0, 0, 0], [0, 1, 0], 0.005, M.cable);
    return ({ gear: { bar: b, lift: l, short } }) => { bar.forEach((m) => { m.visible = !short; }); const x = (v, y = 0) => b.clone().add(V(v, y, 0)); k.span(bar[0], x(-0.46), x(0.46)); k.span(bar[1], x(0.455), x(0.6, -0.07)); k.span(bar[2], x(-0.455), x(-0.6, -0.07)); k.span(c, x(0), [0, top - 0.06, 0.09]); lift(l); };
  },
  row(k) {
    k.seat(0.4, -0.45, 0.18, 0.32); for (const z of [-0.36, 0.08]) { k.box([0.07, 0.32, 0.07], [0, 0.18, z]); } k.box([0.46, 0.05, 0.07], [0, 0.025, -0.36]); k.box([0.08, 0.06, 1.7], [0, 0.05, 0.42]);
    for (const s of [1, -1]) k.box([0.17, 0.32, 0.025], [s * 0.15, 0.42, 0.71], M.stack, 18); k.box([0.4, 0.05, 0.05], [0, 0.4, 0.755]); k.tube([0, 0.08, 0.76], [0, 0.4, 0.76], 0.03);
    const lift = k.stack(0, 1.2, 1.75); k.wheel(0.72, 1.1); k.box([0.05, 0.05, 0.12], [0, 0.72, 1.15]); k.box([0.34, 0.05, 0.05], [0, 0.72, 1.2]);
    const h = new Group(), c = k.tube([0, 0, 0], [0, 1, 0], 0.005, M.cable); k.scene.add(h); for (const s of [1, -1]) { k.tube([s * 0.055, -0.062, 0], [s * 0.055, 0.062, 0], 0.015, M.rubber, h); for (const y of [1, -1]) k.tube([s * 0.055, y * 0.062, 0], [0, 0, 0.17], 0.008, M.chrome, h); }
    return ({ gear: { handle, lift: l } }) => { h.position.copy(handle); k.span(c, handle.clone().add(V(0, 0, 0.17)), [0, 0.72, 1.06]); lift(l); };
  },
  legpress(k) {
    const { u, w, hip } = PRESS, at = (a, b, x = 0) => hip.clone().addScaledVector(u, a).addScaledVector(w, b).add(V(x, 0, 0));
    k.box([0.34, 0.8, 0.08], at(-0.17, 0.42), M.pad, -45); k.box([0.36, 0.08, 0.36], at(0.0, -0.17), M.pad, -45);
    k.tube(at(-0.21, 0.6), [0, 0.04, -0.72], 0.032); k.tube(at(-0.2, 0.1), [0, 0.04, -0.3], 0.032);
    for (const s of [1, -1]) { k.tube(at(-0.12, -0.24, s * 0.33), at(1.36, -0.24, s * 0.33), 0.026, M.chrome); k.tube(at(1.36, -0.24, s * 0.33), [s * 0.33, 0.03, 1.02], 0.032); k.box([0.07, 0.05, 1.95], [s * 0.33, 0.025, 0.12]); k.tube(at(-0.05, 0, s * 0.3), at(0.1, 0, s * 0.3), 0.015, M.rubber); k.tube(at(-0.05, 0, s * 0.3), at(-0.05, -0.2, s * 0.3), 0.014); k.tube(at(-0.05, -0.2, s * 0.3), at(-0.05, -0.2), 0.016); }
    k.box([0.66, 0.05, 0.07], [0, 0.025, -0.8]); k.box([0.66, 0.05, 0.07], [0, 0.025, 1.05]); k.across(at(1.36, -0.24).y, at(1.36, -0.24).z, 0.33, 0.026);
    const sled = new Group(); k.scene.add(sled); sled.quaternion.copy(rx(-45)); // y along the back, z along the push
    k.box([0.58, 0.46, 0.035], [0, 0.07, 0.105], M.stack, 0, sled); k.box([0.6, 0.06, 0.32], [0, -0.17, 0.26], M.frame, 0, sled); for (const s of [1, -1]) { k.box([0.05, 0.3, 0.05], [s * 0.2, -0.02, 0.15], M.frame, 0, sled); k.box([0.09, 0.09, 0.3], [s * 0.33, -0.24, 0.26], M.frame, 0, sled); k.tube([s * 0.3, -0.12, 0.28], [s * 0.6, -0.12, 0.28], 0.022, M.chrome, sled); for (const [a, b, r] of [[0.39, 0.435, 0.2], [0.44, 0.485, 0.2], [0.49, 0.525, 0.15]]) k.tube([s * a, -0.12, 0.28], [s * b, -0.12, 0.28], r, M.rubber, sled); }
    return ({ gear }) => sled.position.copy(at(gear.far, 0));
  },
  extension: (k) => legMachine(k, false), legcurl: (k) => legMachine(k, true),
  pecdeck(k) {
    k.seat(0.46, -0.24, 0.2); k.back(0.56, -0.05, -6, 0.72); k.box([0.09, 0.4, 0.09], [0, 0.2, -0.02]); k.box([0.08, 0.05, 0.95], [0, 0.03, -0.2]); k.box([0.5, 0.05, 0.07], [0, 0.025, 0.2]); k.box([0.08, 1.84, 0.08], [0, 0.92, -0.42]); k.box([0.5, 0.07, 0.07], [0, 1.8, -0.36]); const lift = k.stack(0, -0.72, 1.95);
    const arms = [1, -1].map((s) => { k.tube([s * 0.2, 1.8, -0.36], [s * 0.2, 1.8, -0.09], 0.028); k.tube([s * 0.2, 1.72, -0.09], [s * 0.2, 1.84, -0.09], 0.045, M.stack); return { s, top: k.tube([0, 0, 0], [0, 1, 0], 0.024), down: k.tube([0, 0, 0], [0, 1, 0], 0.02), grip: k.tube([0, 0, 0], [0, 1, 0], 0.0155, M.rubber) }; });
    return ({ gear }) => { arms.forEach((a, i) => { const g = gear.hands[i], pivot = V(a.s * 0.2, 1.75, -0.09), out = V(g.x, 0, g.z).sub(V(pivot.x, 0, pivot.z)).normalize().multiplyScalar(0.075), j = g.clone().add(out), y = (v, n) => V(v.x, n, v.z); k.span(a.top, pivot, y(j, 1.75)); k.span(a.down, y(j, 1.76), y(j, g.y - 0.09)); k.span(a.grip, y(g, g.y - 0.08), y(g, g.y + 0.09)); }); lift(gear.lift); };
  },
  pushdown(k) {
    const lift = k.stack(0, 0.72, 2.15), c = k.tube([0, 0, 0], [0, 1, 0], 0.005, M.cable), top = 2.1; k.box([0.06, 0.06, 0.34], [0, top + 0.04, 0.55]); k.wheel(top - 0.02, 0.4); const b = k.tube([0, 0, 0], [0, 1, 0], 0.0145, M.chrome), hook = k.tube([0, 0, 0], [0, 1, 0], 0.011, M.chrome);
    return ({ gear }) => { const x = (v, y = 0) => gear.bar.clone().add(V(v, y, 0)), to = V(0, top - 0.04, 0.37), d = to.clone().sub(gear.bar).normalize().multiplyScalar(0.07).add(gear.bar); k.span(b, x(-0.25), x(0.25)); k.span(hook, gear.bar, d); k.span(c, d, to); lift(gear.lift); };
  },
};
const X = V(1, 0, 0);
/** Two dumbbells in the hands. */
const dumbbells = (k) => { const d = [k.dumbbell(), k.dumbbell()]; return ({ gear }) => d.forEach((g, i) => { g.position.copy(gear.hands[i]); if (gear.axis) g.quaternion.setFromUnitVectors(X, gear.axis.clone().normalize()); }); };
const carry = (g) => ({ gear }) => g.position.copy(gear.bar);
const chair = (k, a = -8, long = 0.62) => { k.seat(0.46, -0.24, 0.2); k.back(0.56, -0.05, a, long); k.box([0.09, 0.4, 0.09], [0, 0.2, -0.04]); k.box([0.5, 0.05, 0.07], [0, 0.025, 0.14]); k.box([0.5, 0.05, 0.07], [0, 0.025, -0.46]); k.box([0.07, 0.05, 0.62], [0, 0.03, -0.17]); k.tube([0, 0.05, -0.44], [0, 0.85, -0.29], 0.028); };
const flatBench = (k) => { k.seat(0.45, -0.72, 0.42, 0.29); for (const z of [-0.58, 0.3]) { k.box([0.07, 0.36, 0.07], [0, 0.2, z]); k.box([0.46, 0.05, 0.07], [0, 0.025, z]); } k.box([0.07, 0.05, 0.9], [0, 0.36, -0.14]); };
const rack = (k, z, high) => { for (const s of [1, -1]) { k.box([0.06, high + 0.14, 0.06], [s * 0.53, high / 2 + 0.07, z]); k.box([0.06, 0.05, 0.6], [s * 0.53, 0.025, z]); k.box([0.05, 0.03, 0.12], [s * 0.53, high, z + 0.07], M.stack); } k.box([1.06, 0.05, 0.05], [0, 0.3, z]); };
const slope = (k) => { hipBench(k, 0.52, 0.12, -48); };
const hipBench = (k, y, z, a) => { k.seat(y - 0.105, z - 0.14, z + 0.17, 0.3); k.back(y, z, a, 0.72, 0.29); k.box([0.08, y - 0.16, 0.08], [0, (y - 0.16) / 2, z]); k.box([0.46, 0.05, 0.07], [0, 0.025, z + 0.14]); k.box([0.46, 0.05, 0.07], [0, 0.025, z - 0.75]); k.box([0.07, 0.05, 0.92], [0, 0.03, z - 0.3]); k.tube([0, 0.05, z - 0.62], [0, y + 0.22, z - 0.45], 0.028); };
/** A cable column: weights at the back, a pulley at a height, a cable to whatever is pulled. */
const cable = (k, { z = 0.75, y = 2.08, dir = 1, reach = 0.32, x = 0 }) => { const lift = k.stack(x, z, 2.15), pz = z - dir * reach, c = k.slack(); k.box([0.05, 0.05, reach], [x, y + 0.05, z - (dir * reach) / 2]); k.tube([x - 0.016, y, pz], [x + 0.016, y, pz], 0.05, M.rubber); return { from: V(x, y, pz), pull(to, l) { k.span(c, to, V(x, y, pz)); lift(l); } }; };
const cableBar = (o, half = 0.25) => (k) => { const c = cable(k, o), b = k.plain(half); return ({ gear }) => { b.position.copy(gear.bar); c.pull(gear.bar, gear.lift); }; };
const rope = (o) => (k) => { const c = cable(k, o), r = [k.slack(0.012, M.rubber), k.slack(0.012, M.rubber)], end = [k.slack(0.02, M.rubber), k.slack(0.02, M.rubber)]; return ({ gear }) => { gear.hands.forEach((h, i) => { const d = h.clone().sub(gear.hub).normalize(); k.span(r[i], gear.hub, h.clone().addScaledVector(d, 0.06)); k.span(end[i], h.clone().addScaledVector(d, 0.055), h.clone().addScaledVector(d, 0.09)); }); c.pull(gear.hub, gear.lift); }; };
const matFloor = (long = 1.95, z = 0) => (k) => { k.box([0.66, 0.012, long], [0, -0.003, z], M.rubber); return () => {}; };
/** Levers from fixed pivots to handles lying across. */
const levers = (k, pivot, stackZ) => { const lift = k.stack(0, stackZ, 1.75), arms = [1, -1].map((s) => ({ s, rod: k.slack(0.024, M.frame), grip: k.slack(0.0155, M.rubber), end: k.slack(0.018, M.frame) })); return ({ gear }) => { arms.forEach(({ s, rod, grip, end }, i) => { const h = gear.hands[i], out = h.clone().add(V(s * 0.1, 0, 0)), p0 = V(s * pivot.x, pivot.y, pivot.z); k.span(grip, h.clone().add(V(-s * 0.07, 0, 0)), h.clone().add(V(s * 0.08, 0, 0))); k.span(end, h.clone().add(V(s * 0.075, 0, 0)), out); k.span(rod, p0, out); }); lift(gear.lift); }; };
const dipBars = (k) => { for (const s of [1, -1]) { k.tube([s * 0.28, 1.25, -0.42], [s * 0.28, 1.25, 0.3], 0.0165, M.chrome); for (const z of [-0.4, 0.28]) k.tube([s * 0.28, 1.25, z], [s * 0.36, 0.03, z], 0.026); k.box([0.07, 0.05, 1.0], [s * 0.36, 0.025, -0.06]); } k.box([0.76, 0.05, 0.06], [0, 0.03, -0.52]); return () => {}; };
const hipMachine = (inside) => (k) => { const y = 0.6, z = -0.1; k.seat(y - 0.105, -0.3, 0.12, 0.42); k.back(y, z, -14); k.box([0.1, y - 0.17, 0.1], [0, (y - 0.17) / 2, -0.05]); k.box([0.5, 0.05, 0.08], [0, 0.025, -0.5]); k.box([0.5, 0.05, 0.08], [0, 0.025, 0.25]); k.box([0.08, 0.05, 0.8], [0, 0.03, -0.12]); k.tube([0, 0.05, -0.48], [0, 0.85, -0.42], 0.03);
  for (const s of [1, -1]) { k.tube([s * 0.285, y - 0.03, -0.08], [s * 0.285, y - 0.03, 0.08], 0.015, M.rubber); k.tube([s * 0.285, y - 0.03, -0.08], [s * 0.285, y - 0.17, -0.1], 0.014); k.tube([s * 0.285, y - 0.17, -0.1], [0, y - 0.17, -0.1], 0.016); }
  const lift = k.stack(0, -0.78, 1.6), parts = [1, -1].map((s) => ({ s, pad: k.box([0.05, 0.17, 0.2], [0, 0, 0], M.pad), rod: k.slack(0.022, M.frame), post: k.slack(0.02, M.frame), rest: k.slack(0.018, M.frame) }));
  return ({ gear }) => { parts.forEach(({ s, pad, rod, post, rest }, i) => { const a = (gear.angle * Math.PI) / 180, n = V(s * Math.cos(a), 0, -Math.sin(a)), c = gear.knees[i].clone().addScaledVector(n, inside ? -0.088 : 0.088).add(V(0, 0, 0)), low = c.clone().setY(0.36), root = V(s * 0.07, 0.36, 0.0); pad.position.copy(c); pad.quaternion.setFromAxisAngle(V(0, 1, 0), s * a); k.span(post, c, low); k.span(rod, root, low); const foot = gear.knees[i].clone().addScaledVector(V(s * Math.sin(a), 0, Math.cos(a)), 0.12).setY(0.085); k.span(rest, foot.clone().addScaledVector(n, -0.08), foot.clone().addScaledVector(n, 0.08)); }); lift(gear.lift); }; };
Object.assign(BUILD, {
  bbcurl: (k) => carry(k.plain(0.62, true)), uprightrow: (k) => carry(k.plain(0.62, true)), hammer: dumbbells, lateral: dumbbells, frontraise: dumbbells, rearfly: dumbbells, shrug: dumbbells, dbrow: dumbbells, dblunge: dumbbells,
  ohp: (k) => carry(k.barbell()), bbrow: (k) => carry(k.barbell()), rdl: (k) => carry(k.barbell()), sumo: (k) => carry(k.barbell()),
  bbsquat: (k) => { rack(k, -0.75, 1.42); return carry(k.barbell()); },
  smith(k) { for (const s of [1, -1]) { k.box([0.08, 2.15, 0.08], [s * 0.6, 1.075, -0.22]); k.tube([s * 0.6, 0.06, -0.1], [s * 0.6, 2.12, -0.1], 0.015, M.chrome); for (const y of [0.06, 2.12]) k.box([0.07, 0.05, 0.18], [s * 0.6, y, -0.15]); k.box([0.08, 0.05, 1.1], [s * 0.6, 0.025, -0.1]); } k.box([1.2, 0.07, 0.07], [0, 2.14, -0.22]); k.box([1.2, 0.05, 0.06], [0, 0.03, -0.6]); return carry(k.barbell()); },
  cablecurl: cableBar({ z: 1.05, y: 0.14 }), straightarm: cableBar({ z: 1.12, y: 2.08 }, 0.3), ohext: cableBar({ z: -1.15, y: 0.14, dir: -1 }, 0.22), ropepd: rope({ z: 0.72 }), facepull: rope({ z: 1.4, y: 1.8 }),
  crossover(k) { const c = [1, -1].map((s) => cable(k, { x: s * 1.2, z: -0.35, y: 1.62, dir: -1, reach: 0.18 })), h = [1, -1].map(() => [k.slack(0.0155, M.rubber), k.slack(0.006, M.chrome), k.slack(0.006, M.chrome)]); k.box([2.4, 0.06, 0.07], [0, 2.14, -0.35]); return ({ gear }) => gear.hands.forEach((p0, i) => { const d = c[i].from.clone().sub(p0).normalize(), tip = p0.clone().addScaledVector(d, 0.13), a = p0.clone().add(V(0, 0.065, 0)), b = p0.clone().add(V(0, -0.065, 0)); k.span(h[i][0], a, b); k.span(h[i][1], a, tip); k.span(h[i][2], b, tip); c[i].pull(tip, gear.lift); }); },
  preacher(k) { k.seat(0.46, -0.32, 0.04, 0.32); k.box([0.09, 0.4, 0.09], [0, 0.2, -0.14]); k.box([0.52, 0.07, 0.36], [0, 0.78, 0.315], M.pad, 50); k.box([0.09, 0.72, 0.09], [0, 0.36, 0.33]); k.box([0.07, 0.05, 0.85], [0, 0.03, 0.05]); k.box([0.5, 0.05, 0.07], [0, 0.025, -0.36]); k.box([0.5, 0.05, 0.07], [0, 0.025, 0.46]); return carry(k.plain(0.5, true)); },
  goblet: (k) => { const g = k.dumbbell(); g.scale.setScalar(1.25); return ({ gear }) => { g.position.copy(gear.one); g.quaternion.setFromUnitVectors(X, gear.axis); }; },
  bulgarian(k) { k.box([0.9, 0.08, 0.3], [0, 0.39, -0.8], M.pad); for (const s of [1, -1]) { k.box([0.06, 0.35, 0.06], [s * 0.34, 0.175, -0.8]); k.box([0.06, 0.05, 0.42], [s * 0.34, 0.025, -0.8]); } return () => {}; },
  calf(k) { k.box([0.5, 0.08, 0.2], [0, 0.042, 0.14], M.stack); const lift = k.stack(0, 0.72, 2); k.box([0.6, 0.05, 0.07], [0, 0.025, 0.24]); k.box([0.08, 0.05, 0.6], [0, 0.03, 0.42]); const g = new Group(); k.scene.add(g); for (const s of [1, -1]) { k.box([0.11, 0.06, 0.26], [s * 0.15, 0.102, -0.01], M.pad, 0, g); k.tube([s * 0.15, 0.145, -0.1], [s * 0.15, 0.145, 0.62], 0.024, M.frame, g); k.tube([s * 0.215, -0.19, 0.3], [s * 0.215, -0.01, 0.3], 0.0155, M.rubber, g); k.tube([s * 0.215, -0.01, 0.3], [s * 0.15, 0.145, 0.3], 0.014, M.frame, g); } k.box([0.38, 0.06, 0.07], [0, 0.145, 0.62], M.frame, 0, g); return ({ o }) => { g.position.set(0, o.upperArmL.p.y, o.upperArmL.p.z); lift(Math.max(0, o.upperArmL.p.y - 1.44) * 2); }; },
  seatedcalf(k) { k.seat(0.465, -0.38, 0.06); k.box([0.09, 0.4, 0.09], [0, 0.2, -0.18]); k.box([0.07, 0.05, 1.0], [0, 0.03, 0.05]); k.box([0.5, 0.05, 0.07], [0, 0.025, -0.4]); k.box([0.5, 0.05, 0.07], [0, 0.025, 0.55]); k.box([0.42, 0.045, 0.14], [0, 0.072, 0.4], M.stack); k.box([0.07, 0.42, 0.07], [0, 0.22, 0.55]); const pad = k.slack(0.052, M.pad), rod = k.slack(0.022, M.frame), pin = k.slack(0.022, M.chrome), disc = k.slack(0.15, M.rubber), h = k.slack(0.0155, M.rubber), up = k.slack(0.014, M.frame);
    return ({ gear }) => { const c = gear.knee.clone().setX(0).add(V(0, 0.108, -0.03)), x = (v, y = 0, z = 0) => c.clone().add(V(v, y, z)); k.span(pad, x(-0.24), x(0.24)); k.span(rod, [0, 0.42, 0.56], x(0)); k.span(pin, x(-0.08, 0.0, 0.12), x(0.08, 0, 0.12)); k.span(disc, x(0.045, -0.03, 0.2), x(0.085, -0.03, 0.2)); k.span(h, [-0.19, 0.82, 0.2], [0.19, 0.82, 0.2]); k.span(up, x(0), [0, 0.82, 0.2]); }; },
  hipthrust(k) { k.box([1.0, 0.09, 0.32], [0, 0.4, -0.55], M.pad); for (const s of [1, -1]) { k.box([0.06, 0.35, 0.06], [s * 0.4, 0.175, -0.55]); k.box([0.06, 0.05, 0.42], [s * 0.4, 0.025, -0.55]); } const b = k.barbell(), foam = k.slack(0.042, M.pad); return ({ gear }) => { b.position.copy(gear.bar); k.span(foam, gear.bar.clone().add(V(-0.2, 0, 0)), gear.bar.clone().add(V(0.2, 0, 0))); }; },
  incline(k) { slope(k); rack(k, -0.72, 1.32); return carry(k.barbell()); }, inclinedb(k) { slope(k); return dumbbells(k); }, dbbench(k) { flatBench(k); return dumbbells(k); }, dbfly(k) { flatBench(k); return dumbbells(k); },
  closebench: (k) => BUILD.bench(k), skull(k) { flatBench(k); return carry(k.plain(0.55, true)); }, pullover(k) { flatBench(k); return carry(k.plain(0.5, true)); },
  chestpress(k) { chair(k, -8, 0.7); k.box([0.08, 1.75, 0.08], [0, 0.875, -0.46]); k.box([0.95, 0.07, 0.07], [0, 1.72, -0.4]); return levers(k, V(0.44, 1.7, -0.34), -0.75); },
  shoulderm(k) { chair(k, -6, 0.7); k.box([0.08, 1.2, 0.08], [0, 0.6, -0.5]); k.box([1.0, 0.07, 0.07], [0, 1.08, -0.52]); return levers(k, V(0.46, 1.08, -0.5), -0.78); },
  dips: dipBars, chinup: (k) => BUILD.pullup(k), hangknee: (k) => BUILD.pullup(k), hangleg: (k) => BUILD.pullup(k),
  benchdips(k) { k.box([1.0, 0.09, 0.32], [0, 0.405, -0.12], M.pad); for (const s of [1, -1]) { k.box([0.06, 0.36, 0.06], [s * 0.4, 0.18, -0.12]); k.box([0.06, 0.05, 0.42], [s * 0.4, 0.025, -0.12]); } return () => {}; },
  neutralpd(k) { const c = BUILD.pulldown(k), h = [k.slack(0.015, M.rubber), k.slack(0.015, M.rubber)], w = [0, 1, 2, 3].map(() => k.slack(0.008, M.chrome)); return (r) => { const top = r.gear.bar.clone().add(V(0, 0.13, 0)); c({ gear: { bar: top, lift: r.gear.lift, short: true } }); r.gear.hands.forEach((p0, i) => { const a = p0.clone().add(V(0, 0, 0.065)), b = p0.clone().add(V(0, 0, -0.065)); k.span(h[i], a, b); k.span(w[i * 2], a, top); k.span(w[i * 2 + 1], b, top); }); }; },
  revpec(k) { k.seat(0.46, -0.24, 0.12); k.box([0.09, 0.4, 0.09], [0, 0.2, -0.05]); k.box([0.28, 0.5, 0.07], [0, 0.9, 0.165], M.pad, 4); k.box([0.08, 1.84, 0.08], [0, 0.92, 0.62]); k.tube([0, 0.9, 0.2], [0, 0.9, 0.6], 0.03); k.box([0.08, 0.05, 0.95], [0, 0.03, 0.2]); k.box([0.5, 0.05, 0.07], [0, 0.025, -0.25]); k.box([0.5, 0.07, 0.07], [0, 1.8, 0.56]); const lift = k.stack(0, 0.92, 1.95);
    const arms = [1, -1].map((s) => { k.tube([s * 0.2, 1.8, 0.56], [s * 0.2, 1.8, -0.02], 0.028); k.tube([s * 0.2, 1.72, -0.02], [s * 0.2, 1.84, -0.02], 0.045, M.stack); return { s, top: k.slack(0.024, M.frame), down: k.slack(0.02, M.frame), grip: k.slack(0.0155, M.rubber) }; });
    return ({ gear }) => { arms.forEach((a, i) => { const g = gear.hands[i], j = g.clone().add(V(g.x, 0, g.z + 0.02).normalize().multiplyScalar(0.075)), y = (v, n) => V(v.x, n, v.z); k.span(a.top, [a.s * 0.2, 1.75, -0.02], y(j, 1.75)); k.span(a.down, y(j, 1.76), y(j, g.y - 0.09)); k.span(a.grip, y(g, g.y - 0.08), y(g, g.y + 0.09)); }); lift(gear.lift); }; },
  abduction: hipMachine(false), adduction: hipMachine(true),
  dbohp: dumbbells, kickback: dumbbells, dbrdl: dumbbells, floorpress(k) { matFloor(1.95, 0)(k); return dumbbells(k); }, inclinecurl(k) { slope(k); return dumbbells(k); },
  underrow: (k) => carry(k.barbell()), revcurl: (k) => carry(k.plain(0.62, true)), underpd: (k) => BUILD.pulldown(k), revpushdown: (k) => BUILD.pushdown(k),
  widepu: matFloor(1.95, 0.05), kneepu: matFloor(1.7, -0.1), snowangel: matFloor(2.2, 0), wraise: matFloor(2.2, 0), singlebridge: matFloor(1.7, -0.3), donkeykick: matFloor(1.7, -0.1), deadbug: matFloor(2.1, 0), revcrunch: matFloor(1.8, -0.1), flutter: matFloor(2.1, 0),
  crunch: matFloor(2, -0.1), situp: matFloor(2, -0.1), legraise: matFloor(2.1, 0), superman: matFloor(2.2, 0), bridge: matFloor(1.7, -0.3), birddog: matFloor(1.7, -0.1), pushup: matFloor(1.95, 0.05), diamond: matFloor(1.95, 0.05), climber: matFloor(1.95, 0.05),
  backext(k) { const d = V(0, -Math.SQRT1_2, -Math.SQRT1_2), n = V(0, -Math.SQRT1_2, Math.SQRT1_2), c = (a, b) => V(0, 0.93, 0).addScaledVector(d, a).addScaledVector(n, b); k.box([0.42, 0.24, 0.08], c(0.11, 0.135), M.pad, 45); k.box([0.44, 0.04, 0.3], c(0.928, 0.05), M.stack, 45); k.across(c(0.74, -0.09).y, c(0.74, -0.09).z, 0.2, 0.045, M.pad); k.tube(c(0.12, 0.2), c(1.0, 0.2), 0.034); k.tube(c(0.15, 0.2), [0, 0.04, 0.55], 0.034); k.box([0.5, 0.05, 0.08], [0, 0.025, 0.55]); k.box([0.5, 0.05, 0.08], [0, 0.025, -0.62]); k.box([0.08, 0.05, 1.2], [0, 0.03, -0.03]); k.tube(c(1.0, 0.2), [0, 0.04, -0.6], 0.034); k.tube(c(0.74, -0.09).setX(0.22), c(0.74, 0.2).setX(0.22), 0.016); k.tube(c(0.74, 0.2).setX(0.22), c(0.74, 0.2), 0.018); return () => {}; },
  inclinepu(k) { k.box([1.0, 0.09, 0.32], [0, 0.4, 0.42], M.pad); for (const s of [1, -1]) { k.box([0.06, 0.35, 0.06], [s * 0.4, 0.175, 0.42]); k.box([0.06, 0.05, 0.42], [s * 0.4, 0.025, 0.42]); } return () => {}; },
  declinepu(k) { k.box([1.0, 0.09, 0.32], [0, 0.37, -0.72], M.pad); for (const s of [1, -1]) { k.box([0.06, 0.32, 0.06], [s * 0.4, 0.16, -0.72]); k.box([0.06, 0.05, 0.42], [s * 0.4, 0.025, -0.72]); } return () => {}; },
  wallsit(k) { k.box([1.5, 1.7, 0.08], [0, 0.85, -0.47], M.frame); return () => {}; },
  lyingcurl(k) { const y = 0.615; k.box([0.38, 0.08, 1.12], [0, y - 0.045, 0.16], M.pad); for (const z of [-0.2, 0.6]) { k.box([0.08, y - 0.1, 0.08], [0, (y - 0.1) / 2, z]); k.box([0.5, 0.05, 0.08], [0, 0.025, z]); } k.box([0.08, 0.05, 0.9], [0, 0.03, 0.2]); const lift = k.stack(0.62, 0.35, 1.4), rod = k.slack(0.02, M.frame), axle = k.slack(0.013, M.frame), roll = k.slack(0.05, M.pad), hands = [1, -1].map((s) => [k.slack(0.015, M.rubber), k.slack(0.014, M.frame), s]); k.box([0.62, 0.05, 0.07], [0.31, 0.03, 0.35]);
    return ({ gear, o }) => { const a = (gear.angle * Math.PI) / 180, q = V(0, gear.y, gear.z), c = q.clone().add(V(0, Math.sin(a), -Math.cos(a)).multiplyScalar(0.355)).add(V(0, Math.cos(a), Math.sin(a)).multiplyScalar(0.092)), x = (v) => c.clone().add(V(v, 0, 0)); k.span(rod, V(0.27, q.y, q.z), x(0.27)); k.span(axle, x(-0.18), x(0.28)); k.span(roll, x(-0.19), x(0.22)); const z = o.grips[0][1].z; hands.forEach(([h, u, s]) => { k.span(h, [s * 0.25, 0.5, z - 0.08], [s * 0.25, 0.5, z + 0.07]); k.span(u, [s * 0.25, 0.5, z - 0.08], [s * 0.1, 0.56, z - 0.12]); }); lift(gear.lift); }; },
  cablekick(k) { const c = cable(k, { z: 0.95, y: 0.14, reach: 0.2 }), b = k.plain(0.26), cuff = k.slack(0.05, M.rubber); b.position.set(0, 1.16, 0.5); for (const s of [1, -1]) k.tube([s * 0.24, 1.16, 0.5], [s * 0.17, 1.16, 0.93], 0.016); return ({ gear, o }) => { const a = o.footL.p, up = o.shinL.p.clone().sub(a).normalize(); k.span(cuff, a.clone().addScaledVector(up, 0.03), a.clone().addScaledVector(up, 0.085)); c.pull(a.clone().addScaledVector(up, 0.055), gear.lift); }; },
  kbswing(k) { const g = new Group(); k.scene.add(g); k.tube([-0.07, 0, 0], [0.07, 0, 0], 0.0155, M.chrome, g); for (const s of [1, -1]) k.tube([s * 0.07, 0, 0], [s * 0.055, 0.1, 0], 0.013, M.chrome, g); const ball = new Mesh(new SphereGeometry(0.098, 28, 20), M.rubber); ball.position.y = 0.165; ball.castShadow = true; g.add(ball); return ({ gear }) => { g.position.copy(gear.bell); g.quaternion.setFromUnitVectors(UP, gear.axis); }; },
  hack(k) { const a = (32 * Math.PI) / 180, u = V(0, Math.cos(a), -Math.sin(a)), f = V(0, Math.sin(a), Math.cos(a)), c = V(0, 0.975, -0.2), at = (p0, q, x = 0) => c.clone().addScaledVector(u, p0).addScaledVector(f, q).add(V(x, 0, 0)); k.box([0.66, 0.04, 0.42], [0, 0.14, 0.27], M.stack, -16); k.box([0.6, 0.12, 0.1], [0, 0.06, 0.33]);
    for (const s of [1, -1]) { k.tube(at(-0.92, -0.26, s * 0.34), at(0.95, -0.26, s * 0.34), 0.026, M.chrome); k.tube(at(0.95, -0.26, s * 0.34), [s * 0.34, 0.04, -1.0], 0.032); k.box([0.08, 0.05, 1.5], [s * 0.34, 0.025, -0.32]); } k.across(at(0.95, -0.26).y, at(0.95, -0.26).z, 0.34, 0.026); k.box([0.68, 0.05, 0.08], [0, 0.03, -1.04]);
    const g = new Group(); k.scene.add(g); g.quaternion.copy(rx(-32)); k.box([0.34, 0.86, 0.07], [0, 0.0, -0.165], M.pad, 0, g); k.box([0.62, 0.07, 0.07], [0, 0.26, -0.24], M.frame, 0, g); k.box([0.62, 0.07, 0.07], [0, -0.26, -0.24], M.frame, 0, g); for (const s of [1, -1]) { k.box([0.12, 0.075, 0.2], [s * 0.135, 0.315, -0.03], M.pad, 0, g); k.tube([s * 0.27, 0.25, 0.04], [s * 0.27, 0.25, 0.2], 0.0155, M.rubber, g); k.tube([s * 0.27, 0.25, 0.04], [s * 0.27, 0.25, -0.24], 0.016, M.frame, g); k.tube([s * 0.31, 0.1, -0.24], [s * 0.58, 0.1, -0.24], 0.022, M.chrome, g); k.tube([s * 0.4, 0.1, -0.24], [s * 0.445, 0.1, -0.24], 0.19, M.rubber, g); } return ({ gear }) => g.position.copy(gear.slide); },
});
/** What an exercise is done with, one builder per exercise. */
export function equip(name, scene) { if (!BUILD[name]) return () => {}; const k = kit(scene); k.scene = scene; return BUILD[name](k); }

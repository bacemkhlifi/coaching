// Sculpts the figure from soft shapes, turns it into one mesh, and attaches it to the bones.
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { ARM, armAt, BONES, MUSCLES, REST, ROOM } from './src/rig.mjs';
const CELL = Number(process.argv[2] || 0.0075);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const XYZ = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const rad = ([cx, cy, cz], [rx, ry, rz], [a, b, c] = XYZ) => (x, y, z) => {
  const px = x - cx, py = y - cy, pz = z - cz;
  const u = px * a[0] + py * a[1] + pz * a[2], v = px * b[0] + py * b[1] + pz * b[2], w = px * c[0] + py * c[1] + pz * c[2];
  return [Math.hypot(u / rx, v / ry, w / rz), Math.hypot(u / rx / rx, v / ry / ry, w / rz / rz)];
};
const ell = (c, r, axes) => { const f = rad(c, r, axes), m = Math.min(...r); return (x, y, z) => { const [k0, k1] = f(x, y, z); return k1 < 1e-6 ? -m : (k0 * (k0 - 1)) / k1; }; };
const cone = (a, b, r1, r2) => {
  const ba = b.map((v, i) => v - a[i]), l2 = ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * ba[0] + py * ba[1] + pz * ba[2]) / l2);
    return Math.hypot(px - ba[0] * h, py - ba[1] * h, pz - ba[2] * h) - (r1 + (r2 - r1) * h);
  };
};
// ---- leg axes
const { hip, knee, ankle } = REST;
const seg = (a, b) => { const d = norm(b.map((v, i) => v - a[i])); const o = norm(cross(d, [0, 0, 1]).map((v) => -v)); const f = cross(o, d).map((v) => v); return { d, f: f[2] < 0 ? f.map((v) => -v) : f, o: o[0] < 0 ? o.map((v) => -v) : o }; };
const T = seg(hip, knee), S = seg(knee, ankle);
const on = (a, b, ax) => (t, f = 0, o = 0) => a.map((v, i) => v + (b[i] - v) * t + ax.f[i] * f + ax.o[i] * o);
const th = on(hip, knee, T), sh = on(knee, ankle, S);
const TA = [T.d, T.f, T.o], SA = [S.d, S.f, S.o], AA = [ARM.d, ARM.f, ARM.o];
const tilt = (deg) => { const a = (deg * Math.PI) / 180; return [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]]; };
// [shape, softness]; only the left half, the right one is its mirror
const torso = [
  [ell([0, 1.3, -0.005], [0.148, 0.2, 0.102]), 0.03],
  [cone([0, 1.415, -0.015], [0.13, 1.425, -0.015], 0.066, 0.056), 0.05],
  [ell([0, 1.1, 0], [0.122, 0.17, 0.086]), 0.05],
  [ell([0, 0.965, -0.005], [0.148, 0.115, 0.098]), 0.05],
  [ell([0.078, 1.35, 0.062], [0.094, 0.07, 0.036], tilt(16)), 0.034],
  [ell([0.03, 1.215, 0.081], [0.029, 0.03, 0.018]), 0.014], [ell([0.031, 1.15, 0.077], [0.029, 0.031, 0.018]), 0.014],
  [ell([0.03, 1.065, 0.076], [0.028, 0.05, 0.017]), 0.016],
  [ell([0.104, 1.09, 0.012], [0.032, 0.1, 0.062]), 0.03],
  [ell([0.118, 1.29, -0.042], [0.05, 0.14, 0.058], tilt(-8)), 0.03],
  [cone([0.02, 1.52, -0.028], [0.145, 1.452, -0.022], 0.04, 0.03), 0.035],
  [ell([0.072, 1.35, -0.078], [0.07, 0.1, 0.036]), 0.025], [ell([0.032, 1.1, -0.07], [0.026, 0.15, 0.026]), 0.022],
  [ell([0.076, 0.93, -0.052], [0.08, 0.098, 0.068]), 0.045],
  [cone([0, 1.46, -0.02], [0, 1.6, 0.0], 0.058, 0.052), 0.035],
  [ell([0, 1.705, -0.004], [0.074, 0.093, 0.094]), 0.02], [ell([0, 1.642, 0.03], [0.052, 0.062, 0.06]), 0.035],
  [ell([0, 1.672, 0.09], [0.01, 0.024, 0.013]), 0.018], [ell([0.074, 1.675, -0.004], [0.009, 0.029, 0.018]), 0.008],
];
const arm = [
  [ell(armAt(0.035, 0, 0.012), [0.082, 0.058, 0.052], AA), 0.02], [cone(armAt(0), armAt(ARM.upper), 0.042, 0.035), 0.02],
  [ell(armAt(0.17, 0.021, -0.002), [0.085, 0.03, 0.033], AA), 0.018], [ell(armAt(0.145, -0.023, 0.004), [0.1, 0.031, 0.036], AA), 0.018],
  [cone(armAt(ARM.upper), armAt(0.545), 0.036, 0.024), 0.025], [ell(armAt(0.36, 0.006, 0.006), [0.085, 0.036, 0.037], AA), 0.022],
  [ell(armAt(0.6, 0, 0), [0.05, 0.041, 0.017], AA), 0.02],
  ...[[-0.029, 0.695], [-0.01, 0.715], [0.01, 0.72], [0.029, 0.71]].map(([f, t]) => [cone(armAt(0.625, f * 0.95), armAt(t, f, -0.012), 0.0115, 0.009), 0.005]),
  [cone(armAt(0.572, 0.03, -0.004), armAt(0.642, 0.066, -0.016), 0.015, 0.0105), 0.014],
];
const B = REST.ball;
const leg = [
  [cone(hip, knee, 0.079, 0.049), 0.02], [ell(th(0.45, 0.03, 0.004), [0.18, 0.05, 0.056], TA), 0.02],
  [ell(th(0.5, 0.012, 0.036), [0.17, 0.05, 0.042], TA), 0.02], [ell(th(0.8, 0.024, -0.028), [0.068, 0.032, 0.03], TA), 0.018],
  [ell(th(0.52, -0.034, 0), [0.17, 0.042, 0.054], TA), 0.025], [ell(th(0.24, 0, -0.034), [0.12, 0.05, 0.042], TA), 0.03],
  [ell(th(1, 0.032, 0), [0.036, 0.02, 0.031], TA), 0.018], [cone(knee, ankle, 0.046, 0.031), 0.025],
  [ell(sh(0.27, -0.03, -0.018), [0.1, 0.036, 0.032], SA), 0.02], [ell(sh(0.25, -0.028, 0.02), [0.09, 0.034, 0.03], SA), 0.02],
  [ell([B[0], 0.045, -0.05], [0.034, 0.046, 0.042]), 0.03], [cone([ankle[0], 0.066, -0.01], [B[0], 0.034, 0.085], 0.036, 0.032), 0.03],
  [ell([B[0], 0.026, 0.1], [0.046, 0.03, 0.055]), 0.02], [ell([B[0] - 0.004, 0.02, 0.15], [0.041, 0.022, 0.042]), 0.02],
];
const group = (g) => (x, y, z) => { let d = 1; for (const [f, k] of g) d = smin(d, f(x, y, z), k); return d; };
const gT = group(torso), gA = group(arm), gL0 = group(leg), gL = (x, y, z) => smax(gL0(x, y, z), -y, 0.012);
const field = (x, y, z) => { x = Math.abs(x); return smin(smin(gT(x, y, z), gL(x, y, z), 0.03), gA(x, y, z), 0.028); };

// ---- mesh: one vertex per crossed cell, then pulled exactly on the surface
const lo = [-0.8, -0.03, -0.2], n = [1.6, 1.88, 0.42].map((v) => Math.ceil(v / CELL)), N = n.map((v) => v + 1);
const id = (i, j, k) => i + N[0] * (j + N[1] * k), val = new Float32Array(N[0] * N[1] * N[2]).fill(9);
const at = (i, a) => lo[a] + i * CELL, Q = 6, reach = CELL * Q * 0.9 + 0.02;
for (let k = 0; k < N[2]; k += Q) for (let j = 0; j < N[1]; j += Q) for (let i = 0; i < N[0]; i += Q) {
  const h = (Q / 2) * CELL, d = field(at(i, 0) + h, at(j, 1) + h, at(k, 2) + h);
  if (Math.abs(d) > reach) { if (d > 0) continue; }
  for (let c = k; c < Math.min(k + Q, N[2]); c++) for (let b = j; b < Math.min(j + Q, N[1]); b++) for (let a = i; a < Math.min(i + Q, N[0]); a++)
    val[id(a, b, c)] = d < -reach ? -9 : field(at(a, 0), at(b, 1), at(c, 2));
}
const cellV = new Int32Array(val.length).fill(-1), pos = [], idx = [];
const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
  const c = []; let m = 0;
  for (let q = 0; q < 8; q++) { c[q] = val[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; }
  if (m === 0 || m === 255) continue;
  let s = [0, 0, 0], w = 0;
  for (const [a, b] of E) { if ((c[a] < 0) === (c[b] < 0)) continue; const t = c[a] / (c[a] - c[b]); w++; for (let x = 0; x < 3; x++) { const u = (a >> x) & 1, v = (b >> x) & 1; s[x] += u + (v - u) * t; } }
  cellV[id(i, j, k)] = pos.length / 3; pos.push(at(i + s[0] / w, 0), at(j + s[1] / w, 1), at(k + s[2] / w, 2));
}
for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) {
  const a = val[id(i, j, k)] < 0;
  for (let x = 0; x < 3; x++) {
    const e = [i, j, k]; e[x]++; const b = val[id(...e)] < 0; if (a === b) continue;
    const u = (x + 1) % 3, v = (x + 2) % 3, g = (du, dv) => { const q = [i, j, k]; q[u] -= du; q[v] -= dv; return cellV[id(...q)]; };
    const q = [g(1, 1), g(0, 1), g(0, 0), g(1, 0)]; if (!a) q.reverse(); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
}
const count = pos.length / 3, nor = new Float32Array(count * 3), h = 0.0015;
const grad = (x, y, z) => norm([field(x + h, y, z) - field(x - h, y, z), field(x, y + h, z) - field(x, y - h, z), field(x, y, z + h) - field(x, y, z - h)]);
for (let v = 0; v < count; v++) {
  let p = pos.slice(v * 3, v * 3 + 3);
  for (let r = 0; r < 2; r++) { const g = grad(...p), d = clamp(field(...p), -CELL * 0.5, CELL * 0.5); p = p.map((q, a) => q - g[a] * d); }
  const g = grad(...p); for (let a = 0; a < 3; a++) { pos[v * 3 + a] = p[a]; nor[v * 3 + a] = g[a] || 0; }
}

// ---- which bone moves which point
const chain = (nodes, s, w, m) => { // nodes: [place, bone], rising
  if (s <= nodes[0][0]) return void (w[nodes[0][1]] = (w[nodes[0][1]] || 0) + m);
  for (let i = 1; i < nodes.length; i++) if (s <= nodes[i][0]) { const t = step(nodes[i - 1][0], nodes[i][0], s); w[nodes[i - 1][1]] = (w[nodes[i - 1][1]] || 0) + m * (1 - t); w[nodes[i][1]] = (w[nodes[i][1]] || 0) + m * t; return; }
  const l = nodes.at(-1)[1]; w[l] = (w[l] || 0) + m;
};
const SPINE = [[0.99, 'pelvis'], [1.09, 'lumbar'], [1.2, 'chest'], [1.455, 'chest'], [1.525, 'neck'], [1.6, 'head']];
const LEGS = [[0.07, 'foot'], [0.125, 'shin'], [0.43, 'shin'], [0.5, 'kneeHalf'], [0.57, 'thigh'], [0.835, 'thigh'], [0.915, 'hipHalf'], [1.0, 'pelvis']];
const ARMS = [[-0.05, 'chest'], [0.03, 'shoulderHalf'], [0.115, 'upperArm'], [0.225, 'upperArm'], [0.29, 'elbowHalf'], [0.355, 'forearm'], [0.4, 'forearm'], [0.52, 'foreTwist'], [0.545, 'foreTwist'], [0.58, 'hand'], [0.626, 'hand'], [0.644, 'fingers'], [0.669, 'fingers'], [0.686, 'tips']];
const si = new Uint8Array(count * 4), sw = new Uint8Array(count * 4), mus = new Uint8Array(count * ROOM);
const soft = (r, wide = 0.16) => (x, y, z) => 1 - step(1 - wide, 1 + wide, r(x, y, z)[0]);
const paint = {
  chest: [soft(rad([0.08, 1.342, 0.085], [0.088, 0.07, 0.06], tilt(14)))],
  shoulders: [soft(rad(armAt(0.03, 0.028, 0.022), [0.088, 0.052, 0.062], AA))],
  triceps: [soft(rad(armAt(0.155, -0.034, 0.006), [0.115, 0.036, 0.05], AA))],
  quads: [soft(rad(th(0.5, 0.048, 0.006), [0.212, 0.062, 0.084], TA))],
  glutes: [soft(rad([0.08, 0.925, -0.095], [0.088, 0.088, 0.085]))],
  hams: [soft(rad(th(0.56, -0.06, 0), [0.165, 0.045, 0.066], TA))],
  calves: [soft(rad(sh(0.27, -0.045, 0), [0.115, 0.042, 0.058], SA))],
  back: [soft(rad([0.092, 1.335, -0.1], [0.085, 0.1, 0.085]), 0.25), soft(rad([0.086, 1.22, -0.085], [0.066, 0.125, 0.075]), 0.25)],
  adductors: [soft(rad(th(0.3, -0.004, -0.062), [0.15, 0.06, 0.045], TA))],
  biceps: [soft(rad(armAt(0.172, 0.04, -0.002), [0.09, 0.034, 0.044], AA))],
  lowback: [soft(rad([0.034, 1.09, -0.1], [0.042, 0.11, 0.05]))],
  traps: [soft(rad([0.06, 1.46, -0.05], [0.085, 0.06, 0.05]))],
  forearms: [soft(rad(armAt(0.38, 0.004, 0.004), [0.095, 0.055, 0.055], AA))],
  core: [soft(rad([0.0, 1.13, 0.09], [0.066, 0.135, 0.05]))],
};
for (let v = 0; v < count; v++) {
  const [X, y, z] = pos.slice(v * 3, v * 3 + 3), x = Math.abs(X), side = X >= 0 ? 'L' : 'R', w = {};
  const t = x - REST.shoulder[0], along = t * ARM.d[0] + (y - REST.shoulder[1]) * ARM.d[1];
  const inArm = clamp(0.5 + (Math.min(gT(x, y, z), gL(x, y, z)) - gA(x, y, z)) / 0.07) * step(-0.06, 0.02, along);
  const s = y - 0.3 * z * step(0.7, 0.85, y), body = 1 - inArm;
  if (s < 1.0) { const mid = y > 0.8 ? step(0.0, 0.045, x) : 1, low = {}; chain(LEGS, s, low, body); for (const b in low) { w[b] = (w[b] || 0) + low[b] * (b === 'pelvis' ? 1 : mid); if (b !== 'pelvis' && mid < 1) w.pelvis = (w.pelvis || 0) + low[b] * (1 - mid); } }
  else chain(SPINE, y, w, body);
  if (w.foot) { const q = step(0.08, 0.125, z); w.toe = w.foot * q; w.foot *= 1 - q; }
  if (inArm > 0) { const th = step(0.038, 0.048, z - REST.shoulder[2]) * step(0.562, 0.59, along); chain(ARMS, along, w, inArm * (1 - th)); if (th > 0) w.thumb = inArm * th; }
  const top = Object.entries(w).filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((a, e) => a + e[1], 0);
  let left = 255; top.forEach(([b, q], i) => { const u = i === top.length - 1 ? left : Math.min(left, Math.round((q / sum) * 255)); left -= u; const name = BONES.includes(b) ? b : b + side; si[v * 4 + i] = BONES.indexOf(name); sw[v * 4 + i] = u; });
  MUSCLES.forEach((m, i) => { const limb = ['shoulders', 'triceps', 'biceps', 'forearms'].includes(m) ? step(0.2, 0.6, inArm) : 1 - step(0.45, 0.8, inArm); mus[v * ROOM + i] = Math.round(255 * limb * Math.max(...paint[m].map((f) => f(x, y, z)))); });
}
const P = Int16Array.from(pos, (v) => Math.round(clamp(v / 2, -1, 1) * 32767)), Nn = new Int8Array(count * 4);
for (let v = 0; v < count; v++) for (let a = 0; a < 3; a++) Nn[v * 4 + a] = Math.round(nor[v * 3 + a] * 127);
const P4 = new Int16Array(count * 4); for (let v = 0; v < count; v++) for (let a = 0; a < 3; a++) P4[v * 4 + a] = P[v * 3 + a];
const parts = [new Uint32Array([count, idx.length]), P4, Nn, si, sw, mus, new Uint32Array(idx)];
writeFileSync('../dist/exercises-3d/body.dat', gzipSync(Buffer.concat(parts.map((p) => Buffer.from(p.buffer))), { level: 9 }));
console.log({ points: count, triangles: idx.length / 3, kb: Math.round(parts.reduce((a, p) => a + p.byteLength, 0) / 1024) });

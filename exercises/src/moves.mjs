// Where every joint is at each moment of an exercise. Feet and hands are placed first, knees and elbows follow.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { ARM, armAt, BONES, HOLD, restHeads, REST } from './rig.mjs';
export const V = (x, y, z) => new Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), rad = Math.PI / 180;
const heads = Object.fromEntries(Object.entries(restHeads()).map(([k, v]) => [k, V(...v)]));
export const rx = (d) => new Quaternion().setFromAxisAngle(X, d * rad), ry = (d) => new Quaternion().setFromAxisAngle(Y, d * rad);
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * u * (u * (u * 6 - 15) + 10); };
const basis = (d, n) => { const y = d.clone().normalize(), x = n.clone().addScaledVector(y, -n.dot(y)).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y))); };
const turn = (d0, n0, d1, n1) => basis(d1, n1).multiply(basis(d0, n0).invert());
const half = (a, b) => a.clone().slerp(b, 0.5);
/** Bends a limb of two parts so that its end reaches the target. */
function bend(root, target, l1, l2, pole) {
  const to = target.clone().sub(root), far = to.length(), max = (l1 + l2) * 0.9985, l = Math.min(far, max), d = to.normalize();
  const n = d.clone().cross(pole).normalize(), out = n.clone().cross(d).normalize(), a = (l1 * l1 - l2 * l2 + l * l) / (2 * l);
  return { mid: root.clone().addScaledVector(d, a).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - a * a))), end: root.clone().addScaledVector(d, l), n, miss: Math.max(0, far - max) };
}
export const set = (o, b, p, q) => { o[b] = { p: p.clone(), q: q.clone() }; };

export function body(o, pelvis, a, [l, c, n, h]) {
  const angles = { pelvis: a, lumbar: a + l, chest: a + l + c, neck: a + l + c + n, head: a + l + c + n + h };
  let p = pelvis.clone(), before = null;
  for (const b of ['pelvis', 'lumbar', 'chest', 'neck', 'head']) {
    if (before) p = p.clone().add(heads[b].clone().sub(heads[before]).applyQuaternion(rx(angles[before])));
    set(o, b, p, rx(angles[b])); before = b;
  }
}
export const from = (o, bone, point) => point.clone().sub(heads[bone]).applyQuaternion(o[bone].q).add(o[bone].p);

export function leg(o, s, { ball, at, yaw = 0, heel = 0, toe = 0, out = 0.12, pole: aim }) {
  const k = s > 0 ? 'L' : 'R', way = ry(yaw * s), foot = way.clone().multiply(rx(heel)), H = heads[`thigh${k}`], K = heads[`shin${k}`], A = heads[`foot${k}`], B = heads[`toe${k}`];
  const reach = A.clone().sub(B).applyQuaternion(foot), ankle = at ?? ball.clone().add(reach); ball ??= at.clone().sub(reach); const hip = from(o, 'pelvis', H), pole = aim ?? V(s * out, heel > 45 ? -0.5 : 0.2, 1).applyQuaternion(way);
  const r = bend(hip, ankle, H.distanceTo(K), K.distanceTo(A), pole), d1 = K.clone().sub(H), d2 = A.clone().sub(K), n0 = (d) => d.clone().cross(V(0, 0, 1));
  const q1 = turn(d1, n0(d1), r.mid.clone().sub(hip), r.n), q2 = turn(d2, n0(d2), r.end.clone().sub(r.mid), r.n);
  set(o, `hipHalf${k}`, hip, half(o.pelvis.q, q1)); set(o, `thigh${k}`, hip, q1); set(o, `kneeHalf${k}`, r.mid, half(q1, q2)); set(o, `shin${k}`, r.mid, q2);
  set(o, `foot${k}`, r.end, foot); set(o, `toe${k}`, ball, way.clone().multiply(rx(toe))); return r.miss;
}
export function arm(o, s, { wrist, pole, flat, open, grip, lift = 0, inward = 0 }) {
  const k = s > 0 ? 'L' : 'R', S = heads[`upperArm${k}`], W = heads[`hand${k}`], shoulder = from(o, 'chest', S.clone().add(V(-s * inward, lift, 0))), d0 = V(s * ARM.d[0], ARM.d[1], 0), n0 = d0.clone().cross(V(0, 0, -1));
  const face = ({ D, F }) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(D, F, D.clone().cross(F)).multiply(new Matrix4().makeBasis(d0, V(0, 0, 1), d0.clone().cross(V(0, 0, 1))).invert()));
  let goal = typeof wrist === 'function' ? wrist(shoulder) : wrist, held = open;
  if (grip) { // the closed hand is around the bar; the fingers continue the forearm as far as the bar allows
    const F = grip.thumb.clone().normalize(); let d = grip.at.clone().sub(shoulder);
    for (let i = 0; i < 12; i++) { const D = d.addScaledVector(F, -d.dot(F)).normalize().clone(), N = D.clone().cross(F).multiplyScalar(s); goal = grip.at.clone().addScaledVector(D, -HOLD.along).addScaledVector(N, -HOLD.palm); held = { D, F }; const b = bend(shoulder, goal, ARM.upper, ARM.fore, pole); d = b.end.clone().sub(b.mid); }
  }
  const r = bend(shoulder, goal, ARM.upper, ARM.fore, pole), q1 = turn(d0, n0, r.mid.clone().sub(shoulder), r.n), dir = r.end.clone().sub(r.mid), q2 = turn(d0, n0, dir, r.n);
  let hand = q2.clone(), twist = q2.clone();
  if (flat || held) { // palm on the floor, fingers toward the head
    const now = new Matrix4().makeBasis(V(s * Math.sin(0.12), 0, Math.cos(0.12)), V(-s * Math.cos(0.12), 0, Math.sin(0.12)), V(0, -s, 0)), rest = new Matrix4().makeBasis(d0, V(0, 0, 1), d0.clone().cross(V(0, 0, 1)));
    hand = held ? face(held) : new Quaternion().setFromRotationMatrix(now.multiply(rest.invert()));
    const rel = q2.clone().invert().multiply(hand), along = V(rel.x, rel.y, rel.z).dot(d0); // the turning part only
    const t = new Quaternion(d0.x * along, d0.y * along, d0.z * along, rel.w).normalize(); if (t.w < 0) t.set(-t.x, -t.y, -t.z, -t.w);
    twist = q2.clone().multiply(new Quaternion().slerp(t, 0.6));
  }
  set(o, `shoulderHalf${k}`, shoulder, half(o.chest.q, q1)); set(o, `upperArm${k}`, shoulder, q1); set(o, `elbowHalf${k}`, r.mid, half(q1, q2)); set(o, `forearm${k}`, r.mid, q2);
  set(o, `foreTwist${k}`, r.mid, twist); set(o, `hand${k}`, r.end, hand);
  const c = grip ? 1 : flat || open ? 0 : 0.16, by = (axis, deg) => new Quaternion().setFromAxisAngle(axis, s * deg * rad), next = (q, bone, before) => heads[bone + k].clone().sub(heads[before + k]).applyQuaternion(q).add(o[before + k].p);
  const f1 = hand.clone().multiply(by(V(0, 0, 1), -88 * c)), p1 = next(hand, 'fingers', 'hand'); set(o, `fingers${k}`, p1, f1); set(o, `tips${k}`, next(f1, 'tips', 'fingers'), hand.clone().multiply(by(V(0, 0, 1), -178 * c)));
  const oAxis = V(s * ARM.o[0], ARM.o[1], 0), t0 = by(oAxis, 58 * c).multiply(by(V(0, 0, 1), -34 * c)).multiply(by(d0, 62 * c)); set(o, `thumb${k}`, next(hand, 'thumb', 'hand'), hand.clone().multiply(t0));
  if (grip) (o.grips ??= []).push([from(o, `hand${k}`, heldAt(s)), grip.at]);
  return r.miss;
}
const heldAt = (s) => { const p = armAt(ARM.upper + ARM.fore + HOLD.along, 0, -HOLD.palm); return V(s * p[0], p[1], p[2]); };
/** A hanging or raised arm: angle 0 hangs, 90 points forward. */
export const swing = (s, angle, out, long) => { const c = Math.cos(angle * rad), f = Math.sin(angle * rad); return { wrist: (p) => p.clone().add(V(s * out, -c, f).normalize().multiplyScalar(long)), pole: V(s * 0.35, -f, -c) }; };

export const MOVES = {
  squat: { seconds: 3.8, main: ['glutes', 'quads'], also: [], pose(t) {
    const o = {}, e = ease(0.04, 0.46, t) - ease(0.54, 0.96, t);
    body(o, V(0, mix(0.945, 0.515, e), mix(-0.005, -0.275, e)), mix(1, 33, e), [mix(0, 3, e), mix(0, 2, e), mix(0, -14, e), mix(0, -12, e)]);
    const miss = [1, -1].map((s) => leg(o, s, { ball: V(s * 0.2, 0.025, 0.1), yaw: 17, out: 0.1 }) + arm(o, s, swing(s, mix(5, 86, e), mix(0.16, 0.02, e), 0.53)));
    return { o, miss: Math.max(...miss) };
  } },
  pushup: { seconds: 3.4, main: ['chest'], also: ['shoulders', 'triceps'], pose(t) {
    const o = {}, e = ease(0.04, 0.46, t) - ease(0.54, 0.94, t), up = mix(18.4, 3.9, e), heel = mix(70, 82, e), z0 = -0.72;
    const ankle = heads.footL.clone().sub(heads.toeL).applyQuaternion(rx(heel)).add(V(0, 0.025, z0)), a = 90 - up;
    const pelvis = V(0, ankle.y, ankle.z).add(V(0, 0.868, 0.018).applyQuaternion(rx(a)));
    body(o, pelvis, a, [0, 0, mix(-4, -7, e), mix(-6, -10, e)]);
    const miss = [1, -1].map((s) => leg(o, s, { ball: V(s * 0.09, 0.025, z0), heel, out: 0 }) + arm(o, s, { wrist: V(s * 0.275, 0.03, z0 + 1.255), pole: V(s * 0.75, 0.35, -1), flat: true }));
    return { o, miss: Math.max(...miss) };
  } },
  lunge: { seconds: 6.4, main: ['glutes', 'quads'], also: ['hams', 'calves', 'core'], pose(t) {
    const o = {}, back = t < 0.5 ? -1 : 1, r = (t * 2) % 1, u = 1 - Math.abs(2 * r - 1), step = ease(0.04, 0.66, u), e = ease(0.22, 0.96, u);
    body(o, V(0, mix(0.945, 0.56, e), mix(-0.005, -0.375, mix(step, e, 0.6))), mix(1, 9, e), [0, 0, mix(0, -4, e), mix(0, -3, e)]);
    const miss = [1, -1].map((s) => {
      const moving = s === back, lift = Math.sin(Math.PI * step) * 0.07;
      const l = moving ? { ball: V(s * 0.105, 0.025 + lift, mix(0.1, -0.7, step)), yaw: mix(6, 0, step), heel: mix(0, 58, ease(0, 0.8, step)), out: 0.04 } : { ball: V(s * 0.105, 0.025, 0.1), yaw: 6, out: 0.04 };
      return leg(o, s, l) + arm(o, s, swing(s, mix(4, moving ? 38 : -22, e), 0.17, mix(0.535, 0.5, e)));
    });
    return { o, miss: Math.max(...miss) };
  } },
};
export const ORDER = BONES, HEADS = heads;

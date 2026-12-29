// The figure at rest: metres, y up, z forward, x to the figure's left. Side is +1 (left) or -1 (right).
export const REST = {
  pelvis: [0, 0.96, 0], lumbar: [0, 1.07, -0.02], chest: [0, 1.2, -0.02], neck: [0, 1.49, -0.015], head: [0, 1.59, 0.005],
  shoulder: [0.185, 1.43, -0.01], hip: [0.095, 0.93, 0], knee: [0.135, 0.5, 0.012], ankle: [0.165, 0.085, -0.02], ball: [0.165, 0.025, 0.1],
};
const R = Math.SQRT1_2;
export const ARM = { d: [R, -R, 0], f: [0, 0, 1], o: [R, R, 0], upper: 0.29, fore: 0.262 };
/** A point of the left arm: along it, toward the thumb, outward. */
export const armAt = (t, f = 0, o = 0) => REST.shoulder.map((v, i) => v + ARM.d[i] * t + ARM.f[i] * f + ARM.o[i] * o);
export const CENTRE = ['pelvis', 'lumbar', 'chest', 'neck', 'head'];
export const LIMB = ['shoulderHalf', 'upperArm', 'elbowHalf', 'forearm', 'foreTwist', 'hand', 'fingers', 'tips', 'thumb', 'hipHalf', 'thigh', 'kneeHalf', 'shin', 'foot', 'toe'];
export const BONES = [...CENTRE, ...LIMB.map((b) => `${b}L`), ...LIMB.map((b) => `${b}R`)];
export const MUSCLES = ['chest', 'shoulders', 'triceps', 'quads', 'glutes', 'hams', 'calves', 'core', 'back', 'biceps', 'lowback', 'traps', 'forearms', 'adductors'];
/** Bytes kept for the muscles of one point. */
export const ROOM = 16;
/** The middle of a bar held in the closed left hand: along the hand from the wrist, and out of the palm. */
export const HOLD = { along: 0.061, palm: 0.031 };
/** Where each bone turns, at rest. */
export function restHeads() {
  const elbow = armAt(ARM.upper), wrist = armAt(ARM.upper + ARM.fore);
  const at = { shoulderHalf: REST.shoulder, upperArm: REST.shoulder, elbowHalf: elbow, forearm: elbow, foreTwist: elbow, hand: wrist, fingers: armAt(0.636), tips: armAt(0.678), thumb: armAt(0.584, 0.034, -0.005),
    hipHalf: REST.hip, thigh: REST.hip, kneeHalf: REST.knee, shin: REST.knee, foot: REST.ankle, toe: REST.ball };
  const out = {};
  for (const b of CENTRE) out[b] = REST[b];
  for (const b of LIMB) { out[`${b}L`] = at[b]; out[`${b}R`] = [-at[b][0], at[b][1], at[b][2]]; }
  return out;
}

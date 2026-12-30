// Measures every movement: reach, grip on the bar, floor, speed, sliding of what must stay planted.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Vector3 } from 'three';
import { readBody } from './src/body.mjs';
import { MORE } from './src/more.mjs';
import { EXTRA } from './src/extra.mjs';
import { GYM } from './src/gym.mjs';
import { HEADS, MOVES, ORDER } from './src/moves.mjs';
const f = gunzipSync(readFileSync('../dist/exercises-3d/body.dat')), b = readBody(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)); let bad = 0;
const ang = (a, m, c) => Math.round((a.clone().sub(m).angleTo(c.clone().sub(m)) * 180) / Math.PI);
const FEET = ['footL', 'footR'], PLANTED = { widepu: ['handL', 'toeL'], kneepu: ['handL', 'footL'], pikepu: ['handL', 'toeL'], snowangel: [], wraise: [], bwcalf: ['toeL', 'toeR'], singlebridge: ['footL', 'handL'], donkeykick: ['handL', 'handR'], deadbug: [], revcrunch: ['handL'], flutter: ['handL'], dblunge: [], bulgarian: FEET, calf: ['toeL', 'toeR'], seatedcalf: ['toeL', 'toeR'], abduction: [], adduction: [], legraise: ['handL'], hangknee: [], hangleg: [], chinup: [], dips: [], climber: ['handL', 'handR'], superman: [], inclinepu: ['handL', 'toeL'], declinepu: ['handL', 'toeL'], diamond: ['handL', 'toeL'], lyingcurl: ['handL'], cablekick: ['footR'], birddog: [], jack: [], pushup: ['handL', 'handR', 'toeL', 'toeR'], squat: FEET, lunge: [], pullup: [], extension: ['handL', 'handR'], legcurl: ['handL', 'handR'], legpress: ['handL', 'handR'] };
for (const [name, m] of Object.entries({ ...MOVES, ...GYM, ...MORE, ...EXTRA })) {
  let miss = 0, low = 9, jump = 0, prev, hold = 0; const j = { knee: [180, 0], elbow: [180, 0] }, at = {};
  for (let k = 0; k <= 40; k++) {
    const { o, miss: q } = m.pose((k / 40) % 1); miss = Math.max(miss, q); for (const [a, g] of o.grips ?? []) hold = Math.max(hold, a.distanceTo(g));
    for (const s of 'LR') for (const [n, v] of [['knee', ang(o[`thigh${s}`].p, o[`shin${s}`].p, o[`foot${s}`].p)], ['elbow', ang(o[`upperArm${s}`].p, o[`forearm${s}`].p, o[`hand${s}`].p)]]) j[n] = [Math.min(j[n][0], v), Math.max(j[n][1], v)];
    for (const n of ORDER) { if (prev) jump = Math.max(jump, o[n].p.distanceTo(prev[n].p)); (at[n] ??= []).push(o[n].p); } prev = o;
    if (k % 4 === 0) for (let i = 0; i < b.count; i += 9) { let y = 0; for (let q2 = 0; q2 < 4; q2++) { const w = b.sw[i * 4 + q2] / 255; if (!w) continue; const n = ORDER[b.si[i * 4 + q2]]; y += w * new Vector3(b.xyz[i * 3], b.xyz[i * 3 + 1], b.xyz[i * 3 + 2]).sub(HEADS[n]).applyQuaternion(o[n].q).add(o[n].p).y; } low = Math.min(low, y); }
  }
  const slide = Math.max(0, ...(PLANTED[name] ?? FEET).map((n) => Math.max(...at[n].map((p) => p.distanceTo(at[n][0]))))), speed = (jump * 40) / m.seconds;
  const ok = miss < 0.004 && hold < 0.004 && low > -0.012 && speed < (m.quick ?? 1.9) && slide < 0.005; if (!ok) bad++;
  console.log(ok ? 'ok ' : 'BAD', name.padEnd(10), `reach ${(miss * 1000).toFixed(0)}mm grip ${(hold * 1000).toFixed(0)}mm floor ${(low * 1000).toFixed(0)}mm slide ${(slide * 1000).toFixed(0)}mm speed ${speed.toFixed(2)} knee ${j.knee} elbow ${j.elbow}`);
}
process.exit(bad ? 1 : 0);

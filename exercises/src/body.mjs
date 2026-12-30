import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three';
import { MUSCLES, ROOM } from './rig.mjs';
/** Reads the sculpted figure. Two geometries may share its data; only the colours differ. */
export function readBody(buffer) {
  const [count, tri] = new Uint32Array(buffer, 0, 2); let at = 8;
  const take = (T, n) => { const a = new T(buffer, at, n); at += a.byteLength; return a; };
  const p = take(Int16Array, count * 4), n = take(Int8Array, count * 4), si = take(Uint8Array, count * 4), sw = take(Uint8Array, count * 4), mus = take(Uint8Array, count * ROOM), index = take(Uint32Array, tri);
  const xyz = new Float32Array(count * 3), nor = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) for (let a = 0; a < 3; a++) { xyz[i * 3 + a] = (p[i * 4 + a] / 32767) * 2; nor[i * 3 + a] = n[i * 4 + a] / 127; }
  const shared = { position: new Float32BufferAttribute(xyz, 3), normal: new Float32BufferAttribute(nor, 3), skinIndex: new BufferAttribute(si, 4), skinWeight: new BufferAttribute(sw, 4, true) }, sharedIndex = new BufferAttribute(index, 1);
  return { count, xyz, si, sw, index, geometry(main, also, colours) {
    const g = new BufferGeometry(), c = new Uint8Array(count * 4).fill(255), mains = main.map((m) => MUSCLES.indexOf(m)), others = also.map((m) => MUSCLES.indexOf(m));
    const of = (list, i) => { let v = 0; for (const m of list) v = Math.max(v, mus[i * ROOM + m]); return v / 255; }, plain = colours.skin.map((x) => Math.round(255 * Math.sqrt(x)));
    for (let i = 0; i < count; i++) { const a = of(mains, i), b = of(others, i) * (1 - a); if (!a && !b) { c.set(plain, i * 4); continue; } for (let k = 0; k < 3; k++) c[i * 4 + k] = Math.round(255 * Math.sqrt(colours.skin[k] * (1 - a - b) + colours.main[k] * a + colours.also[k] * b)); }
    for (const a in shared) g.setAttribute(a, shared[a]); g.setAttribute('color', new BufferAttribute(c, 4, true));
    g.setIndex(sharedIndex); return g;
  }, /** Frees the colours only: the other figures still use the rest. */ free(g) { for (const a in shared) g.deleteAttribute(a); g.setIndex(null); g.dispose(); } };
}

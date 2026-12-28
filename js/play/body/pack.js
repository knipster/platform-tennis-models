// A player's shape as plain typed arrays, ready for the graphics card. No drawing code, so a worker can make one while the page goes on.
import { build } from './build.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function pack(look, q, tri) {
  const { piece: o, calm } = build(look, q, tri), n = o.p.length / 3, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), nn = new Int8Array(n * 4), r = { n };
  o.w.forEach((w, i) => { let left = 255; w.forEach(([j, v], k) => { si[i * 4 + k] = j; const b = Math.round(v * 255); sw[i * 4 + k] = b; left -= b; }); sw[i * 4] += left; });
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nn[i * 4 + k] = Math.round(clamp(o.n[i * 3 + k], -1, 1) * 127);
  if (calm) { r.calmP = new Float32Array(n * 3); r.calmN = new Float32Array(n * 3); r.calmP.set(calm.p, calm.at); r.calmN.set(calm.n, calm.at); } // how the face moves when a smile is let go
  return Object.assign(r, { p: Float32Array.from(o.p), nn, c: Uint8Array.from(o.c, v => Math.round(Math.sqrt(clamp(v, 0, 1)) * 255)), s: Float32Array.from(o.s), t: Float32Array.from(o.t), si, sw, ix: n > 65535 ? Uint32Array.from(o.ix) : Uint16Array.from(o.ix) });
}

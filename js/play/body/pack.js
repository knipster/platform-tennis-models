// A player's shape as plain typed arrays, ready for the graphics card. No drawing code, so a worker can make one while the page goes on.
import { build } from './build.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function pack(look, q, tri) {
  const { piece: o, calm } = build(look, q, tri), n = o.p.length / 3, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), nn = new Int8Array(n * 4), c = new Uint8Array(n * 3), r = { n };
  const ow = o.w, on = o.n, oc = o.c;
  for (let i = 0; i < n; i++) {
    const w = ow[i], o4 = i * 4, o3 = i * 3;
    let left = 255;
    for (let k = 0; k < w.length; k++) { si[o4 + k] = w[k][0]; const b = (w[k][1] * 255 + 0.5) | 0; sw[o4 + k] = b; left -= b; }
    sw[o4] += left;
    nn[o4] = Math.round(clamp(on[o3], -1, 1) * 127);
    nn[o4 + 1] = Math.round(clamp(on[o3 + 1], -1, 1) * 127);
    nn[o4 + 2] = Math.round(clamp(on[o3 + 2], -1, 1) * 127);
    c[o3] = Math.round(Math.sqrt(clamp(oc[o3], 0, 1)) * 255);
    c[o3 + 1] = Math.round(Math.sqrt(clamp(oc[o3 + 1], 0, 1)) * 255);
    c[o3 + 2] = Math.round(Math.sqrt(clamp(oc[o3 + 2], 0, 1)) * 255);
  }
  if (calm) { r.calmP = new Float32Array(n * 3); r.calmN = new Float32Array(n * 3); r.calmP.set(calm.p, calm.at); r.calmN.set(calm.n, calm.at); } // how the face moves when a smile is let go
  return Object.assign(r, { p: o.p instanceof Float32Array ? o.p : new Float32Array(o.p), nn, c, s: o.s instanceof Float32Array ? o.s : new Float32Array(o.s), t: o.t instanceof Float32Array ? o.t : new Float32Array(o.t), si, sw, ix: (o.ix instanceof Uint16Array || o.ix instanceof Uint32Array) ? o.ix : (n > 65535 ? new Uint32Array(o.ix) : new Uint16Array(o.ix)) });
}

// Between points: everybody walks to where the next one starts. Worked out ahead, beside the page like the points themselves (see crew.js).
import { FPS, POSE, I } from './motion.js';
import { F, heading, inside, place, poses, shoulders, toWorld } from './arm.js';

const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _arm = new Float64Array(8), _o = new Float64Array(F.N), _o2 = new Float64Array(F.N);
// is this arm inside the trunk or the head, or up against the other one (which is mirrored: its x runs the other way)?
function bumps(o, s, other) {
  if (inside(o[3], o[4], o[5], s, 0) > 0.03 || inside((o[3] + o[6]) / 2, (o[4] + o[7]) / 2, (o[5] + o[8]) / 2, s, 0.04) > 0.03 || inside(o[6], o[7], o[8], s, 0.02) > 0.03 || inside(o[9], o[10], o[11], s, 0.02) > 0.03) return true; if (!other) return false;
  for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) { let d = 0; for (let k = 0; k < 3; k++) { const a = o[3 + k] + (o[6 + k] - o[3 + k]) * i / 5, b = (other[3 + k] + (other[6 + k] - other[3 + k]) * j / 5) * (k ? 1 : -1); d += (a - b) ** 2; } if (d < (0.27 * s) ** 2) return true; } return false;
}
const PACE = 4.6; // ft/s
export function between(from, to) { // four poses each, as [pose, scale, mirrored]
  const go = from.map((a, n) => { const A = a[0], B = to[n][0], dx = B[I.pel] - A[I.pel], dz = B[I.pel + 2] - A[I.pel + 2], D = Math.hypot(dx, dz); return { A, B, dx, dz, D, T: D < 0.6 ? 0.9 : D / PACE + 1, wait: 0, s: to[n][1], m: to[n][2] ? -1 : 1 }; });
  // partners whose ways cross: the one with less far to go lets the other pass
  const at = (g, t) => { const k = sm((t - g.wait) / g.T); return [g.A[I.pel] + g.dx * k, g.A[I.pel + 2] + g.dz * k]; };
  const gap = (p, q) => { let m = 99; for (let t = 0; t < 12; t += 0.1) { const a = at(p, t), b = at(q, t); m = Math.min(m, Math.hypot(a[0] - b[0], a[1] - b[1])); } return m; };
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const p = go[i], q = go[j]; let best = gap(p, q), who = null, w = 0; for (let k = 0.4; best < 2.4 && k <= 3.2; k += 0.4) for (const g of p.D < q.D ? [p, q] : [q, p]) { const was = g.wait; g.wait = k; const m = gap(p, q); g.wait = was; if (m > best + 0.05) { best = m; who = g; w = k; } } if (who) who.wait = w; }
  const T = Math.max(...go.map(g => g.wait + g.T)) + 0.5, N = Math.ceil(T * FPS) + 1;
  const players = go.map((g) => {
    const { A, B, s, m } = g, held = poses(s), was = A[I.side] || m, half = g.wait + g.T * 0.45, data = new Float32Array(N * POSE), way = Math.atan2(g.dx, g.dz), walks = g.D > 0.6; let yaw = A[I.chest];
    const end = A[I.chest] + wrap(B[I.chest] - A[I.chest]), Y = [], pos = [];
    for (let i = 0; i < N; i++) {
      const t = i / FPS, u = (t - g.wait) / g.T, want = walks && u > -0.06 && u < 0.86 ? way : u >= 0.86 || !walks ? end : A[I.chest]; yaw += clamp(wrap(want - yaw), -1, 1) * (1 - Math.exp(-5.5 / FPS)); Y.push(yaw); pos.push(at(g, t));
    }
    // feet stay where they land, and step when the body has moved on
    const last = N - 58, spot = (i, e) => { i = Math.min(N - 1, i); if (i >= last) { const o = e < 0 ? I.footL : I.footR; return [B[o], B[o + 2], B[o + 3]]; } const y = Y[i], w = 0.40 * s * e; return [pos[i][0] - Math.cos(y) * w, pos[i][1] + Math.sin(y) * w, y - e * 0.16]; };
    const ft = [[I.footL, -1], [I.footR, 1]].map(([o, e]) => ({ e, x: A[o], z: A[o + 2], y: A[o + 3], h: 0, p: 0, up: null }));
    for (let i = 0; i < N; i++) {
      const a = pos[Math.max(0, i - 1)], b = pos[Math.min(N - 1, i + 1)], sp = Math.hypot(b[0] - a[0], b[1] - a[1]) * FPS / 2, need = ft.map(q => { const [x, z, y] = spot(i + 6, q.e); return Math.hypot(x - q.x, z - q.z) + Math.abs(wrap(y - q.y)) * 0.5; });
      for (const j of need[0] > need[1] ? [0, 1] : [1, 0]) { const q = ft[j], o = ft[1 - j]; if (q.up || (o.up && i - o.up.i < o.up.n * 0.92) || need[j] < (i + 6 >= last ? 0.03 : 0.3 + sp * 0.16)) continue; const n = 22, [x, z, y] = spot(i + n + 12, q.e); q.up = { i, n, x0: q.x, z0: q.z, y0: q.y, x, z, dy: wrap(y - q.y) }; }
      for (const q of ft) if (q.up) { const u = (i - q.up.i) / q.up.n, k = sm(u); q.x = lerp(q.up.x0, q.up.x, k); q.z = lerp(q.up.z0, q.up.z, k); q.y = q.up.y0 + q.up.dy * k; q.h = Math.sin(Math.PI * u) * 0.17; q.p = Math.sin(Math.PI * Math.min(1, u * 1.5)) * 0.42 - (u > 0.67 ? 0.18 * Math.sin((u - 0.67) * 9.5) : 0); if (u >= 1) { q.up = null; q.h = q.p = 0; } }
      const y = Y[i], f = [Math.sin(y), Math.cos(y)], stride = ((ft[0].x - ft[1].x) * f[0] + (ft[0].z - ft[1].z) * f[1]) * 0.3, t = i / FPS, side = t < half ? was : m, o = i * POSE, put = (j, ...v) => v.forEach((q, n) => { data[o + j + n] = q; });
      const bob = Math.abs(stride) * 0.12; put(I.pel, pos[i][0], 2.95 * s - bob, pos[i][1]); put(I.hip, y); put(I.chest, y + stride * 0.25); put(I.lean, f[0] * (0.05 + sp * 0.02), f[1] * (0.05 + sp * 0.02)); ft.forEach((q, n) => put(n ? I.footR : I.footL, q.x, q.h, q.z, q.y, q.p));
      put(I.headY, y); put(I.headP, 0.03);
      // the arms hang and swing against the legs, the paddle by the leg. Someone who plays the next point with the other hand passes it over in front of them
      const sw = clamp(stride * side, -0.5, 0.5), swap = was !== m ? 1 - sm((Math.abs(t - half) - 0.12) / 0.55) : 0; put(I.side, side); put(I.arm, ...held.rest); put(I.free, ...held.free); data[o + I.arm] += sw * 0.42; data[o + I.arm + 3] += Math.max(0, sw) * 0.3; data[o + I.free] -= sw * 0.7; data[o + I.free + 3] += Math.max(0, -sw) * 0.5;
      if (swap > 0) for (let j = 0; j < 8; j++) { data[o + I.arm + j] = lerp(data[o + I.arm + j], held.pass[j], swap); data[o + I.free + j] = lerp(data[o + I.free + j], lerp(held.passFree[j], held.pass[j], 0.45 * Math.max(0, 1 - Math.abs(t - half) / 0.2)), swap); }
      // out of the last pose and into the first one
      const k0 = 1 - sm(t / 0.85), k1 = sm((t - T + 0.7) / 0.7); for (const [Q, k] of [[A, k0], [B, k1]]) if (k > 0) for (let j = 0; j < POSE; j++) if (!(Q === A && j >= I.footL && j < I.pad) && j !== I.side) { const v = data[o + j]; data[o + j] = v + (j === I.hip || j === I.chest || j === I.headY || j === I.footL + 3 || j === I.footR + 3 ? wrap(Q[j] - v) : Q[j] - v) * k; }
    }
    // an arm on its way between two poses may cut through the body or the other arm: it swings out as far as it must, and eases there and back
    const trunk = (o) => shoulders(data[o], data[o + 1], data[o + 2], data[o + I.lean], data[o + I.lean + 1], data[o + I.chest], data[o + I.tip], s, data[o + I.side]), load = (o, at, more = 0) => { for (let j = 0; j < 8; j++) _arm[j] = data[o + at + j]; _arm[1] += more; return place(_arm, s, at === I.arm ? _o : _o2); };
    for (const at of [I.free, I.arm]) {
      const need = new Float32Array(N); let any = false; for (let i = 0; i < N; i++) { const o = i * POSE, other = load(o, at === I.free ? I.arm : I.free); let k = 0; while (k < 0.9 && bumps(load(o, at, k), s, at === I.free ? other : null)) k += 0.04; if (k) { need[i] = k; any = true; } }
      if (any) { const W = 14, far = need.map((_, i) => { let m = 0; for (let j = Math.max(0, i - W); j <= Math.min(N - 1, i + W); j++) m = Math.max(m, need[j]); return m; }); for (let i = 0; i < N; i++) { let v = 0; for (let j = -W; j <= W; j++) v += far[clamp(i + j, 0, N - 1)]; data[i * POSE + at + 1] += v / (2 * W + 1) * sm(Math.min(i, N - 1 - i) / 10); } }
    }
    for (let i = 0; i < N; i++) { // where that brings the paddle and the free hand
      const o = i * POSE, T3 = trunk(o), put = (j, ...v) => v.forEach((q, n) => { data[o + j + n] = q; });
      load(o, I.arm); put(I.pad, ...toWorld(T3, _o, F.P)); put(I.ax, ...heading(T3, _o, F.a)); put(I.face, ...heading(T3, _o, F.f)); load(o, I.free); put(I.off, ...toWorld(T3, _o2, F.G, -1));
    }
    return data;
  });
  return { T, frames: N, players };
}

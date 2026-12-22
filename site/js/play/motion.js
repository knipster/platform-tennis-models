// Turns a point (see docs/POINT_FORMAT.md) into a pose for every player at every sixtieth of a second:
// where the body is, which way it faces, where each foot stands, and where both hands are.
// Everything is worked out once, so the point can be scrubbed, slowed down or run backwards.
import { BallPath, G } from './path.js';
import { strokeOf } from './strokes.js';
export const FPS = 60;
// one pose: pelvis xyz, hip turn, shoulder turn, lean x z, left foot x y z turn pitch, right foot x y z turn pitch,
//           paddle xyz, paddle axis xyz, paddle face xyz, free hand xyz, head turn, head pitch
export const POSE = 31, I = { pel: 0, hip: 3, chest: 4, lean: 5, footL: 7, footR: 12, pad: 17, ax: 20, face: 23, off: 26, headY: 29, headP: 30 };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), RAD = Math.PI / 180;
const fwd = (y) => [Math.sin(y), Math.cos(y)], right = (y) => [-Math.cos(y), Math.sin(y)];
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };

// monotone curve through [t, x, z] keys: a player who stands still really stands still
function track(keys, j) {
  const t = keys.map(k => k[0]), y = keys.map(k => k[j]), n = t.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (t[i + 1] - t[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (q) => { if (q <= t[0]) return y[0]; if (q >= t[n - 1]) return y[n - 1]; let i = 0; while (q > t[i + 1]) i++; const h = t[i + 1] - t[i], u = (q - t[i]) / h, a = u * u * (3 - 2 * u); return y[i] + (y[i + 1] - y[i]) * a + h * (m[i] * (u * (1 - u) * (1 - u)) - m[i + 1] * (u * u * (1 - u))); };
}
function blur(a, s) { const w = Math.ceil(s * 3), k = []; let sum = 0; for (let i = -w; i <= w; i++) { const g = Math.exp(-0.5 * (i / s) ** 2); k.push(g); sum += g; } const L = a.length - 1, out = new Array(L + 1); for (let i = 0; i <= L; i++) { let v = 0; for (let j = -w; j <= w; j++) { const q = i + j; v += a[q < 0 ? 0 : q > L ? L : q] * k[j + w]; } out[i] = v / sum; } return out; }
// keys of [t, ...numbers], smooth through every key
function keyed(K, t, get, n) {
  if (t <= K[0][0]) return get(K[0]); const L = K.length - 1; if (t >= K[L][0]) return get(K[L]); let i = 0; while (t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, A = get(a), B = get(b), P = i ? get(K[i - 1]) : A, Q = i < L - 1 ? get(K[i + 2]) : B, pt = i ? K[i - 1][0] : a[0] - h, qt = i < L - 1 ? K[i + 2][0] : b[0] + h, u2 = u * u, u3 = u2 * u, out = [];
  for (let j = 0; j < n; j++) { const ma = i ? (B[j] - P[j]) / (b[0] - pt) : 0, mb = i < L - 1 ? (Q[j] - A[j]) / (qt - a[0]) : 0; out.push((2 * u3 - 3 * u2 + 1) * A[j] + (u3 - 2 * u2 + u) * h * ma + (3 * u2 - 2 * u3) * B[j] + (u3 - u2) * h * mb); } return out;
}

const PATHS = new WeakMap(); // a point's flight, kept so that working out its players one by one does not repeat it
export function bake(point, only = null) { // only: work out one player, by id, so a long point can be prepared a little at a time
  const ball = PATHS.get(point) || new BallPath(point.ball), T = point.length || ball.end + 2, N = Math.ceil(T * FPS) + 1, hits = point.ball.filter(e => e.type === 'hit'), toss = point.ball.find(e => e.type === 'toss');
  PATHS.set(point, ball); const midway = point.ball[0].type === 'air'; // the film starts in the middle of a rally
  const bx = []; for (let i = 0; i < N; i++) bx.push(ball.at(clamp(i / FPS, ball.start, ball.end)));
  const players = point.players.filter(p => !only || p.id === only).map((pl) => {
    const s = (pl.height || 5.8) / 5.8, m = pl.hand === 'left' ? -1 : 1, F0 = pl.end === 'near' ? Math.PI : 0, data = new Float32Array(N * POSE);
    const kx = track(pl.track, 1), kz = track(pl.track, 2); let X = [], Z = []; for (let i = 0; i < N; i++) { X.push(kx(i / FPS)); Z.push(kz(i / FPS)); } X = blur(X, 4); Z = blur(Z, 4);
    const vel = (i) => { const a = clamp(i - 1, 0, N - 1), b = clamp(i + 1, 0, N - 1); return [(X[b] - X[a]) * FPS / (b - a || 1), (Z[b] - Z[a]) * FPS / (b - a || 1)]; };
    // this player's swings, each with the frame it is made in
    const mine = [...hits.filter(e => e.by === pl.id), ...(point.gestures || []).filter(g => g.by.includes(pl.id)).map(g => ({ ...g, stroke: g.type }))].map(e => {
      const d = strokeOf(e.stroke), g = e.type === 'hit' ? ball.around(e.t) : null; let phi = F0;
      if (g) phi = F0 + clamp(wrap(Math.atan2(g.out[0], g.out[2]) - F0), -0.6, 0.6); else phi = Math.atan2(e.at[0] - X[Math.round(e.t * FPS)], e.at[2] - Z[Math.round(e.t * FPS)]);
      const keys = d.keys(e.at[1] / 1); const n = g ? norm(g.out.map((q, k) => q - (g.into?.[k] ?? 0))) : null; return { t: e.t, d, phi, keys, at: e.at, n, a: keys[0][0], b: keys.at(-1)[0], hit: !!g };
    });
    const near = (t) => mine.find(k => t > k.t + k.a - 0.35 && t < k.t + k.b + 0.45), next = (t) => hits.find(e => e.t > t);
    const others = hits.filter(e => point.players.find(p => p.id === e.by).end !== pl.end);
    // which way to look and turn
    const face = [], chest = [], hip = []; let f = F0; const first = mine.find(k => k.d === strokeOf('serve'));
    for (let i = 0; i < N; i++) {
      const t = i / FPS, b = bx[i], dx = b[0] - X[i], dz = b[2] - Z[i], nx = next(t), my = nx?.by === pl.id, lim = my && !(first && t < first.t) ? 2.7 : 1.05; let want = Math.hypot(dx, dz) > 2.5 ? F0 + clamp(wrap(Math.atan2(dx, dz) - F0), -lim, lim) : f; if (!nx) want = t > ball.end + 0.5 && pl.rest != null ? pl.rest * RAD : want;
      f += wrap(want - f) * (1 - Math.exp(-7 / FPS)); face.push(f);
      const v = vel(i), sp = Math.hypot(...v), k = near(t); let h = f, c = f;
      if (sp > 1) { const r = wrap(Math.atan2(v[0], v[1]) - f), w = sm((sp - 2) / 8); if (Math.abs(r) < 1.9) h = f + clamp(r, -1.35, 1.35) * w; else h = f + wrap(r - Math.PI) * w * 0.5; c = f + (h - f) * 0.35; }
      if (k) { const u = t - k.t, w = sm((u - k.a + 0.35) / 0.35) * (1 - sm((u - k.b) / 0.45)), turn = keyed(k.keys, u, q => [q[3]], 1)[0] * RAD * m; const wf = w; c += wrap(k.phi - turn - c) * w; h += wrap(k.phi - turn * 0.62 - h) * wf; }
      hip.push(h); chest.push(c);
    }
    const uw = (a) => { for (let i = 1; i < a.length; i++) a[i] = a[i - 1] + wrap(a[i] - a[i - 1]); return a; }; const H = blur(uw(hip), 2.4), C = blur(uw(chest), 1.4), FC = uw(face);
    // feet: a foot stays where it lands until the body has moved on, then steps to where it will be needed
    const wide = (i) => { const t = i / FPS, k = near(t), sp = Math.hypot(...vel(i)); return ((t < 0.2 && !midway) || (!next(t) && t > ball.end + 0.6) ? 0.42 : k ? 0.72 : 0.72 - 0.4 * sm((sp - 3) / 8)) * s; };
    const home = (i, e) => { i = clamp(Math.round(i), 0, N - 1); const r = right(H[i]), w = wide(i) * e; return [X[i] + r[0] * w, Z[i] + r[1] * w, H[i] - e * 0.22]; };
    const mk = (e) => { const [x, z, y] = home(0, e); return { e, x, z, y, h: 0, p: 0, up: null }; }, ft = [mk(-1), mk(1)], feet = [];
    for (let i = 0; i < N; i++) {
      const v = vel(i), sp = Math.hypot(...v); const need = ft.map(q => { const [x, z, y] = home(i + 5, q.e); return Math.hypot(x - q.x, z - q.z) + Math.abs(wrap(y - q.y)) * 0.55; });
      for (const j of need[0] > need[1] ? [0, 1] : [1, 0]) { const q = ft[j], o = ft[1 - j]; if (q.up || (o.up && (i - o.up.i) / o.up.n < (sp > 6 ? 0.62 : 0.95))) continue; if (need[j] < 0.42 + 0.085 * sp) continue; const n = Math.round(clamp(0.27 - 0.006 * sp, 0.18, 0.27) * FPS), [x, z, y] = home(i + n + Math.min(8, sp * 0.7), q.e); q.up = { i, n, x0: q.x, z0: q.z, y0: q.y, x, z, y: q.y + wrap(y - q.y) }; }
      for (const q of ft) if (q.up) { const u = (i - q.up.i) / q.up.n, k = sm(u), run = sm((sp - 4) / 9); q.x = q.up.x0 + (q.up.x - q.up.x0) * k; q.z = q.up.z0 + (q.up.z - q.up.z0) * k; q.y = q.up.y0 + (q.up.y - q.up.y0) * k; q.h = Math.sin(Math.PI * u) * (0.16 + 0.42 * run); q.p = Math.sin(Math.PI * Math.min(1, u * 1.5)) * (0.25 + 0.75 * run) - (u > 0.67 ? run * 0.3 * Math.sin((u - 0.67) * 9.5) : 0); if (u >= 1) { q.up = null; q.h = q.p = 0; } }
      feet.push(ft.map(q => [q.x, q.h, q.z, q.y, q.p]));
    }
    // height of the hips: low and ready, lower for low balls, tall overhead, and a small hop as the other side hits
    let py = []; const hop = []; for (let i = 0; i < N; i++) {
      const t = i / FPS, sp = Math.hypot(...vel(i)), k = near(t); let y = t < 0.4 && !midway ? 2.93 : 2.72 + 0.08 * sm((sp - 4) / 6); if (!next(t) && t > ball.end + 0.4) y = 2.95;
      if (k) { const u = t - k.t, w = sm((u - k.a + 0.2) / 0.4) * (1 - sm((u - 0.1) / 0.4)), h = k.at[1]; if (k.hit) y += (h > 6 ? 0.2 + (h - 7) * (h > 7.5 ? 0.3 : 0.1) : -Math.max(0, 3.2 - h) * 0.42 - k.d.low * 0.18) * w; else y = 2.95; }
      let j = 0; for (const e of others) { const u = (t - e.t + 0.16) / 0.27; if (u > 0 && u < 1 && !(k && Math.abs(t - k.t) < 0.5) && sp < 9) j = Math.sin(Math.PI * u); } hop.push(j); py.push(y - 0.05 * j);
    } py = blur(py, 5);
    for (let i = 0; i < N; i++) {
      const t = i / FPS, o = i * POSE, v = vel(i), v2 = vel(clamp(i + 6, 0, N - 1)), v1 = vel(clamp(i - 6, 0, N - 1)), acc = [(v2[0] - v1[0]) * 5, (v2[1] - v1[1]) * 5], sp = Math.hypot(...v), k = near(t), hp = hop[i] * 0.13, live = !!next(t) || t < ball.end + 0.4;
      const c = C[i], fc = fwd(c), rc = right(c), root = [X[i], 0, Z[i]], put = (j, ...a) => a.forEach((q, n) => { data[o + j + n] = q; });
      const L = (yaw, q) => { const f = fwd(yaw), r = right(yaw), x = q[0] * m; return [r[0] * x + f[0] * q[2], q[1], r[1] * x + f[1] * q[2]]; }, W = (yaw, q) => { const d = L(yaw, q); return [root[0] + d[0], d[1], root[2] + d[2]]; };
      // lean: into the run, and forward over the feet when ready
      const crouch = clamp((2.95 - py[i]) / 0.35, 0, 2.2), lean = [fc[0] * (0.10 + 0.20 * crouch) + clamp(acc[0] * 0.011 + v[0] * 0.012, -0.4, 0.4), fc[1] * (0.10 + 0.20 * crouch) + clamp(acc[1] * 0.011 + v[1] * 0.012, -0.4, 0.4)];
      const back = -0.16 * crouch, fh = fwd(H[i]), bob = sp > 5 ? Math.abs(Math.sin(i * 0.17)) * 0.05 : Math.sin(i * 0.05 + pl.id.charCodeAt(0)) * 0.012;
      put(I.pel, X[i] + fh[0] * back, py[i] * s + hp * 0.8 + bob, Z[i] + fh[1] * back); put(I.hip, H[i]); put(I.chest, c); put(I.lean, ...lean);
      for (const [j, q] of [[I.footL, feet[i][0]], [I.footR, feet[i][1]]]) put(j, q[0], q[1] + hp, q[2], q[3], q[4] + hp * 1.5);
      // paddle: up in front between shots, then through the swing, and exactly on the ball at contact
      const pump = sp > 5 ? Math.sin(i * 0.17) * 0.22 * sm((sp - 5) / 5) : 0, tall = py[i] / 2.72;
      const rest = Math.max(midway ? 0 : 1 - sm((t - 0.1) / 0.6), sm((t - ball.end - 0.4) / 0.7)), mix = (a, b, w) => a.map((q, j) => q + (b[j] - q) * w);
      let P = W(c, mix([0.3, 3.75 * tall * s, 1.35 + pump * 0.6], [0.8, 2.1 * s, 0.75], rest)), A = L(c, mix([-0.42, 0.85, 0.3], [0.15, -0.35, 0.9], rest)), O = null, wO = 0, N3 = L(c, mix([0, -0.25, 1], [-1, 0, 0.05], rest));
      if (first && t < first.t - 0.9) { P = W(c, [0.45, 3.2 * s, 1.35]); A = L(c, [-0.25, 0.4, 0.88]); N3 = L(c, [0, -0.9, 0.4]); }
      if (sp > 7 || rest > 0) { O = W(c, mix([-0.95, 3.35 * s, 0.55 - pump * 3], [-0.8, 2.45 * s, 0.2 + pump], rest)); wO = Math.max(sm((sp - 7) / 4), rest); }
      if (k) {
        const u = t - k.t, w = sm((u - k.a + 0.35) / 0.35) * (1 - sm((u - k.b) / 0.45)), q = keyed(k.keys, u, g => [...g[1], ...g[2]], 6), p1 = W(k.phi, q.slice(0, 3)), a1 = L(k.phi, q.slice(3)), sg = k.d.back ? -1 : 1;
        // carry the small difference between the drawn swing and the real contact point through the swing
        const ci = clamp(Math.round(k.t * FPS), 0, N - 1), kc = k.keys.find(g => g[0] === 0), cd = L(k.phi, kc[1]), cr = k.t * FPS - ci, vx = vel(ci), cx = X[ci] + vx[0] * cr / FPS, cz = Z[ci] + vx[1] * cr / FPS, e = [k.at[0] - cx - cd[0], k.at[1] - cd[1], k.at[2] - cz - cd[2]], g = Math.exp(-((u / (u < 0 ? 0.24 : 0.2)) ** 2));
        // near contact the paddle keeps to the ball, not to the moving feet
        const slide = [cx - X[i], cz - Z[i]], ks = Math.exp(-((u / 0.07) ** 2)); for (let j = 0; j < 3; j++) p1[j] += e[j] * g; p1[0] += slide[0] * ks; p1[2] += slide[1] * ks;
        for (let j = 0; j < 3; j++) { P[j] += (p1[j] - P[j]) * w; A[j] += (a1[j] - A[j]) * w; }
        const fl = norm([q[3] * m, q[4], q[5]]); let nl = k.d === strokeOf('serve') || k.d === strokeOf('overhead') || k.d === strokeOf('tap') ? [0, -fl[2], fl[1]] : [-fl[2] * sg * m, 0, Math.abs(fl[0]) + 0.3]; if (Math.hypot(...nl) < 0.2) nl = [0, 0, 1]; let n1 = (() => { const f = fwd(k.phi), r = right(k.phi), z = norm(nl); return [r[0] * z[0] + f[0] * z[2], z[1], r[1] * z[0] + f[1] * z[2]]; })(); if (k.n) { const b = Math.exp(-((u / 0.07) ** 2)); n1 = norm(n1.map((z, j) => z + (k.n[j] - z) * b)); }
        N3 = N3.map((z, j) => z + (n1[j] - z) * w);
        const oa = k.keys.filter(g => g[4]); if (oa.length) { const lo = oa[0][0], r = W(k.phi, keyed(oa, u, g => g[4], 3)), y = w * (k.d.back ? sm((u - lo + 0.12) / 0.12) : 1); O = O ? O.map((z, j) => z + (r[j] - z) * y) : r; wO = wO + (1 - wO) * y; }
      }
      A = norm(A); const dn = N3[0] * A[0] + N3[1] * A[1] + N3[2] * A[2]; N3 = norm(N3.map((z, j) => z - A[j] * dn));
      // the server's free hand carries the ball up and lets it go
      if (first && toss && toss.by === pl.id && t < first.t - 0.2) { const b = toss.at, hold = W(c, [0.25, 3.15 * s, 1.75]), r = t < toss.t ? sm((t - toss.t + 0.34) / 0.34) : 1, up = t > toss.t ? Math.min(0.9, (t - toss.t) * 5) : 0, g = [0, 1, 2].map(j => hold[j] + (b[j] - hold[j]) * r); g[1] += up - 0.12; const rel = sm((t - toss.t - 0.12) / 0.25); O = O && t > toss.t ? g.map((z, j) => z + (O[j] - z) * rel) : g; wO = 1; }
      const throat = [0, 1, 2].map(j => P[j] - A[j] * 0.52 + N3[j] * 0.0); O = O ? O.map((z, j) => throat[j] + (z - throat[j]) * wO) : throat;
      put(I.pad, ...P); put(I.ax, ...A); put(I.face, ...N3); put(I.off, ...O);
      // eyes on the ball
      const b = bx[i], eye = [X[i], 5.1 * s, Z[i]], dx = b[0] - eye[0], dz = b[2] - eye[2], D = Math.hypot(dx, dz), hy = (live ? clamp(wrap((D > 1.2 ? Math.atan2(dx, dz) : c) - c), -1.25, 1.25) : 0), hpit = live ? clamp(Math.atan2(b[1] - eye[1], Math.max(D, 1.5)), -0.75, 0.95) : 0; put(I.headY, c + hy); put(I.headP, hpit);
    }
    // settle the head and hands so nothing snaps
    for (const j of [I.headY, I.headP]) { const a = []; for (let i = 0; i < N; i++) { const z = data[i * POSE + j], p = a.at(-1) ?? z; a.push(p + clamp(z - p, -0.13, 0.13)); } const q = blur(a, 4); q.forEach((z, i) => { data[i * POSE + j] = z; }); }
    return { ...pl, scale: s, data, swings: mine };
  });
  // the ball in the server's hand before the toss
  const held = toss ? players.find(p => p.id === toss.by) : null;
  const ballAt = (t, out = [0, 0, 0]) => { if (held && t < toss.t) { const o = Math.min(N - 1, Math.max(0, Math.round(t * FPS))) * POSE + I.off; for (let j = 0; j < 3; j++) out[j] = held.data[o + j]; out[1] += 0.12; return out; } return ball.at(Math.min(t, ball.end), out); };
  return { length: T, frames: N, players, ball, ballAt, hits };
}

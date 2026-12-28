// Turns a point (see docs/POINT_FORMAT.md) into a pose for every player at every sixtieth of a second:
// where the body is, which way it faces, where each foot stands, and the angle of every joint in both arms.
// Everything is worked out once, so the point can be scrubbed, slowed down or run backwards.
import { BallPath, G } from './path.js';
import { swingOf } from './strokes.js';
import { REACH, F, D as RAD, place, shoulders, toBody, turnIn, toWorld, heading, between, learn, wish, along, poses, follow, tidy, within, nearArm, clear } from './arm.js';
export const FPS = 60;
// one pose: pelvis xyz, hip turn, shoulder turn, lean x z, left foot x y z turn pitch, right foot x y z turn pitch,
//           paddle xyz, paddle axis xyz, paddle face (palm side) xyz, free hand xyz, head turn, head pitch,
//           paddle side (1 right-handed, -1 left-handed, 0 not holding one), shoulder tip, paddle arm and free arm (eight angles each, see arm.js), 1 with both hands on the handle
export const POSE = 50, I = { pel: 0, hip: 3, chest: 4, lean: 5, footL: 7, footR: 12, pad: 17, ax: 20, face: 23, off: 26, headY: 29, headP: 30, side: 31, tip: 32, arm: 33, free: 41, both: 49 };

const HANDS = 0.32; // from the middle of one hand to the middle of the other, on a two-handed grip
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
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
// smooth through every key of a swing
export function keyed(K, t, get, n) {
  if (t <= K[0].t) return get(K[0]); const L = K.length - 1; if (t >= K[L].t) return get(K[L]); let i = 0; while (t > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], h = b.t - a.t, u = (t - a.t) / h, A = get(a), B = get(b), P = i ? get(K[i - 1]) : A, Q = i < L - 1 ? get(K[i + 2]) : B, pt = i ? K[i - 1].t : a.t - h, qt = i < L - 1 ? K[i + 2].t : b.t + h, u2 = u * u, u3 = u2 * u, out = [];
  for (let j = 0; j < n; j++) { const ma = i ? (B[j] - P[j]) / (b.t - pt) : 0, mb = i < L - 1 ? (Q[j] - A[j]) / (qt - a.t) : 0; out.push((2 * u3 - 3 * u2 + 1) * A[j] + (u3 - 2 * u2 + u) * h * ma + (3 * u2 - 2 * u3) * B[j] + (u3 - u2) * h * mb); } return out;
}

// which way the face looks as it meets the ball: along the change in the ball's flight, if the hit is flat. Overheads and serves are brushed,
// so there the ball's own way in counts for half
export const faceFor = (d, out, into) => norm(out.map((q, k) => q - (into?.[k] ?? 0) * (d.kind === 'over' ? 0.5 : 1)));
const PATHS = new WeakMap(); // a point's flight, kept so that working out its players one by one does not repeat it
export function bake(point, only = null, as = null) { const g = baking(point, only, as); let r; while (!(r = g.next()).done); return r.value; }
// the same, stopping every few milliseconds so a long point can be prepared between frames. only: work out one player, by id. as: { height, swings } of whoever takes that part
export function* baking(point, only = null, as = null) {
  const ball = PATHS.get(point) || new BallPath(point.ball), T = point.length || ball.end + 2, N = Math.ceil(T * FPS) + 1, hits = point.ball.filter(e => e.type === 'hit'), toss = point.ball.find(e => e.type === 'toss');
  PATHS.set(point, ball); const midway = point.ball[0].type === 'air'; // the film starts in the middle of a rally
  const bx = []; for (let i = 0; i < N; i++) bx.push(ball.at(clamp(i / FPS, ball.start, ball.end)));
  const players = []; for (const part of point.players.filter(p => !only || p.id === only)) {
    const pl = as ? { ...part, height: as.height, swings: as.swings } : part;
    const s = (pl.height || 5.8) / 5.8, m = pl.hand === 'left' ? -1 : 1, F0 = pl.end === 'near' ? Math.PI : 0, data = new Float32Array(N * POSE);
    const kx = track(pl.track, 1), kz = track(pl.track, 2); let X = [], Z = []; for (let i = 0; i < N; i++) { X.push(kx(i / FPS)); Z.push(kz(i / FPS)); } X = blur(X, 4); Z = blur(Z, 4);
    const vel = (i) => { const a = clamp(i - 1, 0, N - 1), b = clamp(i + 1, 0, N - 1); return [(X[b] - X[a]) * FPS / (b - a || 1), (Z[b] - Z[a]) * FPS / (b - a || 1)]; };
    // this player's swings, each with the frame it is made in
    const mine = [...hits.filter(e => e.by === pl.id), ...(point.gestures || []).filter(g => g.by.includes(pl.id)).map(g => ({ ...g, stroke: g.type }))].map(e => {
      const d = swingOf(e.stroke, e.at[1], pl.swings), g = e.type === 'hit' ? ball.around(e.t) : null; let phi = F0;
      if (g) phi = F0 + clamp(wrap(Math.atan2(g.out[0], g.out[2]) - F0), -0.6, 0.6); else phi = Math.atan2(e.at[0] - X[Math.round(e.t * FPS)], e.at[2] - Z[Math.round(e.t * FPS)]);
      const keys = d.keys(e.at[1]); const n = g ? faceFor(d, g.out, g.into) : null; return { t: e.t, d, phi, keys, at: e.at, n, a: keys[0].t, b: keys.at(-1).t, hit: !!g };
    });
    // how far into swing k the player is: 0 before and after, 1 through it. Two swings close together run into each other
    const into = (k, t) => { const u = t - k.t; return sm((u - k.a + 0.35) / 0.35) * (1 - sm((u - k.b) / 0.45)); }, all = (t) => mine.filter(k => t > k.t + k.a - 0.35 && t < k.t + k.b + 0.45), near = (t) => { const l = all(t); return l.length < 2 ? l[0] : l.reduce((p, k) => Math.abs(k.t - t) < Math.abs(p.t - t) ? k : p); }, next = (t) => hits.find(e => e.t > t);
    const others = hits.filter(e => point.players.find(p => p.id === e.by).end !== pl.end);
    // which way to look and turn
    const face = [], chest = [], hip = []; let f = F0; const first = mine.find(k => k.d.stroke === 'serve');
    for (let i = 0; i < N; i++) {
      const t = i / FPS, b = bx[i], dx = b[0] - X[i], dz = b[2] - Z[i], nx = next(t), my = nx?.by === pl.id, lim = my && !(first && t < first.t) ? 2.7 : 1.05; let want = Math.hypot(dx, dz) > 2.5 ? F0 + clamp(wrap(Math.atan2(dx, dz) - F0), -lim, lim) : f; if (!nx) want = t > ball.end + 0.5 && pl.rest != null ? pl.rest * RAD : want;
      f += wrap(want - f) * (1 - Math.exp(-7 / FPS)); face.push(f);
      const v = vel(i), sp = Math.hypot(...v); let h = f, c = f;
      if (sp > 1) { const r = wrap(Math.atan2(v[0], v[1]) - f), w = sm((sp - 2) / 8); if (Math.abs(r) < 1.9) h = f + clamp(r, -1.35, 1.35) * w; else h = f + wrap(r - Math.PI) * w * 0.5; c = f + (h - f) * 0.35; }
      for (const k of all(t)) { const w = into(k, t), turn = keyed(k.keys, t - k.t, q => [q.turn], 1)[0] * RAD * m; c += wrap(k.phi - turn - c) * w; h += wrap(k.phi - turn * 0.62 - h) * w; }
      hip.push(h); chest.push(c);
    }
    const uw = (a) => { for (let i = 1; i < a.length; i++) a[i] = a[i - 1] + wrap(a[i] - a[i - 1]); return a; }; const H = blur(uw(hip), 2.4), C = blur(uw(chest), 1.4), FC = uw(face);
    // feet: a foot stays where it lands until the body has moved on, then steps to where it will be needed
    const wide = (i) => { const t = i / FPS, k = near(t), sp = Math.hypot(...vel(i)); return ((t < 0.2 && !midway) || (!next(t) && t > ball.end + 0.6) ? 0.42 : k ? 0.72 : 0.72 - 0.4 * sm((sp - 3) / 8)) * s; };
    const home = (i, e) => { i = clamp(Math.round(i), 0, N - 1); const r = right(H[i]), w = wide(i) * e, z = Z[i] + r[1] * w; return [X[i] + r[0] * w, first && i < first.t * FPS + 4 ? Math.sign(z) * Math.max(Math.abs(z), 22.68) : z, H[i] - e * 0.22]; }; // a server's toes stay behind the baseline until the hit
    const mk = (e) => { const [x, z, y] = home(0, e); return { e, x, z, y, h: 0, p: 0, up: null }; }, ft = [mk(-1), mk(1)], feet = [];
    for (let i = 0; i < N; i++) {
      const v = vel(i), sp = Math.hypot(...v); const need = ft.map(q => { const [x, z, y] = home(i + 5, q.e); return Math.hypot(x - q.x, z - q.z) + Math.abs(wrap(y - q.y)) * 0.55; });
      for (const j of need[0] > need[1] ? [0, 1] : [1, 0]) { const q = ft[j], o = ft[1 - j]; if (first && i / FPS > first.t - 0.45 && i / FPS < first.t && q.e === m) continue; /* a server's back foot stays down until the hit */ if (q.up || (o.up && (i - o.up.i) / o.up.n < (sp > 6 ? 0.62 : 0.95))) continue; if (need[j] < 0.42 + 0.085 * sp) continue; const n = Math.round(clamp(0.27 - 0.006 * sp, 0.18, 0.27) * FPS), [x, z, y] = home(i + n + Math.min(8, sp * 0.7), q.e); q.up = { i, n, x0: q.x, z0: q.z, y0: q.y, x, z, y: q.y + wrap(y - q.y) }; }
      for (const q of ft) if (q.up) { const u = (i - q.up.i) / q.up.n, k = sm(u), run = sm((sp - 4) / 9); q.x = q.up.x0 + (q.up.x - q.up.x0) * k; q.z = q.up.z0 + (q.up.z - q.up.z0) * k; q.y = q.up.y0 + (q.up.y - q.up.y0) * k; q.h = Math.sin(Math.PI * u) * (0.16 + 0.42 * run); q.p = Math.sin(Math.PI * Math.min(1, u * 1.5)) * (0.25 + 0.75 * run) - (u > 0.67 ? run * 0.3 * Math.sin((u - 0.67) * 9.5) : 0); if (u >= 1) { q.up = null; q.h = q.p = 0; } }
      feet.push(ft.map(q => [q.x, q.h, q.z, q.y, q.p]));
    }
    // height of the hips: low and ready, lower for low balls, tall overhead, and a small hop as the other side hits
    let py = []; const hop = []; for (let i = 0; i < N; i++) {
      const t = i / FPS, sp = Math.hypot(...vel(i)), k = near(t); let y = t < 0.4 && !midway ? 2.93 : 2.72 + 0.08 * sm((sp - 4) / 6); if (!next(t) && t > ball.end + 0.4) y = 2.95;
      if (k) { const u = t - k.t, w = sm((u - k.a + 0.2) / 0.4) * (1 - sm((u - 0.1) / 0.4)), h = k.at[1]; if (k.hit) y += (h > 6 ? 0.2 + (h - 7) * (h > 7.5 ? 0.3 : 0.1) : -Math.max(0, 3.2 - h) * 0.42 - k.d.low * 0.18) * w; else y = 2.95; }
      let j = 0; for (const e of others) { const u = (t - e.t + 0.16) / 0.27; if (u > 0 && u < 1 && !(k && Math.abs(t - k.t) < 0.5) && sp < 9) j = Math.sin(Math.PI * u); } hop.push(j); py.push(y - 0.05 * j);
    } py = blur(py, 5);
    // the body, frame by frame
    const put = (i, j, ...a) => a.forEach((q, n) => { data[i * POSE + j + n] = q; }), pump = [], rests = [];
    for (let i = 0; i < N; i++) {
      const t = i / FPS, v = vel(i), v2 = vel(clamp(i + 6, 0, N - 1)), v1 = vel(clamp(i - 6, 0, N - 1)), acc = [(v2[0] - v1[0]) * 5, (v2[1] - v1[1]) * 5], sp = Math.hypot(...v), hp = hop[i] * 0.13, fc = fwd(C[i]);
      // lean: into the run, and forward over the feet when ready
      const crouch = clamp((2.95 - py[i]) / 0.35, 0, 2.2), lean = [fc[0] * (0.10 + 0.20 * crouch) + clamp(acc[0] * 0.011 + v[0] * 0.012, -0.4, 0.4), fc[1] * (0.10 + 0.20 * crouch) + clamp(acc[1] * 0.011 + v[1] * 0.012, -0.4, 0.4)];
      const back = -0.16 * crouch, fh = fwd(H[i]), bob = sp > 5 ? Math.abs(Math.sin(i * 0.17)) * 0.05 : Math.sin(i * 0.05 + pl.id.charCodeAt(0)) * 0.012; let tip = 0; for (const k of all(t)) tip += (keyed(k.keys, t - k.t, q => [q.tip], 1)[0] * RAD - tip) * into(k, t);
      put(i, I.pel, X[i] + fh[0] * back, py[i] * s + hp * 0.8 + bob, Z[i] + fh[1] * back); put(i, I.hip, H[i]); put(i, I.chest, C[i]); put(i, I.lean, ...lean); put(i, I.side, m, tip);
      for (const [j, q] of [[I.footL, feet[i][0]], [I.footR, feet[i][1]]]) put(i, j, q[0], q[1] + hp, q[2], q[3], q[4] + hp * 1.5);
      pump.push(sp > 5 ? Math.sin(i * 0.17) * sm((sp - 5) / 5) : 0); rests.push(Math.max(midway ? 0 : 1 - sm((t - 0.1) / 0.6), sm((t - ball.end - 0.4) / 0.7)));
    }
    yield;
    const frame = (t, T = {}) => { const u = clamp(t * FPS, 0, N - 1.001), i = Math.floor(u), k = u - i, a = i * POSE, g = (j) => data[a + j] + (data[a + POSE + j] - data[a + j]) * k; return shoulders(g(I.pel), g(I.pel + 1), g(I.pel + 2), g(I.lean), g(I.lean + 1), g(I.chest), g(I.tip), s, m, T); };
    // each swing's keys turned into arms, starting from the moment of contact. If the ball is out of reach the body leans and stretches to it
    const held = poses(s), L = (yaw, q) => along(yaw, q, m);
    for (const k of mine) {
      yield; const root = (t) => { const u = clamp(t * FPS, 0, N - 1.001), i = Math.floor(u), f = u - i; return [X[i] + (X[i + 1] - X[i]) * f, 0, Z[i] + (Z[i + 1] - Z[i]) * f]; }, r0 = root(k.t), cd = along(k.phi, k.keys.find(q => q.t === 0).p, m), miss = k.at.map((v, j) => v - r0[j] - cd[j]);
      k.goal = (q) => wish(frame(k.t + q.t), q, k, root(k.t + q.t), miss);
      k.T = k.keys.map(q => q.t); for (let n = 0; n < 4; n++) {
        const l = learn(k.keys, k.goal, s, k.d, held.ready), off = Math.hypot(...l.left); k.q = l.q; if (off < 0.02 || n === 3) break; const T = frame(k.t), d = [0, 1, 2].map(j => T.X[j] * l.left[0] + T.U[j] * l.left[1] + T.Z[j] * l.left[2]);
        for (let i = Math.max(0, Math.floor((k.t - 0.4) * FPS)); i < Math.min(N, (k.t + 0.5) * FPS); i++) { const u = i / FPS - k.t, w = u < 0 ? sm(1 + u / 0.4) : 1 - sm(u / 0.5), o = i * POSE; data[o + I.lean] += d[0] * 1.15 * w; data[o + I.lean + 1] += d[2] * 1.15 * w; data[o + I.pel + 1] += d[1] * w; }
      }
    }
    // the arms, frame by frame
    const q = new Float64Array(8), qk = new Float64Array(8), qf = new Float64Array(8), O = new Float64Array(F.N), T = {}, serve0 = first && toss && toss.by === pl.id ? first : null, mix = (a, b, w) => a.map((v, j) => v + (b[j] - v) * w), read = (i, at, q) => { for (let j = 0; j < 8; j++) q[j] = data[i * POSE + at + j]; return q; };
    // a softening blur of eight joint angles over time
    const soften = (at, width, from = null) => { for (let j = 0; j < 7; j++) { const a = []; for (let i = 0; i < N; i++) a.push(from ? from[i * 8 + j] : data[i * POSE + at + j]); if (from && !a.some(v => v)) continue; blur(a, width).forEach((z, i) => { data[i * POSE + at + j] = from ? data[i * POSE + at + j] + z : z; }); } };
    const shift = new Float64Array(N * 8); for (let i = 0; i < N; i++) {
      const t = i / FPS, rest = rests[i]; for (let j = 0; j < 8; j++) q[j] = held.ready[j] + (held.rest[j] - held.ready[j]) * rest; q[0] += pump[i] * 0.22; q[3] += pump[i] * 0.1;
      if (first && t < first.t - 0.7) { const w = 1 - sm((t - first.t + 1.4) / 0.7); for (let j = 0; j < 8; j++) q[j] += (held.serve[j] - q[j]) * w; }
      for (const k of all(t)) { const w = into(k, t); between(k.T, k.q, t - k.t, qk); for (let j = 0; j < 8; j++) q[j] += (qk[j] - q[j]) * w; }
      put(i, I.arm, ...q); tidy(q, s); for (let j = 0; j < 7; j++) shift[i * 8 + j] = q[j] - data[i * POSE + I.arm + j];
    } soften(I.arm, 2, shift);
    for (let i = 0; i < N; i++) {
      if (i % 300 === 0) yield;
      const t = i / FPS, sp = Math.hypot(...vel(i)), c = C[i], rest = rests[i], W = (yaw, p) => { const d = L(yaw, p); return [X[i] + d[0], d[1], Z[i] + d[2]]; }; frame(t, T);
      let O3 = null, wO = 0; if (sp > 7 || rest > 0) { O3 = W(c, mix([-0.90, 3.35 * s, 0.55 - pump[i] * 0.6], [-0.78, 2.45 * s, 0.25 + pump[i] * 0.2], rest)); wO = Math.max(sm((sp - 7) / 4), rest); }
      for (const k of all(t)) {
        const u = t - k.t, w = into(k, t), oa = k.keys.filter(g => g.free); if (oa.length) { const lo = oa[0].t, r = W(k.phi, keyed(oa, u, g => g.free, 3)), y = w * (lo > k.a ? sm((u - lo + 0.16) / 0.16) : 1); O3 = O3 ? mix(O3, r, y) : r; wO += (1 - wO) * y; } if (oa.length && oa[0].t > k.a) wO *= 1 - w * (1 - sm((u - oa[0].t + 0.16) / 0.16));
      }
      place(read(i, I.arm, q), s, O); const P = toWorld(T, O, F.P), A = heading(T, O, F.a), N3 = heading(T, O, F.f); let palm = [-0.75, -0.35, -0.1], wn = 0.35;
      // the server's free hand carries the ball up on open fingers and lets it go
      if (serve0 && t < first.t - 0.2) { const b = toss.at, hold = W(c, [0.02, 3.3 * s, 1.70]), r = t < toss.t ? sm((t - toss.t + 0.34) / 0.34) : 1, up = t > toss.t ? Math.min(0.9, (t - toss.t) * 5) : 0, g = mix(hold, b, r); g[1] += up - 0.12; const rel = sm((t - toss.t - 0.12) / 0.25); O3 = O3 && t > toss.t ? mix(g, O3, rel) : g; wO = 1; palm = mix([0, 1, 0.1], palm, rel); wn = 1.2 - 0.85 * rel; }
      // the hand on the throat: flat against the side of the paddle that faces the player's free side
      const hb = toBody(T, [0, 1, 2].map(j => P[j] - A[j] * 0.44 + N3[j] * 0.115), -1), nb = turnIn(T, N3, -1), hand = O3 ? toBody(T, O3, -1) : hb, hold = 1 - wO;
      let two = 0; for (const k of all(t)) if (k.d.both) two += (keyed(k.keys, t - k.t, g => [g.both || 0], 1)[0] - two) * into(k, t); two = clamp(two, 0, 1); // the free hand on the handle, just above the other
      const hp = hb.map((v, j) => v * hold + hand[j] * wO), np = nb.map((v, j) => -v * hold + palm[j] * wO), grip = two > 0 ? toBody(T, [0, 1, 2].map(j => P[j] - A[j] * (REACH - HANDS)), -1) : hp;
      if (i % 2 === 0) follow(qf, s, hp.map((v, j) => v + (grip[j] - v) * two), np.map((v, j) => v + (-nb[j] - v) * two), (wn * wO + 0.9 * hold) * (1 - 0.45 * two), { first: i === 0, near: two > 0.5 ? nearArm(T, O).slice(0, 4) : nearArm(T, O), axis: two > 0 ? [[F.a, ...turnIn(T, A, -1), 1.2 * two], [F.up, 0.62, -0.70, 0.35, 0.7 * two]] : null }); // every other frame will do: it is smoothed below
      put(i, I.both, two); put(i, I.pad, ...P); put(i, I.ax, ...A); put(i, I.face, ...N3); put(i, I.free, ...qf);
      // eyes on the ball
      const b = bx[i], live = !!next(t) || t < ball.end + 0.4, eye = [X[i], (py[i] + 2.15) * s, Z[i]], dx = b[0] - eye[0], dz = b[2] - eye[2], far = Math.hypot(dx, dz), hy = (live ? clamp(wrap((far > 1.2 ? Math.atan2(dx, dz) : c) - c), -1.25, 1.25) : 0), up = live ? clamp(Math.atan2(b[1] - eye[1], Math.max(far, 1.5)), -0.75, 1.0) : 0, hpit = up > 0 ? up * sm((up - 0.12) / 0.55) : up; /* the head stays level, looking ahead, and the eyes do the rest, until the ball is well up */ put(i, I.headY, c + hy); put(i, I.headP, hpit);
    }
    // the free arm is only ever reaching after something, so smooth its joints; then see where the hand came to
    yield; soften(I.free, 3.2); for (let again = 0; again < 5; again++) { yield; shift.fill(0); let any = false; for (let i = 0; i < N; i++) { frame(i / FPS, T); place(read(i, I.arm, q), s, O); within(read(i, I.free, qf)); const was = Float64Array.from(qf); if (clear(qf, s, data[i * POSE + I.both] > 0.5 ? nearArm(T, O).slice(0, 4) : nearArm(T, O))) { any = true; for (let j = 0; j < 7; j++) shift[i * 8 + j] = qf[j] - was[j]; } }
    yield; if (!any) break; soften(I.free, 2.2, shift); } for (let i = 0; i < N; i++) { frame(i / FPS, T); within(read(i, I.free, qf)); put(i, I.free, ...qf); put(i, I.off, ...toWorld(T, place(qf, s, O), F.G, -1)); }
    // settle the head so nothing snaps
    for (const j of [I.headY, I.headP]) { const a = []; for (let i = 0; i < N; i++) { const z = data[i * POSE + j], p = a.at(-1) ?? z; a.push(p + clamp(z - p, -0.13, 0.13)); } const q = blur(a, 4); q.forEach((z, i) => { data[i * POSE + j] = z; }); }
    players.push({ ...pl, scale: s, data, swings: mine });
  }
  // the ball in the server's hand before the toss
  const held = toss ? players.find(p => p.id === toss.by) : null;
  const ballAt = (t, out = [0, 0, 0]) => { if (held && t < toss.t) { const o = Math.min(N - 1, Math.max(0, Math.round(t * FPS))) * POSE + I.off; for (let j = 0; j < 3; j++) out[j] = held.data[o + j]; out[1] += 0.12; return out; } return ball.at(Math.min(t, ball.end), out); };
  return { length: T, frames: N, players, ball, ballAt, hits };
}

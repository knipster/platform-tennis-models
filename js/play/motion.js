// Turns a point (see docs/POINT_FORMAT.md) into a pose for every player at every sixtieth of a second:
// where the body is, which way it faces, where each foot stands, and the angle of every joint in both arms.
// Everything is worked out once, so the point can be scrubbed, slowed down or run backwards.
import { BallPath, G } from './path.js';
import { swingOf, drawnFrom } from './strokes.js';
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
function blur(a, s) {
  const w = Math.ceil(s * 3), k = new Float64Array(w * 2 + 1);
  let sum = 0; for (let i = -w; i <= w; i++) { const g = Math.exp(-0.5 * (i / s) ** 2); k[i + w] = g; sum += g; }
  const inv = 1 / sum, L = a.length - 1, out = new Float64Array(L + 1);
  for (let i = 0; i <= L; i++) { let v = 0; for (let j = -w; j <= w; j++) { const q = i + j; v += a[q < 0 ? 0 : q > L ? L : q] * k[j + w]; } out[i] = v * inv; }
  return out;
}
// smooth through every key of a swing
export function keyed(K, t, get, n) {
  if (t <= K[0].t) return get(K[0]); const L = K.length - 1; if (t >= K[L].t) return get(K[L]); let i = 0; while (t > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], h = b.t - a.t, u = (t - a.t) / h, A = get(a), B = get(b), P = i ? get(K[i - 1]) : A, Q = i < L - 1 ? get(K[i + 2]) : B, pt = i ? K[i - 1].t : a.t - h, qt = i < L - 1 ? K[i + 2].t : b.t + h, u2 = u * u, u3 = u2 * u, out = [];
  for (let j = 0; j < n; j++) { const ma = i ? (B[j] - P[j]) / (b.t - pt) : 0, mb = i < L - 1 ? (Q[j] - A[j]) / (qt - a.t) : 0; out.push((2 * u3 - 3 * u2 + 1) * A[j] + (u3 - 2 * u2 + u) * h * ma + (3 * u2 - 2 * u3) * B[j] + (u3 - u2) * h * mb); } return out;
}

// which way the face looks as it meets the ball: along the change in the ball's flight, if the hit is flat. Overheads and serves are brushed,
// so there the ball's own way in counts for half
// A shot with an `open` face is set instead: laid back that far from upright, along the way the ball goes over the deck
export const faceFor = (d, out, into) => d.open !== undefined ? norm([out[0] / (Math.hypot(out[0], out[2]) || 1), d.open, out[2] / (Math.hypot(out[0], out[2]) || 1)]) : norm(out.map((q, k) => q - (into?.[k] ?? 0) * (d.kind === 'over' ? 0.5 : 1)));
const PATHS = new WeakMap(); // a point's flight, kept so that working out its players one by one does not repeat it
export function bake(point, only = null, as = null) { const g = baking(point, only, as); let r; while (!(r = g.next()).done); return r.value; }
// the same, stopping every few milliseconds so a long point can be prepared between frames. only: work out one player, by id. as: { height, swings } of whoever takes that part
export function* baking(point, only = null, as = null) {
  const ball = PATHS.get(point) || new BallPath(point.ball), T = point.length || ball.end + 2, N = Math.ceil(T * FPS) + 1, hits = point.ball.filter(e => e.type === 'hit'), toss = point.ball.find(e => e.type === 'toss');
  PATHS.set(point, ball); const midway = point.ball[0].type === 'air'; // the film starts in the middle of a rally
  const bx = new Array(N); for (let i = 0; i < N; i++) bx[i] = ball.at(clamp(i / FPS, ball.start, ball.end));
  const players = []; for (const part of point.players.filter(p => !only || p.id === only)) {
    const pl = as ? { ...part, height: as.height, swings: as.swings } : part;
    const s = (pl.height || 5.8) / 5.8, m = pl.hand === 'left' ? -1 : 1, F0 = pl.end === 'near' ? Math.PI : 0, data = new Float32Array(N * POSE);
    const kx = track(pl.track, 1), kz = track(pl.track, 2); let X = new Float64Array(N), Z = new Float64Array(N); for (let i = 0; i < N; i++) { X[i] = kx(i / FPS); Z[i] = kz(i / FPS); } X = blur(X, 4); Z = blur(Z, 4);
    const VX = new Float64Array(N), VZ = new Float64Array(N), SP = new Float64Array(N);
    for (let i = 0; i < N; i++) { const a = clamp(i - 1, 0, N - 1), b = clamp(i + 1, 0, N - 1), inv = FPS / (b - a || 1); VX[i] = (X[b] - X[a]) * inv; VZ[i] = (Z[b] - Z[a]) * inv; SP[i] = Math.hypot(VX[i], VZ[i]); }
    // this player's swings, each with the frame it is made in
    const mine = [...hits.filter(e => e.by === pl.id), ...(point.gestures || []).filter(g => g.by.includes(pl.id)).map(g => ({ ...g, stroke: g.type }))].map(e => {
      const d = swingOf(e.stroke, e.at[1], pl.swings), g = e.type === 'hit' ? ball.around(e.t) : null; let phi = F0;
      if (g) phi = F0 + clamp(wrap(Math.atan2(g.out[0], g.out[2]) - F0), -0.6, 0.6); else phi = Math.atan2(e.at[0] - X[Math.round(e.t * FPS)], e.at[2] - Z[Math.round(e.t * FPS)]); if (d.away) phi += Math.PI; // hit with the back to the net
      // how much closer in the ball is than the swing is drawn for, toward the side it is hit on, in feet
      const u = clamp(e.t * FPS, 0, N - 1.001), i = Math.floor(u), f = u - i, x = e.at[0] - X[i] - (X[i + 1] - X[i]) * f, z = e.at[2] - Z[i] - (Z[i + 1] - Z[i]) * f, drawn = d.stand ? drawnFrom(d, e.at[1])[0] : 0, close = Math.abs(drawn) - (z * Math.sin(phi) - x * Math.cos(phi)) * m * Math.sign(drawn);
      const keys = d.keys(e.at[1], close); const n = g ? faceFor(d, g.out, g.into) : null; return { t: e.t, d, phi, keys, at: e.at, n, a: keys[0].t, b: keys.at(-1).t, hit: !!g, oa: keys.filter(q => q.free) };
    });
    // how far into swing k the player is: 0 before and after, 1 through it. Two swings close together run into each other
    const into = (k, t) => { const u = t - k.t; return sm((u - k.a + 0.35) / 0.35) * (1 - sm((u - k.b) / 0.45)); }, all = (t) => mine.filter(k => t > k.t + k.a - 0.35 && t < k.t + k.b + 0.45), near = (t) => { const l = all(t); return l.length < 2 ? l[0] : l.reduce((p, k) => Math.abs(k.t - t) < Math.abs(p.t - t) ? k : p); }, next = (t) => hits.find(e => e.t > t);
    const others = hits.filter(e => point.players.find(p => p.id === e.by).end !== pl.end);
    // which way to look and turn — hips initiate uncoil ~60ms ahead of shoulders (X-factor kinetic chain)
    const face = new Float64Array(N), chest = new Float64Array(N), hip = new Float64Array(N); let f = F0, spin = null, from = 0; const first = mine.find(k => k.d.stroke === 'serve');
    for (let i = 0; i < N; i++) {
      const t = i / FPS, b = bx[i], dx = b[0] - X[i], dz = b[2] - Z[i], nx = next(t), my = nx?.by === pl.id, lim = my && !(first && t < first.t) ? 2.7 : 1.05; let want = Math.hypot(dx, dz) > 2.5 ? F0 + clamp(wrap(Math.atan2(dx, dz) - F0), -lim, lim) : f; if (!nx) want = t > ball.end + 0.5 && pl.rest != null ? pl.rest * RAD : want;
      const spun = mine.find(k => k.d.spin && t > k.t + k.d.spin[0] && t < k.t + k.d.spin[3]); // all the way round, by the free side: first to put the back to the net, then on to face it again
      if (spun) { if (spun !== spin) { spin = spun; from = wrap(f - F0); } const u = t - spun.t, [a, b, c, d] = spun.d.spin, k = sm((u - a) / (b - a)), aim = spun.phi - Math.PI - F0; f = F0 + from + (aim - from) * k + m * Math.PI * (k + sm((u - c) / (d - c))); } else
      f += wrap(want - f) * (1 - Math.exp(-7 / FPS)); face[i] = f;
      const vx = VX[i], vz = VZ[i], sp = SP[i]; let h = f, c = f;
      if (sp > 1) { const r = wrap(Math.atan2(vx, vz) - f), w = sm((sp - 2) / 8); if (Math.abs(r) < 1.9) h = f + clamp(r, -1.35, 1.35) * w; else h = f + wrap(r - Math.PI) * w * 0.5; c = f + (h - f) * 0.35; }
      for (const k of all(t)) {
        const w = into(k, t), u = t - k.t;
        const turnC = keyed(k.keys, u, q => [q.turn], 1)[0] * RAD * m;
        // hips lead shoulders by ~60ms into contact, creating natural torso coil & whip
        const turnH = keyed(k.keys, u + 0.06, q => [q.turn], 1)[0] * RAD * m;
        c += wrap(k.phi - turnC - c) * w; h += wrap(k.phi - turnH * (k.d.coil ?? 0.58) - h) * w;
      }
      hip[i] = h; chest[i] = c;
    }
    const uw = (a) => { for (let i = 1; i < a.length; i++) a[i] = a[i - 1] + wrap(a[i] - a[i - 1]); return a; }; const H = blur(uw(hip), 2.4), C = blur(uw(chest), 1.4), FC = uw(face);
    // feet: a foot stays where it lands until the body has moved on, then steps to where it will be needed
    const wide = (i) => { const t = i / FPS, k = near(t), sp = SP[i]; if (k?.d.stance && t > k.t - 0.50 && t < k.t + 0.40) return k.d.stance * s; return ((t < 0.2 && !midway) || (!next(t) && t > ball.end + 0.6) ? 0.42 : k ? 0.72 : 0.66 - 0.34 * sm((sp - 3) / 8)) * s; };
    const lunging = (i) => { const t = i / FPS, k = near(t); return (k?.d.lunge || k?.d.plant) && t > k.t - 0.60 && t < k.t + 0.62 ? k : null; }; // one foot well in front of the other, until the player is up again
    const home = (i, e) => { i = clamp(Math.round(i), 0, N - 1); const g = lunging(i); if (g) { const [x, , z] = along(g.phi, g.d.plant ? [g.d.plant[e === m ? 0 : 1][0] * s, 0, g.d.plant[e === m ? 0 : 1][1] * s] : e === m ? [0.42 * s, 0, -0.62 * s] : [-0.22 * s, 0, g.d.lunge * s], m), [q0, q1] = g.d.toes || [0.85, 0.15]; return [X[i] + x, Z[i] + z, g.phi - m * (e === m ? q0 : q1)]; } const r = right(H[i]), w = wide(i) * e, z = Z[i] + r[1] * w; return [X[i] + r[0] * w, first && i < first.t * FPS + 4 && Math.abs(Z[i]) > 18 ? Math.sign(z) * Math.max(Math.abs(z), 22.68) : z, H[i] - e * 0.16]; }; // natural athletic toe-out; server's toes stay behind baseline on court
    const mk = (e) => { const [x, z, y] = home(0, e); return { e, x, z, y, h: 0, p: 0, up: null }; }, ft = [mk(-1), mk(1)], feet = new Array(N);
    for (let i = 0; i < N; i++) {
      const sp = SP[i]; const need = ft.map(q => { const [x, z, y] = home(i + 5, q.e); return Math.hypot(x - q.x, z - q.z) + Math.abs(wrap(y - q.y)) * 0.55; });
      for (const j of need[0] > need[1] ? [0, 1] : [1, 0]) { const q = ft[j], o = ft[1 - j]; if (first && i / FPS > first.t - 0.45 && i / FPS < first.t && q.e === m) continue; /* a server's back foot stays down until the hit */ if (q.up || (o.up && (i - o.up.i) / o.up.n < (sp > 6 ? 0.62 : 0.95))) continue; if (need[j] < 0.42 + 0.085 * sp) continue; const n = Math.round(clamp(0.27 - 0.006 * sp, 0.18, 0.27) * FPS), [x, z, y] = home(i + n + Math.min(8, sp * 0.7), q.e); q.up = { i, n, x0: q.x, z0: q.z, y0: q.y, x, z, y: q.y + wrap(y - q.y) }; }
      for (const q of ft) if (q.up) { const u = (i - q.up.i) / q.up.n, k = sm(u), run = sm((sp - 4) / 9); q.x = q.up.x0 + (q.up.x - q.up.x0) * k; q.z = q.up.z0 + (q.up.z - q.up.z0) * k; q.y = q.up.y0 + (q.up.y - q.up.y0) * k; q.h = Math.sin(Math.PI * u) * (0.16 + 0.42 * run); q.p = Math.sin(Math.PI * Math.min(1, u * 1.5)) * (0.25 + 0.75 * run) - (u > 0.67 ? run * 0.3 * Math.sin((u - 0.67) * 9.5) : 0); if (u >= 1) { q.up = null; q.h = q.p = 0; } }
      feet[i] = [[ft[0].x, ft[0].h, ft[0].z, ft[0].y, ft[0].p], [ft[1].x, ft[1].h, ft[1].z, ft[1].y, ft[1].p]];
    }
    const after = (u) => sm((u + 0.02) / 0.24) * (1 - sm((u - 0.36) / 0.46)); // down into a lunge after the hit, and up again
    // height of the hips: natural athletic knee bend at ready (not a deep squat), trophy knee load → drive on serves/overheads, low-to-high lift on groundstrokes/lobs
    let py = new Float64Array(N); const hop = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const t = i / FPS, sp = SP[i], k = near(t);
      let y = t < 0.4 && !midway ? 2.98 : 2.80 + 0.10 * sm((sp - 4) / 6);
      if (!next(t) && t > ball.end + 0.4) y = 2.98;
      if (k) {
        const u = t - k.t, w = sm((u - k.a + 0.2) / 0.4) * (1 - sm((u - 0.14) / 0.42)), h = k.at[1];
        if (k.d.sink) y -= k.d.sink * after(u); if (k.d.tall) y += k.d.tall * sm((u + 1.05) / 0.40) * (1 - sm((u - 0.05) / 0.40)); if (k.d.hips) y += (k.d.hips - y) * sm((u + 0.42) / 0.30) * (1 - sm((u - 0.12) / 0.40)); else if (k.hit) {
          if (h > 6 || k.d.kind === 'over') {
            // trophy knee bend load around u=-0.34, then upward leg drive through contact
            const load = Math.exp(-(((u + 0.34) / 0.19) ** 2)), drive = sm((u + 0.20) / 0.18) * (1 - sm((u - 0.08) / 0.32));
            y += (-0.12 * load + (0.14 + Math.max(0, h - 6.8) * (h > 7.5 ? 0.28 : 0.12)) * drive);
          } else {
            // load knees smoothly for the stroke, then rise through follow-through
            const lift = sm((u + 0.06) / 0.24) * (1 - sm((u - 0.22) / 0.30));
            y += (-0.08 - Math.max(0, 3.2 - h) * 0.45 - k.d.low * 0.22) * w + (0.06 + k.d.low * 0.08) * lift;
          }
        } else y = 2.98;
      }
      let j = 0; for (const e of others) { const u = (t - e.t + 0.16) / 0.27; if (u > 0 && u < 1 && !(k && Math.abs(t - k.t) < 0.5) && sp < 9) j = Math.sin(Math.PI * u); }
      hop[i] = j; py[i] = y - 0.045 * j;
    } py = blur(py, 5);
    // the body, frame by frame
    const put = (i, j, ...a) => { const o = i * POSE + j; for (let n = 0; n < a.length; n++) data[o + n] = a[n]; }, pump = new Float64Array(N), rests = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const t = i / FPS, vx = VX[i], vz = VZ[i], i2 = clamp(i + 6, 0, N - 1), i1 = clamp(i - 6, 0, N - 1), ax = (VX[i2] - VX[i1]) * 5, az = (VZ[i2] - VZ[i1]) * 5, sp = SP[i], hp = hop[i] * 0.13, fc = fwd(C[i]);
      // lean: into the run, and athletic balance forward over the balls of the feet when ready
      let bow = 0; for (const k of mine) if (k.d.bow) { const u = t - k.t; bow += k.d.bow * sm((u + 0.40) / 0.30) * (1 - sm((u - 0.10) / 0.45)); } let heel = 0, toe = 0; for (const k of mine) if (k.d.tiptoe) toe += k.d.tiptoe * sm((t - k.t + 0.80) / 0.25) * (1 - sm((t - k.t + 0.22) / 0.24)); for (const k of mine) if (k.d.fold) { bow += k.d.fold * after(t - k.t); heel += (k.d.lunge ? 0.8 : 0.35) * after(t - k.t); }
      const crouch = clamp((3.04 - py[i]) / 0.36, 0, 2.2), leanX = fc[0] * (0.08 + 0.18 * crouch + bow) + clamp(ax * 0.011 + vx * 0.012, -0.4, 0.4), leanZ = fc[1] * (0.08 + 0.18 * crouch + bow) + clamp(az * 0.011 + vz * 0.012, -0.4, 0.4);
      const sit = -0.14 * crouch, fh = fwd(H[i]), bob = sp > 5 ? Math.abs(Math.sin(i * 0.17)) * 0.05 : Math.sin(i * 0.05 + pl.id.charCodeAt(0)) * 0.012; let tip = 0; for (const k of all(t)) tip += (keyed(k.keys, t - k.t, q => [q.tip], 1)[0] * RAD - tip) * into(k, t);
      put(i, I.pel, X[i] + fh[0] * sit, py[i] * s + hp * 0.8 + bob, Z[i] + fh[1] * sit); put(i, I.hip, H[i]); put(i, I.chest, C[i]); put(i, I.lean, leanX, leanZ); put(i, I.side, m, tip);
      const fL = feet[i][0], fR = feet[i][1];
      put(i, I.footL, fL[0], fL[1] + hp, fL[2], fL[3], (toe || (m < 0 && heel) ? Math.max(toe, m < 0 ? heel : 0, fL[4]) : fL[4]) + hp * 1.5);
      put(i, I.footR, fR[0], fR[1] + hp, fR[2], fR[3], (toe || (m > 0 && heel) ? Math.max(toe, m > 0 ? heel : 0, fR[4]) : fR[4]) + hp * 1.5);
      pump[i] = sp > 5 ? Math.sin(i * 0.17) * sm((sp - 5) / 5) : 0; rests[i] = Math.max(midway ? 0 : 1 - sm((t - 0.1) / 0.6), sm((t - ball.end - 0.4) / 0.7));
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
    const q = new Float64Array(8), qk = new Float64Array(8), qf = new Float64Array(8), was = new Float64Array(8), O = new Float64Array(F.N), T = {}, serve0 = first && toss && toss.by === pl.id ? first : null, mix = (a, b, w) => a.map((v, j) => v + (b[j] - v) * w), read = (i, at, q) => { const o = i * POSE + at; for (let j = 0; j < 8; j++) q[j] = data[o + j]; return q; };
    // a softening blur of eight joint angles over time
    const tmpA = new Float64Array(N);
    const soften = (at, width, from = null) => { for (let j = 0; j < 7; j++) { let anyNZ = !from; for (let i = 0; i < N; i++) { const v = from ? from[i * 8 + j] : data[i * POSE + at + j]; tmpA[i] = v; if (v) anyNZ = true; } if (!anyNZ) continue; const b = blur(tmpA, width); for (let i = 0; i < N; i++) data[i * POSE + at + j] = from ? data[i * POSE + at + j] + b[i] : b[i]; } };
    const shift = new Float64Array(N * 8); for (let i = 0; i < N; i++) {
      const t = i / FPS, rest = rests[i]; for (let j = 0; j < 8; j++) q[j] = held.ready[j] + (held.rest[j] - held.ready[j]) * rest; q[0] += pump[i] * 0.22; q[3] += pump[i] * 0.1;
      if (first && t < first.t - 0.7) { const w = 1 - sm((t - first.t + 1.4) / 0.7); for (let j = 0; j < 8; j++) q[j] += (held.serve[j] - q[j]) * w; }
      for (const k of all(t)) { const w = into(k, t); between(k.T, k.q, t - k.t, qk); for (let j = 0; j < 8; j++) q[j] += (qk[j] - q[j]) * w; }
      put(i, I.arm, ...q); tidy(q, s); for (let j = 0; j < 7; j++) shift[i * 8 + j] = q[j] - data[i * POSE + I.arm + j];
    } soften(I.arm, 2, shift);
    for (let i = 0; i < N; i++) {
      if (i % 300 === 0) yield;
      const t = i / FPS, sp = SP[i], c = C[i], rest = rests[i], W = (yaw, p) => { const d = L(yaw, p); return [X[i] + d[0], d[1], Z[i] + d[2]]; }; frame(t, T);
      let O3 = null, wO = 0; if (sp > 7 || rest > 0) { O3 = W(c, mix([-0.90, 3.35 * s, 0.55 - pump[i] * 0.6], [-0.78, 2.45 * s, 0.25 + pump[i] * 0.2], rest)); wO = Math.max(sm((sp - 7) / 4), rest); }
      const act = all(t);
      for (const k of act) {
        const u = t - k.t, w = into(k, t), oa = k.oa; if (oa.length) { const lo = oa[0].t, r = W(k.phi, keyed(oa, u, g => g.free, 3).map(v => k.d.hips || k.d.coil || k.d.grown ? v * s : v)), y = w * (lo > k.a ? sm((u - lo + 0.16) / 0.16) : 1); O3 = O3 ? mix(O3, r, y) : r; wO += (1 - wO) * y; } if (oa.length && oa[0].t > k.a) wO *= 1 - w * (1 - sm((u - oa[0].t + 0.16) / 0.16));
      }
      place(read(i, I.arm, q), s, O); const P = toWorld(T, O, F.P), A = heading(T, O, F.a), N3 = heading(T, O, F.f); let palm = [-0.75, -0.35, -0.1], wn = 0.35;
      // the server's free hand carries the ball up on open fingers and lets it go
      if (serve0 && t < first.t - 0.2) { const b = toss.at, hold = W(c, [0.02, 3.3 * s, 1.70]), r = t < toss.t ? sm((t - toss.t + 0.34) / 0.34) : 1, up = t > toss.t ? Math.min(0.9, (t - toss.t) * 5) : 0, g = mix(hold, b, r); g[1] += up - 0.12; const rel = sm((t - toss.t - 0.12) / 0.25); O3 = O3 && t > toss.t ? mix(g, O3, rel) : g; wO = 1; palm = mix([0, 1, 0.1], palm, rel); wn = 1.2 - 0.85 * rel; }
      // the hand on the throat: flat against the side of the paddle that faces the player's free side
      const hb = toBody(T, [P[0] - A[0] * 0.44 + N3[0] * 0.115, P[1] - A[1] * 0.44 + N3[1] * 0.115, P[2] - A[2] * 0.44 + N3[2] * 0.115], -1), nb = turnIn(T, N3, -1), hand = O3 ? toBody(T, O3, -1) : hb, hold = 1 - wO;
      let two = 0; for (const k of act) if (k.d.both) two += (keyed(k.keys, t - k.t, g => [g.both || 0], 1)[0] - two) * into(k, t); two = clamp(two, 0, 1); // the free hand on the handle, just above the other
      const hp = [hb[0] * hold + hand[0] * wO, hb[1] * hold + hand[1] * wO, hb[2] * hold + hand[2] * wO], np = [-nb[0] * hold + palm[0] * wO, -nb[1] * hold + palm[1] * wO, -nb[2] * hold + palm[2] * wO], grip = two > 0 ? toBody(T, [P[0] - A[0] * (REACH - HANDS), P[1] - A[1] * (REACH - HANDS), P[2] - A[2] * (REACH - HANDS)], -1) : hp;
      if (i % 2 === 0) follow(qf, s, [hp[0] + (grip[0] - hp[0]) * two, hp[1] + (grip[1] - hp[1]) * two, hp[2] + (grip[2] - hp[2]) * two], [np[0] + (-nb[0] - np[0]) * two, np[1] + (-nb[1] - np[1]) * two, np[2] + (-nb[2] - np[2]) * two], (wn * wO + 0.9 * hold) * (1 - 0.45 * two), { first: i === 0, near: nearArm(T, O, two > 0.5), axis: two > 0 ? [[F.a, ...turnIn(T, A, -1), 1.2 * two], [F.up, 0.62, -0.70, 0.35, 0.7 * two]] : null }); // every other frame will do: it is smoothed below
      put(i, I.both, two); put(i, I.pad, P[0], P[1], P[2]); put(i, I.ax, A[0], A[1], A[2]); put(i, I.face, N3[0], N3[1], N3[2]); put(i, I.free, ...qf);
      // eyes on the ball
      const b = bx[i], live = !!next(t) || t < ball.end + 0.4, eye = [X[i], (py[i] + 2.15) * s, Z[i]], dx = b[0] - eye[0], dz = b[2] - eye[2], far = Math.hypot(dx, dz), low = act.find(k => k.d.bow), under = low ? sm((t - low.t + 0.5) / 0.3) * (1 - sm((t - low.t - 0.02) / 0.2)) : 0, look = wrap((far > 1.2 ? Math.atan2(dx, dz) : c) - c), hy = live ? clamp(low?.d.spin && t > low.t && look * m < -0.2 ? 1.25 * m : look * (1 - under), -1.25, 1.25) : 0 /* up from a ball between the legs the head comes round the way the body turns */, up = live ? clamp(Math.atan2(b[1] - eye[1], Math.max(far, 1.5)), -0.75, 1.0) * (1 - under) - 1.15 * under : 0, hpit = up > 0 ? up * sm((up - 0.12) / 0.55) : up; /* the head stays level, looking ahead, and the eyes do the rest, until the ball is well up */ put(i, I.headY, c + hy); put(i, I.headP, hpit);
    }
    // the free arm is only ever reaching after something, so smooth its joints; then see where the hand came to
    yield; soften(I.free, 3.2);
    for (let again = 0; again < 5; again++) {
      yield; shift.fill(0); let any = false;
      for (let i = 0; i < N; i++) {
        place(read(i, I.arm, q), s, O); within(read(i, I.free, qf)); was.set(qf);
        if (clear(qf, s, nearArm(T, O, data[i * POSE + I.both] > 0.5))) { any = true; for (let j = 0; j < 7; j++) shift[i * 8 + j] = qf[j] - was[j]; }
      }
      yield; if (!any) break; soften(I.free, 2.2, shift);
    }
    for (let i = 0; i < N; i++) { frame(i / FPS, T); within(read(i, I.free, qf)); put(i, I.free, ...qf); put(i, I.off, ...toWorld(T, place(qf, s, O), F.G, -1)); }
    // settle the head so nothing snaps
    for (const j of [I.headY, I.headP]) { for (let i = 0; i < N; i++) { const z = data[i * POSE + j], p = i ? tmpA[i - 1] : z; tmpA[i] = p + clamp(z - p, -0.13, 0.13); } const qB = blur(tmpA, 4); for (let i = 0; i < N; i++) data[i * POSE + j] = qB[i]; }
    players.push({ ...pl, scale: s, data, swings: mine });
  }
  // the ball in the server's hand before the toss
  const held = toss ? players.find(p => p.id === toss.by) : null;
  const ballAt = (t, out = [0, 0, 0]) => { if (held && t < toss.t) { const o = Math.min(N - 1, Math.max(0, Math.round(t * FPS))) * POSE + I.off; for (let j = 0; j < 3; j++) out[j] = held.data[o + j]; out[1] += 0.12; return out; } return ball.at(Math.min(t, ball.end), out); };
  return { length: T, frames: N, players, ball, ballAt, hits };
}

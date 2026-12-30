// Arms that move the way arms do. No drawing code, so the page, the game and the tests all share it.
//
// An arm is seven joint angles, in radians, and a grip. The same numbers serve either arm: x runs out to the arm's own side,
// y up the spine and z out of the chest, so a left-hander is a right-hander in a mirror.
//   0 flex    upper arm forward (+) or back (-)          1 out     upper arm out to the side
//   2 turn    upper arm about its own length, outward +  3 elbow   0 straight, bends one way only
//   4 roll    forearm: palm up +, palm down -            5 wrist   toward the palm +, laid back -
//   6 tilt    wrist toward the thumb +, little finger -  7 grip    where the hand sits round the handle:
//             0 has the palm behind the face (eastern forehand), 45 degrees is continental, 90 has the palm on top (eastern backhand)
export const D = Math.PI / 180, JOINTS = 8;
// What a joint can do. Ranges are the American Academy of Orthopaedic Surgeons' reference values, except that a raised arm turns
// further out than their 90 degrees: throwers and servers reach 110 and more with the shoulder blade and back joining in
export const RANGE = { elbow: [0, 145], roll: [-85, 88], wrist: [-70, 75], tilt: [-33, 22], turn: [-80, 68], raisedTurn: 112, raise: 165, behind: 50 };
// The swings stay inside this smaller range, so that nothing is played at the end of a joint
const EASY = { elbow: [6, 135], roll: [-70, 74], wrist: [-62, 48], tilt: [-28, 17], turn: [-68, 55], raisedTurn: 98 };
export const UPPER = 1.04, FORE = 0.93, SHOULDER = [0.54, -0.15, 0];
export const PALM = 0.30, THICK = 0.085, ANGLE = 58 * D; // wrist to the middle of the grip, palm to the middle of the handle, handle across the palm
export const REACH = 0.86;   // middle of the grip to the middle of the paddle's face
const { sin, cos, sqrt, min, max, abs } = Math, hypot = (x, y, z = 0) => sqrt(x * x + y * y + z * z) /* several times quicker than Math.hypot */, CA = cos(ANGLE), SA = sin(ANGLE), clamp = (v, a, b) => min(b, max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/* ---------- from angles to places. Origin at the top of the spine, between the shoulders */
export const F = { S: 0, E: 3, W: 6, G: 9, P: 12, a: 15, f: 18, h: 21, n: 24, r: 27, fore: 30, up: 33, pin: 36, N: 39 }; // shoulder, elbow, wrist, grip, paddle, handle direction, palm side of the face, hand, palm, thumb, forearm, upper arm, elbow hinge
export const raise = (q) => hypot(q[0], q[1]);
export const turnMax = (q, R = RANGE) => { const e = raise(q), k = sm((e / D - 15) / 60) * (e > 0.01 ? clamp(0.25 + 0.9 * q[1] / e, 0, 1) : 0); return R.turn[1] + (R.raisedTurn - R.turn[1]) * k; };
export function place(q, s, o) {
  const e = hypot(q[0], q[1]), c = cos(e), si = e > 1e-6 ? sin(e) / e : 1, vx = -q[0], vz = q[1], k = e > 1e-6 ? (1 - c) / (e * e) : 0.5;
  // the swing turns rest (upper arm down) about the level axis (vx, 0, vz)
  const ux = si * vz, uy = -c, uz = -si * vx, zx = k * vx * vz, zy = -si * vx, zz = c + k * vz * vz, xx = c + k * vx * vx, xy = si * vz, xz = k * vx * vz;
  const ct = cos(q[2]), st = sin(q[2]), Zx = ct * zx + st * xx, Zy = ct * zy + st * xy, Zz = ct * zz + st * xz, Xx = ct * xx - st * zx, Xy = ct * xy - st * zy, Xz = ct * xz - st * zz;
  const ce = cos(q[3]), se = sin(q[3]), fx = ce * ux + se * Zx, fy = ce * uy + se * Zy, fz = ce * uz + se * Zz, tx = -se * ux + ce * Zx, ty = -se * uy + ce * Zy, tz = -se * uz + ce * Zz;
  const cr = cos(q[4]), sr = sin(q[4]), nx = -cr * Xx + sr * tx, ny = -cr * Xy + sr * ty, nz = -cr * Xz + sr * tz, rx = cr * tx + sr * Xx, ry = cr * ty + sr * Xy, rz = cr * tz + sr * Xz;
  const cd = cos(q[6]), sd = sin(q[6]), hx = cd * fx + sd * rx, hy = cd * fy + sd * ry, hz = cd * fz + sd * rz, Rx = cd * rx - sd * fx, Ry = cd * ry - sd * fy, Rz = cd * rz - sd * fz;
  const cw = cos(q[5]), sw = sin(q[5]), Hx = cw * hx + sw * nx, Hy = cw * hy + sw * ny, Hz = cw * hz + sw * nz, Nx = cw * nx - sw * hx, Ny = cw * ny - sw * hy, Nz = cw * nz - sw * hz;
  const ax = CA * Hx + SA * Rx, ay = CA * Hy + SA * Ry, az = CA * Hz + SA * Rz, cb = cos(q[7]), sb = sin(q[7]);
  const lift = 0.13 * sm((e / D - 50) / 100); // the shoulder blade comes up with a raised arm
  const Sx = SHOULDER[0] * s, Sy = (SHOULDER[1] + lift) * s, Sz = 0, Ex = Sx + UPPER * s * ux, Ey = Sy + UPPER * s * uy, Ez = Sz + UPPER * s * uz, Wx = Ex + FORE * s * fx, Wy = Ey + FORE * s * fy, Wz = Ez + FORE * s * fz;
  const Gx = Wx + s * (PALM * Hx + THICK * Nx), Gy = Wy + s * (PALM * Hy + THICK * Ny), Gz = Wz + s * (PALM * Hz + THICK * Nz);
  o[0] = Sx; o[1] = Sy; o[2] = Sz; o[3] = Ex; o[4] = Ey; o[5] = Ez; o[6] = Wx; o[7] = Wy; o[8] = Wz; o[9] = Gx; o[10] = Gy; o[11] = Gz; o[12] = Gx + REACH * ax; o[13] = Gy + REACH * ay; o[14] = Gz + REACH * az; o[15] = ax; o[16] = ay; o[17] = az;
  o[18] = cb * Nx + sb * (CA * Rx - SA * Hx); o[19] = cb * Ny + sb * (CA * Ry - SA * Hy); o[20] = cb * Nz + sb * (CA * Rz - SA * Hz); o[21] = Hx; o[22] = Hy; o[23] = Hz; o[24] = Nx; o[25] = Ny; o[26] = Nz; o[27] = Rx; o[28] = Ry; o[29] = Rz; o[30] = fx; o[31] = fy; o[32] = fz; o[33] = ux; o[34] = uy; o[35] = uz; o[36] = Xx; o[37] = Xy; o[38] = Xz;
  return o;
}

/* ---------- from places to angles: the least awkward arm that puts the hand or paddle where it is wanted */
const NR = 64, R0 = new Float64Array(NR), R1 = new Float64Array(NR), J = Array.from({ length: 7 }, () => new Float64Array(NR)), A = new Float64Array(56), O = new Float64Array(F.N), Q = new Float64Array(8), over = (v, a, b) => v < a ? v - a : v > b ? v - b : 0;
// how far point (x, y, z) is inside the trunk or the head, in feet
export function inside(x, y, z, s, pad) {
  x /= s; y /= s; z /= s; pad /= s; let d = 0; if (y < 0.12 && y > -1.75) { const w = (y > -0.3 ? 0.50 : 0.47) + pad, t = 0.36 + pad, k = hypot(x / w, z / t); if (k < 1) d = (1 - k) * t; }
  const h = hypot(x, y - 0.55, z - 0.05), r = 0.36 + pad; if (h < r) d = max(d, r - h); return d * s;
}
let CROSS = -0.74; // how far the elbow may come across the chest: less for a forehand, where it belongs on its own side
let OTHER = null; // the paddle arm, while the free arm is keeping out of its way
let FROM = null, STEP = null; // while a swing is being worked out: the arm at the key next door, and how far each joint can get from it in the time between
function residual(q, s, goals, prior, lam, hit, r) {
  place(q, s, O); let n = 0; for (const g of goals) { const i = g[0], w = g[4]; r[n++] = w * (O[i] - g[1]); r[n++] = w * (O[i + 1] - g[2]); r[n++] = w * (O[i + 2] - g[3]); }
  for (let i = 0; i < 7; i++) r[n++] = lam[i] * (q[i] - prior[i]);
  if (FROM) for (let i = 0; i < 7; i++) r[n++] = 4 * over(q[i] - FROM[i], -STEP[i], STEP[i]);
  const L = 7; r[n++] = L * over(q[2], EASY.turn[0] * D, turnMax(q, EASY) * D); r[n++] = L * over(q[3], EASY.elbow[0] * D, EASY.elbow[1] * D); r[n++] = L * over(q[4], EASY.roll[0] * D, EASY.roll[1] * D);
  const w = q[5] / D / (q[5] < 0 ? -EASY.wrist[0] : EASY.wrist[1]), t = q[6] / D / (q[6] < 0 ? -EASY.tilt[0] : EASY.tilt[1]), k = hypot(w, t); r[n++] = k > 1 ? L * 0.7 * (k - 1) : 0; // bent and tilted at once, a wrist has less of each
  r[n++] = L * max(0, raise(q) - 150 * D); r[n++] = L * max(0, -0.60 - O[35]); r[n++] = L * max(0, (O[35] > 0 ? CROSS : -0.15) - O[33]); // behind the back, across the chest
  if (OTHER) { let m = 9; for (let i = 0; i <= 4; i++) { const u = i / 4; for (const p of OTHER) { const x = O[3] + (O[6] - O[3]) * u - p[0], y = O[4] + (O[7] - O[4]) * u - p[1], z = O[5] + (O[8] - O[5]) * u - p[2]; m = min(m, x * x + y * y + z * z); } } r[n++] = 8 * max(0, 0.36 * s - sqrt(m)); }
  if (hit) { const c = 12 * hit; r[n++] = c * inside(O[3], O[4], O[5], s, 0.10); r[n++] = c * inside(O[6], O[7], O[8], s, 0.13); r[n++] = c * inside((O[3] + O[6]) / 2, (O[4] + O[7]) / 2, (O[5] + O[8]) / 2, s, 0.15); if (hit === 1) for (const u of [-0.24, 0.5, 0.86, 1.25]) r[n++] = c * inside(O[9] + O[15] * u, O[10] + O[16] * u, O[11] + O[17] * u, s, u > 0.6 ? 0.2 : 0.09); }
  return n;
}
const cost = (r, n) => { let c = 0; for (let i = 0; i < n; i++) c += r[i] * r[i]; return c; };
// goals: [which place or direction in F, x, y, z, weight]. prior and lam: the arm to stay near, and how much. Changes q, answers what is left over
export function solve(q, s, goals, prior, lam, { hit = 1, tries = 24 } = {}) {
  let n = residual(q, s, goals, prior, lam, hit, R0), c = cost(R0, n), mu = 1e-3;
  if (c < 1e-7) { q[3] = max(0, q[3]); return c; }
  for (let it = 0; it < tries; it++) {
    for (let j = 0; j < 7; j++) { const v = q[j], h = 1e-4; q[j] = v + h; residual(q, s, goals, prior, lam, hit, R1); q[j] = v; const K = J[j]; for (let i = 0; i < n; i++) K[i] = (R1[i] - R0[i]) / h; }
    let better = false, was = c; for (let t = 0; t < 5; t++) {
      for (let i = 0; i < 7; i++) { for (let j = i; j < 7; j++) { let v = 0; const a = J[i], b = J[j]; for (let k = 0; k < n; k++) v += a[k] * b[k]; A[i * 8 + j] = v; if (j < 7) A[j * 8 + i] = v; } let g = 0; for (let k = 0; k < n; k++) g -= J[i][k] * R0[k]; A[i * 8 + 7] = g; A[i * 8 + i] += mu * (1 + A[i * 8 + i]); }
      for (let i = 0; i < 7; i++) { const p = A[i * 8 + i]; for (let k = i; k < 8; k++) A[i * 8 + k] /= p; for (let j = 0; j < 7; j++) if (j !== i) { const f = A[j * 8 + i]; if (f) for (let k = i; k < 8; k++) A[j * 8 + k] -= f * A[i * 8 + k]; } }
      for (let i = 0; i < 7; i++) Q[i] = q[i] + clamp(A[i * 8 + 7], -0.5, 0.5); Q[7] = q[7]; const m = residual(Q, s, goals, prior, lam, hit, R1), d = cost(R1, m);
      if (d < c) { for (let i = 0; i < 7; i++) q[i] = Q[i]; for (let i = 0; i < m; i++) R0[i] = R1[i]; c = d; n = m; mu = max(1e-6, mu * 0.3); better = true; break; } mu *= 8;
    }
    if (!better || was - c < 1e-7 || c < 1e-7) break;
  }
  q[3] = max(0, q[3]); return c;
}
export const angles = (...a) => Float64Array.from(a, v => v * D);
export const NEUTRAL = angles(30, 22, 0, 75, 0, -12, 0, 35), LOOSE = angles(25, 18, 0, 70, 10, -8, 0, 0); // a paddle arm and a free arm at ease
const EVEN = [0.16, 0.16, 0.13, 0.10, 0.13, 0.22, 0.34], some = (k) => EVEN.map(v => v * k);

/* ---------- the body the arms hang from */
export const SPINE = 1.38;
// frame of the shoulders: pel [x, y, z], lean [x, z], chest turn, tip (paddle shoulder up, radians), side 1 right-handed or -1 left-handed
export function shoulders(px, py, pz, lx, lz, yaw, tip, s, side, T = {}) {
  const l = hypot(lx, SPINE, lz), U = T.U ||= [0, 0, 0], X = T.X ||= [0, 0, 0], Z = T.Z ||= [0, 0, 0], C = T.C ||= [0, 0, 0], UP = T.up ||= [0, 0, 0], ux = lx / l, uy = SPINE / l, uz = lz / l; let zx = sin(yaw), zy = 0, zz = cos(yaw); const d = zx * ux + zz * uz; zx -= d * ux; zy -= d * uy; zz -= d * uz; const m = hypot(zx, zy, zz); zx /= m; zy /= m; zz /= m;
  // right = forward x up in this handedness, then out to the paddle's side, then tipped
  const rx = (zy * uz - zz * uy) * side, ry = (zz * ux - zx * uz) * side, rz = (zx * uy - zy * ux) * side, c = cos(tip), k = sin(tip);
  X[0] = c * rx + k * ux; X[1] = c * ry + k * uy; X[2] = c * rz + k * uz; U[0] = c * ux - k * rx; U[1] = c * uy - k * ry; U[2] = c * uz - k * rz; Z[0] = zx; Z[1] = zy; Z[2] = zz; C[0] = px + ux * SPINE * s; C[1] = py + uy * SPINE * s; C[2] = pz + uz * SPINE * s; T.s = s; T.side = side; UP[0] = ux; UP[1] = uy; UP[2] = uz; return T;
}
// e: 1 for the paddle arm, -1 for the free arm
export const toBody = (T, p, e = 1) => { const x = p[0] - T.C[0], y = p[1] - T.C[1], z = p[2] - T.C[2]; return turnIn(T, [x, y, z], e); };
export const turnIn = (T, [x, y, z], e = 1) => [e * (x * T.X[0] + y * T.X[1] + z * T.X[2]), x * T.U[0] + y * T.U[1] + z * T.U[2], x * T.Z[0] + y * T.Z[1] + z * T.Z[2]];
export const turnOut = (T, x, y, z, e = 1) => { x *= e; return [T.X[0] * x + T.U[0] * y + T.Z[0] * z, T.X[1] * x + T.U[1] * y + T.Z[1] * z, T.X[2] * x + T.U[2] * y + T.Z[2] * z]; };
export const toWorld = (T, o, i, e = 1) => { const v = turnOut(T, o[i], o[i + 1], o[i + 2], e); v[0] += T.C[0]; v[1] += T.C[1]; v[2] += T.C[2]; return v; };
export const heading = (T, o, i, e = 1) => turnOut(T, o[i], o[i + 1], o[i + 2], e);

/* ---------- ready, resting and serving arms, and the swings in between */
const SEEDS = { fore: [[25, 25, 20, 75, 30, -45, -5], [40, 35, 10, 60, 20, -40, -5], [60, 40, 20, 50, 20, -40, 0], [45, 25, -10, 70, -25, -40, 0]], back: [[60, -10, -30, 50, -20, -10, 0], [45, 5, -50, 70, -40, -20, 0], [75, -20, -10, 30, 0, -10, 0]], under: [[-12, 11, -30, 45, -28, -8, -22], [10, 0, -30, 15, -40, 0, -25], [30, 5, -20, 30, -50, 10, -10]], over: [[60, 125, 50, 25, -20, -5, -18], [90, 100, 40, 30, -30, -10, -15], [40, 135, 70, 30, 10, 0, -15]] };
// which way the upper arm likes to point for a paddle at height y above the shoulders: down and a little forward, and up only as far as a high ball asks. It never swings across the chest
const elbow = (kind, y) => { if (kind === 'under') return [0.15, -0.96, 0.22]; const k = clamp((y + 0.9) / 2.4, 0, 1); return unit(kind === 'fore' ? [0.22 + 0.25 * k, -0.88 + 1.05 * k, 0.42 + 0.35 * k] : [-0.10, -0.80 + 0.85 * k, 0.58 + 0.40 * k]); };
const pick = (s, goals, seeds, lam, grip) => { let best = null, c = 1e9; for (const a of seeds) { const q = angles(...a, 0), p = angles(...a, 0); q[7] = grip; const e = solve(q, s, goals, p, lam, { tries: 40 }); if (e < c) { c = e; best = q; } } return best; };
const HELD = {}; // the poses between shots never change for a player of one size
export function poses(s) {
  return HELD[s.toFixed(3)] ||= (() => {
    const one = (p, a, f, from, grip = 35) => { const q = angles(...from, grip), n = (v) => { const l = hypot(...v); return v.map(x => x / l); }; a = n(a); solve(q, s, [[F.P, p[0] * s, p[1] * s, p[2] * s, 4], [F.a, ...a, 1.2], ...(f ? [[F.f, ...n(f), 0.35]] : [])], angles(...from, grip), some(1), { tries: 60 }); return q; };
    return {
      ready: one([0.02, -0.18, 1.62], [-0.36, 0.84, 0.40], [-0.85, -0.25, -0.25], [35, 20, -15, 85, 0, -15, 0]), // paddle up in front, elbow off the ribs, edge toward the net
      rest: angles(-5, 12, -20, 28, 20, -10, -14, 35), free: angles(0, 12, -15, 28, 10, -6, 0, 0), // arms hanging, the paddle by the leg
      pass: one([0, -0.72, 1.65], [0, 0.62, 0.78], [-1, 0, 0], [30, 10, -30, 75, 0, -10, 0]), // straight ahead, for changing hands
      passFree: follow(new Float64Array(8), s, [0.12, -1.02 * s, 1.27 * s], [-1, 0, 0], 1, { first: true }), // with the other hand just above on the handle
      serve: one([0.58, -0.90, 1.58], [0.02, 0.50, 0.86], [-0.9, -0.3, 0], [20, 18, -5, 70, 0, -10, 0], 45), cheer: one([0.75, 1.75, 0.45], [0.15, 1, 0.1], null, [60, 110, 40, 40, 0, 0, -10]),
    };
  })();
}
// Where the paddle is wanted at one key, seen from shoulders T. k: { phi: the way the shot goes, at, n: which way the face meets the ball, d: the stroke }
// root: the player's spot then. miss: how far the real ball is from where the drawn swing would meet it, shared out over the keys on either side
const unit = (v) => { const l = hypot(...v) || 1; return v.map(q => q / l); };
export const along = (yaw, q, side) => { const f = [sin(yaw), cos(yaw)], x = q[0] * side; return [-f[1] * x + f[0] * q[2], q[1], f[0] * x + f[1] * q[2]]; };
export function wish(T, q, k, root, miss) {
  const L = (v) => along(k.phi, v, T.side), d = L(q.p), g = Math.exp(-((q.t / (q.t < 0 ? 0.24 : 0.2)) ** 2)), hit = q.t === 0;
  const face = hit || q.asHit ? (k.n ? k.n.map(v => k.d.back ? -v : v) : null) : q.palm && L(q.palm);
  return { p: toBody(T, hit ? k.at : d.map((v, j) => v + (j === 1 ? 0 : root[j]) + miss[j] * g)), a: turnIn(T, unit(L(q.a))), f: face && turnIn(T, unit(face)), u: q.elbow && unit(q.elbow), wp: hit ? 14 : 2.2, wa: hit ? 0.9 : 1.1, wf: hit ? (k.d.open === undefined ? 3.5 : 7) : 0.7 };
}
// Turns a stroke's keys into arms. goal(key) is the wish above. The arm at contact is found first and the rest follow outward from it, each
// staying as near its neighbour as it can, so the arm moves only as much as the shot asks
export function learn(keys, goal, s, stroke, ends) {
  const at = keys.findIndex(k => k.t === 0), grip = stroke.grip * D, want = (k) => { const g = goal(k), l = [[F.P, ...g.p, g.wp], [F.a, ...g.a, g.wa]]; if (g.f) l.push([F.f, ...g.f, g.wf]);
    if (g.u) l.push([F.up, ...g.u, stroke.kind === 'fore' ? 1.3 : 0.8]); else if (stroke.kind !== 'over') l.push([F.up, ...elbow(stroke.kind, g.p[1] / s), stroke.kind === 'fore' ? 1.5 : 0.8]); return l; };
  CROSS = stroke.kind === 'fore' ? -0.30 : -0.74; const Qs = keys.map(() => null); let left = 0; { const g = want(keys[at]); Qs[at] = pick(s, g, SEEDS[stroke.kind], some(0.55), grip); place(Qs[at], s, O); left = [g[0][1] - O[12], g[0][2] - O[13], g[0][3] - O[14]]; }
  const PACE = (stroke.kind === 'over' || stroke.kind === 'under' ? [700, 700, 1300, 850, 1000, 1000, 700] : [480, 480, 600, 480, 640, 520, 400]).map(v => v * D), step = (i, j, end) => { FROM = Qs[j]; STEP = PACE.map(v => v * abs(keys[i].t - keys[j].t)); const q = Float64Array.from(Qs[j]), p = Float64Array.from(Qs[j]), k = (i === 0 || i === keys.length - 1) ? 0.4 : 0.12; for (let n = 0; n < 7; n++) p[n] += (end[n] - p[n]) * k; if (keys[i].like) for (let n = 0; n < 7; n++) { p[n] = keys[i].like[n] * D; q[n] += clamp(p[n] - q[n], -STEP[n], STEP[n]); } /* the arm a key looks like, where there is more than one way to put the paddle there */ solve(q, s, want(keys[i]), p, some(1.6), { tries: 30 }); FROM = null; Qs[i] = q; };
  for (let i = at - 1; i >= 0; i--) step(i, i + 1, ends); for (let i = at + 1; i < keys.length; i++) { CROSS = -0.74; step(i, i - 1, ends); } CROSS = -0.74; return { q: Qs, left };
}
// smooth through every key and never past one, so an angle inside its range at the keys is inside it all the way
export function between(T, Y, t, out, n = JOINTS) {
  const L = T.length - 1; if (t <= T[0]) { for (let j = 0; j < n; j++) out[j] = Y[0][j]; return out; } if (t >= T[L]) { for (let j = 0; j < n; j++) out[j] = Y[L][j]; return out; }
  let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], u = (t - T[i]) / h, a = u * u * (3 - 2 * u), b = u * (1 - u) * (1 - u), c = u * u * (1 - u);
  const slope = (k, j) => { if (k === 0 || k === L) return 0; const h0 = T[k] - T[k - 1], h1 = T[k + 1] - T[k], d0 = (Y[k][j] - Y[k - 1][j]) / h0, d1 = (Y[k + 1][j] - Y[k][j]) / h1; return d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1); };
  for (let j = 0; j < n; j++) out[j] = Y[i][j] + (Y[i + 1][j] - Y[i][j]) * a + h * (slope(i, j) * b - slope(i + 1, j) * c); return out;
}
// Between keys an arm can still brush the body or lean on the end of a joint. Move the elbow clear and leave the hand and paddle where they are
const T0 = new Float64Array(F.N), SELF = new Float64Array(8), HOLD = some(1.2);
export function tidy(q, s) {
  place(q, s, T0); const o = T0, d = max(inside(o[3], o[4], o[5], s, 0.10), inside(o[6], o[7], o[8], s, 0.13), inside((o[3] + o[6]) / 2, (o[4] + o[7]) / 2, (o[5] + o[8]) / 2, s, 0.15)), w = hypot(q[5] / D / (q[5] < 0 ? -EASY.wrist[0] : EASY.wrist[1]), q[6] / D / (q[6] < 0 ? -EASY.tilt[0] : EASY.tilt[1]));
  if (d <= 0 && w <= 1 && q[2] >= EASY.turn[0] * D && q[2] <= turnMax(q, EASY) * D && o[35] > -0.6) return q; SELF.set(q);
  solve(q, s, [[F.P, o[12], o[13], o[14], 14], [F.a, o[15], o[16], o[17], 2], [F.f, o[18], o[19], o[20], 1.5]], SELF, HOLD, { tries: 8 }); return q;
}
// a little further than the swing goes by itself, to put the paddle on a ball that isn't quite where it was expected. For players who are played live
const GIVE = some(2);
export function meet(q, s, p, a, f, wa = 1, wf = 1, tries = 6, near = q) { SELF.set(near); solve(q, s, [[F.P, ...p, 14], [F.a, ...a, wa], [F.f, ...f, wf]], SELF, GIVE, { tries }); return q; }
// keeps a joint from passing its easy range by simply stopping it there
export function within(q) { q[2] = clamp(q[2], EASY.turn[0] * D, turnMax(q, EASY) * D); q[3] = clamp(q[3], EASY.elbow[0] * D, EASY.elbow[1] * D); q[4] = clamp(q[4], EASY.roll[0] * D, EASY.roll[1] * D); const k = hypot(q[5] / D / (q[5] < 0 ? -EASY.wrist[0] : EASY.wrist[1]), q[6] / D / (q[6] < 0 ? -EASY.tilt[0] : EASY.tilt[1])); if (k > 1) { q[5] /= k; q[6] /= k; } return q; }
// the free arm follows its hand from frame to frame. palm: which way the palm should face, and how much that matters
const FREE = some(1.1), KEEP = [0.5, 0.5, 0.45, 0.4, 0.4, 0.5, 0.6], P0 = new Float64Array(8), L0 = new Float64Array(8);
export function follow(q, s, hand, palm, wn, { first = false, tries = 2, near = null, axis = null } = {}) {
  OTHER = near; try { return chase(q, s, hand, palm, wn, first, tries, axis); } finally { OTHER = null; }
}
// points along the paddle arm and handle, o, as the free arm sees them (exact x-mirror in orthonormal shoulder frame T, zero allocations)
const _NA = Array.from({ length: 5 }, () => [0, 0, 0]), _NA4 = _NA.slice(0, 4);
export function nearArm(T, o, four = false) {
  const ex = o[3], ey = o[4], ez = o[5], dx = o[6] - ex, dy = o[7] - ey, dz = o[8] - ez;
  _NA[0][0] = -ex; _NA[0][1] = ey; _NA[0][2] = ez;
  _NA[1][0] = -(ex + dx * 0.33); _NA[1][1] = ey + dy * 0.33; _NA[1][2] = ez + dz * 0.33;
  _NA[2][0] = -(ex + dx * 0.67); _NA[2][1] = ey + dy * 0.67; _NA[2][2] = ez + dz * 0.67;
  _NA[3][0] = -o[6]; _NA[3][1] = o[7]; _NA[3][2] = o[8];
  if (four) return _NA4;
  _NA[4][0] = -o[9]; _NA[4][1] = o[10]; _NA[4][2] = o[11];
  return _NA;
}
const _g1 = [F.G, 0, 0, 0, 5], _g2 = [F.n, 0, 0, 0, 0], _cg = [];
function chase(q, s, hand, palm, wn, first, tries, axis) {
  _cg.length = 0;
  _g1[1] = hand[0]; _g1[2] = hand[1]; _g1[3] = hand[2]; _cg.push(_g1);
  if (wn > 0.01) { _g2[1] = palm[0]; _g2[2] = palm[1]; _g2[3] = palm[2]; _g2[4] = wn; _cg.push(_g2); }
  if (axis) for (let i = 0; i < axis.length; i++) _cg.push(axis[i]); /* more to go by, such as which way the handle runs for a second hand on it */
  if (first) { q.set(LOOSE); solve(q, s, _cg, LOOSE, FREE, { hit: 2, tries: 60 }); return q; }
  for (let i = 0; i < 7; i++) { const a = FREE[i] * FREE[i], b = KEEP[i] * KEEP[i]; P0[i] = (a * LOOSE[i] + b * q[i]) / (a + b); L0[i] = sqrt(a + b); } solve(q, s, _cg, P0, L0, { hit: 2, tries }); return q;
}
// Smoothing can leave the free arm brushing the body or the paddle arm. Moves it clear, hand as near as can be to where it was. True if it had to
const _clg = [[F.G, 0, 0, 0, 1.5]];
export function clear(q, s, near) {
  place(q, s, T0); const o = T0; let hit = inside(o[3], o[4], o[5], s, 0.04) > 0 || inside(o[6], o[7], o[8], s, 0.05) > 0 || inside((o[3] + o[6]) / 2, (o[4] + o[7]) / 2, (o[5] + o[8]) / 2, s, 0.07) > 0;
  if (!hit) {
    const r2 = (0.28 * s) ** 2, ex = o[3], ey = o[4], ez = o[5], dx = (o[6] - ex) * 0.25, dy = (o[7] - ey) * 0.25, dz = (o[8] - ez) * 0.25;
    for (let i = 0; i <= 4 && !hit; i++) {
      const qx = ex + dx * i, qy = ey + dy * i, qz = ez + dz * i;
      for (let j = 0; j < near.length; j++) { const p = near[j], ux = qx - p[0], uy = qy - p[1], uz = qz - p[2]; if (ux * ux + uy * uy + uz * uz < r2) { hit = true; break; } }
    }
  }
  if (!hit) return false; SELF.set(q); OTHER = near; _clg[0][1] = o[9]; _clg[0][2] = o[10]; _clg[0][3] = o[11]; try { solve(q, s, _clg, SELF, HOLD, { hit: 3, tries: 8 }); } finally { OTHER = null; } return true;
}
// what an arm is doing that a real one can't: [joint, how many degrees too far]. Empty when all is well. The tests use this
export function strain(q, R = RANGE) {
  const d = Array.from(q, v => v / D), out = [], see = (n, v, [a, b]) => { const e = v < a ? a - v : v > b ? v - b : 0; if (e > 0.5) out.push([n, e]); }; place(q, 1, O);
  see('elbow', d[3], R.elbow); see('forearm', d[4], R.roll); see('wrist', d[5], R.wrist); see('wrist tilt', d[6], R.tilt); see('upper arm turn', d[2], [R.turn[0], turnMax(q, R)]); see('arm raised', raise(q) / D, [0, R.raise]); see('arm behind the back', -Math.asin(clamp(O[35], -1, 1)) / D, [-90, R.behind]);
  return out;
}

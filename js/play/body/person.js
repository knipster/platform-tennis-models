// The body under the clothes and the clothes over it, as distance fields, and the cages that are shrunk onto them.
// The figure stands with arms out and down at 45 degrees, feet on y = 0, facing +z, so its own left is +x. Everything is for a
// player 5.8 feet tall; the rest are scaled, because the swings are worked out that way too (see ../arm.js).
import { sin, cos, min, max, abs, PI, atan2, hyp, clamp, step, bump, lerp, smin, smax, egg, rod, along, Cage, finish, join } from './mesh.js';

// joints. The hip, knee, ankle, shoulder, elbow and wrist are where motion.js and arm.js put them
const R2 = Math.SQRT1_2;
export const AT = { pelvis: [0, 3.28, 0], spine: [0, 3.80, 0], neck: [0, 4.76, -0.04], head: [0, 5.12, 0.0], S: [0.54, 4.51, 0], hip: [0.245, 3.20, 0], knee: [0.245, 1.74, 0], ankle: [0.245, 0.30, 0], ball: [0.25, 0.07, 0.36] };
AT.E = [AT.S[0] + 1.04 * R2, AT.S[1] - 1.04 * R2, 0]; AT.W = [AT.E[0] + 0.93 * R2, AT.E[1] - 0.93 * R2, 0]; AT.C = [0, 4.66, 0]; AT.clav = [0.10, 4.62, 0];
// the same names for both sides: a left joint is its right partner's number plus one
const names = ['pelvis', 'spine', 'chest', 'neck', 'head', 'blink', 'paddle', 'skirt', 'tail1', 'tail2', 'tail3']; const pair = ['clav', 'delt', 'swing', 'half', 'upper', 'elbow', 'fore', 'mid', 'roll', 'hand', 'groin', 'thigh', 'bend', 'shin', 'foot', 'toe', ...['f1', 'f2', 'f3', 'f4', 'th'].flatMap(f => [f + 'a', f + 'b', f + 'c'])];
export const J = {}; names.forEach((n, i) => { J[n] = i; }); pair.forEach((n, i) => { J[n + 'R'] = names.length + i * 2; J[n + 'L'] = names.length + i * 2 + 1; }); export const JOINTS = names.length + pair.length * 2, swap = (j) => j < names.length ? j : names.length + ((j - names.length) ^ 1);

/* ---------- the body. m muscle, f fat, g 1 for a woman's figure */
const TRAP_A = [0.05, 4.715, -0.075], TRAP_B = [0.49, 4.495, -0.02], NECK_A = [0, 4.58, -0.07], NECK_B = [0, 5.0, -0.01], SHORT_A = [0.27, 2.9, 0], SHORT_B = [0.285, 2.0, 0.01];
export function shapeOf(look) {
  const m = look.muscle ?? 0.4, f = 0.85 * (look.weight ?? 0.3), g = look.figure === 'woman' ? 1 : 0, { S, E, W, hip, knee, ankle } = AT, mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], F1 = mid(E, W, 0.30), U1 = mid(S, E, 0.52);
  const ribA = 0.415 + 0.090 * m + 0.03 * f - 0.05 * g, ribC = 0.325 + 0.06 * m + 0.05 * f - 0.035 * g;
  const wA = 0.368 + 0.050 * m + 0.14 * f - 0.05 * g, wC = 0.27 + 0.03 * m + 0.15 * f - 0.025 * g, wZ = 0.005 + 0.05 * f;
  const hA = 0.420 + 0.040 * m + 0.100 * f + 0.035 * g, hC = 0.315 + 0.02 * m + 0.07 * f + 0.01 * g;
  const glZ = -0.15 - 0.02 * g, glA = 0.215 + 0.03 * f, glC = 0.20 + 0.03 * f + 0.02 * m;
  const tr0 = 0.140 + 0.05 * m + 0.02 * f - 0.015 * g, tr1 = 0.134 + 0.050 * m + 0.02 * f - 0.016 * g;
  const chA = g ? 0.165 + 0.02 * f : 0.23, chB = g ? 0.155 : 0.17, chC = g ? 0.155 + 0.03 * f : 0.125 + 0.065 * m + 0.03 * f, chX = g ? 0.185 : 0.20, chY = g ? 4.17 : 4.30, chZ = g ? 0.185 : 0.165;
  const nk0 = 0.215 + 0.045 * m - 0.03 * g, nk1 = 0.185 + 0.04 * m + 0.015 * f - 0.035 * g, hasLat = m > 0.3, latK = 0.14 * m;
  const torso = (ax, y, z) => {
    let d = smin(egg(ax, y, z, 0, 4.08, -0.015, ribA, 0.62, ribC), egg(ax, y, z, 0, 3.62, wZ, wA, 0.50, wC), 0.22);
    if (y < 3.95 || d > 0.25) d = smin(d, egg(ax, y, z, 0, 3.16, -0.02, hA, 0.36, hC), 0.20);
    if (y < 3.70 || d > 0.25) d = smin(d, egg(ax, y, z, 0.18, 3.04, glZ, glA, 0.23, glC), 0.12);
    if (y > 4.00 || d > 0.25) d = smin(d, rod(ax, y, z, TRAP_A, TRAP_B, tr0, tr1), 0.13);
    if (y > 3.55 || d > 0.25) d = smin(d, egg(ax, y, z, chX, chY, chZ, chA, chB, chC), 0.10);
    if (hasLat && (y > 3.35 || d > 0.25)) d = smin(d, egg(ax, y, z, 0.36, 4.10, -0.10, 0.15, 0.32, 0.18), latK);
    if (y > 4.10 || d > 0.25) d = smin(d, rod(ax, y, z, NECK_A, NECK_B, nk0, nk1), 0.12);
    return d;
  };
  const ra = [0.130 + 0.056 * m + 0.024 * f - 0.018 * g, 0.110 + 0.058 * m + 0.030 * f - 0.014 * g, 0.098 + 0.032 * m + 0.020 * f - 0.010 * g, 0.103 + 0.046 * m + 0.020 * f - 0.013 * g, 0.078 + 0.010 * m + 0.008 * f - 0.010 * g];
  const arm = (ax, y, z) => { let d = smin(rod(ax, y, z, S, U1, ra[0], ra[1]), rod(ax, y, z, U1, E, ra[1], ra[2]), 0.06); d = smin(d, rod(ax, y, z, E, F1, ra[2], ra[3]), 0.045); return smin(d, rod(ax, y, z, F1, W, ra[3], ra[4]), 0.05); };
  const rl = [0.226 + 0.066 * m + 0.070 * f + 0.012 * g, 0.154 + 0.034 * m + 0.034 * f - 0.006 * g, 0.138 + 0.042 * m + 0.026 * f - 0.008 * g, 0.108 + 0.008 * m + 0.012 * f - 0.008 * g], th = [hip[0] + 0.035, 2.98, -0.015], kn = [knee[0] + 0.005, knee[1], 0.015];
  const qA = 0.14 + 0.03 * m, qC = 0.165 + 0.05 * m, rl1s = rl[1] * 0.94, rl2p = rl[2] + 0.02;
  const leg = (ax, y, z) => {
    let d = smin(rod(ax, y, z, th, kn, rl[0], rl[1]), rod(ax, y, z, kn, ankle, rl1s, rl[3]), 0.08);
    if (y > 1.55 || d > 0.25) d = smin(d, egg(ax, y, z, 0.32, 2.52, 0.03, qA, 0.5, qC), 0.12);
    if (y < 2.15 || d > 0.25) d = smin(d, egg(ax, y, z, 0.255, 1.27, -0.065, rl[2], 0.36, rl2p), 0.07);
    return d;
  };
  return { m, f, g, torso, arm, leg, wrist: ra[4], neck: ra };
}

/* ---------- clothes */
export const TOPS = { // ease: how far the cloth stands off the trunk and the arms. hem: where it ends. cuff: how far down the arm, 1 the elbow, 2 the wrist
  'quarter-zip': { ease: 0.035, arm: 0.020, hem: 2.88, cuff: 1.93, fold: 0.75, collar: 'stand' }, crew: { ease: 0.056, arm: 0.030, hem: 2.88, cuff: 1.90, fold: 1.1, collar: 'rib', band: 1 }, hoodie: { ease: 0.072, arm: 0.036, hem: 2.87, cuff: 1.90, fold: 1.2, collar: 'hood', band: 1 },
  jacket: { ease: 0.052, arm: 0.030, hem: 2.87, cuff: 1.92, fold: 0.85, collar: 'open', band: 1 }, vest: { ease: 0.080, arm: 0.020, hem: 2.90, cuff: 1.93, fold: 0.6, collar: 'stand', quilt: 1 }, tee: { ease: 0.048, arm: 0.056, hem: 2.84, cuff: 0.62, fold: 1, collar: 'rib' }, 'long-sleeve': { ease: 0.026, arm: 0.018, hem: 2.87, cuff: 1.94, fold: 0.6, collar: 'rib' },
};
export const BOTTOMS = { sweatpants: { ease: 0.055, knee: 0.078, end: 0.066, stop: 0.40, fold: 1.5, band: 1 }, joggers: { ease: 0.034, knee: 0.040, end: 0.034, stop: 0.47, fold: 1, band: 1 }, pants: { ease: 0.034, knee: 0.042, end: 0.064, stop: 0.31, fold: 1 }, leggings: { ease: 0.010, knee: 0.010, end: 0.010, stop: 0.44, fold: 0.25 }, shorts: { ease: 0.055, knee: 0.080, end: 0.1, stop: 2.02, fold: 0.7 }, skirt: { cover: 0.050, ease: 0.010, knee: 0.010, end: 0.010, stop: 0.44, fold: 0.25 } };

const CROTCH = 2.87;
export function dress(look) {
  const B = shapeOf(look), T = { ...TOPS[look.top?.style] || TOPS['quarter-zip'] }, sl = look.top?.sleeves, L = { ...BOTTOMS[look.bottom?.style] || BOTTOMS.joggers }, { S, E, W } = AT, big = 0.6 + 0.6 * B.f, k = T.fold; T.hem += lerp(3.30, 2.86, clamp(look.top?.length ?? 0.35)) - 2.87; if (sl === 'pushed' && T.cuff > 1) T.cuff = 1.42; if (sl === 'short' || T.cuff < 1) { T.cuff = 0.62; T.arm = max(T.arm, 0.045); }
  const shortR0 = 0.33 + 0.05 * B.f, shortR1 = 0.300 + 0.04 * B.f, legMinEase = min(0.03, L.ease), hipCover = (L.cover || L.ease) + 0.026, hemCover = L.cover ? 0.045 : 0.022;
  const sleeve = (ax, y, z, sd) => { // folds gather inside the elbow and above the cuff
    const u = along(ax, y, z, S, E), t = u < 1 ? u : 1 + along(ax, y, z, E, W);
    let d = B.arm(ax, y, z) - T.arm + (T.cuff > 1.5 ? 0.016 * step(T.cuff - 0.14, T.cuff - 0.02, t) : 0) - (T.cuff > 1 ? 0.012 * bump(t, T.cuff - 0.2, 0.2) : 0.02 * step(0.2, 0.6, t));
    if (T.cuff > 1) {
      const b1 = bump(t, 1.03, 0.26), b2 = bump(t, T.cuff - 0.18, 0.17), b3 = bump(t, 0.52, 0.24);
      if (b1 || b2 || b3) {
        const a = atan2(z, (ax - S[0]) * R2 + (y - S[1]) * R2);
        if (b1) d -= k * 0.0135 * sin(t * 33 + 1.7 * sin(a + 0.6 + sd) + sd) * (0.35 + 0.65 * step(-0.5, 0.9, cos(a - 1.2))) * b1;
        if (b2) d -= k * 0.0105 * sin(t * 40 + 2.1 * sin(a + 2 + sd)) * b2 * (T.cuff < 1.5 ? 1.7 : 1);
        if (b3) d -= k * 0.009 * sin(t * 23 + 2.6 * sin(a + 1 - sd)) * b3;
      }
    }
    return d;
  };
  const trunk = (ax, y, z, sd) => { // the cloth hangs straight across the middle of the back and seat
    const tBase = B.torso(ax + 0.13 * bump(ax, 0, 0.17) * step(3.62, 3.40, y), y, z);
    let d = tBase - T.ease - 0.018 * step(3.7, 3.2, y);
    if (y < 3.45) d = smin(d, max(B.leg(ax, y, z), (ax < 0.35 ? B.torso(ax, y, z) : tBase) - 0.10) - hipCover, 0.10);
    if (y < T.hem + 0.30 && y > 2.88) d = smin(d, legs(sd ? -ax : ax, y, z) - hemCover, 0.04); // never inside what it hangs over
    if (T.quilt) { const r = abs(sin((y - 3.0) * PI / 0.185)); return d - 0.030 * r ** 0.55 * step(4.72, 4.62, y) + 0.012; }
    const bW = bump(y, 3.46, 0.26);
    if (bW) d -= k * 0.0125 * sin(y * 25 + 2.0 * sin(atan2(z, ax) * 1.5 + 0.7 + sd) + 1.2 * cos(ax * 7)) * bW * (0.35 + 0.65 * step(0.12, 0.42, ax));
    const bA = bump(ax, 0.40, 0.13) * bump(y, 4.13, 0.24);
    if (bA) d -= k * 0.0135 * sin((ax * 1.15 + y * 0.9) * 26 + 2.4 * z + sd) * bA;
    const bC = bump(y, 3.86, 0.22);
    if (bC) d -= k * 0.008 * sin((y * 0.7 - ax * 1.2) * 19 + sd * 2) * bC * step(0.05, 0.25, abs(z)) * step(0.03, 0.18, ax);
    if (T.band) d -= k * 0.022 * bump(y, T.hem + 0.21, 0.075);
    return d;
  };
  const top = (x, y, z) => { const ax = abs(x), sd = x > 0 ? 0 : 1.9, t = trunk(ax, y, z, sd); if (ax < 0.30 || y > 4.95) return t; const s = sleeve(ax, y, z, sd), u = along(ax, y, z, S, E); return smin(t, s, T.quilt ? 0.02 : 0.12 - 0.08 * step(0.28, 0.80, u)); };
  const sleeveOnly = (x, y, z) => sleeve(abs(x), y, z, x > 0 ? 0 : 1.9), trunkOnly = (x, y, z) => trunk(abs(x), y, z, x > 0 ? 0 : 1.9);
  const bottom = (x, y, z) => { const d = legs(x, y, z) + (L.cover ? 0.075 : L.stop > 1 ? 0.092 : 0.050) * step(T.hem + 0.02, T.hem + 0.13, y) + (L.cover ? 0.075 * step(0.30, 0.10, abs(x)) * step(2.46, 2.68, y) * step(-0.05, 0.10, z) : 0); return smax(d, min(0.010 + 0.014 * step(2.8, 2.4, y) - abs(x), CROTCH - y), 0.03); }; // the legs stay apart
  function legs(x, y, z) {
    const ax = abs(x), sd = x > 0 ? 0 : 2.3, e = y > 1.74 ? lerp(L.knee, L.ease, step(1.74, 2.9, y)) : lerp(L.end, L.knee, step(0.4, 1.74, y)), q = L.fold;
    let d = B.leg(ax, y, z) - e;
    const bK = bump(y, 1.72, 0.24), bS = L.stop < 1 ? bump(y, L.stop + 0.24, 0.17) : 0, bH = bump(y, 2.92, 0.18), bT = bump(y, 2.4, 0.3);
    let a = 0; if (L.stop > 1 || bK || bS || bT) a = atan2(z, ax - 0.26);
    if (L.stop > 1) d = min(d, rod(ax, y, z, SHORT_A, SHORT_B, shortR0, shortR1)) - 0.010 * q * sin(a * 4 + sd) * step(2.7, 2.1, y);
    if (bK) d -= q * 0.0140 * sin(y * 27 + 1.8 * sin(a + 0.5 + sd)) * bK * (0.4 + 0.6 * step(0.4, -0.5, sin(a))); // behind the knee
    if (bS) d -= q * 0.0125 * sin(y * 24 + 2.2 * sin(a + sd) + sd) * bS;
    if (bH) d -= q * 0.0130 * sin((y + ax * 1.5) * 21 + sd) * bH * step(-0.05, 0.2, z) * step(0.03, 0.12, ax);
    if (bT) d -= q * 0.008 * sin((y * 0.8 - ax) * 17 + 2 * sin(a)) * bT;
    if (y < 2.25) return d;
    return smin(d, B.torso(ax + 0.08 * bump(ax, 0, 0.16) * step(3.62, 3.40, y), y, z) - legMinEase, 0.13);
  }
  return { B, T, L, top, bottom, sleeve: sleeveOnly, trunk: trunkOnly, big };
}

/* ---------- cages */
const RING = (n) => Array.from({ length: n }, (_, j) => j / n * PI * 2);
// the top: a trunk of 16 columns with a hole of eight points at each shoulder for the sleeve to grow from. Column 0 is the middle of the chest, 4 the left side
export function topCage(T, mats) {
  const c = new Cage(), hem = T.hem, rows = [], N = 16, el = (y, w, d, z0 = 0, side = 0, fix) => rows.push(RING(N).map((a) => c.point([w * sin(a), y + side * abs(sin(a)) ** 3, z0 + d * cos(a)], fix)));
  for (const [i, y] of [hem, hem + 0.13, lerp(hem + 0.13, 3.72, 0.32), lerp(hem + 0.13, 3.72, 0.66), 3.72, 3.92].entries()) el(y, 0.5, 0.38, 0, 0, i ? null : [1, y]); el(4.10, 0.48, 0.38); el(4.32, 0.5, 0.36, 0, 0.06); el(4.55, 0.50, 0.28, -0.03, 0.16); el(4.70, 0.32, 0.23, -0.05, 0.10);
  rows.push(RING(N).map(a => { const q = 0.5 - 0.5 * cos(a), r = T.neckR; return c.point([r * sin(a), 4.755 + 0.125 * q, -0.035 + r * 1.02 * cos(a)], ['still']); }));
  const a = 6, hole = (j) => (j === 3 || j === 4 || j === 11 || j === 12); c.skin(rows, (i, j) => i >= a && i < a + 2 && hole(j) ? null : mats.trunk(i, j));
  for (const s of [1, -1]) {
    const m = s > 0 ? 4 : 12, k = s > 0 ? 1 : -1, r0 = [[a + 2, 0], [a + 2, -1], [a + 1, -1], [a, -1], [a, 0], [a, 1], [a + 1, 1], [a + 2, 1]].map(([i, j]) => rows[i][m + j * k]), { S, E, W } = AT, end = T.cuff, ts = end < 1 ? [0.24, 0.44, end] : end < 1.5 ? [0.24, 0.46, 0.68, 0.86, 1.0, 1.14, end - 0.10, end] : [0.24, 0.46, 0.68, 0.86, 1.0, 1.14, 1.34, 1.58, end - 0.13, end], R = [r0];
    ts.forEach((t, i) => { const [A, B, u] = t < 1 ? [S, E, t] : [E, W, t - 1], o = [0, 1, 2].map(q => lerp(A[q], B[q], u)), r = t < 1 ? 0.2 : 0.16; R.push(RING(8).map(w => { const p = c.point([s * (o[0] + r * R2 * cos(w)), o[1] + r * R2 * cos(w), r * sin(w)]); if (i === ts.length - 1) c.end = [...(c.end || []), p]; return p; })); });
    c.skin(R, (i, j) => mats.sleeve(i, j, R.length - 1));
  } return c;
}
// trousers: a seat of 16 columns that parts into two legs of twelve
export function bottomCage(L, hem, mats) {
  const c = new Cage(), rows = [], N = 16; for (const [i, y] of [min(3.56, hem + 0.25), 3.02 + (min(3.56, hem + 0.25) - 3.02) * 0.66, 3.02 + (min(3.56, hem + 0.25) - 3.02) * 0.33, 3.02].entries()) rows.push(RING(N).map(a => c.point([0.46 * sin(a), y, -0.02 + 0.33 * cos(a)], i ? null : [1, y]))); c.skin(rows, (i, j) => mats.seat(i, j));
  const low = rows[3], under = [0.75, 0.5, 0.25].map(t => c.point([0, CROTCH + 0.01, lerp(-0.2, 0.2, t) - 0.02])); // back to front is 0.25 to 0.75
  const ys = L.stop > 1 ? [2.76, 2.5, 2.25, L.stop] : [2.76, 2.48, 2.20, 1.94, 1.74, 1.54, 1.30, 1.04, 0.80, L.stop + 0.13, L.stop];
  for (const s of [1, -1]) {
    const r0 = [...Array(9).keys()].map(j => low[(s > 0 ? j : N - j) % N]).concat([under[2], under[1], under[0]]), R = [r0], ang = [...Array(9).keys()].map(i => -PI / 4 + i * PI * 1.5 / 8).concat([1.25 + 0.125, 1.5, 1.625].map(v => v * PI));
    ys.forEach((y, i) => { const r = y > 1.74 ? lerp(0.2, 0.3, (y - 1.74) / 1.2) : 0.17; R.push(ang.map(w => c.point([s * (0.26 + r * sin(w)), y, r * cos(w)], i === ys.length - 1 ? [1, y] : ['side', s]))); }); c.skin(R, (i, j) => mats.leg(i, j, R.length - 1));
  } return c;
}

/* ---------- how the joints move the cloth. Each answers { joint: weight } for a point */
const put = (o, j, v) => { if (v > 0.001) o[j] = (o[j] || 0) + v; return o; };
export function armWeights(x, y, z, sleeve = 1) {
  const s = x < 0 ? 'R' : 'L', ax = abs(x), { S, E, W } = AT, L1 = 1.04, L2 = 0.93, a = ((ax - S[0]) - (y - S[1])) * R2, u = a - L1, w = {}; // a: feet down the arm from the shoulder
  const on = step(-0.14, 0.30, a) * sleeve, el = step(-0.17, 0.17, u), mid = 4 * el * (1 - el), up = 1 - el, tw = step(0.15, 0.85, a), f = u / L2, ro = step(0.12, 0.95, f);
  const tri = (t) => [max(0, 1 - 2 * t), 1 - abs(2 * t - 1), max(0, 2 * t - 1)], A = tri(tw), B = tri(ro), half = 0.5 * mid, near = 1 - step(0.06, 0.48, a); // wider smooth shoulder blend prevents pauldron bulge
  put(w, J['clav' + s], (1 - on) * 0.65); put(w, J.chest, (1 - on) * 0.35); put(w, J['delt' + s], on * up * near); ['swing', 'half', 'upper'].forEach((n, i) => put(w, J[n + s], on * up * (1 - near) * (1 - half) * A[i])); ['fore', 'mid', 'roll'].forEach((n, i) => put(w, J[n + s], on * el * (1 - half) * B[i])); put(w, J['elbow' + s], on * half * (el + up * (1 - near))); return w;
}
// a skirt lies on the thighs in front, more so further down, and hangs from the seat behind (see player.js), so its hem stays level
export function skirtWeights(x, y, z) { const w = legSkirt(x, y, z), k = SK.k * step(3.36, 2.90, y) * max(step(0.16, -0.24, z), SK.front * bump(x, 0, 0.15)), o = {}; for (const j in w) o[j] = w[j] * (1 - k); o[J.skirt] = k; return o; }
export const SK = { k: 1, front: 0.40 };
function legSkirt(x, y, z) { const w = {}, l = step(-0.34, 0.34, x), k = step(3.42, 2.86, y), mid = 4 * k * (1 - k) * 0.6; put(w, J.pelvis, (1 - k) * (1 - mid)); for (const [s, v] of [['L', l], ['R', 1 - l]]) { put(w, J['groin' + s], mid * v); put(w, J['thigh' + s], k * (1 - mid) * v); } return w; }
export function trunkWeights(x, y, z, skirt = false) { // the hem goes with whatever it hangs over, so that never shows through it
  const w = {}, a = step(3.34, 3.74, y), b = step(3.76, 4.22, y), s = x < 0 ? 'R' : 'L', c = step(0.10, 0.44, abs(x)) * step(4.26, 4.58, y) * 0.8; put(w, J.pelvis, 1 - a); put(w, J.spine, a * (1 - b)); put(w, J.chest, a * b * (1 - c)); put(w, J['clav' + s], a * b * c); if (y < 3.40) { const k = 0.94 * step(3.36, 2.96, y), l = (skirt ? skirtWeights : legWeights)(x, y, z); for (const j in w) w[j] *= 1 - k; for (const j in l) put(w, j, l[j] * k); } const n = 0.55 * step(4.80, 5.02, y); if (n) { for (const j in w) w[j] *= 1 - n; put(w, J.neck, n); } return w;
}
export function legWeights(x, y, z) {
  const w = {}, r = 0.012 + 0.078 * step(2.55, 2.88, y), l = step(-r, r, x), down = step(3.24, 2.86, y), knee = step(1.94, 1.56, y), mid = 4 * knee * (1 - knee) * 0.5, g = 4 * down * (1 - down) * 0.6; put(w, J.pelvis, (1 - down) * (1 - g));
  for (const [s, k] of [['L', l], ['R', 1 - l]]) { if (k < 0.001) continue; put(w, J['groin' + s], k * g); put(w, J['thigh' + s], k * down * (1 - g) * (1 - knee) * (1 - mid)); put(w, J['shin' + s], k * down * knee * (1 - mid)); put(w, J['bend' + s], k * down * mid); } return w;
}

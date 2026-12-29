// Faces, hair and headwear. The head has a frame of its own: the origin is midway between the ears, y up, z out of the face, in feet.
// Nobody real: the faces come from a handful of numbers (see players.js).
import { sin, cos, min, max, abs, sqrt, PI, atan2, hyp, clamp, step, bump, lerp, smin, smax, egg, rod, grad, add, sub, unit, mix3, sheet, cord, join, PIECE, turn, outward, cross, dot, table, out, dirOf, MID, rosy, dark, ball } from './mesh.js';
import { hairline, cover } from './hair.js';
import { J, AT } from './person.js';
import { mustache, words } from './dressing.js';
export { ball };
export { hairPieces, HAIRS } from './hair.js';

export const HEAD = [0, 5.365, 0.025], BIG = 1.055, EYE = [0.110, 0.018, 0.236], ER = 0.056;

// The mouth, from how a real one smiles: the corners go out, up and back in equal parts, about a tenth of the mouth's width each; the upper lip draws up by a quarter and
// thins, which leaves its edge nearly level; the lower lip hangs in a deeper curve, and the edges of the upper teeth follow it. Seen from the side the lips and chin stay nearly in line. s: how big the smile is, o: how far open.
// X: half its width; at: how high the corners are; top and low: the edges of the lips either side of the gap; up and down: how thick the lips are
function mouthOf(F, g) {
  const s = F.smile, o = F.open, X = 0.075 - 0.004 * g + 0.004 * F.lips + 0.022 * s, lp = 0.62 + 0.72 * F.lips, at = -0.2055 + 0.0175 * s, yu = -0.205 + (0.002 + 0.011 * o) * s + 0.0025 * o, gap = o * (0.007 + 0.021 * s), T = (x) => min(1, abs(x) / X);
  const bend = (t, k) => k * t * t + (1 - k) * t ** 4, top = (x) => lerp(yu - 0.0012 * (1 - o) * bump(x, 0, 0.012), at, bend(T(x), o ? 0.55 : 0.42)), low = (x) => lerp(yu - gap, at, bend(T(x), lerp(0.42, 0.90, o))), end = (t) => (1 - min(1, t) ** 2.4) ** 0.62;
  return { s, o, X, at, gap, T, top, low, up: (x) => 0.0215 * lp * (1 - 0.18 * s) * end(T(x)) * (1 - 0.16 * (1 - 0.5 * s) * bump(x, 0, 0.012) + 0.05 * bump(abs(x), 0.020, 0.012)), down: (x) => 0.0235 * lp * (1 - 0.18 * s) * end(T(x)) };
}
export const neckSize = (look) => 1 + 0.30 * ((look.face?.neck ?? 0.5) - 0.5) - (look.figure === 'woman' ? 0.15 : 0); // how wide the neck is, for the collars too
export function faceOf(look, rest = 0) { // rest: 1 for the same face with its smile let go
  const F = { jaw: 0.5, chin: 0.5, nose: 0.5, brow: 0.5, cheeks: 0.5, lips: 0.5, eyes: 0.5, neck: 0.5, round: 0, age: 0.3, smile: 0, ...(look.face || {}) }, calm = (look.mouth || 'relaxed') === 'relaxed', g = look.figure === 'woman' ? 1 : 0, fat = look.weight ?? 0.3, rd = step(0.45, 0.85, fat), jw = 0.150 + 0.030 * F.jaw - 0.016 * g + 0.010 * fat, br = (0.48 + 0.48 * F.brow) * (1 - 0.62 * g), n = 0.85 + 0.32 * F.nose - 0.06 * g, nz = 0.016 * F.round, ny = 0.007 * F.round; F.smile = calm ? 0 : clamp(F.smile) * (1 - rest); F.open = look.mouth === 'open smile' ? 1 - rest : 0; const Mo = mouthOf(F, g), sm = F.smile;
  const skull = (ax, y, z) => smin(egg(ax, y, z, 0, 0.125, -0.045, 0.250, 0.275, 0.300), egg(ax, y, z, 0, 0.115, 0.10, 0.212, 0.215, 0.200), 0.10);
  // a softer jaw draws the face in below the cheekbones, sets the corners of the jaw higher and rounds the chin. A man's is square from the middle of the setting up, a woman's only at the top
  const soft = g ? 1 - 0.85 * F.jaw : max(0, 1 - F.jaw / 0.3), slim = 0.225 * soft * (1 - 0.40 * F.round), lift = 0.030 * soft, cw = 1 - 0.26 * g * (1 - 0.8 * F.chin) * (1 - 0.6 * F.round);
  const bone = (x, y, z) => { const k = 1 - slim * step(-0.02, -0.30, y); return shape(x / k, y, z) * k; };
  const RO = F.round, puff = (d, ax, y, z) => RO ? lerp(d, smin(smin(d, egg(ax, y, z, 0.106, -0.122, 0.148, 0.092, 0.092, 0.106), 0.10), rod(ax, y, z, [0.100, -0.170, 0.110], [0.046, -0.252, 0.182], 0.080, 0.078), 0.10), RO) : d; // a round face: full cheeks over a short chin
  const shape = (ax, y0, z) => { const y = y0 - 0.036 * RO * step(-0.20, -0.31, y0);
    let d = skull(ax, y, z); d = smin(d, egg(ax, y, z, 0, -0.075, 0.105, 0.178 + 0.012 * fat, 0.250, 0.180), 0.09); // the middle of the face
    d = smin(d, rod(ax, y, z, [jw, -0.155 - 0.01 * F.jaw + lift, 0.015], [(0.030 + 0.012 * F.jaw) * cw, -0.312 + 0.3 * lift, 0.212], 0.048 + 0.012 * fat - 0.006 * soft, 0.046 - 0.006 * soft), 0.085); d = smin(d, rod(ax, y, z, [jw + 0.012, -0.02, -0.01], [jw, -0.155 + lift, 0.015], 0.052, 0.048 - 0.006 * soft), 0.08); // jaw
    d = smin(d, egg(ax, y, z, 0, -0.305 - 0.010 * F.chin, 0.246 + 0.012 * F.chin, (0.062 + 0.014 * F.jaw * (1 - g)) * cw, 0.048 - 0.006 * soft * (1 - F.round), 0.048 - 0.004 * soft), 0.05 + 0.03 * F.round);
    d = smin(d, egg(ax, y, z, 0.132, -0.048, 0.184, 0.064, 0.054, 0.062 + 0.010 * F.cheeks), 0.088); d = smin(d, egg(ax, y, z, 0.105, -0.148, 0.166, 0.076, 0.096, 0.080 + 0.012 * fat), 0.088); if (rd) d = smin(d, egg(ax, y, z, 0.115, -0.165, 0.110, 0.085 + 0.022 * rd, 0.115, 0.100 + 0.010 * rd), 0.10); // cheeks
    d = smin(d, rod(ax, y, z, [0.018, 0.078, 0.278], [0.150, 0.082, 0.222], 0.023 + 0.009 * br, 0.021), 0.058); return puff(d, ax, y, z);
  };
  const face = (x, y, z) => {
    const ax = abs(x); let d = bone(ax, y, z); if (z < -0.02 || y > 0.26) return d;
    // softer orbital sockets so faces look fresh and healthy instead of sunken
    d = smax(d, -egg(ax, y, z, 0.103, 0.014, 0.338, 0.062, 0.037, 0.045), 0.058); d = smin(d, egg(ax, y, z, ...EYE, ER + 0.003, ER + 0.001, ER + 0.003), 0.020);
    d = smin(d, rod(ax, y, z, [0, 0.050, 0.284], [0, -0.064 + ny, 0.333 + 0.011 * F.nose - nz], 0.021 * n, 0.0255 * n), 0.038); d = smin(d, egg(ax, y, z, 0, -0.088 + ny, 0.345 + 0.009 * F.nose - nz, 0.0315 * n, 0.026 * n, 0.0325 * n), 0.025); d = smin(d, rod(ax, y, z, [0, -0.03, 0.262], [0, -0.092, 0.312], 0.034 * n, 0.030 * n), 0.022); d = smin(d, egg(ax, y, z, 0.0355 * n, -0.103 + ny, 0.312 - 0.4 * nz, 0.022 * n, 0.0215, 0.0285), 0.019); // nose
    d = smin(d, egg(ax, y, z, 0, -0.205, 0.232, 0.098, 0.080, 0.070), 0.052); d = smin(d, rod(ax, y, z, [0, -0.138, 0.270], [0.045, -0.158, 0.252], 0.026, 0.024), 0.032); // round the teeth, and up to the nose
    { const X = Mo.X, t = Mo.top(0.72 * X), l = Mo.low(0.72 * X); d = smin(d, rod(ax, y, z, [0.012, Mo.top(0) + 0.6 * Mo.up(0), 0.2950 - 0.006 * sm], [0.72 * X, t + 0.5 * Mo.up(0.72 * X), 0.264], 0.010 * (0.6 + 0.75 * F.lips) * (1 - 0.22 * sm), 0.006), 0.017); d = smin(d, rod(ax, y, z, [0, Mo.low(0) - 0.6 * Mo.down(0), 0.2935 - 0.001 * sm], [0.62 * X, l - 0.5 * Mo.down(0.62 * X), 0.264], 0.012 * (0.6 + 0.75 * F.lips) * (1 - 0.26 * sm), 0.006), 0.017); }
    d += 0.0032 * (1 - 0.6 * sm) * bump(ax, 0, 0.012) * bump(y, -0.158, 0.022) * step(0.25, 0.28, z); d += lerp(0.0052, 0.0028, soft) * bump(y, -0.262, lerp(0.016, 0.024, soft)) * step(0.08, 0.02, ax); d += (0.0028 + 0.0052 * sm) * bump(hyp(ax - Mo.X - 0.005, y - Mo.at), 0, 0.014) * step(0.12, 0.18, z); // gentler philtrum, chin cleft and corner tuck
    if (sm) { // cheeks lift gently over a soft nasolabial fold, and lower lids rise naturally
      d -= 0.015 * sm * bump(hyp(ax - 0.128, (y + 0.076) * 1.15, z - 0.22), 0, 0.062) + 0.005 * sm * bump(hyp(ax - Mo.X - 0.040, y + 0.175, z - 0.20), 0, 0.036) + 0.0032 * sm * bump(y, -0.015, 0.011) * bump(ax, 0.106, 0.040);
      const k = clamp((-0.098 - y) / 0.110), q = lerp(0.050, Mo.X + 0.024, k ** 0.8) + 0.009 * sin(k * PI); d += 0.0034 * (1 - 0.65 * RO) * sm * bump(ax, q, 0.018 + 0.008 * RO) * step(-0.090, -0.118, y) * step(-0.222, -0.180, y) * step(0.10, 0.16, z);
    }
    if (F.age > 0.2) { const k = F.age - 0.2, q = 0.058 + (-0.115 - y) * 0.42; d += 0.0055 * k * bump(ax, q, 0.011) * step(-0.105, -0.13, y) * step(-0.25, -0.20, y); d += 0.0028 * k * bump(y, -0.046 - 0.10 * (ax - 0.10) ** 2 * 10, 0.008) * bump(ax, 0.105, 0.05); d += 0.0024 * k * (bump(y, 0.150, 0.006) + bump(y, 0.180, 0.006)) * step(0.14, 0.05, ax); }
    return d;
  };
  // between open lips the face is hollow, with the edge of the hollow hidden under the lips
  const hollow = (x, y, z) => Mo.o && z > 0.12 && abs(x) < Mo.X ? Mo.o * step(0, 0.008, min(Mo.top(x) + 0.4 * Mo.up(x) - y, y - Mo.low(x) + 0.15 * Mo.down(x))) * step(0.80, 0.62, Mo.T(x)) : 0, f = Mo.o ? (x, y, z) => { const h = hollow(x, y, z); return face(x, y, z) + (h ? 0.032 * h : 0); } : face;
  const ng = [0.166 + 0.045 * (look.muscle ?? 0.4) + 0.01 * fat + 0.020 * rd - 0.035 * g], nk = neckSize(look), neckRod = (x, y, z0) => { const X = abs(x) / nk, z = (z0 + 0.06) / (1 - 0.6 * (1 - nk)) - 0.06; let d = rod(X, y, z, [0, -0.86, -0.075], [0, -0.16, -0.045], ng[0] + 0.028 + 0.026 * g, ng[0] - 0.006); d = smin(d, rod(X, y, z, [0.05, -0.80, 0.09], [0.165, -0.20, -0.03], 0.020, 0.030), 0.05 + 0.02 * g); d = smin(d, rod(X, y, z, [0, -0.58, -0.085], [0, -0.13, -0.150], ng[0] * 0.55, ng[0] * 0.68), 0.12); return g ? d * nk : nk * smin(d, egg(X, y, z, 0, -0.50, 0.118, 0.020, 0.030, 0.022), 0.03); };
  const mouthy = (ax, y, w = 0.014) => step(w, 0.001, max(y - Mo.top(ax) - Mo.up(ax), Mo.low(ax) - Mo.down(ax) - y)) * step(Mo.X + 0.012, Mo.X - 0.004, ax); // 1 on the lips and between them: a beard stops there
  return { mouthy, F, g, n, f, face, hollow, Mo, skull, neck: neckRod, all: (x, y, z) => smin(f(x, y, z), neckRod(x, y, z), 0.045), hipBone: bone };
}

const INSIDE = [0.155, 0.045, 0.042]; // warm dark interior mouth tone, less stark than pitch black
const SKIN_SURF = [0.54, 0.14, 3.62]; // kind 3 in player.js shader enables warm subsurface wrap on skin
export function headPieces(look, col, q, own, rest = 0, base = null) {
  const H = faceOf(look, rest), { F, f, g } = H, skin = col.skin, W = { [J.head]: 1 }, a = [], SK = SKIN_SURF, N = [12, 34, 56][q], M = [8, 26, 44][q], C = [0, -0.085, 0.03];
  const hl = hairline(look), press = cover(look), B = look.beard && look.beard !== 'none' ? look.beard : null, grain = (x, y, z) => sin(x * 91 + 3 * sin(y * 60)) * sin(y * 83 + 2 * sin(z * 71)) * sin(z * 97 + x * 40);
  // the scalp takes the hair's color a little past the hairline, and the skin under a beard its color, so neither ends in a hard edge
  const beardAt = (x, y, z) => B && y < (hl ? hl.line(atan2(abs(x), z)) - 0.02 : 9);
  const under = (x, y, z) => { const ax = abs(x), w = atan2(ax, z); let k = hl ? hl.paint * step(-0.026, 0.022, y - hl.line(w) + 0.007 * grain(x, y, z)) : 0; if (B && B !== 'mustache') { const t = B === 'goatee' ? step(0.105, 0.075, ax) * step(-0.135, -0.165, y) * step(0.1, 0.18, z) : step(0.015, -0.035, y - lerp(-0.135, 0.02, step(0.42, 1.18, w))) * step(1.52, 1.36, w) * step(-0.42, -0.30, y); k = max(k, 0.80 * t * (1 - H.mouthy(ax, y))); } return k; };
  const tone = (x, y, z) => { const k = under(x, y, z), c = skinTone(x, y, z); return k > 0.004 ? mix3(c, dark(beardAt(x, y, z) ? col.beardC : col.hair, 0.85), k) : c; };
  // healthy natural skin tone variation: subtle rosy cheeks/nose, gentle warm forehead/chin, softer eye-socket & under-chin shade
  const skinTone = (x, y, z) => {
    const ax = abs(x);
    const k = 0.42 * bump(hyp(ax - 0.132, (y + 0.062) * 1.2, z - 0.24), 0, 0.085) + 0.34 * bump(hyp(ax, y + 0.095, z - 0.35), 0, 0.055) + 0.16 * bump(y, -0.30, 0.055) * step(0.15, 0.25, z);
    const c = mix3(skin, rosy(skin, 0.72), clamp(k));
    const sh = 0.065 * bump(hyp((ax - 0.102) * 0.85, y - 0.048, z - 0.275), 0, 0.042) + 0.24 * step(-0.30, -0.40, y) * step(0.30, 0.1, z) + 0.22 * bump(hyp(ax - 0.016, y + 0.131, z - 0.338), 0, 0.011) + (look.stubble ? 0.17 * look.stubble * step(-0.10, -0.17, y) * step(-0.05, 0.05, z) : 0);
    return dark(c, 1 - sh);
  };
  const rows = (t) => t + 0.055 * (sin((t - 0.31) * 2 * PI) + sin(0.62 * PI)); // closer together at the mouth
  const el = (v) => v < 0.22 ? lerp(PI / 2, 0.62, v / 0.22) : v < 0.86 ? 0.62 - 1.24 * rows((v - 0.22) / 0.64) : lerp(-0.62, -1.36, (v - 0.86) / 0.14), az = (u) => { const t = u * 2 - 1, s = abs(t); return Math.sign(t) * PI * (0.44 * s + 0.56 * s ** 2.3); };
  const eps = q === 2 ? 0.003 : q ? 0.0045 : 0.012;
  const skinSheet = (P, nu, nv, field, color, weight, closed) => {
    const s = sheet(P, nu, nv, { color: [1, 1, 1], surf: SK, weight, closed, flip: false, noNormal: true });
    for (let i = 0; i < s.p.length; i += 3) {
      const px = s.p[i], py = s.p[i + 1], pz = s.p[i + 2], g0 = grad(field, px, py, pz, eps), nx = g0[0], ny = g0[1], nz = g0[2], c = color(px, py, pz);
      s.n[i] = nx; s.n[i + 1] = ny; s.n[i + 2] = nz; s.c[i] = c[0]; s.c[i + 1] = c[1]; s.c[i + 2] = c[2]; s.s[i / 3 * 4 + 3] = own([px, py, pz], [nx, ny, nz]);
    }
    return turn(s);
  };
  // exploit exact L-R symmetry of H.f and safe inside-out start in the open-mouth cavity (2x faster & 0.000000 asymmetry)
  let headS;
  if (base) {
    // fast calm-face morph: copy base head mesh and re-trace only the front face/mouth region (mirrored across x=0)
    const b0 = base.pieces[0], s = { p: b0.p.slice(), n: b0.n.slice(), c: b0.c.slice(), s: b0.s.slice(), t: b0.t.slice(), w: b0.w, ix: b0.ix.slice() };
    const W0 = N + 1, half = N >> 1;
    for (let j = 0; j <= M; j++) {
      const e = el(j / M);
      if (e > 0.35 || e < -1.10) continue;
      for (let i = half; i <= N; i++) {
        const w = az(i / N);
        if (w > 1.35) continue;
        const idx = (j * W0 + i) * 3, mIdx = (j * W0 + (N - i)) * 3;
        const d = dirOf(w, e), inMouth = w < 0.55 && e < 0.05 && e > -0.65;
        const r0 = inMouth ? 0.05 : max(0.05, hyp(b0.p[idx] - C[0], b0.p[idx + 1] - C[1], b0.p[idx + 2] - C[2]));
        const r = out(f, C, d, r0);
        const px = C[0] + d[0] * r, py = C[1] + d[1] * r, pz = C[2] + d[2] * r;
        s.p[idx] = px; s.p[idx + 1] = py; s.p[idx + 2] = pz;
        const g0 = grad(H.all, px, py, pz, eps);
        s.n[idx] = g0[0]; s.n[idx + 1] = g0[1]; s.n[idx + 2] = g0[2];
        if (mIdx !== idx) {
          s.p[mIdx] = -px; s.p[mIdx + 1] = py; s.p[mIdx + 2] = pz;
          s.n[mIdx] = -g0[0]; s.n[mIdx + 1] = g0[1]; s.n[mIdx + 2] = g0[2];
        }
      }
    }
    headS = s;
  } else {
    const half = N >> 1, rRowArr = new Float64Array(half + 1);
    let rPrev = 0.28, lastV = -1;
    const pt = (u, v) => {
      const i = Math.round(clamp(u, 0, 1) * N), w = az(i / N), e = el(v), d = dirOf(w, e);
      if (v !== lastV) { lastV = v; rPrev = 0.28; }
      let r;
      if (i <= half) {
        const inMouth = H.Mo.o && abs(w) < 0.55 && e < 0.05 && e > -0.65;
        r = out(f, C, d, inMouth ? 0.05 : rPrev);
        rRowArr[half - i] = r;
        rPrev = r;
      } else {
        r = rRowArr[i - half];
      }
      return [C[0] + d[0] * r, C[1] + d[1] * r, C[2] + d[2] * r];
    };
    headS = skinSheet((u, v) => pt(clamp(u, 0, 1), v), N, M, H.all, tone, W, false);
  }
  a.push(headS);
  // the neck, down inside the collar (unchanged when releasing a smile)
  if (base) {
    a.push(base.pieces[1]);
  } else {
    let rNeck = 0.16;
    a.push(skinSheet((u, v) => { const w = u * PI * 2, y = lerp(0.03, -0.86, v), o = [0, y, -0.05], d = [sin(w), 0, cos(w)], r = out(H.neck, o, d, rNeck); rNeck = r; const rr = r * lerp(0.80, 1, step(0, 0.10, v)); return [o[0] + d[0] * rr, o[1], o[2] + d[2] * rr]; }, [6, 14, 24][q], [2, 5, 10][q], H.all, (x, y, z) => dark(skin, 1 - 0.18 * step(-0.46, -0.30, y) * step(-0.1, 0.1, z)), (p) => { const t = step(-0.24, -0.42, p[1]), s = step(-0.52, -0.74, p[1]); return { [J.head]: 1 - t, [J.neck]: t * (1 - s), [J.chest]: t * s }; }, true));
  }
  if (q === 0) {
    for (const s of [-1, 1]) a.push(ball([s * 0.108, 0.018, 0.268], [0.038, 0.018, 0.028], col.eyeDark, W, 5, 3), ear(H, col, q, s, W, press));
  } else if (base) {
    // reuse static nostrils, ears, and brows from base; rebuild only eyes (lower lid shifts with smile) and mouth
    let k = 2;
    for (const s of [-1, 1]) {
      const nos = base.pieces[k++];
      const eyes = eye(H, look, col, q, s, W);
      k += eyes.length;
      const earP = base.pieces[k++];
      const browP = base.pieces[k++];
      a.push(nos, ...eyes, earP, browP);
    }
  } else {
    for (const s of [-1, 1]) a.push(ball([s * 0.0205 * H.n, -0.1205 + 0.007 * F.round, 0.327 - 0.007 * F.round], [0.0082, 0.0042, 0.012], dark(skin, 0.22), W, 6, 4, [0.9, 0, 0]), ...eye(H, look, col, q, s, W), ear(H, col, q, s, W, press), brow(H, look, col, q, s, W));
  }
  if (q) a.push(...mouth(H, look, col, q, W));
  if (look.beard && look.beard !== 'none') {
    if (base) {
      const nBeard = look.beard === 'mustache' ? (q ? 4 : 2) : 1;
      a.push(...base.pieces.slice(-nBeard));
    } else {
      a.push(...(look.beard === 'mustache' ? mustache((x, y, o) => { let z = 0.42; for (let i = 0; i < 22; i++) { const v = f(x, y, z); if (abs(v) < 4e-4) break; z -= v * 0.85; } return [x, y, z + o]; }, col.beardC, q, W) : [beard(H, look, col, q, W)]));
    }
  }
  return { pieces: a, H, ear: (s) => earSpot(H, s, press) };
}

function eye(H, look, col, q, s, W) {
  // natural relaxed aperture: upper lid gently covers the top ~18% of the iris (eliminates wide-eyed uncanny stare)
  const k = 0.86 + 0.22 * H.F.eyes + 0.05 * H.g, X = 0.0485;
  const up = (x) => { const t = clamp(x / X, -1, 1); return 0.0168 * (1 - 0.12 * H.F.smile) * k * (1 - abs(t) ** 2.3) ** 0.72 * (1 + 0.14 * t) + 0.0026 * t; };
  const lo = (x) => { const t = clamp(x / X, -1, 1); return -0.0120 * (1 - 0.40 * H.F.smile) * k * (1 - abs(t) ** 2.2) ** 0.8 + 0.0026 * t; };
  const on = (x, y, o) => { const R = ER + o; return [s * (EYE[0] + x), EYE[1] + y, EYE[2] + sqrt(max(0, R * R - x * x - y * y))]; }, a = [], gl = [0.08, 0, 0], n = q === 2 ? 14 : 8;
  // sclera: soft off-white with warm medial caruncle tint and subtle upper-eyelid cast shadow (never harsh black borders)
  const corner = mix3([0.86, 0.84, 0.82], rosy(col.skin, 0.85), 0.45);
  a.push(sheet((u, v) => { const x = (u * 2 - 1) * X; return on(x, lerp(lo(x), up(x), v), 0.0068); }, n, 4, { color: (u, v) => dark(mix3([0.87, 0.85, 0.82], corner, clamp(abs(u * 2 - 1) ** 3.2 * 0.55)), 1 - step(0.58, 1, v) * 0.30 - step(0.15, 0, v) * 0.08), surf: gl, weight: W, flip: s < 0 }));
  // iris sits slightly higher so upper lid naturally overlaps its top rim; subtle radial gradient + dark limbal ring + delicate catchlight
  const iris = (r0, r1, c, o) => sheet((u, v) => { const w = u * PI * 2, r = lerp(r0, r1, v), x = r * cos(w) - 0.0015, y = clamp(r * sin(w) + 0.0030, lo(r * cos(w)) + 0.0004, up(r * cos(w)) - 0.0004); return on(x, y, o); }, q === 2 ? 18 : 12, 1, { color: c, surf: gl, weight: W, closed: true, flip: s > 0 }), I = 0.0215;
  const irisInner = mix3(col.iris, [min(1, col.iris[0] * 1.25 + 0.06), min(1, col.iris[1] * 1.22 + 0.04), min(1, col.iris[2] * 1.12)], 0.45);
  a.push(
    iris(0.0078, I * 0.76, (u, v) => mix3(irisInner, col.iris, v), 0.0078),
    iris(I * 0.76, I, dark(col.iris, 0.34), 0.0078),
    iris(0.0001, 0.0084, [0.012, 0.010, 0.010], 0.0080),
    sheet((u, v) => { const w = u * PI * 2, r = 0.0029 * v; return on(s * 0.0058 + r * cos(w), 0.0068 + r * sin(w), 0.0091); }, 6, 1, { color: [0.96, 0.98, 1.0], surf: [0.05, 0, 0], weight: W, closed: true, flip: s > 0 })
  );
  const edge = (fn, o, r, c, x0 = -1, x1 = 1) => cord(Array.from({ length: q === 2 ? 8 : 5 }, (_, i, m = q === 2 ? 7 : 4) => { const x = lerp(x0, x1, i / m) * X * 1.02; return on(x, fn(x), o); }), r, q === 2 ? 6 : 4, 1, { color: c, surf: SKIN_SURF, weight: W });
  const lid = rosy(dark(col.skin, 0.92), 0.30), lowerLid = rosy(dark(col.skin, 0.95), 0.22);
  a.push(
    edge((x) => up(x) + 0.0028, 0.0062, (t) => 0.0058 * sin(clamp(t * 0.9 + 0.05) * PI) ** 0.4, lid),
    edge((x) => lo(x) - 0.0020, 0.0052, (t) => 0.0036 * sin(clamp(t * 0.9 + 0.05) * PI) ** 0.5, lowerLid),
    edge((x) => up(x) + 0.0002, 0.0096, (t) => (0.0022 + 0.0020 * H.g) * (0.40 + 0.72 * t), dark(col.browC, 0.30), -0.96, 1 + 0.08 * H.g)
  ); // lids and subtle lashes
  // a lid that waits folded above the eye and comes down for a blink (see player.js)
  a.push(sheet((u, v) => { const x = (u * 2 - 1) * X * 1.03; return on(x, lerp(up(x) + 0.002, lo(x) - 0.001, v), 0.0102); }, n, 3, { color: lid, surf: SKIN_SURF, weight: { [J.blink]: 1 }, flip: s > 0 })); return a;
}
export const LID = (EYE[1] + 0.020) * BIG;
function brow(H, look, col, q, s, W) {
  const b = 0.56 + 0.65 * H.F.brow - 0.20 * H.g, y0 = 0.077 + 0.006 * H.g;
  return sheet((u, v) => {
    const x = lerp(0.030, 0.164, u), y = y0 + 0.017 * sin(clamp(u * 1.15) * PI * 0.62) - 0.016 * u * u, h = 0.0155 * b * (1 - 0.55 * u) * (0.55 + 0.45 * step(0, 0.12, u)) * step(1.02, 0.75, u), w = v * PI, Y = y + h * cos(w);
    let z = 0.42;
    for (let i = 0; i < 20; i++) { const d = H.f(x, Y, z); if (abs(d) < 4e-4) break; z -= d * 0.85; }
    return [s * x, Y, z + 0.0006 + 0.0044 * b * sin(w)];
  }, q === 2 ? 14 : 8, q === 2 ? 4 : 3, { color: (u) => dark(col.browC, 0.88 + 0.22 * sin(u * 38)), surf: [0.85, 0.12, 0], weight: W, flip: s > 0 });
}
// An ear lies in a plane of its own, hinged on the head at its front edge: p to the back, q up, h out of the plane. flat: 1 when a hat or hair presses it to the head
const RIM = [[-PI, 0.050], [-2.45, 0.066], [-2.0, 0.090], [-1.62, 0.099], [-1.2, 0.082], [-0.7, 0.060], [-0.2, 0.059], [0.35, 0.068], [0.9, 0.083], [1.45, 0.090], [2.0, 0.080], [2.5, 0.060], [PI, 0.050]];
// where an ear is: its middle, and the directions back, up and out of its own plane
function earAt(H, flat) { const fi = lerp(0.36, 0.08, flat), Z = 0.93, B = [sin(fi), 0, -cos(fi)], U = unit([0.10, 0.97, -0.22]), N0 = cross(U, B), N = unit(N0[0] > 0 ? N0 : N0.map(v => -v)), zc = -0.052, yc = -0.012, x = (() => { let x = 0.35; for (let i = 0; i < 20; i++) { const v = H.f(x, yc, zc + 0.046); if (abs(v) < 4e-4) break; x -= v * 0.85; } return x; })(), C = add(add([x, yc, zc + 0.046], B, 0.048), N, 0.004); return { C, B, U, N, Z }; }
const earSpot = (H, s, flat) => { const { C, B, U, N } = earAt(H, flat), p = add(add(add(C, U, -0.078), B, -0.006), N, 0.010); return { p: [s * p[0], p[1], p[2]], back: unit([s * B[0], 0, B[2]]) }; };
function ear(H, col, q, s, W, flat = 0) {
  const c = rosy(col.skin, 0.50), { C, B, U, N, Z } = earAt(H, flat);
  const arc = (w, a, b, soft) => { const m = (a + b) / 2, h = (b - a) / 2; const d = abs(((w - m + 3 * PI) % (2 * PI)) - PI); return step(h + soft, h - soft, d); };
  const relief = (r, w) => {
    const helix = arc(w, -0.75, 2.75, 0.45), lobe = arc(w, -2.15, -1.05, 0.35), anti = arc(w, -1.35, 1.05, 0.40), fork = bump(r, 0.62 + 0.10 * step(0.9, 1.8, w), 0.09) * arc(w, 1.0, 2.0, 0.35);
    let h = 0.006 * r; h -= 0.030 * step(0.50, 0.24, r) * (1 - 0.3 * lobe); h += 0.021 * bump(r, 0.90, 0.115) * helix; h -= 0.006 * bump(r, 0.73, 0.07) * helix; h += 0.019 * bump(r, 0.56, 0.105) * anti + 0.009 * fork;
    h += 0.024 * bump(r, 0.62, 0.17) * bump(abs(((w - 3.05 + 3 * PI) % (2 * PI)) - PI), 0, 0.36); h += 0.013 * bump(r, 0.52, 0.12) * bump(w, -1.95, 0.30); h += 0.007 * lobe * step(0.45, 0.75, r); return h + 0.012 * step(-0.6, 0.9, sin(w)) * r * (1 - flat);
  };
  const nu = [8, 16, 26][q], nv = [4, 9, 16][q], K = q ? 0.74 : 0.70;
  const o = sheet((u, v) => {
    const w = u * PI * 2 - PI, R = table(RIM, w) * Z; let r, h;
    if (v <= K) { r = v / K; h = relief(r, w); }
    else { const t = (v - K) / (1 - K), a = min(1, t * 2.2) * PI * 0.62, e = relief(1, w); r = 1 + 0.055 * sin(a) - 0.50 * step(0.35, 1, t); h = e - 0.016 * (1 - cos(a)) - 0.075 * step(0.30, 1, t); }
    const p = -R * r * -cos(w), y = R * r * sin(w), held = flat > 0.85 ? step(-0.078, -0.040, y + 0.10 * p) : 0, P = add(add(add(C, B, p * (1 - 0.35 * held)), U, y), N, h * lerp(1, 0.75, flat) * (1 - held) - 0.030 * held);
    return [s * P[0], P[1], P[2]];
  }, nu, nv, { color: (u, v) => { const w = u * PI * 2 - PI, r = v / K; return dark(v > K ? rosy(col.skin, 0.30) : mix3(c, rosy(c, 0.65), 0.5 * step(0.5, 1, r)), 1 - 0.36 * step(0.46, 0.18, r) - 0.12 * bump(r, 0.73, 0.06) * arc(w, -0.75, 2.75, 0.45)); }, surf: SKIN_SURF, weight: W, closed: true });
  let d = 0; for (let i = 0, m = (nu + 1) * Math.floor(nv * K); i < m; i++) d += o.n[i * 3] * s * N[0] + o.n[i * 3 + 1] * N[1] + o.n[i * 3 + 2] * N[2]; if (d < 0) for (let i = 0; i < o.n.length; i++) o.n[i] *= -1; return turn(o);
}
function mouth(H, look, col, q, W) {
  const M = H.Mo, { X, T } = M;
  const on = (x, y) => { let z = 0.42; for (let i = 0; i < 20; i++) { const v = H.face(x, y, z); if (abs(v) < 4e-4) break; z -= v * 0.85; } return z; };
  const c = col.lips, n = q === 2 ? 26 : 14, nv = q === 2 ? 7 : 5, o3 = (g) => outward(g, [0, -0.2, 0]);
  const open = look.mouth === 'open smile';
  const LIP_SURF = [0.40, 0.10, 3.45]; // natural satin lip with warm subsurface scatter
  // a lip: soft natural vermilion fade into skin at outer border (v=0), gentle warmth on body, subtle inner crease (v=1)
  const lip = (s) => {
    const baseLip = mix3(c, rosy(col.skin, 0.45), s > 0 ? 0.22 : 0.34);
    return sheet((u, v) => {
      const x = (u * 2 - 1) * X, t = T(x), h = s > 0 ? M.up(x) : M.down(x), y0 = s > 0 ? M.top(x) : M.low(x), y = y0 + s * (h * (1 - v) + 0.0006), e = (1 - t * t) ** 0.5;
      return [x, y, on(x, y0 + s * h * max(0.25, 1 - v)) + e * ((s > 0 ? 0.0052 : 0.0058) * (1 - 0.46 * M.s) * sin(clamp(v * 1.08) * PI) ** 0.8 - (0.0040 + 0.0065 * M.o) * step(0.72, 1, v)) + 0.0010];
    }, n, nv, { color: (u, v) => dark(mix3(baseLip, col.skin, 0.48 * step(0.28, 0, v)), (1 - (s > 0 ? 0.14 : 0.06)) * (1 - 0.22 * step(0.84, 1, v)) * (1 - 0.16 * step(0.88, 1, abs(u * 2 - 1)))), surf: LIP_SURF, weight: W, flip: true });
  };
  // natural warm ivory teeth recessed gently behind the lips with soft upper-lip shadow and smooth corner falloff
  const back0 = on(0, M.top(0)) - 0.0135;
  const back = (x) => min(back0 - 1.55 * x * x - 9 * x ** 4, on(x, (M.top(x) + M.low(x)) / 2) - 0.0095 - 0.010 * step(0.6, 0.95, abs(x) / X)), E = [0, 0.030, 0.053, 0.077, 0.096, 0.112], edge = (x) => { const i = E.findIndex((e, i) => abs(x) <= (E[i + 1] ?? 9)), a = E[i], b = E[i + 1] ?? 0.13, m = (abs(x) - a) / (b - a), k = lerp(0.80, 0.70, step(0.4, 1, M.s)); return max(lerp(M.top(x), M.low(x), k), M.top(0) - 0.0255) + 0.0016 * abs(m * 2 - 1) ** 5 + (i === 1 ? 0.0010 : 0); };
  const near = (x) => open ? max(1 - M.o, step(0.52, 0.72, T(x))) : 1, R = 0.92, row = (lo, hi, dim, deepz) => {
    return sheet((u, v) => { const x = (u * 2 - 1) * X * R, y1 = hi(x), y = lerp(min(lo(x), y1 - 0.0005), y1, v); return [x, y, lerp(back(x) - deepz, on(x, y) - 0.0050 - 0.3 * deepz, near(x)) + 0.0014 * sin(clamp(v * 0.8 + 0.1) * PI) * (1 - T(x) ** 2)]; }, q === 2 ? 32 : 18, 4, { color: (u, v) => { const x = abs((u * 2 - 1) * X * R), s = min(...E.map(e => abs(x - e))), k = dim * (0.78 - 0.045 * step(0.0024, 0, s)) * (1 - 0.86 * step(0.56, 0.94, x / X)) * (1 - 0.30 * step(0.52, 1, v)); return [k, k * 0.96, k * 0.89]; }, surf: [0.22, 0, 0], weight: W, flip: true });
  };
  const teeth = () => [row(edge, (x) => M.top(x) + min(0.008, 0.5 * M.up(x)), 1, 0), row((x) => M.low(x) - min(0.008, 0.5 * M.down(x)), (x) => M.low(x) - 0.002 + (M.top(x) - M.low(x)) * 0.15 * step(0.35, 0.8, M.s) * step(0.66, 0.50, T(x)), 0.64, 0.004)];
  // soft mouth line / cavity
  const deep = sheet((u, v) => { const x = (u * 2 - 1) * X * 0.985, k = near(x), e = (0.0014 + (1 - k) * 0.0028) * (1 - 0.8 * T(x) ** 3), y = lerp(M.low(x) - e, M.top(x) + e, v); return [x, y, lerp(open && k < 1 ? back(x) - 0.005 : 0, k ? on(x, y) + 0.0009 : 0, k)]; }, q === 2 ? 24 : 14, 3, { color: open ? INSIDE : dark(c, 0.34), surf: [0.75, 0, 0], weight: W, flip: true });
  return [lip(1), lip(-1), deep, ...(open ? teeth() : [])].map(o3);
}
function beard(H, look, col, q, W) {
  const L = look.beard === 'short' ? 0.011 : look.beard === 'goatee' ? 0.015 : 0.028, part = look.beard === 'goatee' ? 0.42 : 1.66, hairc = col.beardC, f = H.f;
  const cheek = (w) => { const t = abs(w) / part; return look.beard === 'goatee' ? -0.150 : lerp(-0.128, 0.035, step(0.30, 0.95, t)); }, C = [0, -0.12, 0.05];
  let rPrev = 0.24, rRow = 0.24;
  const s = sheet((u, v) => {
    const w = (u * 2 - 1) * part, y0 = cheek(w), e0 = Math.atan2(y0 - C[1], 0.20), e = lerp(e0, -1.18, v ** 1.35), d = dirOf(w, e);
    if (u === 0) rPrev = rRow;
    const r = out(f, C, d, rPrev); rPrev = r; if (u === 0) rRow = r;
    const m = step(0, 0.14, v) * step(1, 0.84, v) * step(1, look.beard === 'goatee' ? 0.92 : 0.72, abs(u * 2 - 1));
    const px = C[0] + d[0] * r, py = C[1] + d[1] * r, pz = C[2] + d[2] * r;
    const lip = pz > 0.18 ? H.mouthy(abs(px), py, 0.034) : 0;
    const rr = r + (L * (0.65 + 0.35 * step(0.2, 0.7, v)) * (1 - lip) + 0.0030 * sin(w * 54 + e * 11) + 0.0018 * sin(w * 95 - e * 17)) * m - 0.004 * (1 - m) - 0.010 * lip;
    return [C[0] + d[0] * rr, C[1] + d[1] * rr, C[2] + d[2] * rr];
  }, [9, 22, 46][q], [3, 8, 20][q], { color: (u, v) => dark(hairc, 0.74 + 0.24 * ((sin(u * 190 + v * 19) + 1) / 2) + 0.08 * sin(u * 77 - v * 29)), surf: [0.80, 0.22, 2.35], weight: W, flip: true });
  return outward(s, [0, -0.1, 0.03]);
}

/* ---------- headwear */
export const HATS = ['none', 'beanie', 'pom beanie', 'cap', 'two-tone cap', 'visor', 'headband', 'ear warmer'];
export function hatOf(look, H, col, q, tri) {
  const h = { style: 'none', ...(look.headwear || {}) }, st = h.style; if (st === 'none') return { hat: null, pieces: [] }; const W = { [J.head]: 1 }, main = col.hat, trim = col.hatTrim, a = [], nu = [12, 28, 52][q];
  let rCap = 0.28;
  const R = (w, y, o) => { let r = rCap; const s = sin(w), z = cos(w); for (let i = 0; i < 16; i++) { const d = H.skull(abs(r * s), y, r * z); if (abs(d) < 4e-4) break; r -= d * 0.9; } rCap = r; return [(r + o) * s, y, (r + o) * z]; }, puff = min(0.02, 0.012 + 0.02 * (look.hair?.length || 0));
  if (st === 'beanie' || st === 'pom beanie') {
    const base = (w) => 0.128 + 0.045 * cos(w), rib = [0.95, 0.45, 2.8], hi = 0.118, o = 0.020 + puff * 0.5;
    let rB = 0.28;
    a.push(outward(sheet((u, v) => { const w = (u * 2 - 1) * PI, b = base(w) + 0.06, e0 = Math.atan2(b - 0.05, 0.27), e = lerp(PI / 2, e0, v), d = dirOf(w, e), r = out((x, y, z) => H.skull(abs(x), y, z), MID, d, rB); rB = r; const top = step(0.55, 1.35, e); return add(MID, d, r + o + 0.050 * top + 0.012 * sin(e * 9 + 1.5 * sin(w * 2)) * step(0.4, 0.9, e) * (1 - step(1.2, 1.5, e)) + (q === 2 ? 0.0035 * abs(sin(w * 21)) : 0)); }, nu, [4, 9, 18][q], { color: main, surf: rib, weight: W, uv: (u, v) => [u * 1.9, v] })), outward(sheet((u, v) => { const w = (u * 2 - 1) * PI, z = v * PI * 2, y = base(w) + hi / 2 + hi / 2 * sin(z) * (1 - 0.15 * cos(z)); return R(w, y, o + 0.006 + 0.010 * cos(z)); }, nu, [4, 6, 10][q], { color: trim, surf: rib, weight: W, uv: (u, v) => [u * 1.9, v] })));
    if (st === 'pom beanie') a.push(outward(sheet((u, v) => { const e = v * PI, w = u * PI * 2, r = 0.095 * (1 + 0.10 * sin(w * 7 + e * 5) * sin(e * 8)); return [r * sin(e) * sin(w), 0.500 + puff * 0.6 + r * cos(e), -0.045 + r * sin(e) * cos(w)]; }, [7, 14, 22][q], [5, 10, 14][q], { color: (u, v) => dark(trim, 0.82 + 0.25 * sin(u * 90) * sin(v * 60)), surf: [1, 0.6, 0], weight: W, closed: true }), [0, 0.5 + puff * 0.6, -0.045]));
    return { hat: { kind: 'beanie', under: (p) => step(0.19, 0.10, p[1] - 0.045 * cos(atan2(p[0], p[2]))) }, pieces: a };
  }
  const over = ['bob', 'long'].includes(look.hair?.style) ? 0.016 : 0; // a band goes over hair that hangs
  const brim = (y0, r0, c) => { const len = 0.255, span = 0.98, P = (s) => (u, v) => { const t = u * 2 - 1, w = t * span, b = R(w, y0(w), r0), k = v * sqrt(max(0, 1 - abs(t) ** 2.6)), drop = 0.050 * k + 0.085 * (t * t) * (0.25 + 0.75 * v); return [b[0] * (1 + 0.05 * k), b[1] - drop + s * 0.0055 * (1 - v ** 6) + 0.010 * v * (1 - v), b[2] + len * k]; }; a.edge = (u) => P(0)(u, 1); for (const s of q ? [1, -1] : [1]) a.push(outward(sheet(P(s), [6, 12, 22][q], [1, 4, 7][q], { color: s > 0 ? c : dark(c, 0.55), surf: [0.85, 0.1, 1.4], weight: W, uv: (u, v) => [u, v * 0.3] }), [0, -50 * s, 0])); };
  if (st === 'cap') {
    let rC = 0.28;
    const base = (w) => 0.168 + 0.045 * cos(w), o = 0.020 + puff * 0.7, on = (w, e) => { const d = dirOf(w, e), r = out((x, y, z) => H.skull(abs(x), y, z), MID, d, rC); rC = r; const fr = bump(w, 0, 0.75) * step(PI / 2, 1.05, e); return add(MID, d, r + o + (0.030 + 0.020 * fr) * step(0.35, 0.9, e) - 0.004 * bump(((w / (PI / 3)) % 1 + 1) % 1, 0, 0.05)); };
    a.push(outward(sheet((u, v) => { const w = (u * 2 - 1) * PI; return on(w, lerp(PI / 2, Math.atan2(base(w) - 0.05, 0.27) - 0.09, v)); }, nu, [4, 9, 16][q], { color: (u) => (h.panel && abs(u * 2 - 1) < 0.33) ? trim : main, surf: [0.85, 0.1, 1.4], weight: W, uv: (u, v) => [u * 1.9, v * 0.5] })), outward(sheet((u, v) => { const w = (u * 2 - 1) * PI, z = v * PI * 2, y = base(w) + 0.014 + 0.018 * sin(z); return R(w, y, o + 0.004 + 0.006 * cos(z)); }, nu, 4, { color: dark(main, 0.8), surf: [0.85, 0.1, 1.4], weight: W }))); brim((w) => base(w) + 0.004, o + 0.004, h.panel || h.brimTrim ? trim : main); if (q) a.push(ball(on(0, PI / 2), [0.020, 0.011, 0.020], dark(main, 0.8), W, 8, 5)); return { hat: { kind: 'cap', under: (p) => step(0.23, 0.13, p[1] - 0.045 * cos(atan2(p[0], p[2]))) }, pieces: a };
  }
  if (st === 'two-tone cap') { // a stiff front in one color, sides and back in another, a curved brim with a line round its edge
    let rC = 0.28;
    const base = (w) => 0.168 + 0.045 * cos(w), o = 0.022 + puff * 0.7, SF = [0.85, 0.1, 1.4], seam = 0.98, on = (w, e, k = 0) => { const d = dirOf(w, e), r = out((x, y, z) => H.skull(abs(x), y, z), MID, d, rC); rC = r; const fr = step(1.25, 0.55, abs(w)) * step(1.50, 1.0, e); return add(MID, d, r + o + k + (0.030 + 0.034 * fr) * step(0.35, 0.95, e)); }, low = (w) => Math.atan2(base(w) - 0.05, 0.27) - 0.09;
    a.push(outward(sheet((u, v) => { const w = seam * lerp(-1, 1, u); return on(w, lerp(PI / 2, low(w), v), 0.0015); }, [8, 18, 32][q], [4, 9, 16][q], { color: main, surf: SF, weight: W, uv: (u, v) => [u * 0.6, v * 0.5] }), MID), outward(sheet((u, v) => { const w = seam + u * (2 * PI - 2 * seam); return on(w > PI ? w - 2 * PI : w, lerp(PI / 2, low(w), v)); }, [12, 24, 44][q], [4, 9, 16][q], { color: col.hatSides, surf: SF, weight: W, uv: (u, v) => [u * 1.3, v * 0.5] }), MID));
    a.push(outward(sheet((u, v) => { const w = (u * 2 - 1) * PI, z = v * PI * 2, y = base(w) + 0.012 + 0.016 * sin(z); return R(w, y, o + 0.004 + 0.005 * cos(z)); }, nu, 4, { color: (u) => abs(u * 2 - 1) * PI < seam ? dark(main, 0.8) : dark(col.hatSides, 0.82), surf: SF, weight: W })));
    if (q) { const line = (w, c) => a.push(cord(Array.from({ length: 7 }, (_, i) => on(w, lerp(1.45, low(w) + 0.02, i / 6), 0.001)), 0.0045, q === 2 ? 5 : 3, 1, { color: c, surf: SF, weight: W })); line(seam, dark(main, 0.55)); line(-seam, dark(main, 0.55)); for (const w of [2.05, -2.05, PI]) line(w, dark(col.hatSides, 0.72)); for (const w of [1.5, -1.5, 2.6, -2.6]) a.push(ball(on(w, 0.92, 0.001), [0.009, 0.009, 0.009], dark(col.hatSides, 0.62), W, 6, 4)); a.push(ball(on(0, PI / 2), [0.021, 0.012, 0.021], dark(main, 0.85), W, 8, 5)); }
    brim((w) => base(w) + 0.004, o + 0.004, col.hatBrim); if (q) a.push(cord(Array.from({ length: 17 }, (_, i) => a.edge(i / 16 * 0.96 + 0.02)), 0.0062, q === 2 ? 5 : 4, 1, { color: trim, surf: [0.8, 0.1, 0], weight: W }));
    if (h.text) a.push(words(h.text, { tall: 0.115, width: 0.350, slant: 0.18, tri, fine: q === 2 ? 1 : 0, color: col.hatLetters, weight: () => W, at: (x, y) => { const w = x / 0.31, e = low(0) + (0.118 + y) / 0.33, p = on(w, e, q ? 0.0085 : 0.03); return [p, unit(sub(p, [MID[0], MID[1] + 0.05, MID[2]]))]; } }));
    return { hat: { kind: 'cap', under: (p) => step(0.23, 0.13, p[1] - 0.045 * cos(atan2(p[0], p[2]))) }, pieces: a };
  }
  const band = (mid, half, o, c, surf) => a.push(outward(sheet((u, v) => { const w = (u * 2 - 1) * PI, z = v * PI * 2, y = mid(w) + half(w) * Math.sign(sin(z)) * abs(sin(z)) ** 0.7; return R(w, y, (typeof o === 'function' ? o(w) : o) + 0.008 * cos(z)); }, nu, [4, 6, 10][q], { color: c, surf, weight: W, uv: (u, v) => [u * 1.9, v * 0.3] })));
  if (st === 'visor') { const mid = (w) => 0.198 + 0.040 * cos(w); band(mid, () => 0.045, 0.030 + over + puff * 0.5, main, [0.85, 0.1, 1.4]); brim((w) => mid(w) - 0.030, 0.034 + over + puff * 0.5, h.brimTrim ? trim : main); return { hat: { kind: 'visor', under: (p) => 1 - 0.995 * bump(p[1] - 0.198 - 0.040 * cos(atan2(p[0], p[2])), 0, 0.050) }, pieces: a }; }
  if (st === 'headband') { const mid = (w) => 0.190 + 0.035 * cos(w); band(mid, () => 0.040, 0.030 + over, main, [0.95, 0.3, 1.8]); return { hat: { kind: 'band', under: (p) => 1 - 0.995 * bump(p[1] - 0.190 - 0.035 * cos(atan2(p[0], p[2])), 0, 0.045) }, pieces: a }; }
  const mid = (w) => 0.120 + 0.085 * cos(w) - 0.054 * bump(abs(w), 1.84, 0.44), half = (w) => 0.060 + 0.050 * bump(abs(w), 1.84, 0.44); /* down over the ears, with the lobes left out */ band(mid, half, (w) => 0.040 + over + 0.016 * bump(abs(w), 1.84, 0.36), main, [0.98, 0.5, 2.8]); return { hat: { kind: 'band', under: (p) => 1 - 0.995 * bump(p[1] - 0.120 - 0.085 * cos(atan2(p[0], p[2])), 0, 0.075) }, pieces: a };
}

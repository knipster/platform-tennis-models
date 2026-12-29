// The smaller things worn or printed on clothes: letters, a golf shirt's popped collar, an open zip jacket, worn-out trousers, a mustache and loose laces.
import { sin, cos, min, max, abs, PI, atan2, hyp, clamp, step, bump, lerp, grad, add, sub, unit, mix3, sheet, cord, join, mirror, turn, outward, cross, dot, pack, dark, ball, PIECE } from './mesh.js';
import { SANS, SERIF } from './letters.js';

/* ---------- words. at(x, y) is the spot on the cloth for a place in the word, in feet from its middle; it answers [point, normal] */
const inside = ([x, y], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export const canPrint = (text) => [...String(text)].filter(c => c === ' ' || SANS[c]).join('').slice(0, 12);
export function words(text, { serif = false, tall, width = 9, slant = 0, tri, at, color, weight, fine = 1 }) {
  const F = serif ? SERIF : SANS, o = PIECE(), letters = [...canPrint(text)]; let wide = 0; const place = letters.map(c => { const x = wide; wide += c === ' ' ? 32 : F[c][0] + 1; return x; }), k = min(tall / 73, width / max(1, wide));
  letters.forEach((ch, n) => { if (ch === ' ') return;
    const loops = F[ch][1].split('/').map(l => l.split(' ').map(p => { const [x, y] = p.split(',').map(Number); return [(x + place[n] - wide / 2 + slant * (y - 36)) * k, (y - 36.5) * k]; })), depth = loops.map((l, i) => loops.filter((m, j) => j !== i && inside(l[0], m)).length);
    loops.forEach((out, i) => { if (depth[i] % 2) return; const holes = loops.filter((l, j) => depth[j] === depth[i] + 1 && inside(l[0], out)); let P = [out, ...holes].flat(), T = tri(out, holes);
      for (let r = 0; r < fine; r++) { const E = new Map(), mid = (a, b) => { const q = a < b ? a * 1e5 + b : b * 1e5 + a; if (!E.has(q)) { E.set(q, P.length); P.push([(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2]); } return E.get(q); }; T = T.flatMap(([a, b, c]) => { const d = mid(a, b), e = mid(b, c), f = mid(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; }); }
      const b = o.p.length / 3; for (const [x, y] of P) { const [p, g] = at(x, y); o.p.push(...p); o.n.push(...g); o.c.push(...color); o.s.push(0.7, 0.1, 0, 1); o.t.push(x, y); o.w.push(pack(weight(p))); } for (const t of T) o.ix.push(...t.map(i => i + b)); }); }); return turn(o);
}

/* ---------- the golf shirt under a top: what shows of it inside the neckline, and its collar standing up. N: { r, y(w), at(w, o), lift } of the neckline */
export function poppedCollar(N, c, q, weight) {
  const a = [], gap = 0.50, S = [0.85, 0.2, 1.3], edge = dark(c, 0.86);
  a.push(outward(sheet((u, v) => { const w = u * PI * 2, [x, z] = N.at(w, lerp(-0.095, 0.004, v)); return [x, N.y(w) + 0.004 + (0.030 + 0.060 * step(0.3, 1, cos(w))) * (1 - v) ** 1.4, z]; }, [10, 28, 48][q], [1, 3, 5][q], { color: c, surf: S, weight, closed: true, shade: (u, v) => 0.80 + 0.15 * v }), [0, 4, 0]));
  const T = 0.011, leaf = sheet((u, v) => { // two leaves that meet at the back, open at the throat, their front corners turned out
    const w = lerp(gap, 2 * PI - gap, u), fr = min(w, 2 * PI - w), side = v * PI * 2, h = 0.5 - 0.5 * cos(side), th = sin(side) * T, f = bump(fr, gap, 0.55), tall = 0.205 + 0.035 * f, out = -0.040 + h * (0.050 + 0.055 * f) + 0.020 * sin(h * PI) * (1 - f), [x, z] = N.at(w, out + th); return [x + Math.sign(PI - w) * 0.030 * f * h, N.y(w) - 0.030 + (tall + 0.042) * h - 0.020 * f * h * h, z + 0.018 * f * h]; }, [10, 34, 64][q], [6, 10, 18][q], { color: (u, v) => abs(sin(v * PI)) > 0.985 ? edge : c, surf: S, weight, shade: (u, v) => (v > 0.5 ? 0.72 : 0.96) });
  a.push(outward(leaf, [0, 4.85, -0.035])); if (q) { const y = N.y(0) + 0.013, [, z] = N.at(0, -0.030); a.push(ball([0, y + 0.018, z + 0.004], [0.009, 0.009, 0.006], [0.9, 0.88, 0.82], weight([0, y, z]), 8, 5, [0.4, 0, 0])); } return a;
}

/* ---------- an open zip jacket: the shirt in the opening, the stand-up collar and one line of piping round it all. front(x, y, o): the spot on the chest */
export const OPEN = 4.33; // where the zip stops
export function openJacket(N, front, { main, trim, shirt }, q, weight, chest) {
  const a = [], gap = 0.62, S = [0.80, 0.25, 1.3], H = 0.215, top = N.y(gap), [X0] = N.at(gap, 0.004), half = (t) => X0 * (0.10 + 0.90 * t ** 0.85) - 0.004;
  a.push(outward(sheet((u, v) => { const x = (u * 2 - 1) * half(v), w = Math.asin(clamp(x / N.r, -1, 1)); const y = lerp(OPEN, N.y(w) + 0.004, v), p = front(x, y, 0.0045), [, z] = N.at(w, 0.012); return [x, y, max(p[2], lerp(p[2], z, step(0.35, 1, v)))]; }, [4, 10, 18][q], [3, 10, 18][q], { color: shirt, surf: [0.9, 0.2, 1.3], weight, shade: (u, v) => 0.80 + 0.18 * min(1, 4 * min(u, 1 - u)) }), [0, 4.5, -1]));
  a.push(outward(sheet((u, v) => { const w = u * PI * 2, [x, z] = N.at(w, lerp(-0.080, 0.002, v)); return [x, N.y(w) + 0.006 + 0.030 * (1 - v), z]; }, [10, 28, 48][q], [1, 2, 3][q], { color: shirt, surf: [0.9, 0.2, 1.3], weight, closed: true, shade: 0.85 }), [0, 4, 0]));
  if (q) a.push(outward(sheet((u, v) => { const w = u * PI * 2, b = v * PI * 2, [x, z] = N.at(w, -0.052 + 0.013 * cos(b)); return [x, N.y(w) + 0.040 + 0.013 * sin(b), z]; }, [0, 28, 48][q], [0, 5, 8][q], { color: dark(shirt, 0.93), surf: [0.93, 0.28, 2.6], weight, closed: true }), [0, 4.8, -0.035]));
  const rise = (w, h, th) => { const fr = min(w, 2 * PI - w), f = bump(fr, gap, 0.55), [x, z] = N.at(w, 0.004 + th + h * (0.020 + 0.050 * f)); return [x + Math.sign(PI - w) * 0.012 * f * h, N.y(w) - 0.06 + (H + 0.06 - 0.030 * f) * h, z + 0.010 * f * h]; };
  a.push(outward(sheet((u, v) => { const w = lerp(gap, 2 * PI - gap, u), b = v * PI * 2; return rise(w, 0.5 - 0.5 * cos(b), sin(b) * 0.015); }, [10, 32, 60][q], [6, 10, 16][q], { color: (u, v) => v > 0.5 ? dark(main, 0.8) : main, surf: S, weight, shade: (u, v) => v > 0.5 ? 0.66 : 0.95 }), [0, 4.85, -0.035]));
  // the piping: up one side of the opening, round the top of the collar and down the other
  if (q) { const side = (s, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, x = s * (half(t) + 0.006), y = lerp(OPEN - 0.01, top, t); const p = front(x, y, 0.010), [, z] = N.at(Math.asin(clamp(x / N.r, -1, 1)), 0.016); return [x, y, max(p[2], lerp(p[2], z, step(0.35, 1, t)))]; }), n = q === 2 ? 10 : 6, m = q === 2 ? 26 : 14, L = side(1, n), R = side(-1, n).reverse(), up = [0.35, 0.7].map(h => rise(gap, h, 0.006)), dn = [0.7, 0.35].map(h => rise(2 * PI - gap, h, 0.006)), T = Array.from({ length: m + 1 }, (_, i) => add(rise(lerp(gap, 2 * PI - gap, i / m), 1, 0), [0, 0.002, 0])); a.push(cord([...L, ...up, ...T, ...dn, ...R], 0.0095, q === 2 ? 8 : 4, 1, { color: trim, surf: [0.7, 0.1, 0], weight })); }
  return a;
}

/* ---------- worn trousers. ray(y, dir): the cloth's outside; weight as the legs' */
export function worn(k, D, c, skin, q, ray, weight, stop) {
  const a = [], light = mix3(c, [0.86, 0.85, 0.80], 0.38), S = [0.9, 0.2, 1.3], rnd = (i, j = 0) => { const v = sin(i * 91.7 + j * 47.3 + 3.1) * 43758.5; return v - Math.floor(v); }, at = (s, x, y, o) => { const w = x / 0.21, p = ray(y, [sin(w), cos(w)]), g = [...grad(D.bottom, s * p[0], p[1], p[2], 0.01)]; return [add([s * p[0], p[1], p[2]], g, o), g]; };
  const put = (P, nu, nv, o) => { const t = sheet(P, nu, nv, { surf: S, weight, ...o }); a.push(outward(t, [t.p[0] > 0 ? 0.26 : -0.26, 2, -0.6])); }, thread = (pts, r = 0.0045) => a.push(cord(pts, r, q === 2 ? 5 : 3, 1, { color: light, surf: [0.95, 0.1, 0], weight }));
  { // a stitched patch over one knee
    const y0 = 2.06, h = 0.105, denim = [0.105, 0.155, 0.255]; put((u, v) => at(-1, (u * 2 - 1) * h, y0 + (v * 2 - 1) * h * 1.08, 0.004 + 0.006 * min(1, 7 * min(u, 1 - u, v, 1 - v)))[0], [3, 6, 12][q], [3, 6, 12][q], { color: (u, v) => dark(denim, 0.86 + 0.24 * ((Math.floor(u * 4) + Math.floor(v * 4)) % 2)) });
    if (q) for (let i = 0; i < 20; i++) { const e = Math.floor(i / 5), t = ((i % 5) + 0.5) / 5 * 2 - 1, [x, y, dx, dy] = [[t, 1, 0, 1], [t, -1, 0, 1], [1, t, 1, 0], [-1, t, 1, 0]][e]; thread([-0.020, 0, 0.020].map((d, j) => at(-1, x * h + dx * d, y0 + (y * h) * 1.08 + dy * d, j === 1 ? 0.015 : 0.006)[0])); }
  }
  { // a hole at the other knee, with a few threads left across it
    const y0 = 1.80, R = (w) => 0.062 * (1 + 0.22 * sin(w * 3 + 1) + 0.14 * sin(w * 7)); put((u, v) => { const w = u * PI * 2, r = R(w) * v; return at(1, r * cos(w) * 1.15, y0 + r * sin(w) * 0.80, 0.0035)[0]; }, [6, 12, 24][q], [1, 2, 4][q], { color: (u, v) => mix3(dark(skin, 0.62), dark(skin, 0.30), step(0.6, 1, v)), closed: true, shade: 0.75 });
    if (q) { put((u, v) => { const w = u * PI * 2, r = R(w) * lerp(0.92, 1.22, v) * (1 + 0.05 * sin(w * 13)); return at(1, r * cos(w) * 1.15, y0 + r * sin(w) * 0.80, 0.003 + 0.007 * sin(v * PI))[0]; }, [0, 14, 24][q], [0, 2, 3][q], { color: light, closed: true }); for (let i = 0; i < 4; i++) { const y = y0 + 0.030 * (i - 1.5) * 0.9; thread([-1, -0.4, 0.35, 1].map((t, j) => at(1, t * 0.068 * (1 - 0.16 * abs(i - 1.5)), y + 0.007 * (rnd(i, j) - 0.5), j % 3 ? 0.011 : 0.006)[0]), 0.0035); } }
  }
  if (q) for (const s of [1, -1]) for (let i = 0, n = q === 2 ? 20 : 12; i < n; i++) { const w = (i + rnd(i, 5) * 0.7) / n * PI * 2, p = ray(stop + 0.012, [sin(w), cos(w)]), l = 0.022 + 0.040 * k * rnd(i, s + 7), P = [s * p[0], p[1], p[2]]; thread([P, add(P, [s * sin(w) * 0.010, -l * 0.55, cos(w) * 0.010]), add(P, [s * sin(w) * 0.007 + 0.012 * (rnd(i, 3) - 0.5), -l, cos(w) * 0.007])], 0.0055); } // frayed cuffs
  return a;
}
// old marks and fading, as how bright a spot of the cloth is
export const marks = (k, c, p) => { const [x, y, z] = p, fade = bump(y, 1.80, 0.20) * step(0, 0.12, z), spot = (a, b, r) => bump(hyp(x - a, y - b, (z - 0.15) * 0.3), 0, r); let o = mix3(c, [0.42, 0.42, 0.41], 0.30 * k * fade); o = mix3(o, [0.16, 0.10, 0.055], k * 0.42 * max(spot(-0.28, 2.52, 0.075), 0.7 * spot(0.17, 2.36, 0.05), spot(-0.33, 0.78, 0.08))); o = mix3(o, [0.12, 0.15, 0.045], k * 0.40 * spot(0.31, 1.20, 0.085)); return dark(o, 1 - 0.07 * k * (0.5 + 0.5 * sin(x * 31 + 2 * sin(y * 13)) * sin(y * 17 + z * 9))); };
// two ends of a drawstring, hanging from under the hem of the top
export const drawstring = (D, y, color, q, weight) => [1, -1].map(s => { const f = (x, y, o) => { let z = 0.5; for (let i = 0; i < 20; i++) { const d = D.bottom(x, y, z); if (abs(d) < 5e-4) break; z -= d * 0.85; } return [x, y, z + o]; }; return cord([f(s * 0.022, y + 0.06, 0.010), f(s * 0.036, y - 0.03, 0.014), f(s * (0.052 + 0.006 * s), y - 0.12, 0.013), f(s * (0.046 + 0.010 * s), y - 0.205 - 0.03 * s, 0.013)], 0.0085, q === 2 ? 6 : 4, q === 2 ? 3 : 2, { color, surf: [0.9, 0.2, 0], weight }); });

/* ---------- a natural full mustache, feathered and brushed to both sides. on(x, y, o): the spot on the face */
export function mustache(on, c, q, weight, full = 1) {
  const a = []; for (const s of [1, -1]) { const path = [[0.002, -0.149], [0.028, -0.160], [0.058, -0.178], [0.084, -0.206], [0.098, -0.240]].map(([x, y]) => on(s * x, y, 0.009)), n = [6, 10, 18][q], m = [1, 3, 4][q], r = (t) => full * (0.017 + 0.009 * sin(clamp(t * 1.15) * PI)) * (1 - 0.78 * step(0.50, 1, t)) + 0.0018;
    const o = cord(path, r, n, m, { color: (u, v) => dark(c, 0.78 + 0.22 * sin(u * PI * 14 + v * 6) + 0.08 * sin(u * PI * 28 - v * 9)), surf: [0.64, 0.30, 2.45], weight, uv: (u, v) => [u * 0.15, v * 0.15] }); for (let i = 0; i < o.p.length; i += 3) { const j = i / 3, u = (j % (n + 1)) / n, v = Math.floor(j / (n + 1)) / (4 * m), g = 0.0042 * sin(u * PI * 14 + v * 5) * step(0, 0.18, v); for (let k = 0; k < 3; k++) o.p[i + k] += o.n[i + k] * g; } a.push(o); if (q) a.push(ball(path.at(-1), [0.0045, 0.0045, 0.0045], dark(c, 0.9), weight, 5, 3)); } return a;
}

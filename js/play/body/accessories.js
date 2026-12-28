// What a player can wear besides clothes: earrings, a watch, sunglasses and a necklace, all our own designs. Each is a function in ACCESSORIES that answers finished
// pieces, so a new kind needs only its function here, its words in choices.js and a row in looks.js. The head's pieces are in the head's own frame (see head.js).
import { sin, cos, min, max, abs, PI, atan2, hyp, clamp, step, bump, lerp, grad, add, sub, unit, mix3, sheet, cord, mirror, turn, outward, cross, dark, ball } from './mesh.js';
import { J, AT, swap } from './person.js';
const METAL = [0.24, 0, 0], on = (o) => o && o.style && o.style !== 'none', n3 = (q, a, b, c) => [a, b, c][q];
const ring = (at, a, b, R, r, q, color, weight, surf = METAL) => outward(sheet((u, v) => { const w = u * PI * 2, z = v * PI * 2, N = cross(a, b), k = R + r * cos(z); return add(add(add(at, a, k * cos(w)), b, k * sin(w)), N, r * sin(z)); }, n3(q, 8, 22, 40), n3(q, 3, 5, 9), { color, surf, weight, closed: true }), at);

/* ---------- on the head */
export function headAccessories(look, H, q, ear, L) {
  const a = [], W = { [J.head]: 1 };
  if (on(look.earrings) && ear) for (const s of [1, -1]) { // hung from the lobe, in line with the ear
    const e = look.earrings, c = L(e.color, '#d9b04a'), { p, back } = ear(s), k = clamp(e.size ?? 0.5); if (e.style === 'studs') { a.push(ball(add(p, [s * (0.004 + 0.003 * k), 0, 0]), Array(3).fill(0.009 + 0.009 * k), c, W, n3(q, 5, 10, 16), n3(q, 3, 6, 10), METAL)); continue; }
    const R = 0.026 + 0.062 * k; a.push(ring(add(p, [s * 0.004, -R + 0.006, 0]), back, [0, 1, 0], R, 0.0052 + 0.0022 * k, q, c, W));
  }
  if (on(look.glasses)) a.push(...glasses(look.glasses, H, q, W, L)); return a;
}
function glasses(g, H, q, W, L) {
  const lens = L(g.lens, '#2a3138'), frame = L(g.frame, '#c9a348'), a = [], shield = g.style === 'shield', clear = (p, k) => { for (let i = 0; i < 4; i++) { const d = H.f(...p) - k; if (d >= 0) break; p = [p[0], p[1], p[2] - d * 1.1]; } return p; }, at = (x, y, o = 0) => { const p = clear([x, y, 0.334 - 1.30 * x * x - 0.10 * abs(y - 0.02)], 0.007); return [p[0], p[1], p[2] + o]; };
  const glint = (x, y) => mix3(dark(lens, 0.75), mix3(lens, [0.75, 0.80, 0.86], 0.30), step(-0.05, 0.075, y + 0.25 * abs(x) - 0.03)), LS = [0.10, 0, 0], wire = (pts, r, per = 1) => a.push(cord(pts, r, n3(q, 3, 5, 9), q === 2 ? per * 2 : per, { color: frame, surf: shield ? [0.45, 0, 0] : METAL, weight: W }));
  if (shield) { const X = 0.205, top = (x) => 0.070 - 0.35 * x * x, low = (x) => -0.050 + 0.62 * x * x + 0.052 * bump(x, 0, 0.034); // one wide lens from side to side
    a.push(outward(sheet((u, v) => { const x = (u * 2 - 1) * X; return at(x, lerp(low(x), top(x), v), 0.006); }, n3(q, 8, 24, 46), n3(q, 2, 6, 12), { color: (u, v, p) => glint(p[0], p[1]), surf: LS, weight: W }), [0, 0, 0])); wire(Array.from({ length: 13 }, (_, i) => { const x = lerp(-X, X, i / 12); return at(x, top(x), 0.007); }), 0.0072); if (q) wire(Array.from({ length: 17 }, (_, i) => { const x = lerp(-X, X, i / 16); return at(x, low(x), 0.007); }), 0.0038);
    for (const s of [1, -1]) arm(s, at(s * X, 0.034, 0.002), 0.0085);
  } else { const cx = 0.110, cy = 0.002, out = (w) => { const c = cos(w), t = sin(w), drop = max(0, -t); return [0.0755 * c * (1 - 0.10 * drop) + 0.010 * drop, t > 0 ? 0.050 * t ** 0.75 : 0.076 * t]; }; // two drops, a little wider at the bottom
    for (const s of [1, -1]) { a.push(outward(sheet((u, v) => { const [x, y] = out(u * PI * 2); return at(s * (cx + x * v), cy + y * v, 0.006 + 0.004 * (1 - v * v)); }, n3(q, 10, 22, 44), n3(q, 1, 3, 6), { color: (u, v, p) => glint(p[0], p[1]), surf: LS, weight: W, closed: true }), [0, 0, 0])); if (q) wire(Array.from({ length: 21 }, (_, i) => { const [x, y] = out(i / 20 * PI * 2); return at(s * (cx + x), cy + y, 0.007); }), 0.0042); arm(s, at(s * (cx + 0.074), cy + 0.026, 0.004), 0.0048); }
    wire([-0.044, -0.015, 0.015, 0.044].map(x => at(x, 0.018 + 0.006 * (1 - (x / 0.044) ** 2), 0.010)), 0.0042); wire([-0.062, -0.02, 0.02, 0.062].map(x => at(x, 0.047, 0.010)), 0.0042); }
  function arm(s, p, r) { const side = (y, z) => { let x = 0.5; for (let i = 0; i < 30; i++) x -= max(0, H.f(x, y, z)) * 0.8; return [s * (x + 0.007), y, z]; }; wire([p, side(p[1] + 0.004, 0.205), side(p[1] + 0.008, 0.13), side(p[1] + 0.014, 0.03), side(p[1] + 0.012, -0.050), side(p[1] - 0.030, -0.100)], r, 2); } // back over the ear
  return a;
}

/* ---------- on the wrist. frame: the resting left hand's; thick: how thick the wrist is */
export function watch(look, q, frame, thick, L) {
  const w = look.watch; if (!on(w)) return []; const strap = L(w.strap, '#23262d'), face = L(w.face, '#f1efe8'), W = { [J.rollL]: 1 }, S = [0.7, 0.1, 0], { r, h, n } = frame, at = add(frame.at, h, -0.048), R = thick + 0.010, P = (a, b, c) => add(add(add(at, r, a), n, b), h, c), a = [];
  a.push(outward(sheet((u, v) => { const g = u * PI * 2, z = v * PI * 2, k = R + 0.0055 * cos(z), l = 0.030 * sin(z) * (1 - 0.2 * abs(cos(z))); return P(k * sin(g), -k * cos(g), l); }, n3(q, 8, 22, 40), n3(q, 4, 6, 10), { color: (u, v) => dark(strap, 0.92 + 0.08 * cos(v * PI * 2)), surf: S, weight: W, closed: true }), at));
  const sq = w.style === 'square', E = (g, k) => { if (!sq) return [k * cos(g), k * sin(g)]; const c = cos(g), s = sin(g), m = 1 / (abs(c) ** 5 + abs(s) ** 5) ** 0.2; return [0.92 * k * c * m, k * s * m]; }, B = R + 0.004, D = 0.050, metal = mix3(strap, [0.62, 0.62, 0.62], 0.75), prof = [[1.0, -0.006], [1.04, 0.008], [1.0, 0.019], [0.86, 0.022]];
  a.push(outward(sheet((u, v) => { const x = v * 3, i = min(2, Math.floor(x)), t = x - i, k = lerp(prof[i][0], prof[i + 1][0], t), z = lerp(prof[i][1], prof[i + 1][1], t), [p, o] = E(u * PI * 2, D * k); return P(p, -(B + z), o); }, n3(q, 8, 20, 36), 3, { color: metal, surf: [0.32, 0, 0], weight: W, closed: true }), add(at, n, 0.2)), outward(sheet((u, v) => { const [p, o] = E(u * PI * 2, D * 0.88 * v); return P(p, -(B + 0.0205), o); }, n3(q, 8, 20, 36), 1, { color: face, surf: [0.14, 0, 0], weight: W, closed: true }), at));
  if (q) { const hand = (g, l, t) => a.push(cord([P(0, -(B + 0.0225), 0), P(l * sin(g), -(B + 0.0225), l * cos(g))], t, 4, 1, { color: face[1] > 0.3 ? [0.02, 0.02, 0.025] : [0.85, 0.85, 0.85], surf: S, weight: W })); hand(-0.95, 0.022, 0.0026); hand(1.05, 0.032, 0.0020); a.push(ball(P(D * 1.06, -(B + 0.008), 0), [0.006, 0.006, 0.006], metal, W, 6, 4, METAL)); }
  return w.wrist === 'right' ? a.map(p => mirror(p, swap)) : a;
}

/* ---------- round the neck. neck(w, y): the skin; cloth(x, y): the chest of the top; N: the neckline; open: how far round the front a chain can come out over it */
export function necklace(look, q, { neck, cloth, N, open, onNeck, onChest }, L) {
  const e = look.necklace; if (!on(e)) return []; const c = L(e.color, '#d9b04a'), k = clamp(e.length ?? 0.4), a = [], beads = e.style === 'beads', r = beads ? 0.0115 : 0.0050, high = k < 0.12, w0 = open, low = high ? 0 : 0.07 + 0.52 * k, half = Math.asin(clamp(sin(w0) * N.r / (N.r + 0.02), -1, 1)), M = n3(q, 8, 16, 26), pts = [], wt = [];
  const put = (p, w) => { pts.push(p); wt.push(w); }, yb = 4.965, yf = high ? 4.900 : N.y(w0) + 0.022; if (high) { for (let i = 0; i <= 2 * M; i++) { const w = lerp(PI, -PI, i / (2 * M)); put(neck(w, yb - (yb - yf) * (0.5 + 0.5 * cos(w)), r + 0.002), onNeck); } }
  else { for (let i = 0; i < M; i++) { const t = i / M, w = lerp(PI, w0, t); put(neck(w, lerp(yb, yf, t ** 1.5), r + 0.002), onNeck); } const X = sin(half) * N.r; for (let i = 0; i <= M; i++) { const t = i / M * 2 - 1, y = N.y(w0 * t) - low * (1 - abs(t) ** 2.2); put(cloth(-X * t * (1 + 0.25 * bump(t, 0.6, 0.3) * k), y, r + (abs(t) > 0.85 ? 0.022 : 0.012)), onChest); } for (let i = M - 1; i >= 0; i--) { const t = i / M, w = -lerp(PI, w0, t); put(neck(w, lerp(yb, yf, t ** 1.5), r + 0.002), onNeck); } }
  const near = (p) => { let b = 0, d = 9; pts.forEach((g, i) => { const m = hyp(...sub(g, p)); if (m < d) { d = m; b = i; } }); return wt[b](pts[b]); };
  if (beads && q) { let left = 0; for (let i = 1; i < pts.length; i++) { const l = hyp(...sub(pts[i], pts[i - 1])); for (; left < l; left += r * 1.95) { const p = mix3(pts[i - 1], pts[i], left / l); a.push(ball(p, [r, r, r], c, near(p), q === 2 ? 9 : 5, q === 2 ? 6 : 4, [0.3, 0, 0])); } left -= l; } }
  else a.push(cord(pts, r, n3(q, 3, 4, 7), q === 2 ? 2 : 1, { color: q === 2 ? (u, v) => dark(c, 0.72 + 0.28 * abs(sin(v * 260))) : c, surf: METAL, weight: near }));
  if (e.style === 'pendant') { const p = pts[(pts.length - 1) / 2], o = add(p, [0, -0.034, 0.004]); a.push(outward(sheet((u, v) => { const g = v * PI, z = u * PI * 2, x = 0.021 * sin(g) * (1 - 0.35 * cos(g)); return add(o, [x * sin(z), 0.031 * cos(g), 0.45 * x * cos(z)]); }, n3(q, 5, 10, 20), n3(q, 3, 6, 12), { color: c, surf: [0.16, 0, 0], weight: near(p), closed: true }), o)); }
  return a;
}

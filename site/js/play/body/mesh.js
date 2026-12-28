// Meshes that are shrunk onto a shape. A garment or a face starts as a rough cage of quads, is split as finely as asked, and every
// point is pulled onto a distance field. The same cage gives the far, near and close versions of a player, and its rings of
// points follow the joints, so it bends well. No drawing code here. One unit is one foot.
export const { sin, cos, min, max, abs, sqrt, PI, atan2, exp } = Math;
export const hyp = (x, y, z = 0) => sqrt(x * x + y * y + z * z), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (v, c, w) => { const t = (v - c) / w; return exp(-t * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hyp(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------- distance fields: negative inside */
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
export const egg = (x, y, z, cx, cy, cz, a, b, c) => { x -= cx; y -= cy; z -= cz; const k0 = hyp(x / a, y / b, z / c), k1 = hyp(x / a / a, y / b / b, z / c / c); return k1 < 1e-9 ? -min(a, b, c) : k0 * (k0 - 1) / k1; };
export const rod = (x, y, z, A, B, r0, r1 = r0) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)); return hyp(px - dx * t, py - dy * t, pz - dz * t) - (r0 + (r1 - r0) * t); };
// how far along A to B a point is: 0 at A, 1 at B
export const along = (x, y, z, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2]; return ((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz); };
const _g = [0, 0, 0];
export function grad(f, x, y, z, e = 0.004) { const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e); _g[0] = a - b - c + d; _g[1] = -a - b + c + d; _g[2] = -a + b - c + d; const l = hyp(_g[0], _g[1], _g[2]) || 1; _g[0] /= l; _g[1] /= l; _g[2] /= l; return _g; }

/* ---------- cages of quads */
export class Cage {
  constructor() { this.p = []; this.q = []; this.m = []; this.fix = []; this.w = []; } // points, quads, a material name for each quad, what holds a point (see shrink), weights by joint
  point(p, fix = null) { this.p.push(p); this.fix.push(fix); return this.p.length - 1; }
  quad(a, b, c, d, mat) { this.q.push([a, b, c, d]); this.m.push(mat); }
  // rows of points joined into a tube or a strip. mat: a name, or a function of (row, column)
  skin(rows, mat, closed = true) { for (let i = 0; i < rows.length - 1; i++) { const R = rows[i], S = rows[i + 1], n = R.length; for (let j = 0; j < (closed ? n : n - 1); j++) { const m = typeof mat === 'function' ? mat(i, j) : mat; if (m) this.quad(R[j], R[(j + 1) % n], S[(j + 1) % n], S[j], m); } } }
  // each quad becomes four
  split() {
    const o = new Cage(), E = new Map(); o.p = this.p.slice(); o.fix = this.fix.slice(); const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] ? a : a?.[0] === 'side' && !b ? a : b?.[0] === 'side' && !a ? b : null;
    const mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let i = E.get(k); if (i === undefined) { i = o.point(mix3(this.p[a], this.p[b], 0.5), same(this.fix[a], this.fix[b])); E.set(k, i); } return i; };
    this.q.forEach(([a, b, c, d], i) => { const m = this.m[i], ab = mid(a, b), bc = mid(b, c), cd = mid(c, d), da = mid(d, a), P = this.p, e = o.point([0, 1, 2].map(k => (P[a][k] + P[b][k] + P[c][k] + P[d][k]) / 4)); o.quad(a, ab, e, da, m); o.quad(ab, b, bc, e, m); o.quad(e, bc, c, cd, m); o.quad(da, e, cd, d, m); }); return o;
  }
  // makes neighbours wind the same way round, so the whole cage has one outside
  wind() { const E = new Map(), done = new Uint8Array(this.q.length), key = (a, b) => a * 1e6 + b; this.q.forEach((q, i) => q.forEach((a, k) => { const b = q[(k + 1) % 4], e = a < b ? key(a, b) : key(b, a); if (E.has(e)) E.get(e).push(i); else E.set(e, [i]); }));
    for (let s = 0; s < this.q.length; s++) { if (done[s]) continue; done[s] = 1; const todo = [s]; while (todo.length) { const i = todo.pop(), q = this.q[i]; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; for (const j of E.get(a < b ? key(a, b) : key(b, a))) if (!done[j]) { done[j] = 1; const r = this.q[j]; if (r.some((c, m) => c === a && r[(m + 1) % 4] === b)) r.reverse(); todo.push(j); } } } } return this; }
  near() { if (this.N) return this.N; const N = this.p.map(() => []), put = (a, b) => { if (!N[a].includes(b)) N[a].push(b); if (!N[b].includes(a)) N[b].push(a); }; for (const [a, b, c, d] of this.q) { put(a, b); put(b, c); put(c, d); put(d, a); } return this.N = N; }
  // evens the points out and pulls them onto f. A point held on [axis, value] slides in that plane; one held 'still' stays, and ['side', 1 or -1] never crosses x = 0
  shrink(f, { rounds = 4, even = 0.5, reach = 0.25 } = {}) {
    const N = this.near(), P = this.p, n = P.length; let Q = P.map(p => p.slice());
    for (let r = 0; r < rounds; r++) {
      if (r < rounds - 1 || rounds === 1) { const k = even; Q = Q.map((p, i) => { const F = this.fix[i]; if (F?.[0] === 'still') return p; const B = F && F[0] !== 'side' ? N[i].filter(j => this.fix[j]?.[0] === F[0] && this.fix[j][1] === F[1]) : N[i]; if (!B.length) return p; let x = 0, y = 0, z = 0; for (const j of B) { x += Q[j][0]; y += Q[j][1]; z += Q[j][2]; } const m = B.length; return [lerp(p[0], x / m, k), lerp(p[1], y / m, k), lerp(p[2], z / m, k)]; }); }
      for (let i = 0; i < n; i++) { const F0 = this.fix[i], p = Q[i], F = F0?.[0] === 'side' ? null : F0; if (F?.[0] === 'still') continue; for (let it = 0; it < 2; it++) { const d = clamp(f(p[0], p[1], p[2]), -reach, reach); if (abs(d) < 5e-4) break; const g = grad(f, p[0], p[1], p[2]); if (F) { const a = F[0]; let l = 0; for (let k = 0; k < 3; k++) if (k !== a) l += g[k] * g[k]; l = max(0.15, l); for (let k = 0; k < 3; k++) if (k !== a) p[k] -= g[k] * d / l; } else { p[0] -= g[0] * d; p[1] -= g[1] * d; p[2] -= g[2] * d; if (F0 && p[0] * F0[1] < 0.004) p[0] = 0.004 * F0[1]; } } if (F) p[F[0]] = F[1]; }
    } this.p = Q; return this;
  }
  // lets each point's joint weights run a little into its neighbours'. w: a list of { joint: weight }
  settle(w, times = 2, k = 0.5) { const N = this.near(); for (let t = 0; t < times; t++) w = w.map((a, i) => { const o = {}; for (const j in a) o[j] = a[j] * (1 - k); const m = N[i].length || 1; for (const b of N[i]) for (const j in w[b]) o[j] = (o[j] || 0) + w[b][j] * k / m; return o; }); return this.w = w; }
}

/* ---------- finished pieces: { p, n, c, s, t, w, ix }. c color, s surface [rough, sheen, weave, shade], t place on the cloth in feet, w weights */
export const PIECE = () => ({ p: [], n: [], c: [], s: [], t: [], w: [], ix: [] });
export const pack = (w) => { const e = Object.entries(w).filter(a => a[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((v, a) => v + a[1], 0) || 1; return e.map(([j, v]) => [+j, v / s]); };
// a cage into triangles. f gives the normals; mats: name to { color, surf }, either a value or a function of (x, y, z)
export function finish(cage, f, mats, { shade = null, uv = (p) => [p[0], p[1]] } = {}) {
  cage.wind(); const o = PIECE(), id = new Map(), P = cage.p, at = (i, m) => { const k = i + '|' + m; let v = id.get(k); if (v === undefined) { v = o.p.length / 3; id.set(k, v); const p = P[i], g = [...grad(f, ...p)], M = mats[m], c = typeof M.color === 'function' ? M.color(...p, g) : M.color, s = M.surf || [0.8, 0, 0], a = shade ? shade(p, g) : 1; o.p.push(...p); o.n.push(...g); o.c.push(...c); o.s.push(s[0], s[1], s[2], a); o.t.push(...uv(p, i)); o.w.push(pack(cage.w[i])); } return v; };
  cage.q.forEach(([a, b, c, d], i) => { const m = cage.m[i], A = at(a, m), B = at(b, m), C = at(c, m), D = at(d, m), flat = (u, v) => hyp(P[u][0] - P[v][0], P[u][1] - P[v][1], P[u][2] - P[v][2]); if (flat(a, c) < flat(b, d)) o.ix.push(A, B, C, A, C, D); else o.ix.push(A, B, D, B, C, D); }); return face(o);
}
// all of a closed surface faces the same way, whatever single normals say where it folds sharply
function face(o) { const { p, n, ix } = o; let d = 0; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], N = cross([p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]); d += N[0] * (n[a] + n[b] + n[c]) + N[1] * (n[a + 1] + n[b + 1] + n[c + 1]) + N[2] * (n[a + 2] + n[b + 2] + n[c + 2]); } if (d < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } return o; }
// every triangle faces the way its normals do
export function turn(o) { const { p, n, ix } = o; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], N = cross([p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]); if (N[0] * (n[a] + n[b] + n[c]) + N[1] * (n[a + 1] + n[b + 1] + n[c + 1]) + N[2] * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } } return o; }
// makes the normals point away from c, on the whole, and the triangles with them
export function outward(o, c = [0, 0, 0]) { let d = 0; for (let i = 0; i < o.p.length; i += 3) d += o.n[i] * (o.p[i] - c[0]) + o.n[i + 1] * (o.p[i + 1] - c[1]) + o.n[i + 2] * (o.p[i + 2] - c[2]); if (d < 0) for (let i = 0; i < o.n.length; i++) o.n[i] *= -1; return turn(o); }
// a sheet P(u, v), u and v from 0 to 1. color: a value or a function of (u, v). weight: { joint: 1 } or a function of the point
export function sheet(P, nu, nv, { color, surf = [0.8, 0, 0], weight, closed = false, flip = false, shade = 1, uv = null }) {
  const o = PIECE(), W = nu + 1, e = 2e-3, wr = (t) => closed ? (t + 1) % 1 : clamp(t); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = P(closed ? u % 1 : u, v), a = P(wr(u + e), v), b = P(wr(u - e), v), c = P(u % (closed ? 1 : 2), min(1, v + e)), d = P(u % (closed ? 1 : 2), max(0, v - e)); let n = unit(cross(sub(a, b), sub(c, d))); if (!(hyp(...cross(sub(a, b), sub(c, d))) > 1e-12)) n = null; if (n && flip) n = n.map(q => -q); o.p.push(...p); o.n.push(...(n || [0, 0, 0])); o.c.push(...(typeof color === 'function' ? color(u, v, p) : color)); const s = typeof surf === 'function' ? surf(u, v) : surf; o.s.push(s[0], s[1], s[2], typeof shade === 'function' ? shade(u, v, p) : shade); o.t.push(...(uv ? uv(u, v) : [u, v])); o.w.push(pack(typeof weight === 'function' ? weight(p, u, v) : weight)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (flip) o.ix.push(a, c, b, b, c, d); else o.ix.push(a, b, c, b, d, c); }
  // where the sheet shrinks to a point the normal comes from the row beside it
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = (j * W + i) * 3; if (o.n[k] || o.n[k + 1] || o.n[k + 2]) continue; const r = (j ? j - 1 : 1) * W; let x = 0, y = 0, z = 0; for (let q = 0; q <= nu; q++) { x += o.n[(r + q) * 3]; y += o.n[(r + q) * 3 + 1]; z += o.n[(r + q) * 3 + 2]; } const n = unit([x, y, z]); o.n[k] = n[0]; o.n[k + 1] = n[1]; o.n[k + 2] = n[2]; } return o;
}
// a round cord through points
export function cord(pts, r, seg, per, opt) {
  const n = (pts.length - 1) * per, C = (t) => { const x = clamp(t) * (pts.length - 1), i = min(pts.length - 2, Math.floor(x)), u = x - i, a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(pts.length - 1, i + 2)]; return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); };
  const F = []; let N = null; for (let i = 0; i <= n; i++) { const t = i / n, T = unit(sub(C(t + 0.004), C(t - 0.004))); if (!N) N = unit(cross(T, abs(T[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0])); N = unit(add(N, T, -dot(N, T))); F.push([C(t), N, cross(T, N)]); }
  const R = typeof r === 'function' ? r : () => r; const o = sheet((u, v) => { const x = v * n, i = min(n - 1, Math.floor(x)), k = x - i, a = F[i], b = F[i + 1], w = u * PI * 2, q = R(v), c = mix3(a[0], b[0], k), N = mix3(a[1], b[1], k), B = mix3(a[2], b[2], k); return add(add(c, N, q * cos(w)), B, q * sin(w)); }, seg, n, { closed: true, flip: true, ...opt }); let d = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= seg; i++) { const k = (j * (seg + 1) + i) * 3; for (let m = 0; m < 3; m++) d += o.n[k + m] * (o.p[k + m] - F[j][0][m]); } if (d < 0) for (let i = 0; i < o.n.length; i++) o.n[i] *= -1; return turn(o);
}
export function join(...a) { const o = PIECE(); for (const g of a.flat()) { if (!g) continue; const b = o.p.length / 3; for (const k of ['p', 'n', 'c', 's', 't', 'w']) for (const v of g[k]) o[k].push(v); for (const i of g.ix) o.ix.push(i + b); } return o; }
// the same piece on the other side. swap: joint to its partner
export function mirror(g, swap) { const o = { ...g, p: g.p.slice(), n: g.n.slice(), ix: [], w: g.w.map(w => w.map(([j, v]) => [swap(j), v])) }; for (let i = 0; i < o.p.length; i += 3) { o.p[i] *= -1; o.n[i] *= -1; } for (let i = 0; i < g.ix.length; i += 3) o.ix.push(g.ix[i], g.ix[i + 2], g.ix[i + 1]); return o; }

/* ---------- for heads: smooth steps through a table, a surface seen from inside, and color */
export const table = (T, v) => { if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const t = (v - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return lerp(T[i - 1][1], T[i][1], t * t * (3 - 2 * t)); } return T.at(-1)[1]; };
// from a point inside, the distance to the surface in a direction
export const out = (f, o, d, r = 0.05) => { for (let i = 0; i < 40; i++) { const q = -f(o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r); if (q < 4e-4) break; r += q * 0.85; if (r > 0.7) break; } return r; };
export const dirOf = (az, el) => [sin(az) * cos(el), sin(el), cos(az) * cos(el)], MID = [0, 0.05, 0.0];
// skin is warmer on the cheeks, nose and ears
export const rosy = (c, k = 1) => [min(1, c[0] * lerp(1, 1.10, k)), c[1] * lerp(1, 0.80, k), c[2] * lerp(1, 0.76, k)], dark = (c, k) => c.map(v => v * k);
export const ball = (at, r, color, weight, w = 12, h = 8, surf = [0.7, 0, 0], rot = null) => outward(sheet((u, v) => { const e = v * PI, z = u * PI * 2; let p = [r[0] * sin(e) * sin(z), r[1] * cos(e), r[2] * sin(e) * cos(z)]; if (rot) p = rot(p); return add(at, p); }, w, h, { color, surf, weight, closed: true, flip: false }), at);

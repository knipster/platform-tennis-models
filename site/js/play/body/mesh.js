// Meshes that are shrunk onto a shape. A garment or a face starts as a rough cage of quads, is split as finely as asked, and every
// point is pulled onto a distance field. The same cage gives the far, near and close versions of a player, and its rings of
// points follow the joints, so it bends well. No drawing code here. One unit is one foot.
export const { sin, cos, min, max, abs, sqrt, PI, atan2, exp } = Math;
export const hyp = (x, y, z = 0) => sqrt(x * x + y * y + z * z), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (v, c, w) => { const t = (v - c) / w; return t > 3 || t < -3 ? 0 : exp(-t * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hyp(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------- distance fields: negative inside */
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
export const egg = (x, y, z, cx, cy, cz, a, b, c) => { const ia = 1 / a, ib = 1 / b, ic = 1 / c, u = (x - cx) * ia, v = (y - cy) * ib, w = (z - cz) * ic, k0 = sqrt(u * u + v * v + w * w), u2 = u * ia, v2 = v * ib, w2 = w * ic, k1 = sqrt(u2 * u2 + v2 * v2 + w2 * w2); return k1 < 1e-9 ? -min(a, b, c) : k0 * (k0 - 1) / k1; };
export const rod = (x, y, z, A, B, r0, r1 = r0) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], px = x - A[0], py = y - A[1], pz = z - A[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)), ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t; return sqrt(ex * ex + ey * ey + ez * ez) - (r0 + (r1 - r0) * t); };
// how far along A to B a point is: 0 at A, 1 at B
export const along = (x, y, z, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2]; return ((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz); };
const _g = [0, 0, 0];
export function grad(f, x, y, z, e = 0.004) { const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e); const gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = sqrt(gx * gx + gy * gy + gz * gz) || 1; _g[0] = gx / l; _g[1] = gy / l; _g[2] = gz / l; return _g; }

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
    const N = this.near(), P = this.p, n = P.length, fix = this.fix;
    const B = new Array(n);
    for (let i = 0; i < n; i++) {
      const F = fix[i];
      if (F?.[0] === 'still') B[i] = null;
      else if (F && F[0] !== 'side') B[i] = N[i].filter(j => fix[j]?.[0] === F[0] && fix[j][1] === F[1]);
      else B[i] = N[i];
    }
    let Q = P.map(p => [p[0], p[1], p[2]]), Q2 = P.map(p => [p[0], p[1], p[2]]);
    for (let r = 0; r < rounds; r++) {
      if (r < rounds - 1 || rounds === 1) {
        const k = even, ik = 1 - k;
        for (let i = 0; i < n; i++) {
          const p = Q[i], out = Q2[i], nb = B[i];
          if (!nb || !nb.length) { out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; continue; }
          let x = 0, y = 0, z = 0;
          for (let q = 0, m = nb.length; q < m; q++) { const pt = Q[nb[q]]; x += pt[0]; y += pt[1]; z += pt[2]; }
          const inv = k / nb.length;
          out[0] = p[0] * ik + x * inv; out[1] = p[1] * ik + y * inv; out[2] = p[2] * ik + z * inv;
        }
        const tmp = Q; Q = Q2; Q2 = tmp;
      }
      for (let i = 0; i < n; i++) {
        const F0 = fix[i], p = Q[i], F = F0?.[0] === 'side' ? null : F0;
        if (F?.[0] === 'still') continue;
        const d0 = clamp(f(p[0], p[1], p[2]), -reach, reach);
        if (abs(d0) >= 6e-4) {
          const g = grad(f, p[0], p[1], p[2]), gx = g[0], gy = g[1], gz = g[2];
          if (F) {
            const a = F[0];
            let l = 0; if (a !== 0) l += gx * gx; if (a !== 1) l += gy * gy; if (a !== 2) l += gz * gz;
            const invL = 1 / max(0.15, l);
            if (a !== 0) p[0] -= gx * d0 * invL;
            if (a !== 1) p[1] -= gy * d0 * invL;
            if (a !== 2) p[2] -= gz * d0 * invL;
            const d1 = clamp(f(p[0], p[1], p[2]), -reach, reach);
            if (abs(d1) >= 6e-4) {
              if (a !== 0) p[0] -= gx * d1 * invL;
              if (a !== 1) p[1] -= gy * d1 * invL;
              if (a !== 2) p[2] -= gz * d1 * invL;
            }
          } else {
            p[0] -= gx * d0; p[1] -= gy * d0; p[2] -= gz * d0;
            if (F0 && p[0] * F0[1] < 0.004) p[0] = 0.004 * F0[1];
            const d1 = clamp(f(p[0], p[1], p[2]), -reach, reach);
            if (abs(d1) >= 6e-4) {
              p[0] -= gx * d1; p[1] -= gy * d1; p[2] -= gz * d1;
              if (F0 && p[0] * F0[1] < 0.004) p[0] = 0.004 * F0[1];
            }
          }
        }
        if (F) p[F[0]] = F[1];
      }
    }
    this.p = Q; return this;
  }
  // lets each point's joint weights run a little into its neighbours'. w: a list of { joint: weight }
  settle(w, times = 2, k = 0.5) {
    const N = this.near(), n = w.length, ik = 1 - k;
    // convert initial weight maps to compact [j0, v0, j1, v1, ...] flat arrays
    let cur = new Array(n), nxt = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = w[i], row = [];
      for (const j in a) { const v = a[j]; if (v > 1e-4) row.push(+j, v); }
      cur[i] = row;
    }
    const acc = _wAcc, touched = _wKeys;
    for (let t = 0; t < times; t++) {
      for (let i = 0; i < n; i++) {
        let tc = 0;
        const a = cur[i];
        for (let q = 0; q < a.length; q += 2) {
          const j = a[q];
          if (acc[j] === 0) touched[tc++] = j;
          acc[j] += a[q + 1] * ik;
        }
        const nb = N[i], m = nb.length || 1, km = k / m;
        for (let q = 0; q < nb.length; q++) {
          const wb = cur[nb[q]];
          for (let r = 0; r < wb.length; r += 2) {
            const j = wb[r];
            if (acc[j] === 0) touched[tc++] = j;
            acc[j] += wb[r + 1] * km;
          }
        }
        const row = [];
        for (let q = 0; q < tc; q++) {
          const j = touched[q], v = acc[j];
          acc[j] = 0;
          if (v > 0.002) row.push(j, v);
        }
        nxt[i] = row;
      }
      const tmp = cur; cur = nxt; nxt = tmp;
    }
    // pack top-4 directly so finish() doesn't re-scan objects
    const packed = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = cur[i];
      let j0 = 0, v0 = 0, j1 = 0, v1 = 0, j2 = 0, v2 = 0, j3 = 0, v3 = 0;
      for (let q = 0; q < a.length; q += 2) {
        const j = a[q], v = a[q + 1];
        if (v <= 0.004) continue;
        if (v > v0) { j3 = j2; v3 = v2; j2 = j1; v2 = v1; j1 = j0; v1 = v0; j0 = j; v0 = v; }
        else if (v > v1) { j3 = j2; v3 = v2; j2 = j1; v2 = v1; j1 = j; v1 = v; }
        else if (v > v2) { j3 = j2; v3 = v2; j2 = j; v2 = v; }
        else if (v > v3) { j3 = j; v3 = v; }
      }
      const s = (v0 + v1 + v2 + v3) || 1, out = [];
      if (v0 > 0) out.push([j0, v0 / s]);
      if (v1 > 0) out.push([j1, v1 / s]);
      if (v2 > 0) out.push([j2, v2 / s]);
      if (v3 > 0) out.push([j3, v3 / s]);
      packed[i] = out;
    }
    return this.w = packed;
  }
}
const _wAcc = new Float64Array(128), _wKeys = new Int32Array(128);

/* ---------- finished pieces: { p, n, c, s, t, w, ix }. c color, s surface [rough, sheen, weave, shade], t place on the cloth in feet, w weights */
export const PIECE = () => ({ p: [], n: [], c: [], s: [], t: [], w: [], ix: [] });
export const pack = (w) => {
  if (Array.isArray(w)) return w;
  let j0 = 0, v0 = 0, j1 = 0, v1 = 0, j2 = 0, v2 = 0, j3 = 0, v3 = 0;
  for (const k in w) {
    const v = w[k]; if (v <= 0.004) continue;
    const j = +k;
    if (v > v0) { j3 = j2; v3 = v2; j2 = j1; v2 = v1; j1 = j0; v1 = v0; j0 = j; v0 = v; }
    else if (v > v1) { j3 = j2; v3 = v2; j2 = j1; v2 = v1; j1 = j; v1 = v; }
    else if (v > v2) { j3 = j2; v3 = v2; j2 = j; v2 = v; }
    else if (v > v3) { j3 = j; v3 = v; }
  }
  const s = (v0 + v1 + v2 + v3) || 1, out = [];
  if (v0 > 0) out.push([j0, v0 / s]);
  if (v1 > 0) out.push([j1, v1 / s]);
  if (v2 > 0) out.push([j2, v2 / s]);
  if (v3 > 0) out.push([j3, v3 / s]);
  return out;
};
// a cage into triangles. f gives the normals; mats: name to { color, surf }, either a value or a function of (x, y, z)
export function finish(cage, f, mats, { shade = null, uv = (p) => [p[0], p[1]] } = {}) {
  cage.wind();
  const o = PIECE(), id = new Map(), P = cage.p, matIds = new Map(), _nrm = [0, 0, 0];
  let nextMat = 0;
  for (const k in mats) matIds.set(k, nextMat++);
  const at = (i, m) => {
    const k = i * 32 + matIds.get(m);
    let v = id.get(k);
    if (v === undefined) {
      v = o.p.length / 3; id.set(k, v);
      const p = P[i], g = grad(f, p[0], p[1], p[2]);
      _nrm[0] = g[0]; _nrm[1] = g[1]; _nrm[2] = g[2];
      const M = mats[m], c = typeof M.color === 'function' ? M.color(p[0], p[1], p[2], _nrm) : M.color, s = M.surf || [0.8, 0, 0], a = shade ? shade(p, _nrm) : 1;
      o.p.push(p[0], p[1], p[2]); o.n.push(_nrm[0], _nrm[1], _nrm[2]); o.c.push(c[0], c[1], c[2]); o.s.push(s[0], s[1], s[2], a);
      const u = uv(p, i); o.t.push(u[0], u[1]); o.w.push(pack(cage.w[i]));
    }
    return v;
  };
  const Q = cage.q, M = cage.m, ix = o.ix;
  for (let i = 0; i < Q.length; i++) {
    const [a, b, c, d] = Q[i], m = M[i], A = at(a, m), B = at(b, m), C = at(c, m), D = at(d, m);
    const pa = P[a], pb = P[b], pc = P[c], pd = P[d];
    const ac = (pa[0] - pc[0]) ** 2 + (pa[1] - pc[1]) ** 2 + (pa[2] - pc[2]) ** 2;
    const bd = (pb[0] - pd[0]) ** 2 + (pb[1] - pd[1]) ** 2 + (pb[2] - pd[2]) ** 2;
    if (ac < bd) ix.push(A, B, C, A, C, D); else ix.push(A, B, D, B, C, D);
  }
  return face(o);
}
// all of a closed surface faces the same way, whatever single normals say where it folds sharply
function face(o) { const { p, n, ix } = o; let d = 0; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; d += (uy * vz - uz * vy) * (n[a] + n[b] + n[c]) + (uz * vx - ux * vz) * (n[a + 1] + n[b + 1] + n[c + 1]) + (ux * vy - uy * vx) * (n[a + 2] + n[b + 2] + n[c + 2]); } if (d < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } return o; }
// every triangle faces the way its normals do
export function turn(o) { const { p, n, ix } = o; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; if ((uy * vz - uz * vy) * (n[a] + n[b] + n[c]) + (uz * vx - ux * vz) * (n[a + 1] + n[b + 1] + n[c + 1]) + (ux * vy - uy * vx) * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } } return o; }
// makes the normals point away from c, on the whole, and the triangles with them
export function outward(o, c = [0, 0, 0]) { let d = 0; const cx = c[0], cy = c[1], cz = c[2], p = o.p, n = o.n; for (let i = 0; i < p.length; i += 3) d += n[i] * (p[i] - cx) + n[i + 1] * (p[i + 1] - cy) + n[i + 2] * (p[i + 2] - cz); if (d < 0) for (let i = 0; i < n.length; i++) n[i] *= -1; return turn(o); }
// a sheet P(u, v), u and v from 0 to 1. Evaluates P once per grid point and derives smooth normals from grid neighbors (or skips normals when noNormal is set)
export function sheet(P, nu, nv, { color, surf = [0.8, 0, 0], weight, closed = false, flip = false, shade = 1, uv = null, noNormal = false }) {
  const W = nu + 1, count = W * (nv + 1);
  const cFn = typeof color === 'function', sFn = typeof surf === 'function', shFn = typeof shade === 'function', wFn = typeof weight === 'function', wPacked = wFn ? null : pack(weight);
  const pArr = new Array(count * 3), nArr = new Array(count * 3).fill(0), cArr = new Array(count * 3), sArr = new Array(count * 4), tArr = new Array(count * 2), wArr = new Array(count), ix = new Array(nu * nv * 6);
  const _pt = [0, 0, 0];
  let vi = 0;
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, row0 = j * W * 3;
    for (let i = 0; i <= nu; i++, vi++) {
      const u = i / nu, o3 = vi * 3, o4 = vi * 4, o2 = vi * 2;
      let p;
      if (closed && i === nu) { _pt[0] = pArr[row0]; _pt[1] = pArr[row0 + 1]; _pt[2] = pArr[row0 + 2]; p = _pt; }
      else p = P(closed ? u % 1 : u, v);
      pArr[o3] = p[0]; pArr[o3 + 1] = p[1]; pArr[o3 + 2] = p[2];
      const col = cFn ? color(u, v, p) : color; cArr[o3] = col[0]; cArr[o3 + 1] = col[1]; cArr[o3 + 2] = col[2];
      const sf = sFn ? surf(u, v) : surf; sArr[o4] = sf[0]; sArr[o4 + 1] = sf[1]; sArr[o4 + 2] = sf[2]; sArr[o4 + 3] = shFn ? shade(u, v, p) : shade;
      if (uv) { const t = uv(u, v); tArr[o2] = t[0]; tArr[o2 + 1] = t[1]; } else { tArr[o2] = u; tArr[o2 + 1] = v; }
      wArr[vi] = wFn ? pack(weight(p, u, v)) : wPacked;
    }
  }
  let qi = 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    if (flip) { ix[qi++] = a; ix[qi++] = c; ix[qi++] = b; ix[qi++] = b; ix[qi++] = c; ix[qi++] = d; }
    else { ix[qi++] = a; ix[qi++] = b; ix[qi++] = c; ix[qi++] = b; ix[qi++] = d; ix[qi++] = c; }
  }
  if (!noNormal) {
    const sgn = flip ? -1 : 1;
    let hasZero = false;
    for (let j = 0; j <= nv; j++) {
      const jl = j > 0 ? j - 1 : 0, jr = j < nv ? j + 1 : nv;
      const r0 = j * W, rl = jl * W, rr = jr * W;
      for (let i = 0; i <= nu; i++) {
        const il = closed ? (i === 0 ? nu - 1 : i - 1) : (i > 0 ? i - 1 : 0);
        const ir = closed ? (i === nu ? 1 : (i + 1) % nu) : (i < nu ? i + 1 : nu);
        const a = (r0 + ir) * 3, b = (r0 + il) * 3, c = (rr + i) * 3, d = (rl + i) * 3;
        const ux = pArr[a] - pArr[b], uy = pArr[a + 1] - pArr[b + 1], uz = pArr[a + 2] - pArr[b + 2];
        const vx = pArr[c] - pArr[d], vy = pArr[c + 1] - pArr[d + 1], vz = pArr[c + 2] - pArr[d + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const len = sqrt(nx * nx + ny * ny + nz * nz), k = (r0 + i) * 3;
        if (len > 1e-12) { const inv = sgn / len; nArr[k] = nx * inv; nArr[k + 1] = ny * inv; nArr[k + 2] = nz * inv; }
        else hasZero = true;
      }
    }
    if (hasZero) {
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const k = (j * W + i) * 3; if (nArr[k] || nArr[k + 1] || nArr[k + 2]) continue;
        const r = (j ? j - 1 : 1) * W; let x = 0, y = 0, z = 0;
        for (let q = 0; q <= nu; q++) { const m = (r + q) * 3; x += nArr[m]; y += nArr[m + 1]; z += nArr[m + 2]; }
        const l = sqrt(x * x + y * y + z * z) || 1; nArr[k] = x / l; nArr[k + 1] = y / l; nArr[k + 2] = z / l;
      }
    }
  }
  return { p: pArr, n: nArr, c: cArr, s: sArr, t: tArr, w: wArr, ix };
}
// a round cord through points
export function cord(pts, r, seg, per, opt) {
  const n = (pts.length - 1) * per, C = (t) => { const x = clamp(t) * (pts.length - 1), i = min(pts.length - 2, Math.floor(x)), u = x - i, a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(pts.length - 1, i + 2)]; return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); };
  const F = []; let N = null; for (let i = 0; i <= n; i++) { const t = i / n, T = unit(sub(C(t + 0.004), C(t - 0.004))); if (!N) N = unit(cross(T, abs(T[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0])); N = unit(add(N, T, -dot(N, T))); F.push([C(t), N, cross(T, N)]); }
  const R = typeof r === 'function' ? r : () => r; const o = sheet((u, v) => { const x = v * n, i = min(n - 1, Math.floor(x)), k = x - i, a = F[i], b = F[i + 1], w = u * PI * 2, q = R(v), c = mix3(a[0], b[0], k), N = mix3(a[1], b[1], k), B = mix3(a[2], b[2], k); return add(add(c, N, q * cos(w)), B, q * sin(w)); }, seg, n, { closed: true, flip: true, ...opt }); let d = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= seg; i++) { const k = (j * (seg + 1) + i) * 3; for (let m = 0; m < 3; m++) d += o.n[k + m] * (o.p[k + m] - F[j][0][m]); } if (d < 0) for (let i = 0; i < o.n.length; i++) o.n[i] *= -1; return turn(o);
}
export function join(...a) {
  const flat = [];
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (Array.isArray(x)) { for (let j = 0; j < x.length; j++) if (x[j]) flat.push(x[j]); }
    else if (x) flat.push(x);
  }
  let nv = 0, ni = 0;
  for (let i = 0; i < flat.length; i++) { nv += flat[i].p.length / 3; ni += flat[i].ix.length; }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), s = new Float32Array(nv * 4), t = new Float32Array(nv * 2), w = new Array(nv), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let vo = 0, io = 0;
  for (let gIdx = 0; gIdx < flat.length; gIdx++) {
    const g = flat[gIdx], gv = g.p.length / 3;
    p.set(g.p, vo * 3); n.set(g.n, vo * 3); c.set(g.c, vo * 3); s.set(g.s, vo * 4); t.set(g.t, vo * 2);
    const gw = g.w; for (let i = 0; i < gv; i++) w[vo + i] = gw[i];
    const gix = g.ix; for (let i = 0; i < gix.length; i++) ix[io + i] = gix[i] + vo;
    vo += gv; io += gix.length;
  }
  return { p, n, c, s, t, w, ix };
}
// the same piece on the other side. swap: joint to its partner
export function mirror(g, swap) { const p = g.p.slice(), n = g.n.slice(), ix = new Array(g.ix.length), w = g.w.map(ww => ww.map(([j, v]) => [swap(j), v])); for (let i = 0; i < p.length; i += 3) { p[i] *= -1; n[i] *= -1; } for (let i = 0; i < g.ix.length; i += 3) { ix[i] = g.ix[i]; ix[i + 1] = g.ix[i + 2]; ix[i + 2] = g.ix[i + 1]; } return { ...g, p, n, ix, w }; }

/* ---------- for heads: smooth steps through a table, a surface seen from inside, and color */
export const table = (T, v) => { if (v <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const t = (v - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return lerp(T[i - 1][1], T[i][1], t * t * (3 - 2 * t)); } return T.at(-1)[1]; };
// from a point inside, the distance to the surface in a direction (supports warm-start r)
export const out = (f, o, d, r = 0.05) => {
  const ox = o[0], oy = o[1], oz = o[2], dx = d[0], dy = d[1], dz = d[2];
  for (let i = 0; i < 32; i++) {
    const v = f(ox + dx * r, oy + dy * r, oz + dz * r);
    if (abs(v) < 4e-4) break;
    r -= v * 0.85;
    if (r > 0.7) { r = 0.7; break; }
    if (r < 0.005) { r = 0.005; break; }
  }
  return r;
};
export const dirOf = (az, el) => [sin(az) * cos(el), sin(el), cos(az) * cos(el)], MID = [0, 0.05, 0.0];
// skin is warmer on the cheeks, nose and ears
export const rosy = (c, k = 1) => [min(1, c[0] * lerp(1, 1.10, k)), c[1] * lerp(1, 0.80, k), c[2] * lerp(1, 0.76, k)], dark = (c, k) => c.map(v => v * k);
export const ball = (at, r, color, weight, w = 12, h = 8, surf = [0.7, 0, 0], rot = null) => outward(sheet((u, v) => { const e = v * PI, z = u * PI * 2; let p = [r[0] * sin(e) * sin(z), r[1] * cos(e), r[2] * sin(e) * cos(z)]; if (rot) p = rot(p); return add(at, p); }, w, h, { color, surf, weight, closed: true, flip: false }), at);

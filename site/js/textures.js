// All surface textures are made here in code, from noise and simple geometry.
import * as THREE from 'three';

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// value noise that repeats every px by py cells
function tileNoise(px, py, seed) {
  const r = rng(seed), g = new Float32Array(px * py).map(() => r());
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const X0 = ((xi % px) + px) % px, X1 = (X0 + 1) % px, Y0 = ((yi % py) + py) % py, Y1 = (Y0 + 1) % py;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(g[Y0 * px + X0], g[Y0 * px + X1], sx), lerp(g[Y1 * px + X0], g[Y1 * px + X1], sx), sy);
  };
}
// fractal noise over u,v in 0..1, tileable
function fbm(cx, cy, seed, oct = 4) {
  const ns = []; for (let i = 0; i < oct; i++) ns.push(tileNoise(cx << i, cy << i, seed + i * 17));
  return (u, v) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < oct; i++) { s += a * ns[i](u * (cx << i), v * (cy << i)); t += a; a *= 0.5; } return s / t; };
}

function make(w, h, fn, { srgb = true, repeat = true, aniso = 8 } = {}) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = fn((x + 0.5) / w, (y + 0.5) / h, x, y), i = (y * w + x) * 4;
    d[i] = clamp(c[0]) * 255; d[i + 1] = clamp(c[1]) * 255; d[i + 2] = clamp(c[2]) * 255; d[i + 3] = c.length > 3 ? clamp(c[3]) * 255 : 255;
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
function normalFrom(w, h, hf, strength) {
  const H = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] = hf((x + 0.5) / w, (y + 0.5) / h);
  return make(w, h, (u, v, x, y) => {
    const dx = (H[y * w + (x + 1) % w] - H[y * w + (x + w - 1) % w]) * strength, dy = (H[((y + 1) % h) * w + x] - H[((y + h - 1) % h) * w + x]) * strength;
    const l = 1 / Math.sqrt(dx * dx + dy * dy + 1); return [0.5 - dx * l * 0.5, 0.5 - dy * l * 0.5, 0.5 + l * 0.5];
  }, { srgb: false });
}

/* 1 in, 16 gauge hexagonal netting with vertical triple twists (repo reference sheet).
   The tile covers 4 in across by 2 full repeats (3.44 in) down. */
export const HEX_TILE = { w: 4 / 12, h: 3.44 / 12 };
export function hexWire(size = 512) {
  const T = 0.5, L = 0.36, P = 2 * (T + L), segs = [];
  for (let r = -1; r < 3; r++) for (let c = -1; c < 6; c++) {
    const y = r * P;
    segs.push([c, y, c, y + T, 1], [c, y + T, c + 0.5, y + T + L, 0], [c, y + T, c - 0.5, y + T + L, 0]);
    segs.push([c + 0.5, y + T + L, c + 0.5, y + 2 * T + L, 1], [c + 0.5, y + 2 * T + L, c, y + P, 0], [c + 0.5, y + 2 * T + L, c + 1, y + P, 0]);
  }
  const px = 4 / size; let row = [], at = -1; // only the wires that cross this row of the picture
  return make(size, size, (u, v, x, y) => {
    const X = u * 4, Y = v * 2 * P; let a = 0, s = 0.7; if (y !== at) { at = y; row = segs.filter(([, y0, , y1]) => Y >= Math.min(y0, y1) - 0.1 && Y <= Math.max(y0, y1) + 0.1); }
    for (let i = 0; i < row.length; i++) {
      const q = row[i], x0 = q[0], y0 = q[1], x1 = q[2], y1 = q[3], tw = q[4]; if (X < Math.min(x0, x1) - 0.1 || X > Math.max(x0, x1) + 0.1) continue;
      const dx = x1 - x0, dy = y1 - y0, t = clamp(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy));
      const ex = X - x0 - dx * t, ey = Y - y0 - dy * t, d = Math.sqrt(ex * ex + ey * ey);
      const rad = tw ? 0.052 + 0.010 * Math.cos(t * Math.PI * 6) : 0.032;
      const cov = clamp((rad - d) / px + 0.5);
      if (cov > a) { a = cov; const side = (ex - ey * 0.4) / rad; s = 0.72 - 0.34 * side + (tw ? 0.22 * Math.sin(t * Math.PI * 6 + ex * 34) : 0); }
    }
    return [s, s, s, a];
  }, { srgb: false, aniso: 16 });
}
// square 1.75 in knotted net cord
export function netCord(size = 128) {
  return make(size, size, (u, v) => {
    const X = (u * 2) % 1, Y = (v * 2) % 1, dx = Math.min(X, 1 - X), dy = Math.min(Y, 1 - Y), r = 0.06;
    const a = Math.max(clamp((r - dx) * 40 + 0.5), clamp((r - dy) * 40 + 0.5), clamp((0.11 - Math.hypot(dx, dy)) * 40 + 0.5));
    return [1, 1, 1, a];
  }, { aniso: 16 });
}
export function grit(size = 256) {
  const n = fbm(8, 8, 5, 5), r = rng(9), w = new Float32Array(size * size).map(() => r());
  return make(size, size, (u, v, x, y) => [n(u, v), w[y * size + x], fbmCache(u, v), 1], { srgb: false });
}
let _f; function fbmCache(u, v) { _f ||= fbm(3, 3, 77, 4); return _f(u, v); }

// plain timber, grain along u. One tile is 4 ft by 1 ft.
export function wood(size = 512) {
  const a = fbm(2, 24, 21, 4), b = fbm(3, 6, 35, 3), knot = fbm(4, 4, 51, 2);
  const f = (u, v) => 0.55 * a(u, v) + 0.45 * (0.5 + 0.5 * Math.sin((v * 9 + b(u, v) * 2.4) * Math.PI * 2));
  return {
    map: make(size, size / 2, (u, v) => { const g = f(u, v), k = smooth(0.72, 0.8, knot(u, v)) * 0.25, s = 0.66 + 0.4 * g - k; return [s, s * 0.985, s * 0.96]; }),
    normal: normalFrom(size, size / 2, (u, v) => f(u, v), 1.2),
  };
}
// cedar shingles, one tile is 5 ft wide by 8 courses of 5 in (3.33 ft)
export const SHINGLE_TILE = { w: 5, h: 40 / 12 };
export function shingles(size = 512) {
  const rows = 8, rand = rng(4), cuts = [], tone = [];
  for (let r = 0; r < rows; r++) { const c = []; let x = rand() * 0.05; while (x < 1) { c.push(x); x += 0.06 + rand() * 0.07; } cuts.push(c); tone.push(c.map(() => [rand(), rand(), rand()])); }
  const grain = fbm(48, 4, 61, 3), big = fbm(3, 3, 65, 3);
  const at = (u, v) => {
    const y = v * rows, r = Math.floor(y) % rows, fy = y - Math.floor(y), c = cuts[r]; let k = c.length - 1; for (let i = 0; i < c.length; i++) if (u >= c[i]) k = i; if (u < c[0]) k = c.length - 1;
    const l = u < c[0] ? 1 - c[c.length - 1] + u : u - c[k], nx = k + 1 < c.length ? c[k + 1] - u : 1 - u + c[0], e = Math.min(l, nx) * SHINGLE_TILE.w * 12;
    return { r, fy, k, gap: smooth(0.0, 0.22, e), butt: smooth(0, 0.09, fy + (tone[r][k][2] - 0.5) * 0.05), t: tone[r][k] };
  };
  return {
    map: make(size, size, (u, v) => { const s = at(u, v), g = grain(u, v), l = (0.62 + 0.3 * s.t[0] + 0.24 * (g - 0.5)) * (0.42 + 0.58 * s.gap) * (0.5 + 0.5 * s.butt) * (1.05 - 0.22 * s.fy) * (0.85 + 0.3 * big(u, v)); return [l, l * (0.94 + 0.05 * s.t[1]), l * (0.86 + 0.1 * s.t[1])]; }),
    normal: normalFrom(size, size, (u, v) => { const s = at(u, v); return (s.butt * (1 - s.fy * 0.8) * 1.0) * (0.3 + 0.7 * s.gap) + 0.1 * grain(u, v); }, 2.2),
  };
}
// fieldstone, one tile is 4 ft square
export function stone(size = 512) {
  const r = rng(12), n = 7, pts = [], big = fbm(16, 16, 81, 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + 0.5 + (r() - 0.5) * 0.75 + (j % 2) * 0.4) / n, (j + 0.5 + (r() - 0.5) * 0.6) / n, r(), r()]);
  // for each spot in the picture: which stone it's on, and how much nearer that one is than the next. Worked out once, since both pictures ask
  const N = pts.length, PX = Float64Array.from(pts, p => p[0]), PY = Float64Array.from(pts, p => p[1]), edge = new Float64Array(size * size), id = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size, v = (y + 0.5) / size; let a = 81, b = 81, on = 0;
    for (let k = 0; k < N; k++) { let dy = Math.abs(v - PY[k]); if (dy >= 1) dy -= 1; if (dy > 0.5) dy = 1 - dy; dy *= 1.25; const yy = dy * dy; if (yy >= b) continue; let dx = Math.abs(u - PX[k]); if (dx >= 1) dx -= 1; if (dx > 0.5) dx = 1 - dx; dx *= 0.8; const d = dx * dx + yy; if (d < a) { b = a; a = d; on = k; } else if (d < b) b = d; }
    edge[y * size + x] = Math.sqrt(b) - Math.sqrt(a); id[y * size + x] = on;
  }
  const q = (u, v) => { const i = Math.floor(v * size) * size + Math.floor(u * size); return [edge[i], id[i]]; };
  const t = {
    map: make(size, size, (u, v) => { const [e, id] = q(u, v), m = smooth(0.008, 0.024, e), p = pts[id], l = lerp(0.3, 0.42 + 0.34 * p[2], m) * (0.8 + 0.4 * big(u, v)), w = (p[3] - 0.5) * 0.12 * m; return [l * (1 + w), l * (0.985 + w * 0.3), l * (0.95 - w)]; }),
    normal: normalFrom(size, size, (u, v) => { const [e] = q(u, v); return smooth(0, 0.045, e) * 0.9 + 0.2 * big(u, v); }, 3),
  };
  return t;
}
export function snowNormal(size = 256) { const a = fbm(4, 4, 91, 5), b = fbm(20, 20, 95, 2); return normalFrom(size, size, (u, v) => a(u, v) * 1.6 + b(u, v) * 0.12, 4); }

// one spruce bough seen from above, stem along +v. Snow sits along the top.
export function bough(size = 512) {
  const r = rng(33), W = size, H = size, col = new Float32Array(W * H * 4);
  const put = (x, y, c, a) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; if (a >= col[i + 3] || a > 0.9) { col[i] = c[0]; col[i + 1] = c[1]; col[i + 2] = c[2]; col[i + 3] = Math.max(col[i + 3], a); } };
  const stroke = (x0, y0, x1, y1, w0, w1, c) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), w = lerp(w0, w1, t); for (let dy = -w; dy <= w; dy += 0.7) for (let dx = -w; dx <= w; dx += 0.7) if (dx * dx + dy * dy <= w * w + 0.3) put(x + dx, y + dy, c, 1); } };
  const cx = W / 2;
  const twig = (x, y, ang, len, snow) => {
    const ex = x + Math.sin(ang) * len, ey = y + Math.cos(ang) * len, n = Math.ceil(len / (1.7 * size / 256));
    for (let i = 0; i <= n; i++) { const t = i / n, px = lerp(x, ex, t), py = lerp(y, ey, t); for (const s of [-1, 1]) { const a = ang + s * (0.75 + r() * 0.35), l = (7 + r() * 5) * (1 - t * 0.45) * size / 256, g = 0.16 + r() * 0.16; stroke(px, py, px + Math.sin(a) * l, py + Math.cos(a) * l, 0.85 * size / 256, 0.5 * size / 256, [g * 0.52, g, g * 0.62]); } }
    if (snow) { const m = 0.15 + r() * 0.25, e = 0.65 + r() * 0.35; for (let i = 0; i <= n; i++) { const t = i / n; if (t < m || t > e) continue; const px = lerp(x, ex, t), py = lerp(y, ey, t), w = (1.2 + r() * 2.6) * size / 256, c = 0.84 + r() * 0.16, jx = (r() - 0.5) * 5 * size / 256; stroke(px + jx, py, px + jx + (r() - 0.5) * 3, py + 2, w, w * 0.6, [c * 0.95, c * 0.975, c]); } }
  };
  twig(cx, 0, 0, H * 0.95, true);
  for (let i = 0; i < 15; i++) { const t = 0.03 + i / 15 * 0.86, l = W * 0.45 * (1 - t * 0.72) * (0.8 + r() * 0.3) * Math.min(1, 0.55 + t * 3); for (const s of [-1, 1]) twig(cx, t * H, s * (0.85 + r() * 0.25), l, r() < 0.62); }
  return make(W, H, (u, v, x, y) => { const i = (y * W + x) * 4; return col[i + 3] > 0 ? [col[i], col[i + 1], col[i + 2], 1] : [0.10, 0.17, 0.11, 0]; }, { srgb: true, repeat: false, aniso: 4 });
}
// fine bare twigs for the tips of the maples and oaks
export function twigs(size = 256) {
  const r = rng(71), A = new Float32Array(size * size);
  const line = (x, y, a, l, w, d) => { const n = l * 1.4 | 0; for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.06; x += Math.sin(a) / 1.4; y += Math.cos(a) / 1.4; const ww = w * (1 - i / n * 0.6); for (let k = -Math.ceil(ww); k <= Math.ceil(ww); k++) { const X = (x + k) | 0, Y = y | 0; if (X >= 0 && Y >= 0 && X < size && Y < size) A[Y * size + X] = Math.max(A[Y * size + X], clamp(ww - Math.abs(k) + 0.5)); } if (d > 0 && r() < 0.022) line(x, y, a + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.5), l * (0.4 + r() * 0.35), ww * 0.72, d - 1); } };
  for (let i = 0; i < 5; i++) line(size / 2, 0, (i - 2) * 0.24, size * 0.8, 1.5, 3);
  return make(size, size, (u, v, x, y) => [0.31, 0.28, 0.27, A[y * size + x]], { repeat: false, aniso: 4 });
}
export function softDot(size = 64) { return make(size, size, (u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2, a = Math.pow(clamp(1 - d), 2.2); return [1, 1, 1, a]; }, { repeat: false }); }

// lettering and figures drawn on a 2D canvas, then copied to a texture
export function textPlate(text, { w = 512, h = 256, bg = '#0f2a20', fg = '#f4f1e6', font = '700 150px "Barlow Condensed", "Arial Narrow", sans-serif', border = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6);
  const src = g.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) d.set(src.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

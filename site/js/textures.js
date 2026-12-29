// All surface textures are made here in code, from noise and simple geometry.
import * as THREE from 'three';

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// pre-baked separable tileable fBM over a w x h grid: computes 1D row/col indices once per axis instead of per pixel
function fbmGrid(w, h, cx, cy, seed, oct = 4, out = null) {
  const buf = out || new Float32Array(w * h);
  if (out) buf.fill(0);
  let amp = 0.5, norm = 0;
  for (let o = 0; o < oct; o++) {
    const px = cx << o, py = cy << o, r = rng(seed + o * 17), g = new Float32Array(px * py);
    for (let i = 0; i < g.length; i++) g[i] = r();
    const x0 = new Int32Array(w), x1 = new Int32Array(w), sx = new Float32Array(w);
    const powX = (px & (px - 1)) === 0, mX = px - 1;
    for (let x = 0; x < w; x++) {
      const fx0 = (x + 0.5) / w * px, xi = Math.floor(fx0), f = fx0 - xi;
      const X0 = powX ? (xi & mX) : ((xi % px) + px) % px;
      x0[x] = X0; x1[x] = X0 + 1 === px ? 0 : X0 + 1;
      sx[x] = f * f * (3 - 2 * f);
    }
    const powY = (py & (py - 1)) === 0, mY = py - 1;
    for (let y = 0; y < h; y++) {
      const fy0 = (y + 0.5) / h * py, yi = Math.floor(fy0), f = fy0 - yi;
      const Y0 = powY ? (yi & mY) : ((yi % py) + py) % py, Y1 = Y0 + 1 === py ? 0 : Y0 + 1;
      const sy = f * f * (3 - 2 * f), r0 = Y0 * px, r1 = Y1 * px, dst = y * w;
      for (let x = 0; x < w; x++) {
        const a = x0[x], b = x1[x], tx = sx[x];
        const v0 = g[r0 + a] + (g[r0 + b] - g[r0 + a]) * tx;
        const v1 = g[r1 + a] + (g[r1 + b] - g[r1 + a]) * tx;
        buf[dst + x] += amp * (v0 + (v1 - v0) * sy);
      }
    }
    norm += amp; amp *= 0.5;
  }
  const inv = 1 / norm;
  for (let i = 0; i < buf.length; i++) buf[i] *= inv;
  return buf;
}

function makeTex(d, w, h, { srgb = true, repeat = true, aniso = 8 } = {}) {
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
function normalFromGrid(w, h, H, strength) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const ym = (y === 0 ? h - 1 : y - 1) * w, yp = (y + 1 === h ? 0 : y + 1) * w, y0 = y * w;
    for (let x = 0; x < w; x++) {
      const xm = x === 0 ? w - 1 : x - 1, xp = x + 1 === w ? 0 : x + 1;
      const dx = (H[y0 + xp] - H[y0 + xm]) * strength, dy = (H[yp + x] - H[ym + x]) * strength;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y0 + x) * 4;
      d[i] = clamp(0.5 - dx * l * 0.5) * 255; d[i + 1] = clamp(0.5 - dy * l * 0.5) * 255; d[i + 2] = clamp(0.5 + l * 0.5) * 255; d[i + 3] = 255;
    }
  }
  return makeTex(d, w, h, { srgb: false });
}

/* 1 in, 16 gauge hexagonal netting with vertical triple twists (repo reference sheet).
   The tile covers 4 in across by 2 full repeats (3.44 in) down. */
export const HEX_TILE = { w: 4 / 12, h: 3.44 / 12 };
export function hexWire(size = 512) {
  const T = 0.5, L = 0.36, P = 2 * (T + L), segs = [];
  const addSeg = (x0, y0, x1, y1, tw) => {
    const dx = x1 - x0, dy = y1 - y0;
    segs.push([x0, y0, dx, dy, 1 / (dx * dx + dy * dy), Math.min(x0, x1) - 0.08, Math.max(x0, x1) + 0.08, Math.min(y0, y1) - 0.08, Math.max(y0, y1) + 0.08, tw]);
  };
  for (let r = -1; r < 3; r++) for (let c = -1; c < 6; c++) {
    const y = r * P;
    addSeg(c, y, c, y + T, 1); addSeg(c, y + T, c + 0.5, y + T + L, 0); addSeg(c, y + T, c - 0.5, y + T + L, 0);
    addSeg(c + 0.5, y + T + L, c + 0.5, y + 2 * T + L, 1); addSeg(c + 0.5, y + 2 * T + L, c, y + P, 0); addSeg(c + 0.5, y + 2 * T + L, c + 1, y + P, 0);
  }
  const px = 4 / size, invPx = 1 / px, d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const Y = (y + 0.5) / size * 2 * P, row = [];
    for (let i = 0; i < segs.length; i++) if (Y >= segs[i][7] && Y <= segs[i][8]) row.push(segs[i]);
    const rl = row.length, y0 = y * size;
    for (let x = 0; x < size; x++) {
      const X = (x + 0.5) / size * 4; let a = 0, s = 0.7;
      for (let i = 0; i < rl; i++) {
        const q = row[i]; if (X < q[5] || X > q[6]) continue;
        const dx = q[2], dy = q[3], t = clamp(((X - q[0]) * dx + (Y - q[1]) * dy) * q[4]);
        const ex = X - q[0] - dx * t, ey = Y - q[1] - dy * t, dist = Math.sqrt(ex * ex + ey * ey);
        const rad = q[9] ? 0.052 + 0.010 * Math.cos(t * Math.PI * 6) : 0.032;
        const cov = clamp((rad - dist) * invPx + 0.5);
        if (cov > a) { a = cov; const side = (ex - ey * 0.4) / rad; s = 0.72 - 0.34 * side + (q[9] ? 0.22 * Math.sin(t * Math.PI * 6 + ex * 34) : 0); }
      }
      const o = (y0 + x) * 4, sb = clamp(s) * 255;
      d[o] = sb; d[o + 1] = sb; d[o + 2] = sb; d[o + 3] = clamp(a) * 255;
    }
  }
  return makeTex(d, size, size, { srgb: false, aniso: 16 });
}
// square 1.75 in knotted net cord
export function netCord(size = 128) {
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const Y = ((y + 0.5) / size * 2) % 1, dy = Math.min(Y, 1 - Y), ay = clamp((0.06 - dy) * 40 + 0.5), y0 = y * size;
    for (let x = 0; x < size; x++) {
      const X = ((x + 0.5) / size * 2) % 1, dx = Math.min(X, 1 - X);
      const a = Math.max(clamp((0.06 - dx) * 40 + 0.5), ay, clamp((0.11 - Math.sqrt(dx * dx + dy * dy)) * 40 + 0.5));
      const o = (y0 + x) * 4; d[o] = 255; d[o + 1] = 255; d[o + 2] = 255; d[o + 3] = a * 255;
    }
  }
  return makeTex(d, size, size, { aniso: 16 });
}
export function grit(size = 256) {
  const n = fbmGrid(size, size, 8, 8, 5, 5), f = fbmGrid(size, size, 3, 3, 77, 4), r = rng(9), d = new Uint8Array(size * size * 4);
  for (let i = 0, len = size * size; i < len; i++) {
    const o = i * 4; d[o] = clamp(n[i]) * 255; d[o + 1] = r() * 255; d[o + 2] = clamp(f[i]) * 255; d[o + 3] = 255;
  }
  return makeTex(d, size, size, { srgb: false });
}

// plain timber, grain along u. One tile is 4 ft by 1 ft. Single-pass heightfield shared between map and normal.
export function wood(size = 256) {
  const w = size, h = size >> 1;
  const a = fbmGrid(w, h, 2, 24, 21, 4), b = fbmGrid(w, h, 3, 6, 35, 3), knot = fbmGrid(w, h, 4, 4, 51, 2);
  const H = new Float32Array(w * h), d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h, y0 = y * w;
    for (let x = 0; x < w; x++) {
      const idx = y0 + x, g = 0.55 * a[idx] + 0.45 * (0.5 + 0.5 * Math.sin((v * 9 + b[idx] * 2.4) * Math.PI * 2));
      H[idx] = g;
      const k = smooth(0.72, 0.8, knot[idx]) * 0.25, s = 0.66 + 0.4 * g - k, o = idx * 4;
      d[o] = clamp(s) * 255; d[o + 1] = clamp(s * 0.985) * 255; d[o + 2] = clamp(s * 0.96) * 255; d[o + 3] = 255;
    }
  }
  return { map: makeTex(d, w, h), normal: normalFromGrid(w, h, H, 1.2 * (size / 512)) };
}
// cedar shingles, one tile is 5 ft wide by 8 courses of 5 in (3.33 ft). Single-pass map + normal with O(1) scan across cuts.
export const SHINGLE_TILE = { w: 5, h: 40 / 12 };
export function shingles(size = 256) {
  const rows = 8, rand = rng(4), cuts = [], tone = [];
  for (let r = 0; r < rows; r++) { const c = []; let x = rand() * 0.05; while (x < 1) { c.push(x); x += 0.06 + rand() * 0.07; } cuts.push(c); tone.push(c.map(() => [rand(), rand(), rand()])); }
  const grain = fbmGrid(size, size, 48, 4, 61, 3), big = fbmGrid(size, size, 3, 3, 65, 3);
  const H = new Float32Array(size * size), d = new Uint8Array(size * size * 4), scaleE = SHINGLE_TILE.w * 12;
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size, yy = v * rows, r = Math.floor(yy) % rows, fy = yy - Math.floor(yy), c = cuts[r], tc = tone[r], cl = c.length, y0 = y * size;
    let k = cl - 1;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      if (u >= c[0]) { if (k === cl - 1 && u < c[k]) k = 0; while (k + 1 < cl && u >= c[k + 1]) k++; }
      const l = u < c[0] ? 1 - c[cl - 1] + u : u - c[k], nx = k + 1 < cl ? c[k + 1] - u : 1 - u + c[0];
      const gap = smooth(0.0, 0.22, Math.min(l, nx) * scaleE), t = tc[k], butt = smooth(0, 0.09, fy + (t[2] - 0.5) * 0.05);
      const idx = y0 + x, gr = grain[idx], bg = big[idx];
      H[idx] = (butt * (1 - fy * 0.8)) * (0.3 + 0.7 * gap) + 0.1 * gr;
      const lum = (0.62 + 0.3 * t[0] + 0.24 * (gr - 0.5)) * (0.42 + 0.58 * gap) * (0.5 + 0.5 * butt) * (1.05 - 0.22 * fy) * (0.85 + 0.3 * bg);
      const o = idx * 4;
      d[o] = clamp(lum) * 255; d[o + 1] = clamp(lum * (0.94 + 0.05 * t[1])) * 255; d[o + 2] = clamp(lum * (0.86 + 0.1 * t[1])) * 255; d[o + 3] = 255;
    }
  }
  return { map: makeTex(d, size, size), normal: normalFromGrid(size, size, H, 2.2 * (size / 512)) };
}
// fieldstone, one tile is 4 ft square. 3x3 Voronoi grid neighborhood (9 checks vs 49) + single-pass map & normal.
export function stone(size = 256) {
  const r = rng(12), n = 7, N = n * n, PX = new Float64Array(N), PY = new Float64Array(N), P2 = new Float64Array(N), P3 = new Float64Array(N);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i;
    let px = (i + 0.5 + (r() - 0.5) * 0.75 + (j % 2) * 0.4) / n; if (px >= 1) px -= 1;
    PX[k] = px; PY[k] = (j + 0.5 + (r() - 0.5) * 0.6) / n; P2[k] = r(); P3[k] = r();
  }
  const big = fbmGrid(size, size, 16, 16, 81, 3), H = new Float32Array(size * size), d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size, gy = Math.floor(v * n), y0 = y * size;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size, gx = Math.floor(u * n);
      let a = 81, b = 81, on = 0;
      for (let dj = -1; dj <= 1; dj++) {
        const cj = ((gy + dj) % n + n) % n, row = cj * n;
        for (let di = -2; di <= 1; di++) { // di=-2..1 covers horizontal row stagger
          const ci = ((gx + di) % n + n) % n, k = row + ci;
          let dy = Math.abs(v - PY[k]); if (dy > 0.5) dy = 1 - dy; dy *= 1.25; const yy = dy * dy; if (yy >= b) continue;
          let dx = Math.abs(u - PX[k]); if (dx > 0.5) dx = 1 - dx; dx *= 0.8; const dist2 = dx * dx + yy;
          if (dist2 < a) { b = a; a = dist2; on = k; } else if (dist2 < b) b = dist2;
        }
      }
      const e = Math.sqrt(b) - Math.sqrt(a), idx = y0 + x, bg = big[idx];
      H[idx] = smooth(0, 0.045, e) * 0.9 + 0.2 * bg;
      const m = smooth(0.008, 0.024, e), lum = lerp(0.3, 0.42 + 0.34 * P2[on], m) * (0.8 + 0.4 * bg), w = (P3[on] - 0.5) * 0.12 * m, o = idx * 4;
      d[o] = clamp(lum * (1 + w)) * 255; d[o + 1] = clamp(lum * (0.985 + w * 0.3)) * 255; d[o + 2] = clamp(lum * (0.95 - w)) * 255; d[o + 3] = 255;
    }
  }
  return { map: makeTex(d, size, size), normal: normalFromGrid(size, size, H, 3 * (size / 512)) };
}
export function snowNormal(size = 256) {
  const a = fbmGrid(size, size, 4, 4, 91, 5), b = fbmGrid(size, size, 20, 20, 95, 2);
  for (let i = 0; i < a.length; i++) a[i] = a[i] * 1.6 + b[i] * 0.12;
  return normalFromGrid(size, size, a, 4);
}

// one spruce bough seen from above, stem along +v. Snow sits along the top.
export function bough(size = 256) {
  const r = rng(33), W = size, H = size, d = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H * 4; i += 4) { d[i] = 25; d[i + 1] = 43; d[i + 2] = 28; d[i + 3] = 0; }
  const stroke = (x0, y0, x1, y1, w0, w1, cr, cg, cb) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.2) || 1, rB = clamp(cr) * 255 | 0, gB = clamp(cg) * 255 | 0, bB = clamp(cb) * 255 | 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t, w2 = w * w + 0.3;
      const ix0 = Math.max(0, Math.floor(x - w)), ix1 = Math.min(W - 1, Math.ceil(x + w)), iy0 = Math.max(0, Math.floor(y - w)), iy1 = Math.min(H - 1, Math.ceil(y + w));
      for (let py = iy0; py <= iy1; py++) {
        const dy = py - y, dy2 = dy * dy, row = py * W;
        for (let px = ix0; px <= ix1; px++) {
          const dx = px - x; if (dx * dx + dy2 <= w2) { const o = (row + px) * 4; d[o] = rB; d[o + 1] = gB; d[o + 2] = bB; d[o + 3] = 255; }
        }
      }
    }
  };
  const cx = W / 2, sc = size / 256;
  const twig = (x, y, ang, len, snow) => {
    const sa = Math.sin(ang), ca = Math.cos(ang), ex = x + sa * len, ey = y + ca * len, n = Math.ceil(len / (1.7 * sc));
    for (let i = 0; i <= n; i++) {
      const t = i / n, px = x + (ex - x) * t, py = y + (ey - y) * t;
      for (let s = -1; s <= 1; s += 2) {
        const a = ang + s * (0.75 + r() * 0.35), l = (7 + r() * 5) * (1 - t * 0.45) * sc, g = 0.16 + r() * 0.16;
        stroke(px, py, px + Math.sin(a) * l, py + Math.cos(a) * l, 0.85 * sc, 0.5 * sc, g * 0.52, g, g * 0.62);
      }
    }
    if (snow) {
      const m = 0.15 + r() * 0.25, e = 0.65 + r() * 0.35;
      for (let i = 0; i <= n; i++) {
        const t = i / n; if (t < m || t > e) continue;
        const px = x + (ex - x) * t, py = y + (ey - y) * t, w = (1.2 + r() * 2.6) * sc, c = 0.84 + r() * 0.16, jx = (r() - 0.5) * 5 * sc;
        stroke(px + jx, py, px + jx + (r() - 0.5) * 3, py + 2, w, w * 0.6, c * 0.95, c * 0.975, c);
      }
    }
  };
  twig(cx, 0, 0, H * 0.95, true);
  for (let i = 0; i < 15; i++) { const t = 0.03 + i / 15 * 0.86, l = W * 0.45 * (1 - t * 0.72) * (0.8 + r() * 0.3) * Math.min(1, 0.55 + t * 3); for (let s = -1; s <= 1; s += 2) twig(cx, t * H, s * (0.85 + r() * 0.25), l, r() < 0.62); }
  return makeTex(d, W, H, { srgb: true, repeat: false, aniso: 4 });
}
// fine bare twigs for the tips of the maples and oaks
export function twigs(size = 256) {
  const r = rng(71), A = new Float32Array(size * size);
  const line = (x, y, a, l, w, d) => { const n = l * 1.4 | 0; for (let i = 0; i < n; i++) { a += (r() - 0.5) * 0.06; x += Math.sin(a) / 1.4; y += Math.cos(a) / 1.4; const ww = w * (1 - i / n * 0.6); for (let k = -Math.ceil(ww); k <= Math.ceil(ww); k++) { const X = (x + k) | 0, Y = y | 0; if (X >= 0 && Y >= 0 && X < size && Y < size) A[Y * size + X] = Math.max(A[Y * size + X], clamp(ww - Math.abs(k) + 0.5)); } if (d > 0 && r() < 0.022) line(x, y, a + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.5), l * (0.4 + r() * 0.35), ww * 0.72, d - 1); } };
  for (let i = 0; i < 5; i++) line(size / 2, 0, (i - 2) * 0.24, size * 0.8, 1.5, 3);
  const d = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) { const o = i * 4; d[o] = 79; d[o + 1] = 71; d[o + 2] = 69; d[o + 3] = clamp(A[i]) * 255; }
  return makeTex(d, size, size, { repeat: false, aniso: 4 });
}
export function softDot(size = 64) {
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size - 0.5, v = (y + 0.5) / size - 0.5, a = Math.pow(clamp(1 - Math.sqrt(u * u + v * v) * 2), 2.2), o = (y * size + x) * 4;
    d[o] = 255; d[o + 1] = 255; d[o + 2] = 255; d[o + 3] = a * 255;
  }
  return makeTex(d, size, size, { repeat: false });
}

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

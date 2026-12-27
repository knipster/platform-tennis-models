// Warming huts. Local origin is the middle of the floor, y = 0 at floor level.
import * as THREE from 'three';
import { Batch, meshes, materials } from './kit.js';
import { rng, textPlate } from './textures.js';

const wallFrame = (a, b) => { const d = new THREE.Vector3(b[0] - a[0], 0, b[1] - a[1]), L = d.length(); d.normalize(); const up = new THREE.Vector3(0, 1, 0), out = new THREE.Vector3().crossVectors(d, up); return { m: new THREE.Matrix4().makeBasis(d, up, out).setPosition(a[0], 0, a[1]), L }; };

function windowIn(b, m, u, y0, w, h, cols, rows, trim, T, bare) {
  const o = { m, color: trim }, c = u, cy = y0 + h / 2, s = 0.14;
  b.box('solid', w + 0.7, 0.36, 0.14, c, y0 + h + 0.18, T / 2 + 0.07, o); b.box('solid', w + 0.9, 0.2, 0.34, c, y0 - 0.1, T / 2 + 0.12, o);
  for (const e of [-1, 1]) b.box('solid', 0.34, h, 0.14, c + e * (w / 2 + 0.17), cy, T / 2 + 0.07, o);
  for (const e of [-1, 1]) { b.box('solid', s, h, T, c + e * (w / 2 - s / 2), cy, 0, o); b.box('solid', w, s, T, c, cy + e * (h / 2 - s / 2), 0, o); }
  for (let i = 1; i < cols; i++) b.box('solid', 0.07, h, 0.1, c - w / 2 + w * i / cols, cy, 0.05, o);
  for (let i = 1; i < rows; i++) b.box('solid', w, 0.07, 0.1, c, y0 + h * i / rows, 0.05, o);
  b.box('glass', w, h, 0.02, c, cy, 0.02, { m, skip: ['+x', '-x', '+y', '-y', '-z'] });
  if (!bare) b.box('snow', w + 0.8, 0.16, 0.26, c, y0 + 0.05, T / 2 + 0.16, { m, color: '#eef3fa' });
}
function doorIn(b, m, u, w, h, color, trim, T, wide) {
  const o = { m, color: trim }; b.box('solid', w + 0.8, 0.4, 0.16, u, h + 0.2, T / 2 + 0.07, o); for (const e of [-1, 1]) b.box('solid', 0.38, h, 0.16, u + e * (w / 2 + 0.19), h / 2, T / 2 + 0.07, o);
  const leaves = wide ? 2 : 1, lw = w / leaves;
  for (let i = 0; i < leaves; i++) { const c = u - w / 2 + lw * (i + 0.5), d = { m, color };
    for (const e of [-1, 1]) b.box('wood', 0.42, h, 0.18, c + e * (lw / 2 - 0.22), h / 2, 0.05, { ...d, flat: 1 });
    b.box('wood', lw - 0.8, 0.5, 0.18, c, h - 0.25, 0.05, { ...d, flat: 1 }); b.box('wood', lw - 0.8, 2.4, 0.16, c, 1.2, 0.05, { ...d, flat: 1 }); b.box('solid', lw - 1.3, 1.6, 0.05, c, 1.25, 0.15, { ...d });
    b.box('solid', 0.07, h - 2.8, 0.1, c, (h - 0.5 + 2.4) / 2, 0.06, d); b.box('solid', lw - 0.8, 0.07, 0.1, c, (h - 0.5 + 2.4) / 2, 0.06, d);
    b.box('glass', lw - 0.8, h - 2.9, 0.02, c, (h - 0.5 + 2.4) / 2, 0.04, { m, skip: ['+x', '-x', '+y', '-y', '-z'] });
    b.box('metal', 0.09, 0.7, 0.14, c + (leaves > 1 ? (i ? -1 : 1) : 1) * (lw / 2 - 0.25), 3.2, 0.2, { m, color: '#c0a56a' }); }
}
// wall with holes. ops: { t:'win'|'door', u (centre along wall), w, h, y, cols, rows }
function wall(b, a, c, H, ops, st) {
  const { m, L } = wallFrame(a, c), T = 0.5, list = [...ops].sort((p, q) => p.u - q.u), box = (u0, u1, y0, y1) => u1 - u0 > 0.01 && y1 - y0 > 0.01 && b.box(st.mat, u1 - u0, y1 - y0, T, (u0 + u1) / 2, (y0 + y1) / 2, 0, { m, uvw: 1, color: st.color, flat: 1 });
  let u = 0; for (const o of list) { const l = o.u - o.w / 2, r = o.u + o.w / 2, y = o.t === 'door' ? 0 : o.y ?? 3; box(u, l, 0, H); box(l, r, 0, y); box(l, r, y + o.h, H); if (o.t === 'door') doorIn(b, m, o.u, o.w, o.h, st.door, st.trim, T, o.wide); else windowIn(b, m, o.u, y, o.w, o.h, o.cols || 3, o.rows || 3, st.trim, T, st.bare); u = r; } box(u, L, 0, H);
  return m;
}
function snowSlab(b, w, l, thick, m, seed, grain = 1.1) {
  const nx = Math.ceil(w / grain), nz = Math.ceil(l / grain), p = [], uv = [], ix = [], r = rng(seed), ph = [r() * 9, r() * 9, r() * 9];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const e = (k, n) => { const t = k / n; return t; }; let u = e(i, nx), v = e(j, nz); const q = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t); u = u * 0.7 + q(u) * 0.3; v = v * 0.7 + q(v) * 0.3; const x = (u - 0.5) * w, z = (v - 0.5) * l, d = Math.min(w / 2 - Math.abs(x), l / 2 - Math.abs(z)), k = Math.sqrt(Math.min(1, d / 0.75)); const n = Math.sin(x * 0.55 + ph[0]) * Math.sin(z * 0.5 + ph[1]) * 0.16 + Math.sin(x * 1.3 + z * 0.9 + ph[2]) * 0.07; p.push(x + (d < 0.01 ? Math.sin(z * 1.1 + ph[1] + x) * 0.12 : 0), k * (thick + n * thick), z + (d < 0.01 ? Math.sin(x * 0.9 + ph[0]) * 0.14 : 0)); uv.push(x, z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); b.add('snow', g, m, '#eef3fa');
}
export { snowSlab, wall, lantern, furnish, holes };
function roofSlab(b, w, l, pos, rx, o) { // slab w along x, l down the slope
  const m = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(1, 1, 1));
  b.box(o.mat || 'shingle', w, 0.34, l, 0, 0, 0, { m, color: o.color }); for (const e of [-1, 1]) { b.box('solid', 0.14, 0.62, l + 0.1, e * (w / 2 + 0.04), -0.08, 0, { m, color: o.trim }); b.box('solid', w + 0.2, 0.5, 0.14, 0, -0.06, e * (l / 2 + 0.05), { m, color: o.trim }); }
  if (o.snow) snowSlab(b, w - 0.15, l - 0.1, o.snow, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.16, 0)), o.seed || 1);
}
function icicles(b, x0, x1, y, z, n, seed) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * r(), l = 0.25 + r() * r() * 1.5; b.rod('metal', [x, y, z], [x, y - l, z], 0.045 + l * 0.02, { r1: 0.004, seg: 5, color: '#dbe9f4', open: true }); } }
function chimney(b, x, z, w, d, y0, y1, shoulder) {
  if (shoulder) { b.box('stone', w * 1.7, shoulder - y0, d, x, (shoulder + y0) / 2, z, { uvw: 1, color: '#c9c2b6' }); for (let i = 0; i < 4; i++) b.box('stone', w * (1.62 - i * 0.16), 0.5, d - 0.05, x, shoulder + 0.25 + i * 0.5, z, { uvw: 1, color: '#c9c2b6' }); }
  b.box('stone', w, y1 - y0, d, x, (y0 + y1) / 2, z, { uvw: 1, color: '#c9c2b6' }); b.box('stone', w + 0.5, 0.45, d + 0.5, x, y1 + 0.2, z, { color: '#a8a39a' }); for (const e of [-1, 1]) b.rod('solid', [x + e * w * 0.2, y1 + 0.4, z], [x + e * w * 0.2, y1 + 1.4, z], 0.42, { color: '#9a5a3c', seg: 12 });
  snowSlab(b, w + 0.4, d + 0.4, 0.3, new THREE.Matrix4().makeTranslation(x, y1 + 0.42, z), 3, 0.5);
}
function lantern(b, x, y, z, out, halos) { const c = { color: '#1e2220' }; b.box('metal', 0.08, 0.5, 0.36, x, y, z, c); const lx = x + out[0] * 0.38, lz = z + out[1] * 0.38; b.bar('metal', [x, y + 0.4, z], [lx, y + 0.45, lz], 0.06, 0.06, c); b.box('metal', 0.42, 0.07, 0.42, lx, y + 0.38, lz, c); b.box('metal', 0.36, 0.06, 0.36, lx, y - 0.38, lz, c); b.box('glow', 0.24, 0.62, 0.24, lx, y, lz, { color: '#ffcf85' }); for (const [a, e] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box('metal', 0.04, 0.76, 0.04, lx + a * 0.15, y, lz + e * 0.15, c); halos.push(new THREE.Vector3(lx, y, lz)); }

/* the room you see through the windows. Colours are already lit; the scene dims them by day. */
function furnish(b, w, d, h, o = {}) {
  const hAt = o.top || (() => h), I = 'interior', W = w / 2 - 0.3, D = d / 2 - 0.3, wallC = o.wall || '#d49a5e', r = rng(8);
  const quad = (p, c) => b.poly(I, p, { color: c });
  quad([[-W, 0.03, D], [W, 0.03, D], [W, 0.03, -D], [-W, 0.03, -D]], '#8a5a34'); quad([[-W, hAt(-D), -D], [W, hAt(-D), -D], [W, hAt(D), D], [-W, hAt(D), D]], '#c08a52');
  // wainscot and rails give the walls some scale; faces point inwards and are one sided, so windows stay clear
  const inWall = (a, c, holes) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), P = (u, y) => { const z = a[1] + (c[1] - a[1]) * u / L; return [a[0] + (c[0] - a[0]) * u / L, y === h ? hAt(z) : y, z]; }; let u = 0; const seg = (u0, u1, y0, y1, col) => u1 - u0 > 0.02 && y1 > y0 && quad([P(u0, y0), P(u1, y0), P(u1, y1), P(u0, y1)], col); for (const q of [...holes].sort((x, y) => x[0] - y[0])) { seg(u, q[0], 0, 3, '#a86c3b'); seg(u, q[0], 3, h, wallC); seg(q[0], q[1], 0, q[2], '#a86c3b'); if (q[3] < h) seg(q[0], q[1], q[3], h, wallC); u = q[1]; } seg(u, L, 0, 3, '#a86c3b'); seg(u, L, 3, h, wallC); };
  const H = o.holes || {}; inWall([W, D], [-W, D], H.front || []); inWall([-W, -D], [W, -D], H.back || []); inWall([-W, D], [-W, -D], H.left || []); inWall([W, -D], [W, D], H.right || []);
  for (let x = -W + 3; x < W; x += 5) b.bar(I, [x, hAt(-D) - 0.34, -D], [x, hAt(D) - 0.34, D], 0.5, 0.6, { color: '#7a4c28' });
  // bar with stools and shelves
  const bx = o.barX ?? W - 2.6; b.box(I, 1.8, 3.4, D * 1.1, bx, 1.7, 0, { color: '#7d4524' }); b.box(I, 2.3, 0.16, D * 1.1 + 0.6, bx - 0.1, 3.5, 0, { color: '#e0b27a' }); for (let i = 0; i < 4; i++) { const z = -D * 0.42 + i * D * 0.28; b.rod(I, [bx - 2, 0, z], [bx - 2, 2.3, z], 0.08, { color: '#2a211b', seg: 6 }); b.rod(I, [bx - 2, 2.3, z], [bx - 2, 2.5, z], 0.6, { color: '#b5442c', seg: 12 }); }
  // sofas round a low table
  const sofa = (x, z, ry) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), c = (k) => ({ m, color: k, plain: 1 }); b.box(I, 6, 1.3, 2.7, 0, 0.9, 0, c('#35566b')); b.box(I, 6, 1.7, 0.7, 0, 2.1, -1.1, c('#2d4a5c')); for (const e of [-1, 1]) { b.box(I, 0.7, 1.9, 2.7, e * 3.1, 1.2, 0, c('#2d4a5c')); b.box(I, 1.3, 1.1, 0.4, e * 2, 2.0, -0.6, { m, plain: 1, color: e > 0 ? '#c9542f' : '#e9c46a' }); } };
  const sx = o.sofaX ?? -W * 0.45; sofa(sx, -D * 0.45, 0); if (d > 16) sofa(sx, D * 0.5, Math.PI); b.box(I, 3.4, 0.2, 1.8, sx, 1.4, 0, { color: '#d9a566' }); for (const [a, e] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box(I, 0.15, 1.3, 0.15, sx + a * 1.5, 0.7, e * 0.7, { color: '#5b3a20' });
  // fireplace on the left wall
  if (o.fire !== false) { b.box(I, 1.6, h - 0.2, 5.4, -W + 0.8, h / 2, 0, { color: '#a59b8d', plain: 1 }); b.box(I, 0.3, 2.6, 3.2, -W + 1.62, 1.9, 0, { color: '#20140d', plain: 1 }); b.box('glow', 0.1, 1.5, 2.2, -W + 1.82, 1.4, 0, { color: '#ff8a2a' }); b.box('glow', 0.1, 0.7, 1.3, -W + 1.9, 1.1, 0, { color: '#ffd27a' }); b.box(I, 2, 0.35, 6, -W + 1, 4.2, 0, { color: '#6b3f20' }); }
  // pendant lamps
  const n = Math.max(2, Math.round(w / 9)); for (let i = 0; i < n; i++) { const x = -W + (i + 0.5) * 2 * W / n; b.rod(I, [x, hAt(0), 0], [x, h - 1.7, 0], 0.03, { color: '#2a211b', seg: 5 }); b.add('glow', new THREE.SphereGeometry(0.42, 12, 8), new THREE.Matrix4().makeTranslation(x, h - 1.9, 0), '#ffe7b8'); }
  // paddles on pegs along the back
  if (!o.noPegs) for (let i = 0; i < 7; i++) { const x = sx - 4 + i * 1.35, c = ['#1e1e20', '#2f62a8', '#c0392b', '#1e1e20', '#2c7a57', '#d9822b', '#1e1e20'][i]; const g = new THREE.CylinderGeometry(0.4, 0.4, 0.07, 14).rotateX(Math.PI / 2); b.add(I, g, new THREE.Matrix4().makeTranslation(x, 6.1, -D + 0.1), c); b.box(I, 0.12, 0.5, 0.07, x, 5.5, -D + 0.1, { color: '#e7ddc9' }); }
}
const holes = (ops, L) => ops.map(o => [L - (o.u + o.w / 2) - 0.3, L - (o.u - o.w / 2) - 0.3, o.t === 'door' ? 0 : o.y ?? 3, (o.t === 'door' ? 0 : o.y ?? 3) + o.h]);

/* Shingled hut with a gable roof, ridge along x. sides: front +z, back -z, right +x, left -x */
export function createCottage(o = {}) {
  o = { w: 32, d: 20, wallH: 9, pitch: 0.72, color: '#a8754c', roof: '#5d5a58', trim: '#efe9da', door: '#2f5140', front: [], back: [], left: [], right: [], eave: 1.7, rake: 1.4, chimney: 'left', porch: true, sign: 'PADDLE HUT', base: 1.2, cupola: false, ...o };
  const b = new Batch(), G = new THREE.Group(), halos = [], { w, d, wallH: H, pitch } = o, X = w / 2, D = d / 2, st = { mat: 'shingle', color: o.color, door: o.door, trim: o.trim };
  wall(b, [-X, D], [X, D], H, o.front, st); wall(b, [X, -D], [-X, -D], H, o.back, st); wall(b, [X, D], [X, -D], H, o.right, st); wall(b, [-X, -D], [-X, D], H, o.left, st);
  for (const [a, e] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.box('solid', 0.55, H, 0.12, a * (X - 0.02), H / 2, e * (D + 0.29), { color: o.trim }); b.box('solid', 0.12, H, 0.55, a * (X + 0.29), H / 2, e * (D - 0.02), { color: o.trim }); }
  if (o.base > 0) { b.box('stone', w + 0.9, o.base + 0.6, 0.9, 0, -(o.base + 0.6) / 2, D - 0.1, { uvw: 1, color: '#c4bdb0' }); b.box('stone', w + 0.9, o.base + 0.6, 0.9, 0, -(o.base + 0.6) / 2, -D + 0.1, { uvw: 1, color: '#c4bdb0' }); for (const e of [-1, 1]) b.box('stone', 0.9, o.base + 0.6, d, e * (X - 0.1), -(o.base + 0.6) / 2, 0, { uvw: 1, color: '#c4bdb0' }); }
  const Hr = H + D * pitch, a = Math.atan(pitch), run = D + o.eave, L = run / Math.cos(a);
  for (const e of [-1, 1]) {
    const x = e * (X + 0.25); b.poly('shingle', e > 0 ? [[x, H, D + 0.25], [x, H, -D - 0.25], [x, Hr + 0.18, 0]] : [[x, H, -D - 0.25], [x, H, D + 0.25], [x, Hr + 0.18, 0]], { color: o.color });
    b.poly('interior', e > 0 ? [[x - 0.6, H, -D], [x - 0.6, H, D], [x - 0.6, Hr, 0]] : [[x + 0.6, H, D], [x + 0.6, H, -D], [x + 0.6, Hr, 0]], { color: '#6b4526' });
    roofSlab(b, w + 2 * o.rake, L, new THREE.Vector3(0, Hr - run / 2 * pitch + 0.22, e * run / 2), e * a, { color: o.roof, trim: o.trim, snow: 0.62, seed: 5 + e });
    icicles(b, -X - 1, X + 1, H - o.eave * pitch + 0.02, e * (D + o.eave + 0.1), Math.round(w * 1.1), 20 + e);
    // round louvre in each gable, unless the chimney is there
    if (!(o.chimney === (e > 0 ? 'right' : 'left'))) { const y = H + D * pitch * 0.5; b.rod('solid', [x, y, 0], [x + e * 0.14, y, 0], 1.05, { color: o.trim, seg: 24 }); b.rod('solid', [x + e * 0.1, y, 0], [x + e * 0.18, y, 0], 0.8, { color: '#2a3530', seg: 24 }); for (let i = -2; i <= 2; i++) b.box('solid', 0.08, 0.1, 1.5 * Math.sqrt(1 - i * i * 0.13), x + e * 0.2, y + i * 0.28, 0, { color: o.trim }); }
  }
  b.box('snow', w + 2 * o.rake - 0.4, 0.35, 1.1, 0, Hr + 0.86, 0, { color: '#eef3fa' });
  let smoke;
  if (o.chimney === 'left' || o.chimney === 'right') { const s = o.chimney === 'left' ? -1 : 1; const m = new Batch(); chimney(b, s * (X + 1.35), 0, 2.4, 3.2, -o.base - 0.4, Hr + 3.4, 0); b.box('stone', 2.3, 7.4, 5.8, s * (X + 1.35), 3.7 - o.base, 0, { uvw: 1, color: '#c9c2b6' }); for (let i = 0; i < 4; i++) b.box('stone', 2.28, 0.55, 5.2 - i * 0.5, s * (X + 1.35), 7.6 - o.base + i * 0.5, 0, { uvw: 1, color: '#c9c2b6' }); smoke = new THREE.Vector3(s * (X + 1.35), Hr + 5, 0); }
  if (o.chimney === 'ridge') { const x = o.chimneyX ?? -X * 0.45; chimney(b, x, 1.6, 3, 2.6, H, Hr + 3.6); smoke = new THREE.Vector3(x, Hr + 5.2, 1.6); }
  if (o.cupola) { const y = Hr + 0.3, x = o.cupolaX ?? X * 0.3; b.box('solid', 4, 1.6, 4, x, y + 0.4, 0, { color: o.trim }); for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box('solid', 0.4, 2.6, 0.4, x + p * 1.6, y + 2.4, q * 1.6, { color: o.trim }); b.box('glow', 2.9, 2.3, 2.9, x, y + 2.4, 0, { color: '#e9a24e' }); for (const e of [-1, 1]) { b.box('solid', 0.08, 2.4, 3.1, x + e * 1.5, y + 2.4, 0, { color: o.trim, skip: [] , }); }
    b.box('solid', 4.5, 0.35, 4.5, x, y + 3.8, 0, { color: o.trim }); const g = new THREE.ConeGeometry(3.35, 2.4, 4, 1).rotateY(Math.PI / 4); b.add('metal', g, new THREE.Matrix4().makeTranslation(x, y + 5.1, 0), '#4c5b57'); const g2 = new THREE.ConeGeometry(2.7, 1.95, 4, 1).rotateY(Math.PI / 4); b.add('snow', g2, new THREE.Matrix4().makeTranslation(x, y + 5.55, 0), '#eef3fa');
    // weathervane: a paddle and ball
    b.rod('metal', [x, y + 6, 0], [x, y + 9.2, 0], 0.06, { color: '#22282a' }); b.bar('metal', [x - 1.5, y + 8.2, 0], [x + 1.5, y + 8.2, 0], 0.06, 0.06, { color: '#22282a' }); b.add('metal', new THREE.CylinderGeometry(0.55, 0.55, 0.07, 20).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(x - 1.5, y + 8.2, 0), '#b8893c'); b.add('metal', new THREE.SphereGeometry(0.2, 10, 8), new THREE.Matrix4().makeTranslation(x + 1.6, y + 8.2, 0), '#b8893c'); }
  if (o.porch) { // shed roofed porch on the front
    const pd = 7, y1 = H - 0.4, y0 = y1 - 1.6, an = Math.atan(1.6 / pd), l = pd / Math.cos(an) + 0.9; roofSlab(b, w * 0.72, l, new THREE.Vector3(0, (y0 + y1) / 2 + 0.2, D + pd / 2 + 0.4), an, { color: o.roof, trim: o.trim, snow: 0.55, seed: 11 });
    for (const t of [-1, -0.34, 0.34, 1]) { const x = t * (w * 0.36 - 0.7); b.box('solid', 0.55, y0, 0.55, x, y0 / 2, D + pd - 0.3, { color: o.trim }); b.box('solid', 0.8, 0.3, 0.8, x, 0.15, D + pd - 0.3, { color: o.trim }); for (const e of [-1, 1]) b.bar('solid', [x, y0 - 1.5, D + pd - 0.3], [x + e * 1.2, y0 - 0.25, D + pd - 0.3], 0.2, 0.2, { color: o.trim }); }
    b.box('solid', w * 0.72, 0.5, 0.4, 0, y0 - 0.1, D + pd - 0.3, { color: o.trim }); b.box('wood', w * 0.72, 0.3, pd + 0.2, 0, -0.15, D + pd / 2, { color: '#8a7762' }); b.box('stone', w * 0.72, o.base + 0.4, pd - 0.2, 0, -0.3 - (o.base + 0.4) / 2, D + pd / 2 - 0.2, { uvw: 1, color: '#c4bdb0' });
    icicles(b, -w * 0.35, w * 0.35, y0 - 0.15, D + pd + 0.92, 22, 31);
  }
  for (const [side, ops] of Object.entries({ front: o.front, back: o.back, left: o.left, right: o.right })) for (const q of ops) if (q.t === 'door') for (const e of [-1, 1]) { const L0 = side === 'front' || side === 'back' ? w : d, u = q.u + e * (q.w / 2 + 1.3); if (side === 'front') lantern(b, -L0 / 2 + u, 6.6, D + 0.3, [0, 1], halos); if (side === 'back') lantern(b, L0 / 2 - u, 6.6, -D - 0.3, [0, -1], halos); if (side === 'right') lantern(b, X + 0.3, 6.6, L0 / 2 - u, [1, 0], halos); if (side === 'left') lantern(b, -X - 0.3, 6.6, -L0 / 2 + u, [-1, 0], halos); }
  furnish(b, w - 0.6, d - 0.6, H, { holes: { front: holes(o.front, w), back: holes(o.back, w), left: holes(o.left, d), right: holes(o.right, d) }, fire: o.chimney === 'left', ...(o.inside || {}) });
  G.add(meshes(b.geometries()));
  if (o.sign) for (const s of [].concat(o.signAt || 'front')) { const t = textPlate(o.sign, { w: 1024, h: 180, font: '700 128px "Barlow Condensed", "Arial Narrow", sans-serif' }), p = new THREE.Mesh(new THREE.BoxGeometry(8, 1.4, 0.14), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.16 })); if (s === 'front') p.position.set(0, o.porch ? H - 2.0 - 0.75 : H - 0.95, o.porch ? D + 6.95 : D + 0.4); if (s === 'right') { p.position.set(X + 0.5, H + 0.55, 0); p.rotation.y = Math.PI / 2; } if (s === 'left') { p.position.set(-X - 0.5, H + 0.55, 0); p.rotation.y = -Math.PI / 2; } p.castShadow = true; G.add(p); }
  return { group: G, halos, smoke, half: [X + 0.3, D + 0.3], ridge: Hr };
}

/* Timber and glass hut: single slope roof, tall glass wall to the courts (+z) */
export function createPavilion(o = {}) {
  o = { w: 36, d: 18, hi: 13, lo: 9.4, over: 5.5, base: 1.2, ...o };
  const b = new Batch(), G = new THREE.Group(), halos = [], X = o.w / 2, D = o.d / 2, k = { color: '#1b1f1e' }, cedar = '#b3713f', at = (z) => o.lo + (o.hi - o.lo) * (z + D) / o.d;
  const boards = (x0, z0, x1, z1, y0, top) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.62); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, h = top(z) - y0; b.box('wood', Math.abs(x1 - x0) > 0.1 ? L / n - 0.05 : 0.3, h, Math.abs(z1 - z0) > 0.1 ? L / n - 0.05 : 0.3, x, y0 + h / 2, z, { color: cedar }); } b.bar('solid', [x0, y0 + 0.1, z0], [x1, y0 + 0.1, z1], 0.2, 0.2, k); };
  boards(-X, -D, X, -D, 0, () => o.lo); b.box('solid', o.w, o.lo, 0.1, 0, o.lo / 2, -D, { color: '#3a2c20' });
  for (const s of [-1, 1]) { boards(s * X, -D, s * X, D * 0.05, 0, at); b.bar('solid', [s * X, 0, -D * 0.02], [s * X, at(-D * 0.02), -D * 0.02], 0.3, 0.3, k); // side glass towards the front
    const gz = [D * 0.05, D]; b.poly('glass', s > 0 ? [[X, 0.2, gz[1]], [X, 0.2, gz[0]], [X, at(gz[0]), gz[0]], [X, at(gz[1]), gz[1]]] : [[-X, 0.2, gz[0]], [-X, 0.2, gz[1]], [-X, at(gz[1]), gz[1]], [-X, at(gz[0]), gz[0]]]); for (const z of [D * 0.05, D * 0.52]) b.box('metal', 0.25, at(z), 0.25, s * X, at(z) / 2, z, k); b.box('metal', 0.2, 0.2, D * 0.95, s * X, 8.2, D * 0.52, k); b.box('metal', 0.25, 0.25, D * 0.95, s * X, 0.12, D * 0.52, k); }
  const n = 8; for (let i = 0; i <= n; i++) { const x = -X + i * o.w / n; b.box('metal', i % 2 ? 0.18 : 0.32, o.hi, 0.32, x, o.hi / 2, D, k); } b.box('metal', o.w, 0.25, 0.3, 0, 8.2, D, k); b.box('metal', o.w, 0.28, 0.32, 0, 0.14, D, k); b.box('metal', o.w, 0.3, 0.32, 0, o.hi - 0.15, D, k);
  b.box('glass', o.w, o.hi, 0.02, 0, o.hi / 2, D, { skip: ['+x', '-x', '+y', '-y', '-z'] }); for (const e of [-1, 1]) b.box('metal', 0.1, 2.2, 0.16, e * 0.45, 3.8, D + 0.26, { color: '#c9b27c' });
  // roof with cedar soffit
  const pitch = (o.hi - o.lo) / o.d, a = Math.atan(pitch), z0 = -D - 2, z1 = D + o.over, l = (z1 - z0) / Math.cos(a), zc = (z0 + z1) / 2, yc = o.lo + pitch * (zc + D), m = new THREE.Matrix4().compose(new THREE.Vector3(0, yc + 0.45, zc), new THREE.Quaternion().setFromEuler(new THREE.Euler(-a, 0, 0)), new THREE.Vector3(1, 1, 1)), RW = o.w + 5;
  b.box('metal', RW, 0.5, l, 0, 0.1, 0, { m, color: '#30383a' }); for (let x = -RW / 2 + 0.7; x < RW / 2; x += 1.4) b.box('metal', 0.09, 0.16, l - 0.05, x, 0.42, 0, { m, color: '#30383a' }); for (let x = -RW / 2 + 0.3; x < RW / 2; x += 0.6) b.box('wood', 0.56, 0.08, l - 0.3, x, -0.2, 0, { m, color: '#c07d48' });
  snowSlab(b, RW - 1.2, l - 1.4, 0.42, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.36, -0.2)), 14);
  for (let i = 0; i < 7; i++) { const x = -X + 2 + i * (o.w - 4) / 6; b.rod('glow', [x, o.hi + pitch * 2.6 + 0.2, D + 2.6], [x, o.hi + pitch * 2.6 + 0.12, D + 2.6], 0.26, { color: '#fff0cf', seg: 14 }); halos.push(new THREE.Vector3(x, o.hi + pitch * 2.6 - 0.1, D + 2.6)); }
  for (const x of [-X - 1.2, X + 1.2]) b.box('metal', 0.4, o.hi + pitch * 4.5, 0.4, x, (o.hi + pitch * 4.5) / 2, D + 4.5, k);
  if (o.base > 0) b.box('stone', o.w + 0.6, o.base + 0.6, o.d + 0.6, 0, -(o.base + 0.6) / 2 - 0.02, 0, { uvw: 1, color: '#b5afa5' });
  furnish(b, o.w - 0.6, o.d - 0.6, o.lo - 0.1, { holes: { front: [[0, o.w - 1.2, 0, 30]], left: [[0, D * 0.95 - 0.6, 0, 30]], right: [[D * 1.05 - 0.6, o.d - 1.2, 0, 30]] }, fire: false, sofaX: -6, barX: X - 4, wall: '#cf9358', top: (z) => at(z) - 0.1 });
  // black stove with its flue
  b.rod('solid', [3, 0.4, -2], [3, 3.6, -2], 1.1, { color: '#17191a', seg: 20 }); b.rod('solid', [3, 3.6, -2], [3, 17, -2], 0.36, { color: '#17191a', seg: 14 }); b.box('glow', 1.1, 1.0, 0.3, 3, 1.9, -1.02, { color: '#ff9a35' }); b.rod('metal', [3, 16.6, -2], [3, 16.8, -2], 0.7, { color: '#17191a', seg: 14 });
  G.add(meshes(b.geometries())); return { group: G, halos, smoke: new THREE.Vector3(3, 17.2, -2), half: [X + 0.3, D + 0.3], ridge: o.hi + 2 };
}

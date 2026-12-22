// Deck furniture, railings, firepit and the small things people leave round a court.
import * as THREE from 'three';
import { Batch, meshes, materials, boardDeckMaterial, DECK_H } from './kit.js';
import { rng } from './textures.js';
import { snowSlab } from './hut.js';

const T = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);

export function adirondack(b, x, y, z, ry, color = '#2f5a49') {
  const m = T(x, y, z, ry), c = { m, color, flat: 1 };
  for (const e of [-1, 1]) { b.bar('solid', [e * 0.95, 0.95, 1.3], [e * 0.95, 0.35, -1.5], 0.13, 0.42, c); b.box('solid', 0.13, 1.75, 0.4, e * 1.05, 0.88, 1.15, c); b.box('solid', 0.5, 0.1, 2.5, e * 1.2, 1.8, 0.15, c); b.bar('solid', [e * 1.05, 0, -0.75], [e * 1.05, 1.8, -0.95], 0.13, 0.32, c); }
  for (let i = 0; i < 6; i++) { const t = i / 5; b.box('solid', 1.85, 0.09, 0.4, 0, 1.18 - t * 0.5, 1.2 - t * 2.1, { ...c, rx: 0.22 }); }
  for (let i = -2; i <= 2; i++) { const h = 3.1 - Math.abs(i) * 0.17; b.bar('solid', [i * 0.37, 0.62, -0.92], [i * 0.42, 0.62 + h * 0.93, -0.92 - h * 0.36], 0.33, 0.09, c); }
  b.box('solid', 1.9, 0.3, 0.1, 0, 2.2, -1.62, { ...c, rx: -0.36 });
}
export function firepit(b, x, y, z, r = 2.6) {
  const n = 18, c = '#c4bcae'; b.rod('stone', [x, y, z], [x, y + 0.12, z], r + 3.2, { seg: 40, color: '#8f8d88', open: true }); b.poly('stone', Array.from({ length: 40 }, (_, i) => [x + Math.sin(i / 40 * Math.PI * 2) * (r + 3.2), y + 0.12, z + Math.cos(i / 40 * Math.PI * 2) * (r + 3.2)]), { color: '#a9a69e', uv: (p) => [p[0] * 0.6, p[2] * 0.6] });
  b.add('solid', new THREE.CylinderGeometry(r + 0.2, r + 0.2, 1.4, 32, 1, true), T(x, y + 0.78, z), '#4d4a45'); b.add('solid', new THREE.CylinderGeometry(r - 0.2, r - 0.2, 1.4, 32, 1, true).scale(-1, 1, 1), T(x, y + 0.78, z), '#1c1714');
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5) / n * Math.PI * 2; b.box('stone', 0.86 * r / 2.6, 0.44, 0.72, x + Math.sin(a) * r, y + 0.34 + j * 0.46, z + Math.cos(a) * r, { ry: a, color: j % 2 ? '#c0b7a8' : c }); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; b.box('stone', 1.26 * r / 2.6, 0.22, 1.0, x + Math.sin(a) * r, y + 1.6, z + Math.cos(a) * r, { ry: a, color: '#aaa59b' }); }
  b.add('solid', new THREE.CylinderGeometry(r - 0.42, r - 0.42, 0.1, 24), T(x, y + 1.0, z), '#1a1512'); const q = rng(4);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; b.rod('solid', [x + Math.cos(a) * 1.35, y + 1.1, z + Math.sin(a) * 1.35], [x - Math.cos(a) * 0.1, y + 2.0, z - Math.sin(a) * 0.1], 0.16, { seg: 8, color: q() > 0.5 ? '#3a281d' : '#241a14' }); }
  for (let i = 0; i < 16; i++) { const a = q() * 6.3, d = q() * 1.5; b.box('glow', 0.3, 0.16, 0.3, x + Math.cos(a) * d, y + 1.08, z + Math.sin(a) * d, { ry: a, color: ['#a32c06', '#6e1602', '#c4560f'][i % 3] }); }
}
export function bench(b, x, y, z, ry, len = 6, back = true) { const m = T(x, y, z, ry), c = { m, color: '#a97b50' }, k = { m, color: '#1f2624' }; for (const o of [-0.42, 0, 0.42]) b.box('wood', len, 0.12, 0.36, 0, 1.5, o, c); if (back) for (const o of [2.15, 2.65]) b.box('wood', len, 0.36, 0.1, 0, o, -0.72 - (o - 2.15) * 0.25, { ...c, rx: -0.2 }); for (const e of [-1, 1]) { b.box('metal', 0.12, 1.45, 0.12, e * (len / 2 - 0.5), 0.72, 0.4, k); b.bar('metal', [e * (len / 2 - 0.5), 0, -0.45], [e * (len / 2 - 0.5), back ? 2.9 : 1.45, back ? -0.95 : -0.45], 0.12, 0.12, k); b.box('metal', 0.12, 0.1, 1.1, e * (len / 2 - 0.5), 1.4, 0, k); } }
export function highTable(b, x, y, z) { b.rod('metal', [x, y, z], [x, y + 3.4, z], 0.12, { color: '#1f2624' }); b.rod('metal', [x, y, z], [x, y + 0.08, z], 0.95, { color: '#1f2624', seg: 20 }); b.rod('wood', [x, y + 3.4, z], [x, y + 3.55, z], 1.35, { color: '#a97b50', seg: 24 }); }
export function planter(b, x, y, z, s = 1) { b.box('wood', 2.2 * s, 1.9 * s, 2.2 * s, x, y + 0.95 * s, z, { color: '#6d4a32' }); b.box('metal', 2.3 * s, 0.12, 2.3 * s, x, y + 1.9 * s, z, { color: '#1f2624' }); }
export function shovel(b, x, y, z, ry, lean = 0.2) { const m = T(x, y, z, ry).multiply(new THREE.Matrix4().makeRotationX(-lean)); b.rod('wood', [0, 0.9, 0], [0, 4.7, 0], 0.055, { m, color: '#c9a36a' }); b.box('metal', 1.6, 1.25, 0.06, 0, 0.62, 0.05, { m, color: '#2563a8', rx: 0.12 }); b.box('metal', 0.5, 0.08, 0.1, 0, 4.72, 0, { m, color: '#222222' }); }
// paddle: 18 in long, slim flat body, solid closed neck, holes right through (repo section 1)
let PG; function paddleGeo() {
  if (PG) return PG; const s = new THREE.Shape(), W = 0.40, top = 1.02; s.moveTo(-0.07, 0.36); s.bezierCurveTo(-0.13, 0.46, -W, 0.5, -W, 0.74); s.bezierCurveTo(-W, 0.95, -0.24, top, 0, top); s.bezierCurveTo(0.24, top, W, 0.95, W, 0.74); s.bezierCurveTo(W, 0.5, 0.13, 0.46, 0.07, 0.36); s.lineTo(-0.07, 0.36);
  for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) { const x = i * 0.088 + (j % 2) * 0.044, y = 0.6 + j * 0.082; if (Math.hypot(x / 0.31, (y - 0.77) / 0.23) > 1) continue; const h = new THREE.Path(); h.absellipse(x, y, 0.02, 0.02, 0, Math.PI * 2, true, 0); s.holes.push(h); }
  const body = new THREE.ExtrudeGeometry(s, { depth: 0.062, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.031); return PG = { body, grip: new THREE.CylinderGeometry(0.056, 0.062, 0.44, 10).translate(0, 0.2, 0) };
}
export function paddle(b, m, color) { const g = paddleGeo(); b.add('solid', g.body.toNonIndexed ? (g.body.index ? g.body.toNonIndexed() : g.body) : g.body, m.clone().scale(new THREE.Vector3(1.47, 1.47, 1.0)), color); b.add('solid', g.grip, m.clone().scale(new THREE.Vector3(1.3, 1.47, 1.3)), '#e9e6dd'); }
// the same paddle as loose parts, handle end at the origin, for a player's hand
export function paddleParts(color, grip = '#e9e6dd') { const g = paddleGeo(); return [[g.body, color, new THREE.Matrix4().makeScale(1.47, 1.47, 1)], [g.grip, grip, new THREE.Matrix4().makeScale(1.3, 1.47, 1.3)]]; }
export function ball(b, x, y, z) { b.add('solid', new THREE.SphereGeometry(1.25 / 12, 16, 12), T(x, y + 1.25 / 12, z), '#d8f03a'); }

// railing between points, black posts with thin cables
export function railing(b, pts, y, { h = 3.3, color = '#1d2422', top = '#8d6a4a', cables = 7 } = {}) {
  for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 6)); for (let k = 0; k <= n; k++) { if (k === n && i < pts.length - 2) continue; const t = k / n; b.box('metal', 0.22, h, 0.22, x0 + (x1 - x0) * t, y + h / 2, z0 + (z1 - z0) * t, { color }); } b.bar('wood', [x0, y + h + 0.05, z0], [x1, y + h + 0.05, z1], 0.5, 0.14, { color: top }); for (let c = 1; c <= cables; c++) b.bar('metal', [x0, y + h * c / (cables + 1), z0], [x1, y + h * c / (cables + 1), z1], 0.03, 0.03, { color: '#7c8583', skip: [] }); }
}
export function steps(b, x, z, ry, w, y, { n = 6, rails = true } = {}) { // descends along local +z from height y to grade
  const m = T(x, 0, z, ry), r = y / n, d = 1.05; for (let i = 0; i < n - 1; i++) { const h = y - r * (i + 1); b.box('wood', w, 0.16, d + 0.06, 0, h - 0.08, d * (i + 0.5), { m, color: '#8a7762' }); b.box('solid', w - 0.1, h - 0.16, 0.08, 0, (h - 0.16) / 2, d * (i + 1) - 0.1, { m, color: '#4b3d31' }); }
  const L = d * (n - 1); for (const e of rails ? [-1, 1] : []) { const X = e * (w / 2 + 0.1); b.box('metal', 0.2, 3.3, 0.2, X, 1.65, L, { m, color: '#1d2422' }); b.box('metal', 0.2, 3.3, 0.2, X, y + 1.65, 0.05, { m, color: '#1d2422' }); b.bar('wood', [X, y + 3.35, 0], [X, 3.35, L + 0.15], 0.3, 0.14, { m, color: '#8d6a4a' }); for (const k of [0.8, 1.6, 2.4]) b.bar('metal', [X, y + k, 0], [X, k, L], 0.04, 0.04, { m, color: '#7c8583' }); b.bar('solid', [X, y - 0.5, 0], [X, -0.1, L - 0.2], 0.12, 1, { m, color: '#5d4c3d' }); }
}
/* raised decking: list of rectangles [x0,z0,x1,z1]. Returns mesh group */
export function decking(rects, y, { dir = 1, color = '#8a7762', frost = 0.8, open = [] } = {}) {
  const G = new THREE.Group(), b = new Batch(), f = new Batch(), mat = boardDeckMaterial(color, dir, frost);
  for (const [x0, z0, x1, z1] of rects) { b.box('solid', x1 - x0, 0.12, z1 - z0, (x0 + x1) / 2, y - 0.06, (z0 + z1) / 2, { skip: ['-y'] });
    const h = y - 0.12; for (const [a, c, w, d] of [[(x0 + x1) / 2, z1 - 0.1, x1 - x0, 0.12], [(x0 + x1) / 2, z0 + 0.1, x1 - x0, 0.12], [x0 + 0.1, (z0 + z1) / 2, 0.12, z1 - z0], [x1 - 0.1, (z0 + z1) / 2, 0.12, z1 - z0]]) { f.box('wood', w, 0.8, d, a, y - 0.5, c, { color: '#6d5643', flat: 1 }); f.box('solid', w === 0.12 ? 0.05 : w - 0.1, h - 0.7, d === 0.12 ? 0.05 : d - 0.1, a, (h - 0.7) / 2, c, { color: '#2b2621' }); }
    }
  const g = b.geometries().solid, m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; G.add(m, meshes(f.geometries())); return G;
}
// swag of bulbs between points
export function stringLights(b, a, c, sag, halos, n = 14) { const p = (t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; let q = p(0); for (let i = 1; i <= n; i++) { const r = p(i / n); b.bar('metal', q, r, 0.035, 0.035, { color: '#161918' }); if (i < n) { b.add('glow', new THREE.SphereGeometry(0.13, 8, 6), T(r[0], r[1] - 0.22, r[2]), '#ffdf9e'); halos.push(new THREE.Vector3(r[0], r[1] - 0.22, r[2])); } q = r; } }
export function pole(b, x, y, z, h) { b.rod('metal', [x, y, z], [x, y + h, z], 0.14, { color: '#1b211f', seg: 10 }); }
export function woodpile(b, x, y, z, ry, len = 6, rows = 5) { const m = T(x, y, z, ry), r = rng(9); for (let j = 0; j < rows; j++) for (let i = 0; i < len / 0.62; i++) b.rod('solid', [-len / 2 + 0.3 + i * 0.62 + (j % 2) * 0.3, 0.3 + j * 0.54, -0.8], [-len / 2 + 0.3 + i * 0.62 + (j % 2) * 0.3, 0.3 + j * 0.54, 0.8], 0.27 + r() * 0.04, { m, seg: 7, color: ['#8d6b4a', '#a07a53', '#7b5b3f'][Math.floor(r() * 3)] }); for (const e of [-1, 1]) b.box('metal', 0.12, rows * 0.6 + 0.3, 1.7, e * (len / 2 + 0.2), rows * 0.3, 0, { m, color: '#1f2624' }); snowSlab(b, len + 0.4, 1.9, 0.35, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, rows * 0.56 + 0.12, 0)), 6, 0.6); }
export function bollard(b, x, y, z, halos) { b.box('metal', 0.3, 2.6, 0.3, x, y + 1.3, z, { color: '#1b211f' }); b.box('glow', 0.32, 0.35, 0.32, x, y + 2.35, z, { color: '#ffd896' }); halos.push(new THREE.Vector3(x, y + 2.35, z)); }
export function bleacher(b, x, y, z, ry, len = 14, rows = 3) { const m = T(x, y, z, ry); for (let i = 0; i < rows; i++) { b.box('metal', len, 0.12, 0.85, 0, 1.4 + i * 0.75, -i * 2, { m, color: '#aab1af' }); b.box('metal', len, 0.1, 0.8, 0, 0.6 + i * 0.75, -i * 2 - 0.95, { m, color: '#8d9593' }); for (let k = 0; k < 4; k++) b.box('metal', 0.12, 1.4 + i * 0.75, 0.12, -len / 2 + 0.6 + k * (len - 1.2) / 3, (1.4 + i * 0.75) / 2, -i * 2, { m, color: '#4b5452' }); } }
export function sign(b, x, y, z) { }

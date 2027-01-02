// Parts that any real club can use: evergreens without snow, open water, docks and boats, cars, terrace furniture, pavers, stairs on
// sloping ground, gambrel and hipped roofs, and windows set on a wall. A club's own file holds its plan and calls these. One unit is one foot.
import * as THREE from 'three';
import { Batch, lit, U, materials } from './kit.js';
import { rng, bough } from './textures.js';
import { spruceGeo, bareKit } from './nature.js';
import { NOISE, edge, warp, createLeafyTrees } from './summer.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), at = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
export const NOSIDES = ['-y', '+x', '-x', '+z', '-z']; // for flat paint: only the top of a box

/* ------------------------------------------------------------ on the ground */
export const flat = (b, k, poly, y, color) => { const A = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); b.poly(k, (A > 0 ? [...poly].reverse() : poly).map(p => [p[0], y, p[1]]), { color }); };
// any outline, bent ones too, as one flat sheet
export function sheet(poly, y, material) { const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], -p[1])))).rotateX(-Math.PI / 2).translate(0, y, 0); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3)); const m = new THREE.Mesh(g, material); m.receiveShadow = true; return m; }
// land that meets the water in these outlines at height y: a bank outside them, a bed inside
export const shored = (hf, waters, y) => (x, z) => { let h = hf(x, z), d = 1e9; for (const w of waters) d = Math.min(d, edge(w, x, z)); return d < 0 ? Math.min(h, y - Math.min(7, -d * 0.3)) : Math.min(Math.max(h, y + Math.min(d, 14) * 0.09), y + d * 0.5); };
// for createLand's `snap`: pulls the nearest corners of its grid on to the shore, so that the water's edge is not a sawtooth
export const shoreline = (waters) => (x, z, res) => { const c = (q) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; warp(m) < Math.abs(q) ? a = m : b = m; } return (110 + 2960 * a * a * a) * 2 / res; }, w = Math.max(c(x), c(z)) * 0.62; let d = 1e9, p; for (const W of waters) for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [ax, az] = W[j], dx = W[i][0] - ax, dz = W[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), q = [ax + dx * t, az + dz * t], e = Math.hypot(x - q[0], z - q[1]); if (e < d) { d = e; p = q; } } return d < w ? p : [x, z]; };
// the height of the land as it is drawn, between the corners of its grid: for paint and wheels that must touch it
export function drawn(hf, res = 250, [wx, wz] = [warp, warp]) {
  const line = (w) => Array.from({ length: res + 1 }, (_, i) => w(i / res * 2 - 1)), X = line(wx), Z = line(wz), Y = new Map(), h = (i, j) => { const k = i * 4096 + j; let v = Y.get(k); if (v === undefined) Y.set(k, v = hf(X[i], Z[j])); return v; }, cell = (q, X) => { let a = 0, b = res; while (b - a > 1) { const m = (a + b) >> 1; X[m] <= q ? a = m : b = m; } return a; };
  return (x, z) => { const i = cell(x, X), j = cell(z, Z), u = (x - X[i]) / (X[i + 1] - X[i]), v = (z - Z[j]) / (Z[j + 1] - Z[j]), a = h(i, j), b = h(i, j + 1), c = h(i + 1, j + 1), d = h(i + 1, j); return u + v < 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v); };
}
// a ruler of its own for a part of a club that stands at another angle: x, z where it starts, yaw as rotation.y. Build on it as on a site (stairs, ramp, rails:
// b, walls, floors, ramps, warmPts), with `hf` for the ground, then call done() to put everything in its place
export function frame(s, x, z, yaw) {
  const c = Math.cos(yaw), n = Math.sin(yaw), f = { x, z, c, s: n }, m = at(x, 0, z, yaw), out = (u, v) => [x + u * c + v * n, z - u * n + v * c], p = { m, yaw, out, b: new Batch(), walls: [], floors: [], ramps: [], warmPts: [], hf: (u, v) => s.hf(...out(u, v)) };
  p.in = (X, Z) => [(X - x) * c - (Z - z) * n, (X - x) * n + (Z - z) * c];
  p.done = () => { s.b.append(p.b, m); for (const w of p.walls) s.walls.push([...out(w[0], w[1]), ...out(w[2], w[3]), w[4], w[5]]); for (const q of p.floors) s.floors.push([q[0], q[1], q[2], q[3], q[4], f, q[6]]); for (const r of p.ramps) s.ramps.push([r[0], r[1], r[2], r[3], r[4], r[5], r[6], f]); for (const q of p.warmPts) s.warmPts.push(q.clone().applyMatrix4(m)); }; return p;
}
// a slab from (x0, z0) to (x1, z1) that runs along `axis` from height a to height b, and can be walked on
export function ramp(s, x0, z0, x1, z1, axis, a, b, color = '#b9b3a6', k = 'solid') { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2; if (axis === 'x') s.b.bar(k, [x0, a - 0.14, Z], [x1, b - 0.14, Z], z1 - z0, 0.28, { color }); else s.b.bar(k, [X, a - 0.14, z0], [X, b - 0.14, z1], x1 - x0, 0.28, { color }); s.ramps.push([x0, z0, x1, z1, axis, a, b]); }
// stairs down from (x, z) at height `top` to `foot`, facing ry (0 is +z, a quarter turn is +x), with rails
export function stairs(s, x, z, ry, w, top, foot, { color = '#8f887c', riser = '#6f685e', rail = '#1d2422', cap = rail } = {}) {
  const b = s.b, n = Math.max(2, Math.round((top - foot) / 0.6)), d = 1.05, r = (top - foot) / n, m = at(x, 0, z, ry), L = d * (n - 1) + 0.3, c = Math.round(Math.cos(ry)), q = Math.round(Math.sin(ry)); // n risers make n - 1 treads
  for (let i = 0; i < n - 1; i++) { const h = top - r * (i + 1); b.box('solid', w, 0.2, d + 0.06, 0, h - 0.1, d * (i + 0.5), { m, color }); b.box('solid', w - 0.1, h - foot + 0.4, d, 0, (h + foot - 0.6) / 2, d * (i + 0.5), { m, color: riser }); }
  for (const e of [-1, 1]) { const X = e * (w / 2 - 0.1); b.box('metal', 0.16, 3.2, 0.16, X, top + 1.6, 0, { m, color: rail }); b.box('metal', 0.16, 3.2, 0.16, X, foot + 1.6, L, { m, color: rail }); b.bar('metal', [X, top + 3.2, 0], [X, foot + 3.2, L], 0.2, 0.14, { m, color: cap }); for (const k of [1, 2]) b.bar('metal', [X, top + k, 0], [X, foot + k, L], 0.05, 0.05, { m, color: rail }); s.walls.push(c ? [x + e * w / 2, z, x + e * w / 2, z + c * L] : [x, z + e * w / 2, x + q * L, z + e * w / 2]); }
  s.ramps.push(c ? [x - w / 2, Math.min(z, z + c * L), x + w / 2, Math.max(z, z + c * L), 'z', c > 0 ? top : foot, c > 0 ? foot : top] : [Math.min(x, x + q * L), z - w / 2, Math.max(x, x + q * L), z + w / 2, 'x', q > 0 ? top : foot, q > 0 ? foot : top]); return L;
}
// concrete pavers of mixed sizes and tones
export function paverMaterial(tones = ['#b98f73', '#c7a283', '#a98370', '#7d6d64'], size = 1.6) {
  const u = Object.fromEntries(tones.map((t, i) => ['uP' + i, { value: new THREE.Color(t) }])), extra = (s) => {
    Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uP0, uP1, uP2, uP3; ${NOISE}`).replace('#include <map_fragment>', /* glsl */`
      vec2 q = vWP.xz/${size.toFixed(2)}, big = floor(q/2.), c = floor(q); float two = step(.45, h2(big)); vec2 id = mix(c, big + 91., two), f = mix(fract(q), fract(q/2.), two); float k = mix(1., 2., two);
      vec2 e = min(f, 1.-f)*k; float near = smoothstep(90., 15., length(vViewPosition)), gap = mix(.82, smoothstep(0., .05, min(e.x, e.y))*.35+.65, near), t = h2(id + 7.);
      vec3 col = mix(mix(uP0, uP1, step(.42, t)), uP2, step(.74, t)); col = mix(col, uP3, step(.89, t)); diffuseColor.rgb = col*(.86 + .22*h2(id + 3.))*(.92 + .14*vn(vWP.xz*3.1))*gap;`); };
  extra.key = 'paver' + size; return lit(new THREE.MeshStandardMaterial({ roughness: 0.9 }), extra);
}

/* ------------------------------------------------------------ water */
// one still sheet for every lake, pond and creek of a place: the land stands above it everywhere else
export function createWater(y, { color = '#1c2a33', reach = 900, at: [x, z] = [0, 0] } = {}) {
  const extra = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}`)
    .replace('#include <normal_fragment_maps>', /* glsl */`
      { vec2 q = vWP.xz; float t = uTime*.55, far = smoothstep(420., 30., length(vViewPosition)), e = .35; mat2 r = mat2(.8,.6,-.6,.8);
        #define WV(p) (vn((p)*.34+vec2(t,t*.4))*.6 + vn(r*(p)*.83-vec2(t*.7,t))*.3 + vn((p)*2.1+vec2(-t,t*1.3))*.12)
        float a = WV(q); vec2 g = vec2(WV(q+vec2(e,0.))-a, WV(q+vec2(0.,e))-a)/e; normal = normalize(normal + (viewMatrix*vec4(-g.x, 0., -g.y, 0.)).xyz*mix(.10,.42,far)*(.5+.9*vn(q*.012+t*.05))); }`)
    .replace('#include <opaque_fragment>', /* glsl */`
      { float f = pow(1.-max(dot(normal, normalize(vViewPosition)), 0.), 4.); outgoingLight = mix(outgoingLight, fogColor*.78, clamp(f, 0., 1.)*.62); }
      #include <opaque_fragment>`); };
  extra.key = 'water'; const m = new THREE.Mesh(new THREE.PlaneGeometry(reach * 2, reach * 2).rotateX(-Math.PI / 2).translate(x, y, z), lit(new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0, envMapIntensity: 1.5 }), extra)); m.receiveShadow = true; m.frustumCulled = false; return m;
}
// a boarded dock from a to b, [x, z], on piles
export function dock(b, a, c, w, y, { color = '#a49b8d', pile = '#6e6558', foot = -14, gap = 10 } = {}) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), m = at((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, Math.atan2(c[0] - a[0], c[1] - a[1])), n = Math.round(L / 1); // local z runs along it
  for (let i = 0; i < n; i++) b.box('wood', w, 0.14, L / n - 0.05, 0, y - 0.07, -L / 2 + (i + 0.5) * L / n, { m, color });
  for (const e of [-1, 1]) { b.box('wood', 0.2, 0.6, L, e * (w / 2 - 0.2), y - 0.42, 0, { m, color: pile, flat: 1 }); for (let i = 0; i <= Math.round(L / gap); i++) b.rod('solid', [e * (w / 2 - 0.1), foot, -L / 2 + 0.5 + i * (L - 1) / Math.round(L / gap)], [e * (w / 2 - 0.1), y + 0.5, -L / 2 + 0.5 + i * (L - 1) / Math.round(L / gap)], 0.28, { m, color: pile, seg: 7 }); }
}

/* ------------------------------------------------------------ boats, cars */
// a hull as a loft along local z, bow at +z. keel: up when it is stored upside down
export function hull(b, m, len, wid, high, color, { keelUp = false, deck, rake = 0.3 } = {}) {
  const S = 9, R = 7, P = [], I = [], sg = keelUp ? 1 : -1;
  for (let i = 0; i <= S; i++) { const t = i / S * 2 - 1, k = t > 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.1))) : 1 - 0.28 * t * t, h = high * (t > 0 ? 1 - 0.55 * t * t * t : 1); for (let j = 0; j <= R; j++) { const a = Math.PI * j / R; P.push(Math.cos(a) * wid / 2 * k, sg * Math.pow(Math.sin(a), 0.7) * h, t * len / 2 * (t > 0 ? 1 - rake * 0.2 * Math.sin(a) : 1)); if (i < S && j < R) { const o = i * (R + 1) + j, q = o + R + 1; I.push(...(keelUp ? [o, o + 1, q, o + 1, q + 1, q] : [o, q, o + 1, o + 1, q, q + 1])); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); b.add('solid', g, m, color);
  { const e = P.slice(0, (R + 1) * 3), t = []; for (let j = 0; j <= R; j++) t.push(new THREE.Vector3(e[j * 3], e[j * 3 + 1], e[j * 3 + 2]).applyMatrix4(m).toArray()); b.poly('solid', keelUp ? [...t].reverse() : t, { color }); } // the stern
  const rim = []; for (let i = 0; i <= S; i++) rim.push([P[i * (R + 1) * 3], P[i * (R + 1) * 3 + 2]]); for (let i = S; i >= 0; i--) rim.push([-P[i * (R + 1) * 3], P[i * (R + 1) * 3 + 2]]); const up = keelUp ? [...rim].reverse() : rim, pts = up.map(p => new THREE.Vector3(p[0], 0, p[1]).applyMatrix4(m).toArray()), mid = new THREE.Vector3(0, 0, 0).applyMatrix4(m).toArray();
  for (let i = 0; i < pts.length; i++) { const q = pts[(i + 1) % pts.length]; if (Math.hypot(q[0] - pts[i][0], q[2] - pts[i][2]) > 0.02) b.poly('solid', [mid, q, pts[i]], { color: deck || color }); }
}
export function pedalBoat(b, x, y, z, ry, color) { const m = at(x, y, z, ry); for (const e of [-1, 1]) hull(b, m.clone().multiply(at(e * 1.75, 0.55, 0)), 8, 1.7, 0.95, color, { deck: '#f0eee6' }); b.box('solid', 4.6, 0.5, 5.2, 0, 0.75, -0.3, { m, color }); b.box('solid', 4.2, 1.5, 0.5, 0, 1.6, -1.6, { m, color, rx: -0.2 }); for (const e of [-1, 1]) b.box('solid', 1.7, 0.3, 1.5, e * 1, 1.15, -0.8, { m, color: '#f0eee6' }); }
export function car(b, x, y, z, ry, color, suv = 1) {
  const m = at(x, y, z, ry), L = 15.4, W = 6.1, h = suv ? 5.5 : 4.7, side = (pts, w, bevel) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 3 }).translate(0, 0, -w / 2 + bevel).rotateY(-Math.PI / 2); return g; };
  b.add('metal', side([[-L / 2 + 0.3, 1.0], [L / 2 - 0.3, 1.0], [L / 2 - 0.2, 2.2], [L / 2 - 0.9, 2.95], [3.4, 3.25], [-L / 2 + 0.4, 3.35], [-L / 2 + 0.2, 2.2]], W, 0.25), m, color); // front is +z
  const back = suv ? -6.6 : -5; b.add('solid', side([[4.0, 3.2], [1.6, h - 0.35], [back + 0.9, h - 0.3], [back, 3.2]], W - 0.7, 0.2), m, '#1b2125'); b.add('metal', side([[1.7, h - 0.38], [1.4, h - 0.12], [back + 1.2, h - 0.08], [back + 0.8, h - 0.36]], W - 0.6, 0.12), m, color);
  for (const e of [-1, 1]) { for (const w of [-4.7, 4.7]) { b.rod('solid', [e * (W / 2 - 0.75), 1.1, w], [e * (W / 2 + 0.05), 1.1, w], 1.1, { m, color: '#17191a', seg: 16 }); b.rod('metal', [e * (W / 2), 1.1, w], [e * (W / 2 + 0.09), 1.1, w], 0.68, { m, color: '#a4a9ab', seg: 12 }); } b.box('solid', 1.1, 0.45, 0.15, e * 2.1, 2.35, L / 2 - 0.12, { m, color: '#eceee9' }); b.box('solid', 0.8, 0.5, 0.15, e * 2.4, 2.6, -L / 2 + 0.12, { m, color: '#8d2020' }); }
}

/* ------------------------------------------------------------ the terrace */
export function umbrella(b, x, y, z, color = '#8a7258', { r = 4.6, h = 7.6, seg = 8, turn = 0 } = {}) {
  b.rod('metal', [x, y, z], [x, y + h + 1.7, z], 0.09, { color: '#22201d' }); b.rod('metal', [x, y, z], [x, y + 0.3, z], 0.9, { color: '#22201d', seg: 14 }); const g = new THREE.ConeGeometry(r, 1.7, seg, 1, true), u = g.clone().scale(1, 1, 1); const m = at(x, y + h + 0.85, z, turn); b.add('solid', g, m, color);
  { const ix = u.index.array.slice(); for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; u.setIndex([...ix]); const N = u.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); b.add('solid', u, m, color); } // seen from below too
  b.add('solid', new THREE.CylinderGeometry(r * 0.24, r * 0.3, 0.34, seg, 1, true), at(x, y + h + 1.55, z, turn), color); b.add('solid', new THREE.SphereGeometry(0.2, 10, 8), at(x, y + h + 1.9, z), '#22201d'); for (let i = 0; i < seg; i++) { const a = (i + 0.5) / seg * Math.PI * 2 + turn; b.bar('metal', [x + Math.sin(a) * r * 0.9, y + h + 0.05, z + Math.cos(a) * r * 0.9], [x, y + h + 0.4, z], 0.05, 0.05, { color: '#22201d' }); }
}
export function tableSet(b, x, y, z, { r = 2.1, chairs = 4, turn = 0, square = false, color = '#26221f', seat = '#7d2f2c' } = {}) {
  if (square) b.box('metal', r * 1.7, 0.12, r * 1.7, x, y + 2.4, z, { ry: turn, color }); else b.rod('metal', [x, y + 2.34, z], [x, y + 2.46, z], r, { color, seg: 22 }); for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2 + 0.785; b.rod('metal', [x + Math.sin(a) * r * 0.6, y, z + Math.cos(a) * r * 0.6], [x + Math.sin(a) * r * 0.45, y + 2.35, z + Math.cos(a) * r * 0.45], 0.07, { color, seg: 5 }); }
  for (let i = 0; i < chairs; i++) { const a = turn + i / chairs * Math.PI * 2, m = at(x + Math.sin(a) * (r + 1.1), y, z + Math.cos(a) * (r + 1.1), a + Math.PI); b.box('metal', 1.6, 0.1, 1.5, 0, 1.35, 0, { m, color }); if (seat) b.box('solid', 1.45, 0.2, 1.35, 0, 1.5, 0.03, { m, color: seat }); for (const e of [-1, 1]) { b.rod('metal', [e * 0.7, 0, 0.65], [e * 0.72, 2.1, 0.6], 0.06, { m, color, seg: 5 }); b.rod('metal', [e * 0.7, 0, -0.7], [e * 0.72, 2.95, -0.95], 0.06, { m, color, seg: 5 }); b.bar('metal', [e * 0.74, 2.1, 0.7], [e * 0.74, 2.15, -0.8], 0.14, 0.08, { m, color }); } for (const h of [1.9, 2.4, 2.9]) b.box('metal', 1.45, 0.16, 0.06, 0, h, -0.78 - (h - 1.9) * 0.17, { m, color }); for (const e of [-0.4, 0, 0.4]) b.box('metal', 0.12, 1, 0.05, e, 2.4, -0.87, { m, color }); }
}

/* ------------------------------------------------------------ roofs, windows */
// a sloping sheet of shingles, any outline, with its underside. Points run round it, first edge along the eave
export function slope(b, pts, color, { under = '#dcdcd6', k = 'shingle', thick = 0.3 } = {}) {
  const n = V(...pts[1]).sub(V(...pts[0])).cross(V(...pts[2]).sub(V(...pts[0]))).normalize(), q = n.y >= 0 ? pts : [...pts].reverse(); if (n.y < 0) n.negate(); const s = Math.hypot(n.x, n.z) || 1, dx = n.x / s, dz = n.z / s, up = Math.max(0.18, n.y);
  b.poly(k, q, { color, uv: (p) => [p[0] * dz - p[2] * dx, Math.abs(n.y) > 0.5 ? -(p[0] * dx + p[2] * dz) / up : p[1] / s] }); if (under) b.poly('solid', [...q].reverse().map(p => [p[0], p[1] - thick, p[2]]), { color: under });
}
// a gambrel roof. axis: the way its ridge runs. c: the middle across. half, mid and eave: [distance from the middle, height]
export function gambrel(b, { axis = 'x', from, to, c, eave, mid, ridge, color, trim, rake = 1, under }) {
  const P = (u, y, d) => axis === 'x' ? [u, y, c + d] : [c + d, y, u], a = from - rake, e = to + rake; for (const s of [-1, 1]) {
    slope(b, [P(a, eave[1], s * eave[0]), P(e, eave[1], s * eave[0]), P(e, mid[1], s * mid[0]), P(a, mid[1], s * mid[0])], color, { under }); slope(b, [P(a, mid[1], s * mid[0]), P(e, mid[1], s * mid[0]), P(e, ridge, 0), P(a, ridge, 0)], color, { under });
    b.bar('solid', P(a, eave[1] - 0.25, s * eave[0]), P(e, eave[1] - 0.25, s * eave[0]), 0.18, 0.6, { color: trim }); for (const u of [a, e]) { b.bar('solid', P(u, eave[1] - 0.3, s * eave[0]), P(u, mid[1] - 0.3, s * mid[0]), 0.16, 0.8, { color: trim }); b.bar('solid', P(u, mid[1] - 0.3, s * mid[0]), P(u, ridge - 0.3, 0), 0.16, 0.8, { color: trim }); } }
  b.bar('shingle', P(a, ridge + 0.05, 0), P(e, ridge + 0.05, 0), 0.9, 0.2, { color });
}
// the wall under a gambrel, from `y0` up, facing `out` (+1 or -1) along the ridge, with clapboard lines
export function gambrelEnd(b, { axis = 'x', at: u, c, half, y0, mid, ridge, out, color, line, board = 0.46 }) {
  const k = Math.min(half, mid[0]), P = (d, y, o = 0) => axis === 'x' ? [u + out * o, y, c + d] : [c + d, y, u + out * o], pts = [[-half, y0], [half, y0], [k, mid[1] - 0.2], [0, ridge - 0.2], [-k, mid[1] - 0.2]], turn = (axis === 'x' ? out < 0 : out > 0); b.poly('solid', (turn ? pts : [...pts].reverse()).map(([d, y]) => P(d, y)), { color });
  if (line) for (let y = y0 + board; y < ridge - 0.6; y += board) { const w = y < mid[1] ? half + (k - half) * (y - y0) / (mid[1] - y0) : k * (ridge - y) / (ridge - mid[1]); b.bar('solid', P(-w, y, 0.02), P(w, y, 0.02), 0.06, 0.05, { color: line }); }
}
// a hipped roof with its top cut off flat: outer and inner are [x0, z0, x1, z1]
export function hipped(b, o, i, y0, y1, color, { trim, top } = {}) {
  const O = [[o[0], o[1]], [o[2], o[1]], [o[2], o[3]], [o[0], o[3]]], I = [[i[0], i[1]], [i[2], i[1]], [i[2], i[3]], [i[0], i[3]]]; for (let k = 0; k < 4; k++) { const q = (k + 1) % 4, pts = [[O[k][0], y0, O[k][1]], [O[q][0], y0, O[q][1]], [I[q][0], y1, I[q][1]], [I[k][0], y1, I[k][1]]].filter((p, n, A) => !n || Math.hypot(p[0] - A[n - 1][0], p[2] - A[n - 1][2]) > 0.05); slope(b, pts, color); if (trim) b.bar('solid', [O[k][0], y0 - 0.25, O[k][1]], [O[q][0], y0 - 0.25, O[q][1]], 0.2, 0.6, { color: trim }); }
  if (top) flat(b, 'solid', I, y1 - 0.5, top);
}
// a window laid on a wall. m: the wall's frame, x along it, y up, z out. Lit from behind after dark
export function pane(b, m, u, y, w, h, { cols = 2, rows = 2, trim = '#f3f1ea', glow = '#4c443a', arch = 0, frame = 0.4 } = {}) {
  if (!arch) { b.box('solid', w + frame * 2, h + frame * 2, 0.12, u, y + h / 2, 0.08, { m, color: trim }); b.box('glow', w, h, 0.04, u, y + h / 2, 0.14, { m, color: glow, skip: ['+x', '-x', '+y', '-y', '-z'] }); b.box('glass', w, h, 0.02, u, y + h / 2, 0.19, { m, skip: ['+x', '-x', '+y', '-y', '-z'] }); }
  else { const s = (k, z, W, H, R, c) => { const p = [[-W / 2, 0], [W / 2, 0]]; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; p.push([Math.cos(a) * W / 2, H - R + Math.sin(a) * R]); } b.poly(k, p.map(q => V(u + q[0], y + q[1], z).applyMatrix4(m).toArray()), { color: c }); }; s('solid', 0.1, w + frame * 2, h + frame, arch + frame * 0.5, trim); s('glow', 0.14, w, h, arch, glow); s('glass', 0.19, w, h, arch); }
  for (let i = 1; i < cols; i++) b.box('solid', 0.12, h - (arch ? arch * 0.4 : 0), 0.1, u - w / 2 + w * i / cols, y + (h - (arch ? arch * 0.4 : 0)) / 2, 0.2, { m, color: trim }); for (let i = 1; i < rows; i++) b.box('solid', w, 0.12, 0.1, u, y + h * i / rows, 0.2, { m, color: trim });
}
// the frame of a wall from a to c, [x, z], as hut.js `wall` uses it: outside is on the right hand when walking from c to a
export const wallAt = (a, c, y = 0) => { const d = V(c[0] - a[0], 0, c[1] - a[1]).normalize(), up = V(0, 1, 0); return new THREE.Matrix4().makeBasis(d, up, V(0, 0, 0).crossVectors(d, up)).setPosition(a[0], y, a[1]); };

/* ------------------------------------------------------------ planting */
// a clipped hedge of leaves on a dark core: a line of [x, z], its height above y(x, z) and its width
export function leafHedge(b, y, line, { h = 3, w = 2.6, dark = '#1d2c14', step = 1.7, seed = 5 } = {}) {
  const L = [], r = rng(seed); for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [cx, cz] = line[i], l = Math.hypot(cx - ax, cz - az), n = Math.max(1, Math.round(l / step)); b.bar('solid', [ax, y(ax, az) + h * 0.36, az], [cx, y(cx, cz) + h * 0.36, cz], w * 0.6, h * 0.72, { color: dark });
    for (let k = 0; k < n; k++) for (let o = 0; o < h - 1; o += 1.35) { const t = (k + 0.5) / n, x = ax + (cx - ax) * t, z = az + (cz - az) * t, H = w * 1.5; L.push({ x: x + (r() - 0.5) * 0.3, z: z + (r() - 0.5) * 0.3, y: y(x, z) + Math.min(o + 0.75, h - 0.75) - H * 0.64, h: H, w: 1, far: 1 }); } } return createLeafyTrees(() => 0, L);
}
// a bed of low bedding plants, n of them scattered between two [x, z] lines' ends
export function flowers(b, y, [ax, az], [cx, cz], w, n, { colors = ['#d23b77', '#f0eee6', '#c42e5e', '#e36a9a', '#f3f1ea'], seed = 9 } = {}) {
  const r = rng(seed), g = new THREE.OctahedronGeometry(1, 0), l = Math.hypot(cx - ax, cz - az), nx = -(cz - az) / l, nz = (cx - ax) / l, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), put = (s, u, v, h, c) => b.add('solid', g, m.compose(V(ax + (cx - ax) * u + nx * v, y + h, az + (cz - az) * u + nz * v), q.setFromEuler(e.set(r() * 3, r() * 6, 0)), V(s, s * 0.7, s)), c);
  for (let i = 0; i < n; i++) { const u = r(), v = (r() - 0.5) * w, p = Math.floor(u * l / 5) % colors.length; put(0.34 + r() * 0.2, u, v, 0.18, ['#33521f', '#41632a', '#2a451b'][i % 3]); for (let k = 0; k < 2; k++) put(0.13 + r() * 0.07, u + (r() - 0.5) * 0.7 / l, v + (r() - 0.5) * 0.6, 0.42 + r() * 0.22, r() < 0.75 ? colors[p] : colors[r() * colors.length | 0]); }
}

/* ------------------------------------------------------------ evergreens */
// the project's spruce with the snow taken off its boughs
let EVER; function evergreen() {
  if (EVER) return EVER; const t = bough(), d = t.image.data, r = rng(77); for (let i = 0; i < d.length; i += 4) { const l = Math.max(d[i], d[i + 1], d[i + 2]); if (d[i] > 95) { const k = 0.5 + r() * 0.45; d[i] = 62 * k + 20; d[i + 1] = 98 * k + 24; d[i + 2] = 66 * k + 18; } else { d[i] = Math.min(255, d[i] * 1.35); d[i + 1] = Math.min(255, d[i + 1] * 1.35); d[i + 2] = Math.min(255, d[i + 2] * 1.3); } if (l === 0) d[i + 1] = 40; } t.needsUpdate = true;
  const keep = (g) => { g.userData.keep = 1; return g; }, trunk = keep(new THREE.CylinderGeometry(0.003, 0.014, 0.9, 6, 1, true).translate(0, 0.42, 0)); trunk.setAttribute('color', new THREE.Float32BufferAttribute(new Array(trunk.attributes.position.count).fill([0.16, 0.12, 0.09]).flat(), 3));
  return EVER = { m: lit(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.95 }), Object.assign((s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }, { key: 'needles' })), trunk, near: [keep(spruceGeo(3, 27, 10)), keep(spruceGeo(8, 24, 11))] };
}
// list: { x, z, h, w (1 is the usual spread), tone }. tone: 'blue' for a blue spruce, 'cedar' for a yellow green hedge cedar
export function createEvergreens(hf, list) {
  const K = evergreen(), G = new THREE.Group(), r = rng(19), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), S = V(0, 0, 0), P = V(0, 0, 0), c = new THREE.Color(), T = list.map(t => ({ ...t, a: r() * 7, s: r(), y: t.y ?? hf(t.x, t.z) - 0.3 }));
  for (const v of [0, 1]) { const L = T.filter((_, i) => i % 2 === v); if (!L.length) continue; for (const [g, m] of [[K.near[v], K.m], [K.trunk, materials().solid]]) { const o = new THREE.InstancedMesh(g, m, L.length); L.forEach((t, i) => { const w = t.h * (t.w ?? 1); o.setMatrixAt(i, M.compose(P.set(t.x, t.y, t.z), q.setFromAxisAngle(up, t.a), S.set(w, t.h, w))); if (m === K.m) o.setColorAt(i, t.tone === 'blue' ? c.setRGB(1.55, 1.5, 1.75).multiplyScalar(0.85 + t.s * 0.25) : t.tone === 'cedar' ? c.setRGB(1.25, 1.5, 0.85).multiplyScalar(0.85 + t.s * 0.25) : c.setRGB(0.8, 0.95, 0.8).multiplyScalar(0.8 + t.s * 0.3)); }); o.castShadow = true; o.frustumCulled = false; G.add(o); } } return G;
}

/* ------------------------------------------------------------ bare trees */
// leafless trees without snow, for a mild winter or early spring. list: { x, z, h, w (1 is the usual spread), far (a simple one, for woodland), quiet (throws no shadow) }
export function createBareTrees(hf, list) {
  const K = bareKit(), G = new THREE.Group(), r = rng(23), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), S = V(0, 0, 0), P = V(0, 0, 0), c = new THREE.Color(), sets = {};
  for (const t of list) (sets[(t.far ? 'far' : t.quiet ? 'mid' : 'near') + (r() * 2 | 0)] ||= []).push({ ...t, a: r() * 7, s: r() });
  for (const [k, L] of Object.entries(sets)) { const far = k[0] === 'f', g = K[far ? 'far' : 'near'][+k.at(-1)]; for (const [geo, mat] of [[g.wood, materials().solid], [g.twigs, K.twigs]]) { const o = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((t, i) => { const w = t.h * (t.w ?? 1); o.setMatrixAt(i, M.compose(P.set(t.x, (t.y ?? hf(t.x, t.z)) - 0.4, t.z), q.setFromAxisAngle(up, t.a), S.set(w, t.h, w))); o.setColorAt(i, c.setRGB(1.02, 0.96, 0.9).multiplyScalar(0.72 + t.s * 0.5)); }); o.castShadow = k[0] === 'n'; o.frustumCulled = false; G.add(o); } }
  return G;
}

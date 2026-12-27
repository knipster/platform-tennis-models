// Roxbury Swim and Tennis Club, Stamford, CT: a real club, laid out by measuring a satellite view.
// x is feet south and z feet west of the middle of the four paddle courts, along the courts' own lines, which run 3 degrees off the compass.
// docs/ROXBURY.md says what was measured, what was read from pictures and what is a guess.
import * as THREE from 'three';
import { Batch, meshes, U, DECK_H as H, boardDeckMaterial } from './kit.js';
import { wall, lantern, furnish, holes } from './hut.js';
import * as N from './nature.js';
import * as P from './props.js';
import { groundFrom, createLand, createLeafyTrees, stoneWall, shrubs, edge } from './summer.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), cam = (name, p, t, fov) => ({ name, p, t, fov });

/* ------------------------------------------------------------ the plan, in feet */
const COURTS = [[-56.1, 6.1], [-18, -2.1], [19.1, -6.7], [56.1, -6.1]];          // middle of each net, number 1 nearest the clubhouse
const DECKS = [ // the decking between the courts, cut off at a slant where the next court stands further out
  [[-40.7, 30.5], [-33.3, 30.5], [-33.3, -32.5], [-40.7, -24.3]], [[-2.6, 28.3], [3.7, 28.3], [3.7, -37.1], [-2.6, -32.5]], [[34.5, 24.5], [40.7, 24.5], [40.7, -36.9], [34.5, -36.9]]];
const TENNIS = [ // fence corners, height, and the middle and lengthwise direction of each court
  { poly: [[3.6, 154.3], [-17.8, 49.7], [99.4, 26], [121.4, 131.7]], y: 4.7, dir: [0.981, -0.196], courts: [[57.9, 113.7], [47.8, 67.1]] },
  { poly: [[-263.9, 185.8], [-277.2, 82], [-156.4, 65], [-143.1, 168.8]], y: -2, dir: [0.990, -0.139], courts: [[-206, 146.6], [-212.5, 99.4]] },
  { poly: [[-249.6, 13.2], [-264.9, -93.1], [-145.3, -117.5], [-130, -10.2]], y: -3, dir: [0.980, -0.2], courts: [[-186.5, -28.2], [-196.3, -75.3]] }];
const PATHS = [
  { w: 5.2, line: [[-61.5, 69.8], [-48.5, 64.7], [-37.3, 59.5]] }, { w: 4.8, line: [[-37.6, 59.5], [-38, 30]] }, { w: 7.4, line: [[-37.1, 59], [-24.7, 51.9]] }, { w: 5.4, line: [[-24.7, 51.9], [-11.3, 40.8], [0.9, 30.2], [14, 28.6], [39.1, 26.7], [39.1, 24]] },
  { w: 4, dark: 1, line: [[-133, 38], [-124.5, 30.2], [-115.9, 16.9], [-107.6, -3.2]] }, { w: 4, dark: 1, line: [[-17, 158], [-1, 153]] }, { w: 6, dark: 1, line: [[-150, 175], [-141, 100], [-152, 66]] }, { w: 5, line: [[-113, 131], [-113, 112], [-130, 108], [-142, 106]] }, { w: 4, line: [[-116, 90], [-128, 88], [-131, 80], [-143, 78]] }];
const PAVED = [[[-112.9, 216], [-98, 188], [-92, 154], [-93.5, 129.6], [-56, 124.3], [-65, 146.8], [-45.6, 191], [-20, 200], [-7, 200.8], [-1, 176], [14, 153.8], [102.7, 134.5], [100.7, 168.7], [55.5, 194], [20, 212], [-60, 226]]];
const ROCKS = [
  { rise: 1.4, poly: [[27.3, -47.1], [24.4, -57.4], [29.1, -66.9], [21.8, -64.2], [14.4, -72], [13, -98], [36.1, -99], [62, -95.3], [62.3, -80.2], [48.2, -69], [43, -58.3], [35.3, -48.6]] },
  { rise: 1.2, poly: [[76.7, -57.7], [65.7, -67.6], [70, -75.4], [81.7, -73], [90.9, -74.6], [95.9, -69.1], [88.3, -58.2]] },
  { rise: 0.9, poly: [[73.1, 9.9], [72.3, -38.9], [84.5, -40.6], [93.8, -64.3], [106.9, -56.8], [106.6, -40.6], [93.5, -23.7], [84.9, -9.3], [80.8, 2.5]] },
  { rise: 0.5, poly: [[-61.1, -26.4], [-62.8, -36.8], [-42.3, -44.3], [-1.6, -43], [-0.1, -37.6], [-30.2, -34.2], [-39.1, -27.5]] },
  { rise: 2.4, poly: [[-34.5, 112.8], [-41.1, 96.8], [-34, 75.6], [-26.7, 82.2], [-13.2, 95.5], [-14.6, 114.1], [-24.9, 118.1]] },
  { rise: 1.4, poly: [[-63.9, 151.4], [-61.3, 132.7], [-48.3, 114.6], [-43.5, 116.7], [-54.4, 132.3]] },
  { rise: 4, poly: [[-6, -176], [12, -181], [44, -183], [66, -177], [58, -196], [20, -200]] }];
const WOODS = [
  [[-68, 20], [-100, 24], [-126, -6], [-125, -122], [-40, -98], [-12, -96], [-12, -89], [-40, -79], [-68, -66], [-78, -42], [-82, -2]], [[-125, -122], [-38, -100], [-42, -180], [100, -186], [112, -108], [185, -100], [185, -235], [-285, -235], [-285, -118], [-150, -122]],
  [[138, 24], [127, 44], [127, 140], [104, 176], [185, 235], [185, -100], [112, -106], [112, -84], [138, -56]], [[-62, 230], [22, 216], [60, 198], [104, 176], [185, 235]], [[-62, 126], [-24, 120], [-10, 146], [-22, 176], [-44, 180], [-60, 160]], [[-142, 52], [-285, 72], [-285, 18], [-142, 4]], [[-285, 235], [-285, 192], [-140, 176], [-108, 196], [-118, 222], [-62, 235]]];
const STONE = [[[-2, -44], [20.4, -44.6], [33.4, -44.6]], [[41.8, -44.5], [62.3, -43], [74, -41], [85, -38]], [[61.9, -98.6], [87.6, -95.4], [124.8, -93.7]], [[-54.8, 53.4], [-66, 51.6], [-76, 48.6], [-93.9, 37.9], [-110.3, 35.3], [-127.3, 43.1], [-144.3, 52.7]]];
const PICKLE = { x: [-34, 96], z: [-173, -101], y: -11, courts: [[-4, -122], [66, -122], [-4, -154], [66, -154]] };
const HOUSE = { x: -86.8, z: 97.6, turn: 97.2 * Math.PI / 180, floor: 8 };       // its front, the long side with the porch, looks south
const SPOTS = [ // heights the land passes through: 3.5 is the level of the paddle courts
  [-56, 42, 1.7], [-38, 44, 4.6], [-37.5, 60, 6.2], [-24, 51, 5], [-18, 33, 1.7], [-11, 41, 4.1], [1, 31, 3.3], [19, 28, 3.2], [39, 27, 3.3], [56, 30, 1.8], [74, 24, 2.8], [90, 14, 3], [-50, 66, 7.2], [-61, 70, 7.7], [-55, 53, 4], [-76, 48, 5.2], [-79, 59, 6], [-94, 38, 3.8], [-110, 35, 2.6], [-128, 44, 0.8],
  [-45, 85, 7], [-42, 106, 7.6], [-28, 96, 7.6], [-14, 100, 5.6], [-18, 74, 5.6], [-80, 150, 7.6], [-80, 192, 7.4], [-40, 215, 7], [-20, 190, 5.6], [0, 160, 5], [50, 170, 4.8], [104, 140, 4.8], [-125, 150, 3], [-128, 110, 4], [-132, 84, 2.6], [-124, 62, 2.4],
  [-72, -27, -1], [-41, -27, -2.2], [-18, -34, -2.8], [4, -38, -3.4], [20, -39, -3.8], [38, -38, -3.8], [56, -37, -3.2], [70, -36, -1.8], [-56, -14, 0], [-18, -20, -0.6], [19, -24, -1.2], [56, -22, 0],
  [-60, -31, -2], [-30, -40, -3.2], [0, -43, -4], [25, -43, -4.3], [45, -43, -4.3], [64, -42, -3.4], [71, -34, -1.4], [73, -10, 1.6], [73, 9, 2.8], [84, -4, 2.2], [0, -56, -6.2], [40, -52, -6.2], [28, -75, -8], [28, -96, -10], [60, -76, -8], [84, -66, -6.4], [100, -48, -3.4], [106, -26, 0], [108, 4, 2.4], [116, 30, 3.6],
  [-75, 0, 0], [-92, 6, 0], [-80, -45, -3.6], [-110, -4, -1.6], [-120, -60, -3.4], [-60, -90, -7.4], [-50, -140, -9.6], [-10, -205, -9], [60, -210, -9], [110, -140, -9.6], [110, -100, -8.6], [130, 60, 4], [135, 120, 4], [140, -60, -5]];

/* ------------------------------------------------------------ small builders */
const flat = (b, k, poly, y, color) => { const A = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); b.poly(k, (A > 0 ? [...poly].reverse() : poly).map(p => [p[0], y, p[1]]), { color }); };
function fence(s, hf, line, h, { color = '#1c211f', gap = 10, walls = true, y } = {}) { // chain link on posts
  const b = s.b, k = { color }; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / gap)); if (walls) s.walls.push([ax, az, bx, bz]);
    for (let j = 0; j <= n; j++) { const at = (t) => [ax + (bx - ax) * t, az + (bz - az) * t], g = (p) => y ?? hf(...p), p = at(j / n); if (j < n || i === line.length - 1) b.rod('metal', [p[0], g(p) - 0.4, p[1]], [p[0], g(p) + h, p[1]], 0.1, { seg: 6, ...k }); if (j === n) continue; const q = at((j + 1) / n), y0 = g(p), y1 = g(q), run = L / n; b.bar('metal', [p[0], y0 + h, p[1]], [q[0], y1 + h, q[1]], 0.12, 0.12, k); s.wire.bin('wire'); s.wire.poly('wire', [[p[0], y0 + 0.1, p[1]], [q[0], y1 + 0.1, q[1]], [q[0], y1 + h, q[1]], [p[0], y0 + h, p[1]]], { uv: (v) => [(Math.hypot(v[0] - p[0], v[2] - p[1]) > run / 2 ? run : 0) / 1.6, v[1] / 1.6] }); } }
}
function lines(b, m, y, list, w, color = '#e9ebe4') { for (const [x0, z0, x1, z1] of list) b.box('solid', Math.abs(x1 - x0) + w, 0.02, Math.abs(z1 - z0) + w, (x0 + x1) / 2, y, (z0 + z1) / 2, { m, color, skip: ['-y', '+x', '-x', '+z', '-z'] }); }
function net(b, m, half, h, y) { const k = { m, color: '#20302a' }; for (const e of [-1, 1]) b.rod('metal', [e * half, y, 0], [e * half, y + h + 0.1, 0], 0.13, k); const q = [[-half, y + 0.1, 0], [half, y + 0.1, 0], [half, y + h, 0], [-half, y + h, 0]].map(p => V(...p).applyMatrix4(m).toArray()); b.poly('net', q, { uv: (p) => [Math.hypot(p[0] - q[0][0], p[2] - q[0][2]), p[1]] }); b.box('solid', half * 2, 0.22, 0.06, 0, y + h - 0.1, 0, { m, color: '#eceae0' }); }
function tennis(s, hf, T) {
  const b = s.b, y = T.y + 0.06, [ux, uz] = T.dir; flat(b, 'solid', T.poly, y, '#4c625c'); fence(s, hf, [...T.poly, T.poly[0]], 10, { color: '#21402f', gap: 10, y: T.y });
  for (const [x, z] of T.courts) { const m = new THREE.Matrix4().makeBasis(V(uz, 0, -ux), V(0, 1, 0), V(ux, 0, uz)).setPosition(x, 0, z), l = []; for (const e of [-1, 1]) l.push([e * 18, -39, e * 18, 39], [e * 13.5, -39, e * 13.5, 39], [-18, e * 39, 18, e * 39], [-13.5, e * 21, 13.5, e * 21]); l.push([0, -21, 0, 21]); lines(b, m, y + 0.05, l, 0.3); net(b, m, 21, 3.2, y); b.box('solid', 40, 0.02, 82, 0, y + 0.015, 0, { m, color: '#506862', skip: ['-y', '+x', '-x', '+z', '-z'] }); }
}
function lampPole(s, x, z, y, h, dir, heads = 2) { const k = { color: '#1f3a2c' }, b = s.b; b.rod('metal', [x, y, z], [x, y + h, z], 0.3, { r1: 0.18, seg: 8, ...k }); for (let i = 0; i < heads; i++) { const a = dir + i / heads * Math.PI * 2, c = Math.sin(a), d = Math.cos(a); b.bar('metal', [x, y + h - 1, z], [x + c * 3.2, y + h, z + d * 3.2], 0.14, 0.14, k); b.box('metal', 1.1, 0.5, 2.2, x + c * 4, y + h, z + d * 4, { ry: a, ...k }); b.box('solid', 0.8, 0.06, 1.7, x + c * 4, y + h - 0.28, z + d * 4, { ry: a, color: '#8f948f' }); } }

/* ------------------------------------------------------------- the clubhouse */
// A long gabled block with a lower porch roof wrapped round three sides. Front +z, chimney end +x, floor at 0.
function clubhouse() {
  const b = new Batch(), halos = [], roof = '#adb2b6', trim = '#efeee8', side = '#c2cfd0', st = { mat: 'shingle', color: side, trim, door: '#e8e8e2', bare: 1 }, X0 = -28, X1 = 20.5, D = 16, E = 26, XE = 29.4, top = 20.9, hi = 10.4, lo = 7.3, win = (u, w = 3.4) => ({ t: 'win', u, w, h: 4.4, y: 2.6, cols: 2, rows: 2 });
  const plane = (pts, color, k = 'shingle') => { const A = V(...pts[0]), n = V(...pts[1]).sub(A).cross(V(...pts[2]).sub(A)).normalize(), q = n.y >= 0 ? pts : [...pts].reverse(), up = n.y >= 0 ? n : n.negate(), s = Math.hypot(up.x, up.z) || 1, dx = up.x / s, dz = up.z / s; b.poly(k, q, { color, uv: (p) => [p[0] * Math.abs(dz) + p[2] * Math.abs(dx), -(p[0] * dx + p[2] * dz) / (up.y || 1)] }); b.poly('solid', [...q].reverse().map(p => [p[0], p[1] - 0.3, p[2]]), { color: '#dcdcd6' }); };
  // walls: the main block, the closed-in back corner, and the gables
  const door = (u, w = 3.4) => ({ t: 'door', u, w, h: 7, wide: w > 5 }), open = { front: [win(5), win(13, 5.6), door(22, 6), win(31, 5.6), win(41)], right: [win(6), door(27, 3.2)], back: [win(5), door(12, 6), win(19)], left: [win(8), door(16), win(24)] };
  wall(b, [X0, D], [X1, D], hi, open.front, st); wall(b, [X1, D], [X1, -D], hi, open.right, st); wall(b, [X0, -D], [X0, D], hi, open.left, st); wall(b, [X1, -D], [X0, -D], hi, open.back, st);
  wall(b, [-4, -E + 1.4], [X0, -E + 1.4], lo - 0.2, [win(6), { t: 'win', u: 15, w: 8, h: 4.2, y: 2, cols: 4, rows: 2 }], st); wall(b, [-4, -D], [-4, -E + 1.4], lo - 0.2, [], st); wall(b, [X0, -E + 1.4], [X0, -D], lo - 0.2, [], st); b.box('interior', 23, lo - 0.6, 0.2, -16, lo / 2, -D - 1.2, { color: '#d9d2c0' });
  for (const [x, s] of [[X0 - 0.25, -1], [X1 + 0.25, 1]]) { const t = [[x, hi - 0.6, s * D], [x, hi - 0.6, -s * D], [x, top - 0.4, 0]]; b.poly('shingle', t, { color: side }); } b.box('solid', 0.2, 3.6, 3, X0 - 0.35, 14.4, 0, { color: trim }); b.box('glass', 0.05, 3, 2.4, X0 - 0.47, 14.4, 0, {}); b.box('solid', 0.06, 3, 2.4, X0 - 0.45, 14.4, 0, { color: '#3a4448' });
  // roofs
  for (const s of [-1, 1]) {
    plane([[X0 - 1, top, 0], [X1 + 1, top, 0], [X1 + 1, hi, s * D], [X0 - 1, hi, s * D]], roof); plane([[X0 - 1, hi, s * D], [X1 + 1, hi, s * D], [XE, lo, s * E], [X0 - 1, lo, s * E]], roof);
    for (const x of [X0 - 1, X1 + 1]) b.bar('solid', [x, top - 0.1, 0], [x, hi - 0.1, s * D], 0.14, 0.6, { color: trim }); b.bar('solid', [X0 - 1, hi - 0.1, s * D], [X0 - 1, lo - 0.1, s * E], 0.14, 0.6, { color: trim }); b.box('solid', XE - X0 + 1, 0.5, 0.18, (XE + X0 - 1) / 2, lo - 0.2, s * E, { color: trim });
  }
  plane([[X1 + 0.4, hi, D], [X1 + 0.4, hi, -D], [XE, lo, -E], [XE, lo, E]], roof); b.box('solid', 0.18, 0.5, E * 2, XE, lo - 0.2, 0, { color: trim }); b.box('shingle', X1 - X0 + 2, 0.24, 1, (X0 + X1) / 2, top + 0.06, 0, { color: roof });
  // the wide dormer on the front
  { const a = -0.5, c = 13.3, z = 12, y = 16.3, at = (q) => top - (top - hi) / D * q; plane([[a - 0.7, top + 0.12, 0], [c + 0.7, top + 0.12, 0], [c + 0.7, y - 0.1, z + 0.9], [a - 0.7, y - 0.1, z + 0.9]], roof); b.box('shingle', c - a, y - at(z), 0.3, (a + c) / 2, (y + at(z)) / 2, z, { color: side, uvw: 1 }); b.box('solid', c - a + 1.4, 0.4, 0.16, (a + c) / 2, y - 0.3, z + 0.95, { color: trim });
    for (const [x, s] of [[a, -1], [c, 1]]) { const t = [[x, at(z), z + 0.1], [x, top, 0], [x, y, z + 0.1]]; b.poly('shingle', s > 0 ? [...t].reverse() : t, { color: side }); b.poly('shingle', s > 0 ? t : [...t].reverse(), { color: side }); } for (const x of [2.6, 6.4, 10.2]) { b.box('solid', 2.9, 2.5, 0.12, x, y - 1.75, z + 0.2, { color: trim }); b.box('solid', 2.3, 1.9, 0.06, x, y - 1.75, z + 0.26, { color: '#46545a' }); b.box('glass', 2.3, 1.9, 0.02, x, y - 1.75, z + 0.31, {}); } }
  // chimney against the gable
  b.box('solid', 3, 25.4, 4.6, X1 + 1.7, 9.7, 0, { color: '#cfccc6' }); b.box('solid', 3.6, 0.5, 5.2, X1 + 1.7, 22.6, 0, { color: '#c5c1b8' });
  // porch floor, posts and white rails. The path arrives at the front corner by the chimney end
  const F = '#9b9a94'; b.box('solid', XE - X0, 0.5, E - D - 0.6, (XE + X0) / 2, -0.26, (E + D - 0.6) / 2, { color: F }); b.box('solid', XE - X1 - 0.6, 0.5, D * 2, (XE + X1 - 0.6) / 2, -0.26, 0, { color: F }); b.box('solid', XE + 4, 0.5, E - D - 0.6, (XE - 4) / 2, -0.26, -(E + D - 0.6) / 2, { color: F }); b.box('stone', XE - X0 - 0.6, 4, E * 2 - 1.8, (XE + X0) / 2, -2.5, 0, { uvw: 1, color: '#b9b4aa' });
  const post = (x, z) => { b.box('solid', 0.5, lo, 0.5, x, lo / 2, z, { color: trim }); b.box('solid', 0.8, 0.3, 0.8, x, lo - 0.3, z, { color: trim }); }, r = { h: 3, color: '#e9e8e2', top: '#f1f0ea', cables: 7 }; for (let x = X0 + 0.6; x < XE; x += 8.05) post(Math.min(x, XE - 0.9), E - 0.9); for (const z of [-17, -8.5, 0, 8.5, 17]) post(XE - 0.9, z); for (const x of [-3.4, 4.7, 12.8, 20.6, XE - 0.9]) post(x, -E + 0.9);
  P.railing(b, [[X0 + 0.6, E - 0.9], [21, E - 0.9]], 0, r); P.railing(b, [[XE - 0.9, E - 1], [XE - 0.9, -8]], 0, r); for (let i = 0; i < 4; i++) P.adirondack(b, -20 + i * 7 + (i > 1 ? 14 : 0), 0, 20.6, 0, '#f0efe9');
  // the open deck at the far corner, with a white rail and a table
  const O = [[7.6, -E], [15, -33.3], [28.9, -32.6], [38, -24.5], [35.5, -12], [XE, -8]]; flat(b, 'solid', [...O, [XE, -E]], -0.02, '#b7b2a7'); for (let i = 1; i < O.length; i++) { const [p, q] = [O[i - 1], O[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]); b.bar('solid', [p[0], -3, p[1]], [q[0], -3, q[1]], 0.2, 6, { color: '#dedbd2' }); } P.railing(b, O, 0, r); b.rod('solid', [27, 0, -26], [27, 2.4, -26], 0.15, { color: '#3b4244' }); b.rod('solid', [27, 2.4, -26], [27, 2.55, -26], 2, { color: '#e6e4dc', seg: 20 });
  for (const x of [-7.6, -3.4]) lantern(b, x, 6.2, D + 0.3, [0, 1], halos); const G = new THREE.Group(), room = new Batch(), L = X1 - X0, W = D * 2; furnish(room, L - 0.6, W - 0.6, hi, { holes: { front: holes(open.front, L), back: holes(open.back, L), left: holes(open.left, W), right: holes(open.right, W) }, fire: false, wall: '#cfcab4' }); const inside = meshes(room.geometries()); inside.position.x = (X0 + X1) / 2;
  G.add(meshes(b.geometries()), inside); return { group: G, halos };
}

/* ------------------------------------------------------------- the place */
export function roxbury(Site) {
  const s = new Site(), b = s.b; s.wire = new Batch(); s.summer = true; s.bounce = new THREE.Color(0.52, 0.56, 0.36); s.haze = [330, 1150]; s.bearing = (a) => a <= 48 ? a : 48 - (a - 48) * 0.55; // the sun goes down in the west, along +z
  const near = (poly, m) => { const c = poly.reduce((q, p) => [q[0] + p[0] / poly.length, q[1] + p[1] / poly.length], [0, 0]); return poly.map(p => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return [c[0] + (p[0] - c[0]) * (1 + m / d), c[1] + (p[1] - c[1]) * (1 + m / d)]; }); };
  const c = Math.cos(HOUSE.turn), n = Math.sin(HOUSE.turn), out = (x, z) => [HOUSE.x + x * c + z * n, HOUSE.z - x * n + z * c], K = PICKLE, pad = [[K.x[0], K.z[1]], [K.x[0], K.z[0]], [K.x[1], K.z[0]], [K.x[1], K.z[1]]];
  const hf = s.hf = groundFrom({ spots: SPOTS, rocks: ROCKS, lids: COURTS.map(([x, z]) => [x, z, 13, 30, H - 1.7]), pads: [...TENNIS.map(t => ({ poly: near(t.poly, 2), y: t.y - 0.1, soft: 9 })), { poly: [[-29, -27], [30, -27], [30, 27], [-29, 27]].map(p => out(...p)), y: HOUSE.floor - 0.5, soft: 9 }, { poly: near(pad, 2), y: K.y - 0.1, soft: 12 }] });

  // the four courts, on skirting that follows the slope
  COURTS.forEach(([x, z], i) => { const decked = [...(i ? ['-x'] : []), ...(i < 3 ? ['+x'] : [])]; s.court(x, z, { scheme: 'roxbury', doors: decked, struts: [], deckSides: decked, number: i + 1, at: 'rox' + i, grade: (u, v) => hf(x + u, z + v) - H }); });
  // the decks between them
  const teal = '#6fa093', rim = { color: '#1a1c1e' }, tops = new Batch(); DECKS.forEach((q, i) => {
    flat(tops, 'solid', q, H - 0.02, '#ffffff'); const [a, e, g, h] = q; s.floors.push([a[0], Math.max(g[1], h[1]), e[0], a[1], H]); for (const [p, r] of [[a, e], [g, h]]) { b.bar('metal', [p[0], H - 0.4, p[1]], [r[0], H - 0.4, r[1]], 0.25, 0.7, rim); if (p === g && i < 2) { s.rail([p, r], H, { color: '#1a1c1e', top: '#1a1c1e' }); const L = Math.hypot(r[0] - p[0], r[1] - p[1]); for (let d = 0.5; d < L; d++) { const x = p[0] + (r[0] - p[0]) * d / L, z = p[1] + (r[1] - p[1]) * d / L, y = hf(x, z) - 0.4; b.box('wood', 0.98, H - 0.7 - y, 0.1, x, (H - 0.7 + y) / 2, z, { ry: Math.atan2(-(r[1] - p[1]), r[0] - p[0]), color: '#1f4a3c', flat: 1 }); } } }
    P.bench(b, a[0] + 1.2, H, -11 + COURTS[i][1], Math.PI / 2, 5); });
  { const m = new THREE.Mesh(tops.geometries().solid, boardDeckMaterial(teal, 1, 0)); m.receiveShadow = true; s.root.add(m); }
  b.box('solid', 1.3, 1.2, 2, 5.2 - 2.6, H + 0.6, -14, { color: '#b23a30' }); b.box('solid', 1.4, 0.25, 2.1, 2.6, H + 1.3, -14, { color: '#ece9e2' }); // a cooler
  // steps down from the last deck towards the lower courts
  { const x = 37.6, y = -5.5, f = new Batch(), z = -36.9; P.steps(f, x, z, Math.PI, 5, H - y, { n: 14 }); const g = meshes(f.geometries()); g.position.y = y; s.root.add(g); s.ramps.push([x - 2.6, z - 13.95, x + 2.6, z, 'z', y, H]); for (const e of [-2.7, 2.7]) s.walls.push([x + e, z, x + e, z - 13.9]); s.rail([[34.6, z + 0.1], [35, z + 0.1]], H, { color: '#1a1c1e' }); s.rail([[40.2, z + 0.1], [40.6, z + 0.1]], H, { color: '#1a1c1e' }); }

  for (const t of TENNIS) tennis(s, hf, t); for (const [x, z, a, k] of [[52.8, 90.4, 0.7, 4], [27, 147, 1.37], [81, 137, 1.37], [6, 47, 1.37], [70, 34.5, 1.37], [-5, 102, 2.9], [107, 78, 2.9]]) lampPole(s, x, z, 4.7, 30, a, k); for (const [x, z] of [[-150, 118], [-212, 123], [-205, 178], [-215, 70]]) lampPole(s, x, z, -2, 30, 1.43);
  for (const [x, z] of [[36.2, 41.6], [48.9, 39.2]]) P.bench(b, x, 4.75, z, Math.PI, 5); // on the tennis court, against the fence

  // pickleball, on the level ground below
  { const y = K.y + 0.05, box = (x0, z0, x1, z1, h, color) => b.box('solid', x1 - x0, 0.02, z1 - z0, (x0 + x1) / 2, y + h, (z0 + z1) / 2, { color, skip: ['-y', '+x', '-x', '+z', '-z'] }), [x0, x1] = K.x, [z0, z1] = K.z, f = { y: K.y, gap: 8, walls: false };
    box(x0, z0, x1, z1, 0, '#35523c'); box(x0 + 1, z0 + 1, 26, z1 - 8, 0.03, '#77a85a'); box(36, z0 + 1, x1 - 1, z1 - 8, 0.03, '#77a85a');
    for (const [x, z] of K.courts) { box(x - 22, z - 10, x + 22, z + 10, 0.06, '#2350a0'); box(x - 7, z - 10, x + 7, z + 10, 0.09, '#2c97d6'); const m = new THREE.Matrix4().setPosition(x, 0, z), l = [[-22, -10, 22, -10], [-22, 10, 22, 10], [-22, 0, -7, 0], [7, 0, 22, 0]]; for (const e of [-22, -7, 7, 22]) l.push([e, -10, e, 10]); lines(b, m, y + 0.13, l, 0.17); net(b, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0, z), 11, 2.9, y); }
    for (const [a, e] of [[x0 + 1, 26], [36, x1 - 1]]) { fence(s, hf, [[a, z1 - 8], [e, z1 - 8], [e, z0 + 1], [a, z0 + 1], [a, z1 - 8]], 4, f); fence(s, hf, [[a, -138], [e, -138]], 3.5, f); } fence(s, hf, [[x0 - 3, z1], [x0 - 3, z0 - 3], [x1 + 3, z0 - 3], [x1 + 3, z1]], 8, { gap: 9 }); }

  // the clubhouse
  { const h = clubhouse(); h.group.position.set(HOUSE.x, HOUSE.floor, HOUSE.z); h.group.rotation.y = HOUSE.turn; s.root.add(h.group); h.group.updateMatrixWorld(true); h.halos.forEach(p => s.warmPts.push(p.applyMatrix4(h.group.matrixWorld))); U.uHut.value.set(HOUSE.x, HOUSE.z, 20, 27); const q = [[-28.5, -26], [29.4, -26], [29.4, 26], [-28.5, 26]].map(p => out(...p)); q.forEach((p, i) => s.walls.push([...p, ...q[(i + 1) % 4]])); }
  { const r = 2.6; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, x = -78.5 + Math.cos(a) * r, z = 58.8 + Math.sin(a) * r; b.box('stone', 1.35, 0.9, 1, x, hf(x, z) + 0.3, z, { ry: -a + Math.PI / 2, rx: (i % 3 - 1) * 0.1, color: i % 2 ? '#d8cfbf' : '#bdb4a6' }); } } // a ring of stones on the lawn

  // parking bays
  { const at = (x, z, l, w, ry) => b.box('solid', w, 0.03, l, x, hf(x, z) + 0.09, z, { ry, color: '#c9a05c', skip: ['-y'] }); for (let i = 0; i < 11; i++) { const t = i / 10; at(21 + t * 65, 158 - t * 13.5, 16, 0.34, 0.1); } for (let i = 0; i < 6; i++) at(-88 + i * 6.2, 139 - i * 0.6, 14, 0.34, 0.14); }

  STONE.forEach((l, i) => stoneWall(b, hf, l, { seed: 3 + i, h: i === 3 ? 1.6 : 2.3 })); STONE.forEach(l => { for (let i = 1; i < l.length; i++) s.walls.push([...l[i - 1], ...l[i]]); });
  const g = [], R = N.hash, bush = (x, z, r, c) => g.push([x, z, r, c]); for (let i = 0; i < 9; i++) { const t = i / 8, q = t < 0.5 ? [-127 + t * 20, 71 - t * 28] : [-117 + (t - 0.5) * 34, 57 + (t - 0.5) * 6]; bush(q[0], q[1], 3.4, '#41602f'); } // hedge round the clubhouse deck
  for (let i = 0; i < 26; i++) { const x = -38 + R(i, 1) * 24, z = 77 + R(i, 2) * 39; bush(x, z, 1.1 + R(i, 3) * 1.7, ['#4c6a34', '#5d7a3c', '#3c5530', '#6d6f3a'][i % 4]); } for (let i = 0; i < 7; i++) bush(-45 - i * 2.4, 60.6 + i * 1.05, 0.9 + (i % 3) * 0.25, '#3f5a30'); for (const [x, z] of [[-60, 41], [-51, 41], [13, 28], [24, 26.5], [50, 28], [61, 28], [68, 27]]) for (let i = 0; i < 44; i++) { const a = R(i, x) * 6.3, l = 0.7 + R(i, z) * 1.5, h = 2.1 + R(x, i) * 1.2, y = hf(x, z) - 0.1, o = [x + Math.cos(a) * 0.35, y, z + Math.sin(a) * 0.35], q = [x + Math.cos(a) * l * 0.7, y + h * 0.75, z + Math.sin(a) * l * 0.7]; b.rod('solid', o, q, 0.045, { r1: 0.03, seg: 3, open: true, color: '#6f8142' }); b.rod('solid', q, [x + Math.cos(a) * l * 1.2, y + h, z + Math.sin(a) * l * 1.2], 0.05, { r1: 0.02, seg: 3, open: true, color: '#b9ab84' }); } shrubs(b, hf, g); // tufts of tall grass at the courts' ends

  // trees: the big ones where they stand, then woodland filled in
  const T = [[-117, 182, 50], [-42.5, 139, 56, 1.05], [-32, 164, 44], [-24.6, 125, 40], [-171, 34, 58, 1.1], [-146, 30, 40], [-108, -26, 44], [-91, 13, 34, 0.62, 1], [-88, -4, 30, 0.62, 1], [-88, -54, 44], [-64, -76, 46], [-38, -84, 42], [-14, -94, 38], [-122, -8, 40], [44, 204, 52], [81, 194, 52], [112, 160, 52], [-31, 186, 36], [-146, 58, 20], [-177, 196, 40], [-100, 36, 12, 0.9], [146, -18, 42], [142, 20, 40]].map(([x, z, h, w = 1, dark]) => ({ x, z, h, w, dark }));
  const rnd = (() => { let q = 11; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), clear = (x, z) => T.every(t => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.far ? 13 : 17) ** 2) && ROCKS.every(r => edge(r.poly, x, z) > 5) && TENNIS.every(t => edge(t.poly, x, z) > 18) && edge(pad, x, z) > 16 && PAVED.every(p => edge(p, x, z) > 6);
  for (let i = 0; i < 1500; i++) { const x = -285 + rnd() * 470, z = -235 + rnd() * 470; if (WOODS.some(p => edge(p, x, z) < -3) && clear(x, z)) T.push({ x, z, h: 46 + rnd() * 26, w: 0.8 + rnd() * 0.3, far: Math.hypot(x - 10, z + 20) > 185 }); }
  for (let i = 0; i < 700; i++) { const a = rnd() * 7, r = 250 + rnd() * 230, x = Math.cos(a) * r, z = Math.sin(a) * r; if ((x < -285 || x > 185 || Math.abs(z) > 235) && clear(x, z)) T.push({ x, z, h: 48 + rnd() * 26, w: 0.95, far: 1 }); }
  s.root.add(createLeafyTrees(hf, T)); s.trees = T;

  s.ground = createLand(hf, { rocks: ROCKS, paths: PATHS, paved: PAVED, woods: WOODS }, [-285, -235, 470]); s.root.add(s.ground, meshes(b.geometries()), meshes(s.wire.geometries()));
  s.halos = []; const L = N.createHalos(s.lampPts, { size: 9 }); L.userData.lamp = 1; const W = N.createHalos(s.warmPts, { color: '#ffb861', size: 3.2, strength: 0.8 }); s.halos.push(L, W); s.root.add(L, W);
  s.cams = [cam('From the air', [152.2, 139.1, -134.2], [-13.3, 0, 1.8], 30), cam('From the lawn', [-59, 8.4, 50], [-55, 6.9, 0], 62), cam('Between the courts', [0.4, H + 5.6, 26], [0.6, H + 3.6, -30], 66), cam('Court 1', [-56.1, H + 5.6, 33.4], [-56.1, H + 2.3, -2], 62), cam('From below', [48, -1.5, -88], [18, 7, -16], 58), cam('Clubhouse', [-27, 13, 41], [-80, 14, 92], 50), cam('From the end deck', [37.6, H + 5.7, -34], [31, -9, -130], 66), cam('Straight down', [-20, 400, 25.1], [-20, 0, 25], 45)];
  s.walk = [-43, 62.5, -1.0]; s.target = V(0, 4, 20); s.reach = 150; return s;
}

// Fox Meadow Tennis Club, Scarsdale, NY: a real club, laid out by measuring three satellite views together.
// x runs across the paddle courts and z along them, in feet, from the middle of the centre court. -z points to the clubhouse, about 112 degrees on the compass.
// docs/FOX_MEADOW.md says what was measured, what was read from pictures and what is a guess.
import * as THREE from 'three';
import { Batch, meshes, U, DECK_H as H, boardDeckMaterial } from './kit.js';
import { wall, lantern, furnish, holes, snowSlab } from './hut.js';
import { rng } from './textures.js';
import * as N from './nature.js';
import * as P from './props.js';
import { groundFrom, stoneWall, edge } from './summer.js';
import { banked, createSnowLand, fieldstone, clapboard, hedge, stands, crowd } from './winter.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), cam = (name, p, t, fov) => ({ name, p, t, fov }), RAD = Math.PI / 180;

/* ------------------------------------------------------------ the plan, in feet */
// middle of each net. 1 is the court beside the stands, nearest the clubhouse. The club lights six of its nine; no lamps show over the last column
const COURTS = [[-40.6, -65.7], [-40.6, 0], [-40.6, 65.4], [5, -65.7], [0, 0], [-0.2, 65.4], [38.6, -65.7], [40.4, 0], [40.4, 65.4]], LIT = 6;
const EAST = 55.8, WEST = -56, NORTH = -96, SOUTH = 95.8;
const DECKS = [ // decking between and beside the courts: x0, z0, x1, z1
  [-25.2, NORTH, -10.4, -35.3], [-25.2, -35.3, -15.4, SOUTH], [20.4, NORTH, 23.2, -35.3], [15.4, -35.3, 25, SOUTH], // up between the columns
  [WEST, -35.3, -25.2, -30.4], [-15.4, -35.3, 15.4, -30.4], [25, -35.3, EAST, -30.4], [WEST, 30.4, -25.2, 35], [-15.4, 30.4, 15.4, 35], [25, 30.4, EAST, 35], // across between the rows
  [-65, -69, WEST, 35], [-67.2, -69, -65, -65.2], [-82, -38.4, -65, -31.4], [-79, 29.4, -65, 35]]; // along the stands, and the two ways in from the parking
const STANDS = [{ z0: -65, z1: -41, rows: 5, color: '#5b9788' }, { z0: -27.5, z1: 17, rows: 5, color: '#9b9588' }]; // front edge at x = -65, rising to the west
const TENNIS = [ // fence corners, height, turn, and the middle of each court
  { poly: [[-288, -152], [-170, -166], [-139, 88], [-252, 101]], y: 2.9, turn: -7.1, courts: [[-224, -131.8], [-217.8, -81.6], [-211.7, -31.6], [-205.6, 18.4], [-199.5, 68.3]] },
  { poly: [[-303, -229], [-186, -238], [-181, -178], [-298, -172]], y: 9.1, turn: -4.1, courts: [[-239.6, -202.9]] }];
const PATHS = [
  { w: 5.4, line: [[-87, -74], [-84.5, -90], [-85, -101], [-89, -112], [-95, -120], [-99.5, -126]] }, { w: 5, line: [[-103, -129], [-74, -129.5]] }, { w: 5.4, line: [[-137, -72], [-138, -94]] }, { w: 3.4, line: [[-140, -88], [-150, -106], [-153, -140]] },
  { w: 4.2, line: [[-85, -86], [-76, -76], [-69.5, -68], [-64, -67.5]] }, { w: 7, line: [[-94, -35], [-80, -35]] }, { w: 6, line: [[-88, 32], [-78, 32.2]] }, { w: 5, line: [[-21, 104], [-24, 116], [-44, 126], [-72, 124]] }];
const PAVED = [[[-152, -75], [-88, -77], [-97, -46], [-86, 0], [-80, 42], [-76, 82], [-71, 99], [-66, 124], [-72, 134], [-92, 128], [-120, 151], [-160, 156], [-215, 160], [-300, 164], [-300, 142], [-214, 137], [-182, 130], [-152, 121], [-134, 107], [-128, 88], [-134, 40], [-139, -10], [-143, -52]]];
const TERRACE = [[-74, -131], [-51, -133], [-50, -122.5], [-73, -122.5]];
const WOODS = [[[-40, -300], [-36, -168], [18, -174], [58, -160], [64, -100], [62, 130], [150, 200], [180, -300]], [[-40, -160], [-46, -300], [-190, -300], [-182, -240], [-165, -186], [-98, -170], [-70, -164]], [[-292, -300], [-306, -236], [-300, -160], [-290, -100], [-262, 104], [-400, 170], [-400, -300]], [[-262, 104], [-140, 92], [-140, 100], [-262, 116]],
  [[-60, 136], [64, 128], [150, 200], [120, 300], [-60, 300]], [[-190, 170], [-120, 158], [-82, 138], [-60, 160], [-60, 300], [-190, 300]]];
const BANK = [[-70.5, -70.5], [-64, -76], [-61.5, -90], [-57.5, -98.8], [-48, -100], [-26.5, -99.6]], LAWN = [[-74, -107.6], [-68, -109], [-60, -115.6], [-54, -117.6], [-48, -119.6], [-44, -126], [-42.5, -134]];
const HOUSE = { x: -109.6, z: -101.6, turn: 4.5 * RAD, floor: 9 }; // the corner of the stone gable towards the courts
const SPOTS = [ // heights the land passes through. 3.5 is the level of the paddle courts
  [-139, -78, 5.6], [-120, -78, 5.4], [-104, -78, 5.5], [-88, -78, 5.6], [-138, -50, 4.4], [-100, -50, 4], [-120, -20, 3.6], [-92, -34, 3.5], [-125, 20, 3], [-90, 5, 2.9], [-100, 42, 2.2], [-128, 50, 2.4], [-82, 32, 2.6], [-110, 65, 1.6], [-85, 66, 2.1], [-85, 92, 1.1], [-76, 112, 0.7], [-120, 100, 1.1], [-150, 122, 1], [-180, 134, 1], [-214, 148, 1], [-300, 154, 1],
  [-72, 48, 2], [-70, 70, 1.6], [-64, 90, 0.3], [-78, 0, 2.8], [-76, -20, 3], [-78, -52, 3.6], [-68, 20, 2],
  [-85, -100, 7.4], [-100, -122, 8.4], [-88, -129, 8.7], [-78, -122, 8.2], [-70, -120, 7.8], [-80, -110, 7.2], [-70, -111, 6.6], [-66, -104, 6], [-60, -110, 6.1], [-75, -95, 5.8], [-72, -84, 5.1], [-66, -78, 4.7], [-73, -70, 4.2], [-62, -128, 8.6], [-52, -128, 8.6], [-50, -114, 5.9], [-50, -103, 5.6], [-36, -103, 4.8], [-28, -103, 3.9], [-18, -100, 3.2], [-15, -110, 2.9], [-30, -118, 4.4], [-38, -132, 6], [-28, -132, 4.7], [-20, -142, 4], [-30, -152, 6], [-8, -130, 3.6], [0, -150, 3.6], [16, -130, 3.3], [40, -132, 3], [8, -108, 2.1], [40, -106, 2.1], [30, -160, 3.4], [55, -120, 2.4],
  [60, -80, 1.4], [61, -40, 0.8], [61, 0, 0.4], [61, 50, 0.1], [60, 90, -0.6], [76, 0, -1], [80, 60, -1.6], [80, -70, 0.4], [110, 20, -3], [42, 102, -1.1], [0, 102, -0.9], [-21, 105, -1], [-44, 101, -0.5], [0, 125, -1.1], [-48, 122, -0.8], [40, 126, -1.3], [-20, 150, -1], [30, 160, -1.6], [-60, 140, -0.4],
  [-120, -92, 7], [-105, -92, 7], [-150, -90, 6.5], [-146, -78, 5.8], [-152, -108, 6.8], [-156, -132, 7.6], [-158, -160, 8.6], [-160, -186, 10], [-110, -196, 10.4], [-60, -166, 9.4], [-66, -145, 8.8], [-46, -150, 7.6], [-70, -214, 11], [-150, -216, 11.4], [0, -190, 5], [44, -184, 3.4],
  [-143, 0, 3.3], [-150, -60, 4], [-138, 70, 2.8], [-200, 108, 3.4], [-250, 110, 3.4], [-200, 122, 1.6], [-240, -170, 7.6], [-300, -60, 2.6], [-290, 50, 2.4], [-320, -130, 6]];

/* ------------------------------------------------------------ small builders */
const quad = (b, k, x0, z0, x1, z1, y, color) => b.poly(k, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], { color });
function fence(s, hf, line, h, { color = '#1d2b25', gap = 10, y } = {}) { // chain link on posts
  const b = s.b, k = { color }; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / gap)), run = L / n; s.walls.push([ax, az, bx, bz]);
    for (let j = 0; j <= n; j++) { const at = (t) => [ax + (bx - ax) * t, az + (bz - az) * t], g = (p) => y ?? hf(...p), p = at(j / n); if (j < n || i === line.length - 1) b.rod('metal', [p[0], g(p) - 0.6, p[1]], [p[0], g(p) + h, p[1]], 0.1, { seg: 6, ...k }); if (j === n) continue; const q = at((j + 1) / n), y0 = g(p), y1 = g(q); b.bar('metal', [p[0], y0 + h, p[1]], [q[0], y1 + h, q[1]], 0.12, 0.12, k); s.wire.poly('wire', [[p[0], y0 + 0.1, p[1]], [q[0], y1 + 0.1, q[1]], [q[0], y1 + h, q[1]], [p[0], y0 + h, p[1]]], { uv: (v) => [(Math.hypot(v[0] - p[0], v[2] - p[1]) > run / 2 ? run : 0) / 1.6, v[1] / 1.6] }); } }
}
function tennis(s, hf, T) { // put away for the winter: no nets, the lines only where the wind has cleared them
  const b = s.b, a = -T.turn * RAD; fence(s, hf, [...T.poly, T.poly[0]], 10, { y: T.y });
  T.courts.forEach(([x, z], n) => { const m = new THREE.Matrix4().makeRotationY(a).setPosition(x, T.y, z), r = rng(40 + n + T.y), line = (x0, z0, x1, z1) => { const L = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)), k = Math.round(L / 3); for (let i = 0; i < k; i++) if (N.vnoise((x + x0) * 0.05 + i * 0.35, (z + z0) * 0.05 + n) + r() * 0.25 > 0.66) { const t = (i + 0.5) / k; b.box('solid', (x1 - x0) / k + 0.25, 0.02, (z1 - z0) / k + 0.25, x0 + (x1 - x0) * t, 0.16, z0 + (z1 - z0) * t, { m, color: '#e4e6e2', skip: ['-y', '+x', '-x', '+z', '-z'] }); } };
    for (const e of [-1, 1]) { line(-39, e * 18, 39, e * 18); line(-39, e * 13.5, 39, e * 13.5); line(e * 39, -18, e * 39, 18); line(e * 21, -13.5, e * 21, 13.5); b.rod('metal', [0, -0.3, e * 21], [0, 3.5, e * 21], 0.13, { m, color: '#1d2b25' }); } line(-21, 0, 21, 0); });
}
function lampPost(s, x, z, y, h, dir) { const k = { color: '#26332d' }, b = s.b; b.rod('metal', [x, y, z], [x, y + h, z], 0.28, { r1: 0.18, seg: 8, ...k }); for (const e of [-1, 1]) { const c = Math.sin(dir) * e, d = Math.cos(dir) * e; b.bar('metal', [x, y + h - 0.6, z], [x + c * 3, y + h, z + d * 3], 0.14, 0.14, k); b.box('metal', 1.1, 0.45, 2.2, x + c * 3.8, y + h, z + d * 3.8, { ry: dir, ...k }); } }

/* ------------------------------------------------------------- the clubhouse */
// Local x to the courts' right, z towards the courts, floor at 0. The stone hall runs back from its gable at z = 0, the white wing stands off to the right of it.
function clubhouse() {
  const b = new Batch(), halos = [], roof = '#7f7a74', trim = '#efeee9', white = '#e9e9e4', door = '#27302f', G = new THREE.Group();
  const stoneSt = { mat: 'field', color: '#ffffff', trim, door }, clapSt = { mat: 'solid', color: white, trim, door }, win = (u, w, y, h, cols = 2, rows = 3) => ({ t: 'win', u, w, y, h, cols, rows });
  // a gable roof whose ridge runs along the middle of (w, 2 * half), turned so that the ridge lies along local x or z
  const gable = (cx, cz, w, half, eave, ridge, { over = 1.3, rake = 1, along = 'x', snow = [0.92, 0.92], seed = 4 } = {}) => {
    const M = new THREE.Matrix4().makeRotationY(along === 'z' ? Math.PI / 2 : 0).setPosition(cx, 0, cz), pitch = (ridge - eave) / half, a = Math.atan(pitch), run = half + over, L = run / Math.cos(a), W = w + rake * 2;
    for (const [i, e] of [[0, 1], [1, -1]]) { const m = new THREE.Matrix4().makeRotationX(e * a).setPosition(0, ridge - run / 2 * pitch + 0.2, e * run / 2).premultiply(M); b.box('shingle', W, 0.32, L, 0, 0, 0, { m, color: roof }); for (const q of [-1, 1]) b.box('solid', 0.14, 0.6, L + 0.1, q * (W / 2 + 0.04), -0.1, 0, { m, color: trim }); b.box('solid', W + 0.2, 0.46, 0.16, 0, -0.08, e * (L / 2 + 0.05), { m, color: trim });
      const l = L * snow[i]; snowSlab(b, W - 0.2, l - 0.1, 0.42, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.15, -e * (L - l) / 2)), seed + i); }
    b.box('snow', W - 0.4, 0.3, 0.9, 0, ridge + 0.62, 0, { m: M, color: '#eef3fa' }); };
  const tri = (k, pts, color) => { b.poly(k, pts, { color }); b.poly(k, [...pts].reverse(), { color }); };

  // the stone hall, 30.6 ft across and about 75 ft long
  const w = 30.6, D = 75, E = 8.7, R = 18.2, mid = -w / 2, right = [win(8, 3.4, 2.4, 4.6, 2, 4), { t: 'door', u: 18.6, w: 5.6, h: 7, wide: 1 }, win(60, 3.4, 2.4, 4.6)], front = [win(5.2, 2.7, 2.6, 4.3), win(26.2, 2.7, 2.6, 4.3)], left = [win(20, 3, 2.6, 4.2), win(34, 3, 2.6, 4.2), win(48, 3, 2.6, 4.2), win(62, 3, 2.6, 4.2)];
  wall(b, [-w, 0], [0, 0], E, front, stoneSt); wall(b, [0, 0], [0, -D], E, right, stoneSt); wall(b, [0, -D], [-w, -D], E, [win(10, 3, 2.6, 4.2), win(21, 3, 2.6, 4.2)], stoneSt); wall(b, [-w, -D], [-w, 0], E, left, stoneSt);
  for (const z of [0.25, -D - 0.25]) tri('field', [[-w - 0.25, E - 0.1, z], [0.25, E - 0.1, z], [mid, R + 0.1, z]], '#ffffff'); gable(mid, -D / 2, D, w / 2, E, R, { along: 'z', snow: [0.8, 0.96], seed: 5 });
  b.box('field', w + 1, 5, D + 1, mid, -2.5, -D / 2, { uvw: 1 });
  // the big chimney up the middle of the gable, stepped in at the eaves
  { const x = -12.5, c = '#c3c8cf'; b.box('field', 10.4, 11.5, 3, x, 1.2, 1.6, { uvw: 1, color: c }); for (let i = 0; i < 4; i++) b.box('field', 9.8 - i * 0.7, 0.6, 2.9 - i * 0.05, x, 7.2 + i * 0.6, 1.5, { uvw: 1, color: c }); b.box('field', 7, 15, 2.8, x, 13.4, 1.45, { uvw: 1, color: c }); b.box('solid', 7.5, 0.45, 3.4, x, 21, 1.45, { color: '#77736d' }); for (const e of [-1.6, 1.6]) b.rod('solid', [x + e, 21.2, 1.45], [x + e, 22.2, 1.45], 0.5, { color: '#8f5a40', seg: 12 }); snowSlab(b, 7.2, 3, 0.3, new THREE.Matrix4().makeTranslation(x, 21.2, 1.45), 3, 0.5); }

  // the white wing: 35 ft along, on a course of fieldstone, with the picture window over the lawn
  const X = 35, Z0 = -28.4, Z1 = -53.4, h = 7.9, T = 14.2, base = 2.2, wf = [win(3.4, 3.2, 2.4, 4.2), { t: 'door', u: 10.4, w: 3, h: 6.9 }, { t: 'win', u: 23.1, w: 13, y: 2.4, h: 3.9, cols: 1, rows: 1 }], wr = [{ t: 'door', u: 7, w: 3, h: 6.9 }, win(17.5, 4, 2.6, 4)], wb = [win(8, 4, 2.8, 3.8), win(22, 4, 2.8, 3.8)];
  for (const [a, c, ops, base_] of [[[0, Z0], [X, Z0], wf, base], [[X, Z0], [X, Z1], wr, 0], [[X, Z1], [0, Z1], wb, 0]]) { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), m = wall(b, a, c, h, ops, clapSt); clapboard(b, m, L, base_, h - 0.3, ops, '#c9cac6'); if (base_) { let u = 0; for (const o of [...ops.filter(o => o.t === 'door'), { u: L, w: 0 }]) { const e = o.u - o.w / 2 - (o.w ? 0.4 : 0); b.box('field', e - u, base_, 0.7, (u + e) / 2, base_ / 2, 0.12, { m, uvw: 1 }); b.box('solid', e - u, 0.16, 0.86, (u + e) / 2, base_ + 0.06, 0.14, { m, color: '#b9b2a6' }); u = o.u + o.w / 2 + 0.4; } } }
  { const x = X + 0.25; tri('solid', [[x, h - 0.1, Z0 + 0.25], [x, h - 0.1, Z1 - 0.25], [x, T + 0.1, (Z0 + Z1) / 2]], white); const m = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(X + 0.02, 0, Z0); for (let y = h; y < T - 0.4; y += 0.46) { const k = (T - y) / (T - h) * 12.5; b.box('solid', k * 2, 0.05, 0.07, 12.5, y, 0.27, { m, color: '#c9cac6' }); } }
  gable(X / 2 - 1, (Z0 + Z1) / 2, X + 2, 12.5, h, T, { snow: [0.74, 0.96], seed: 8 }); b.box('field', X, 5, 25.6, X / 2, -2.5, (Z0 + Z1) / 2, { uvw: 1 });
  for (const x of [15.6, 30.6]) { b.box('solid', 1.3, 4.1, 0.14, x, 4.35, Z0 + 0.38, { color: '#2b3936' }); for (let y = 2.6; y < 6.3; y += 0.3) b.box('solid', 1.0, 0.05, 0.06, x, y, Z0 + 0.47, { color: '#3b4c48' }); } for (const x of [1.0, 5.8]) b.box('solid', 1.1, 4.3, 0.14, x, 4.5, Z0 + 0.38, { color: '#2b3936' });
  b.rod('solid', [33, 5.6, Z0 + 0.3], [33, 5.6, Z0 + 0.42], 0.72, { color: '#22302c', seg: 24 }); b.rod('solid', [33, 5.6, Z0 + 0.4], [33, 5.6, Z0 + 0.46], 0.62, { color: '#efeee9', seg: 24 }); b.box('solid', 0.07, 0.42, 0.03, 33, 5.78, Z0 + 0.48, { color: '#22302c' }); b.box('solid', 0.3, 0.07, 0.03, 32.88, 5.6, Z0 + 0.48, { color: '#22302c' }); // the clock
  // little gabled hoods on brackets, over the wing's door and the way in from the parking
  const hood = (x, y, z, W = 5.4, d = 2.7) => { const p = 1.5; for (const e of [-1, 1]) { const m = new THREE.Matrix4().makeRotationZ(-e * Math.atan(p / (W / 2))).setPosition(x + e * W / 4, y + p / 2 + 0.1, z + d / 2); b.box('shingle', Math.hypot(p, W / 2) + 0.3, 0.16, d + 0.3, 0, 0, 0, { m, color: roof }); b.box('snow', Math.hypot(p, W / 2) + 0.1, 0.26, d + 0.1, 0, 0.2, 0, { m, color: '#eef3fa' }); b.bar('solid', [x + e * (W / 2 - 0.4), y - 1.7, z + 0.2], [x + e * (W / 2 - 0.4), y - 0.1, z + d - 0.3], 0.2, 0.2, { color: trim }); } tri('solid', [[x - W / 2, y, z + d], [x + W / 2, y, z + d], [x, y + p, z + d]], trim); b.box('solid', W, 0.24, 0.2, x, y, z + d, { color: trim }); };
  hood(10.4, 7.5, Z0 + 0.25); lantern(b, 13, 6.2, Z0 + 0.3, [0, 1], halos); lantern(b, 0.3, 6.4, -14.6, [1, 0], halos); lantern(b, 0.3, 6.4, -22.6, [1, 0], halos);

  // the white addition down the far side, with a teal awning over the tennis courts
  { const a = -w - 11, zf = -3, zb = -72, lo = 7.1, hi = 9.2, fr = [{ t: 'door', u: 6.4, w: 3, h: 6.6 }], sd = [win(9, 3, 2.6, 3.6), win(16, 3, 2.6, 3.6), { t: 'door', u: 30, w: 6, h: 6.6, wide: 1 }, win(44, 3, 2.6, 3.6), win(56, 3, 2.6, 3.6), win(62, 3, 2.6, 3.6)];
    const m1 = wall(b, [a, zf], [-w, zf], lo, fr, clapSt), m2 = wall(b, [a, zb], [a, zf], lo, sd, clapSt), m3 = wall(b, [-w, zb], [a, zb], lo, [], clapSt); clapboard(b, m1, 11, 0, lo, fr, '#c9cac6'); clapboard(b, m2, zf - zb, 0, lo, sd, '#c9cac6'); clapboard(b, m3, 11, 0, lo, [], '#c9cac6'); for (const z of [zf + 0.25, zb - 0.25]) tri('solid', [[a, lo - 0.05, z], [-w, lo - 0.05, z], [-w, hi, z]], white);
    const an = Math.atan((hi - lo) / 11), M = new THREE.Matrix4().makeRotationZ(an).setPosition(a + 5, (hi + lo) / 2 + 0.05, (zf + zb) / 2), L = 12.6 / Math.cos(an); b.box('shingle', L, 0.3, zf - zb + 1.6, 0, 0, 0, { m: M, color: roof }); snowSlab(b, L - 0.3, zf - zb + 1.3, 0.4, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.15, 0)), 9); b.box('field', 11, 5, zf - zb, a + 5.5, -2.5, (zf + zb) / 2, { uvw: 1 });
    hood(a + 6.4, 7, zf + 0.25, 5, 3); lantern(b, a + 9.4, 6, zf + 0.3, [0, 1], halos); const y = -2.6; b.box('wood', 6, 0.24, 4.6, a + 6.4, -0.12, zf + 2.5, { color: '#8b8377' }); for (let i = 0; i < 4; i++) b.box('wood', 5, 0.16, 1.1, a + 6.4, -0.65 * (i + 1), zf + 5.3 + i, { color: '#8b8377' }); for (const e of [-1, 1]) { const x = a + 6.4 + e * 2.7; for (const [z, q] of [[zf + 0.6, 0], [zf + 4.6, 0], [zf + 8.6, y]]) b.box('solid', 0.24, 3.4, 0.24, x, q + 1.6, z, { color: '#6d675d' }); b.bar('solid', [x, 3.1, zf + 0.4], [x, 3.1, zf + 4.7], 0.2, 0.2, { color: '#6d675d' }); b.bar('solid', [x, 3.1, zf + 4.7], [x, y + 3.2, zf + 8.7], 0.2, 0.2, { color: '#6d675d' }); }
    const teal = '#4fa39a', z0 = -14, z1 = -37, x1 = a - 6; b.bar('solid', [(a + x1) / 2, 6.4, z0], [(a + x1) / 2, 6.4, z1], 6.4, 0.1, { color: teal }); for (const z of [z0, (z0 + z1) / 2, z1]) b.rod('metal', [x1 + 0.3, -2, z], [x1 + 0.3, 6.4, z], 0.1, { color: '#dfe2df' }); b.box('solid', 0.06, 0.8, z0 - z1, x1 + 0.2, 6, (z0 + z1) / 2, { color: teal }); b.box('snow', 5.6, 0.2, z0 - z1 - 0.6, (a + x1) / 2, 6.55, (z0 + z1) / 2, { color: '#eef3fa' }); }

  // rooms seen through the glass
  const rooms = [[w - 0.8, 40, mid, -20.4, { front: holes(front, w), right: holes(right.slice(0, 2), 40).map(q => q) }, { fire: false, wall: '#b98a5a' }], [X - 0.8, 24.2, X / 2, (Z0 + Z1) / 2, { front: holes(wf, X), back: holes(wb, X), right: holes(wr, 25) }, { fire: false, wall: '#d8c7a6', noPegs: true }]];
  G.add(meshes(b.geometries(), { override: { field: fieldstone() } })); for (const [rw, rd, x, z, hs, o] of rooms) { const q = new Batch(); furnish(q, rw, rd, 7.8, { holes: hs, ...o }); const m = meshes(q.geometries()); m.position.set(x, 0, z); G.add(m); }
  return { group: G, halos };
}
function flag(b, x, y, z) { b.rod('metal', [x, y, z], [x, y + 27, z], 0.16, { r1: 0.09, seg: 8, color: '#e6e6e2' }); b.add('metal', new THREE.SphereGeometry(0.26, 10, 8), new THREE.Matrix4().makeTranslation(x, y + 27.2, z), '#c9a64a');
  const W = 7, h = 3.8, n = 12, at = (u, v) => [x + 0.15 + u * W * 0.93, y + 26.4 - v * h - u * u * 0.9, z + Math.sin(u * 7 + v) * 0.42 * u]; for (let i = 0; i < n; i++) for (let j = 0; j < 13; j++) { const c = j < 7 && i < n * 0.42 ? '#26345f' : j % 2 ? '#e9e7e0' : '#a32638', q = [at(i / n, (j + 1) / 13), at((i + 1) / n, (j + 1) / 13), at((i + 1) / n, j / 13), at(i / n, j / 13)]; b.poly('solid', q, { color: c }); b.poly('solid', [...q].reverse(), { color: c }); } }

/* ------------------------------------------------------------- the place */
export function foxmeadow(Site) {
  const s = new Site(), b = s.b; s.wire = new Batch(); s.haze = [360, 1200]; s.bearing = (a) => 92 - (a - 48) * 0.38; // a winter sun: high over the far courts at noon, down behind the parking in the evening
  const c = Math.cos(HOUSE.turn), n = Math.sin(HOUSE.turn), out = (x, z) => [HOUSE.x + x * c + z * n, HOUSE.z - x * n + z * c];
  const land = groundFrom({ flat: 300, spots: SPOTS, lids: [[(WEST + EAST) / 2, 0, (EAST - WEST) / 2, 96.4, H - 1.5, 3], [-60.5, -17, 4.5, 52.4, H - 1.3, 3], [-70, -53, 6, 12.4, H - 0.9, 1.5], [-70, -5, 6, 22.6, H - 0.9, 1.5]], pads: [...TENNIS.map(t => ({ poly: t.poly, y: t.y, soft: 8 })), { poly: [out(-42.5, -4), out(-31, -4), out(-31, 0.5), out(1, 0.5), out(1, -28), out(36, -28), out(36, -54), out(1, -76), out(-42.5, -74)], y: HOUSE.floor - 0.5, soft: 4.5 }, { poly: TERRACE, y: HOUSE.floor - 0.3, soft: 5 }] });
  const hf = s.hf = banked(land, PAVED, 1.1);

  // nine courts, all level with each other
  COURTS.forEach(([x, z], i) => { const col = i / 3 | 0, doors = col === 2 ? ['-x'] : i === 2 ? ['+x'] : ['+x', '-x']; s.court(x, z, { scheme: 'foxmeadow', doors, struts: [], deckSides: i === 2 ? ['+x'] : col === 2 ? ['-x'] : ['+x', '-x'], lights: i < LIT, number: i + 1, at: 'fox' + i, open: 0.9, grade: (u, v) => Math.min(hf(x + u, z + v) - H, -1.2) }); });
  { // pickleball lines, as on the satellite pictures: orange on court 1, white on the centre court
    const lines = (i, color) => { const [x, z] = COURTS[i], put = (w, d, u, v) => b.box('solid', w, 0.012, d, x + u, H + 0.012, z + v, { color, skip: ['-y', '+x', '-x', '+z', '-z'] }); for (const e of [-1, 1]) { put(20, 0.17, 0, e * 7.4); put(0.17, 10, 0, e * 17); } }; lines(0, '#c98d54'); lines(4, '#c9d0d2'); }

  // the decking, on skirting that follows the ground
  const tops = new Batch(), rim = { color: '#1c2b25' }, skirtAt = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az); b.bar('metal', [ax, H - 0.4, az], [bx, H - 0.4, bz], 0.25, 0.7, rim); for (let d = 0.5; d < L; d++) { const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L, y = Math.min(hf(x, z), H - 1) - 0.4; b.box('wood', 0.98, H - 0.7 - y, 0.1, x, (H - 0.7 + y) / 2, z, { ry: Math.atan2(-(bz - az), bx - ax), color: '#33564a', flat: 1 }); } };
  for (const r of DECKS) { quad(tops, 'solid', ...r, H - 0.02, '#ffffff'); s.floors.push([...r, H]); }
  for (const l of [[-25.2, SOUTH, -15.4, SOUTH], [15.4, SOUTH, 25, SOUTH], [-10.4, NORTH, -25.2, NORTH], [23.2, NORTH, 20.4, NORTH], [WEST, -69, -65, -69], [-65, 35, WEST, 35], [-82, -31.4, -65, -31.4], [-65, -38.4, -82, -38.4], [-79, 35, -65, 35], [-65, 29.4, -79, 29.4], [EAST, -30.4, EAST, -35.3], [EAST, 35, EAST, 30.4]]) skirtAt(...l);
  { const m = new THREE.Mesh(tops.geometries().solid, boardDeckMaterial('#6fa899', 1, 0.75)); m.receiveShadow = true; s.root.add(m); }
  const R = { color: '#24382f', top: '#33564a', cables: 6 }; for (const l of [[[15.6, 95.5], [24.8, 95.5]], [[20.6, -95.8], [23, -95.8]], [[-10.6, -95.8], [-14.6, -95.8]], [[-60.8, -68.8], [-56.2, -68.8]], [[-64.8, 34.8], [-56.2, 34.8]], [[55.6, -30.6], [55.6, -35]], [[55.6, 30.6], [55.6, 34.8]], [[-81.8, -31.6], [-65.2, -31.6], [-65.2, -28]], [[-81.8, -38.2], [-65.2, -38.2], [-65.2, -40.6]], [[-78.8, 34.8], [-65.2, 34.8]], [[-78.8, 29.6], [-65.2, 29.6], [-65.2, 17.6]]]) s.rail(l, H, R);
  // steps down to the lawn at the road end
  { const x = -21, y = hf(x, 104), f = new Batch(), w = 6.6, k = 9; P.steps(f, x, SOUTH, 0, w, H - y, { n: k }); const g = meshes(f.geometries()); g.position.y = y; s.root.add(g); const L = 1.05 * (k - 1) + 0.3; s.ramps.push([x - w / 2, SOUTH, x + w / 2, SOUTH + L, 'z', H, y]); for (const e of [-1, 1]) { s.walls.push([x + e * (w / 2 + 0.1), SOUTH, x + e * (w / 2 + 0.1), SOUTH + L]); s.rail([[x + e * (w / 2 + 0.3), 95.5], [x + e * 4.6, 95.5]], H, R); } }

  // the stands: beside court 1, beside court 2, and a few rows on the deck between courts 1 and 4
  for (const q of STANDS) { const m = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-65, H, (q.z0 + q.z1) / 2), L = q.z1 - q.z0; stands(b, m, L, q.rows, { color: q.color, foot: -3.6 }); s.walls.push([-65, q.z0, -65, q.z1], [-65, q.z0, -77, q.z0], [-65, q.z1, -77, q.z1], [-77, q.z0, -77, q.z1]); }
  stands(b, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-22.4, H, -86.5), 17, 3, { color: '#5b9788', foot: 0, rise: 0.8, tread: 2.1, back: false }); s.walls.push([-22.4, -95, -22.4, -78], [-16.1, -95, -16.1, -78], [-22.4, -78, -16.1, -78], [-22.4, -95, -16.1, -95]);
  { const r = rng(17), people = [], sit = (row, z, o = {}) => people.push({ at: [-65 - row * 2.4 - 0.2, H + row * 1.05, z], face: Math.PI / 2, look: Math.PI / 2 + (r() - 0.5) * 0.9, sit: 1, s: 0.94 + r() * 0.12, ...o }); // watching court 1
    for (const [row, z] of [[1, -62], [1, -59.6], [2, -55.2], [3, -57.6], [3, -55.1], [4, -61], [0, -51.5], [2, -48.6], [2, -46.2], [4, -50.3], [4, -47.8], [3, -43.4], [1, -44.6]]) sit(row, z);
    people.push({ at: [-59.4, H, -71.6 + 5], face: 1.75, s: 1.02, coat: 5 }, { at: [-60.4, H, -31.6], face: 2.5, s: 0.97, coat: 0 }, { at: [-62.4, H, -30.6], face: 2.1, s: 1.03, coat: 2 }); s.root.add(crowd(people)); }
  for (const [x, z, ry] of [[-24, -52, Math.PI / 2], [-24, 12, Math.PI / 2], [-24, 52, Math.PI / 2], [16.6, 8, Math.PI / 2], [16.6, 74, Math.PI / 2]]) P.bench(b, x, H, z, ry, 5); P.shovel(b, -11.2, H, -50, -Math.PI / 2, 0.14); P.shovel(b, -57, H, -24, Math.PI / 2, 0.14);

  for (const t of TENNIS) tennis(s, hf, t); for (const [x, z] of [[-221, -106.5], [-214.8, -56.5], [-208.6, -6.4], [-202.5, 43.5]]) lampPost(s, x, z, 2.9, 26, 83 * RAD);
  // hedges: between the tennis and the parking, and along the road
  hedge(b, hf, [[-149, -70], [-143, -20], [-140, 25]], 7, 4.6, '#4a4a30', 2); hedge(b, hf, [[-139.4, 29], [-136, 60], [-132.5, 86]], 7, 4.8, '#4a4a30', 5); hedge(b, hf, [[-139, 95], [-190, 101], [-252, 108]], 9, 6.4, '#3d432c', 7); s.walls.push([-149, -70, -132.5, 86], [-139, 95, -252, 108]);
  // the tank that feeds the heaters under the decks
  { const y = hf(-44, 108); b.rod('metal', [-50, y + 3, 108], [-38, y + 3, 108], 1.75, { color: '#d9dcda', seg: 22 }); for (const x of [-50, -38]) b.add('metal', new THREE.SphereGeometry(1.75, 18, 12).scale(0.6, 1, 1), new THREE.Matrix4().makeTranslation(x, y + 3, 108), '#d9dcda'); for (const x of [-47, -41]) b.box('solid', 0.8, 1.8, 3, x, y + 0.7, 108, { color: '#8d8f8b' }); b.rod('metal', [-44, y + 4.6, 108], [-44, y + 5.3, 108], 0.5, { color: '#c3c7c4', seg: 14 }); snowSlab(b, 11, 1.8, 0.35, new THREE.Matrix4().makeTranslation(-44, y + 4.6, 108), 6, 0.6); b.box('wood', 15, 0.3, 4.6, -45, y + 1.5, 101.6, { color: '#5b9788' }); s.walls.push([-52, 106, -36, 106], [-36, 106, -36, 110], [-52, 110, -36, 110], [-52, 106, -52, 110]); }

  // the clubhouse, its terrace and flagpole
  { const h = clubhouse(); h.group.position.set(HOUSE.x, HOUSE.floor, HOUSE.z); h.group.rotation.y = HOUSE.turn; s.root.add(h.group); h.group.updateMatrixWorld(true); h.halos.forEach(p => s.warmPts.push(p.applyMatrix4(h.group.matrixWorld))); { const p = out(17.5, -41); U.uHut.value.set(p[0], p[1], 17, 12); }
    for (const q of [[[-42, -1], [0.5, 0.5], [0.5, -28], [35.5, -28], [35.5, -54], [0.5, -54], [0.5, -75.5], [-42, -75.5]]]) q.forEach((p, i) => s.walls.push([...out(...p), ...out(...q[(i + 1) % q.length])])); s.smokes.push(V(...((p) => [p[0], HOUSE.floor + 22.4, p[1]])(out(-12.5, 1.4)))); }
  { const y = HOUSE.floor - 0.28; b.poly('field', [...TERRACE].reverse().map(p => [p[0], y, p[1]]), { color: '#8d8f94' }); stoneWall(b, () => y - 0.3, [[-66, -122.6], [-52, -122.8], [-51, -128]], { seed: 8, h: 2 }); b.box('field', 4.6, 3.6, 2.6, -58, y + 1.7, -130.4, { uvw: 1 }); b.box('metal', 2.8, 1.5, 1.9, -58, y + 4, -130.4, { color: '#3b4043' }); b.box('snow', 3, 0.3, 2.1, -58, y + 4.9, -130.4, { color: '#eef3fa' }); for (const [x, z, a] of [[-68.6, -127.6, 0.4], [-65, -128.6, 0], [-61.8, -126.4, -0.6]]) P.adirondack(b, x, y, z, a, '#2f5a49'); flag(b, -75.6, hf(-75.6, -124.7), -124.7); }
  const W = { tone: ['#a89880', '#8d8172', '#b8a88e', '#7f766b', '#9c8a72'] }; stoneWall(b, hf, LAWN, { seed: 5, h: 1.6, ...W }); stoneWall(b, (x, z) => Math.min(hf(x, z), H - 1), BANK, { seed: 9, h: 3.1, w: 1.9, ...W }); for (const l of [LAWN, BANK]) for (let i = 1; i < l.length; i++) { s.walls.push([...l[i - 1], ...l[i]]); const [p, q] = [l[i - 1], l[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), up = l === LAWN ? 1.75 : 3.35, y = (e) => (l === LAWN ? hf(...e) : Math.min(hf(...e), H - 1)) + up; const A = V(p[0], y(p), p[1]), B = V(q[0], y(q), q[1]), z = B.clone().sub(A).normalize(), x = V(0, 1, 0).cross(z).normalize(); snowSlab(b, 1.7, L + 0.6, 0.4, new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(A.add(B).multiplyScalar(0.5)), 20 + i, 0.6); }

  // shrubs under snow
  const bush = (x, z, r, color) => { const g = new THREE.SphereGeometry(r, 16, 11), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = 0.85 + 0.3 * N.vnoise(q.getX(i) * 1.7 + x, q.getZ(i) * 1.7 + q.getY(i) * 1.3 + z); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k * 0.82, q.getZ(i) * k); } g.computeVertexNormals(); const y = hf(x, z) + r * 0.4, t = g.clone().scale(0.97, 0.94, 0.97), a = t.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) < r * 0.16) a.setY(i, a.getY(i) - r * 0.35); b.add('solid', g, new THREE.Matrix4().makeTranslation(x, y, z), color); b.add('snow', t, new THREE.Matrix4().makeTranslation(x, y + r * 0.14, z), '#eef3fa'); };
  for (let i = 0; i < 12; i++) { const p = out(-29 + i * 2.55, 6.2 + (i % 3) * 1.6); bush(p[0], p[1], 1.2 + N.hash(i, 3) * 0.9, ['#3c4a30', '#4d4a33', '#394530'][i % 3]); } for (let i = 0; i < 5; i++) { const p = out(4.4 + (i % 2), -4 - i * 3.1); bush(p[0], p[1], 1 + N.hash(i, 5) * 0.7, '#3c4a30'); } for (const [x, z, r] of [[-68, 44, 3], [-66, 52, 3.4], [-67, 62, 3.2], [-65, 72, 3.4], [-64, 82, 3.6], [-62, 91, 3.2], [-70, 24, 2.4]]) bush(x, z, r, '#33422d');

  s.root.add(s.ground = createSnowLand(hf, { rocks: TENNIS.map(t => ({ poly: t.poly })), paths: PATHS, paved: PAVED, woods: WOODS }, [-400, -300, 600]));
  // trees: the ones that can be told apart where they stand, then woodland filled in. Evergreens as [x, z, height]
  const PINES = [[-9, 111, 15], [-64, 99, 20], [-20, -176, 58], [14, -186, 62], [-42, -196, 66], [-74, -204, 70], [-122, -192, 64], [-150, -214, 58], [52, -172, 54], [66, -146, 50], [67, -112, 46], [70, -76, 52], [73, -44, 48], [77, -12, 54], [75, 22, 46], [78, 56, 52], [74, 92, 50], [72, 122, 44], [-100, -186, 52], [-300, -88, 50], [-286, -178, 56], [-278, 118, 44], [-96, 170, 42], [-54, 172, 46], [-10, 174, 40], [36, 168, 48]];
  const BARE = [[-79.5, -45, 50], [-81.5, 23.5, 48], [-105.5, -123.5, 66], [32, 114, 36], [-48.5, -142, 20], [-66, -152, 48], [-34, -166, 56], [4, -172, 50], [38, -168, 52], [70, 8, 50], [68, 72, 46], [-72, 146, 44], [-104, 166, 46], [-34, 156, 40], [-290, -30, 50], [-278, 30, 46], [-296, -130, 52], [-176, -196, 48], [66, -128, 46], [-6, 150, 38]];
  const blocked = (x, z, m) => PAVED.some(p => edge(p, x, z) < m) || TENNIS.some(t => edge(t.poly, x, z) < m), woods = (x, z) => WOODS.some(p => edge(p, x, z) < -4) || Math.hypot(x + 60, z) > 330;
  s.root.add(N.createTrees({ hf, seed: 12, near: 95, far: 190, maples: 60, rIn: 100, rMid: 270, rOut: 470, plant: PINES, bare: BARE, airy: true, ok: (x, z) => woods(x, z) && !blocked(x, z, 14) && !(x > -60 && x < 60 && z > -160 && z < 130) }));

  s.root.add(meshes(b.geometries(), { override: { field: fieldstone() } }), meshes(s.wire.geometries())); s.halos = []; const A = N.createHalos(s.lampPts, { size: 9 }); A.userData.lamp = 1; const B = N.createHalos(s.warmPts, { color: '#ffb861', size: 3.2, strength: 0.8 }); s.halos.push(A, B); s.root.add(A, B); s.smokes = s.smokes.map(p => { const q = N.createSmoke(p); s.root.add(q); return q; });
  s.cams = [cam('From the air', [74, 170, 226], [-46, 0, -12], 40), cam('Court 1 and the stands', [-55, 25, -25], [-56, 5.4, -80], 55), cam('From the stands', [-74.6, H + 10.6, -39], [-41, 2.5, -68], 62), cam('Clubhouse', [-58, 11.5, -84], [-96, 13, -126], 58), cam('Between the courts', [-20.4, H + 5.6, 90], [-20.4, H + 3.6, 20], 62), cam('Court 1', [-40.6, H + 5.6, -38.4], [-40.6, H + 2.6, -78], 64), cam('Nine courts', [88, 122, -150], [-14, 0, 2], 42), cam('Tennis courts', [-134, 22, 112], [-214, 2, -40], 52), cam('Straight down', [-60, 470, -30.1], [-60, 0, -30], 45)];
  s.walk = [-86, -88, -2.3]; s.target = V(-45, 4, -30); s.reach = 165; s.opens = ['low-sun']; return s;
}

// One regulation platform tennis court. Local origin is the middle of the net, on the deck surface.
// x runs across the 30 ft width, z along the 60 ft length. Numbers come from the platform-tennis-images repo.
import * as THREE from 'three';
import { Batch, meshes, materials, courtDeckMaterial, SCHEMES, DECK_H } from './kit.js';
import { textPlate } from './textures.js';

export const SPEC = {
  deckW: 30, deckL: 60, wall: 12, bay: 6, door: 3.5, doorH: 7, board: 1.3, lightY: 20, lightZ: [-18, 0, 18],
  netPostX: 11.5, netPost: 37 / 12, netMid: 34 / 12, planks: 55,
};
const P = 1 / 3;                       // 4 in posts
const cache = {};

const zPosts = (door) => { const z = []; for (let i = -5; i <= 5; i++) if (!(door && i === 0)) z.push(i * 6); if (door) z.push(-1.75 - P / 2, 1.75 + P / 2); return z.sort((a, b) => a - b); };
const wireQuad = (b, x, z0, z1, y0, y1, turned) => b.poly('wire', turned ? [[z0, y0, x], [z1, y0, x], [z1, y1, x], [z0, y1, x]] : [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]]);

// A long side, built for +x. The other side is the same thing turned half way round.
function longSide(frame, door, strut, lights) {
  const b = new Batch(), wires = new Batch(), X = 15 + 0.03 + P / 2, c = { color: frame }, galv = { color: '#9aa09e' };
  for (const z of zPosts(door)) b.box('metal', P, SPEC.wall + 0.9, P, X, (SPEC.wall - 0.9) / 2, z, c);
  if (door) b.box('metal', P, SPEC.wall - SPEC.doorH, P, X, (SPEC.wall + SPEC.doorH) / 2, 0, c);
  b.box('metal', P, 0.3, 60.7, X, SPEC.wall - 0.15, 0, c);                                         // top rail
  const spans = door ? [[-30, -1.75], [1.75, 30]] : [[-30, 30]];
  for (const [a, z] of spans) {
    b.box('metal', 0.26, 0.2, z - a, X, SPEC.board + 0.1, (a + z) / 2, c);                          // lower rail
    b.box('metal', 0.045, 0.07, z - a, 15.02, SPEC.board + 0.24, (a + z) / 2, galv);               // tension bars
    b.box('metal', 0.045, 0.07, z - a, 15.02, SPEC.wall - 0.42, (a + z) / 2, galv);
    wireQuad(wires, 15, a, z, SPEC.board + 0.2, SPEC.wall - 0.36);
  }
  for (let i = -4; i <= 4; i++) if (!(door && i === 0)) b.box('metal', 0.02, SPEC.wall - 1.9, 0.035, 14.995, (SPEC.wall + 1.2) / 2, i * 6, { color: '#70777a' }); // laced seams
  for (let z = -29.5; z < 30; z += 1) { if (door && Math.abs(z) < 2) continue; b.box('metal', 0.03, 0.2, 0.03, 15.03, SPEC.wall - 0.36 + 0.07, z, galv); }
  if (door) {
    b.box('metal', P, 0.26, SPEC.door, X, SPEC.doorH + 0.13, 0, c); b.box('metal', 0.045, 0.07, SPEC.door, 15.02, SPEC.doorH + 0.34, 0, galv);
    wireQuad(wires, 15, -1.75, 1.75, SPEC.doorH + 0.26, SPEC.wall - 0.36);
    b.box('metal', 0.5, 0.1, SPEC.door, X - 0.05, -0.05, 0, { color: '#8b9190' });                  // threshold
  }
  // light poles stand on the wall line at 12, 30 and 48 ft and lean over the court
  if (lights) for (const z of SPEC.lightZ) {
    b.box('metal', P, SPEC.lightY - SPEC.wall, P, X, (SPEC.lightY + SPEC.wall) / 2, z, c);
    b.box('metal', 1.5, 0.2, 0.2, X - 0.75, SPEC.lightY - 0.2, z, c);
    b.box('metal', 1.4, 0.42, 2.3, 13.2, SPEC.lightY - 0.18, z, c); b.box('metal', 1.0, 0.16, 1.7, 13.2, SPEC.lightY + 0.1, z, c);
    b.box('lamp', 1.15, 0.05, 2.0, 13.2, SPEC.lightY - 0.41, z);
  }
  if (strut === 'deck') for (const z of [-18, 18]) b.bar('metal', [X + 0.12, 7, z], [X + 1.5, 0.05, z], 0.2, 0.2, c); // where decking runs along the side, short braces stand on it
  else if (strut) for (const z of [-18, 18]) {
    const Z = z; b.bar('metal', [X + 0.12, 8, Z], [X + 3.5, -1, Z], 0.24, 0.24, c); b.bar('metal', [X, -1, Z], [X + 3.6, -1, Z], 0.24, 0.24, c);
    b.box('metal', 0.3, 2.5, 0.3, X + 3.45, -2.2, Z, c); b.box('metal', 0.5, 0.5, 0.06, X + 0.2, 7.9, Z + 0.15, c);
  }
  return { geo: b.geometries(), wire: wires.geometries().wire };
}
function endWall(frame) {
  const b = new Batch(), w = new Batch(), Z = 30 + 0.03 + P / 2, c = { color: frame }, galv = { color: '#9aa09e' };
  for (let i = 0; i <= 5; i++) { const x = -15 + i * 6; b.box('metal', P, SPEC.wall + 0.9, P, i === 0 ? -15.2 : i === 5 ? 15.2 : x, (SPEC.wall - 0.9) / 2, Z, c); if (i > 0 && i < 5) b.box('metal', 0.035, SPEC.wall - 1.9, 0.02, x, (SPEC.wall + 1.2) / 2, 29.995, { color: '#70777a' }); }
  b.box('metal', 30.7, 0.3, P, 0, SPEC.wall - 0.15, Z, c); b.box('metal', 30, 0.2, 0.26, 0, SPEC.board + 0.1, Z, c);
  b.box('metal', 30, 0.07, 0.045, 0, SPEC.board + 0.24, 30.02, galv); b.box('metal', 30, 0.07, 0.045, 0, SPEC.wall - 0.42, 30.02, galv);
  for (let x = -14.5; x < 15; x++) b.box('metal', 0.03, 0.2, 0.03, x, SPEC.wall - 0.29, 30.03, galv);
  wireQuad(w, 30, -15, 15, SPEC.board + 0.2, SPEC.wall - 0.36, true);
  return { geo: b.geometries(), wire: w.geometries().wire };
}
function netParts() {
  const b = new Batch(), n = 24, top = (x) => SPEC.netMid + (SPEC.netPost - SPEC.netMid) * Math.min(1, Math.abs(x) / SPEC.netPostX), W = SPEC.netPostX - 0.12, k = { color: '#161a18' }, white = { color: '#eceae0' };
  for (const s of [-1, 1]) {
    b.rod('metal', [s * 11.5, -0.02, 0], [s * 11.5, SPEC.netPost + 0.08, 0], 0.125, { ...k, seg: 14 }); b.rod('metal', [s * 11.5, 0, 0], [s * 11.5, 0.06, 0], 0.26, { ...k, seg: 14 });
    b.rod('metal', [s * 11.5, SPEC.netPost + 0.08, 0], [s * 11.5, SPEC.netPost + 0.13, 0], 0.15, { ...k, seg: 14 });
  }
  b.box('metal', 0.16, 0.24, 0.2, 11.68, 2.35, 0, { color: '#3a403d' }); b.rod('metal', [11.76, 2.35, 0], [11.86, 2.35, 0], 0.04, k); b.rod('metal', [11.84, 2.35, 0], [11.84, 2.0, 0.12], 0.025, { color: '#a7aca9' }); b.rod('solid', [11.84, 2.0, 0.12], [11.98, 2.0, 0.12], 0.045, { color: '#111111' });
  for (let i = 0; i < n; i++) {
    const x0 = -W + 2 * W * i / n, x1 = -W + 2 * W * (i + 1) / n, y0 = top(x0), y1 = top(x1);
    b.poly('net', [[x0, 0.12, 0], [x1, 0.12, 0], [x1, y1 - 0.02, 0], [x0, y0 - 0.02, 0]]);
    b.bar('solid', [x0, y0 - 0.1, 0], [x1, y1 - 0.1, 0], 0.05, 0.2, white);
  }
  b.bar('solid', [-W, 0.12, 0], [W, 0.12, 0], 0.03, 0.05, k);
  b.box('solid', 1 / 6, SPEC.netMid + 0.02, 0.07, 0, SPEC.netMid / 2, 0, white); b.box('metal', 0.3, 0.03, 0.2, 0, 0.015, 0, { color: '#9aa09e' });
  return b.geometries();
}
// grade(x, z) is the ground below the deck on uneven land, as a height under the deck surface. Without it the land is level.
function base(frame, hatchEnd, grade, board) {
  const b = new Batch(), sk = new Batch(), c = { color: frame }, green = { color: '#2d4238' }, rib = { color: '#263a31' };
  // rim channel round the deck
  for (const s of [-1, 1]) { b.box('metal', 0.3, 0.75, 60.6, s * 15.15, -0.42, 0, c); b.box('metal', 30, 0.75, 0.3, 0, -0.42, s * 30.15, c); }
  if (grade) { // skirting that follows the slope
    const green = { color: board || '#24503f', flat: 1 }, L = 0.98, run = (a, c, put) => { for (let t = a + 0.5; t < c; t++) put(t); };
    const slat = (x, z, across) => { const bot = Math.min(grade(x, z), -1) - 0.5, h = -0.78 - bot; sk.box('wood', across ? L : 0.1, h, across ? 0.1 : L, x, -0.78 - h / 2, z, green); };
    for (const s of [-1, 1]) { run(-30, 30, z => slat(s * 15.08, z)); run(-15, 15, x => slat(x, s * 30.08, true)); }
    return { rim: b.geometries(), skirt: sk.geometries() };
  }
  const h = DECK_H - 0.75, y = -0.78 - h / 2;
  for (const s of [-1, 1]) {
    sk.box('solid', 0.08, h, 60.2, s * 15.06, y, 0, green); sk.box('solid', 30, h, 0.08, 0, y, s * 30.06, green);
    for (let z = -30; z <= 30; z += 0.75) sk.box('solid', 0.07, h, 0.22, s * 15.13, y, z, rib);
    for (let x = -14.6; x <= 14.8; x += 0.75) sk.box('solid', 0.22, h, 0.07, x, y, s * 30.13, rib);
  }
  // heater hatch in the skirt, as in the repo drawing
  const Z = hatchEnd * 30.2; sk.box('solid', 4, 2.4, 0.1, -4, -DECK_H / 2 - 0.35, Z, { color: '#31493d' }); for (const e of [-1, 1]) sk.box('metal', 0.1, 2.4, 0.14, -4 + e * 2, -DECK_H / 2 - 0.35, Z, c); for (const e of [-1, 1]) sk.box('metal', 4.1, 0.1, 0.14, -4, -DECK_H / 2 - 0.35 + e * 1.2, Z, c);
  sk.box('metal', 0.1, 0.3, 0.16, -2.5, -DECK_H / 2 - 0.3, Z, { color: '#a9afac' });
  return { rim: b.geometries(), skirt: sk.geometries() };
}
// what holds it up: 21 concrete piers, cross beams, 3-rib planks and the heaters
function under(grade) {
  const foot = grade ? (x, z) => Math.min(grade(x, z), -2) - 0.6 : () => -DECK_H - 0.6;
  const b = new Batch(), al = { color: '#a9b0ae' }, steel = { color: '#6d7573' };
  for (let j = 0; j < 7; j++) {
    const z = -28.5 + j * 9.5;
    for (const x of [-13, 0, 13]) { b.rod('solid', [x, foot(x, z), z], [x, -1.35, z], 0.6, { color: '#a7a59d', seg: 18 }); b.box('metal', 1, 0.08, 1, x, -1.31, z, steel); }
    b.box('metal', 0.55, 0.07, 0.55, 0, -0.45, z, steel); b.box('metal', 29.6, 0.07, 0.5, 0, -0.5, z, steel); b.box('metal', 29.6, 0.07, 0.5, 0, -1.24, z, steel); b.box('metal', 29.6, 0.7, 0.07, 0, -0.87, z, steel);
  }
  for (let i = 0; i < 55; i++) for (const s of [-0.21, 0, 0.21]) b.box('metal', 0.045, 0.34, 59.7, -15 + (i + 0.5) * 30 / 55 + s, -0.29, 0, { ...al, skip: ['+y'] });
  for (const [x, z, r] of [[-7, -14, 0], [7, 14, Math.PI]]) {
    const m = new THREE.Matrix4().makeRotationY(r).setPosition(x, 0, z), o = (c) => ({ color: c, m });
    b.rod('metal', [0, -2.45, -1.6], [0, -2.45, 1.4], 0.62, { ...o('#b9472f'), seg: 22 }); b.rod('metal', [0, -2.45, 1.4], [0, -2.45, 2.1], 0.5, { ...o('#3a3f3e'), seg: 22 }); b.rod('metal', [0, -2.45, -1.75], [0, -2.45, -1.6], 0.5, { ...o('#2c302f'), seg: 22 });
    for (const zz of [-1.1, 1]) b.box('metal', 1.1, 0.08, 0.12, 0, -3.25, zz, o('#2c302f')); for (const e of [-1, 1]) b.box('metal', 0.08, 0.7, 2.4, e * 0.52, -3.05, 0, o('#2c302f'));
  }
  return b.geometries();
}
function stairs(frame) { // from the repo drawing: a level first tread, then four down, 0.9 ft each
  const b = new Batch(), n = 5, d = 0.9, X0 = 15.36, c = { color: frame };
  for (let s = 0; s < n; s++) { const y = -DECK_H * s / n; b.box('wood', d - 0.04, 0.12, 3.5, X0 + (s + 0.5) * d, y - 0.06, 0, { color: '#8d6a4a' }); b.box('solid', 0.05, DECK_H / n - 0.1, 3.4, X0 + (s + 1) * d - 0.06, y - DECK_H / n / 2 - 0.05, 0, { color: '#54402f' }); }
  for (const s of [-1, 1]) {
    const z = s * 1.82, e = X0 + n * d - 0.1; b.bar('metal', [X0 + 0.4, -0.35, z], [e, -DECK_H + 0.25, z], 0.12, 0.7, c);
    b.box('metal', 0.18, 3.4, 0.18, X0 + 0.5, 1.2, z, c); b.box('metal', 0.18, 3.7, 0.18, e, -DECK_H + 1.75, z, c);
    b.bar('metal', [X0 + 0.1, 2.9, z], [X0 + 0.5, 2.9, z], 0.16, 0.16, c); b.bar('metal', [X0 + 0.5, 2.9, z], [e, -DECK_H + 3.5, z], 0.16, 0.16, c); b.bar('metal', [X0 + 0.5, 1.5, z], [e, -DECK_H + 2.0, z], 0.09, 0.09, c);
  }
  return b.geometries();
}
function doorLeaf(frame) { // hinge at the origin, leaf runs along +z
  const b = new Batch(), W = SPEC.door - 0.08, H = SPEC.doorH - 0.1, t = 0.17, c = { color: frame };
  for (const z of [t / 2, W - t / 2]) b.box('metal', t, H, t, 0, H / 2 + 0.05, z, c);
  for (const y of [t / 2 + 0.05, 1.3, 3.5, H]) b.box('metal', t, t, W, 0, y, W / 2, c);
  b.box('wood', 0.07, 1.12, W - 0.3, 0, 0.72, W / 2, { color: '#7c3f25' });
  b.box('metal', 0.35, 0.09, 0.45, 0, 3.75, W - 0.25, { color: '#b9bfbc' }); b.box('metal', 0.1, 0.8, 0.07, 0.17, 3.9, W - 0.12, { color: '#b9bfbc' });
  for (const y of [1, 3.6, 6.2]) b.rod('metal', [0.05, y, 0], [0.05, y + 0.35, 0], 0.06, { color: '#b9bfbc' });
  const w = new Batch(); wireQuad(w, -0.06, t, W - t, 1.35, H - 0.05); return { ...b.geometries(), wire: w.geometries().wire };
}

/* opts: scheme, doors ['+x','-x'], stairs [...], struts [...], number, open (0..1), and on uneven land grade (see base), at (a name for that spot) deckSides, the sides with decking along them, and lights: false for a court without any */
export function createCourt(opts = {}) {
  const o = { scheme: 'blue', doors: ['+x', '-x'], stairs: [], struts: ['+x', '-x'], number: null, open: 1, hatch: 1, grade: null, at: '', deckSides: [], lights: true, ...opts };
  const S = SCHEMES[o.scheme], G = new THREE.Group(), mm = materials(), get = (k, f) => cache[k] ||= f();
  const K = o.scheme + S.frame, turn = (g) => { g.rotation.y = Math.PI; return g; };
  const deckMat = courtDeckMaterial(S, SPEC.planks);
  const deck = new THREE.Mesh(get('deck', () => new THREE.PlaneGeometry(30, 60, 1, 1).rotateX(-Math.PI / 2)), deckMat); deck.receiveShadow = true; G.add(deck);

  const doors = [], out = { group: G, doors, deckMat, spec: SPEC, scheme: o.scheme };
  const structure = new THREE.Group(); G.add(structure);
  for (const side of ['+x', '-x']) {
    const has = o.doors.includes(side), st = o.deckSides.includes(side) ? 'deck' : o.struts.includes(side), sg = new THREE.Group(), g = get(`side${K}${has}${st}${o.lights}`, () => longSide(S.frame, has, st, o.lights));
    sg.add(meshes(g.geo)); const w = new THREE.Mesh(g.wire, mm.wire); w.renderOrder = 4; sg.add(w);
    if (has) {
      const leaf = meshes(get('door' + K, () => doorLeaf(S.frame))); leaf.position.set(15.2, 0, -1.72); sg.add(leaf); leaf.userData.max = o.stairs.includes(side) ? 1.5 : 2.85; doors.push(leaf);
      if (o.stairs.includes(side)) sg.add(meshes(get('stairs' + K, () => stairs(S.frame))));
      if (o.number) { const t = get('num' + o.number, () => textPlate(String(o.number), { w: 256, h: 256, font: '700 190px "Barlow Condensed", "Arial Narrow", sans-serif' })); for (const f of [1, -1]) { const p = new THREE.Mesh(get('plate', () => new THREE.PlaneGeometry(1.3, 1.3)), get('nm' + o.number, () => new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.12 }))); p.position.set(15.2 + f * 0.2, SPEC.doorH + 1.3, 0); p.rotation.y = f * Math.PI / 2; sg.add(p); } }
    }
    structure.add(side === '-x' ? turn(sg) : sg);
  }
  const e = get('end' + K, () => endWall(S.frame));
  for (const s of [0, 1]) { const g = meshes(e.geo), w = new THREE.Mesh(e.wire, mm.wire); w.renderOrder = 4; g.add(w); structure.add(s ? turn(g) : g); }
  G.add(meshes(get('net', netParts)));
  const bs = get('base' + K + o.hatch + o.at, () => base(S.frame, o.hatch, o.grade, S.skirt)); G.add(meshes(bs.rim)); out.skirt = meshes(bs.skirt); G.add(out.skirt);
  // take the skirting off to see what holds the deck up, which is built the first time it is wanted
  out.setSkirt = (on) => { out.skirt.visible = on; if (!on && !out.under) { out.under = meshes(get('under' + o.at, () => under(o.grade)), { cast: false }); G.add(out.under); } if (out.under) out.under.visible = !on; };

  // snowboards, hinged at the top
  const bays = [], add = (x, z, len, ry) => bays.push([x, z, len, ry]);
  for (const side of [1, -1]) { const has = o.doors.includes(side > 0 ? '+x' : '-x'), p = zPosts(has); for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; if (has && Math.abs((a + b) / 2) < 0.1) continue; add(side * 15.17, (a + b) / 2, b - a - P - 0.06, side > 0 ? 0 : Math.PI); } }
  for (const side of [1, -1]) for (let i = 0; i < 5; i++) add(-12 + i * 6, side * 30.17, 6 - P - 0.06, side > 0 ? -Math.PI / 2 : Math.PI / 2);
  const bg = get('board', () => { const b = new Batch(); b.box('wood', 0.13, 1.12, 5.6, 0, -0.6, 0, { flat: 1 }); for (const z of [-1.9, 1.9]) b.box('wood', 0.03, 0.18, 0.35, 0.08, -0.12, z, { color: '#3a3431', flat: 1 }); return b.geometries().wood; });
  const boards = new THREE.InstancedMesh(bg, mm.wood, bays.length); boards.castShadow = boards.receiveShadow = true; boards.frustumCulled = false;
  const q = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), M4 = new THREE.Matrix4(), col = new THREE.Color();
  out.setBoards = (a) => { bays.forEach(([x, z, len, ry], i) => { q.setFromEuler(e1.set(0, ry, a)); boards.setMatrixAt(i, M4.compose(new THREE.Vector3(x, SPEC.board - 0.02, z), q, new THREE.Vector3(1, 1, len / 5.6))); }); boards.instanceMatrix.needsUpdate = true; };
  out.setBoards(0); bays.forEach((_, i) => boards.setColorAt(i, col.set(S.board).multiplyScalar(0.85 + ((i * 37) % 10) / 30))); G.add(boards); out.boards = boards;
  out.setDoors = (t) => { for (const d of doors) d.rotation.y = t * d.userData.max; }; out.setDoors(o.open);
  out.lamps = []; if (o.lights) for (const s of [-1, 1]) for (const z of SPEC.lightZ) out.lamps.push(new THREE.Vector3(s * 13.2, SPEC.lightY - 0.45, z));
  out.setScheme = (k) => { out.scheme = k; const c = SCHEMES[k]; deckMat.userData.u.uC.value.set(c.court); deckMat.userData.u.uS.value.set(c.sur); bays.forEach((_, i) => boards.setColorAt(i, col.set(c.board).multiplyScalar(0.85 + ((i * 37) % 10) / 30))); boards.instanceColor.needsUpdate = true; };
  return out;
}
export function clearCourtCache() { for (const k of Object.keys(cache)) delete cache[k]; }

// Play on every court of a club at once. Each court has a programme, which is asked for the next point whenever one ends.
// Figures far from the camera are simpler and move less often, and courts out of the picture only keep time.
import * as THREE from 'three';
import { lit, DECK_H } from './kit.js';
import { baking, FPS, POSE, I } from './play/motion.js';
import { F, heading, place, poses, shoulders, toWorld } from './play/arm.js';
import { Figure } from './play/figure.js';
import { KITS } from './play/play.js';
import { R } from './play/path.js';
import { textPlate } from './textures.js';

/* ---------- what a court can be set to */
// A programme answers with a point's place in the list, or -1 for an empty court. Any point's id is a programme too: that point, over and over.
// A game or a match would be one more of these, keeping its score on the court.
export const PROGRAMMES = {
  shuffle: (club, court) => club.draw(court),
  none: () => -1,
};

/* ---------- points, worked out once and shared by every court */
const READY = new WeakMap();
// a few milliseconds of work at a time, so a long point can be prepared between frames. True when the point is ready
export function prepare(point, all = false) {
  let k = READY.get(point); if (!k) READY.set(point, k = { players: [], toss: point.ball.find(e => e.type === 'toss') });
  while (k.players.length < point.players.length) { const step = (k.work ||= baking(point, point.players[k.players.length].id)).next(); if (!step.done) { if (all) continue; break; } k.work = null; const b = step.value; k.players.push(b.players[0]); Object.assign(k, { length: b.length, frames: b.frames, ball: b.ball }); if (!all) break; }
  if (k.ready || k.players.length < point.players.length) return !!k.ready;
  k.order = ORDER(k.players); k.held = k.toss ? k.players.findIndex(p => p.id === k.toss.by) : -1; return k.ready = true;
}
const burst = (point, all = false) => { const t = performance.now(); let ok; while (!(ok = prepare(point, all)) && performance.now() - t < 10); return ok; }; // about a frame's worth, for a court that is waiting
const NAMES = Object.keys(KITS), ORDER = (P) => { const free = NAMES.map((_, i) => i), put = P.map(p => { const i = NAMES.indexOf(p.kit); return free.includes(i) ? free.splice(free.indexOf(i), 1)[0] : -1; }); return put.map(i => i < 0 ? free.shift() : i); }; // which of the court's four people plays each part
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function sample(d, frames, t, out) { const u = clamp(t * FPS, 0, frames - 1.001), i = Math.floor(u), k = u - i, a = i * POSE, b = a + POSE; for (let j = 0; j < POSE; j++) out[j] = lerp(d[a + j], d[b + j], k); out[I.side] = d[(k < 0.5 ? a : b) + I.side]; return out; }

/* ---------- between points: everybody walks to where the next one starts */
const PACE = 4.6; // ft/s
export function between(from, to) { // four poses each, as [pose, scale, mirrored]
  const go = from.map((a, n) => { const A = a[0], B = to[n][0], dx = B[I.pel] - A[I.pel], dz = B[I.pel + 2] - A[I.pel + 2], D = Math.hypot(dx, dz); return { A, B, dx, dz, D, T: D < 0.6 ? 0.9 : D / PACE + 1, wait: 0, s: to[n][1], m: to[n][2] ? -1 : 1 }; });
  // partners whose ways cross: the one with less far to go lets the other pass
  const at = (g, t) => { const k = sm((t - g.wait) / g.T); return [g.A[I.pel] + g.dx * k, g.A[I.pel + 2] + g.dz * k]; };
  const gap = (p, q) => { let m = 99; for (let t = 0; t < 12; t += 0.1) { const a = at(p, t), b = at(q, t); m = Math.min(m, Math.hypot(a[0] - b[0], a[1] - b[1])); } return m; };
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const p = go[i], q = go[j]; let best = gap(p, q), who = null, w = 0; for (let k = 0.4; best < 2.4 && k <= 3.2; k += 0.4) for (const g of p.D < q.D ? [p, q] : [q, p]) { const was = g.wait; g.wait = k; const m = gap(p, q); g.wait = was; if (m > best + 0.05) { best = m; who = g; w = k; } } if (who) who.wait = w; }
  const T = Math.max(...go.map(g => g.wait + g.T)) + 0.5, N = Math.ceil(T * FPS) + 1;
  const players = go.map((g) => {
    const { A, B, s, m } = g, held = poses(s), was = A[I.side] || m, half = g.wait + g.T * 0.45, data = new Float32Array(N * POSE), way = Math.atan2(g.dx, g.dz), walks = g.D > 0.6; let yaw = A[I.chest];
    const end = A[I.chest] + wrap(B[I.chest] - A[I.chest]), Y = [], pos = [];
    for (let i = 0; i < N; i++) {
      const t = i / FPS, u = (t - g.wait) / g.T, want = walks && u > -0.06 && u < 0.86 ? way : u >= 0.86 || !walks ? end : A[I.chest]; yaw += clamp(wrap(want - yaw), -1, 1) * (1 - Math.exp(-5.5 / FPS)); Y.push(yaw); pos.push(at(g, t));
    }
    // feet stay where they land, and step when the body has moved on
    const last = N - 58, spot = (i, e) => { i = Math.min(N - 1, i); if (i >= last) { const o = e < 0 ? I.footL : I.footR; return [B[o], B[o + 2], B[o + 3]]; } const y = Y[i], w = 0.40 * s * e; return [pos[i][0] - Math.cos(y) * w, pos[i][1] + Math.sin(y) * w, y - e * 0.16]; };
    const ft = [[I.footL, -1], [I.footR, 1]].map(([o, e]) => ({ e, x: A[o], z: A[o + 2], y: A[o + 3], h: 0, p: 0, up: null }));
    for (let i = 0; i < N; i++) {
      const a = pos[Math.max(0, i - 1)], b = pos[Math.min(N - 1, i + 1)], sp = Math.hypot(b[0] - a[0], b[1] - a[1]) * FPS / 2, need = ft.map(q => { const [x, z, y] = spot(i + 6, q.e); return Math.hypot(x - q.x, z - q.z) + Math.abs(wrap(y - q.y)) * 0.5; });
      for (const j of need[0] > need[1] ? [0, 1] : [1, 0]) { const q = ft[j], o = ft[1 - j]; if (q.up || (o.up && i - o.up.i < o.up.n * 0.92) || need[j] < (i + 6 >= last ? 0.03 : 0.3 + sp * 0.16)) continue; const n = 22, [x, z, y] = spot(i + n + 12, q.e); q.up = { i, n, x0: q.x, z0: q.z, y0: q.y, x, z, dy: wrap(y - q.y) }; }
      for (const q of ft) if (q.up) { const u = (i - q.up.i) / q.up.n, k = sm(u); q.x = lerp(q.up.x0, q.up.x, k); q.z = lerp(q.up.z0, q.up.z, k); q.y = q.up.y0 + q.up.dy * k; q.h = Math.sin(Math.PI * u) * 0.17; q.p = Math.sin(Math.PI * Math.min(1, u * 1.5)) * 0.42 - (u > 0.67 ? 0.18 * Math.sin((u - 0.67) * 9.5) : 0); if (u >= 1) { q.up = null; q.h = q.p = 0; } }
      const y = Y[i], f = [Math.sin(y), Math.cos(y)], stride = ((ft[0].x - ft[1].x) * f[0] + (ft[0].z - ft[1].z) * f[1]) * 0.3, t = i / FPS, side = t < half ? was : m, o = i * POSE, put = (j, ...v) => v.forEach((q, n) => { data[o + j + n] = q; });
      const bob = Math.abs(stride) * 0.12; put(I.pel, pos[i][0], 2.95 * s - bob, pos[i][1]); put(I.hip, y); put(I.chest, y + stride * 0.25); put(I.lean, f[0] * (0.05 + sp * 0.02), f[1] * (0.05 + sp * 0.02)); ft.forEach((q, n) => put(n ? I.footR : I.footL, q.x, q.h, q.z, q.y, q.p));
      put(I.headY, y); put(I.headP, 0.03);
      // the arms hang and swing against the legs, the paddle by the leg. Someone who plays the next point with the other hand passes it over in front of them
      const sw = clamp(stride * side, -0.5, 0.5), swap = was !== m ? 1 - sm((Math.abs(t - half) - 0.12) / 0.55) : 0; put(I.side, side); put(I.arm, ...held.rest); put(I.free, ...held.free); data[o + I.arm] += sw * 0.42; data[o + I.arm + 3] += Math.max(0, sw) * 0.3; data[o + I.free] -= sw * 0.7; data[o + I.free + 3] += Math.max(0, -sw) * 0.5;
      if (swap > 0) for (let j = 0; j < 8; j++) { data[o + I.arm + j] = lerp(data[o + I.arm + j], held.pass[j], swap); data[o + I.free + j] = lerp(data[o + I.free + j], lerp(held.passFree[j], held.pass[j], 0.45 * Math.max(0, 1 - Math.abs(t - half) / 0.2)), swap); }
      // out of the last pose and into the first one
      const k0 = 1 - sm(t / 0.85), k1 = sm((t - T + 0.7) / 0.7); for (const [Q, k] of [[A, k0], [B, k1]]) if (k > 0) for (let j = 0; j < POSE; j++) if (!(Q === A && j >= I.footL && j < I.pad) && j !== I.side) { const v = data[o + j]; data[o + j] = v + (j === I.hip || j === I.chest || j === I.headY || j === I.footL + 3 || j === I.footR + 3 ? wrap(Q[j] - v) : Q[j] - v) * k; }
      // where that brings the paddle and the free hand
      const T3 = shoulders(data[o], data[o + 1], data[o + 2], data[o + I.lean], data[o + I.lean + 1], data[o + I.chest], data[o + I.tip], s, data[o + I.side]), arm = (at) => { for (let j = 0; j < 8; j++) _arm[j] = data[o + at + j]; return place(_arm, s, _o); };
      arm(I.arm); put(I.pad, ...toWorld(T3, _o, F.P)); put(I.ax, ...heading(T3, _o, F.a)); put(I.face, ...heading(T3, _o, F.f)); arm(I.free); put(I.off, ...toWorld(T3, _o, F.G, -1));
    }
    return data;
  });
  return { T, frames: N, players };
}

/* ---------- who is on which court */
// team colours, two to a court, so that neighbouring courts look different
const TEAMS = ['#1f3150', '#8e3027', '#23503d', '#a8742a', '#55324f', '#1f5c69', '#42464c', '#a5502b'], MAIN = { navy1: ['top'], navy2: ['cap', 'top', 'sleeve', 'stripe'], red1: ['cap', 'top', 'sleeve', 'stripe'], red2: ['top', 'stripe', 'shoe'] };
function dress(i) { // the four kits of court i, in the order of KITS
  return NAMES.map((name, n) => { const k = { ...KITS[name] }, who = KITS[NAMES[(n + i) % 4]], team = TEAMS[(i * 2 + (n > 1 ? 1 : 0)) % TEAMS.length]; if (i) { for (const f of MAIN[name]) k[f] = team; if (k.gloveR === k.skin) k.gloveR = who.skin; k.skin = who.skin; k.hair = who.hair; } return k; });
}
const dot = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float dark; varying vec2 u; varying float k; void main(){ u = uv*2.-1.; k = dark; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; varying float k; void main(){ float d = max(0., 1.-dot(u,u)); gl_FragColor = vec4(0.02,0.03,0.05, d*d*k); }' });
const TR = 22, _m = new THREE.Matrix4(), _q = [0, 0, 0], _arm = new Float64Array(8), _o = new Float64Array(F.N), _v = new THREE.Vector3(), _f = new THREE.Frustum(), _pose = new Float32Array(POSE);

// a place on the court's own ruler, in the club
const spot = (c, u, v) => c.turn ? [c.x + u * c.cs + v * c.sn, c.z - u * c.sn + v * c.cs] : [c.x + u, c.z + v];

export class Club {
  // choices: one per court, each 'shuffle', 'none' or a point's id
  constructor(site, points, { choices = [], random = Math.random } = {}) {
    this.site = site; this.points = points; this.random = random; this.group = new THREE.Group(); this.time = 0; this.ease = 1; this.onchange = null; this.cast = site.courts.length === 1; // shadows on a court by itself
    const half = (c) => c.turn && c.yaw !== Math.PI / 2 ? [15 * Math.abs(Math.cos(c.yaw)) + 30 * Math.abs(Math.sin(c.yaw)), 15 * Math.abs(Math.sin(c.yaw)) + 30 * Math.abs(Math.cos(c.yaw))] : c.turn ? [30, 15] : [15, 30];
    this.courts = site.courts.map((c, i) => ({ i, x: c.x, z: c.z, y: c.y ?? DECK_H, turn: !!c.turn, cs: c.yaw === Math.PI / 2 ? 0 : Math.cos(c.yaw || 0), sn: Math.sin(c.yaw || 0), root: c.group, box: new THREE.Box3(new THREE.Vector3(c.x - half(c)[0], c.y ?? DECK_H, c.z - half(c)[1]), new THREE.Vector3(c.x + half(c)[0], (c.y ?? DECK_H) + 9, c.z + half(c)[1])), choice: 'none', at: -1, next: -1, t: 0, walk: null, people: null, seen: -9, ball: new THREE.Vector3(), show: false }));
    const n = this.courts.length, inst = (g, m, count) => { const q = new THREE.InstancedMesh(g, m, count); q.frustumCulled = false; this.group.add(q); return q; };
    const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.dark = new THREE.InstancedBufferAttribute(new Float32Array(n * 5), 1); flat.setAttribute('dark', this.dark); this.blobs = inst(flat, dot(), n * 5); this.blobs.renderOrder = 1;
    this.balls = inst(new THREE.SphereGeometry(1, 14, 10), lit(new THREE.MeshStandardMaterial({ color: '#d8f03a', roughness: 0.9, emissive: '#8a9a10', emissiveIntensity: 0.25 })), n); this.balls.castShadow = this.cast;
    this.trail = inst(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: '#e4ff4d', transparent: true, opacity: 0.2, depthWrite: false }), n * TR); this.group.traverse(o => { o.userData.play = 1; });
    for (let k = 0; k < n * 5; k++) this.blobs.setMatrixAt(k, _m.makeScale(0, 0, 0)); for (let k = 0; k < n; k++) this.balls.setMatrixAt(k, _m); for (let k = 0; k < n * TR; k++) this.trail.setMatrixAt(k, _m);
    // a club opens on a few different points, to be ready sooner, and spreads over all of them from there
    const deal = points.map((_, k) => [random(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, 3); this.courts.forEach((c, i) => { this.few = [deal[i % deal.length]]; this.set(i, choices[i] || 'shuffle', true); });
  }
  get choices() { return this.courts.map(c => c.choice); }
  get busy() { return this.courts.some(c => c.at >= 0); }
  // the next point off the pile: never the one just played here, and one that few other courts are on
  draw(c) {
    const few = this.few; if (few) return few[Math.floor(this.random() * few.length)]; const n = this.points.length, load = this.points.map((_, k) => this.courts.reduce((s, o) => s + (o !== c && (o.at === k || o.next === k) ? 1 : 0), 0) + (k === c.at && n > 1 ? 99 : 0)), low = Math.min(...load), pick = load.flatMap((v, k) => v === low ? [k] : []);
    return pick[Math.floor(this.random() * pick.length)];
  }
  ask(c) { return (PROGRAMMES[c.choice] || (() => this.points.findIndex(p => p.id === c.choice)))(this, c); }
  // change what court i plays. Going to shuffle lets the point on court finish first; anything else changes at once
  set(i, choice, opening = false) {
    const c = this.courts[i]; if (choice !== 'none' && !PROGRAMMES[choice] && !this.points.some(p => p.id === choice)) choice = 'shuffle'; const going = c.at >= 0 && choice === 'shuffle' && !opening; c.choice = choice;
    if (going) { c.next = this.ask(c); this.wanted = true; } else { c.at = c.next = -1; const k = this.ask(c); this.start(c, k); if (opening && c.at >= 0) { const L = this.point(c).length; c.t = L * (0.08 + 0.62 * this.random()); } } // courts start part way through, so they never keep step
    c.seen = -9; this.onchange?.(c);
  }
  point(c) { return this.points[c.at].point; }
  start(c, k, t = 0) { c.walk = null; c.at = k; c.t = t; c.next = -1; this.few = null; if (k >= 0) { this.wanted = true; c.next = this.ask(c); } this.onchange?.(c); }
  // work out points that are wanted soon, a slice per call. True when every court has what it is playing
  ready(all = false) { for (const c of this.courts) if (c.at >= 0 && !burst(this.point(c), all)) return false; return true; }
  ahead() { const late = (f) => { for (const c of this.courts) { const p = this.points[c[f]]?.point; if (p && !READY.get(p)?.ready) return p; } }, now = late('at'); if (now) { burst(now); return; } if (this.time - (this.last ?? -9) < 0.08) return; this.last = this.time; const soon = late('next'); if (soon) prepare(soon); else this.wanted = false; }
  /* time */
  tick(dt) {
    this.time += dt; if (this.wanted) this.ahead();
    for (const c of this.courts) {
      if (c.at < 0) continue; const b = READY.get(this.point(c)); if (!b?.ready) continue; c.t += dt; if (!c.walk && c.t >= b.length) this.turn(c, b); else if (c.walk && c.t >= c.walk.T) this.start(c, c.walk.to, c.t - c.walk.T);
    }
  }
  turn(c, b) {
    if (c.next < 0) { this.start(c, -1); c.seen = -9; return; } const over = Math.min(0.1, c.t - b.length), q = this.points[c.next].point; prepare(q, true); const n = READY.get(q), to = c.next, by = (k, last) => [0, 1, 2, 3].map(w => { const i = k.order.indexOf(w), p = k.players[i]; return [p.data.slice(last ? (k.frames - 1) * POSE : 0, last ? k.frames * POSE : POSE), p.scale, p.hand === 'left']; });
    c.walk = { ...between(by(b, true), by(n, false)), to, held: n.held >= 0 ? n.order[n.held] : -1, scale: by(n, false).map(p => p[1]) }; c.t = over;
  }
  /* drawing */
  figure(c, w, far) { c.people ||= dress(c.i).map(kit => ({ kit, near: null, far: null, isFar: true })); const p = c.people[w], k = far ? 'far' : 'near'; if (!p[k]) { p[k] = new Figure(p.kit, 1, far); p[k].root.traverse(o => { o.userData.play = 1; if (o.isMesh) o.castShadow = this.cast; }); c.root.add(p[k].root); } return p[k]; }
  hide(c) { c.people?.forEach(p => { for (const k of ['near', 'far']) if (p[k]) p[k].root.visible = false; }); if (c.show) { for (let k = 0; k < 5; k++) this.blobs.setMatrixAt(c.i * 5 + k, _m.makeScale(0, 0, 0)); this.balls.setMatrixAt(c.i, _m); for (let k = 0; k < TR; k++) this.trail.setMatrixAt(c.i * TR + k, _m); c.show = false; this.dirty = true; } }
  // out of the way while a single point is being watched
  show(on) { this.group.visible = on; if (!on) this.courts.forEach(c => this.hide(c)); }
  // put everybody where they are now. px: the height of the picture in pixels
  see(cam, px) {
    if (!this.group.visible) return;
    cam.updateMatrixWorld(); _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const lens = px / (2 * Math.tan(cam.fov * Math.PI / 360)); this.dirty = false; this.drawn = { near: 0, far: 0, posed: 0 };
    for (const c of this.courts) {
      const b = c.at >= 0 ? READY.get(this.point(c)) : null; if (!b?.ready || !_f.intersectsBox(c.box)) { this.hide(c); c.seen = -9; continue; } if (!c.show) { c.show = this.dirty = true; c.seen = -9; }
      const dc = c.box.distanceToPoint(cam.position), size = 6 * lens / Math.max(1, dc), gap = (size > 90 ? 0 : size > 42 ? 1 / 32 : 1 / 21) * this.ease, now = this.time, due = now - c.seen >= gap - 0.004 || now < c.seen;
      if (due) { c.seen = c.seen < 0 ? now - this.random() * gap : Math.max(c.seen + gap, now - gap); for (let w = 0; w < 4; w++) this.person(c, b, w, cam, lens); this.dirty = true; } else c.people.forEach(p => { this.drawn[p.isFar ? 'far' : 'near']++; });
      this.ball(c, b, cam);
    }
    if (this.dirty) { this.blobs.instanceMatrix.needsUpdate = this.dark.needsUpdate = true; } this.balls.instanceMatrix.needsUpdate = this.trail.instanceMatrix.needsUpdate = true;
  }
  person(c, b, w, cam, lens) {
    const i = b.order.indexOf(w), P = _pose; let s; if (c.walk) { sample(c.walk.players[w], c.walk.frames, c.t, P); s = c.walk.scale[w]; } else { sample(b.players[i].data, b.frames, c.t, P); s = b.players[i].scale; }
    const [x, z] = spot(c, P[I.pel], P[I.pel + 2]), h = 6 * lens / Math.max(1, Math.hypot(cam.position.x - x, cam.position.y - c.y - 3, cam.position.z - z)), was = c.people?.[w].isFar ?? true, far = was ? h < 100 : h < 84, f = this.figure(c, w, far), p = c.people[w]; p.isFar = far; const o = far ? p.near : p.far; if (o) o.root.visible = false; f.root.visible = true;
    if (f.s !== s) { f.s = s; f.head.scale.setScalar(s * 1.06); } f.pose(P); this.drawn[far ? 'far' : 'near']++; this.drawn.posed++;
    const r = 1.15 + Math.hypot(P[I.footL] - P[I.footR], P[I.footL + 2] - P[I.footR + 2]) * 0.32, k = c.i * 5 + w, [bx, bz] = spot(c, (P[I.pel] * 2 + P[I.footL] + P[I.footR]) / 4, (P[I.pel + 2] * 2 + P[I.footL + 2] + P[I.footR + 2]) / 4); _m.makeScale(r, 1, r).setPosition(bx, c.y + 0.012, bz); this.blobs.setMatrixAt(k, _m); this.dark.array[k] = 0.62;
  }
  ballAt(c, b, t, q) { // in the server's hand before the toss, and between points once the old one has been picked up
    let d = null, n = 0; if (c.walk) { if (t < c.walk.T * 0.5 || c.walk.held < 0) { b.ball.at(b.ball.end, q); return t < c.walk.T * 0.5 ? 1 : 0; } d = c.walk.players[c.walk.held]; n = c.walk.frames; } else if (b.toss && t < b.toss.t) { d = b.players[b.held].data; n = b.frames; }
    if (d) { sample(d, n, t, _hold); q[0] = _hold[I.off]; q[1] = _hold[I.off + 1] + 0.12; q[2] = _hold[I.off + 2]; } else b.ball.at(clamp(t, b.ball.start, b.ball.end), q); return 1;
  }
  ball(c, b, cam) {
    const on = this.ballAt(c, b, c.t, _q), [x, z] = spot(c, _q[0], _q[2]), y = c.y + _q[1]; c.ball.set(x, y, z); const far = clamp(cam.position.distanceTo(_v.set(x, y, z)) / 24, 1, 2), r = R * far * on; _m.makeScale(r, r, r).setPosition(x, y, z); this.balls.setMatrixAt(c.i, _m);
    const h = Math.max(0, _q[1]), s = (0.17 + h * 0.022) * on, k = c.i * 5 + 4; _m.makeScale(s, 1, s).setPosition(x, c.y + 0.014, z); this.blobs.setMatrixAt(k, _m); this.dark.array[k] = 0.75 / (1 + h * 0.13); this.dirty = true;
    const live = !c.walk && c.t > b.ball.start && c.t < b.ball.end + 0.35; if (!live && !c.trailed) return; c.trailed = live; for (let j = 0; j < TR; j++) { const t = c.t - (j + 1) * 0.013, go = live && t > b.ball.start && t < b.ball.end; if (go) b.ball.at(t, _q); const [tx, tz] = spot(c, _q[0], _q[2]), a = go ? R * far * 0.9 * (1 - (j + 1) / (TR + 1)) : 0; _m.makeScale(a, a, a).setPosition(tx, c.y + _q[1], tz); this.trail.setMatrixAt(c.i * TR + j, _m); }
  }
  // a big number over each court, for choosing by. active: the court being changed
  labels(on, active = -1) {
    if (on && !this.tags) { this.tags = this.courts.map((c) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: textPlate(String(c.i + 1), { w: 128, h: 128, bg: '#0d1b16', font: '700 104px "Barlow Condensed", "Arial Narrow", sans-serif' }), depthTest: false, transparent: true, toneMapped: false, sizeAttenuation: false, fog: false })); m.position.set(c.x, c.y + 9, c.z); m.renderOrder = 22; m.userData.play = 1; this.group.add(m); return m; }); }
    this.tags?.forEach((m, i) => { m.visible = on; const k = i === active ? 0.074 : 0.056; m.scale.set(k, k, 1); m.material.color.set(i === active ? '#e4ff4d' : '#ffffff'); });
  }
  dispose() { this.tags?.forEach(m => { m.material.map.dispose(); m.material.dispose(); }); for (const c of this.courts) c.people?.forEach(p => { for (const k of ['near', 'far']) if (p[k]) { p[k].dispose(); p[k].root.removeFromParent(); } }); this.group.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.material.dispose(); o.dispose(); } }); this.group.removeFromParent(); }
}
const _hold = new Float32Array(POSE);

// Play on every court of a club at once. Each court has a programme, which is asked for the next point whenever one ends.
// Players far from the camera are simpler and move less often, and courts out of the picture only keep time.
import * as THREE from 'three';
import { lit, DECK_H } from './kit.js';
import { FPS, POSE, I } from './play/motion.js';
import { F, heading, inside, place, poses, shoulders, toWorld } from './play/arm.js';
import { Player } from './play/player.js';
import { deal, dismiss, factsOf, gather, lookOf, shaped, toil } from './play/crew.js';
import { R } from './play/path.js';
import { textPlate } from './textures.js';

/* ---------- what a court can be set to */
// A programme answers with a point's place in the list, or -1 for an empty court. Any point's id is a programme too: that point, over and over.
// A game or a match would be one more of these, keeping its score on the court.
export const PROGRAMMES = {
  shuffle: (club, court) => club.draw(court),
  none: () => -1,
};

const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function sample(d, frames, t, out) { const u = clamp(t * FPS, 0, frames - 1.001), i = Math.floor(u), k = u - i, a = i * POSE, b = a + POSE; for (let j = 0; j < POSE; j++) out[j] = lerp(d[a + j], d[b + j], k); out[I.side] = d[(k < 0.5 ? a : b) + I.side]; return out; }

// is this arm inside the trunk or the head, or up against the other one (which is mirrored: its x runs the other way)?
function bumps(o, s, other) {
  if (inside(o[3], o[4], o[5], s, 0) > 0.03 || inside((o[3] + o[6]) / 2, (o[4] + o[7]) / 2, (o[5] + o[8]) / 2, s, 0.04) > 0.03 || inside(o[6], o[7], o[8], s, 0.02) > 0.03 || inside(o[9], o[10], o[11], s, 0.02) > 0.03) return true; if (!other) return false;
  for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) { let d = 0; for (let k = 0; k < 3; k++) { const a = o[3 + k] + (o[6 + k] - o[3 + k]) * i / 5, b = (other[3 + k] + (other[6 + k] - other[3 + k]) * j / 5) * (k ? 1 : -1); d += (a - b) ** 2; } if (d < (0.27 * s) ** 2) return true; } return false;
}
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
    }
    // an arm on its way between two poses may cut through the body or the other arm: it swings out as far as it must, and eases there and back
    const trunk = (o) => shoulders(data[o], data[o + 1], data[o + 2], data[o + I.lean], data[o + I.lean + 1], data[o + I.chest], data[o + I.tip], s, data[o + I.side]), load = (o, at, more = 0) => { for (let j = 0; j < 8; j++) _arm[j] = data[o + at + j]; _arm[1] += more; return place(_arm, s, at === I.arm ? _o : _o2); };
    for (const at of [I.free, I.arm]) {
      const need = new Float32Array(N); let any = false; for (let i = 0; i < N; i++) { const o = i * POSE, other = load(o, at === I.free ? I.arm : I.free); let k = 0; while (k < 0.9 && bumps(load(o, at, k), s, at === I.free ? other : null)) k += 0.04; if (k) { need[i] = k; any = true; } }
      if (any) { const W = 14, far = need.map((_, i) => { let m = 0; for (let j = Math.max(0, i - W); j <= Math.min(N - 1, i + W); j++) m = Math.max(m, need[j]); return m; }); for (let i = 0; i < N; i++) { let v = 0; for (let j = -W; j <= W; j++) v += far[clamp(i + j, 0, N - 1)]; data[i * POSE + at + 1] += v / (2 * W + 1) * sm(Math.min(i, N - 1 - i) / 10); } }
    }
    for (let i = 0; i < N; i++) { // where that brings the paddle and the free hand
      const o = i * POSE, T3 = trunk(o), put = (j, ...v) => v.forEach((q, n) => { data[o + j + n] = q; });
      load(o, I.arm); put(I.pad, ...toWorld(T3, _o, F.P)); put(I.ax, ...heading(T3, _o, F.a)); put(I.face, ...heading(T3, _o, F.f)); load(o, I.free); put(I.off, ...toWorld(T3, _o2, F.G, -1));
    }
    return data;
  });
  return { T, frames: N, players };
}

/* ---------- the club */
const dot = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float dark; varying vec2 u; varying float k; void main(){ u = uv*2.-1.; k = dark; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; varying float k; void main(){ float d = max(0., 1.-dot(u,u)); gl_FragColor = vec4(0.02,0.03,0.05, d*d*k); }' });
const TR = 22, _m = new THREE.Matrix4(), _q = [0, 0, 0], _arm = new Float64Array(8), _o = new Float64Array(F.N), _o2 = new Float64Array(F.N), _v = new THREE.Vector3(), _f = new THREE.Frustum(), _pose = new Float32Array(POSE);

// a place on the court's own ruler, in the club
const spot = (c, u, v) => c.turn ? [c.x + u * c.cs + v * c.sn, c.z - u * c.sn + v * c.cs] : [c.x + u, c.z + v];

// Each court draws four of the players in looks.js when the club opens, and they stay there while the points change (see play/crew.js)
export class Club {
  // choices: one per court, each 'shuffle', 'none' or a point's id
  constructor(site, points, { choices = [], random = Math.random, fine = false } = {}) { // fine: the closest players may be drawn in still more detail
    this.site = site; this.points = points; this.random = random; this.group = new THREE.Group(); this.time = 0; this.ease = 1; this.onchange = null; this.cast = site.courts.length === 1; /* shadows on a court by itself */ this.fine = fine; this.born = performance.now(); const fours = deal(site.courts.length, random);
    const half = (c) => c.turn && c.yaw !== Math.PI / 2 ? [15 * Math.abs(Math.cos(c.yaw)) + 30 * Math.abs(Math.sin(c.yaw)), 15 * Math.abs(Math.sin(c.yaw)) + 30 * Math.abs(Math.cos(c.yaw))] : c.turn ? [30, 15] : [15, 30];
    this.courts = site.courts.map((c, i) => ({ i, x: c.x, z: c.z, y: c.y ?? DECK_H, turn: !!c.turn, cs: c.yaw === Math.PI / 2 ? 0 : Math.cos(c.yaw || 0), sn: Math.sin(c.yaw || 0), root: c.group, box: new THREE.Box3(new THREE.Vector3(c.x - half(c)[0], c.y ?? DECK_H, c.z - half(c)[1]), new THREE.Vector3(c.x + half(c)[0], (c.y ?? DECK_H) + 9, c.z + half(c)[1])), choice: 'none', at: -1, next: -1, t: 0, walk: null, b: null, soon: null, four: fours[i], people: fours[i].map(p => ({ look: lookOf(p), fig: null, isFar: true })), seen: -9, ball: new THREE.Vector3(), show: false }));
    const n = this.courts.length, inst = (g, m, count) => { const q = new THREE.InstancedMesh(g, m, count); q.frustumCulled = false; this.group.add(q); return q; };
    const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.dark = new THREE.InstancedBufferAttribute(new Float32Array(n * 5), 1); flat.setAttribute('dark', this.dark); this.blobs = inst(flat, dot(), n * 5); this.blobs.renderOrder = 1;
    this.balls = inst(new THREE.SphereGeometry(1, 14, 10), lit(new THREE.MeshStandardMaterial({ color: '#d8f03a', roughness: 0.9, emissive: '#8a9a10', emissiveIntensity: 0.25 })), n); this.balls.castShadow = this.cast;
    this.trail = inst(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: '#e4ff4d', transparent: true, opacity: 0.2, depthWrite: false }), n * TR); this.group.traverse(o => { o.userData.play = 1; });
    for (let k = 0; k < n * 5; k++) this.blobs.setMatrixAt(k, _m.makeScale(0, 0, 0)); for (let k = 0; k < n; k++) this.balls.setMatrixAt(k, _m); for (let k = 0; k < n * TR; k++) this.trail.setMatrixAt(k, _m);
    this.courts.forEach((c, i) => this.set(i, choices[i] || 'shuffle', true));
  }
  get choices() { return this.courts.map(c => c.choice); }
  get busy() { return this.courts.some(c => c.at >= 0); }
  // the next point off the pile: never the one just played here, and one that few other courts are on
  draw(c) {
    const n = this.points.length, load = this.points.map((_, k) => this.courts.reduce((s, o) => s + (o !== c && (o.at === k || o.next === k) ? 1 : 0), 0) + (k === c.at && n > 1 ? 99 : 0)), low = Math.min(...load), pick = load.flatMap((v, k) => v === low ? [k] : []);
    return pick[Math.floor(this.random() * pick.length)];
  }
  ask(c) { return (PROGRAMMES[c.choice] || (() => this.points.findIndex(p => p.id === c.choice)))(this, c); }
  // change what court i plays. Going to shuffle lets the point on court finish first; anything else changes at once
  set(i, choice, opening = false) {
    const c = this.courts[i]; if (choice !== 'none' && !PROGRAMMES[choice] && !this.points.some(p => p.id === choice)) choice = 'shuffle'; const going = c.at >= 0 && choice === 'shuffle' && !opening; c.choice = choice;
    if (going) { c.next = this.ask(c); c.soon = null; } else { c.at = c.next = -1; const k = this.ask(c); this.start(c, k); if (opening && c.at >= 0) { const L = factsOf(this.point(c)).length; c.t = L * (0.08 + 0.62 * this.random()); } } // courts start part way through, so they never keep step
    c.seen = -9; this.onchange?.(c);
  }
  point(c) { return this.points[c.at].point; }
  start(c, k, t = 0) { c.b = k >= 0 && k === c.next ? c.soon : null; c.soon = null; c.walk = null; c.at = k; c.t = t; c.next = -1; if (k >= 0) c.next = this.ask(c); this.onchange?.(c); }
  // what a court is playing and what comes next, as soon as they have been worked out. True when its four can be drawn
  have(c) {
    if (c.at < 0) return true; const near = Math.min(0.9, (c.away ?? c.i * 40) / 1000); /* the closest courts first */ c.b ||= gather(this.point(c), c.four, near); if (c.next >= 0) c.soon ||= gather(this.points[c.next].point, c.four, 2 + (c.b ? Math.max(0, (c.b.length - c.t) / 100) : 1));
    if (!c.dressed) c.dressed = c.people.map(p => shaped(p.look, 0, near)).every(v => v); return !!c.b && c.dressed;
  }
  // called while the club is opening. True when everybody is ready, or after a moment when some are: the others come on court as they get ready
  ready(all = false) { do { const n = this.courts.filter(c => this.have(c)).length; if (n === this.courts.length || (n && !all && performance.now() - this.born > 1600)) return true; toil(all ? 200 : 12); } while (all); return false; }
  /* time */
  tick(dt) {
    this.time += dt; this.ahead();
    for (const c of this.courts) { if (c.at < 0 || !this.have(c)) continue; c.t += dt; if (!c.walk && c.t >= c.b.length) this.turn(c); else if (c.walk && c.t >= c.walk.T) this.start(c, c.walk.to, c.t - c.walk.T); }
  }
  ahead() { for (const c of this.courts) this.have(c); toil(6); }
  turn(c) {
    if (c.next < 0) { this.start(c, -1); c.seen = -9; return; } const b = c.b, n = c.soon; if (!n) { c.t = b.length; return; } /* they stand and wait */ const over = Math.min(0.1, c.t - b.length), to = c.next, by = (k, last) => [0, 1, 2, 3].map(w => { const i = k.order.indexOf(w), p = k.players[i]; return [p.data.slice(last ? (k.frames - 1) * POSE : 0, last ? k.frames * POSE : POSE), p.scale, p.hand === 'left']; });
    c.walk = { ...between(by(b, true), by(n, false)), to, held: n.held >= 0 ? n.order[n.held] : -1, scale: by(n, false).map(p => p[1]) }; c.t = over;
  }
  /* drawing */
  // the player for one of a court's four, no finer than has been made so far. q: 0 far, 1 near, 2 close up
  figure(c, w, q) {
    const p = c.people[w]; while (q > 0 && !shaped(p.look, q, q === 1 ? 1 : 4)) q--; let f = p.fig; if (!f) { f = p.fig = new Player(p.look, null, q); f.root.userData.play = f.mesh.userData.play = 1; f.mesh.castShadow = this.cast; c.root.add(f.root); } else if (f.detail !== q) f.set(p.look, q); return f;
  }
  hide(c) { c.people.forEach(p => { if (p.fig) p.fig.root.visible = false; }); if (c.show) { for (let k = 0; k < 5; k++) this.blobs.setMatrixAt(c.i * 5 + k, _m.makeScale(0, 0, 0)); this.balls.setMatrixAt(c.i, _m); for (let k = 0; k < TR; k++) this.trail.setMatrixAt(c.i * TR + k, _m); c.show = false; this.dirty = true; } }
  // out of the way while a single point is being watched
  show(on) { this.group.visible = on; if (!on) this.courts.forEach(c => this.hide(c)); }
  // put everybody where they are now. px: the height of the picture in pixels
  see(cam, px) {
    if (!this.group.visible) return;
    cam.updateMatrixWorld(); _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const lens = px / (2 * Math.tan(cam.fov * Math.PI / 360)); this.dirty = false; this.drawn = { near: 0, far: 0, posed: 0 };
    for (const c of this.courts) {
      c.away = c.box.distanceToPoint(cam.position); if (!_f.intersectsBox(c.box)) c.away += 300; const b = c.at >= 0 && this.have(c) ? c.b : null; if (!b || !_f.intersectsBox(c.box)) { this.hide(c); c.seen = -9; continue; } if (!c.show) { c.show = this.dirty = true; c.seen = -9; }
      const dc = c.box.distanceToPoint(cam.position), size = 6 * lens / Math.max(1, dc), gap = (size > 90 ? 0 : size > 42 ? 1 / 32 : 1 / 21) * this.ease, now = this.time, due = now - c.seen >= gap - 0.004 || now < c.seen;
      if (due) { c.seen = c.seen < 0 ? now - this.random() * gap : Math.max(c.seen + gap, now - gap); for (let w = 0; w < 4; w++) this.person(c, b, w, cam, lens); this.dirty = true; } else c.people.forEach(p => { this.drawn[p.isFar ? 'far' : 'near']++; });
      this.ball(c, b, cam);
    }
    if (this.dirty) { this.blobs.instanceMatrix.needsUpdate = this.dark.needsUpdate = true; } this.balls.instanceMatrix.needsUpdate = this.trail.instanceMatrix.needsUpdate = true;
  }
  person(c, b, w, cam, lens) {
    const i = b.order.indexOf(w), P = _pose; if (c.walk) sample(c.walk.players[w], c.walk.frames, c.t, P); else sample(b.players[i].data, b.frames, c.t, P);
    const [x, z] = spot(c, P[I.pel], P[I.pel + 2]), p = c.people[w], d = Math.hypot(cam.position.x - x, cam.position.y - c.y - 3, cam.position.z - z), h = 6 * lens / Math.max(1, d), near = !p.isFar, q = this.fine && h > (p.q === 2 ? 430 : 520) ? 2 : h >= (near ? 84 : 100) ? 1 : 0, f = this.figure(c, w, q); p.q = q; p.isFar = q === 0; f.root.visible = true;
    f.pose(P, 0, this.time); this.drawn[q ? 'near' : 'far']++; this.drawn.posed++;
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
  dispose() { this.tags?.forEach(m => { m.material.map.dispose(); m.material.dispose(); }); for (const c of this.courts) c.people.forEach(p => p.fig?.dispose()); dismiss(); this.group.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.material.dispose(); o.dispose(); } }); this.group.removeFromParent(); }
}
const _hold = new Float32Array(POSE);

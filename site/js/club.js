// Play on every court of a club at once. Each court has a programme, which is asked for the next point whenever one ends.
// Players far from the camera are simpler and move less often, and courts out of the picture only keep time.
import * as THREE from 'three';
import { lit, DECK_H } from './kit.js';
import { FPS, POSE, I } from './play/motion.js';
import { Player } from './play/player.js';
import { deal, dismiss, factsOf, gather, lookOf, shaped, stroll, toil } from './play/crew.js';
import { R } from './play/path.js';
import { textPlate } from './textures.js';

/* ---------- what a court can be set to */
// A programme answers with a point's place in the list, or -1 for an empty court. Any point's id is a programme too: that point, over and over.
// A game or a match would be one more of these, keeping its score on the court.
export const PROGRAMMES = {
  shuffle: (club, court) => club.draw(court),
  none: () => -1,
};

const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function sample(d, frames, t, out) { const u = clamp(t * FPS, 0, frames - 1.001), i = Math.floor(u), k = u - i, a = i * POSE, b = a + POSE; for (let j = 0; j < POSE; j++) out[j] = lerp(d[a + j], d[b + j], k); out[I.side] = d[(k < 0.5 ? a : b) + I.side]; return out; }

/* ---------- the club */
const dot = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float dark; varying vec2 u; varying float k; void main(){ u = uv*2.-1.; k = dark; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; varying float k; void main(){ float d = max(0., 1.-dot(u,u)); gl_FragColor = vec4(0.02,0.03,0.05, d*d*k); }' });
const TR = 22, _m = new THREE.Matrix4(), _q = [0, 0, 0], _v = new THREE.Vector3(), _f = new THREE.Frustum(), _pose = new Float32Array(POSE);

// a place on the court's own ruler, in the club
const spot = (c, u, v) => c.turn ? [c.x + u * c.cs + v * c.sn, c.z - u * c.sn + v * c.cs] : [c.x + u, c.z + v];

// Each court draws four of the players in looks.js when the club opens, and they stay there while the points change (see play/crew.js)
export class Club {
  // choices: one per court, each 'shuffle', 'none' or a point's id
  constructor(site, points, { choices = [], random = Math.random, fine = false } = {}) { // fine: the closest players may be drawn in still more detail
    this.site = site; this.points = points; this.random = random; this.group = new THREE.Group(); this.time = 0; this.ease = 1; this.onchange = null; this.cast = site.courts.length === 1; /* shadows on a court by itself */ this.fine = fine; this.born = performance.now(); this.joins = 99; const fours = deal(site.courts.length, random);
    const half = (c) => c.turn && c.yaw !== Math.PI / 2 ? [15 * Math.abs(Math.cos(c.yaw)) + 30 * Math.abs(Math.sin(c.yaw)), 15 * Math.abs(Math.sin(c.yaw)) + 30 * Math.abs(Math.cos(c.yaw))] : c.turn ? [30, 15] : [15, 30];
    this.courts = site.courts.map((c, i) => ({ i, x: c.x, z: c.z, y: c.y ?? DECK_H, turn: !!c.turn, cs: c.yaw === Math.PI / 2 ? 0 : Math.cos(c.yaw || 0), sn: Math.sin(c.yaw || 0), root: c.group, box: new THREE.Box3(new THREE.Vector3(c.x - half(c)[0], c.y ?? DECK_H, c.z - half(c)[1]), new THREE.Vector3(c.x + half(c)[0], (c.y ?? DECK_H) + 9, c.z + half(c)[1])), choice: 'none', at: -1, next: -1, t: 0, walk: null, b: null, soon: null, way: null, four: fours[i], people: fours[i].map(p => ({ look: lookOf(p), fig: null, isFar: true })), seen: -9, ball: new THREE.Vector3(), show: false }));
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
    if (going) { c.next = this.ask(c); c.soon = c.way = null; } else { c.at = c.next = -1; const k = this.ask(c); this.start(c, k); if (opening && c.at >= 0) { const L = factsOf(this.point(c)).length; c.t = L * (0.08 + 0.62 * this.random()); } } // courts start part way through, so they never keep step
    c.seen = -9; this.onchange?.(c);
  }
  point(c) { return this.points[c.at].point; }
  start(c, k, t = 0) { c.b = k >= 0 && k === c.next ? c.soon : null; c.soon = c.way = null; c.walk = null; c.at = k; c.t = t; c.next = -1; if (k >= 0) c.next = this.ask(c); this.onchange?.(c); }
  // what a court is playing, what comes next and the walk there, as soon as they have been worked out. True when its four can be drawn
  have(c) {
    if (c.at < 0) return true; const near = Math.min(0.9, (c.away ?? c.i * 40) / 1000); /* the closest courts first */ c.b ||= gather(this.point(c), c.four, near); if (c.next >= 0) c.soon ||= gather(this.points[c.next].point, c.four, 2 + (c.b ? Math.max(0, (c.b.length - c.t) / 100) : 1));
    if (c.b && c.soon) c.way ||= stroll(c.b, c.soon, c.four, 2.5 + Math.max(0, (c.b.length - c.t) / 100));
    if (!c.dressed && c.people.map(p => shaped(p.look, 0, near)).every(v => v) && this.joins > 0) { c.dressed = true; this.joins--; } return !!c.b && !!c.dressed;
  }
  // called while the club is opening, when everybody may come on at once: later it's a court at a time, and one player at a time in more detail, so no picture has much new in it. True when everybody is ready, or after a moment when some are: the others come on court as they get ready
  ready(all = false) { this.joins = 99; do { const n = this.courts.filter(c => this.have(c)).length; if (n === this.courts.length || (n && !all && performance.now() - this.born > 1600)) return true; toil(all ? 200 : 12); } while (all); return false; }
  /* time */
  tick(dt) {
    this.time += dt; this.ahead();
    for (const c of this.courts) { if (c.at < 0 || !this.have(c)) continue; c.t += dt; if (!c.walk && c.t >= c.b.length) this.turn(c); else if (c.walk && c.t >= c.walk.T) this.start(c, c.walk.to, c.t - c.walk.T); }
  }
  ahead() { this.joins = 1; for (const c of this.courts) this.have(c); toil(6); }
  turn(c) {
    if (c.next < 0) { this.start(c, -1); c.seen = -9; return; } const b = c.b, n = c.soon; if (!n || !c.way) { c.t = b.length; return; } /* they stand and wait */ const over = Math.min(0.1, c.t - b.length);
    c.walk = { ...c.way, to: c.next, held: n.held >= 0 ? n.order[n.held] : -1, scale: [0, 1, 2, 3].map(w => n.players[n.order.indexOf(w)].scale) }; c.t = over;
  }
  /* drawing */
  // the player for one of a court's four, no finer than has been made so far. q: 0 far, 1 near, 2 close up
  figure(c, w, q) {
    const p = c.people[w]; while (q > 0 && !shaped(p.look, q, q === 1 ? 1 : 4)) q--; let f = p.fig; if (q > (f ? f.detail : 0) && --this.finer < 0) q = f ? f.detail : 0; if (!f) { f = p.fig = new Player(p.look, null, q); f.root.userData.play = f.mesh.userData.play = 1; f.mesh.castShadow = this.cast; c.root.add(f.root); } else if (f.detail !== q) f.set(p.look, q); return f;
  }
  hide(c) { c.people.forEach(p => { if (p.fig) p.fig.root.visible = false; }); if (c.show) { for (let k = 0; k < 5; k++) this.blobs.setMatrixAt(c.i * 5 + k, _m.makeScale(0, 0, 0)); this.balls.setMatrixAt(c.i, _m); for (let k = 0; k < TR; k++) this.trail.setMatrixAt(c.i * TR + k, _m); c.show = false; this.dirty = this.ballDirty = this.trailDirty = true; } }
  // out of the way while a single point is being watched
  show(on) { this.group.visible = on; if (!on) this.courts.forEach(c => this.hide(c)); }
  // put everybody where they are now. px: the height of the picture in pixels
  see(cam, px) {
    if (!this.group.visible) return;
    cam.updateMatrixWorld(); _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const lens = px / (2 * Math.tan(cam.fov * Math.PI / 360)); this.dirty = this.ballDirty = this.trailDirty = false; this.finer = this.joins > 50 ? 99 : 1; this.drawn = { near: 0, far: 0, posed: 0 };
    for (const c of this.courts) {
      c.away = c.box.distanceToPoint(cam.position); if (!_f.intersectsBox(c.box)) c.away += 300; const b = c.at >= 0 && this.have(c) ? c.b : null; if (!b || !_f.intersectsBox(c.box)) { this.hide(c); c.seen = -9; continue; } if (!c.show) { c.show = this.dirty = this.ballDirty = true; c.seen = -9; }
      const dc = c.box.distanceToPoint(cam.position), size = 6 * lens / Math.max(1, dc), gap = (size > 90 ? 0 : size > 42 ? 1 / 32 : 1 / 21) * this.ease, now = this.time, due = now - c.seen >= gap - 0.004 || now < c.seen;
      if (due) { c.seen = c.seen < 0 ? now - this.random() * gap : Math.max(c.seen + gap, now - gap); for (let w = 0; w < 4; w++) this.person(c, b, w, cam, lens); this.dirty = true; } else c.people.forEach(p => { this.drawn[p.isFar ? 'far' : 'near']++; });
      this.ball(c, b, cam);
    }
    if (this.dirty) { this.blobs.instanceMatrix.needsUpdate = this.dark.needsUpdate = true; }
    if (this.ballDirty) this.balls.instanceMatrix.needsUpdate = true;
    if (this.trailDirty) this.trail.instanceMatrix.needsUpdate = true;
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
    const on = this.ballAt(c, b, c.t, _q), [x, z] = spot(c, _q[0], _q[2]), y = c.y + _q[1]; c.ball.set(x, y, z); const far = clamp(cam.position.distanceTo(_v.set(x, y, z)) / 24, 1, 2), r = R * far * on; _m.makeScale(r, r, r).setPosition(x, y, z); this.balls.setMatrixAt(c.i, _m); this.ballDirty = true;
    const h = Math.max(0, _q[1]), s = (0.17 + h * 0.022) * on, k = c.i * 5 + 4; _m.makeScale(s, 1, s).setPosition(x, c.y + 0.014, z); this.blobs.setMatrixAt(k, _m); this.dark.array[k] = 0.75 / (1 + h * 0.13); this.dirty = true;
    const live = !c.walk && c.t > b.ball.start && c.t < b.ball.end + 0.35; if (!live && !c.trailed) return; c.trailed = live; this.trailDirty = true; for (let j = 0; j < TR; j++) { const t = c.t - (j + 1) * 0.013, go = live && t > b.ball.start && t < b.ball.end; if (go) b.ball.at(t, _q); const [tx, tz] = spot(c, _q[0], _q[2]), a = go ? R * far * 0.9 * (1 - (j + 1) / (TR + 1)) : 0; _m.makeScale(a, a, a).setPosition(tx, c.y + _q[1], tz); this.trail.setMatrixAt(c.i * TR + j, _m); }
  }
  // a big number over each court, for choosing by. active: the court being changed
  labels(on, active = -1) {
    if (on && !this.tags) { this.tags = this.courts.map((c) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: textPlate(String(c.i + 1), { w: 128, h: 128, bg: '#0d1b16', font: '700 104px "Barlow Condensed", "Arial Narrow", sans-serif' }), depthTest: false, transparent: true, toneMapped: false, sizeAttenuation: false, fog: false })); m.position.set(c.x, c.y + 9, c.z); m.renderOrder = 22; m.userData.play = 1; this.group.add(m); return m; }); }
    this.tags?.forEach((m, i) => { m.visible = on; const k = i === active ? 0.074 : 0.056; m.scale.set(k, k, 1); m.material.color.set(i === active ? '#e4ff4d' : '#ffffff'); });
  }
  dispose() { this.tags?.forEach(m => { m.material.map.dispose(); m.material.dispose(); }); for (const c of this.courts) c.people.forEach(p => p.fig?.dispose()); dismiss(); this.group.traverse(o => { if (o.isInstancedMesh) { o.geometry.dispose(); o.material.dispose(); o.dispose(); } }); this.group.removeFromParent(); }
}
const _hold = new Float32Array(POSE);

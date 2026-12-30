// Who is on court: draws four of the players in looks.js for each one, and gets their movement and their shape worked out beside the page, in workers.
// Where a browser has no workers the same work is done here, a slice at a time.
import { BallPath } from './path.js';
import { baking, FPS, POSE } from './motion.js';
import { between } from './stroll.js';
import { LOOKS } from './looks.js';
import { PICKS, SIGNATURE } from './picks.js';
import { KITS } from './kits.js';
import { geometryOf, holds, adopt, drop } from './player.js';

/* ---------- the draw */
export const NAMES = Object.keys(LOOKS);
const shuffled = (a, random) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// four players for each of n courts, everybody once before anybody comes again. turn: 0 the first time someone is drawn, then 1, 2 and so on
export function deal(n, random = Math.random) { const out = []; let bag = [], turn = -1; for (let i = 0; i < n; i++) { if (bag.length < 4) { bag = shuffled(NAMES, random); turn++; for (const own of Object.values(SIGNATURE)) share(bag, own); } out.push(paired(bag.splice(0, 4).map(id => ({ id, turn })))); } return out; }
// somebody for each shot that belongs to a few players on every court, as far as they go round: the first four and the last four of a bag trade a player
function share(bag, own) { const has = (a, b) => bag.slice(a, b).filter(id => own.includes(id)), [p, q] = [has(0, 4), has(4)]; if (bag.length < 8 || !p.length === !q.length) return; const from = p.length ? p : q, i = bag.indexOf(from[0]), j = p.length ? i % 4 + 4 : i % 4; if (from.length > 1) [bag[i], bag[j]] = [bag[j], bag[i]]; }
// partners who are easy to tell apart: of the three ways to split four people, the first where neither pair is dressed too much alike
const paired = (q) => { const ways = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]].map(w => w.map(i => q[i])), least = (w) => Math.min(unlike(w[0], w[1]), unlike(w[2], w[3])); return ways.find(w => least(w) > 0.42) || ways.sort((a, b) => least(b) - least(a))[0]; };
const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), apart = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(...p.map((v, i) => v - q[i])); };
function unlike(a, b) { const p = lookOf(a), q = lookOf(b), on = (l) => l.headwear.style === 'none' ? l.hair.color : l.headwear.color; return apart(p.top.color, q.top.color) + 0.4 * apart(on(p), on(q)); }

/* ---------- somebody drawn again comes in other colors: main, second, trim, hat */
const DYES = [['#1f3150', '#16233b', '#e2b13c', '#e2b13c'], ['#9c3a2c', '#6f2a21', '#f1e7d3', '#f1e7d3'], ['#23583f', '#183d2c', '#f0c64a', '#f1ece0'], ['#d08a2a', '#9c6215', '#2a3140', '#2a3140'], ['#5b3a63', '#412848', '#cfe0dc', '#cfe0dc'], ['#1c7280', '#12505b', '#ffd9c2', '#f3efe6'], ['#55606d', '#3d4650', '#e76f51', '#e76f51'], ['#e6dcc6', '#b9ab8c', '#1f4b6b', '#1f4b6b']];
const worn = new Map();
export function lookOf({ id, turn }) {
  const k = id + ' ' + turn; if (worn.has(k)) return worn.get(k); let l = LOOKS[id];
  if (turn) {
    const [main, second, trim, hat] = DYES[(NAMES.indexOf(id) + turn * 3 + 1) % DYES.length], on = (v, c) => v && v !== 'none' ? c : v, pale = main === '#e6dcc6', h = l.headwear, two = h.style === 'two-tone cap';
    l = { ...l, top: { ...l.top, color: main, second, trim, under: on(l.top.under, trim), shirt: on(l.top.shirt, trim), letters: pale ? '#1f4b6b' : '#ffffff' }, headwear: { ...h, color: two ? main : hat, brim: two ? main : hat, sides: two ? h.sides : hat, trim: two ? h.trim : trim, letters: two && pale ? '#1f4b6b' : '#ffffff' }, bottom: { ...l.bottom, stripe: on(l.bottom.stripe, trim) }, shoes: { ...l.shoes, accent: main }, gloves: on(l.gloves, main), paddle: { ...l.paddle, color: hat, accent: main } };
  }
  worn.set(k, l); return l;
}

/* ---------- which of a court's four plays which part. The first two are partners, and so are the last two */
const KIT = Object.keys(KITS);
export const partsOf = (point) => { const free = [0, 1, 2, 3], put = point.players.map(p => { const i = KIT.indexOf(p.kit); return free.includes(i) ? free.splice(free.indexOf(i), 1)[0] : -1; }); return put.map(i => i < 0 ? free.shift() : i); };
// A shot that belongs to a few players goes to one of them, if one is on court. Partners stay partners, and everybody stays at their own end of the court: if the
// player for the shot is at the other one, the whole point is played turned round. Gives the point as this four play it, and who takes which part
const TURNED = new WeakMap();
export function turned(point) {
  let q = TURNED.get(point); if (q) return q; const r = (at) => [-at[0], at[1], -at[2]], ball = point.ball.map(e => e.at ? { ...e, at: r(e.at) } : e);
  TURNED.set(point, q = { ...point, ball, players: point.players.map(p => ({ ...p, end: p.end === 'near' ? 'far' : 'near', track: p.track.map(([t, x, z]) => [t, -x, -z]), ...(p.rest != null && { rest: p.rest + 180 }) })), ...(point.gestures && { gestures: point.gestures.map(g => ({ ...g, at: r(g.at) })) }) }); return q;
}
export function castOf(point, four) {
  const f = factsOf(point), h = f.hits.find(h => SIGNATURE[h.stroke]); if (!h) return { point, order: f.order }; const own = SIGNATURE[h.stroke], i = f.order[point.players.findIndex(p => p.id === h.by)], w = own.includes(four[i].id) ? i : four.findIndex(p => own.includes(p.id));
  return w < 0 ? { point, order: f.order } : { point: (i ^ w) & 2 ? turned(point) : point, order: f.order.map(v => v ^ i ^ w) };
}

/* ---------- what a point is, whoever plays it */
const FACTS = new WeakMap(); let count = 0;
export function factsOf(point) {
  let f = FACTS.get(point); if (f) return f; const ball = new BallPath(point.ball), length = point.length || ball.end + 2, toss = point.ball.find(e => e.type === 'toss');
  FACTS.set(point, f = { at: count++, length, frames: Math.ceil(length * FPS) + 1, ball, toss, held: toss ? point.players.findIndex(p => p.id === toss.by) : -1, hits: point.ball.filter(e => e.type === 'hit'), order: partsOf(point) }); return f;
}

/* ---------- the work */
const MOVES = new Map(), WAYS = new Map(), jobs = new Map(), KEEP = 48; // about half a megabyte each (~24 MB cap, fits 10 courts + prefetch)
const part = (id) => ({ height: LOOKS[id].height, swings: PICKS[id] });
let hands = null, slice = null;
export function hire(n = typeof navigator === 'undefined' ? 0 : Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 4) - 1))) { // start the workers. 0: none
  hands?.forEach(w => w.w.terminate()); hands = []; const src = typeof Worker === 'undefined' ? null : new URL('./worker.js', import.meta.url);
  for (let i = 0; src && i < n; i++) try { const h = { w: new Worker(src, { type: 'module' }), job: null, knows: new Set(), up: false }; h.w.onmessage = ({ data: m }) => { if (m.ready) h.up = true; else { const j = h.job; h.job = null; if (m.error) { console.warn('A player had to be worked out on the page:', m.error); j.here = true; j.out = false; } else done(j, m.r); } send(); }; h.w.onerror = (e) => { e.preventDefault?.(); fire(h); }; hands.push(h); } catch { break; }
}
const fire = (h) => { h.w.terminate(); hands = hands.filter(q => q !== h); if (h.job) h.job.out = false; send(); };
function done(j, r) { jobs.delete(j.key); if (j.shape) adopt(j.look, j.q, r); else if (j.ends) WAYS.set(j.key, r); else { MOVES.set(j.key, r); if (MOVES.size > KEEP) MOVES.delete(MOVES.keys().next().value); } }
const first = (ok) => { let b = null; for (const j of jobs.values()) if (!j.out && ok(j) && (!b || j.rank < b.rank)) b = j; return b; };
function send() {
  for (const h of hands) { if (h.job) continue; const j = first(j => !j.here); if (!j) return; j.out = true; h.job = j; const at = j.point ? factsOf(j.point).at : 0; h.w.postMessage(j.shape ? { kind: 'shape', look: j.look, q: j.q } : j.ends ? { kind: 'walk', ends: j.ends } : { kind: 'move', at, point: h.knows.has(at) ? null : j.point, role: j.role, ...part(j.id) }); if (j.point) h.knows.add(at); }
}
function ask(key, rank, make) { if (!hands) hire(); const j = jobs.get(key); if (j) { j.rank = rank; return; } jobs.set(key, { key, rank, ...make() }); send(); }
// work that no worker can do, for about ms milliseconds. True when there is none left
export function toil(ms = 8) {
  const t = performance.now(), ok = hands?.length ? (j) => j.here : () => true; let j; while ((j = slice || first(ok)) && performance.now() - t < ms) {
    slice = null; j.out = true; if (j.shape) { geometryOf(j.look, j.q); jobs.delete(j.key); continue; } if (j.ends) { done(j, between(...j.ends)); continue; } j.gen ||= baking(j.point, j.role, part(j.id)); const s = j.gen.next(); if (s.done) done(j, s.value.players[0].data); else slice = j;
  } return !j;
}
const moveKey = (point, role, id) => `${factsOf(point).at} ${role} ${id}`;
// how player id moves in one part of a point, or null while that is being worked out. rank: how soon it is wanted, 0 first. It may change from one ask to the next
export function moves(point, role, id, rank = 0) { const k = moveKey(point, role, id), d = MOVES.get(k); if (d) { MOVES.delete(k); MOVES.set(k, d); return d; } ask(k, rank, () => ({ point, role, id })); return null; }
// how a court's four walk from the end of one point to the start of the next, once: whoever asks gets it and it is forgotten. Null while it is being worked out
const ends = (b, last) => [0, 1, 2, 3].map(w => { const i = b.order.indexOf(w), p = b.players[i]; return [p.data.slice(last ? (b.frames - 1) * POSE : 0, last ? b.frames * POSE : POSE), p.scale, p.hand === 'left']; });
export function stroll(from, to, four, rank = 0) {
  const k = `walk ${from.at} ${to.at} ${four.map(p => p.id)}`, w = WAYS.get(k); if (w) { WAYS.delete(k); return w; }
  ask(k, rank, () => { const a = ends(from, true), b = ends(to, false); return { ends: [a, b] }; }); return null;
}
// true when somebody's shape is ready to draw. q: 0 far, 1 near, 2 close up
export function shaped(look, q, rank = 0) { if (holds(look, q)) return true; ask('shape ' + q + JSON.stringify(look), rank, () => ({ shape: true, look, q })); return false; }
// a point with four of the players in it, as motion.js would bake it, or null while someone is still being worked out. now: finish it at once
export function gather(asked, four, rank = 0, now = false) {
  const { point, order } = castOf(asked, four), f = { ...factsOf(point), order }; let all = true; const data = point.players.map((p, i) => { const id = four[f.order[i]].id, d = moves(point, p.id, id, rank); if (!d) all = false; return d; });
  if (!all && !now) return null;
  const players = point.players.map((p, i) => { const id = four[f.order[i]].id; let d = data[i]; if (!d) { const g = baking(point, p.id, part(id)); let s; while (!(s = g.next()).done); d = s.value.players[0].data; const j = jobs.get(moveKey(point, p.id, id)); if (j && !j.out) jobs.delete(j.key); MOVES.set(moveKey(point, p.id, id), d); } return { ...p, ...part(id), who: id, scale: LOOKS[id].height / 5.8, data: d }; });
  return { ...f, players };
}
// the club has closed: forget the borrowed colors and the finer shapes, and whatever was still being asked for
export function dismiss() { for (const [k, j] of jobs) if (!j.out) jobs.delete(k); WAYS.clear(); drop((look, q) => q > 0 || !Object.values(LOOKS).includes(look)); }
export const waiting = () => jobs.size;

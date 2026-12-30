// The swing test page. Choose a player and a stroke, then a swing for it: the page plays that swing on that player and keeps it as the pick.
// Everyone at once stand side by side, each with their own pick. Looks changes one of our own players, setting by setting (looks-panel.js).
// Players come from players/list.js, swings from site/js/play/strokes.js, and the picks and names it starts from out of site/js/play/picks.js.
import * as THREE from 'three';
import { OrbitControls } from '../../site/lib/OrbitControls.js';
import { FPS } from '../../site/js/play/motion.js';
import { STROKES, SWINGS, swingsFor } from '../../site/js/play/strokes.js';
import { NAMES, PICKS, SIGNATURE } from '../../site/js/play/picks.js';
import { LEVELS, suits } from './setup.js';
import { LOOKS } from '../../site/js/play/looks.js';
import { fileText } from './picks-file.js';
import { courtView } from './courtview.js';
import { looksText } from './looks-file.js';
import { panel, mend, feet } from './looks-panel.js';
import { MISFITS } from '../results.js';
import { PLAYERS } from '../players/list.js';

const $ = (id) => document.getElementById(id), fail = (m) => { $('wait').hidden = false; $('msg').textContent = m; }, STROKE = { serve: 'Serve', overhead: 'Overhead', forehand: 'Forehand', backhand: 'Backhand', 'forehand-lob': 'Forehand lob', 'backhand-lob': 'Backhand lob', 'forehand-volley': 'Forehand volley', 'backhand-volley': 'Backhand volley',
  cutter: 'Cutter', roller: 'Roller', 'forehand-dropshot': 'Forehand dropshot', 'backhand-dropshot': 'Backhand dropshot', 'forehand-dink': 'Forehand dink', 'backhand-dink': 'Backhand dink', tweener: 'Tweener' };
const WAS = { 'push-overhead': 'was Open-face cutter', 'light-slice-overhead': 'was Open-stance cutter' }; // names that were on this page before
const make = (text, on, more = {}) => { const b = document.createElement('button'); b.textContent = text; if (WAS[more['data-k']]) { const s = document.createElement('small'); s.textContent = WAS[more['data-k']]; b.append(' ', s); } for (const k in more) b.setAttribute(k, more[k]); b.addEventListener('click', on); return b; };

// the picks and names, kept in this browser where it allows that. Anything in them that the repo no longer has is dropped
const KEY = 'paddle-swing-picks', copyOf = (v) => JSON.parse(JSON.stringify(v)); let names = copyOf(NAMES), picks = copyOf(PICKS), kept = true;
const OLD = { 'test-player': 'mara', maya: 'tess', ray: 'jay' }, renamed = (q) => { for (const k in OLD) if (q?.[k]) { q[OLD[k]] ||= q[k]; delete q[k]; } return q; }; // what was saved under a player's earlier name
const take = (q) => { renamed(q?.picks); for (const k in NAMES) if (typeof q?.names?.[k] === 'string' && q.names[k].trim()) names[k] = q.names[k].slice(0, 40); for (const w in PICKS) for (const k of STROKES) { const v = q?.picks?.[w]?.[k]; if (SWINGS[v]?.stroke === k) picks[w][k] = v; } };
try { take(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { kept = false; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ names, picks })); } catch { kept = false; } };
// the looks, kept the same way
// only what was changed is kept, so that a player whose look changes in the repo changes here too
const LKEY = 'paddle-player-look-changes', looks = copyOf(LOOKS), before = (q) => { // the older way kept every player whole: what was only the repo's look of the time is dropped, and mouths had other words
  for (const l of Object.values(q || {})) { if (l.mouth === 'open') l.mouth = 'open smile'; else if (l.mouth === 'closed') l.mouth = l.face?.smile > 0.3 ? 'smile' : 'relaxed'; } const e = q?.mara?.earrings; if (e?.style === 'hoops' && e.size === 0.35) delete q.mara.earrings; return q; };
try { const now = localStorage.getItem(LKEY), q = now ? renamed(JSON.parse(now)) : before(renamed(JSON.parse(localStorage.getItem('paddle-player-looks') || 'null'))); for (const k in looks) mend(looks[k], q?.[k]); } catch { kept = false; }
const changes = (a, b) => { const o = {}; for (const k in a) { if (a[k] && typeof a[k] === 'object') { const d = changes(a[k], b[k] || {}); if (Object.keys(d).length) o[k] = d; } else if (a[k] !== b[k]) o[k] = a[k]; } return o; };
const keepLooks = () => { try { localStorage.setItem(LKEY, JSON.stringify(changes(looks, LOOKS))); } catch { kept = false; } };
// which balls a player can make a swing with: the ones it is meant for, less any that failed tools/pairtest.mjs
const levels = (who, id) => LEVELS.filter(l => suits(id, l) && !MISFITS[who]?.[id]?.includes(l));

function deck(R, main, under, line) { // a round of deck boards with one white line
  const g = new THREE.Group(), w = 0.5, gap = 0.016, std = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), board = std(main), white = std('#eef0ec'), base = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.24, 96), std(under)); base.position.y = -0.155; base.receiveShadow = true; g.add(base);
  const strip = (x0, x1, m, y, z0, z1) => { const s = new THREE.Shape(), N = 10, E = (x) => Math.sqrt(Math.max(0, R * R - x * x)); s.moveTo(x0, z0 ?? -E(x0)); for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N; s.lineTo(x, z0 ?? -E(x)); } for (let i = N; i >= 0; i--) { const x = x0 + (x1 - x0) * i / N; s.lineTo(x, z1 ?? E(x)); } const q = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), m); q.position.y = y; q.receiveShadow = true; g.add(q); };
  for (let x = -R; x < R - 0.01; x += w) { const a = x + gap / 2, b = x + w - gap / 2; strip(a, b, board, 0); const m = Math.sqrt(Math.max(0, R * R - (line + 0.085) ** 2)), A = Math.max(a, -m), B = Math.min(b, m); if (B > A) strip(A, B, white, 0.003, line - 0.085, line + 0.085); } return g;
}

async function start() {
  const canvas = $('c'); let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { return fail('This browser can’t draw 3D right now. Try another browser or device.'); }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#e8b64a'); const small = deck(5.4, '#3b7f6c', '#1c443a', 3), big = deck(24, '#3b7f6c', '#1c443a', 6); big.visible = false; const court = courtView(); scene.add(small, big, court.root);
  const sun = new THREE.DirectionalLight('#fff3df', 3.0); sun.position.set(-4.5, 9.5, -8); sun.target.position.set(0, 3, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -6, near: 1, far: 26 }); const rim = new THREE.DirectionalLight('#ffffff', 1.3); rim.position.set(7, 6, 8); scene.add(sun, sun.target, rim, new THREE.HemisphereLight('#dfe8ff', '#a08a6c', 2.0));
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 260), ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 1.2; ctl.maxDistance = 26; ctl.maxPolarAngle = 1.75;
  const balls = [], bm = new THREE.MeshStandardMaterial({ color: '#dcf23f', roughness: 0.7 }), bg = new THREE.SphereGeometry(1, 20, 14); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(bg, bm); m.visible = false; scene.add(m); balls.push(m); }

  const players = await Promise.all(PLAYERS.map(f => f())), bodies = {}, S = { who: null, what: 'ready', hand: 'right', ball: 'middle', view: 'whole', court: false, t: 0, run: true, slow: false, rest: 0 }; let was = false, clip = null, body = null, fly = null, last = 0, follow = null, at0 = null, turn = 0;
  const stroke = () => STROKES.includes(S.what) ? S.what : null, player = () => S.who === 'all' ? ALL : players.find(p => p.id === S.who), swing = () => stroke() && picks[S.who]?.[S.what], ALL = { id: 'all', name: 'Everyone', extras: [['ready', 'Ready'], ['hips', 'Hands on hips'], ['up', 'Hand up']], first: 'ready' }, called = (p) => p.look || p === ALL ? p.name : 'the ' + p.name.toLowerCase();

  const label = () => { const n = clip.hit === null ? null : S.t - clip.hit; $('when').textContent = n === null ? '' : Math.abs(n) < 0.009 ? 'At the hit' : `${Math.abs(n).toFixed(2)} seconds ${n < 0 ? 'before' : 'after'} the hit`; };
  const show = () => { if (!clip) return; clip.draw(S.t, performance.now() / 1000); const many = clip.balls?.(S.t); balls.forEach((m, k) => { const p = many ? many[k] : k < 6 && clip.ballAt(S.t - k * 0.012); m.castShadow = !!many || k === 0; m.visible = !!p && (many || court.root.visible || Math.hypot(p[0], p[2]) < 16); if (p) { m.position.set(...p); m.scale.setScalar(clip.ballSize * (many ? 1 : 1 - k * 0.13) * (court.root.visible ? 1.5 : 1)); } }); if (court.root.visible) court.at(S.t); label(); $('time').value = S.t / clip.length; };
  // works out what is chosen now. A swing that doesn't fit is never played: the ball changes to one that suits it, or nothing plays
  const fresh = (again = true) => {
    const k = stroke(), id = swing(), can = k && id ? levels(S.who, id) : LEVELS; if (k && can.length && !can.includes(S.ball)) S.ball = can.includes('middle') ? 'middle' : can[0]; $('ball').value = S.ball; for (const o of $('ball').querySelectorAll('option')) o.disabled = !!k && !can.includes(o.value); $('ball').disabled = !k;
    $('says').textContent = !k ? player().extras.find(e => e[0] === S.what)[1] : !id ? `${STROKE[k]}, each with their own swing` : can.length ? names[id] : `${names[id]} doesn’t fit ${called(player())}`;
    const on = S.court && !!k && S.who !== 'all' && can.length > 0; if (can.length) clip = body.clip(id || S.what, S.hand, S.ball, on); if (on) court.set(clip.flight); court.root.visible = on; small.visible = !on && !body.all; ctl.maxDistance = body.all ? 150 : on ? 110 : 26;
    const only = SIGNATURE[k]; $('note').textContent = [on ? clip.flight.says : '', only && S.who !== 'all' && !only.includes(S.who) ? `in points, only ${only.map(w => LOOKS[w].name).join(' and ')} play it` : ''].filter(Boolean).join('; ').replace(/^i/, 'I'); if (S.court !== was) { was = S.court; if (S.view) go(true); } else if (S.court && S.view === 'court') go(true); if (again || S.t > clip.length) S.t = 0; S.rest = 0; show();
  };
  const offCourt = () => { if (S.court) { S.court = false; fresh(false); } };
  const press = (box, k) => { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.k === k)); };
  const menus = () => {
    const p = player(); $('strokes').replaceChildren(...[...p.extras, ...STROKES.map(k => [k, STROKE[k]])].map(([k, n]) => make(n, (e) => { S.what = k; e.currentTarget.scrollIntoView?.({ inline: 'center', block: 'nearest' }); choices(); fresh(); play(true); if (!follow && S.view) go(); }, { 'data-k': k }))); choices();
  };
  const choices = () => {
    const k = stroke(); press($('strokes'), S.what); if (!k) { const n = document.createElement('p'); n.textContent = 'Pick a stroke to see its swings'; $('swings').replaceChildren(n); return; } if (S.who === 'all') { const n = document.createElement('p'); n.textContent = 'Everyone plays their own pick. Choose one player to change theirs'; $('swings').replaceChildren(n); return; }
    $('swings').replaceChildren(...swingsFor(k).map(id => { const ok = levels(S.who, id).length > 0; return make(ok ? names[id] : `${names[id]}: doesn’t fit`, () => { if (!ok) { $('says').textContent = `${names[id]} doesn’t fit ${called(player())}, so it isn’t played`; return; } picks[S.who][k] = id; keep(); press($('swings'), id); fresh(); play(true); }, { 'data-k': id, ...(ok ? {} : { 'aria-disabled': 'true' }) }); })); press($('swings'), swing());
  };
  const loaded = (p, say) => bodies[p.id] ||= p.load(say, looks[p.id]).catch((e) => { delete bodies[p.id]; throw e; });
  // everyone, side by side: from the front, the first is on the left. In a tall window swings go in two rows, so nobody is too small
  const everyone = async (say) => {
    const list = []; for (const p of players) { say(`Getting ${called(p)} ready, ${list.length + 1} of ${players.length}`); list.push([p, await loaded(p)]); } const root = new THREE.Group(), slots = list.map(() => new THREE.Group()); root.add(...slots);
    return { root, all: list, slots, hands: {}, enter() { list.forEach(([, b], i) => slots[i].add(b.root)); },
      clip(what, hand, level) {
        const k = STROKES.includes(what), c = list.map(([p, b]) => { if (!k) return b.clip(p.extras.some(e => e[0] === what) ? what : 'ready', hand, level); const id = picks[p.id][what], can = levels(p.id, id); return b.clip(id, hand, can.includes(level) || !can.length ? level : can.includes('middle') ? 'middle' : can[0]); }), n = c.length, tall = innerWidth < innerHeight * 0.8, rows = k && tall ? 2 : 1, gap = k ? (tall ? 5 : 5.6) : tall ? 2.15 : 2.9, per = Math.ceil(n / rows), at = c.map((_, i) => { const r = Math.floor(i / per), m = Math.min(per, n - r * per); return [((m - 1) / 2 - i % per) * gap, r * 9 - (rows - 1) * 4.5]; });
        const hit = k ? Math.max(...c.map(q => q.hit)) : null, late = c.map(q => k ? hit - q.hit : 0);
        return { length: Math.max(...c.map((q, i) => q.length + late[i])), hit, high: c.some(q => q.high), ballSize: 0.104, wide: (per - 1) * gap + (k ? 6 : 3), rows,
          draw(t, now) { c.forEach((q, i) => { slots[i].position.set(at[i][0], 0, at[i][1]); q.draw(k ? Math.min(q.length, Math.max(0, t - late[i])) : (t + i * 0.43) % (q.length || 1), now + i * 0.37); }); }, ballAt: () => null,
          balls: (t) => c.map((q, i) => { const p = q.ballAt(t - late[i]); return p && Math.hypot(p[0], p[2]) < 7 && [p[0] + at[i][0], p[1], p[2] + at[i][1]]; }) };
      }, tick(ms) { for (const [, b] of list) b.tick?.(ms); } };
  };
  const use = async (who) => {
    const mine = ++turn, p = who === 'all' ? ALL : players.find(q => q.id === who), say = (t) => { if (mine === turn) $('msg').textContent = t; }; press($('models'), who); if (!bodies[who]) { $('wait').hidden = false; say(`Getting ${called(p)} ready`); }
    let b; try { b = await (who === 'all' ? everyone(say) : loaded(p, (u) => say(`Loading ${called(p)}: ${Math.round(u * 100)}%`))); } catch (e) { console.error(e); if (mine === turn) { fail(`${p.name} didn’t load. Press the button to try again.`); press($('models'), S.who); } return; }
    if (mine !== turn) return; if (body) scene.remove(body.root); body = b; b.enter?.(); scene.add(b.root); S.who = who; const all = !!b.all; big.visible = all; const c = sun.shadow.camera; Object.assign(c, all ? { left: -22, right: 22, top: 12, bottom: -12 } : { left: -6, right: 6, top: 7, bottom: -6 }); c.updateProjectionMatrix(); tags();
    if (!stroke() && !p.extras.some(e => e[0] === S.what)) S.what = p.first; for (const o of $('view').options) o.disabled = o.value === 'court' ? all : ['paddle', 'free', 'head', 'feet'].includes(o.value) && !b.hands[o.value]; if (all) S.court = false; if (all && S.view === 'court') S.view = 'whole'; if (follow || !S.view) S.view = S.court ? 'court' : 'whole'; if (body.hands[$('view').value] && S.view === 'whole' && !$('looks').hidden) S.view = $('view').value; $('view').value = S.view; follow = null;
    $('dress').disabled = !p.look; if (!p.look) dress(false); else if (!$('looks').hidden) open(); $('wait').hidden = true; menus(); fresh(); scene.updateMatrixWorld(true); if (S.view) go(true);
  };
  const named = [], tags = () => { $('tags').replaceChildren(); named.length = 0; if (body?.all) for (const [p, b] of body.all) { const s = document.createElement('span'); s.append(p.name, document.createElement('br'), feet(b.height())); $('tags').append(s); named.push(s); } }, V3 = new THREE.Vector3();
  const place = () => named.forEach((s, i) => { const [, b] = body.all[i], q = body.slots[i].position; V3.set(q.x, b.height() + (stroke() ? 1.05 : 0.45), q.z).project(cam); const y = Math.max(158, (1 - V3.y) / 2 * innerHeight); s.style.transform = `translate(${((V3.x + 1) / 2 * innerWidth).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; s.style.visibility = V3.z < 1 ? 'visible' : 'hidden'; });

  // changing a look: roughly while something moves, in full once it rests
  let wait = 0, rough = 0; const changed = () => JSON.stringify(looks[S.who]) !== JSON.stringify(LOOKS[S.who]), wear = (r) => { const h = body.height(); body.wear(looks[S.who], r); if (h !== body.height()) fresh(false); else show(); };
  const P = panel($('body'), { view: (v) => { if ($('looks').hidden || !body.wear) return; S.view = v; $('view').value = v; offCourt(); go(); }, change: (l, r) => { clearTimeout(wait); if (r) { if (!rough) rough = requestAnimationFrame(() => { rough = 0; wear(true); }); wait = setTimeout(() => { wear(false); keepLooks(); }, 260); } else { cancelAnimationFrame(rough); rough = 0; wait = setTimeout(() => { wear(false); keepLooks(); }, 0); } old = null; again(); } });
  let old = null; const again = () => { $('plain').textContent = old ? 'Undo' : 'Start over'; $('plain').disabled = !old && !changed(); $('said').textContent = ''; $('looks-text').hidden = true; };
  const open = () => { $('looks-title').textContent = player().name; again(); if (!kept) $('where').textContent = 'This browser isn’t keeping your changes, so copy them before you leave the page.'; P.show(looks[S.who]); };
  const dress = (on) => { if ($('looks').hidden === !on) return; $('looks').hidden = !on; document.body.classList.toggle('dressing', on); $('dress').setAttribute('aria-pressed', String(on)); if (on) open(); else { S.view = 'whole'; $('view').value = 'whole'; offCourt(); } size(); };
  $('dress').addEventListener('click', () => dress($('looks').hidden)); $('undress').addEventListener('click', () => { dress(false); $('dress').focus(); }); $('looks').addEventListener('keydown', (e) => { if (e.key === 'Escape') { dress(false); $('dress').focus(); } });
  $('plain').addEventListener('click', () => { const w = S.who, was = copyOf(looks[w]); mend(looks[w], old || LOOKS[w]); old = old ? null : was; wear(false); keepLooks(); P.show(looks[w]); again(); });
  $('copy-looks').addEventListener('click', async () => { const t = $('looks-text'); t.value = looksText(looks); try { await navigator.clipboard.writeText(t.value); $('said').textContent = 'Copied, with every player in it.'; } catch { t.hidden = false; t.focus(); t.select(); $('said').textContent = 'This browser didn’t let the page copy. The text is selected, so copy it from there.'; } });

  // the player faces away from +z, so the front is at minus z. The paddle side changes with the hand
  const NEAR = { paddle: [1.5, 0.7, -3.6], free: [1.5, 0.7, -3.6], head: [0.9, 0.35, -3.0], feet: [2.0, 1.1, -3.6] }; let room = [1, 0.66]; // how much of the window's width and height is free
  const spot = () => { const v = S.view, m = S.hand === 'left' ? -1 : 1, all = clip.wide, h = all ? 7.6 + (clip.high ? 2.4 : 0) + clip.rows * 1.6 : clip.high ? 9.4 : 7.2, w = all || (clip.high ? 5.8 : 5.2), y = clip.high ? 4.1 : 3.1; follow = body.hands[v] || null;
    if (v === 'court' && clip.flight) { // everything from the player to where the ball ends up, seen from behind and above, on the paddle side
      const f = clip.flight, Q = [[0, 0, 0], [0, 7.5, 0], ...f.way.map(([, q]) => [q[0] - f.x, q[1], q[2] - f.z])].map(q => new THREE.Vector3(...q)), B = new THREE.Box3().setFromPoints(Q), A = B.getCenter(new THREE.Vector3()), d = new THREE.Vector3((cam.aspect < 0.8 ? 0.35 : 0.9) * m, f.lands?.at[2] > -7 ? 1.15 : 0.6 /* over the net, to see a short ball land */, 0.8).normalize(), X = new THREE.Vector3(0, 1, 0).cross(d).normalize(), Y = d.clone().cross(X), fy = Math.tan(cam.fov * Math.PI / 360), D = Math.max(14, ...Q.map(q => { const e = q.sub(A); return e.dot(d) + Math.max((Math.abs(e.dot(X)) + 1.5) / (fy * cam.aspect * room[0]), (Math.abs(e.dot(Y)) + 1.2) / (fy * room[1])); })); return [A.clone().addScaledVector(d, D), A]; }
    if (follow) { const p = follow.getWorldPosition(new THREE.Vector3()), k = v === 'free' ? -m : m, n = NEAR[v]; return [p.clone().add(new THREE.Vector3(n[0] * k, n[1], n[2]).multiplyScalar(Math.max(cam.aspect < 0.8 ? 1.25 : 1, 0.5 / room[1]))), p]; }
    const A = new THREE.Vector3(0, y, 0), d = new THREE.Vector3(...{ whole: all ? [0, 0.10 + 0.16 * clip.rows, -1] : [0.62 * m, 0.16, -1], front: [0, 0.06, -1], side: [m, 0.06, 0], back: [0.12 * m, 0.10, 1] }[!v || v === 'court' ? 'whole' : v]).normalize(), f = Math.tan(cam.fov * Math.PI / 360); return [A.clone().addScaledVector(d, Math.max(h / 2 / f / room[1], w / 2 / (f * cam.aspect * room[0]))), A]; };
  const go = (now) => { const [p, a] = spot(); if (now) { cam.position.copy(p); ctl.target.copy(a); fly = null; at0 = follow ? a.clone() : null; } else fly = { p0: cam.position.clone(), a0: ctl.target.clone(), k: 0 }; };
  const play = (on) => { S.run = on; $('play').textContent = on ? 'Pause' : 'Play'; };

  $('models').replaceChildren(...[...players, ALL].map(p => make(p.name, (e) => { e.currentTarget.scrollIntoView?.({ inline: 'center', block: 'nearest' }); use(p.id); }, { 'data-k': p.id, 'aria-pressed': 'false' })));
  $('hand').addEventListener('change', () => { S.hand = $('hand').value; fresh(false); if (S.view) go(); }); $('ball').addEventListener('change', () => { S.ball = $('ball').value; fresh(); play(true); }); $('view').addEventListener('change', () => { S.view = $('view').value; const on = S.view === 'court'; if (on && !stroke()) { S.what = 'cutter'; choices(); } if (on !== S.court) { S.court = on; fresh(); play(true); } go(); });
  for (const b of document.querySelectorAll('[data-step]')) b.addEventListener('click', () => { play(false); S.t = Math.min(clip.length, Math.max(0, (Math.round(S.t * FPS) + +b.dataset.step) / FPS)); show(); });
  $('play').addEventListener('click', () => { if (!S.run && S.t >= clip.length - 0.01) S.t = 0; play(!S.run); }); $('slow').addEventListener('click', () => { S.slow = !S.slow; $('slow').setAttribute('aria-pressed', String(S.slow)); });
  $('time').addEventListener('input', () => { play(false); S.t = +$('time').value * clip.length; show(); });
  canvas.addEventListener('keydown', (e) => { const s = { ArrowLeft: 0.12, ArrowRight: -0.12 }[e.key]; if (!s) return; e.preventDefault(); loose(); const o = cam.position.clone().sub(ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), s); cam.position.copy(ctl.target).add(o); });
  const loose = () => { fly = null; if (!follow) S.view = null; else at0 = follow.getWorldPosition(new THREE.Vector3()); }; ctl.addEventListener('start', loose); // turning the view by hand keeps following a hand

  // the sheet of picks and names
  const write = () => { $('text').value = fileText(names, picks); if (!kept) $('keep').textContent = 'This browser isn’t keeping what you pick, so copy it before you leave the page. It doesn’t change the repo or the courts.'; }; let before = null;
  const list = () => { $('names').replaceChildren(...STROKES.flatMap(k => swingsFor(k).map(id => { const l = document.createElement('label'), s = document.createElement('span'), i = document.createElement('input'); s.textContent = STROKE[k]; i.value = names[id]; i.maxLength = 40; i.setAttribute('aria-label', `Name of a ${STROKE[k].toLowerCase()} swing`); i.addEventListener('input', () => { names[id] = i.value.trim() || NAMES[id]; keep(); write(); }); l.append(s, i); return l; }))); write(); };
  const back = (n) => { before = n; $('reset').textContent = n ? 'Undo' : 'Back to the repo’s picks'; };
  $('picks').addEventListener('click', () => { back(null); $('told').textContent = ''; list(); $('sheet').showModal(); }); $('close').addEventListener('click', () => $('sheet').close()); $('sheet').addEventListener('close', () => { choices(); fresh(false); });
  $('reset').addEventListener('click', () => { const was = { names, picks }; if (before) { ({ names, picks } = before); back(null); $('told').textContent = 'Your picks and names are back.'; } else { names = copyOf(NAMES); picks = copyOf(PICKS); back(was); $('told').textContent = 'These are the repo’s own picks and names.'; } keep(); list(); });
  $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('text').value); $('told').textContent = 'Copied.'; } catch { $('text').focus(); $('text').select(); $('told').textContent = 'This browser didn’t let the page copy. The text is selected, so copy it from there.'; } });

  function size() { const W = innerWidth, H = innerHeight, on = !$('looks').hidden, side = on && W > 760 ? 340 : 0, low = on && W <= 760; renderer.setSize(W, H, false); cam.aspect = W / H; room = [(W - side) / W, low ? 0.30 : 0.66]; cam.setViewOffset(W, H, side / 2, Math.round(H * (low ? 0.20 : H > 480 ? 0.095 : 0.12)), W, H); cam.updateProjectionMatrix(); if (S.view && clip) go(true); } size(); addEventListener('resize', size); await use(players[0].id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; if (calm) play(false);
  renderer.setAnimationLoop((ms) => {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; if (!clip) return;
    if (S.run) { if (S.t < clip.length) S.t = Math.min(clip.length, S.t + dt * (S.slow ? 0.15 : 1)); else if (clip.hit === null || (S.rest += dt) > 0.7) { S.rest = 0; S.t = 0; } show(); } else if (!calm) body.tick?.(ms);
    if (fly) { const [p, a] = spot(); fly.k = calm ? 1 : Math.min(1, fly.k + dt / 0.7); const e = fly.k * fly.k * (3 - 2 * fly.k), A = fly.a0.clone().lerp(a, e), s0 = new THREE.Spherical().setFromVector3(fly.p0.clone().sub(fly.a0)), s1 = new THREE.Spherical().setFromVector3(p.clone().sub(a)); let q = s1.theta - s0.theta; q = Math.atan2(Math.sin(q), Math.cos(q)); cam.position.setFromSpherical(new THREE.Spherical(s0.radius + (s1.radius - s0.radius) * e, s0.phi + (s1.phi - s0.phi) * e, s0.theta + q * e)).add(A); ctl.target.copy(A); if (fly.k === 1) { fly = null; at0 = follow ? a.clone() : null; } }
    else if (follow && at0) { const p = follow.getWorldPosition(new THREE.Vector3()), m = p.clone().sub(at0); cam.position.add(m); ctl.target.add(m); at0 = p; } // the view rides along with the hand
    ctl.update(); renderer.render(scene, cam); if (named.length) place();
  });
}
start().catch((e) => { console.error(e); fail('The page didn’t load. Reload it to try again.'); });

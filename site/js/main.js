import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { View, SCENES, FLY } from './view.js';
import { POINTS } from '../points/list.js';
import { SCHEMES, TONE } from './kit.js';
import { Walker } from './walk.js';
import { Explorer, LEVEL, lowest } from './explore.js';
import { createDims } from './dims.js';
import { hire } from './play/crew.js';

const $ = (id) => document.getElementById(id), body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const canvas = $('c');
// where to watch a point from, on the court's own ruler: feet across, above the deck and along
const SEATS = [['Behind the servers', [0, 17, 33.5], [0, 0.5, 0], 56], ['Follow the ball'], ['Behind the receivers', [0, 17, -33.5], [0, 0.5, 0], 56], ['From the side', [29, 27, 0], [-1, 0, 0], 56], ['Back corner', [-1.5, 6.2, -12.5], [-11.5, 2.6, -27.5], 62], ['At the net', [13.6, 6, 1.5], [-4, 3, -7], 66], ['High above', [0, 74, 0.1], [0, 0, 0], 52]], RATES = [1, 0.5, 0.25];
let seat = 1, cut = -1, chase = null, view, orbit, mode = 'orbit', walker, camI = 0, flyT = 0, playing = false, tween = null, light = 0.8, dims, last = 0, busy = false, queued = null, idle = !calm, moving = !calm, explorer, steering = false, told = touch; // moving: whether the clubs' courts are playing

function fail(msg) { $('load').hidden = false; $('loadmsg').textContent = msg; $('bar').hidden = true; }
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { fail('This browser could not start 3D graphics. Try the page in Safari or Chrome.'); }

/* --------------------------------------------------------------- set up */
let ratio = Math.min(devicePixelRatio || 1, 2);
const bar = () => (mode === 'fly' ? $('flybar') : mode === 'point' ? $('pointbar') : $('dock')).offsetHeight;
function resize() { const w = innerWidth, h = innerHeight, b = bar(); document.documentElement.style.setProperty('--bar', b + 'px'); /* the panels stand on whichever bar is showing */ renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); view.size(w, h, h * ratio); view.cam.setViewOffset(w, h, 0, Math.round(b * 0.36 + (w <= 700 ? $('picker').offsetHeight * 0.5 : 0)), w, h); /* centre the scene in the part of the screen the controls leave free */ view.fov(view.baseFov || 50); }
const shade = () => { renderer.shadowMap.needsUpdate = true; };
function setLight(t, move = true) { light = t; view.sky.set(t); if (move) $('light').value = Math.round(t * 100); $('light').setAttribute('aria-valuetext', t < 0.25 ? 'Day' : t < 0.6 ? 'Sunset' : t < 0.92 ? 'Dusk' : 'Night'); shade(); }

function goCam(i, jump) {
  explorer?.stop(); const c = view.site.cams; camI = (i + c.length) % c.length; $('viewname').textContent = c[camI].name; if (mode === 'walk') setMode('orbit');
  const k = view.spot(camI); if (jump || calm) { orbit.maxPolarAngle = LEVEL; view.goto(camI); orbit.target.copy(view.target); orbit.update(); tween = null; return; }
  tween = { t: 0, p0: view.cam.position.clone(), q0: orbit.target.clone(), f0: view.baseFov || 50, m0: orbit.maxPolarAngle, p1: new THREE.Vector3(...k.p), q1: new THREE.Vector3(...k.t), f1: k.fov || 50 };
}
function setMode(m) {
  const was = mode; explorer?.stop(); orbit.maxPolarAngle = LEVEL; mode = m; body.dataset.mode = m; $('walk').setAttribute('aria-pressed', m === 'walk'); orbit.enabled = m === 'orbit'; tween = null; idle = false; openMenu(); resize();
  if (m === 'walk') { if (touch) { openPicker(false); openPanel(false); } walker = new Walker(view.site); view.baseFov = 68; view.fov(68); $('hint').textContent = touch ? 'Left thumb walks. Drag anywhere else to look round.' : 'W A S D or arrow keys to walk. Drag to look round.'; hint(); }
  if (m === 'point') { orbit.enabled = true; playing = true; view.setPlayers(true); $('pplay').textContent = 'Pause'; } else { view.rate = 1; view.setPlayers(false); }
  if (m === 'orbit' && (was === 'walk' || (!told && !busy))) keyHint();
  view.club?.labels(!$('picker').hidden && m !== 'fly');
  if (m === 'fly') { playing = true; $('play').textContent = 'Pause'; }
}
// --- watching a point
// a point measured from film can add the place it was filmed from, or with `cuts` each of the cameras it changed between
const shotNow = () => { const c = view.plays[0]?.point.filmed?.cuts; return c ? Math.max(0, c.findLastIndex(q => q.t <= view.playT + 1e-3)) : -1; };
const seats = () => { const f = view.plays[0]?.point.filmed, c = f?.cuts?.[shotNow()] || f; return f ? [...SEATS, [f.name || 'Where it was filmed', c.at, c.to, c.fov || 50]] : SEATS; };
function setSeat(i, jump) {
  const all = seats(); seat = (i + all.length) % all.length; const [name, p, t, f] = all[seat]; $('seat').textContent = name; idle = false; chase = null; cut = seat === SEATS.length ? shotNow() : -1; if (!p) { chase = { p: view.cam.position.clone(), t: orbit.target.clone() }; tween = null; if (jump) follow(9); return; }
  const H = 3.5, a = view.cam.aspect, k = a < 1 ? (name === 'High above' ? 1.25 : name === 'From the side' ? 1.3 : 1) : 1, P = p.map((v, j) => j === 1 ? v * k + H : v * (name === 'From the side' ? k : a < 1 && Math.abs(v) > 33 ? 0.873 : 1) /* a tall screen sees further down, so come inside the back screen */), T = [t[0], t[1] + H, t[2]]; if (jump || calm) { view.look(P, T, f); orbit.target.set(...T); orbit.update(); tween = null; } else flyTo(P, T, f);
}
function follow(dt) { view.chase(chase, dt); orbit.target.copy(chase.t); orbit.update(); }
function pointBar() { const p = view.plays[0]; $('pscrub').value = view.playT * 20; $('note').textContent = p.note(); if (view.playT >= p.length && playing) { playing = false; $('pplay').textContent = 'Replay'; } }
function toShot(d) { const p = view.plays[0], T = p.b.hits.map(h => h.t - 0.45), t = view.playT; const n = d > 0 ? T.find(x => x > t + 0.05) : [...T].reverse().find(x => x < t - 0.35); view.playAt(n ?? (d > 0 ? p.length : 0)); if (d < 0 || n) { if ($('pplay').textContent === 'Replay') $('pplay').textContent = 'Play'; } pointBar(); shade(); }
function flights(on) { $('flights').setAttribute('aria-pressed', on); const p = view.plays[0]; if (on) p.paths(); if (p.lines) p.lines.visible = on; p.set(view.playT); }
let hintT; function hint() { $('hint').classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => $('hint').classList.remove('on'), 4200); }
function keyHint() { if (touch) return; told = true; $('hint').textContent = 'Arrow keys look round. W A S D move the way you look.'; hint(); } // on a computer, the first time you explore and after a walk

// every point as an option, by title with its number of hits. Points measured from film get a group of their own
const nameOf = (q) => `${q.point.title} (${q.point.ball.filter(e => e.type === 'hit').length})`, option = (value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; return o; };
function pointOptions() {
  const film = (q) => !!q.point.filmed, opts = (list) => list.map(q => option(q.id, nameOf(q))); if (!POINTS.some(film)) return opts(POINTS);
  return [['Made-up points', POINTS.filter(q => !film(q))], ['From video', POINTS.filter(film)]].filter(g => g[1].length).map(([label, list]) => { const g = document.createElement('optgroup'); g.label = label; g.append(...opts(list)); return g; });
}
// --- what each court of a club plays
let rows = [], one = false; const MORE = ['more', 'pmore', 'fmore']; // the Options button on each bar
function picker() {
  const club = view.club, box = $('picker'); one = club?.courts.length === 1; $('courts').hidden = !club || one; $('one').hidden = !one; rows = []; box.replaceChildren(); if (!club || one) { openPicker(false); if (one) { $('onepick').value = club.choices[0]; club.labels(false); } return; }
  const row = (label, name, first) => { const l = document.createElement('label'), b = document.createElement('b'), s = document.createElement('span'), pick = document.createElement('select'), now = document.createElement('small'); l.className = 'ct'; b.textContent = label; pick.setAttribute('aria-label', name); pick.append(...first, option('shuffle', 'Shuffle'), option('none', 'No point'), ...pointOptions()); s.append(pick, now); l.append(b, s); box.append(l); return { l, pick, now }; };
  const mixed = option('', 'Mixed'); mixed.disabled = mixed.hidden = true; const all = row('All courts', 'All courts', [mixed]); all.l.classList.add('all'); all.now.hidden = true;
  const every = () => { const c = club.choices; all.pick.value = c.every(v => v === c[0]) ? c[0] : ''; };
  all.pick.onchange = () => { moving = true; const v = all.pick.value; club.courts.forEach((c, i) => { if (club.choices[i] !== v) club.set(i, v); rows[i].pick.value = v; }); };
  club.courts.forEach((c, i) => { const r = row(String(i + 1), 'Court ' + (i + 1), []); r.pick.value = c.choice; r.pick.onchange = () => { moving = true; club.set(i, r.pick.value); every(); club.labels(!box.hidden, i); }; r.pick.onfocus = () => club.labels(!box.hidden, i); r.pick.onblur = () => club.labels(!box.hidden); rows.push(r); });
  const say = (c) => { const n = rows[c.i].now; n.hidden = c.choice !== 'shuffle'; n.textContent = c.at >= 0 ? 'Now: ' + nameOf(club.points[c.walk ? c.walk.to : c.at]) : ''; }; club.onchange = say; club.courts.forEach(say); every(); club.labels(!box.hidden);
}
function openPicker(on) { $('picker').hidden = !on; $('courts').setAttribute('aria-expanded', on); if (on) { openPanel(false); openMenu(); } view.club?.labels(on); resize(); }
function openPanel(on) { $('panel').hidden = !on; for (const b of MORE) $(b).setAttribute('aria-expanded', on); if (on) { openPicker(false); openMenu(); } }

// how the courts of each place are set, kept while the page is open
const looks = {}, look = () => looks[view.id] ||= { boards: false, skirt: false, doors: true, scheme: null };
function dress() { const L = look(); for (const c of view.site.courts) { if (L.scheme) c.setScheme(L.scheme); if (L.boards) c.setBoards(0.95); if (L.skirt) c.setSkirt(false); if (!L.doors) c.setDoors(0); } }
function panel() {
  const s = view.site, L = look(), out = [];
  if (s.courts.length) out.push(`<fieldset><legend>Court paint</legend><div class="sw">${Object.entries(SCHEMES).filter(([, v]) => !v.only || v.only === view.id).map(([k, v]) => `<button type="button" data-scheme="${k}" aria-pressed="${k === s.courts[0].scheme}"><i style="background:linear-gradient(90deg,${v.sur} 22%,${v.court} 22% 78%,${v.sur} 78%)"></i>${v.name}</button>`).join('')}</div></fieldset>`); // one setting for every court of the place
  const t = (id, label, on) => `<label class="tg"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span>${label}</span></label>`;
  if (s.dims) out.push(t('dims', 'Show measurements', !!dims?.parent)); // drawn round one court, so the clubs go without
  if (s.courts.length) out.push(t('boards', 'Swing the snowboards open', L.boards), t('skirt', 'Take the skirting off', L.skirt), t('doors', 'Doors open', L.doors));
  if (!s.summer) out.push(t('snow', 'Falling snow', view.flurry.visible)); $('panelin').innerHTML = out.join('');
}
$('panelin').addEventListener('change', (e) => {
  const on = e.target.checked, s = view.site; if (e.target.id === 'snow') view.flurry.visible = on; if (['boards', 'skirt', 'doors'].includes(e.target.id)) look()[e.target.id] = on;
  if (e.target.id === 'dims') { if (on) { dims ||= createDims(); s.root.add(dims); fitDims(); if (mode === 'orbit') goCam(s.cams.findIndex(c => c.name === 'Straight down')); } else dims?.removeFromParent(); }
  if (e.target.id === 'boards') swing(0, 1, on, v => s.courts.forEach(c => c.setBoards(v * 0.95))); if (e.target.id === 'doors') swing(0, 1, on, v => s.courts.forEach(c => c.setDoors(v)));
  if (e.target.id === 'skirt') { s.courts.forEach(c => c.setSkirt(!on)); shade(); if (on && mode === 'orbit' && s.dims) flyTo([31, 4.6, 41], [0, 1.6, 4], 44); }
});
const fitDims = () => dims?.userData.sprites.forEach(m => m.scale.copy(m.userData.base).multiplyScalar(Math.min(1, Math.max(0.62, innerWidth / 900)) * Math.tan(view.cam.fov * Math.PI / 360) / 0.466));
function flyTo(p, q, f) { tween = { t: 0, p0: view.cam.position.clone(), q0: orbit.target.clone(), f0: view.baseFov || 50, m0: orbit.maxPolarAngle, p1: new THREE.Vector3(...p), q1: new THREE.Vector3(...q), f1: f }; }
$('panelin').addEventListener('click', (e) => { const b = e.target.closest('[data-scheme]'); if (!b) return; look().scheme = b.dataset.scheme; view.site.courts.forEach(c => c.setScheme(b.dataset.scheme)); for (const x of $('panelin').querySelectorAll('[data-scheme]')) x.setAttribute('aria-pressed', x === b); });
const swings = new Set(); function swing(a, b, on, f) { const s = { t: 0, f: (k) => f(on ? k : 1 - k) }; swings.add(s); }

/* -------------------------------------------------------------- loading */
const wait = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
async function open(id, { fly = false, point = false, push = true } = {}) { // point is true, or the id of a point in points/list.js
  if (busy) { queued = [id, { fly, point, push }]; return; } busy = true; const name = fly ? 'fly-by' : point ? (typeof point === 'string' && point !== POINTS[0].id ? 'point-' + point : 'point') : id; if (push && location.hash.slice(1) !== name) history.replaceState(null, '', '#' + name);
  openMenu(); mark(id);
  if (view?.id !== id) {
    $('load').hidden = false; $('loadmsg').textContent = `Building ${SCENES[id].title.toLowerCase()}`; await wait(); dims?.removeFromParent(); swings.clear();
    if (!view) { view = new View(renderer, { shadow: touch ? 1536 : 2048, fine: !touch }); orbit = new OrbitControls(view.cam, canvas); Object.assign(orbit, { enableDamping: true, dampingFactor: 0.07, minDistance: 4, maxDistance: 300, maxPolarAngle: LEVEL, rotateSpeed: touch ? 0.55 : 0.7, zoomSpeed: 0.9 }); orbit.addEventListener('start', () => { idle = false; tween = null; if (chase || cut >= 0) { chase = null; cut = -1; $('seat').textContent = 'Your own view'; } }); }
    view.load(id); orbit.maxDistance = view.site.far || 300; explorer = new Explorer(view.site, { reach: orbit.maxDistance, glide: !calm }); if (view.site.summer) view.flurry.visible = false; dress(); picker(); setLight(light); view.begin(); while (view.club && !view.club.ready()) await new Promise(r => setTimeout(r)); resize(); $('title').textContent = SCENES[id].title; $('blurb').textContent = SCENES[id].blurb; panel();
  }
  setLight(light); if (fly) { flyT = 0; setMode('fly'); } else if (point) { const n = Math.max(0, POINTS.findIndex(q => q.id === point)); for (const from = performance.now(); !view.watchable(n); await new Promise(r => setTimeout(r))) if (performance.now() - from > 250) { $('loadmsg').textContent = 'Getting the players ready'; $('load').hidden = false; } view.choose(n); $('pick').value = POINTS[n].id; setMode('point'); $('pscrub').max = view.plays[0].length * 20; setRate(0); view.playAt(0); flights($('flights').getAttribute('aria-pressed') === 'true'); setSeat(seat, true); pointBar(); } else { setMode('orbit'); idle = !calm; goCam(0, true); }
  view.club?.see(view.cam, view.h); await view.warm(() => new Promise(r => setTimeout(r, 8))); await wait(); $('load').hidden = true; busy = false; last = 0; if (!told && mode === 'orbit') keyHint(); if (queued) { const q = queued; queued = null; await open(...q); }
}
// --- choosing a place: a menu of real facilities, a menu of generic ones, and the reference court on its own
// A place lands in a menu by its `kind` in scenes.js. Its plan here is a drawing for the menu: the courts (across, along, turn), their scale, and the hut
const ICONS = {
  court: { k: 2, plan: [[0, 0, 0]] },
  shingle: { hut: '<path d="M-14 2 0-10 14 2M-10-1V11H10V-1M-2.5 11V3h5v8M8-4v-7h3v9.4"/>' },
  glass: { hut: '<path d="M-15-2 15-9M-12-2.6V11H12V-8.2M-6-4V11M0-5.4V11M6-6.8V11"/>' },
  pair: { plan: [[-6, 0, 0], [6, 0, 0]], hut: '<rect class="f" x="-3" y="10" width="6" height="4"/>' },
  four: { plan: [[-8, -9, 0], [8, -9, 0], [-8, 9, 0], [8, 9, 0]], hut: '<rect class="f" x="-2.4" y="-3.4" width="4.8" height="6.8"/>' },
  six: { plan: [[-11, -9, 0], [0, -9, 0], [11, -9, 0], [-11, 9, 0], [0, 9, 0], [11, 9, 0]], hut: '<rect class="f" x="18" y="-4" width="4" height="8"/>' },
  roxbury: { plan: [[-13.5, 2.5, 0], [-4.5, -0.5, 0], [4.5, -2, 0], [13.5, -2, 0]], hut: '<rect class="f" x="-23" y="12" width="7" height="6"/>' },
  foxmeadow: { k: 0.68, plan: [-9, 1, 11].flatMap(x => [-12, 0, 12].map(y => [x, y, 0])), hut: '<rect class="f" x="-22" y="-18" width="5" height="9"/>' },
  tennaqua: { k: 0.6, plan: [[-6, -1.5, 0], [-6, 9.5, 0], [0, -1.5, 0], [0, 9.5, 0], [6, -10.5, 0], [6, -1.5, 0]], hut: '<rect class="f" x="-7.5" y="-12" width="9" height="4.4"/>' },
  indiantrail: { k: 0.58, plan: [-19, -13.4, -7.8, 0.6, 6.2].flatMap(x => [-5.2, 5.2].map(y => [x, y, 0])), hut: '<path class="f" d="M11.5-5H15V-13H20.5V-5H23.5V1H20.5V6H15V1H11.5z"/>' },
  braeburn: { k: 0.72, plan: [[2.3, 6.5, 0], [-5, 6.4, 0], [-12.1, 7.4, 0], [11.7, 2, 0], [7.1, -10.5, 90]], hut: '<rect class="f" x="2.6" y="-4.6" width="5" height="3.4"/>' },
  foxchapel: { k: 0.47, plan: [[-9, 0.6, 32], [-12.6, -2.4, 32], [-14.6, -9.4, -70.5], [-20.2, -6.4, -73], [-19.2, -10.8, -73], [12.4, 9.4, 0], [16.8, 9.4, 0], [21.2, 9.4, 0]], hut: '<path class="f" d="M-3.6-1.6H4.4V6H-.6V3H-3.6zM-2 9.4 5.4 12 3.4 17-4 14.4zM11 14.6H22.6V17.4H11z"/>' },
};
const drawing = (inner) => `<svg viewBox="-24 -19 48 38" aria-hidden="true">${inner}</svg>`;
const icon = (id) => { const { k = 1, plan = [], hut = '' } = ICONS[id] || {}; return drawing(plan.map(([x, y, turn]) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})"><rect x="-4" y="-8" width="8" height="16"/><path d="M-4 0H4"/></g>`).join('') + hut); };
const count = (n, one) => n ? `${n} ${one}${n > 1 ? 's' : ''}` : '', kinds = (ids, kind) => ids.filter(id => SCENES[id].kind === kind).length;
const alone = Object.keys(SCENES).filter(id => SCENES[id].kind === 'Reference'), real = Object.keys(SCENES).filter(id => SCENES[id].kind === 'Real club').sort((a, b) => SCENES[a].title.localeCompare(SCENES[b].title)), generic = Object.keys(SCENES).filter(id => !alone.includes(id) && !real.includes(id)).sort((a, b) => (SCENES[a].kind === 'Hut') - (SCENES[b].kind === 'Hut')); // the huts after the clubs
const MENUS = [
  { btn: $('realbtn'), box: $('realmenu'), ids: real, holds: count(real.length, 'club'), icon: drawing('<path d="M0 15C-7 5-10 1-10-5A10 10 0 0 1 10-5C10 1 7 5 0 15z"/><circle class="f" cy="-5" r="3.4"/>') },
  { btn: $('genericbtn'), box: $('genericmenu'), ids: generic, holds: [count(generic.length - kinds(generic, 'Hut'), 'club'), count(kinds(generic, 'Hut'), 'hut')].filter(Boolean).join(', '), icon: icon('four') },
];
const words = (name, note) => `<span><b>${name}</b><small>${note}</small></span>`, courtsOf = (id) => SCENES[id].kind === 'Real club' ? count(ICONS[id]?.plan?.length, 'court') : '';
for (const m of MENUS) { m.name = m.btn.textContent; m.box.innerHTML = m.ids.map(id => `<button type="button" data-id="${id}">${icon(id)}${words(SCENES[id].title, [SCENES[id].note, courtsOf(id)].filter(Boolean).join(', '))}</button>`).join(''); }
for (const id of alone) $('scenes').insertAdjacentHTML('beforeend', `<button type="button" data-id="${id}">${icon(id)}${words(SCENES[id].title, SCENES[id].note)}</button>`);
// shows where you are, also while the menus are closed: a menu's button names the place that is open
function mark(id) {
  for (const b of document.querySelectorAll('[data-id]')) b.setAttribute('aria-current', b.dataset.id === id);
  for (const m of MENUS) { const here = m.ids.includes(id); m.btn.classList.toggle('here', here); m.btn.innerHTML = (here ? icon(id) : m.icon) + words(m.name, here ? SCENES[id].title : m.holds) + '<i aria-hidden="true"></i>'; }
}
const menu = () => MENUS.find(m => !m.box.hidden);
function openMenu(m) { // without a menu it closes the one that is open
  for (const o of MENUS) { if (o === m || o.box.hidden) continue; if (o.box.contains(document.activeElement)) o.btn.focus(); o.box.hidden = true; o.btn.setAttribute('aria-expanded', 'false'); }
  if (!m) return; if (!$('panel').hidden) openPanel(false); if (!$('picker').hidden) openPicker(false); m.box.hidden = false; m.btn.setAttribute('aria-expanded', 'true'); standMenu(); const cur = m.box.querySelector('[aria-current=true]'); m.box.scrollTop = cur ? cur.offsetTop - (m.box.clientHeight - cur.offsetHeight) / 2 : 0;
}
function standMenu() { const m = menu(); if (m) m.box.style.setProperty('--x', Math.round(m.btn.getBoundingClientRect().left) + 'px'); } // over its own button
for (const m of MENUS) {
  const items = [...m.box.children], keys = (e) => { // up and down go round the list, Escape is with the other keys below
    if (m.box.hidden) return; const i = items.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i < 0 ? items.length - 1 : i - 1, Home: 0, End: items.length - 1 }[e.code]; if (to == null) return;
    e.preventDefault(); e.stopPropagation(); /* the arrow keys also walk */ items[(to + items.length) % items.length].focus();
  };
  m.btn.onclick = (e) => { if (!m.box.hidden) return openMenu(); openMenu(m); if (e.detail === 0) (m.box.querySelector('[aria-current=true]') || items[0]).focus(); }; // detail 0: pressed from the keyboard
  m.btn.addEventListener('keydown', keys); m.box.addEventListener('keydown', keys);
  for (const el of [m.btn, m.box]) el.addEventListener('focusout', (e) => { const to = e.relatedTarget; if (to && to !== m.btn && !m.box.contains(to) && menu() === m) openMenu(); });
}
document.addEventListener('pointerdown', (e) => { const m = menu(); if (m && !m.box.contains(e.target) && !MENUS.some(o => o.btn.contains(e.target))) openMenu(); }); // a tap anywhere else closes it
for (const el of [$('scenes'), ...MENUS.map(m => m.box)]) el.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) { openMenu(); open(b.dataset.id); } });
$('prev').onclick = () => goCam(camI - 1); $('next').onclick = () => goCam(camI + 1); $('viewname').onclick = () => goCam(camI);
$('walk').onclick = () => { if (mode === 'walk') { setMode('orbit'); goCam(camI, true); } else setMode('walk'); };
$('watch').onclick = () => open('court', { point: true });
// every point in points/list.js by title, with its number of hits. Points measured from film get a group of their own
{
  const pick = $('pick'); pick.append(...pointOptions());
  $('onepick').append(option('none', 'No point'), option('shuffle', 'Shuffle'), ...pointOptions()); $('onepick').onchange = (e) => { moving = true; view.club.set(0, e.target.value); shade(); };
  pick.hidden = POINTS.length < 2; pick.onchange = () => open('court', { point: pick.value });
}
const setRate = (i) => { const r = (i + RATES.length) % RATES.length; view.rate = RATES[r]; $('rate').dataset.i = r; $('rate').textContent = ['Full speed', 'Half speed', 'Quarter speed'][r]; };
$('rate').onclick = () => setRate(+$('rate').dataset.i + 1); $('pplay').onclick = () => { if (view.playT >= view.plays[0].length) view.playAt(0); playing = !playing; $('pplay').textContent = playing ? 'Pause' : 'Play'; };
$('pscrub').oninput = (e) => { view.playAt(e.target.value / 20); if (!playing) $('pplay').textContent = 'Play'; pointBar(); shade(); }; $('pback').onclick = () => toShot(-1); $('pnext').onclick = () => toShot(1);
$('seatprev').onclick = () => setSeat(seat - 1); $('seatnext').onclick = () => setSeat(seat + 1); $('seat').onclick = () => setSeat(seat); $('flights').onclick = () => flights($('flights').getAttribute('aria-pressed') !== 'true');
$('pleave').onclick = () => { if (busy) { open('court'); return; } chase = null; cut = -1; setMode('orbit'); history.replaceState(null, '', '#court'); goCam(0); };
$('light').oninput = (e) => { setLight(+e.target.value / 100, false); idle = false; };
for (const b of MORE) $(b).onclick = () => openPanel($('panel').hidden); $('courts').onclick = () => openPicker($('picker').hidden);
$('play').onclick = () => { if (flyT >= FLY.length) flyT = 0; playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; };
$('scrub').max = FLY.length * 10; $('scrub').oninput = (e) => { flyT = e.target.value / 10; };
$('leave').onclick = () => { const p = view.cam.position.clone(), q = view.target.clone(); light = view.sky.t; setMode('orbit'); orbit.target.copy(q); view.cam.position.copy(p); orbit.update(); setLight(light); history.replaceState(null, '', '#four'); $('viewname').textContent = view.site.cams[camI = 0].name; };
const showControls = () => { body.classList.remove('bare'); view.club?.labels(!$('picker').hidden && mode !== 'fly'); };
$('clean').onclick = () => { body.classList.add('bare'); view.club?.labels(false); $('hint').textContent = 'Tap the picture to bring the controls back.'; hint(); }; canvas.addEventListener('click', () => { if (body.classList.contains('bare')) showControls(); });

/* ------------------------------------------------------ walking controls */
const keys = {}, stick = { id: null, x: 0, y: 0 }, drag = { id: null };
// exploring: arrows look round and W A S D move, see explore.js. A control that uses the keys itself keeps them: a list, a slider, an open menu, and the arrows in Options or Courts when Tab brought you there
let tabbed = false; addEventListener('pointerdown', () => { tabbed = false; }, true); addEventListener('focusin', (e) => { if (e.target.matches('select')) explorer?.stop(); });
const taken = (el, arrow) => menu() || el.matches('select') || (arrow && (el.matches('input[type=range]') || (tabbed && !!el.closest('#panel, #picker'))));
addEventListener('keydown', (e) => {
  if (e.code === 'Tab') tabbed = true; if (mode !== 'orbit' || !explorer) return; if (e.metaKey || e.ctrlKey || e.altKey) { explorer.stop(); return; } // a Mac never says when a key is let go under Cmd
  if (e.key === 'Shift') return explorer.press(e.code); if (!Explorer.knows(e.code) || taken(e.target, e.code.startsWith('Arrow'))) return; e.preventDefault(); if (busy) return;
  if (!e.repeat) tween = null; explorer.press(e.code);
});
addEventListener('keyup', (e) => { explorer?.lift(e.code); }); addEventListener('blur', () => explorer?.stop()); document.addEventListener('visibilitychange', () => explorer?.stop());
// moves the camera, and the point the mouse turns round with it
function steer(dt) {
  if (mode !== 'orbit' || tween) { steering = false; return; } const on = explorer.moving;
  if (on) {
    const p = view.cam.position.clone(), t = orbit.target.clone(); if (!steering) { idle = orbit.autoRotate = false; $('viewname').textContent = 'Back to ' + view.site.cams[camI].name; orbit.enableDamping = false; orbit.update(); orbit.enableDamping = true; } // ends a drag that was still gliding
    explorer.step(p, t, dt); view.cam.position.copy(p); orbit.target.copy(t);
  }
  steering = on; if (on || orbit.maxPolarAngle > LEVEL) orbit.maxPolarAngle = lowest(view.cam.position, orbit.target);
}
addEventListener('keydown', (e) => { if (e.target.matches('input, select')) return; keys[e.code] = 1; if (mode === 'walk' && e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'Escape') { if (menu()) return openMenu(); showControls(); if (mode === 'walk') $('walk').click(); } }); addEventListener('keyup', (e) => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
const S = $('stick'), nub = $('nub'); const setStick = (e) => { const r = S.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; };
S.addEventListener('pointerdown', (e) => { stick.id = e.pointerId; S.setPointerCapture(e.pointerId); setStick(e); }); S.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) setStick(e); }); for (const n of ['pointerup', 'pointercancel']) S.addEventListener(n, () => { stick.id = null; stick.x = stick.y = 0; nub.style.transform = ''; });
canvas.addEventListener('pointerdown', (e) => { if (mode !== 'walk') return; drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (mode !== 'walk' || e.pointerId !== drag.id) return; const k = touch ? 0.0052 : 0.0034; walker.yaw += (e.clientX - drag.x) * k; walker.pitch = Math.max(-1.3, Math.min(1.3, walker.pitch + (e.clientY - drag.y) * k)); drag.x = e.clientX; drag.y = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag.id = null; });

/* ------------------------------------------------------------ main loop */
const ease = (t) => t * t * (3 - 2 * t); let slow = 0, frames = 0, shadeT = 0;
function frame(now) {
  requestAnimationFrame(frame); if (busy || !view?.site || document.hidden) { last = 0; return; } const raw = last ? (now - last) / 1000 : 0.016, dt = Math.min(0.06, raw); last = now; view.tick(dt); if (view.club && mode !== 'point') { if (moving && view.club.busy) { view.play(dt); if (view.site.courts.length === 1 && light < 0.93 && (!touch || frames % 2)) shade(); } } else if (view.players && playing) { view.play(dt, false); if (light < 0.93 && (!touch || frames % 2)) shade(); pointBar(); }
  for (const s of swings) { s.t = Math.min(1, s.t + dt / 0.9); s.f(ease(s.t)); if (s.t === 1) swings.delete(s); shade(); }
  if (mode === 'fly') { if (playing) { flyT = Math.min(FLY.length, flyT + dt); $('scrub').value = flyT * 10; if (flyT >= FLY.length) { playing = false; $('play').textContent = 'Replay'; } } view.fly(flyT); if (now - shadeT > 180) { shadeT = now; shade(); } }
  else if (mode === 'walk') { const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x; walker.yaw += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * dt * 1.7; walker.move(f, s, dt, keys.ShiftLeft ? 16 : 9); walker.place(view.cam); }
  else { if (cut >= 0 && mode === 'point' && shotNow() !== cut) setSeat(seat, true); if (chase && !tween && mode === 'point') follow(dt); if (tween) { tween.t = Math.min(1, tween.t + dt / 1.5); const k = ease(tween.t); view.cam.position.lerpVectors(tween.p0, tween.p1, k); orbit.target.lerpVectors(tween.q0, tween.q1, k); view.baseFov = tween.f0 + (tween.f1 - tween.f0) * k; view.fov(view.baseFov); orbit.maxPolarAngle = LEVEL + (tween.m0 - LEVEL) * (1 - k); if (tween.t === 1) tween = null; } orbit.autoRotate = idle && !tween && mode === 'orbit' && view.site.cams[camI] === view.site.cams[0]; orbit.autoRotateSpeed = 0.28; steer(dt); orbit.update(); const g = view.site.hf(view.cam.position.x, view.cam.position.z) + 1.2; if (view.cam.position.y < g) view.cam.position.y = g; }
  if (dims?.parent) dims.userData.update(view.cam);
  view.render();
  // drop the resolution if this device cannot keep up
  if (raw < 0.5) { slow += raw; if (++frames === 50) { const a = slow / frames; if (a > 0.042 && ratio > 1) { ratio = Math.max(1, ratio * 0.8); resize(); } else if (a > 0.042 && view.club) view.club.ease = Math.min(2.4, view.club.ease * 1.4); /* then let far players move less often */ slow = frames = 0; } }
}
addEventListener('resize', () => { if (view) { resize(); fitDims(); standMenu(); } });
addEventListener('hashchange', () => route(false));
function route(push = true) { const h = location.hash.slice(1); if (h === 'fly-by') return open('four', { fly: true, push }); if (h === 'point' || h.startsWith('point-')) return open('court', { point: h.slice(6) || true, push }); return open(SCENES[h] ? h : 'four', { push: false }); }

if (renderer) {
  hire(); // the workers get ready while the first place is built
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = TONE;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('The 3D view ran out of memory. Reload the page to start it again.'); });
  const start = async (d) => { if (d?.light != null) light = d.light; try { await Promise.race([Promise.all([document.fonts.load('700 150px "Barlow Condensed"'), document.fonts.load('600 66px "Barlow Condensed"')]), new Promise(r => setTimeout(r, 2500))]); } catch {} await route(); requestAnimationFrame(frame); };
  window.claude?.hot?.snapshot?.(() => ({ light }));
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}

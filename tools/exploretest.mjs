// The keyboard in explore mode, at every place and from every saved view: node tools/exploretest.mjs, or with some places: node tools/exploretest.mjs four,court
import './render.mjs'; import * as THREE from 'three';
const { SCENES } = await import('../site/js/scenes.js'), { Explorer, LEVEL, lowest } = await import('../site/js/explore.js');
const V = (a) => new THREE.Vector3(...a), dt = 1 / 60, only = process.argv[2]?.split(','); let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n); };
const run = (e, p, t, codes, secs, each) => { codes.forEach(c => e.press(c)); for (let i = 0; i < secs * 60; i++) { e.step(p, t, dt); each?.(); } codes.forEach(c => e.lift(c)); for (let i = 0; i < 90 && e.moving; i++) { e.step(p, t, dt); each?.(); } };
const look = (p, t) => t.clone().sub(p).normalize(), yaw = (d) => Math.atan2(-d.x, -d.z), turned = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
for (const id of Object.keys(SCENES).filter(id => !only || only.includes(id))) {
  const s = SCENES[id].make(), e = new Explorer(s, { reach: s.far || 300 }), miss = [], say = (c, n, v) => { if (!v) miss.push(c.name + ': ' + n); };
  for (const c of s.cams) {
    const start = () => [V(c.p), V(c.t)]; let [p, t] = start(), d0 = look(p, t);
    // the arrows turn and stay put
    run(e, p, t, ['ArrowRight'], 0.6); say(c, 'right turns right', turned(yaw(d0), yaw(look(p, t))) < -0.5); say(c, 'turning stays put', p.distanceTo(V(c.p)) < 1e-9);
    [p, t] = start(); run(e, p, t, ['ArrowLeft'], 0.6); say(c, 'left turns left', turned(yaw(d0), yaw(look(p, t))) > 0.5);
    [p, t] = start(); run(e, p, t, ['ArrowUp'], 0.4); say(c, 'up looks up', look(p, t).y > d0.y + 0.02 && p.distanceTo(V(c.p)) < 1e-9); run(e, p, t, ['ArrowUp'], 4); say(c, 'up stops short of overhead', look(p, t).y > 0.9 && look(p, t).y < 0.95); const l = lowest(p, t); say(c, 'the mouse may stay as low as that', l > LEVEL && Math.acos((p.y - t.y) / p.distanceTo(t)) <= l);
    [p, t] = start(); run(e, p, t, ['ArrowDown'], 0.4); say(c, 'down looks down', look(p, t).y <= d0.y + 1e-9);
    // W A S D move along the view and do not turn it
    for (const [k, f] of [['KeyW', (d) => d], ['KeyS', (d) => d.clone().negate()], ['KeyD', (d) => new THREE.Vector3(Math.cos(yaw(d)), 0, -Math.sin(yaw(d)))], ['KeyA', (d) => new THREE.Vector3(-Math.cos(yaw(d)), 0, Math.sin(yaw(d)))]]) { [p, t] = start(); run(e, p, t, [k], 0.25); const m = p.clone().sub(V(c.p)), w = f(d0), flat = Math.abs(m.x * w.z - m.z * w.x) / (m.length() || 1); say(c, k + ' goes that way', m.dot(w) > 1 && flat < 0.02); say(c, k + ' keeps the view', look(p, t).distanceTo(d0) < 1e-6); }
    // never under the ground or a deck, never away for good, and no jumps on the way
    for (const keys of [['KeyW', 'ShiftLeft'], ['KeyS', 'ShiftLeft'], ['KeyA', 'KeyS'], ['KeyD', 'KeyW', 'ArrowLeft'], ['KeyD', 'ShiftLeft']]) { [p, t] = start(); let low = 99, jump = 0, far = 0, q = p.clone(), r = 1e9; run(e, p, t, keys, 12, () => { low = Math.min(low, p.y - s.hf(p.x, p.z)); jump = Math.max(jump, p.distanceTo(q)); q.copy(p); far = Math.max(far, p.distanceTo(s.target)); r = Math.min(r, p.distanceTo(t)); }); say(c, keys + ' above the ground, ' + low.toFixed(1), low > 1.3); say(c, keys + ' smooth, ' + jump.toFixed(2), jump < 3.6); say(c, keys + ' within reach, ' + far.toFixed(0), far < e.reach + 6); say(c, keys + ' point ahead', r > 5.9 && Number.isFinite(r)); }
  }
  ok(`${SCENES[id].title}: ${s.cams.length} views${miss.length ? '. ' + miss.slice(0, 6).join('; ') : ''}`, !miss.length);
}
{ // speeds, letting go, and a second key against the first
  const s = SCENES.four.make(), e = new Explorer(s), at = (y, k) => { const p = new THREE.Vector3(0, y, 90), t = new THREE.Vector3(0, y, 0), a = p.clone(); run(e, p, t, k, 1); return p.distanceTo(a); }, beside = at(6, ['KeyA']), high = at(90, ['KeyA']), fast = at(6, ['KeyA', 'ShiftLeft']); ok(`feet in a second: ${beside.toFixed(0)} beside a court, ${fast.toFixed(0)} with Shift, ${high.toFixed(0)} from 90 ft up`, beside > 9 && beside < 16 && high > 45 && high < 70 && Math.abs(fast / beside - 2) < 0.1);
  const p = new THREE.Vector3(0, 20, 90), t = new THREE.Vector3(0, 5, 0), a = p.clone(); run(e, p, t, ['KeyA', 'KeyD'], 1); ok('A against D stands still', p.distanceTo(a) < 1e-9); e.press('KeyW'); e.step(p, t, dt); e.stop(); ok('stop means stop', !e.moving); e.press('ShiftLeft'); ok('Shift alone does nothing', !e.moving); e.stop();
  const calm = new Explorer(s, { glide: false }); calm.press('ArrowLeft'); calm.step(p, t, dt); calm.lift('ArrowLeft'); calm.step(p, t, dt); ok('no glide for people who ask for less motion', !calm.moving);
}
process.exit(bad ? 1 : 0);

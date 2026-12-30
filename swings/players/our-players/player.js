// The players in site/js/play/looks.js, or any look given to them, making the court player's own swings at their own height.
import * as THREE from 'three';
import { FPS, POSE, I } from '../../../site/js/play/motion.js';
import { SWINGS } from '../../../site/js/play/strokes.js';
import { Player } from '../../../site/js/play/player.js';
import { LOOKS } from '../../../site/js/play/looks.js';
import { hipArm, handsOnHips, handUp } from '../../../site/js/play/stand.js';
import { oneSwing, heightOf, waiting, partOf, flightOf } from '../../js/setup.js';

export const player = (id) => ({ id, name: LOOKS[id].name, look: LOOKS[id], extras: [['ready', 'Ready'], ['hips', 'Hands on hips'], ['up', 'Hand up']], first: id === 'jay' ? 'hips' : 'ready', load: (progress, look = LOOKS[id]) => load(look) });

async function load(look) {
  await new Promise(r => setTimeout(r, 20)); // the page says what it is doing first: a player takes about half a second to make
  const fig = new Player(look, null, 1), root = new THREE.Group(), clips = {}, pose = new Float64Array(POSE); let H = look.height, now = look, shown = null, given = false, arms = null; const feet = new THREE.Object3D(); root.add(fig.root, feet);
  return {
    root, hands: { paddle: fig.handR, free: fig.handL, head: fig.head, feet }, height: () => H,
    // a new look, at once and roughly while a slider moves, or in full
    wear(next, rough = false) { fig.set(next, rough ? 0 : 1); H = next.height; now = next; arms = null; },
    clip(what, hand, level, court = false) {
      if (what === 'hips' || what === 'up') return { length: 17, hit: null, high: false, ballSize: 0.104, draw(t, ms) { if (what === 'up') handUp(now, t, pose, hand === 'left'); else handsOnHips(now, t, pose, arms ||= hipArm(now)); given = true; fig.pose(pose, 0, ms, true); shown = pose; feet.position.set(0, 0.45, 0); root.position.set(0, 0, 0); }, ballAt: () => null };
      return clips[[what, hand, level, H, court]] ||= (() => {
        const still = what === 'ready', q0 = still ? waiting(hand, H) : oneSwing(what, heightOf(SWINGS[what].stroke, level), hand, H, court || undefined), { b, x, z, stroke } = q0, d = b.players[0].data, { from, length, hit } = still ? { from: 1.2, length: 2.8, hit: null } : partOf(q0, court);
        return { length, hit, high: /serve|overhead|cutter/.test(stroke), flight: court && !still ? flightOf(q0) : null, ballSize: 0.104,
          draw(t, ms) { const i = Math.min(b.frames - 1.001, Math.max(0, (from + t) * FPS)), n = Math.floor(i), u = i - n; for (let j = 0; j < POSE; j++) { const p = d[n * POSE + j], q = d[(n + 1) * POSE + j]; pose[j] = j === I.side ? (u < 0.5 ? p : q) : p + (q - p) * u; } given = false; fig.pose(pose, 0, ms); shown = pose; feet.position.set(pose[I.pel], 0.45, pose[I.pel + 2]); root.position.set(-x, 0, -z); },
          ballAt(t) { const p = still ? null : b.ballAt(Math.max(0, from + t)); return p && [p[0] - x, p[1], p[2] - z]; } };
      })();
    },
    tick(ms) { if (shown) fig.pose(shown, 0, ms / 1000, given); }, // breathing, a blink, and hair that settles
  };
}

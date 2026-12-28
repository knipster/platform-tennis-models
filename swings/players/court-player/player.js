// The standard court player: the club models' own figure, arms and swings, from site/js/play, unchanged.
import * as THREE from 'three';
import { bake, FPS, POSE, I } from '../../../site/js/play/motion.js';
import { SWINGS } from '../../../site/js/play/strokes.js';
import { Figure } from '../../../site/js/play/figure.js';
import { KITS } from '../../../site/js/play/play.js';
import { oneSwing, heightOf, T } from '../../js/setup.js';

export const id = 'court', name = 'Court player', extras = [['ready', 'Ready']], first = 'ready';

function waiting(hand) {
  const L = 8, b = bake({ length: L, players: [{ id: 'A', end: 'near', hand, height: 5.8, track: [[0, 0, 8], [L, 0, 8]] }, { id: 'B', end: 'far', hand: 'right', height: 5.8, track: [[0, 0, -18], [L, 0, -18]] }], ball: [{ t: 0, type: 'hit', by: 'B', stroke: 'forehand', at: [0, 3, -16] }, { t: 5.9, type: 'bounce', at: [0, 0.104, 1] }, { t: 7, type: 'dead', at: [0, 0.104, 12] }] }, 'A'); return { b, x: 0, z: 8 };
}
export async function load() {
  const fig = new Figure(KITS.red2, 1), root = new THREE.Group(), clips = {}, pose = new Float64Array(POSE); root.add(fig.root);
  return {
    root, hands: { paddle: fig.handR, free: fig.handL },
    // what: a swing's name, or one of the extras. Gives { length, hit, draw(t), ballAt(t) }, everything about the player's own spot, facing away from +z
    clip(what, hand, level) {
      return clips[[what, hand, level]] ||= (() => {
        const still = what === 'ready', { b, x, z, stroke } = still ? waiting(hand) : oneSwing(what, heightOf(SWINGS[what].stroke, level), hand), d = b.players[0].data, from = still ? 1.2 : T - 1.35;
        return { length: still ? 2.8 : 2.5, hit: still ? null : T - from, high: /serve|overhead/.test(stroke), ballSize: 0.104,
          draw(t) { const i = Math.min(b.frames - 1.001, (from + t) * FPS), n = Math.floor(i), u = i - n; for (let j = 0; j < POSE; j++) { const p = d[n * POSE + j], q = d[(n + 1) * POSE + j]; pose[j] = j === I.side ? (u < 0.5 ? p : q) : p + (q - p) * u; } fig.pose(pose); root.position.set(-x, 0, -z); },
          ballAt(t) { const p = still ? null : b.ballAt(Math.max(0, from + t)); return p && [p[0] - x, p[1], p[2] - z]; } };
      })();
    },
  };
}

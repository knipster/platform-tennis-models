// One swing by itself: a short point with a feed, the hit and where the ball goes next. The page and both players use it, and so does the test.
import { bake, POSE, I } from '../../site/js/play/motion.js';
import { SWINGS, standFor } from '../../site/js/play/strokes.js';

export const BALL = { serve: [6.9, 7.2, 7.5], overhead: [5.6, 7.3, 8.4], forehand: [1.4, 3.0, 5.0], backhand: [1.4, 3.2, 5.2], 'forehand-lob': [1.2, 2.6, 4.8], 'backhand-lob': [1.2, 2.8, 5.0], 'forehand-volley': [2.2, 4.0, 5.8], 'backhand-volley': [2.2, 4.0, 5.8] }; // how high the ball is met, in feet: low, middle, high
export const LEVELS = ['low', 'middle', 'high'], T = 1.7;
export const heightOf = (stroke, level) => BALL[stroke][LEVELS.indexOf(level)];
// a swing made for a narrower range of balls has only those levels
export const suits = (id, level) => { const d = SWINGS[id], h = heightOf(d.stroke, level); return !d.heights || (h >= d.heights[0] - 0.05 && h <= d.heights[1] + 0.05); };

// the swing on the standard court player, near end, hitting straight ahead. x, z: where the player stands at the hit
export function oneSwing(id, h, hand = 'right', height = 5.8) {
  const d = SWINGS[id], stroke = d.stroke, at = [0, h, 6], picks = { [stroke]: id }, lob = /lob/.test(stroke), volley = /volley/.test(stroke), over = d.kind === 'over', end = lob ? -17 : over ? -10 : -16, [x, z] = standFor(stroke, at, [0, -1], hand, picks), side = hand === 'left' ? -1 : 1, feed = (t) => ({ t, type: 'hit', by: 'B', stroke: 'forehand', at: [0, 3, -16] });
  const lead = stroke === 'serve' ? [{ t: 0.7, type: 'toss', by: 'A', at: [-0.2 * side, 4.3, 5.4] }] : volley ? [feed(T - 0.62)] : over ? [feed(0)] : [feed(0), { t: T - 0.42, type: 'bounce', at: [0, 0.104, 1] }];
  const step = d.step || 0, track = step ? [[0, x, z + step], [T - 0.62, x, z + step], [T - 0.04, x, z], [4, x, z]] : [[0, x, z], [4, x, z]];
  const b = bake({ length: T + 2.3, players: [{ id: 'A', end: 'near', hand, height, swings: picks, track }, { id: 'B', end: 'far', hand: 'right', height: 5.8, track: [[0, 0, -18], [4, 0, -18]] }], ball: [...lead, { t: T, type: 'hit', by: 'A', stroke, at }, { t: T + (lob ? 1.9 : over ? 0.36 : 0.55), type: 'bounce', at: [0, 0.104, end] }, { t: T + (lob ? 2.2 : 1.4), type: 'dead', at: [0, 0.104, end - 8] }] }, 'A');
  return { b, d, x, z, at, stroke };
}
// a player waiting for a ball that never comes
export function waiting(hand = 'right', height = 5.8) {
  const L = 8, b = bake({ length: L, players: [{ id: 'A', end: 'near', hand, height, track: [[0, 0, 8], [L, 0, 8]] }, { id: 'B', end: 'far', hand: 'right', height: 5.8, track: [[0, 0, -18], [L, 0, -18]] }], ball: [{ t: 0, type: 'hit', by: 'B', stroke: 'forehand', at: [0, 3, -16] }, { t: 5.9, type: 'bounce', at: [0, 0.104, 1] }, { t: 7, type: 'dead', at: [0, 0.104, 12] }] }, 'A'); for (let i = 0; i < b.frames; i++) { b.players[0].data[i * POSE + I.headP] = -0.05; b.players[0].data[i * POSE + I.headY] = Math.PI; } return { b, x: 0, z: 8 }; // eyes on the other side of the net
}

// The swings, each under its own short name. There can be several for one stroke: picks.js says which player uses which, and what each is called.
// Each is a short list of keys around the moment of contact (time 0). Between them the arm itself is worked out in arm.js,
// joint by joint, so a key says where the paddle should be and the body finds a way there that a real arm has.
// t     seconds from contact
// p     middle of the paddle face from the player's spot on the deck: [out to the paddle side, up, forward] in feet
// a     which way the paddle points, grip to tip, in the same frame
// turn  shoulder turn in degrees, plus is to the paddle side.  tip  paddle shoulder higher (plus) or lower, in degrees
// free  the free hand, or nothing for a hand on the paddle's throat
// palm  which way the palm side of the face looks, where it matters (at contact the ball decides).  elbow  which way the upper arm points, seen from the chest
// grip  where the hand sits round the handle, in degrees: 0 palm behind the face, 45 continental, 90 palm on top
// both  how far the free hand is on the handle too, 0 to 1, for a swing made with two hands
// heights  the lowest and highest ball a swing is for, in feet. For a ball outside them the player's usual swing is used
// open  how far the face is laid back at the hit, up over forward, for a shot whose ball doesn't leave the way a flat hit would send it
// coil  how much of the shoulder turn the hips make, 0 to 1.  lunge  how far in front of the player the front foot is while they hit, in feet, with the other behind.
// sink, fold  how far the hips go down, in feet, and how far the trunk comes forward, after the hit, for a swing that ends in a lunge
// grown  the free hand is held higher by a taller player. So it is in every swing with a coil too
// tall  how much straighter the legs are than usual while they get ready and hit, in feet.  tiptoe  how far the heels come up before the hit, 0 to 1
// plant, toes  where the back foot and the front foot are, each [out, forward] in feet, and how far they turn out, for a swing with a stance of its own
// step  how far the player moves forward into the ball, in feet, when the swing is shown by itself. In a point the player's own path decides
// The frame faces along the shot. Left-handers use the same keys mirrored.
// stand is where the feet are from the ball at contact: the ball is this far [out, forward] of the player.
// The shapes follow common coaching for the paddle game: turn the shoulders early, keep the paddle in front of the back shoulder, swing short,
// meet the ball in front, and finish toward the target. Nothing here is measured from a player.
import { PICKS } from './picks.js';
const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k)), up = (h, d) => h + d * lerp(1, -0.7, (h - 3.8) / 2.2); // the finish rises from a low ball and comes down over a high one
const tip = (h, [x, y, z]) => { const k = lerp(0, 1, (h - 3.0) / 1.8); return [x * (1 - 0.35 * k), y + (0.72 - y) * k, z]; }; // the paddle hangs level or below for a low ball and stands up for a high one
const key = (t, p, a, turn, free, tip = 0, more = {}) => ({ t, p, a, turn, free, tip, ...more });
// the hit, with a key just before it and one just after, so that the paddle goes through the ball at speed instead of stopping there.
// v: how the paddle moves as it hits, in feet a second.  open: as above, or null where the ball decides how the face looks.  uncoil: how fast the shoulders turn, in degrees a second
const through = (k, v, open, uncoil, d = 0.034) => { const at = (e) => key(e * d, k.p.map((q, j) => q + v[j] * e * d), k.a, k.turn - uncoil * e * d, k.free, k.tip, open === null ? { ...(k.elbow && { elbow: k.elbow }), ...(k.both && { both: k.both }), asHit: true } : { palm: [0, Math.sin(open), Math.cos(open)] }); return [at(-1), k, at(1)]; };
const aside = (h, top = 4.4, over = 0.7) => { const k = lerp(0, 1, (top - h) / over); return 22 * k * k * (3 - 2 * k) * lerp(0, 1, (h - 1.6) / 1.0); }; // how much further the shoulders stay turned for a low dropshot or dink, in degrees: square to the net, a low ball close in leaves the elbow nowhere to go but through the ribs. Less again near the deck, where the legs are in the way
// A ball that is both low and close, closer in than the swing is drawn for, leaves the arm no room. Such a ball gets its own shape, and one at the drawn distance is played as before.
// close: how much closer in than drawn the ball is, in feet.  Answers 0 for as drawn to 1 for all of the change
const jammed = (h, close, top, over, full = 0.7) => { const e = (k) => k * k * (3 - 2 * k); return e(lerp(0, 1, (top - h) / over)) * e(lerp(0, 1, (close / full - 0.2) / 0.8)); };
const DROP = [92, 46, 42, 114, 48, -60, 4]; // the arm as the paddle drops behind the shoulder, joint by joint in degrees
const PAST = [48, 54, 38, 115, -66, 42, -12]; // and as it comes down past a high hit
const S = {
  'compact-serve': { stroke: 'serve', kind: 'over', grip: 35, stand: [0.62, 1.35], low: 0, keys: (h) => [
    key(-1.05, [0.95, 3.6, 1.00], [0.10, 0.60, 0.80], 34, [0.00, 3.7, 1.5]),
    key(-0.62, [1.05, 4.65, -0.70], [0.30, 0.92, -0.20], 66, [-0.1, 6.0, 1.5], -14, { elbow: [0.85, -0.45, -0.25] }),
    key(-0.30, [0.62, 6.12, -0.98], [0.00, 0.94, -0.25], 72, [-0.1, 6.12, 1.4], -18, { elbow: [0.95, -0.08, -0.28] }),
    key(-0.11, [1.05, 5.2, -1.15], [0.20, -0.25, -0.95], 44, [-0.50, 4.8, 1.4], 4, { elbow: [0.84, 0.45, 0.28], like: DROP }),
    ...through(key(0, [0.62, h, 1.35], [0.12, 0.94, 0.32], 12, [-0.90, 4.3, 1.35], 22), [-3, -8, 36], null, 160, 0.026),
    key(0.12, [0.28, 5.2, 2.40], [0.00, 0.05, 1], -8, [-0.6, 3.6, 1.1], 8, { palm: [-0.55, -0.80, 0.10], elbow: [0.30, 0.10, 0.95] }),
    key(0.38, [-0.45, 3.0, 1.9], [-0.35, -0.55, 0.75], -26, [-0.6, 3.5, 1.0], 0, { palm: [-0.85, -0.20, -0.50], elbow: [0.00, -0.70, 0.72] })] },
  'steady-overhead': { stroke: 'overhead', kind: 'over', grip: 35, stand: [0.6, 1.0], low: 0, keys: (h, close = 0, k = jammed(h, close, 6, 0.5, 0.45)) => [
    key(-0.80, [0.92, 5.15, -0.45], [0.10, 0.95, -0.10], 62, [-0.44, 5.45, 1.6], -10, { elbow: [0.90, -0.40, -0.18] }),
    key(-0.42, [0.62, 6.18, -0.95], [0.00, 0.96, -0.15], 72, [-0.24, 6.15, 1.4], -14, { elbow: [0.95, -0.12, -0.28] }),
    key(-0.13, [1.00 + 1.2 * k, lerp(5.1, 5.3, (h - 5.2) / 0.6) + 0.8 * k, lerp(-1.25, -1.10, (h - 5.2) / 0.6) + 0.8 * k], [0.20, -0.10, -0.95], 48 - 10 * k, [-0.50, 5.0, 1.4], 2 + 8 * k, { elbow: [0.86, 0.38, 0.28], like: DROP }),
    ...through(key(0, [0.6, h, 1.0], [0.12, 0.94, 0.30], 12 - 10 * k, [-0.85, lerp(4.0, 4.5, (h - 5.6) / 2.8), 1.35], lerp(4, 22, (h - 5.6) / 1.8) + 8 * k), [-3, -6 - Math.max(0, h - 6.8) * 14, lerp(24, 38, (h - 5.2) / 2)].map(v => v * (1 + 0.4 * k)), null, 160, 0.026),
    key(0.12, [0.40, Math.min(h - 0.5, 5.4), 2.25], [0.05, 0.10, 1], -6 - 10 * k, [-0.6, 3.7, 1.1], 6 + 8 * k, { palm: [-0.45, -0.88, 0.10], elbow: [0.35, lerp(-0.4, 0.05, (h - 5.6) / 1.4), 0.92] }),
    key(0.34, [-0.10, 3.6, 2.05], [-0.30, -0.10, 0.94], -20, [-0.5, 3.6, 1.1], 0, { palm: [-0.80, -0.55, -0.25], elbow: [0.08, -0.72, 0.70] })] },
  'compact-forehand': { stroke: 'forehand', kind: 'fore', grip: -5, stand: [2.0, 1.1], low: 0.25, keys: (h, close = 0, k = jammed(h, close, 3.9, 0.8)) => [
    key(-0.62, [1.25, 4.1, 0.75], [0.35, 0.90, 0.10], 45, null),
    key(-0.34, [1.95, lerp(3.5, 5.3, (h - 3) / 2.6), -0.64], [0.60, 0.50, -0.62], 73, [-0.35, 3.9, 1.7], 0, { elbow: [0.48, -0.80, -0.36] }),
    key(-0.13, [2.15, h - 0.40, -0.40], tip(h, [0.82, -0.20, -0.52]), 54, [-0.55, 3.8, 1.7], -12 * k, { palm: [0.40, -0.25, 0.87] }),
    key(0, [2.0, h, 1.1], tip(h, [0.96, -0.18, 0.12]), 15, [-0.76, 3.7, 1.4], -12 * k),
    key(0.13, [1.24, up(h, 0.78), 2.35], [0.58, 0.32, 0.74], -5, [-0.86, 3.6, 1.2], -12 * k, { palm: [-0.75, -0.10, 0.64] }),
    key(0.36, [-0.12, lerp(4.65, 5.05, (h - 3) / 3), 1.95], [-0.45, 0.80, 0.30], -27, [-0.85, 3.5, 1.0], 0, { palm: [-0.45, -0.35, -0.80] })] },
  'lifted-forehand-lob': { stroke: 'forehand-lob', kind: 'fore', grip: 0, stand: [1.8, 0.9], low: 0.5, keys: (h, close = 0, k = jammed(h, close, 5, 0.7), f = jammed(h, close, 2.4, 0.6, 0.5)) => [
    key(-0.70, [1.15, 3.8, 0.75], [0.35, 0.90, 0.10], 46, null),
    key(-0.38, [1.90, lerp(2.8, 5.1, (h - 3) / 2.6), -0.65], [0.70, 0.20, -0.68], 70, [-0.35 + 0.4 * f, 3.7 - 0.8 * f, 1.7 + 0.2 * f], 0, { elbow: [0.45, -0.84, -0.30] }),
    key(-0.15, [1.95, h - 0.65, -0.20], tip(h, [0.86, -0.38, -0.35]), 48 + 14 * k, [-0.55, 3.6, 1.6], -14 * k, { palm: [0.30, 0.10, 0.92] }),
    ...through(key(0, [1.8, h, 0.9], tip(h, [0.92, -0.32, 0.14]), 22 + 14 * k, [-0.75, 3.5, 1.4], -14 * k), [-3, 8, 10], null, 90),
    key(0.17, [1.35, up(h, 1.6), 1.85], [0.70, 0.35, 0.60], 6 + 14 * k, [-0.85, 3.5, 1.2], -14 * k, { palm: [-0.45, 0.35, 0.80] }),
    key(0.44, [0.70, Math.max(5.4, Math.min(6.2, h + 1.6)), 1.75], [0.05, 0.96, 0.25], -10, [-0.85, 3.5, 1.1], 0, { palm: [-0.70, 0.00, 0.60] })] },
  'lifted-backhand-lob': { stroke: 'backhand-lob', kind: 'back', grip: 52, grown: 1, stand: [-1.75, 0.65], low: 0.55, back: 1, keys: (h, close = 0, k = jammed(h, close, 3, 0.8, 0.45), f = jammed(h, -close, 3, 0.8, 0.45)) => [
    key(-0.70, [-0.75, 3.8, 0.95], [-0.50, 0.85, 0.05], -48, h > 4.9 ? [-1.2, 2.9, 1.1] : null),
    key(-0.38, [-1.55, lerp(2.9, 5.1, (h - 3) / 2.6), -0.25], [-0.80, 0.35, -0.45], -79, h > 4.9 ? [-1.8, 2.7, 0.1] : null),
    key(-0.15, [-1.85, h - 0.55, -0.15], tip(h, [-0.90, -0.28, -0.30]), -64, h > 4.9 ? [-1.6, 2.8, -0.2] : [-1.00 - 0.25 * k, 3.2 - 0.3 * k, -0.3 - 0.3 * k], -3 * k - 10 * f),
    ...through(key(0, [-1.75, h, 0.65], tip(h, [-0.93, -0.32, 0.10]), -44, [-1.58, 3.22, -0.74], -3 * k - 10 * f), [3, 7, 12], null, -120),
    key(0.17, [-1.00, up(h, 1.62), 1.75], [-0.70, 0.42, 0.55], -24, [-1.64, 3.22, -0.66], -3 * k - 10 * f, { palm: [-0.45, -0.35, -0.75] }),
    key(0.44, [0.10, Math.max(5.35, Math.min(6.2, h + 1.6)), 1.75], [-0.05, 0.96, 0.25], -4, [-1.10, 3.3, 0.7], 0, { palm: [-0.80, 0.00, -0.55] })] },
  'one-handed-backhand': { stroke: 'backhand', kind: 'back', grip: 55, grown: 1, stand: [-1.8, 1.1], low: 0.25, back: 1, keys: (h, close = 0, k = jammed(h, close, 3.3, 0.6, 0.35), f = jammed(h, -close, 3, 0.6, 0.35)) => [
    key(-0.62, [-0.75, 3.9, 0.95], [-0.50, 0.85, 0.05], -49, h > 5 ? [-1.1, 2.9, 1.3] : null),
    key(-0.34, [-1.55, lerp(3.4, 5.2, (h - 3) / 2.6), -0.25], [-0.75, 0.48, -0.45], -81 - 10 * k - 20 * f, h > 5 ? [-1.8, 2.7, 0.1] : null, -14 * (k + f)),
    key(-0.13, [-1.90, h - 0.26, -0.10], tip(h, [-0.90, -0.08, -0.38]), -65 - 10 * k - 20 * f, h > 5 ? [-1.6, 2.8, -0.2] : [-0.75 + 0.45 * k + 0.15 * f, 2.65 - 0.5 * k - 0.25 * f, 0.6 + 0.2 * k - 0.1 * f], -14 * (k + f)),
    ...through(key(0, [-1.8, h, 1.1], tip(h, [-0.95, -0.16, 0.16]), -38 - 10 * k - 20 * f, [-1.66, 3.34, -0.50], -14 * (k + f)), [5, 3, 13], null, -120), // opposing free-arm counter-balance
    key(0.15, [-0.78, up(h, 0.72), 2.25], [-0.54, 0.22, 0.80], -18, [-1.71, 3.34, -0.42], 0, { palm: [-0.80, 0.00, -0.58] }),
    key(0.38, [0.75, lerp(4.4, 4.9, (h - 3) / 3), 2.05], [0.35, 0.75, 0.50], 6, [-1.30, 3.4, 0.4], 0, { palm: [-0.90, 0.35, 0.20] })] },
  'punch-volley': { stroke: 'forehand-volley', kind: 'fore', grip: 5, stand: [1.55, 1.5], low: 0.2, keys: (h, close = 0, k = jammed(h, close, 4.6, 0.9)) => [
    key(-0.42, [0.90, Math.max(3.9, Math.min(5.1, h - 0.1)), 1.35], [0.20, 0.95, 0.15], 24, [-0.35, 3.8, 1.6]),
    key(-0.17, [1.50, h + lerp(0.35, -0.1, (h - 4) / 1.6), 0.82], [0.40, 0.90, -0.08], 33 - 10 * k, [-0.45, 3.8, 1.6], -20 * k, { palm: [0.15, 0.10, 0.95], elbow: [0.40, -0.85, 0.30] }),
    ...through(key(0, [1.55, h, 1.5], [0.52, 0.84 - Math.max(0, 3.4 - h) * 0.5, 0.16], 14 - 10 * k, [-0.60, 3.7, 1.5], -20 * k, { elbow: [0.38, -0.74, 0.55] }), [-2, -1, 9], null, 60),
    key(0.13, [1.25, h - 0.20, 2.10], [0.46, 0.82 - Math.max(0, 3.4 - h) * 0.3, 0.34], 6 - 10 * k, [-0.70, 3.7, 1.4], -20 * k, { palm: [-0.30, 0.10, 0.90], elbow: [0.32, -0.70, 0.64] }),
    key(0.34, [0.60, Math.max(3.7, h - 0.5), 1.95], [0.10, 0.88, 0.42], 4, [-0.55, 3.6, 1.4])] },
  'punch-backhand-volley': { stroke: 'backhand-volley', kind: 'back', grip: 45, stand: [-1.45, 1.5], low: 0.2, back: 1, keys: (h) => [
    key(-0.42, [-0.55, Math.max(3.9, Math.min(5.1, h - 0.1)), 1.35], [-0.40, 0.90, 0.10], -26, null),
    key(-0.17, [-1.25, h + lerp(0.45, -0.2, (h - 4) / 1.6), 0.82], [-0.70, 0.68, -0.05], -48, h > 5 ? [-1.2, 3.8, 0.4] : null),
    ...through(key(0, [-1.45, h, 1.5], [-0.80, 0.52 - Math.max(0, 3.8 - h) * 0.42, 0.2], -42, [-1.46, lerp(3.4, 2.9, (h - 4) / 1.5), -0.22]), [2, -1, 9], null, -60),
    key(0.14, [-1.20, h - 0.15, 2.05], [-0.70, 0.52 - Math.max(0, 3.8 - h) * 0.25, 0.40], -30, [-1.46, lerp(3.4, 2.9, (h - 4) / 1.5), -0.12], 0, { palm: [-0.45, -0.30, -0.82] }),
    key(0.36, [-0.30, Math.max(3.7, h - 0.4), 1.95], [-0.25, 0.88, 0.40], -10, [-1.10, 3.5, 0.7])] },
  // the fuller swings, drawn for one player and shaped here so that anyone can use them
  'high-reach-overhead': { stroke: 'overhead', kind: 'over', grip: 35, stand: [0.6, 1.0], low: 0, heights: [6.2, 8.4], keys: (h) => [
    key(-0.95, [0.85, 5.2, -0.50], [0.05, 0.97, -0.10], 64, [-0.35, 5.4, 1.5], -8, { elbow: [0.90, -0.42, -0.18] }),
    key(-0.44, [0.58, 6.18, -1.02], [0.00, 0.96, -0.15], 78, [-0.24, 6.22, 1.35], -16, { elbow: [0.95, -0.12, -0.28] }),
    key(-0.14, [1.00, 5.25, -1.15], [0.20, -0.18, -0.95], 52, [-0.55, 5.1, 1.3], 4, { elbow: [0.86, 0.38, 0.28], like: DROP }),
    ...through(key(0, [0.6, h, 1.0], [0.10, 0.95, 0.28], 10, [-0.95, lerp(3.9, 4.5, (h - 5.6) / 2.8), 1.35], lerp(8, 24, (h - 5.6) / 1.8)), [-3, -6 - Math.max(0, h - 6.8) * 14, lerp(24, 38, (h - 5.2) / 2)], null, 160, 0.026),
    key(0.13, [0.30, Math.min(h - 0.5, 5.4), 2.25], [0.00, 0.08, 1], -12, [-0.8, 3.4, 1.0], 8, { palm: [-0.50, -0.85, 0.10], elbow: [0.32, 0.02, 0.94], like: PAST }),
    key(0.42, [-0.45, 3.0, 1.9], [-0.35, -0.55, 0.75], -28, [-0.7, 3.4, 1.0], 0, { palm: [-0.85, -0.20, -0.50], elbow: [0.00, -0.70, 0.72] })] },
  'full-swing-forehand': { stroke: 'forehand', kind: 'fore', grip: -5, stand: [2.0, 1.1], low: 0.35, heights: [1.0, 5.4], step: 0.5, keys: (h) => [
    key(-0.95, [1.25, 4.0, 0.75], [0.40, 0.88, 0.00], 42, h > 4.4 ? [-0.35, 4.0, 1.6] : null),
    key(-0.48, [1.85, lerp(3.4, 5.2, (h - 3) / 2.6), -0.95], [0.52, 0.42, -0.74], 82, [-0.25, 4.2, 1.8], 0, { elbow: [0.48, -0.80, -0.36] }),
    key(-0.17, [2.15, h - 0.50, -0.65], tip(h, [0.76, -0.28, -0.60]), 62, [-0.45, 4.1, 1.7], 0, { palm: [0.40, -0.20, 0.87] }),
    ...through(key(0, [2.0, h, 1.1], tip(h, [0.96, -0.18, 0.14]), 16, [-0.90, 3.5, 1.2]), [-5, 4, 14], null, 120),
    key(0.15, [1.05, up(h, 0.95), 2.35], [0.45, 0.35, 0.82], -10, [-1.00, 3.3, 1.0], 0, { palm: [-0.82, -0.05, 0.50] }),
    key(0.46, [-0.75, lerp(4.8, 5.2, (h - 3) / 3), 1.45], [-0.72, 0.62, -0.20], -42, [-1.00, 3.2, 0.8], 0, { palm: [-0.30, -0.35, -0.88] })] },
  'two-handed-backhand': { stroke: 'backhand', kind: 'back', both: 1, grip: 40, stand: [-1.8, 1.1], low: 0.45, back: 1, heights: [1.0, 4.6], step: 0.4, keys: (h) => [
    key(-0.90, [-0.80, 3.7, 0.95], [-0.55, 0.82, 0.05], -47, null, 0, { both: 1 }),
    key(-0.45, [-1.60, lerp(2.9, 4.5, (h - 2.6) / 2.6), -0.35], [-0.80, 0.30, -0.50], -81, null, 0, { both: 1 }),
    key(-0.16, [-1.90, h - 0.30, -0.05], tip(h, [-0.90, -0.25, -0.32]), -62, null, 0, { both: 1 }),
    key(0, [-1.8, h, 1.1], tip(h, [-0.95, -0.20, 0.18]), -33, null, 0, { both: 1 }),
    key(0.15, [-0.75, up(h, 0.76), 2.20], [-0.45, 0.26, 0.85], -7, null, 0, { both: 1, palm: [-0.88, 0.00, -0.46] }),
    key(0.45, [0.80, lerp(4.62, 4.92, (h - 3) / 3), 1.65], [0.55, 0.75, 0.25], 28, null, 0, { both: 1, palm: [-0.60, 0.30, 0.70] })] },
  'deep-knee-lob': { stroke: 'backhand-lob', kind: 'back', grip: 50, stand: [-1.75, 0.65], low: 1.15, back: 1, heights: [0.8, 3.2], step: 0.8, keys: (h) => [
    key(-0.95, [-0.80, 3.6, 0.95], [-0.55, 0.80, 0.05], -44, null),
    key(-0.45, [-1.60, lerp(2.4, 3.2, (h - 0.8) / 2.4), -0.10], [-0.86, -0.15, -0.42], -70, null),
    key(-0.17, [-1.85, h - 0.40, -0.05], tip(h, [-0.88, -0.40, -0.20]), -60, [-1.35, 3.1, -0.3]),
    ...through(key(0, [-1.75, h, 0.65], tip(h, [-0.88, -0.44, 0.16]), -40, [-1.55, 3.3, -0.6]), [3, 8, 10], null, -60),
    key(0.22, [-0.85, up(h, 1.8), 1.80], [-0.55, 0.42, 0.70], -16, [-1.60, 3.4, -0.4], 0, { palm: [-0.55, -0.35, -0.70] }),
    key(0.60, [0.15, 5.75, 1.65], [0.02, 0.98, 0.18], 8, [-1.20, 3.1, 0.6], 0, { palm: [-0.80, 0.00, -0.60] })] },
  'step-in-volley': { stroke: 'forehand-volley', kind: 'fore', grip: 5, stand: [1.55, 1.5], low: 0.35, heights: [1.7, 6.2], step: 0.9, keys: (h, close = 0, k = jammed(h, close, 4.6, 0.9)) => [
    key(-0.55, [0.92, Math.max(3.9, Math.min(5.1, h)), 1.20], [0.28, 0.93, 0.05], 22, [-0.35, 3.7, 1.5]),
    key(-0.23, [1.58, h + lerp(0.45, 0, (h - 4) / 1.6), 0.56], [0.48, 0.85, -0.16], 40 - 10 * k, [-0.50, 3.8, 1.5], -20 * k, { palm: [0.20, 0.10, 0.95], elbow: [0.42, -0.85, 0.20] }),
    ...through(key(0, [1.55, h, 1.5], [0.60, 0.78 - Math.max(0, 3.4 - h) * 0.5, 0.18], 16 - 10 * k, [-0.80, 3.5, 1.3], -20 * k, { elbow: [0.38, -0.74, 0.55] }), [-2, -1, 10], null, 60),
    key(0.15, [1.15, h - 0.25, 2.20], [0.48, 0.80 - Math.max(0, 3.4 - h) * 0.3, 0.40], 2 - 10 * k, [-0.90, 3.4, 1.2], -20 * k, { palm: [-0.35, 0.15, 0.90], elbow: [0.30, -0.66, 0.68] }),
    key(0.44, [0.55, Math.max(3.6, h - 0.5), 1.90], [0.05, 0.85, 0.48], 0, [-0.55, 3.5, 1.3])] },
  'step-across-volley': { stroke: 'backhand-volley', kind: 'back', grip: 45, stand: [-1.45, 1.5], low: 0.35, back: 1, heights: [1.7, 6.2], step: 0.9, keys: (h) => [
    key(-0.55, [-0.60, Math.max(3.9, Math.min(5.1, h)), 1.25], [-0.45, 0.88, 0.05], -26, null),
    key(-0.23, [-1.30, h + lerp(0.50, -0.1, (h - 4) / 1.6), 0.66], [-0.72, 0.64, -0.11], -54, h > 5 ? [-1.2, 3.8, 0.4] : null),
    ...through(key(0, [-1.45, h, 1.5], [-0.80, 0.54 - Math.max(0, 3.8 - h) * 0.42, 0.22], -38, [-1.50, lerp(3.3, 2.9, (h - 4) / 1.5), -0.12]), [2, -1, 9], null, -60),
    key(0.15, [-1.05, h - 0.12, 2.12], [-0.62, 0.62 - Math.max(0, 3.8 - h) * 0.25, 0.40], -22, [-1.50, lerp(3.3, 2.9, (h - 4) / 1.5), -0.02], 0, { palm: [-0.45, -0.30, -0.80] }),
    key(0.45, [-0.25, Math.max(3.6, h - 0.35), 1.90], [-0.22, 0.86, 0.46], -4, [-1.00, 3.4, 0.7])] },
  // the shots for certain moments. open: how far the face is laid back at the hit, for a ball that is brushed, cut or cushioned and doesn't leave the way the paddle came
  'standard-cutter': { stroke: 'cutter', kind: 'over', grip: 45, stand: [1.10, 0.80], low: 0, open: 0.28, coil: 0.78, lunge: 1.25, sink: 0.42, fold: 0.55, tall: 0.16, heights: [6.1, 7.4], keys: (h) => [
    key(-0.95, [0.85, 4.0, 0.60], [0.30, 0.90, 0.20], 60, [-0.20, 4.4, 1.7], 0),
    key(-0.60, [0.62, 6.00, -0.85], [0.08, 0.97, -0.15], 86, [-0.10, 6.3, 1.5], -10, { elbow: [0.95, -0.10, -0.28] }),
    key(-0.24, [0.60, 6.10, -0.95], [0.05, 0.97, -0.18], 88, [-0.10, 6.4, 1.5], -12, { elbow: [0.96, -0.05, -0.28] }),
    key(-0.17, [0.75, 5.95, -1.20], [0.05, 0.85, -0.50], 82, [-0.25, 6.0, 1.45], -7, { elbow: [0.96, -0.05, -0.28] }),
    key(-0.11, [0.95, 5.2, -1.25], [0.20, -0.15, -0.95], 70, [-0.40, 5.4, 1.4], 0, { elbow: [0.86, 0.40, 0.28], like: DROP }),
    ...through(key(0, [1.10, h, 0.80], [0.52, 0.82, -0.24], 38, [-0.30, 3.80, 1.60], 14), [3, -2 - Math.max(0, h - 6.8) * 9, 32], 0.28, 180),
    key(0.09, [1.15, Math.min(h - 1.5, 5.9), 1.95], [0.30, 0.20, 0.93], 10, [-0.75, 3.3, 0.9], 8, { palm: [-0.45, -0.85, 0.25] }),
    key(0.24, [0.15, 1.95, 2.05], [-0.40, -0.72, 0.57], -14, [-0.85, 3.0, 0.7], 0, { palm: [-0.80, -0.10, -0.55], elbow: [0.20, -0.60, 0.78] }),
    key(0.46, [-0.60, 3.10, 1.85], [-0.86, 0.42, 0.28], -18, [-0.95, 3.5, 0.9], 0, { palm: [-0.40, -0.55, -0.70], elbow: [0.05, -0.80, 0.60] }),
    key(0.78, [0.10, 4.1, 1.70], [-0.36, 0.84, 0.40], -6, [-0.55, 3.9, 1.6])] },
  // a firm push from beside the head, up and deep, with the face laid back and hardly any turn: closer to a high volley than to a cutter
  'push-overhead': { stroke: 'cutter', kind: 'fore', grip: 10, stand: [1.75, 1.30], low: 0, open: 0.42, coil: 0.6, stance: 0.86, step: 0.45, tall: 0.10, sink: -0.10, heights: [4.5, 5.9], keys: (h, close = 0, k = jammed(h, close, 5.5, 0.7)) => [
    key(-1.05, [0.70, 4.4, 1.30], [0.12, 0.96, 0.15], 14, [-0.35, 4.3, 1.5]),
    key(-0.62, [1.15, 5.75, 0.50], [0.16, 0.98, 0.02], 34, [-0.35, 5.2, 1.5], 0, { palm: [0.10, 0.10, 0.98] }),
    key(-0.32, [1.65, h + 0.32, 0.18], [0.42, 0.72, -0.52], 36, [-0.60, 4.9, 1.5], 0, { palm: [0.05, 0.60, 0.78] }),
    ...through(key(0, [1.75, h, 1.30], [0.56, 0.75, -0.34], 20 - 5 * k, [-0.95, 4.2, 1.3], -10 * k, { elbow: [0.55, -0.78, 0.20] }), [-1.5, 2.5, 13], 0.42, 60),
    key(0.20, [1.30, h + 0.38, 2.45], [0.32, 0.92, -0.05], 6 - 5 * k, [-0.95, 4.0, 1.2], -10 * k, { palm: [-0.10, 0.28, 0.95] }),
    key(0.48, [0.85, h + 0.12, 2.50], [0.18, 0.97, 0.12], 0, [-0.85, 3.9, 1.2], 0, { palm: [-0.14, 0.08, 0.98] }),
    key(0.95, [0.45, 4.3, 1.75], [-0.10, 0.94, 0.30], 0, [-0.45, 3.9, 1.6])] },
  // up on the toes with both arms, a loose drop behind the head and a brush across the outside of the ball, with the feet close under the body
  'light-slice-overhead': { stroke: 'cutter', kind: 'over', grip: 42, stand: [1.25, 0.85], low: 0, open: 0.12, coil: 0.50, plant: [[0.38, -0.26], [-0.38, 0.34]], toes: [0.75, 0.30], tall: 0.34, tiptoe: 0.32, sink: 0.12, fold: 0.16, heights: [5.8, 7.6], keys: (h) => [
    key(-1.15, [0.45, 4.2, 1.45], [0.05, 0.93, 0.30], 12, null),
    key(-0.85, [1.00, 5.0, 0.35], [0.22, 0.95, 0.05], 48, [-0.20, 5.3, 1.6], -4),
    key(-0.58, [0.75, 6.15, -0.75], [0.10, 0.97, -0.15], 78, [-0.10, 6.35, 1.5], -11, { elbow: [0.95, -0.12, -0.28] }),
    key(-0.34, [0.72, 6.10, -0.95], [0.05, 0.96, -0.22], 80, [-0.12, 6.30, 1.5], -11, { elbow: [0.95, -0.08, -0.28] }),
    key(-0.15, [0.95, 5.2, -1.20], [0.20, -0.15, -0.95], 64, [-0.35, 5.2, 1.3], 0, { elbow: [0.86, 0.40, 0.28], like: DROP }),
    ...through(key(0, [1.25, h, 0.85], [0.56, 0.82, -0.10], 40, [-0.72, 4.1, 1.35], 13), [7, -1 - Math.max(0, h - 6.8) * 7, 26], 0.12, 240),
    key(0.13, [2.45, Math.min(h - 1.2, 5.4), 1.50], [0.92, 0.10, 0.38], 20, [-0.90, 3.9, 1.3], 6, { palm: [-0.25, -0.40, 0.88] }),
    key(0.26, [1.45, 3.45, 2.20], [0.55, -0.45, 0.70], 8, [-0.85, 3.8, 1.1], 2, { palm: [-0.65, -0.55, 0.15] }),
    key(0.42, [0.05, 2.95, 1.95], [-0.45, -0.45, 0.76], -4, [-0.80, 3.7, 1.0], 0, { palm: [-0.80, -0.20, -0.55], elbow: [0.12, -0.74, 0.66] }),
    key(0.95, [0.15, 4.1, 1.70], [-0.30, 0.86, 0.40], 0, [-0.45, 3.9, 1.6])] },
  'brushed-roller': { stroke: 'roller', kind: 'fore', grip: -28, stand: [2.00, 1.55], low: 0.15, open: -0.12, coil: 0.72, lunge: 0.95, sink: 0.02, fold: 0.10, step: 1.0, heights: [3.0, 5.8], keys: (h, close = 0, k = jammed(h, close, 4.2, 0.8, 0.5)) => [
    key(-1.05, [1.20, 4.5, 0.20], [0.35, 0.93, 0.05], 58, [-0.25, 5.6, 1.6], -4),
    key(-0.62, [1.95, 3.2, -0.80], [0.74, 0.05, -0.66], 70, [-0.20, 5.9, 1.5], -6, { elbow: [0.62, -0.74, -0.25] }),
    key(-0.27, [2.15, 2.60 + 0.2 * k, -0.55], [0.84, -0.30, -0.44], 60, [-0.40, 5.2, 1.6], -8, { palm: [0.25, 0.10, 0.96], elbow: [0.72, -0.66, -0.20] }),
    key(-0.10, [2.15, h - 1.15 + 0.25 * k, 0.65], [0.93, 0.08, 0.10], 36 + 12 * k, [-0.62, 4.2, 1.5], -2 - 5 * k, { palm: [0.05, -0.25, 0.96] }),
    key(0, [2.00, h, 1.55], [0.80, 0.59, 0.07], 15 + 12 * k, [-0.80, 3.7, 1.3], 2 - 5 * k),
    key(0.12, [1.35, h + 1.00 + 0.2 * k, 1.95], [0.46, 0.86, 0.22], -6 + 12 * k, [-0.86, 3.6, 1.1], 6 - 5 * k, { palm: [-0.35, -0.30, 0.88] }),
    key(0.28, [0.30, Math.min(6.5, h + 1.05), 1.70], [-0.20, 0.94, 0.28], -22, [-0.86, 3.6, 1.0], 4, { palm: [-0.95, -0.20, 0.10] }),
    key(0.54, [-0.80, Math.min(5.3, h + 0.45), 1.15], [-0.78, 0.50, -0.38], -34, [-0.95, 3.5, 0.8], 0, { palm: [-0.30, 0.20, -0.92], elbow: [-0.10, 0.05, 1.00] })] },
  'still-dropshot': { stroke: 'forehand-dropshot', kind: 'fore', grip: 5, stand: [2.0, 1.15], low: 0.25, open: 0.42, heights: [3.3, 5.8], keys: (h) => [
    key(-0.45, [0.90, Math.max(3.9, Math.min(5.1, h)), 1.30], [0.20, 0.95, 0.15], 22, [-0.35, 3.8, 1.6]),
    key(-0.20, [1.93, h + 0.10, 0.93], [0.50, 0.82, 0.02], 24 + aside(h), [-0.50, 3.8, 1.6], 0, { palm: [0.08, 0.32, 0.94], elbow: [0.55, -0.78, 0.20] }),
    key(0, [2.00, h, 1.15], [0.50, 0.75, -0.33], 17 + aside(h), [-0.62, 3.7, 1.5], 0, { elbow: [0.55, -0.78, 0.20] }),
    key(0.16, [2.00, h - 0.12, 1.07], [0.50, 0.80, -0.42], 15 + aside(h), [-0.65, 3.7, 1.5], 0, { palm: [0.02, 0.52, 0.85], elbow: [0.55, -0.78, 0.20] }),
    key(0.45, [0.95, Math.max(3.7, h - 0.45), 1.45], [0.22, 0.93, 0.28], 12, [-0.50, 3.7, 1.5])] },
  'still-backhand-dropshot': { stroke: 'backhand-dropshot', kind: 'back', grip: 40, stand: [-1.4, 1.5], low: 0.25, back: 1, open: 0.42, heights: [3.3, 5.6], keys: (h) => [
    key(-0.45, [-0.55, Math.max(3.9, Math.min(5.0, h)), 1.35], [-0.40, 0.90, 0.10], -26, null),
    key(-0.20, [-1.32, h + 0.10, 1.26], [-0.72, 0.68, 0.02], -40, [-1.25, 3.3, 0.6]),
    key(0, [-1.40, h, 1.50], [-0.74, 0.62, -0.26], -38, [-1.42, 3.2, 0.1]),
    key(0.16, [-1.40, h - 0.12, 1.42], [-0.74, 0.58, -0.32], -36, [-1.42, 3.2, 0.1], 0, { palm: [0.02, -0.50, -0.86] }),
    key(0.45, [-0.80, Math.max(3.7, h - 0.40), 1.50], [-0.45, 0.84, 0.28], -24, [-1.10, 3.4, 0.7])] },
  'push-dink': { stroke: 'forehand-dink', kind: 'fore', grip: 5, stand: [1.9, 1.15], low: 0.35, open: 0.30, heights: [2.2, 5.2], keys: (h) => [
    key(-0.48, [0.95, Math.max(3.7, Math.min(4.9, h)), 1.25], [0.25, 0.94, 0.15], 26, [-0.35, 3.8, 1.6]),
    key(-0.22, [1.87, h - 0.12, 0.57], [0.75, 0.60, -0.06], 32 + aside(h, 3.7, 0.2), [-0.48, 3.7, 1.6], 0, { palm: [0.10, 0.22, 0.96], elbow: [0.80, -0.60, 0.05] }),
    key(0, [1.90, h, 1.15], [0.75, 0.57, -0.18], 20 + aside(h, 3.7, 0.2), [-0.60, 3.6, 1.5], 0, { elbow: [0.80, -0.60, 0.05] }),
    key(0.20, [1.75, h + 0.30, 1.73], [0.75, 0.60, 0.28], 10 + aside(h, 3.7, 0.2), [-0.68, 3.6, 1.4], 0, { palm: [-0.15, 0.25, 0.95], elbow: [0.80, -0.60, 0.05] }),
    key(0.50, [0.85, Math.max(3.8, h), 1.85], [0.20, 0.92, 0.34], 6, [-0.55, 3.6, 1.4])] },
  'push-backhand-dink': { stroke: 'backhand-dink', kind: 'back', grip: 48, stand: [-1.5, 1.45], low: 0.35, back: 1, open: 0.30, heights: [2.2, 5.0], keys: (h) => [
    key(-0.48, [-0.60, Math.max(3.7, Math.min(4.8, h)), 1.30], [-0.42, 0.88, 0.10], -28, null),
    key(-0.22, [-1.40, h - 0.10, 0.88], [-0.80, 0.52 - Math.max(0, 3.8 - h) * 0.42, -0.06], -46, h > 4.4 ? [-1.25, 3.1, 0.5] : null),
    key(0, [-1.50, h, 1.45], [-0.82, 0.46 - Math.max(0, 3.8 - h) * 0.40, -0.12], -40, [-1.48, 3.1, -0.05]),
    key(0.20, [-1.25, h + 0.30, 2.02], [-0.72, 0.52 - Math.max(0, 3.8 - h) * 0.30, 0.34], -30, [-1.48, 3.1, 0.0], 0, { palm: [-0.20, -0.25, -0.95] }),
    key(0.50, [-0.55, Math.max(3.8, h), 1.90], [-0.35, 0.86, 0.36], -16, [-1.10, 3.4, 0.7])] },
  // back to the net, between the legs. away: the player turns their back on the shot, so "forward" in these keys is toward their own back screen.
  // spin: when they turn, in seconds from the hit: starts, back to the net, starts again, facing the net. stance: half the way from foot to foot while they hit, in feet. hips: how high. bow: how far the trunk leans over
  'turning-tweener': { stroke: 'tweener', kind: 'under', grip: 20, stand: [-0.22, 0.12], low: 0, open: 0.80, away: 1, spin: [-1.10, -0.42, 0.14, 0.86], stance: 1.75, hips: 2.45, bow: 0.50, heights: [0.7, 1.1], keys: (h) => [
    key(-0.72, [1.15, 3.9, 1.00], [0.25, 0.92, 0.25], 14, null),
    key(-0.34, [2.35, 4.25, 0.80], [0.86, 0.42, 0.28], 22, [-1.25, 3.0, 0.75], 0, { palm: [0.10, -0.20, 0.97] }),
    key(-0.13, [0.50, 1.85, 1.50], [-0.10, -0.95, 0.30], 14, [-0.92, 1.85, 0.92], -8, { palm: [0.70, 0.05, -0.70] }),
    key(0, [-0.22, h, 0.12], [-0.20, -0.97, -0.12], 6, [-0.90, 1.80, 0.92], -8),
    key(0.10, [-0.10, 1.25, -0.50], [0.05, -0.42, -0.90], 0, [-0.90, 1.80, 0.92], -10, { palm: [0.05, 0.88, -0.42] }),
    key(0.30, [0.00, 1.05, 0.20], [0.00, -0.99, -0.05], 0, [-1.35, 2.70, 0.45], -4, { palm: [0.10, 0.15, -0.98] })] },
  tap: { stroke: 'tap', kind: 'over', grip: 35, stand: [0.5, 1.75], low: 0, keys: (h) => [
    key(-0.45, [0.6, h - 0.9, 1.2], [0.0, 0.6, 0.75], 4, [-0.9, 2.8, 0.4], 0, { elbow: [0.2, -0.9, 0.3] }),
    key(0, [0.5, h, 1.75], [-0.05, 0.8, 0.55], 0, [-0.9, 2.8, 0.4], 0, { elbow: [0.2, -0.7, 0.6] }),
    key(0.4, [0.6, h - 0.9, 1.2], [0.0, 0.6, 0.75], 4, [-0.9, 2.8, 0.4], 0, { elbow: [0.2, -0.9, 0.3] })] },
};
export const SWINGS = S;
export const STROKES = ['serve', 'overhead', 'forehand', 'backhand', 'forehand-lob', 'backhand-lob', 'forehand-volley', 'backhand-volley', 'cutter', 'roller', 'forehand-dropshot', 'backhand-dropshot', 'forehand-dink', 'backhand-dink', 'tweener'];
export const swingsFor = (stroke) => Object.keys(S).filter(id => S[id].stroke === stroke);
const USUAL = Object.fromEntries(STROKES.map(k => [k, swingsFor(k)[0]])), fits = (d, h) => !d.heights || h === undefined || (h >= d.heights[0] - 0.05 && h <= d.heights[1] + 0.05); // the first of each stroke above is the usual one
// the swing a player makes for a stroke. h: how high the ball is. picks: that player's own list, stroke by stroke, instead of the court players' in picks.js
export function swingOf(stroke, h, picks = PICKS.court) { if (stroke === 'tap') return S.tap; if (!USUAL[stroke]) stroke = /back/.test(stroke) ? 'backhand' : 'forehand'; const d = S[picks?.[stroke]]; return d && d.stroke === stroke && fits(d, h) ? d : S[USUAL[stroke]]; }
// where a player's feet belong for a shot met at `at`, heading along unit vector f = [fx, fz]. A high ball is met closer to the body
// how far the ball is from the feet in a swing as drawn, [out, forward]: a high ball is met closer in
export const drawnFrom = (d, h) => { const c = 1 - Math.min(0.6, Math.max(0, d.kind === 'over' ? (h - 7.2) * 0.6 : (h - 4.6) * 0.35)); return d.stand.map(v => v * c); };
export function standFor(name, at, f, hand = 'right', picks = undefined) { const d0 = swingOf(name, at[1], picks), [r, d] = drawnFrom(d0, at[1]), k = hand === 'left' ? -r : r; if (d0.away) f = [-f[0], -f[1]]; return [at[0] - (-f[1] * k + f[0] * d), at[2] - (f[0] * k + f[1] * d)]; }

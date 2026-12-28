// The swings. Each is a short list of keys around the moment of contact (time 0). Between them the arm itself is worked out in arm.js,
// joint by joint, so a key says where the paddle should be and the body finds a way there that a real arm has.
// t     seconds from contact
// p     middle of the paddle face from the player's spot on the deck: [out to the paddle side, up, forward] in feet
// a     which way the paddle points, grip to tip, in the same frame
// turn  shoulder turn in degrees, plus is to the paddle side.  tip  paddle shoulder higher (plus) or lower, in degrees
// free  the free hand, or nothing for a hand on the paddle's throat
// palm  which way the palm side of the face looks, where it matters (at contact the ball decides).  elbow  which way the upper arm points, seen from the chest
// grip  where the hand sits round the handle, in degrees: 0 palm behind the face, 45 continental, 90 palm on top
// The frame faces along the shot. Left-handers use the same keys mirrored.
// stand is where the feet are from the ball at contact: the ball is this far [out, forward] of the player.
// The shapes follow common coaching for the paddle game: turn the shoulders early, keep the paddle in front of the back shoulder, swing short,
// meet the ball in front, and finish toward the target. Nothing here is measured from a player.
const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k)), up = (h, d) => h + d * lerp(1, -0.7, (h - 3.8) / 2.2); // the finish rises from a low ball and comes down over a high one
const tip = (h, [x, y, z]) => { const k = lerp(0, 1, (h - 3.0) / 1.8); return [x * (1 - 0.35 * k), y + (0.72 - y) * k, z]; }; // the paddle hangs level or below for a low ball and stands up for a high one
const key = (t, p, a, turn, free, tip = 0, more = {}) => ({ t, p, a, turn, free, tip, ...more });
const DROP = [92, 46, 42, 114, 48, -60, 4]; // the arm as the paddle drops behind the shoulder, joint by joint in degrees
const S = {
  serve: { kind: 'over', grip: 35, stand: [0.62, 1.35], low: 0, keys: (h) => [
    key(-1.05, [0.95, 3.6, 1.00], [0.10, 0.60, 0.80], 34, [0.00, 3.7, 1.5]),
    key(-0.62, [1.05, 4.6, -0.70], [0.30, 0.92, -0.20], 64, [-0.1, 6.0, 1.5], -12, { elbow: [0.85, -0.45, -0.25] }),
    key(-0.30, [0.62, 6.10, -0.98], [0.00, 0.94, -0.25], 70, [-0.1, 6.1, 1.4], -16, { elbow: [0.95, -0.08, -0.28] }),
    key(-0.11, [1.05, 5.2, -1.15], [0.20, -0.25, -0.95], 44, [-0.50, 4.8, 1.4], 4, { elbow: [0.84, 0.45, 0.28], like: DROP }),
    key(0, [0.62, h, 1.35], [0.12, 0.94, 0.32], 12, [-0.55, 3.9, 1.2], 22),
    key(0.12, [0.30, 5.2, 2.40], [0.00, 0.05, 1], -8, [-0.6, 3.6, 1.1], 8, { palm: [-0.55, -0.80, 0.10], elbow: [0.30, 0.10, 0.95] }),
    key(0.38, [-0.45, 3.0, 1.9], [-0.35, -0.55, 0.75], -26, [-0.6, 3.5, 1.0], 0, { palm: [-0.85, -0.20, -0.50], elbow: [0.00, -0.70, 0.72] })] },
  overhead: { kind: 'over', grip: 35, stand: [0.6, 1.0], low: 0, keys: (h) => [
    key(-0.80, [0.92, 5.1, -0.45], [0.10, 0.95, -0.10], 60, [-0.45, 5.4, 1.6], -8, { elbow: [0.90, -0.40, -0.18] }),
    key(-0.42, [0.62, 6.15, -0.95], [0.00, 0.96, -0.15], 70, [-0.25, 6.1, 1.4], -12, { elbow: [0.95, -0.12, -0.28] }),
    key(-0.13, [1.00, 5.3, -1.10], [0.20, -0.10, -0.95], 48, [-0.50, 5.0, 1.4], 2, { elbow: [0.86, 0.38, 0.28], like: DROP }),
    key(0, [0.6, h, 1.0], [0.12, 0.94, 0.30], 12, [-0.55, 4.0, 1.2], lerp(4, 22, (h - 5.6) / 1.8)),
    key(0.12, [0.40, Math.min(h - 0.5, 5.4), 2.25], [0.05, 0.10, 1], -6, [-0.6, 3.7, 1.1], 6, { palm: [-0.45, -0.88, 0.10], elbow: [0.35, lerp(-0.4, 0.05, (h - 5.6) / 1.4), 0.92] }),
    key(0.34, [-0.10, 3.6, 2.05], [-0.30, -0.10, 0.94], -20, [-0.5, 3.6, 1.1], 0, { palm: [-0.80, -0.55, -0.25], elbow: [0.08, -0.72, 0.70] })] },
  forehand: { kind: 'fore', grip: -5, stand: [2.0, 1.1], low: 0.25, keys: (h) => [
    key(-0.62, [1.25, 4.1, 0.75], [0.35, 0.90, 0.10], 44, null),
    key(-0.34, [1.95, lerp(3.5, 5.3, (h - 3) / 2.6), -0.65], [0.60, 0.50, -0.62], 72, [-0.35, 3.9, 1.7], 0, { elbow: [0.48, -0.80, -0.36] }),
    key(-0.13, [2.15, h - 0.40, -0.40], tip(h, [0.82, -0.20, -0.52]), 54, [-0.55, 3.8, 1.7], 0, { palm: [0.40, -0.25, 0.87] }),
    key(0, [2.0, h, 1.1], tip(h, [0.96, -0.18, 0.12]), 16, [-0.75, 3.7, 1.4]),
    key(0.13, [1.25, up(h, 0.75), 2.35], [0.60, 0.30, 0.74], -4, [-0.85, 3.6, 1.2], 0, { palm: [-0.75, -0.10, 0.64] }),
    key(0.36, [-0.10, lerp(4.6, 5.0, (h - 3) / 3), 1.95], [-0.45, 0.80, 0.30], -26, [-0.85, 3.5, 1.0], 0, { palm: [-0.45, -0.35, -0.80] })] },
  'forehand-lob': { kind: 'fore', grip: 0, stand: [1.8, 0.9], low: 0.5, keys: (h) => [
    key(-0.70, [1.25, 3.8, 0.75], [0.35, 0.90, 0.10], 46, null),
    key(-0.38, [1.90, lerp(2.8, 5.1, (h - 3) / 2.6), -0.65], [0.70, 0.20, -0.68], 70, [-0.35, 3.7, 1.7], 0, { elbow: [0.45, -0.84, -0.30] }),
    key(-0.15, [1.95, h - 0.65, -0.20], tip(h, [0.86, -0.38, -0.35]), 48, [-0.55, 3.6, 1.6], 0, { palm: [0.30, 0.10, 0.92] }),
    key(0, [1.8, h, 0.9], tip(h, [0.92, -0.32, 0.14]), 22, [-0.75, 3.5, 1.4]),
    key(0.17, [1.35, up(h, 1.6), 1.85], [0.70, 0.35, 0.60], 6, [-0.85, 3.5, 1.2], 0, { palm: [-0.45, 0.35, 0.80] }),
    key(0.44, [0.55, Math.max(5.4, Math.min(6.2, h + 1.6)), 1.75], [0.05, 0.96, 0.25], -10, [-0.85, 3.5, 1.1], 0, { palm: [-0.70, 0.00, 0.60] })] },
  'backhand-lob': { kind: 'back', grip: 52, stand: [-1.75, 0.65], low: 0.55, back: 1, keys: (h) => [
    key(-0.70, [-0.75, 3.8, 0.95], [-0.50, 0.85, 0.05], -48, h > 5 ? [-1.2, 2.9, 1.1] : null),
    key(-0.38, [-1.55, lerp(2.9, 5.1, (h - 3) / 2.6), -0.25], [-0.80, 0.35, -0.45], -78, h > 5 ? [-1.8, 2.7, 0.1] : null),
    key(-0.15, [-1.85, h - 0.55, -0.15], tip(h, [-0.90, -0.28, -0.30]), -64, h > 5 ? [-1.6, 2.8, -0.2] : [-1.35, 3.2, -0.3]),
    key(0, [-1.75, h, 0.65], tip(h, [-0.93, -0.32, 0.10]), -44, [-1.55, 3.2, -0.7]),
    key(0.17, [-1.00, up(h, 1.6), 1.75], [-0.70, 0.40, 0.55], -24, [-1.60, 3.2, -0.6], 0, { palm: [-0.45, -0.35, -0.75] }),
    key(0.44, [0.10, Math.max(5.3, Math.min(6.2, h + 1.6)), 1.75], [-0.05, 0.96, 0.25], -4, [-1.10, 3.3, 0.7], 0, { palm: [-0.80, 0.00, -0.55] })] },
  backhand: { kind: 'back', grip: 55, stand: [-1.8, 1.1], low: 0.25, back: 1, keys: (h) => [
    key(-0.62, [-0.75, 3.9, 0.95], [-0.50, 0.85, 0.05], -48, h > 5 ? [-1.1, 2.9, 1.3] : null),
    key(-0.34, [-1.55, lerp(3.4, 5.2, (h - 3) / 2.6), -0.25], [-0.75, 0.48, -0.45], -80, h > 5 ? [-1.8, 2.7, 0.1] : null),
    key(-0.13, [-1.90, h - 0.25, -0.10], tip(h, [-0.90, -0.08, -0.38]), -64, h > 5 ? [-1.6, 2.8, -0.2] : [-1.35, 3.3, -0.3]),
    key(0, [-1.8, h, 1.1], tip(h, [-0.95, -0.16, 0.16]), -38, [-1.60, 3.3, -0.8]),
    key(0.15, [-0.80, up(h, 0.7), 2.25], [-0.55, 0.20, 0.80], -18, [-1.70, 3.3, -0.7], 0, { palm: [-0.80, 0.00, -0.58] }),
    key(0.38, [0.75, lerp(4.4, 4.9, (h - 3) / 3), 2.05], [0.35, 0.75, 0.50], 6, [-1.30, 3.4, 0.4], 0, { palm: [-0.90, 0.35, 0.20] })] },
  'forehand-volley': { kind: 'fore', grip: 5, stand: [1.55, 1.5], low: 0.2, keys: (h) => [
    key(-0.42, [0.90, Math.max(3.9, Math.min(5.1, h - 0.1)), 1.35], [0.20, 0.95, 0.15], 24, [-0.35, 3.8, 1.6]),
    key(-0.17, [1.50, h + lerp(0.35, -0.1, (h - 4) / 1.6), 0.80], [0.40, 0.90, -0.10], 32, [-0.45, 3.8, 1.6], 0, { palm: [0.15, 0.10, 0.95], elbow: [0.40, -0.85, 0.30] }),
    key(0, [1.55, h, 1.5], [0.52, 0.84 - Math.max(0, 3.4 - h) * 0.5, 0.16], 14, [-0.60, 3.7, 1.5], 0, { elbow: [0.38, -0.74, 0.55] }),
    key(0.13, [1.25, h - 0.20, 2.10], [0.46, 0.82 - Math.max(0, 3.4 - h) * 0.3, 0.34], 6, [-0.70, 3.7, 1.4], 0, { palm: [-0.30, 0.10, 0.90], elbow: [0.32, -0.70, 0.64] }),
    key(0.34, [0.60, Math.max(3.7, h - 0.5), 1.95], [0.10, 0.88, 0.42], 4, [-0.55, 3.6, 1.4])] },
  'backhand-volley': { kind: 'back', grip: 45, stand: [-1.45, 1.5], low: 0.2, back: 1, keys: (h) => [
    key(-0.42, [-0.55, Math.max(3.9, Math.min(5.1, h - 0.1)), 1.35], [-0.40, 0.90, 0.10], -26, null),
    key(-0.17, [-1.25, h + lerp(0.45, -0.2, (h - 4) / 1.6), 0.80], [-0.70, 0.68, -0.05], -48, h > 5 ? [-1.2, 3.8, 0.4] : null),
    key(0, [-1.45, h, 1.5], [-0.80, 0.52 - Math.max(0, 3.8 - h) * 0.42, 0.2], -42, [-1.45, lerp(3.4, 2.9, (h - 4) / 1.5), -0.2]),
    key(0.14, [-1.20, h - 0.15, 2.05], [-0.70, 0.52 - Math.max(0, 3.8 - h) * 0.25, 0.40], -30, [-1.45, lerp(3.4, 2.9, (h - 4) / 1.5), -0.1], 0, { palm: [-0.45, -0.30, -0.82] }),
    key(0.36, [-0.30, Math.max(3.7, h - 0.4), 1.95], [-0.25, 0.88, 0.40], -10, [-1.10, 3.5, 0.7])] },
  tap: { kind: 'over', grip: 35, stand: [0.5, 1.75], low: 0, keys: (h) => [
    key(-0.45, [0.6, h - 0.9, 1.2], [0.0, 0.6, 0.75], 4, [-0.9, 2.8, 0.4], 0, { elbow: [0.2, -0.9, 0.3] }),
    key(0, [0.5, h, 1.75], [-0.05, 0.8, 0.55], 0, [-0.9, 2.8, 0.4], 0, { elbow: [0.2, -0.7, 0.6] }),
    key(0.4, [0.6, h - 0.9, 1.2], [0.0, 0.6, 0.75], 4, [-0.9, 2.8, 0.4], 0, { elbow: [0.2, -0.9, 0.3] })] },
};
export const STROKES = S;
export const strokeOf = (name) => S[name] || S[/back/.test(name) ? 'backhand' : 'forehand'];
// where a player's feet belong for a shot met at `at`, heading along unit vector f = [fx, fz]. A high ball is met closer to the body
export function standFor(name, at, f, hand = 'right') { const S0 = strokeOf(name), hi = S0 === S.serve || S0 === S.overhead ? (at[1] - 7.2) * 0.6 : (at[1] - 4.6) * 0.35, c = 1 - Math.min(0.6, Math.max(0, hi)), [r, d] = S0.stand.map(v => v * c), k = hand === 'left' ? -r : r; return [at[0] - (-f[1] * k + f[0] * d), at[2] - (f[0] * k + f[1] * d)]; }

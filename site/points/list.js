// The points that can be watched. Add a file next to this one and list it here. The clubs shuffle through all of them.
import twoWires from './two-wires.js';
import overTheTop from './over-the-top.js';
import thereAndBack from './there-and-back.js';
import fourAtTheNet from './four-at-the-net.js';
import everyCorner from './every-corner.js';
import paddleClip from './paddle-clip.js';
import charitiesClip from './charities-clip.js';
import lowSun from './low-sun.js';
import softHands from './soft-hands.js';
import betweenTheLegs from './between-the-legs.js';
import cornerToCorner from './corner-to-corner.js';
import shortAndDeep from './short-and-deep.js';
export const POINTS = [
  { id: 'two-wires', point: twoWires }, { id: 'over-the-top', point: overTheTop }, { id: 'there-and-back', point: thereAndBack },
  { id: 'four-at-the-net', point: fourAtTheNet }, { id: 'every-corner', point: everyCorner },
  { id: 'low-sun', point: lowSun }, { id: 'soft-hands', point: softHands }, { id: 'between-the-legs', point: betweenTheLegs },
  { id: 'corner-to-corner', point: cornerToCorner }, { id: 'short-and-deep', point: shortAndDeep },
  { id: 'paddle-clip', point: paddleClip }, { id: 'charities-clip', point: charitiesClip }];

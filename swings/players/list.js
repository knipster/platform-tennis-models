import { LOOKS } from '../../site/js/play/looks.js';
// The players on the test page. To add one of our own, write its look in site/js/play/looks.js. For any other, give it a folder with a player.js like the two here, add it to this list, and give it a set of
// picks in site/js/play/picks.js. See swings/README.md.
export const PLAYERS = [() => import('./court-player/player.js'), () => import('./test-player/player.js'),
  ...Object.keys(LOOKS).map(id => () => import('./our-players/player.js').then(m => m.player(id)))];

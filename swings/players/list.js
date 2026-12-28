// The players on the test page. To add one, give it a folder with a player.js like the two here, add it to this list, and give it a set of
// picks in site/js/play/picks.js. See swings/README.md.
export const PLAYERS = [() => import('./court-player/player.js'), () => import('./test-player/player.js')];

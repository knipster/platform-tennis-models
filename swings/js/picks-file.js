// Writes site/js/play/picks.js, word for word as it stands in the repo when nothing has been changed (tools/pairtest.mjs checks that).
import { STROKES } from '../../site/js/play/strokes.js'; import { SIGNATURE } from '../../site/js/play/picks.js';
const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]+/g, ' ')}'`, WHO = { court: 'the players on the courts', grant: 'our own players, from looks.js' };
export const fileText = (names, picks) => `// Which swing each player makes for each stroke, and what every swing is called. This is the one file to edit, and the swing test page
// (swings/index.html) writes it for you: pick swings there, press Copy, and paste the result over this whole file.
// The swings themselves are in strokes.js, under the names on the left of NAMES.
export const NAMES = {
${Object.entries(names).map(([k, v]) => `  ${q(k)}: ${q(v)},`).join('\n')}
};
// Shots that belong to a few players. The swing test page lets anyone try them, but in a point only these players should make them.
export const SIGNATURE = { ${Object.entries(SIGNATURE).map(([k, v]) => `${q(k)}: [${v.map(q).join(', ')}]`).join(', ')} };
export const PICKS = {
${Object.entries(picks).map(([who, p]) => `${WHO[who] ? `  // ${WHO[who]}\n` : ''}  ${/^\w+$/.test(who) ? who : q(who)}: {\n${STROKES.map(k => `    ${q(k)}: ${q(p[k])},`).join('\n')}\n  },`).join('\n')}
};
`;

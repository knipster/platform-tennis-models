// Which swing each player makes for each stroke, and what every swing is called. This is the one file to edit, and the swing test page
// (swings/index.html) writes it for you: pick swings there, press Copy, and paste the result over this whole file.
// The swings themselves are in strokes.js, under the names on the left of NAMES.
export const NAMES = {
  'compact-serve': 'Compact serve',
  'steady-overhead': 'Steady overhead',
  'high-reach-overhead': 'High-reach overhead',
  'compact-forehand': 'Compact forehand',
  'full-swing-forehand': 'Full-swing forehand',
  'one-handed-backhand': 'One-handed backhand',
  'two-handed-backhand': 'Two-handed backhand',
  'lifted-forehand-lob': 'Lifted forehand lob',
  'lifted-backhand-lob': 'Lifted backhand lob',
  'deep-knee-lob': 'Deep-knee lob',
  'punch-volley': 'Punch volley',
  'step-in-volley': 'Step-in volley',
  'punch-backhand-volley': 'Punch backhand volley',
  'step-across-volley': 'Step-across volley',
};
export const PICKS = {
  // the players on the courts
  court: {
    'serve': 'compact-serve',
    'overhead': 'steady-overhead',
    'forehand': 'compact-forehand',
    'backhand': 'one-handed-backhand',
    'forehand-lob': 'lifted-forehand-lob',
    'backhand-lob': 'lifted-backhand-lob',
    'forehand-volley': 'punch-volley',
    'backhand-volley': 'punch-backhand-volley',
  },
  // the test player, who is only on the test page
  'test-player': {
    'serve': 'compact-serve',
    'overhead': 'high-reach-overhead',
    'forehand': 'full-swing-forehand',
    'backhand': 'two-handed-backhand',
    'forehand-lob': 'lifted-forehand-lob',
    'backhand-lob': 'deep-knee-lob',
    'forehand-volley': 'step-in-volley',
    'backhand-volley': 'step-across-volley',
  },
};

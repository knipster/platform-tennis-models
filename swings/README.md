# Swing test page

One page for looking at every swing on every player, and for choosing who uses which. It isn't part of the published site.

Open it from the top folder of the repo:

```
npx serve .
```

and go to `/swings/`.

- **Player** picks who swings. **Stroke** picks the shot, and the row under it holds the named swings for that shot.
- Choosing a swing plays it and makes it that player's pick for that stroke. A swing that a player can't make says so and isn't played.
- Picks and names stay in your browser. **Picks** opens the text to copy over `site/js/play/picks.js`, which is what the players on the courts read.

## Where things are

- `site/js/play/strokes.js` holds the swings, each a short list of keys. A swing drawn for one player is written so that anyone can use it.
- `site/js/play/picks.js` holds the names and the picks.
- `players/` has a folder for each player, and `players/list.js` says which are on the page.
- `results.js` lists the pairings that don't fit. `node tools/pairtest.mjs --write` works it out again.

## To add a swing

Write it in `strokes.js` under a new name, with the stroke it is for, and give that name some words in `picks.js`. If it is only meant for some balls, give it `heights`: a player who picked it falls back to the usual swing for any other ball. Then run `node tools/swingtest.mjs the-new-name` and `node tools/pairtest.mjs --write`.

## To add a player

Give it a folder in `players/` with a `player.js` that exports `id`, `name`, `extras`, `first` and `load()`, as the two there do, then add it to `players/list.js` and give it picks in `picks.js`. The test player's `fit.js` shows how a player with arms of another length borrows the shared swings.

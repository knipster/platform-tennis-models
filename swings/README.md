# Swing test page

One page for looking at every swing on every player, for choosing who uses which, and for changing what our own players look like. It isn't part of the published site.

Open it from the top folder of the repo:

```
npx serve .
```

and go to `/swings/`.

- **Player** picks who swings. **Stroke** picks the shot, and the row under it holds the named swings for that shot.
- Choosing a swing plays it and makes it that player's pick for that stroke. A swing that a player can't make says so and isn't played.
- **On the court**, among the views, puts the player where the stroke belongs on a court and shows the whole flight: over the net, a ring where it lands, and on to the second bounce.
- **Everyone** stands all the players side by side, or has each of them make their own pick for a stroke.
- **Looks** changes one of our own players: height, build, face, hair, headwear, clothes, shoes, paddle, and extras such as earrings, sunglasses, a necklace or a watch. **Copy looks** gives the text to put over `site/js/play/looks.js`.
- Picks and names stay in your browser. **Picks** opens the text to copy over `site/js/play/picks.js`, which is what the players on the courts read.

## Where things are

- `site/js/play/strokes.js` holds the swings, each a short list of keys. A swing drawn for one player is written so that anyone can use it.
- `site/js/play/picks.js` holds the names and the picks.
- `site/js/play/looks.js` holds what each of our own players looks like, every setting in one file. `site/js/play/player.js` draws them, and `site/js/play/body/` makes the body, clothes, hair and paddle from the settings. `stand.js` has two ways to stand about: hands on hips, and a hand up.
- `js/setup.js` holds the ball each stroke is tried with, where on the court it is hit and where it goes. `js/spin.js` works out the flight of a ball that is turning, and `js/courtview.js` draws the court.
- `players/` has a folder for each player, and `players/list.js` says which are on the page.
- `results.js` lists the pairings that don't fit. `node tools/pairtest.mjs --write` works it out again.

## To add a swing

Write it in `strokes.js` under a new name, with the stroke it is for, and give that name some words in `picks.js`. If it is only meant for some balls, give it `heights`: a player who picked it falls back to the usual swing for any other ball. A shot with a flight of its own, such as a cutter, also gets a line in `SHOTS` in `js/setup.js`. Then run `node tools/swingtest.mjs the-new-name`, `node tools/looktest.mjs` and `node tools/pairtest.mjs --write`.

## To add a player

Copy one of the looks in `looks.js` under a new name and give it picks in `picks.js`. It is on the page the next time you open it. Then run `node tools/looktest.mjs the-new-name`, which tries every swing on it.

For a player drawn some other way, give it a folder in `players/` with a `player.js` that exports `id`, `name`, `extras`, `first` and `load()`, as `court-player` does, then add it to `players/list.js` and give it picks in `picks.js`.

## To add something to wear

Small things go in `site/js/play/body/accessories.js`, one function each. Give its words a row in `body/choices.js`, its settings a row in the panel's list (`js/looks-panel.js`) and in the notes and order at the top of `js/looks-file.js`, and every look in `looks.js` a value for it.

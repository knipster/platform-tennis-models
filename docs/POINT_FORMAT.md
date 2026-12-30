# The point format

One point of platform tennis as plain JSON: where four players were, and when and where the ball was struck, bounced or came off a screen. The site works out everything else, so the same player shows a point written by hand and a point measured from video.

`site/points/two-wires.js` is a complete example. The file is the JSON below with `export default` in front, so the page can load it like any other script.

## Ruler and clock

- Feet and seconds. The origin is the middle of the net, on the deck surface.
- `x` runs across the court, `y` is height above the deck, `z` runs along the court.
- The `near` end is `z > 0`. A near player faces `-z`, with `+x` on the right.
- Baselines are at `z = ±22`, sidelines at `x = ±10`, service lines at `z = ±12`. The screens stand at `x = ±15` and `z = ±30`.

## Fields

```json
{
  "format": "platform-tennis-point",
  "version": 1,
  "title": "Two off the wires",
  "source": "where the point came from",
  "length": 19.1,
  "players": [
    { "id": "A", "end": "near", "hand": "right", "height": 5.6, "kit": "navy1",
      "track": [[0, 2.5, 22.9], [1.7, 2.5, 22.9]] }
  ],
  "ball": [
    { "t": 1.3,  "type": "toss",   "by": "A", "at": [2.9, 4.3, 21.6] },
    { "t": 2.28, "type": "hit",    "by": "A", "stroke": "serve", "at": [3.1, 7.2, 21.4], "note": "Serve to the deuce court" },
    { "t": 2.86, "type": "bounce", "at": [-5.6, 0.104, -10] }
  ],
  "gestures": [{ "t": 17.7, "type": "tap", "by": ["C", "D"], "at": [1.25, 4.6, -9] }]
}
```

**players**: four of them for doubles.

- `track` is a list of `[t, x, z]`: the spot on the deck between the feet. Any spacing works. Two keys at the same spot mean the player stands still.
- `hand` is `right` or `left`, `height` is in feet, and `kit` says which of a court's four people takes the part (`KITS` in `site/js/play/kits.js`): `navy1` and `navy2` are partners, and so are `red1` and `red2`. Who those four are, and how tall, is drawn when a club opens (`crew.js`), so any of the players in `looks.js` can end up in any part. `height` is used only by tools that play a point without them.
- `rest` (optional) is the way to face after the point, in degrees.

**ball**: every event that changes the ball's flight, in time order.

| type | meaning | also needs |
|---|---|---|
| `toss` | leaves the server's hand | `by` |
| `hit` | meets a paddle | `by`, `stroke` |
| `bounce` | lands on the deck (`y` is the ball's radius, 0.104) | |
| `screen` | meets the side or back wire | |
| `net` | clips the net cord | |
| `dead` | the point is over | |
| `air` | in flight when the film starts or ends | only as the first or last event |

- `stroke` is one of `serve`, `overhead`, `forehand`, `forehand-lob`, `forehand-volley`, `backhand`, `backhand-lob`, `backhand-volley`, `cutter`, `roller`, `forehand-dropshot`, `backhand-dropshot`, `forehand-dink`, `backhand-dink`, `tweener`. Dinks belong to the team at the net, which no tool enforces. A `tweener` belongs to the players named under `SIGNATURE` in `site/js/play/picks.js`: one of them is on every court, and `crew.js` gives them that part.
- `note` (optional) is the line shown under the picture.

**filmed** (optional): `{ "name", "at": [x, y, z], "to": [x, y, z], "fov" }`, the place a point was filmed from. The page adds it to the cameras, so the replay can be held up against the film. For film that cuts between cameras, add `"cuts": [{ "t", "at", "to", "fov" }]`, one for each stretch with the time it starts, and the view changes camera when the film did.

**gestures** (optional): `tap`, when two partners touch paddles.

## What is worked out

- **Ball flight.** Between two events the ball is under gravity and air drag only. Two places and two times fix one path, so a lob's height comes from how long it was in the air. Spin is left out, so a point whose shots spin has to have it in its bounces, as `tools/compose-shots.mjs` does.
- **Bodies.** Turning, footwork, the split step, the swing and the free hand come from the track and the strokes. The paddle meets the ball exactly at each `hit`.

This is why a point from video needs only hits, bounces, screens and player positions. The exact swing and stance on screen are drawn, not measured.

## Add a point

Put the file in `site/points/` and list it in `site/points/list.js`. The page offers every listed point in its drop-downs, the clubs shuffle through all of them, and `#point-<id>` opens one directly.

## Check a point

`node tools/pointcheck.mjs points/two-wires.js` tests the serve against the APTA rules, then that every shot clears the net and lands in, that no planted foot slides and that every paddle reaches its ball. Real points can fail the landing checks for good reasons, such as a shot that went out.

`tools/compose-shots.mjs` wrote `soft-hands.js`, `between-the-legs.js`, `corner-to-corner.js` and `short-and-deep.js`, with spin. `tools/compose.mjs` wrote the example. It plays a ball forward through bounces off the deck and the wire. How lively the deck and wire are is an estimate there (74% and 62% of the speed kept, straight on), not a measurement.

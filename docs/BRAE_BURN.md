# Brae Burn

`#braeburn` is Brae Burn Country Club in West Newton, MA, in summer: five paddle courts round a warming hut, the shed by the steps, the stream and footbridge, the parking, the pool and its house, and the golf holes on both sides. It was made in December 2026. The project isn't connected with the club, and no satellite picture or photo is in this repo: they were used to measure from and to look at. The club's logo and the sponsor banners in the pictures are left out.

## How it was measured

Four slanted satellite views of the same place were solved together from the painted lines of the five courts, which are known to be 44 x 20 ft. The crossings of the lines then fell about 1.2 pixels from where they should be, as a root mean square (1.0 to 1.8 in each view). A point seen in two or more of the views gives its place and its height.

In `site/js/braeburn.js` x runs across the row of three courts and z along them, in feet, from the net of the middle one. +z points to the parking (about 285 degrees on the compass), +x to the woods (about 195).

| Measured, to about a foot | Measured roughly, to a few feet | Read from pictures | Guessed |
|---|---|---|---|
| Place of each of the five courts, and that one stands crosswise | Height of the parking, the lawn and the pool deck | Blue courts, green surrounds and green decking, black frames, brown snowboards | The numbers of all five courts |
| Four courts are level with each other, and the one nearest the pool is 4 ft lower | Pool house: its outline, eaves and ridge | Front and right side of the hut, its door, windows and grey shingles | Doors on the net line, and which sides have them |
| Outline of the decks | The larger trees, the stream and the pond | Inside of the hut: benches, beadboard, wood trim, sloped ceiling, dark counters | Steps from the upper decks down to the lower court |
| Outline, eaves and ridge of the hut | Fairways, greens and bunkers | The shed, its door and the steps with white rails | Back and left walls of the hut, and where its fireplace stands |
| Place and size of the shed | Lawn chairs and umbrellas by the pool | Fire table, black chairs, cafe tables, planters, dark windscreen | The footbridge's rails, and the kind of the smaller trees |

**Five paddle courts.** The satellite views show pickleball lines on some of the courts, and the club's [amenities page](https://www.braeburngolf.com/club-amenities) speaks of two seasonal pickleball courts beside its five paddle courts. All five are drawn here for platform tennis, with its lines alone.

**Old and new pictures.** The older pictures show red-brown decking and green courts. The newer picture and the satellite views show green decking and blue courts, so those colors are used. The hut and the shed follow the older pictures.

**The numbers.** No public source with the club's own court numbers turned up. Here the row by the parking is counted from the hut's side:

| Court | Where |
|---|---|
| 1 | Row by the parking, beside the shed and in front of the hut |
| 2 | Middle of the row |
| 3 | End of the row by the pool, 4 ft lower |
| 4 | By the woods, across the deck from court 1 |
| 5 | Behind the hut, set crosswise |

A court's number is its place in `COURTS`, so changing the order there renumbers them.

The court itself is the same regulation court as everywhere else in the project. The neighbors' houses are left out.

## Changing it

- Courts, decks, rails, stream, paths, parking, woods and golf holes are the lists at the top of `site/js/braeburn.js`. Heights are the `SPOTS` list: `[x, z, height]`, where 3.5 is the level of the upper courts.
- `turn: true` in `COURTS` sets a court crosswise, and `rise` lifts or lowers it, in feet.
- `node tools/walktest.mjs` walks from the parking over the footbridge, through the hut and onto all five courts.

# Fox Chapel

`#foxchapel` is Fox Chapel Racquet Club in Pittsburgh, PA, at the end of winter and in a Nationals setup: its own five paddle courts, the hut and the viewing platform on the hill, the parking, the pool, the clubhouse and nine tennis courts, with three temporary paddle courts and tents on and beside the two tennis courts by the terrace, and spectators on the hill next to them. It was made in December 2026.

**The temporary facilities are an unofficial guess.** They are not the organizers' plan, and the line under the title says so. The project isn't connected with the club or the APTA. No satellite picture, photo or diagram is in this repo: they were used to measure from and to look at. The club's logo is left out.

## How it was measured

Three satellite views, one straight down and two slanted, were solved together from the painted lines of the five paddle courts (44 x 20 ft) and the nine tennis courts (78 x 36 ft). The crossings of the lines then fell about 0.9 pixels from where they should be, as a root mean square (0.9 to 1.0 in each view). A point seen in two or more of the views gives its place and its height.

In `site/js/foxchapel.js` x runs across the tennis courts and z along them, in feet. The plan is written from the net of the tennis court beside the terrace, and the scene has its middle 170 ft west of that. +z points to Hunt Road (about 166 degrees on the compass), +x away from the pool (about 76). The height is 0 on the tennis courts.

| Measured, to about a foot | Measured roughly, to a few feet | Read from pictures | Guessed |
|---|---|---|---|
| Place, angle and height of the five paddle courts | Height of the lane, the parking and the pool | Blue courts, green surrounds, black frames, six lights a court | The numbers of all eight courts |
| Place of the nine tennis courts and outline of their fences | Outline, eaves and ridge of the hut | The hut's gable, siding, band of windows and patio behind clear curtains | Which sides the doors are on, and most of the steps |
| | The red-brown decking and the viewing platform | Wooden rails, bath house, snack hut, terrace, brick plaza and hedge | Inside of the hut, and its back |
| The end of the clubhouse that faces the tennis courts: its deck, stairs, posts, gable and roofs | Pool, playground, clubhouse roof, paths, lots and roads | Rows of parked cars, the clubhouse's siding and colors | The back and the far side of the clubhouse, the doors and windows behind the railings, and its tables |
| The timber steps from the brick path | The lawn round the clubhouse | | |
| | | | The hills and single trees, with the height and shape of the grassy hill beside the temporary courts |
| | | | **Everything temporary** but the deck beside the courts: places of the three courts, the tents, bar, tables and food trucks |

## The courts

Heights are above the tennis courts. The top courts stand 28 ft up. No public source with the club's own court numbers turned up, so the hill is counted from the parking up, and the temporary courts from the terrace.

| Court | Where | Deck height |
|---|---|---|
| 1 | Beside the parking | 18.4 ft |
| 2 | Next to court 1, by the viewing platform | 21 ft |
| 3 | Across the lane | 21.9 ft |
| 4 | Top of the hill, behind the hut | 28 ft |
| 5 | Top of the hill, across the deck from court 4 | 28 ft |
| 6, 7, 8 | Temporary, from the terrace outward | 3.5 ft |

A court's number is its place in `COURTS`, then in `TEMP`, so changing the order there renumbers them.

The mesh is off the tennis fence round the temporary courts, and only its frame stands, as the club does it for the spectators. You can step through the frame. The other tennis courts keep their mesh. In the code that is `mesh: false` in `chainLink()`.

## The deck beside the temporary courts

It was drawn from a photo taken while it was going up in December 2026: about 19 ft wide along the north ends of the three courts, of old court decking in green and purple panels, on lumber posts with plywood pads and braces, with a lumber rail and one flight of steps next to the corner of court 6. Black sheeting hangs from the courts to the ground. The photo shows only one side of that, no rail yet across the end by the steps, and nothing of the far side, so those are guesses, as are the benches. `eventDeck()` and `tarps()` build it.

## The bleachers

There are none to see: people stand on the hill south of the temporary courts instead. The bleachers are still in the code, in `bleachers()` and `STANDS`, behind a switch. Set `BLEACHERS` to `true` in `site/js/foxchapel.js` and they are back in place of the people on the hill, with their own view and their own steps in the walk test.

## The season

The Nationals are played in March: [March 17 to 20 in 2005](https://platformtennishalloffame.org/event/2005-national-championships/) at this club, and early March in later years. So the trees are bare, the lawns are still tan, the tennis nets are down and the pools are covered. There is no snow, to let the brick paths and the tennis courts show.

## The clubhouse

The end facing the tennis courts and the pool side were drawn from two photos taken from the brick path in the winter of 2026 to 2027. Both cameras were solved together with the corners of the roof, the deck and the posts, with the length of the roof from the satellite views as the scale. Points seen in both photos then fell within about 5 pixels of 2,576, most of them within 2. A check that was not put in: the railing came out 3 ft 6 in high. The photos themselves are not in this repo.

| Part | Size |
|---|---|
| Upper floor and deck | 11 ft over the concrete walk |
| Upper landing | 8 ft 2 in up, about 6 ft 8 in by 4 ft 7 in |
| Lower landing | 2 ft 6 in up, standing about 3 ft 7 in further out |
| Deck | 13 ft 6 in deep at the stairs, 16 ft 8 in further right, with the corner cut off where it meets the balcony |
| Balcony | 9 ft deep, nine pairs of posts 9 ft 7 in apart |
| Eaves and ridge | about 22 ft 4 in and 34 ft 6 in |

- From the deck a short flight comes down towards the courts to the upper landing, a long one goes right along the wall to the lower landing, and four steps lead to the walk.
- The small roof over the left part of the deck is green metal on a beam of natural wood. New lumber holds up the deck behind its two brown corner posts.
- The walk stands 5 ft over the brick path, so the timber steps up to it have nine risers, with a deeper brick one in the middle. The lawn rises to the left of the stairs, and is 5 ft 6 in over the walk at the corner of the house. How it goes on behind the house is a guess.
- The two big trees in front stand where the photos have them. Left out: a covered object under the deck, the lamp post, the string lights, the grasses and birches by the wall, and the wooden fence by the pool.
- At the other end, the back, only the satellite view helps: a deck round the corner with stairs down to the pool, a square place for a table, then a rounded edge along the wing with the green awnings and behind it.

Everything is in `clubhouse()`, on a ruler of its own: see `HOUSE`, `WALK` and `TIMBER`. `node tools/walktest.mjs foxchapelDeck,foxchapelWalk` walks up the timber steps and the stairs and along the whole deck, and then underneath it. For that a wall in `walk.js` can now start at some height, like a railing you walk under.

## Changing it

- Courts, lots, roads, paths, pools and hedges are the lists at the top of `site/js/foxchapel.js`. The lie of the land is `land(x, z)`, from a few profiles along x, with `RISE` for the lawn by the clubhouse.
- `championship()` builds everything temporary around the courts in `TEMP`. `BANK` is the hill to watch from, and `onTheHill()` puts the people on it.
- `yaw` in `COURTS` turns a court, in degrees.
- `node tools/walktest.mjs foxchapel,foxchapelHill` walks from the brick path onto the three temporary courts, up the hill beside them and through the tent, then up the hill to the other five and into the hut.

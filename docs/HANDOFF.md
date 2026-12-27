# Handoff

## The keyboard while exploring (2026-12-27)

- In explore mode (`mode === 'orbit'` in `main.js`) the arrow keys turn the view in place and W A S D move along it, with Shift for double speed. Walk, watching a point and the fly-by are as they were.
- `site/js/explore.js` holds the movement and no page code. `steer()` in `main.js` calls it once a frame, before `orbit.update()`. It always leaves the orbit's target straight ahead of the camera, so a drag right after a key does not jump.
- `LEVEL` is how low a drag may bring the camera. After looking up with the keys the limit is loosened to where the view is, and tightens again as the view comes down.
- You stay 5 ft over the ground or deck and within reach of the club (`far`, or past its furthest view). Buildings and screens do not stop you, as with the mouse.
- Lists, sliders and open menus keep their keys: see `taken()` in `main.js`. A new control that uses arrows or letters needs a line there.
- `tools/exploretest.mjs` checks the movement at every place, and `tools/domtest.mjs` with `keys` as its last argument the page.

## The menus of places (2026-12-27)

- The row of every place is now two menus and a button. `kind` in `SCENES` decides where a place goes: `Real club` under Real facilities (A to Z), `Generic club` and then `Hut` under Generic facilities, `Reference` beside them. No menu edit is needed for a new place.
- `note` in `SCENES` is the small line under the name. For a real club give the town, as in `Stamford, CT`; the number of courts is counted from the club's drawing.
- The drawings are in `ICONS` in `main.js`, one row for each place: `plan` holds the courts (across, along, turn), `k` their scale and `hut` the rest. A place without a row still works, with no drawing or count.
- Ids and addresses are unchanged. "Regulation court" is now called "Reference court".
- `tools/domtest.mjs` with `menu` as its last argument runs the checks of the menus alone.

## Parts shared by the real clubs (2026-12-27)

- `site/js/clubparts.js` is new and changes nothing for the places already there. A new club can take water, docks, boats, cars, umbrellas and tables, pavers, stairs, ramps, gambrel and hipped roofs, windows, hedges, flower beds and snowless evergreens from it.
- `createLand` in `summer.js` takes two new settings: `sand` (bare ground in place of rock) and `snap` (a clean shoreline). `createLeafyTrees` takes `tint` for fall colors and `y` for a foot off the ground.
- `kit.js` lights up to ten courts in one place (it was six), and `walk.js` lets a place say how far you can `roam`.
- `Site.court()` takes `turn` (a court set crosswise) and `rise` (one higher or lower than the rest), and the lights, players, ball and court labels follow. `createLand` takes `golf` (rough, fairways, greens and sand on a map of its own) and `tar` (the color of the paving). `roomMaterial` in `kit.js` takes `day`, for a room that is mostly windows.
- A new real club adds a row to `SCHEMES` in `kit.js`, to `SCENES` in `scenes.js`, to `ICONS` in `main.js`, and to `tools/domtest.mjs` and `tools/walktest.mjs`. Two club branches that add rows side by side conflict there when merged: keep both rows.

## Off the Wires ad (2026-12-24, released)

Changed
- `site/index.html`: an ad for the Off the Wires iPhone and iPad game, only while orbiting. A card bottom left;
  a strip above the controls on small screens. Options, Courts, walk, point and fly-by hide it. It can be closed
  (stays closed for the tab).

- The "Play the fly-by" button is now "Get the game" (App Store). The fly-by is still at `#fly-by`.

Decided
- Images load from https://www.platform.tennis/img/, because the deploy copies only index.html, js, lib and points.

Release
- `live` is `git subtree split --prefix=site` of `main`; virtual.platform.tennis deploys it hourly.

Open
- The ad and the top button both say "Get the game"; the ad could be dropped or shrunk. No price, no click tracking.

Next
- Nothing required.

# Handoff

## Parts shared by the real clubs (2026-12-27)

- `site/js/clubparts.js` is new and changes nothing for the places already there. A new club can take water, docks, boats, cars, umbrellas and tables, pavers, stairs, ramps, gambrel and hipped roofs, windows, hedges, flower beds and snowless evergreens from it.
- `createLand` in `summer.js` takes two new settings: `sand` (bare ground in place of rock) and `snap` (a clean shoreline). `createLeafyTrees` takes `tint` for fall colors and `y` for a foot off the ground.
- `kit.js` lights up to ten courts in one place (it was six), and `walk.js` lets a place say how far you can `roam`.
- `Site.court()` takes `turn` (a court set crosswise) and `rise` (one higher or lower than the rest), and the lights, players, ball and court labels follow. `createLand` takes `golf` (rough, fairways, greens and sand on a map of its own) and `tar` (the color of the paving). `roomMaterial` in `kit.js` takes `day`, for a room that is mostly windows.
- A new real club adds a row to `SCHEMES` in `kit.js`, to `SCENES` in `scenes.js`, to the icons in `main.js`, and to `tools/domtest.mjs` and `tools/walktest.mjs`. Two club branches that add rows side by side conflict there when merged: keep both rows.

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

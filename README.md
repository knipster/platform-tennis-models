# Platform tennis models

Explorable 3D platform tennis courts, huts and clubs built with three.js, and a fly-by of a four-court club with a hut, decking and firepit in the middle.

![Four courts round a hut](previews/four-courts.jpg)

## Look at it

Run `npx serve site` and open the address it prints. The page needs a web server because it loads its scripts as modules.

| Address | What it shows |
|---|---|
| `#court` | One regulation court, with measurements, four paint schemes, snowboards that open and skirting that comes off |
| `#shingle` | Shingled hut with a stone chimney and porch |
| `#glass` | Timber and glass hut with a firepit terrace |
| `#pair` | Two courts and a cottage |
| `#four` | Four courts round a hut, decking and firepit |
| `#six` | Six courts joined by raised walkways |
| `#fly-by` | The fly-by of the four-court club |

`four-court-fly-by.mp4` is the same fly-by as a video, 50 seconds at 1920x1080.

## Where the measurements come from

These come from the `platform-tennis-images` repo:

- Deck 60 x 30 ft, raised 3 ft 6 in, with 55 lengthwise planks and one cross joint under the net
- Court 44 x 20 ft, 2 ft alleys, service lines 12 ft from the net, 2 in lines
- Net 34 in at the strap and 37 in at the posts, which stand 18 in outside the court
- Screens 12 ft high in 6 ft bays, 1 in hexagonal wire, snowboards about 14 in tall
- Doors 3 ft 6 in wide on the net line
- Six lights, three to a side, 20 ft above the deck

The court, net, line and screen figures were also checked against Rule 1 of the APTA rules in December 2026.

The club layouts, hut sizes and styles, decking, firepit, furniture and landscape were designed for this project. They are not copies of real places.

## Files

- `site/js/court.js` builds the court, `hut.js` the huts, `props.js` the firepit and furniture, `nature.js` the sky, snow, trees and fire
- `site/js/scenes.js` lays out each place and holds the fly-by route
- `site/js/kit.js` holds the materials and lighting, and `textures.js` makes every texture in code
- `site/lib/` is three.js 0.187.0, under its own MIT licence
- `tools/` renders stills and video and runs the tests without a browser. Run `npm install` first. On Linux, start the renderers through `tools/x.sh`, which needs `xvfb`; video also needs `ffmpeg`.

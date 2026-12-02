# Find Difference — HTML5 Playable Ad

This build is a lightweight portrait HTML5 playable based on the two generated bedroom scenes.

## What is included

- `index.html` — entry point
- `style.css` — responsive layout, markers, win screen
- `game.js` — 9 hotspots, hit detection, progress, CTA/exit logic
- `assets/scene_top.jpg`
- `assets/scene_bottom.jpg`

The production ZIP contains only these files and can be uploaded as an HTML5/Playable asset.

## Gameplay

1. Both scenes are displayed vertically.
2. The player can tap either image.
3. A correct tap draws a circle on both images.
4. A wrong tap shows a short X feedback.
5. After all 9 differences are found, the end card appears.
6. The CTA uses `ExitApi.exit()` when available in Google Ads.

## Current 9 hotspot areas

1. Flowers on the left vanity — pink roses vs white lilies
2. Left lamp shade — pink vs cream
3. Girl's robe — pink vs purple
4. Shopping bag at bottom-left — pink vs purple
5. Dog's bow — pink vs blue
6. Top shelf figurine — teddy bear vs deer
7. Shelf flowers — pink vs blue
8. Wall picture — flowers vs city skyline
9. Lower-right shoes — present in the top image and absent in the bottom image

## Debug mode

Open:

`index.html?debug=1`

This overlays all 9 clickable hit areas.

## Easy configuration

At the top of `game.js`:

- `winTarget: 9` — change to 3, 5, etc. for a shorter playable
- `storeUrl` — local-preview fallback URL

The Google Ads version uses `ExitApi.exit()` for the real ad exit.

## Local preview

You can open `index.html` directly, or serve the folder locally:

`python3 -m http.server 8080`

Then open `http://localhost:8080`.

## Google Ads packaging notes

The production bundle is portrait, responsive, contains only local assets, and has no external script or image dependencies.


## Audio build fixes

This build starts from V2, so it keeps:
- HUD panel above the images (not over them)
- clickable shoes difference with an enlarged hotspot
- 5 stars on the win card
- user-selected BGM and SFX

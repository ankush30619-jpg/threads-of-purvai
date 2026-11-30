# Phase 0 · layered configurator test

Tests the planned replacement for the photo-patching preview: pre-rendered transparent layers stacked in the browser. Nothing here is loaded by the live site in `dist/`.

## Design

| Part | Job |
| --- | --- |
| `manifest.json` | The one list of views, fabrics, options and layers (with stacking order) |
| `engine/layers.mjs` | Customer choices → ordered file keys |
| `engine/compositor.mjs` | Loads, caches and stacks the layers; only the latest choice paints |
| `tools/renders.py` | Checks an artist delivery and converts it to web images |
| `tools/make_placeholders.py` | Stand-in layers cut from the current site photo |
| `preview/index.html` | Test page |
| `ARTIST-BRIEF.md` | What to send to a 3D garment artist |

File key: `{fabric|common}/{view}__{layer}[__{option}-{value}]`

A new fabric or option value is added in `manifest.json`. The engine and checker then expect the new files.

## Run

Needs Python with Pillow and NumPy, and Node for the engine tests. From `phase0/`:

```powershell
python tools/make_placeholders.py
```

```powershell
python tools/renders.py build renders web
```

Then from the repository root:

```powershell
py -m http.server 8001 --directory phase0
```

Open `http://localhost:8001/preview/`.

## Tests (from `phase0/`)

```powershell
node --test "tests/*.test.mjs"
```

```powershell
python -m unittest discover -s tests -p "test_*.py"
```

## With the real delivery

Put the artist's folder in `renders/` (remove the placeholders first), run `build`, and review in the preview. `renders/` and `web/` are not tracked by git.

## Limits

- Phase 0 covers the front view of one suit in 3 fabrics.
- Placeholder images prove the pipeline only, not the final quality.
- One layer file per option combination. Pockets are part of the jacket shape for now; split them into their own layer when Phase 1 adds pocket styles.
- Not yet connected to the Atelier in `dist/`.

## Suit designer in the live site (`dist/configurator/`)

The Atelier's trouser suit, blazer and trousers use photographs made in Google Flow from one approved model.

| Part | Job |
| --- | --- |
| `source/` | 2K photographs and key-colour masks (kept locally, not in git; back them up) |
| `tools/build_suit.py` | Builds every look and its mask into `dist/configurator/assets/` |
| `dist/configurator/render.mjs` | Recolours only the garment pixels for any fabric; satin lapels, hairstyle layer and single-garment views |
| `dist/configurator/features.mjs` | Size suggestion, share links and add-on prices |
| `dist/configurator/ui.mjs`, `configurator.css` | Designer page layout |

Covered: lapel (notch, peak, shawl), single or double front, satin lapel facing (tonal or black), trousers (straight, wide, tapered), jacket on or off, front and back, jacket or trousers alone, three hairstyles, button finish, 168 sample fabrics with colour chips, season filter and fabric details, size suggestion from the sample chart, share link, review before adding to the bag. Pockets, button count, fit, length, hem, lining and initials are saved as specification only.

A share link holds the look only. Size, measurements and initials are never put in it.

Stripes and checks are drawn onto the photograph, so they do not turn with every seam. Satin areas for notch, shawl and double lapels are hand-traced in `build_suit.py` (`LAPELS`). The jacket-alone view is cut from the picture on the model. The pictures carry Flow's visible AI mark and are labelled as AI-generated on the page.

Try on me and the other garment families still use the older renderers.

Rebuild after changing a source picture:

```powershell
python tools/build_suit.py
```

Button positions are listed in `build_suit.py`; update them if a jacket picture changes.

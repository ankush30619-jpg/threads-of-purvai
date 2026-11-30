# Threads of Purvai · project context for Claude Code

This is the editable source for the existing Threads of Purvai storefront. The handoff is based on production source commit `dab1e29e2575a74b841f44345b3c715d7c6b065c`. The project serves a European audience in English. Its identity combines Indian craftsmanship and European tailoring, with house photography, a Purvai wordmark, white space, warm brown and restrained black.

## Run on your laptop

Open the repository root in Claude Code. The hand-written HTML, CSS, JavaScript modules and images in `dist/` are the application source. There is no package installation or compilation step. From the repository root:

```sh
python3 -m http.server 8000 --directory dist
```

On Windows, use `py -m http.server 8000 --directory dist`. Open `http://localhost:8000/` or `http://localhost:8000/#/atelier`. Serve over HTTP so browser modules and Canvas image loading use the same origin. Stop the server with Ctrl+C.

## Customer journey

- Home → collection → product → wishlist, bag or the garment-specific designer. The shop supports search, category filtering and sorting. The existing homepage hero cycles through seasonal campaigns.
- After New Arrivals there is **one** edge-to-edge guide carousel with three slides for occasions, trouser cuts and measurements. It has previous, next and play/pause controls, honours reduced motion and has a full-width divider immediately below it. Keep this separate from the top campaign hero. The owner specifically requested a single middle carousel.
- Editorial routes include `#/lookbook`, `#/cloth-notes`, `#/occasion-edit`, `#/trouser-guide`, and `#/measurement-guide`. Cloth Notes links preselect a fabric. Trouser Guide links preselect a leg cut. Other useful routes include `#/fabric-library`, `#/size-guide`, `#/how-it-works`, `#/customer-care`, `#/saved-designs`, `#/wishlist`, and `#/bag`.
- The Atelier supports trouser suits, skirt suits, blazers, waistcoats, trousers, jeans, skirts, dresses, shirts/blouses, coats and shoes. Customers search 168 sample swatches, filter by colour, weave, material and pattern, select fabric and style, set EU size or centimetre measurements, save/reopen a configuration and add a design to the bag.
- Prices are indicative EUR estimates. Sample checkout generates a preview confirmation on this device. Payments, inventory checks, production orders and fulfilment need future integrations.

## Where to edit

| Path under `dist/` | Responsibility |
| --- | --- |
| `index.html`, `style.css` | Document shell, navigation, typography and responsive storefront styles. Preserve script order when adding modules. |
| `catalog.js` | Sample product IDs, prices, categories, EU sizes, campaigns, image helpers and icons. Preserve stable IDs used by existing saved bags. |
| `app.js` | Hash router, home and product views, overlays, wishlist, bag, checkout preview and navigation. |
| `house-edits.js`, `shopping-guides.js`, `house-edits.css` | Lookbook, cloth notes, shopping guides, links into the designer and guide carousel lifecycle. |
| `editorial.js`, `atelier.js` | Earlier storefront/editorial and atelier helpers, including fallback paths. Check callers before changing these. |
| `studio-v2.mjs`, `studio-v2.css` | Current designer, clothing families, fabric filters, renderer dispatch, price estimate, fit, saved designs, bag handoff and related pages. |
| `model/renderer.mjs`, `model/frames/`, `model/posters/` | Photo-based tailoring renderer: fixed poses, masks, garment parts, shading, cropping and detail rendering. |
| `wardrobe/`, `extras/` | Additional garment families and shoes, with their own renderers and photographic assets. |
| `cloth/swatch-data.mjs`, `cloth/cloth.mjs`, `cloth/assets/` | Swatch families, colour palette, fabric attributes, sample supplements, textures and detail previews. Tracked original preparation files are in `cloth/.source/`. |
| `fitting/fitting.mjs` | Customer-photo overlay, manual positioning and scaling in the browser. |
| `assets/` | House photography, product images, logo, favicon and fonts. Preserve filenames or update all consumers. |

## How the model preview actually works

Sumissura was a reference for shopping behaviour. This repository contains Purvai's original implementation and assets. The trouser-suit front view now uses the approved Purvai model and registered transparent WebP layers in `dist/atelier-layers/`: model, ivory top, trousers, jacket and buttons. `phase0/manifest.json` defines the stack and `phase0/tools/renders.py` checks dimensions, transparency and fabric-outline equality. Champagne, Merlot and Ink are the approved layered SAMPLE fabrics. Standard and zoom canvases are 512 × 1024 and 1024 × 2048. Side, three-quarter, back, patterned cloth and style-variant layers remain unavailable and are not implied by the interface.

The earlier renderer remains available for other garment families and legacy suit records. Browser Canvas composites those fixed-angle photographs, garment masks and style parts. Tailoring swatches contribute colour, texture and shading. Check the exact renderer path before describing a choice as visual.

The main fabric and bottom fabric have independent IDs for suit designs. Changing the active fabric target should update the correct swatch highlight, visual and estimate. Rapid selections can finish loading out of order; preserve the latest-render guard. Keep the garment-specific defaults so a lapel choice does not leak into a dress design.

Gender-neutral logo working files are in `brand/logo-options/`. The current preview uses `dist/assets/purvai-unisex.svg`, based on option 01, plus the square TP favicon. The original signature asset remains tracked for comparison.

Visual support differs by garment. Check `visualKeys` and the actual renderer together. A **spec only** choice is recorded in the design; it must be labelled until a matching preview exists. Customer-photo try-on is a locally positioned overlay, not a body scan, generative AI service or fit measurement.

## Storage, production and publishing

Wishlist and bag use browser local storage under the `purvai.v1.` prefix. Saved designs use `purvai.saved.designs`; the working design uses session storage under `purvai.design.v2`. Keep old records readable when changing the schema. Customer photographs are handled locally; the deployed preview has no photo-processing backend.

The live storefront is https://threads-of-purvai.vercel.app/ and the editable ChatGPT Site is https://threads-of-purvai.dustypig8.chatgpt.site/. The existing Vercel project is `threads-of-purvai`. Earlier releases uploaded the static contents of `dist/` at the deployment root. For a future repository-based deployment, use the existing project, static output directory `dist`, and no build command. A GitHub source handoff alone does not configure continuous deployment. The tracked `.openai/hosting.json` identifies the original editable Site.

Before enabling commerce, replace sample products and fabrics with approved SKUs, inventory, garment option rules, final pricing, taxes and shipping. Add payment processing and server-side order handling. Accounts and cross-device storage would also require a backend.

## Quick regression check after edits

1. At mobile and desktop widths, open the homepage. Verify one middle guide carousel, three distinct slides, pause/next controls, flush edges and the visible divider. Follow a guide link.
2. Open a product, use its Customise action, and verify the garment family. Try a cloth-guide preset and a tapered or wide trouser preset.
3. In a suit, choose different fabrics for jacket and trousers. Check the pressed swatch, actual pixels, angle switch, detail views and estimate. Switch to a dress and verify its defaults.
4. Save a configuration and reopen it. Choose EU 38, add to bag and check that its details and indicative price survive into checkout. Complete a **preview** with sample details.
5. Check wishlist persistence, keyboard focus, small-screen overflow, image loading and the browser console. Keep all customer copy clear about samples and preview orders.

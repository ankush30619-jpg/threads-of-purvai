# Layered Atelier website integration

The layered front suit is connected to the existing `#/atelier` and `#/design/suit` routes. The previous shopping, product, saved-design and bag code remains in place. Existing saved records still load through `purvai.design.v2` and `purvai.saved.designs`.

## Desktop

![Desktop layered Atelier at 1600 pixels](desktop-1600.png)

The desktop uses four areas: searchable fabric panel, Fabric/Style/Details rail, registered model preview, and garment/price/Continue panel. It stays within one viewport at the tested 1600 × 900 size.

## Mobile

![Mobile layered Atelier at 390 pixels](mobile-390.png)

The mobile model comes first, the three steps remain touchable, and the indicative price plus Continue action stay fixed at the bottom without horizontal overflow.

## Browser checks

- PASS · Champagne, Merlot and Ink visibly change the correct cloth layer.
- PASS · jacket and trouser fabrics can differ.
- PASS · Hide jacket retains the same head, body, shirt, trousers and shoes.
- PASS · Zoom swaps the 512 × 1024 canvas for 1024 × 2048 assets.
- PASS · suit options without registered visual assets are labelled spec only.
- PASS · EU 38 configuration reaches the existing custom bag flow.
- PASS · mobile document width stays within 390 pixels and price/Continue remain reachable.
- PASS · no browser page errors or failed layer requests in the tested journey.

The current stage intentionally exposes only the front suit view. Other garments keep their existing renderer and commerce-preview flow.

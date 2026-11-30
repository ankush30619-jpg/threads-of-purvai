# Front suit · registration review

The approved front avatar remains frozen. The images below document two rejected masked wardrobe trials on the same 1024 × 2048 canvas, followed by the corrected registered layer delivery.

![Two neutral test cuts, each with the jacket shown and hidden](front-trials.jpg)

## What the knee test found

The middle crop shows the garment editor's result. The right crop shows the extracted trousers laid over the approved avatar. Look along the inside edge of the leg on the right of the picture. A strip of bare skin appears because the editor put the trouser seam and the original knee in different places. Removing that skin would edit the protected avatar outside the trouser outline.

![Approved knee, garment edit and layered result at one image pixel per source pixel](knee-1to1.png)

At master row 1370, columns 517 through 523 contain warm skin in the frozen avatar and light studio background in the garment edit. The extracted trouser alpha at those seven positions is 0, 0, 0, 4, 6, 0 and 40 out of 255. Both inputs are compared on the master coordinate grid. Open the PNG directly to inspect it at original size.

## Other edges

The first cut used a short-sleeved blouse. Its white sleeve protrudes from the blazer near the upper arm. The revised cut pairs a more generous jacket with the sleeveless shell, but the lapel opening still includes part of the editing plate. These details remain visible in the neutral composites.

![Lapel, sleeve, waist and hem crops at original pixel size](tailoring-crops-1to1.png)

## Rejected-trial check results

| Check | Result |
| --- | --- |
| Approved avatar SHA-256 | PASS · matches Stage A |
| Identical face and shoe-tip pixels in both cuts, jacket shown and hidden | PASS · zero changed RGBA pixels in the two sampled regions |
| Sleeve coverage in first cut | FAIL · exposed underlying shirt sleeve |
| Inner-knee coverage in revised cut | FAIL · original skin inside intended gap |
| Fabric outline comparison and recolour checks | Pending a registered neutral suit master |
| Style-variant pixel diffs | Scheduled for Stage D |

The rejected garment cuts remain review evidence and are excluded from the storefront.

## Corrected Stage B delivery

The final master set contains the approved model, complete sleeveless ivory top, corrected trousers, jacket and separately extracted button layer. The registered trouser edge covers the exposed inner-knee pixels while leaving the surrounding leg gap transparent. A deterministic script applies Champagne, Merlot and Ink to the same neutral jacket and trouser alphas.

![Champagne, Merlot and Ink with the jacket shown and hidden](contact-sheet-final.jpg)

| Check | Result |
| --- | --- |
| Master and web dimensions | PASS · 1024 × 2048 master, 512 × 1024 standard, 1024 × 2048 zoom |
| RGBA and non-empty transparent garment layers | PASS |
| Jacket outlines across three fabrics | PASS · 100% overlap |
| Trouser outlines across three fabrics | PASS · 100% overlap |
| Jacket hide | PASS · model, shirt and trousers remain |
| Separate jacket and trouser fabrics | PASS |
| Resolver unknown-value rejection | PASS |
| Browser latest-render guard and missing-file behaviour | Implemented in the compositor |

Side, three-quarter and back assets remain unavailable because a registered image of the same person and garment has not passed the consistency rule. Patterned fabrics and visual style variants remain unavailable and are labelled spec only in the website.

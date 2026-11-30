# Front suit · registration review

**Stage B failed the garment alignment check.** The approved front avatar remains frozen. The images below document two masked wardrobe trials on the same 1024 × 2048 canvas.

![Two neutral test cuts, each with the jacket shown and hidden](front-trials.jpg)

## What the knee test found

The middle crop shows the garment editor's result. The right crop shows the extracted trousers laid over the approved avatar. Look along the inside edge of the leg on the right of the picture. A strip of bare skin appears because the editor put the trouser seam and the original knee in different places. Removing that skin would edit the protected avatar outside the trouser outline.

![Approved knee, garment edit and layered result at one image pixel per source pixel](knee-1to1.png)

At master row 1370, columns 517 through 523 contain warm skin in the frozen avatar and light studio background in the garment edit. The extracted trouser alpha at those seven positions is 0, 0, 0, 4, 6, 0 and 40 out of 255. Both inputs are compared on the master coordinate grid. Open the PNG directly to inspect it at original size.

## Other edges

The first cut used a short-sleeved blouse. Its white sleeve protrudes from the blazer near the upper arm. The revised cut pairs a more generous jacket with the sleeveless shell, but the lapel opening still includes part of the editing plate. These details remain visible in the neutral composites.

![Lapel, sleeve, waist and hem crops at original pixel size](tailoring-crops-1to1.png)

## Check results

| Check | Result |
| --- | --- |
| Approved avatar SHA-256 | PASS · matches Stage A |
| Identical face and shoe-tip pixels in both cuts, jacket shown and hidden | PASS · zero changed RGBA pixels in the two sampled regions |
| Sleeve coverage in first cut | FAIL · exposed underlying shirt sleeve |
| Inner-knee coverage in revised cut | FAIL · original skin inside intended gap |
| Fabric outline comparison and recolour checks | Pending a registered neutral suit master |
| Style-variant pixel diffs | Scheduled for Stage D |

The contact sheet includes every neutral trial combination evaluated here. Champagne, merlot, ink, mixed fabrics, interactive zoom and the release checker remain pending. This branch contains review images only as additions to the approved master and its documentation. The failed garment layers are excluded from the storefront.

To resume, prepare the neutral trousers and jacket as aligned RGBA plates on the approved canvas. Check the inside knees, wrists, shoulder caps and lapel opening against the original at 100% with the opposite layer hidden. Once those edges pass, the same alpha can be reused for all three fabric colours.

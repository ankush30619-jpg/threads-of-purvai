"""Turn the approved Flow photographs into the designer's web assets.

For every look (jacket style x trouser cut) this writes
  dist/configurator/assets/{size}/{look}.webp        the photograph
  dist/configurator/assets/{size}/{look}-mask.webp   lossless data channels
and dist/configurator/assets/looks.json.

Mask channels: R = jacket coverage, G = trouser coverage, B = the garment's own
grey shade where R or G is set; where both are zero, B marks buttons.
The website recolours only the covered pixels, so every fabric keeps one outline.

    python tools/build_suit.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'source'
OUT = ROOT.parent / 'dist' / 'configurator' / 'assets'
SIZES = {'std': (864, 1548), 'zoom': (1536, 2752)}
JACKETS = {'notch': 'suit', 'peak': 'suit-peak', 'shawl': 'suit-shawl', 'double': 'suit-double', 'none': None}
CUTS = {'straight': 'blouse', 'wide': 'blouse-wide', 'tapered': 'blouse-tapered'}
# From behind, lapels and closure look alike, so one jacket photograph serves them all.
BACK_JACKETS = {'back-jacket': 'back-suit', 'back-none': None}
LUMA = np.array([.22, .69, .09], dtype='float32')
BACKDROP = np.array([240, 236, 231], dtype='float32')  # same as --stage in configurator.css
# Button centres in the 1536x2752 photographs (jackets are fixed once approved).
SINGLE = [(770, 936), (767, 1068)]
BUTTONS = {
    'suit': SINGLE, 'suit-peak': SINGLE, 'suit-shawl': SINGLE,
    'suit-double': [(664, 855), (892, 855), (712, 989), (833, 989), (712, 1127), (835, 1126)],
}


def photo(name):
    return np.asarray(Image.open(SOURCE / f'{name}.png').convert('RGB')).astype('float32')


def coverage(name):
    """Soft jacket and trouser coverage from a flat key-colour mask image."""
    r, g, b = np.moveaxis(photo(f'{name}-mask'), -1, 0)
    jacket = np.clip((np.minimum(r, b) - g - 50) / 150, 0, 1)
    trousers = np.clip((g - np.maximum(r, b) - 50) / 150, 0, 1)
    return tidy(jacket), tidy(trousers)


def tidy(alpha):
    """Drop stray specks, close pinholes and soften the edge by under a pixel."""
    solid = alpha > .5
    labels, count = ndimage.label(solid)
    if not count:
        return alpha * 0
    sizes = ndimage.sum_labels(solid, labels, np.arange(1, count + 1))
    keep = np.isin(labels, 1 + np.flatnonzero(sizes > 1500))
    near = ndimage.binary_dilation(keep, iterations=3)
    alpha = np.where(near, alpha, 0)
    holes = ndimage.binary_fill_holes(keep) & ~keep
    hole_labels, hole_count = ndimage.label(holes)
    if hole_count:
        hole_sizes = ndimage.sum_labels(holes, hole_labels, np.arange(1, hole_count + 1))
        alpha[np.isin(hole_labels, 1 + np.flatnonzero(hole_sizes < 900))] = 1
    return ndimage.gaussian_filter(alpha.astype('float32'), .6)


def buttons(image, jacket_name):
    """The dark pixels at each button position of this approved photograph."""
    light = image @ LUMA
    height, width = light.shape
    rows, cols = np.ogrid[:height, :width]
    result = np.zeros_like(light)
    for x, y in BUTTONS[jacket_name]:
        circle = (cols - x) ** 2 + (rows - y) ** 2 <= 19 ** 2
        blob = circle & (light < 82)
        blob = ndimage.binary_fill_holes(ndimage.binary_closing(blob, iterations=2)) & circle
        if blob.sum() < 400:
            raise ValueError(f'No button found at {(x, y)} in {jacket_name}')
        result[blob] = 1
    return ndimage.gaussian_filter(result, .7)


def clean_shade(light, alpha):
    """Edge pixels are mixed with what lies behind; borrow the nearest solid cloth shade."""
    solid = ndimage.binary_erosion(alpha > .95, iterations=2)
    if not solid.any():
        return light * 0, 128.0
    _, (rows, cols) = ndimage.distance_transform_edt(~solid, return_indices=True)
    shade = np.where(solid, light, light[rows, cols])
    return shade, float(np.median(light[solid]))


def compose(jacket_name, cut, prefix=''):
    blouse_name = prefix + CUTS[cut]
    if jacket_name is None:
        image = photo(blouse_name)
        _, trousers = coverage(blouse_name)
        return image, np.zeros_like(trousers), trousers
    image = photo(jacket_name)
    jacket, trousers = coverage(jacket_name)
    if cut == 'straight':
        return image, jacket, trousers * (1 - jacket)
    other = photo(blouse_name)
    _, other_trousers = coverage(blouse_name)
    # Swap only the leg area; the head, jacket and hands stay from the jacket photo.
    region = ndimage.binary_dilation((trousers > .3) | (other_trousers > .3), iterations=22)
    shoes = np.zeros_like(region)
    shoes[int(region.shape[0] * .83):int(region.shape[0] * .945), int(region.shape[1] * .29):int(region.shape[1] * .71)] = True
    region = (region | shoes) & ~(jacket > .5)
    soft = ndimage.gaussian_filter(region.astype('float32'), 3) * (1 - jacket)
    image = image * (1 - soft[..., None]) + other * soft[..., None]
    new_trousers = other_trousers * (1 - jacket)
    # The blouse photograph has no jacket above the legs, so add its soft shadow.
    below = np.zeros_like(jacket)
    below[24:] = jacket[:-24]
    shadow = ndimage.gaussian_filter(below, 11) * new_trousers
    image *= (1 - .28 * shadow)[..., None]
    return image, jacket, new_trousers


def level_background(image):
    """Give every photograph the page colour and fade its side lighting into it."""
    height, width = image.shape[:2]
    corners = np.concatenate([image[:200, :200].reshape(-1, 3), image[:200, -200:].reshape(-1, 3)])
    image = image * (BACKDROP / np.median(corners, axis=0))
    column = np.arange(width, dtype='float32') / (width - 1)
    ramp = np.clip((np.minimum(column, 1 - column) - .01) / .22, 0, 1)
    ramp = (ramp * ramp * (3 - 2 * ramp))[None, :, None]
    return BACKDROP + (image - BACKDROP) * ramp


def save(array, path, size, **options):
    path.parent.mkdir(parents=True, exist_ok=True)
    picture = Image.fromarray(np.clip(array + .5, 0, 255).astype('uint8'), 'RGB')
    if picture.size != size:
        picture = picture.resize(size, Image.LANCZOS if not options.get('lossless') else Image.BOX)
    picture.save(path, 'WEBP', **options)


def cloth_colour(name):
    swatch = Image.open(ROOT.parent / 'dist' / 'cloth' / 'assets' / f'{name}.webp').convert('RGB')
    return np.asarray(swatch).reshape(-1, 3).mean(axis=0).astype('float32')


def dress(key, looks, jacket=None, trousers=None):
    """A flat-colour version of a built look, for menu pictures."""
    image = np.asarray(Image.open(OUT / 'zoom' / f'{key}.webp').convert('RGB')).astype('float32')
    mask = np.asarray(Image.open(OUT / 'zoom' / f'{key}-mask.webp').convert('RGB')).astype('float32')
    shade = mask[..., 2]
    for channel, name, reference in ((0, jacket, 'jacketShade'), (1, trousers, 'trouserShade')):
        if name:
            target = cloth_colour(name) * (shade / looks[key][reference])[..., None]
            image = image + (np.clip(target, 0, 255) - shade[..., None]) * (mask[..., channel] / 255)[..., None]
    return Image.fromarray(np.clip(image, 0, 255).astype('uint8'))


def pictures(looks):
    """Menu pictures: view thumbnails and one poster per garment."""
    for angle, key in (('front', 'notch-straight'), ('back', 'back-jacket-straight')):
        Image.open(OUT / 'std' / f'{key}.webp').crop((200, 40, 664, 1500)).resize((90, 156), Image.LANCZOS).save(OUT / f'thumb-{angle}.webp', quality=86)
    for name, key, jacket, trousers in (('suit', 'notch-straight', 'crepe-champagne', 'crepe-champagne'),
                                        ('blazer', 'peak-straight', 'crepe-merlot', None),
                                        ('trousers', 'none-wide', None, 'twill-navy')):
        dress(key, looks, jacket, trousers).crop((128, 40, 1408, 2680)).resize((640, 1320), Image.LANCZOS).save(OUT / f'poster-{name}.webp', quality=88)


# Lapel outlines traced on the 1536x2752 photographs, in a crop frame (x = 568 + 0.6u, y = 460 + 0.6v).
LAPELS = {
    'notch': [[(222,78),(160,125),(122,160),(82,218),(136,230),(72,268),(110,340),(160,430),(220,530),(290,640),(352,742),(338,690),(305,590),(270,470),(240,350),(230,260),(222,170)],
              [(486,70),(530,110),(590,155),(628,225),(578,232),(638,266),(600,330),(540,420),(480,510),(420,600),(360,712),(352,700),(385,610),(425,490),(455,380),(478,260),(492,160)]],
    'shawl': [[(228,68),(183,100),(133,150),(108,200),(106,300),(123,400),(163,500),(213,590),(283,680),(348,745),(333,690),(308,610),(283,520),(253,420),(233,300),(221,200),(221,110)],
              [(493,65),(543,100),(583,140),(603,180),(605,260),(583,340),(533,450),(473,560),(403,660),(358,742),(363,690),(408,590),(438,490),(468,360),(475,280),(481,200),(493,120)]],
    'double': [[(230,62),(172,105),(122,150),(95,226),(172,234),(57,236),(117,340),(187,460),(267,580),(347,700),(420,800),(440,800),(400,680),(360,550),(327,480),(287,400),(257,300),(245,200),(230,100)],
               [(492,65),(537,105),(587,160),(622,228),(552,235),(660,238),(600,330),(540,430),(480,520),(420,610),(380,660),(360,548),(387,450),(427,330),(457,230),(478,140),(492,100)]],
}


def lapel_alpha(style):
    """Satin area of one jacket photograph, limited to its jacket pixels."""
    jacket, _ = coverage(JACKETS[style])
    if style == 'peak':
        r, g, b = np.moveaxis(photo('suit-peak-lapel'), -1, 0)
        area = tidy(np.clip((np.minimum(r, g) - b - 90) / 110, 0, 1))
    else:
        canvas = Image.new('L', (jacket.shape[1] * 4, jacket.shape[0] * 4), 0)
        draw = ImageDraw.Draw(canvas)
        for outline in LAPELS[style]:
            draw.polygon([((568 + .6 * u) * 4, (460 + .6 * v) * 4) for u, v in outline], fill=255)
        area = np.asarray(canvas.resize((jacket.shape[1], jacket.shape[0]), Image.BOX)).astype('float32') / 255
    return area * jacket


def hair_layer(style, view):
    """The new hairstyle as a see-through layer: head area plus the strands over the clothes."""
    reference = level_background(photo('suit' if view == 'front' else 'back-suit'))
    changed = level_background(photo(f'hair-{style}-{view}'))
    height, width = changed.shape[:2]
    head = np.zeros((height, width), dtype=bool)
    head[int(height * .02):int(height * .165), int(width * .34):int(width * .66)] = True
    # Hair is dark and warm; grey cloth in shadow is just as dark but neutral.
    warm = changed[..., 0] - changed[..., 2]
    dark = (changed @ LUMA < 98) & (warm > 9) & (np.abs(changed - reference).max(axis=-1) > 24)
    dark[int(height * .46):] = False
    dark = ndimage.binary_closing(dark, iterations=3)
    labels, _ = ndimage.label(dark | head)
    strands = dark & np.isin(labels, np.unique(labels[head]))
    alpha = np.maximum(ndimage.gaussian_filter(ndimage.binary_erosion(head, iterations=8).astype('float32'), 5),
                       # The soft shadow the hair casts on the grey cloth must not travel to other colours.
                       ndimage.gaussian_filter((ndimage.binary_dilation(strands) & ((warm > 14) | (changed @ LUMA < 46))).astype('float32'), 1.1))
    # Where the new hair or ear covers what used to be background beside the neck.
    beside = (reference @ LUMA > 205) & (np.abs(changed - reference).max(axis=-1) > 20)
    beside &= ndimage.binary_dilation(head | strands, iterations=14)
    beside[int(height * .21):] = False
    alpha = np.maximum(alpha, ndimage.gaussian_filter(ndimage.binary_dilation(beside).astype('float32'), .8))
    return np.dstack([changed, alpha * 255])


def extras():
    for style in ('notch', 'peak', 'shawl', 'double'):
        area = lapel_alpha(style)
        for size_name, size in SIZES.items():
            save(np.dstack([area * 255] * 3), OUT / size_name / f'lapel-{style}.webp', size, lossless=True, method=4)
    for style in ('loose', 'bob'):
        for view in ('front', 'back'):
            layer = Image.fromarray(np.clip(hair_layer(style, view) + .5, 0, 255).astype('uint8'), 'RGBA')
            for size_name, size in SIZES.items():
                layer.resize(size, Image.LANCZOS).save(OUT / size_name / f'hair-{style}-{view}.webp', 'WEBP', quality=90, method=5)


def main():
    looks = {}
    views = [(key, name, '') for key, name in JACKETS.items()]
    views += [(key, name, 'back-') for key, name in BACK_JACKETS.items()]
    for jacket_key, jacket_name, prefix in views:
        for cut in CUTS:
            key = f'{jacket_key}-{cut}'
            image, jacket, trousers = compose(jacket_name, cut, prefix)
            image = level_background(image)
            light = image @ LUMA
            button = buttons(image, jacket_name) if jacket_name in BUTTONS else np.zeros_like(light)
            count = len(BUTTONS.get(jacket_name, []))
            jacket = jacket * (1 - button)
            jacket_shade, jacket_ref = clean_shade(light, jacket)
            trouser_shade, trouser_ref = clean_shade(light, trousers)
            shade = np.where(jacket >= trousers, jacket_shade, trouser_shade)
            covered = (jacket > .004) | (trousers > .004)
            blue = np.where(covered, shade, button * 255)
            mask = np.stack([jacket * 255, trousers * 255, blue], axis=-1)
            for size_name, size in SIZES.items():
                save(image, OUT / size_name / f'{key}.webp', size, quality=90, method=6)
                save(mask, OUT / size_name / f'{key}-mask.webp', size, lossless=True, method=4)
            looks[key] = {'jacketShade': round(jacket_ref, 1), 'trouserShade': round(trouser_ref, 1), 'buttons': count}
            print(f'{key:18s} buttons {count}  jacket {jacket_ref:.0f}  trousers {trouser_ref:.0f}')
    pictures(looks)
    extras()
    (OUT / 'looks.json').write_text(json.dumps({'sizes': SIZES, 'looks': looks}, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()

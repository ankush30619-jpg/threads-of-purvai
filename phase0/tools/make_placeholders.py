"""Stand-in layers until the artist delivers, cut from the site's own model photos.

They test the pipeline only. Their quality says nothing about the final renders.
    python tools/make_placeholders.py
"""
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import renders

ROOT = renders.MANIFEST.parent
DIST = ROOT.parent / 'dist'


def main():
    manifest = json.loads(renders.MANIFEST.read_text(encoding='utf-8'))
    def frame(name):
        folder = DIST / 'model' / 'frames' / name
        return (Image.open(folder / 'front.webp').convert('RGBA'),
                Image.open(folder / 'front-mask.png').convert('RGB').split())

    suit, blouse = frame('suit'), frame('blouse')
    # The base wears no jacket, so hiding the jacket shows the shirt. The blouse photo
    # starts below the chin, so head, neck and collar are blended in from the suit photo.
    blouse_top = blouse[0].getbbox()[1]
    fade = np.clip((blouse_top + 30 - np.arange(blouse[0].height)) / 12, 0, 1)[:, None]
    upper = np.array(suit[0])
    upper[..., 3] = (upper[..., 3] * fade * (1 - np.asarray(suit[1][0]) / 255)).astype('uint8')
    photo = Image.alpha_composite(blouse[0], Image.fromarray(upper, 'RGBA'))
    shirt_mask = np.maximum(np.asarray(blouse[1][2]), np.asarray(suit[1][2]) * fade)
    bare = (photo, [blouse[1][0], blouse[1][1], Image.fromarray(shirt_mask.astype('uint8'))])
    width, height = manifest['masterSize']
    scale = height / photo.height

    def cut(source, channel, colour):
        image, masks = source
        mask = np.asarray(masks[channel].filter(ImageFilter.MaxFilter(3))).astype('float32') / 255
        layer = np.asarray(image).astype('float32')
        light = layer[..., :3] @ np.array([.22, .69, .09], dtype='float32')
        shade = light / np.median(light[mask > .5])
        # Cap highlights: pale pixels on the cut edge would otherwise glow after tinting.
        layer[..., :3] = np.clip(np.minimum(shade, 1.3)[..., None] * colour, 0, 255)
        layer[..., 3] *= mask
        return Image.fromarray(layer.astype('uint8'), 'RGBA')

    def save(key, image):
        scaled = image.resize((round(image.width * scale), height), Image.LANCZOS)
        canvas = Image.new('RGBA', (width, height), (0, 0, 0, 0))
        canvas.paste(scaled, (round((width - scaled.width) / 2), 0))
        target = ROOT / 'renders' / f'{key}.png'
        target.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(target)

    big = Image.new('RGBA', (photo.width * 4, photo.height * 4), (0, 0, 0, 0))
    draw = ImageDraw.Draw(big)
    for y in (323, 383):  # front-view button positions used by the current renderer
        draw.ellipse([(231.4 - 4.8) * 4, (y - 4.8) * 4, (231.4 + 4.8) * 4, (y + 4.8) * 4],
                     fill=(62, 42, 30, 255))
    buttons = big.resize(photo.size, Image.LANCZOS)

    keys = renders.expected_files(manifest)
    for key in keys:
        folder, name = key.split('/')
        layer = name.split('__')[1]
        if layer == 'model':
            save(key, photo)
        elif layer == 'shirt':
            save(key, cut(bare, 2, np.array([245, 242, 238], dtype='float32')))  # ivory, as on the site
        elif layer == 'buttons':
            save(key, buttons)
        else:
            swatch = Image.open(DIST / 'cloth' / 'assets' / f'{folder}.webp').convert('RGB')
            colour = np.asarray(swatch).reshape(-1, 3).mean(axis=0)
            # Trousers come from the blouse photo, where the waist is not hidden by a jacket.
            save(key, cut(suit, 0, colour) if layer == 'jacket' else cut(bare, 1, colour))
    print(f'Wrote {len(keys)} placeholder layers to {ROOT / "renders"}')


if __name__ == '__main__':
    main()

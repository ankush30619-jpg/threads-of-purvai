"""Check a 3D artist's render delivery and convert it into web images.

    python tools/renders.py check renders
    python tools/renders.py build renders web
    python tools/renders.py list
"""
import itertools
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

MANIFEST = Path(__file__).resolve().parents[1] / 'manifest.json'
SHAPE_MATCH = 0.995  # same garment, different fabric: outlines must overlap this much


class DeliveryError(Exception):
    pass


def _entries(manifest):
    """Yield (file key, fabric or None, key without fabric) in the website's order."""
    for view in manifest['views']:
        for layer in manifest['layers']:
            choices = [[f'{key}-{value}' for value in manifest['options'][key]] for key in layer['keys']]
            for fabric in (manifest['fabrics'] if layer.get('fabricSlot') else [None]):
                for combo in itertools.product(*choices):
                    name = '__'.join([view, layer['id'], *combo])
                    yield f'{fabric or "common"}/{name}', fabric, name


def expected_files(manifest):
    return [key for key, _, _ in _entries(manifest)]


def check(manifest, masters):
    """Return a list of plain-language problems; an empty list means accepted."""
    masters = Path(masters)
    width, height = manifest['masterSize']
    problems, outlines, expected = [], {}, set()
    for key, fabric, name in _entries(manifest):
        file = f'{key}.png'
        expected.add(file)
        path = masters / file
        if not path.is_file():
            problems.append(f'{file}: missing')
            continue
        try:
            with Image.open(path) as image:
                image.load()
                kind, mode, size = image.format, image.mode, image.size
                alpha = np.asarray(image.getchannel('A')) if mode == 'RGBA' else None
        except (OSError, SyntaxError, ValueError):
            problems.append(f'{file}: cannot be read as an image')
            continue
        if kind != 'PNG' or mode != 'RGBA':
            problems.append(f'{file}: must be an RGBA PNG, got {kind} {mode}')
        elif size != (width, height):
            problems.append(f'{file}: size is {size[0]}x{size[1]}, expected {width}x{height}')
        elif max(alpha[0, 0], alpha[0, -1], alpha[-1, 0], alpha[-1, -1]) > 5:
            problems.append(f'{file}: background is not transparent (corners are filled)')
        elif not (alpha > 127).any():
            problems.append(f'{file}: layer is empty')
        elif fabric:
            solid = alpha > 127
            if name not in outlines:
                outlines[name] = (file, solid)
                continue
            first, reference = outlines[name]
            match = (solid & reference).sum() / (solid | reference).sum()
            if match < SHAPE_MATCH:
                problems.append(f'{file}: shape differs from {first} ({match:.2%} match, '
                                f'need {SHAPE_MATCH:.1%})')
    for path in sorted(masters.rglob('*')):
        file = path.relative_to(masters).as_posix()
        if path.is_file() and file not in expected:
            problems.append(f'{file}: unexpected file (check the name)')
    return problems


def build(manifest, masters, web):
    """Write web/{std,zoom}/... WebP files. Refuses a delivery with problems."""
    problems = check(manifest, masters)
    if problems:
        raise DeliveryError('\n'.join(problems))
    for key in expected_files(manifest):
        with Image.open(Path(masters) / f'{key}.png') as master:
            for size, dimensions in manifest['webSizes'].items():
                target = Path(web) / size / f'{key}.webp'
                target.parent.mkdir(parents=True, exist_ok=True)
                master.resize(tuple(dimensions), Image.LANCZOS).save(target, 'WEBP', quality=90, method=5)


def main(argv):
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    if argv == ['list']:
        print('\n'.join(f'{key}.png' for key in expected_files(manifest)))
    elif len(argv) == 2 and argv[0] == 'check':
        problems = check(manifest, argv[1])
        print('\n'.join(problems) if problems else
              f'Accepted: {len(expected_files(manifest))} files pass.')
        return 1 if problems else 0
    elif len(argv) == 3 and argv[0] == 'build':
        try:
            build(manifest, argv[1], argv[2])
        except DeliveryError as error:
            print(f'Not built. Fix these first:\n{error}')
            return 1
        print(f'Built web images in {argv[2]}.')
    else:
        print(__doc__)
        return 2
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))

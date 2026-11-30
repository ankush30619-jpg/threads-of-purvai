#!/usr/bin/env python3
"""Delivery checks for registered masters and generated web layers."""

from pathlib import Path
import json
import re
import sys

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = json.loads((ROOT / "phase0/manifest.json").read_text())
MASTER = ROOT / "phase0/masters/common"
DIST = ROOT / "dist/atelier-layers"
NAME = re.compile(r"^[a-z0-9-]+/(front)__(model|shirt|trousers|jacket|buttons)\.webp$")


def alpha(path: Path) -> np.ndarray:
    with Image.open(path) as image:
        return np.asarray(image.convert("RGBA"))[..., 3]


def check() -> list[str]:
    errors = []
    master_size = (MANIFEST["masterSize"]["width"], MANIFEST["masterSize"]["height"])
    for path in MASTER.glob("front__*.png"):
        with Image.open(path) as image:
            if image.size != master_size: errors.append(f"wrong master size: {path}")
            if image.mode != "RGBA": errors.append(f"master is not RGBA: {path}")
            a = np.asarray(image)[..., 3]
            if path.name != "front__avatar.png" and not (a.min() == 0 and a.max() == 255):
                errors.append(f"layer lacks useful transparency: {path}")
            if path.name != "front__avatar.png" and np.count_nonzero(a) < 500:
                errors.append(f"empty layer: {path}")

    for size, spec in MANIFEST["webSizes"].items():
        expected = (spec["width"], spec["height"])
        paths = list((DIST / size).rglob("*.webp"))
        for path in paths:
            relative = path.relative_to(DIST / size).as_posix()
            if not NAME.match(relative): errors.append(f"invalid file name: {relative}")
            with Image.open(path) as image:
                if image.size != expected: errors.append(f"wrong web size: {path}")
        for layer in ("jacket", "trousers"):
            outlines = [alpha(DIST / size / fabric["id"] / f"front__{layer}.webp") for fabric in MANIFEST["fabrics"]]
            base = outlines[0] > 127
            for fabric, outline in zip(MANIFEST["fabrics"][1:], outlines[1:]):
                other = outline > 127
                union = np.count_nonzero(base | other)
                overlap = np.count_nonzero(base & other) / max(union, 1)
                print(f"{size} {layer} {fabric['id']} outline overlap {overlap:.5%}")
                if overlap < .995: errors.append(f"outline mismatch: {size}/{fabric['id']}/{layer}")
    return errors


if __name__ == "__main__":
    problems = check()
    if problems:
        print("\n".join(f"FAIL: {problem}" for problem in problems), file=sys.stderr)
        raise SystemExit(1)
    print("PASS: names, sizes, RGBA masters, transparency, non-empty layers and fabric outlines")

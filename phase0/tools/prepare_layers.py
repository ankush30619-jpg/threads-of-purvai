#!/usr/bin/env python3
"""Create registered solid-fabric WebP layers from approved neutral RGBA masters."""

from pathlib import Path
import json
import shutil

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = json.loads((ROOT / "phase0/manifest.json").read_text())
MASTER = ROOT / "phase0/masters/common"
DIST = ROOT / "dist/atelier-layers"


def tint(layer: Image.Image, colour: str) -> Image.Image:
    rgba = np.asarray(layer.convert("RGBA")).copy()
    rgb = rgba[..., :3].astype(np.float32)
    alpha = rgba[..., 3]
    visible = alpha > 20
    light = rgb[..., 0] * .22 + rgb[..., 1] * .69 + rgb[..., 2] * .09
    median = float(np.median(light[visible])) if visible.any() else 128
    shade = np.clip(light / max(median, 1), .42, 1.72)
    target = np.array([int(colour[i:i + 2], 16) for i in (1, 3, 5)], dtype=np.float32)
    result = target[None, None, :] * shade[..., None]
    highlight = np.maximum(0, shade - 1)[..., None] * (255 - target)[None, None, :] * .14
    rgba[..., :3] = np.clip(result + highlight, 0, 255).astype(np.uint8)
    rgba[alpha == 0, :3] = 0
    return Image.fromarray(rgba, "RGBA")


def save_web(layer: Image.Image, path: Path, size: tuple[int, int]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    resized = layer.resize(size, Image.Resampling.LANCZOS)
    resized.save(path, "WEBP", lossless=True, method=6)


def main() -> None:
    common = {
        "model": Image.open(MASTER / "front__avatar.png").convert("RGBA"),
        "shirt": tint(Image.open(MASTER / "front__shirt.png"), "#f1ece2"),
        "buttons": Image.open(MASTER / "front__buttons.png").convert("RGBA")
    }
    neutral = {
        "jacket": Image.open(MASTER / "front__jacket.png").convert("RGBA"),
        "trousers": Image.open(MASTER / "front__trousers.png").convert("RGBA")
    }
    for name, spec in MANIFEST["webSizes"].items():
        size = (spec["width"], spec["height"])
        for layer, image in common.items():
            save_web(image, DIST / name / "common" / f"front__{layer}.webp", size)
        for fabric in MANIFEST["fabrics"]:
            for layer, image in neutral.items():
                save_web(tint(image, fabric["colour"]), DIST / name / fabric["id"] / f"front__{layer}.webp", size)

    poster = common["model"].copy()
    for image in (common["shirt"], tint(neutral["trousers"], "#d3b68d"), tint(neutral["jacket"], "#d3b68d"), common["buttons"]):
        poster = Image.alpha_composite(poster, image)
    save_web(poster, DIST / "posters" / "front.webp", (512, 1024))

    (DIST / "engine").mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / "phase0/manifest.json", DIST / "manifest.json")
    for name in ("layers.mjs", "compositor.mjs"):
        shutil.copy2(ROOT / "phase0/engine" / name, DIST / "engine" / name)


if __name__ == "__main__":
    main()

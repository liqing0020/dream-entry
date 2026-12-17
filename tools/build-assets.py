#!/usr/bin/env python3
"""Rebuild the processed image assets used by the opening screen.

Run from anywhere:
    python tools/build-assets.py

The hand-drawn door comes from 美术资产/复古像素彩虹兔门.jpg.  This script only
removes its white backdrop (keeping a soft alpha edge), builds the pixel cursor
asset, and never changes the original artwork.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


SITE = Path(__file__).resolve().parent.parent
ASSETS = SITE / "assets"
SOURCE_DOOR = SITE.parent / "美术资产" / "复古像素彩虹兔门.jpg"


def make_door() -> None:
    image = Image.open(SOURCE_DOOR).convert("RGB")
    rgb = np.asarray(image).astype(np.int16)
    low, high = rgb.min(axis=2), rgb.max(axis=2)

    # The source has a white studio backdrop.  Select only near-white, neutral
    # pixels, then flood from the outside so pale highlights *inside* the door
    # (stars, rabbit, chipped paint) stay opaque.
    candidate = ((low >= 242) & ((high - low) <= 8)).astype(np.uint8) * 255
    mask = Image.fromarray(candidate, "L").copy()
    ImageDraw.floodfill(mask, (0, 0), 128, thresh=0)
    outside = np.asarray(mask) == 128

    alpha = Image.fromarray(np.where(outside, 0, 255).astype(np.uint8), "L")
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.45))

    ys, xs = np.where(np.asarray(alpha) > 8)
    pad = 4
    box = (
        int(xs.min()) - pad,
        int(ys.min()) - pad,
        int(xs.max()) + 1 + pad,
        int(ys.max()) + 1 + pad,
    )
    rgba = image.convert("RGBA")
    rgba.putalpha(alpha)
    door = rgba.crop(box)
    ASSETS.mkdir(parents=True, exist_ok=True)
    door.save(ASSETS / "door.png", optimize=True)
    print(f"door.png  {door.size[0]}x{door.size[1]}  from crop {box}")


def make_cursor() -> None:
    """A 32px low-pixel pointing hand cursor (16px sprite at 2x)."""
    rows = [
        "................",
        ".......##.......",
        "......#++#......",
        "......#++#......",
        "......#++#......",
        "......#++#......",
        "......#++#..#...",
        "......#++#.#+#..",
        "..#...#++##+++#.",
        ".#+#..#+++++++#.",
        ".#++#.#+++++++#.",
        "..####++++++++#.",
        "....#+++++++++#.",
        "....#+++++++++#.",
        ".....#+++++++#..",
        "......#######...",
    ]
    assert len(rows) == 16 and all(len(row) == 16 for row in rows)
    palette = {
        ".": (0, 0, 0, 0),
        "#": (67, 44, 54, 255),
        "+": (252, 235, 211, 255),
    }
    sprite = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, char in enumerate(row):
            sprite.putpixel((x, y), palette[char])
    cursor = sprite.resize((32, 32), Image.Resampling.NEAREST)
    cursor.save(ASSETS / "cursor-hand.png", optimize=True)
    print("cursor-hand.png  32x32")


if __name__ == "__main__":
    make_door()
    make_cursor()

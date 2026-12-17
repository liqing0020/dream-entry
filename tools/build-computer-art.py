#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成复古电脑里用到的原创像素美术（只需 Pillow，运行一次后网页直接使用 PNG）。

    python tools/build-computer-art.py

输出到 assets/computer/：
  wallpaper.png        DREAM·98 的「彩虹门与月亮」像素壁纸（1920×1080，由 480×270 纯像素放大 4 倍）
  icons/*.png          桌面 / 窗口 / 开始菜单的原创像素图标
  card-back.png        梦境卡背面花纹（深蓝紫 + 月亮与拱门）
  cursor-arrow.png     像素箭头光标

所有图案都是本脚本逐像素画出来的，没有任何外部素材。
"""
from __future__ import annotations

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "computer"
ICONS = OUT / "icons"

BAYER = (
    (0, 8, 2, 10),
    (12, 4, 14, 6),
    (3, 11, 1, 9),
    (15, 7, 13, 5),
)


def threshold(x: int, y: int) -> float:
    return (BAYER[y & 3][x & 3] + 0.5) / 16.0


def clamp8(v: float) -> int:
    return max(0, min(252, int(v) // 4 * 4))


def mix(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


# ---------------------------------------------------------------------------
# 5×7 像素字体（只画壁纸水印与卡背标题需要的字）
# ---------------------------------------------------------------------------

FONT = {
    "D": ("11110", "10001", "10001", "10001", "10001", "10001", "11110"),
    "R": ("11110", "10001", "10001", "11110", "10100", "10010", "10001"),
    "E": ("11111", "10000", "10000", "11110", "10000", "10000", "11111"),
    "A": ("01110", "10001", "10001", "11111", "10001", "10001", "10001"),
    "M": ("10001", "11011", "10101", "10101", "10001", "10001", "10001"),
    "9": ("01110", "10001", "10001", "01111", "00001", "00010", "01100"),
    "8": ("01110", "10001", "10001", "01110", "10001", "10001", "01110"),
    "·": ("00000", "00000", "00000", "00100", "00000", "00000", "00000"),
    "S": ("01111", "10000", "10000", "01110", "00001", "00001", "11110"),
    "L": ("10000", "10000", "10000", "10000", "10000", "10000", "11111"),
    "P": ("11110", "10001", "10001", "11110", "10000", "10000", "10000"),
}


def pixel_text(img: Image.Image, x: int, y: int, text: str, color, scale: int = 1):
    px = img.load()
    w, h = img.size
    cursor = x
    for char in text:
        glyph = FONT.get(char)
        if glyph is None:
            cursor += 4 * scale
            continue
        for gy, row in enumerate(glyph):
            for gx, bit in enumerate(row):
                if bit == "1":
                    for sy in range(scale):
                        for sx in range(scale):
                            px_x, px_y = cursor + gx * scale + sx, y + gy * scale + sy
                            if 0 <= px_x < w and 0 <= px_y < h:
                                px[px_x, px_y] = color
        cursor += 6 * scale


# ---------------------------------------------------------------------------
# 壁纸
# ---------------------------------------------------------------------------

SKY_STOPS = (
    (0, (17, 18, 52)),
    (28, (27, 29, 76)),
    (58, (49, 44, 110)),
    (84, (88, 66, 138)),
    (106, (140, 89, 151)),
    (125, (190, 114, 153)),
    (141, (226, 150, 161)),
    (155, (246, 185, 168)),
    (170, (252, 214, 178)),
    (186, (253, 226, 190)),
)


def sky_color(x: int, y: int):
    for i in range(len(SKY_STOPS) - 1):
        y0, c0 = SKY_STOPS[i]
        y1, c1 = SKY_STOPS[i + 1]
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0)
            c = mix(c0, c1, t)
            th = threshold(x, y)
            # 每个通道做 4 级抖动，保留像素画颗粒
            return tuple(clamp8(v + (th - 0.5) * 18) for v in c)
    return SKY_STOPS[-1][1]


def draw_star(img: Image.Image, cx: int, cy: int, arm: int, color):
    px = img.load()
    w, h = img.size
    for d in range(-arm, arm + 1):
        for (x, y) in ((cx + d, cy), (cx, cy + d)):
            if 0 <= x < w and 0 <= y < h:
                px[x, y] = color
    if arm >= 2:
        for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            if 0 <= cx + dx < w and 0 <= cy + dy < h:
                px[cx + dx, cy + dy] = color


def draw_moon(img: Image.Image, cx: int, cy: int, r: int):
    px = img.load()
    w, h = img.size
    # 抖动的暖色光晕
    for y in range(cy - r - 22, cy + r + 23):
        for x in range(cx - r - 22, cx + r + 23):
            if not (0 <= x < w and 0 <= y < h):
                continue
            d = math.hypot(x - cx, y - cy)
            if r + 1 < d <= r + 22:
                a = (1 - (d - r) / 22) ** 1.6 * 0.42
                if a > threshold(x, y):
                    px[x, y] = tuple(int(v) for v in mix(px[x, y], (255, 240, 185), 0.62))
    # 月亮本体：右下暗一点，形成像素球感
    light, dark = (255, 242, 197), (246, 220, 155)
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                shade = (x - cx + (y - cy) * 0.9) / r
                px[x, y] = dark if shade > 0.55 and threshold(x, y) > 0.25 else light
    ink = (112, 88, 118)
    # 闭着的眼睛（向下弯的小弧）
    for ex in (cx - 9, cx + 8):
        ey = cy - 3
        for dx in range(-4, 5):
            yy = ey + round(0.115 * dx * dx)
            px[ex + dx, yy] = ink
            px[ex + dx, yy + 1] = ink
    # 腮红
    for ex in (cx - 16, cx + 12):
        for dx in range(4):
            for dy in range(2):
                if threshold(ex + dx, cy + 4 + dy) > 0.28:
                    px[ex + dx, cy + 4 + dy] = (250, 196, 170)
    # 小巧的嘴：一个圆圆的“呼——”
    for dx, dy in ((0, 0), (1, 0), (2, 0), (1, 1)):
        px[cx - 1 + dx, cy + 7 + dy] = ink
    # 月亮旁边两枚小 Z
    for (zx, zy) in ((cx + r + 13, cy - 20), (cx + r + 21, cy - 29)):
        for row, bits in enumerate(("111", "001", "010", "100", "111")):
            for col, bit in enumerate(bits):
                if bit == "1":
                    px[zx + col, zy + row] = (255, 235, 190)


def cloud_mask(w: int, h: int, seed: int = 0):
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, int(h * 0.46), w - 1, h - 1], radius=max(3, h // 4), fill=255)
    bumps = [
        (0.21, 0.56, 0.21, 0.44),
        (0.43, 0.38, 0.24, 0.36),
        (0.68, 0.44, 0.22, 0.40),
        (0.83, 0.60, 0.15, 0.34),
        (0.10, 0.70, 0.11, 0.27),
    ]
    for fx, fy, fw, fh in bumps:
        cx, cy = fx * w, fy * h
        rx, ry = fw * w, fh * h
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
    return mask


def draw_cloud(img: Image.Image, x: int, y: int, w: int, h: int, top, body, shade, seed: int = 0):
    mask = cloud_mask(w, h, seed)
    mp = mask.load()
    px = img.load()
    iw, ih = img.size
    for yy in range(h):
        for xx in range(w):
            if mp[xx, yy] == 0:
                continue
            tx, ty = x + xx, y + yy
            if not (0 <= tx < iw and 0 <= ty < ih):
                continue
            # 底部 3 行阴影；顶部边缘（上一行不在遮罩里）用亮色
            if yy > h - 4 or (yy > h * 0.72 and threshold(tx, ty) > 0.60):
                c = shade
            elif yy <= 2 or (yy > 0 and mp[xx, max(0, yy - 2)] == 0) or threshold(tx, ty + 20) > 0.93:
                c = top
            else:
                c = body
            # 抖动交界
            if c == body:
                if yy > h * 0.55 and threshold(tx, ty) > 0.70:
                    c = shade
                elif yy < h * 0.4 and threshold(tx, ty + 7) > 0.82:
                    c = top
            px[tx, ty] = c


def draw_rainbow(img: Image.Image, cx: int, cy: int, outer: int, band: int, colors):
    px = img.load()
    w, h = img.size
    for y in range(max(0, cy - outer), cy + 1):
        for x in range(cx - outer, cx + outer + 1):
            if not (0 <= x < w and 0 <= y < h):
                continue
            d = math.hypot(x - cx, y - cy)
            k = (outer - d) / band
            if 0 <= k < len(colors):
                px[x, y] = colors[int(k)]


def draw_hill(img: Image.Image, top_fn, top_color, deep_color, highlight=None):
    px = img.load()
    w, h = img.size
    for x in range(w):
        top = int(round(top_fn(x)))
        for y in range(max(0, top), h):
            t = (y - top) / max(1, h - top)
            c = mix(top_color, deep_color, min(1.0, t * 1.05))
            px[x, y] = tuple(clamp8(v + (threshold(x, y) - 0.5) * 14) for v in c)
        if highlight and 0 <= top < h:
            px[x, top] = highlight
            if top + 1 < h and threshold(x, top) > 0.5:
                px[x, top + 1] = tuple(int(v) for v in mix(highlight, top_color, 0.45))


def draw_flower(img: Image.Image, x: int, y: int, color, center=(255, 234, 154)):
    px = img.load()
    w, h = img.size
    petal = ((0, -1), (0, 1), (-1, 0), (1, 0))
    for dx, dy in petal:
        if 0 <= x + dx < w and 0 <= y + dy < h:
            px[x + dx, y + dy] = color
    px[x, y] = center


def draw_door(img: Image.Image):
    px = img.load()
    w, h = img.size
    # 先给门周围罩上一层抖动的暖光
    gx, gy = 312, 148
    for y in range(78, 212):
        for x in range(236, 392):
            d = math.hypot((x - gx) / 70, (y - gy) / 62)
            if d < 1 and 0 <= x < w and 0 <= y < h:
                a = (1 - d) ** 1.8 * 0.52
                if a > threshold(x, y) * 0.9:
                    px[x, y] = tuple(int(v) for v in mix(px[x, y], (255, 229, 160), 0.62))

    ink = (50, 33, 68)
    frame = (251, 232, 184)
    frame_shade = (214, 176, 120)
    leaf = (247, 222, 162)

    def rect(x0, y0, x1, y1, color):
        for yy in range(y0, y1 + 1):
            for xx in range(x0, x1 + 1):
                if 0 <= xx < w and 0 <= yy < h:
                    px[xx, yy] = color

    # 门框（深色外沿 → 奶油色内框）
    rect(287, 105, 337, 186, ink)
    rect(282, 100, 342, 106, ink)
    rect(285, 101, 339, 104, (113, 78, 116))
    rect(289, 107, 335, 184, frame)
    rect(289, 107, 335, 109, (255, 244, 205))
    rect(333, 110, 335, 184, frame_shade)
    # 门扇
    rect(293, 110, 331, 184, ink)
    for yy in range(111, 184):
        t = (yy - 111) / 72
        c = mix((253, 236, 184), (238, 205, 137), t)
        if yy > 140 and threshold(305, yy) > 0.72:
            c = mix(c, (250, 226, 169), 0.6)
        for xx in range(294, 331):
            px[xx, yy] = tuple(int(v) for v in c)
    # 门扇上的竖木纹
    for xx in (301, 311, 322):
        for yy in range(140, 181, 2):
            if threshold(xx, yy) > 0.34:
                px[xx, yy] = (221, 188, 125)
    # 门窗：一小块彩虹晚霞
    rect(298, 114, 325, 139, ink)
    stripes = [(255, 166, 184), (255, 205, 165), (255, 235, 168), (178, 227, 184), (163, 205, 235), (190, 184, 239)]
    for yy in range(116, 138):
        idx = min(len(stripes) - 1, (yy - 116) // 4)
        for xx in range(300, 324):
            if threshold(xx + idx, yy) > 0.055:
                px[xx, yy] = stripes[idx]
    # 窗框高光
    for xx in range(300, 324, 3):
        px[xx, 139] = (255, 244, 206)
    # 下方的门芯板
    rect(302, 146, 323, 177, (185, 147, 96))
    rect(304, 148, 321, 175, (248, 219, 154))
    rect(304, 148, 321, 150, (255, 236, 184))
    # 门上的小爱心贴纸
    heart = ((1, 0), (3, 0), (0, 1), (1, 1), (2, 1), (3, 1), (4, 1), (0, 2), (1, 2), (2, 2), (3, 2), (4, 2), (1, 3), (2, 3), (3, 3), (2, 4))
    for dx, dy in heart:
        px[317 + dx, 157 + dy] = (238, 125, 158)
    px[318, 158] = (255, 183, 197)
    # 门把手
    rect(326, 149, 328, 155, (114, 72, 84))
    rect(326, 149, 327, 152, (255, 210, 111))
    px[327, 150] = (255, 245, 194)
    # 门槛与台阶
    rect(283, 185, 341, 189, ink)
    rect(286, 185, 338, 186, (148, 104, 105))
    rect(300, 190, 324, 192, (255, 225, 162))
    rect(306, 193, 318, 193, (246, 207, 157))
    # 门框边的小星星
    draw_star(img, 288, 110, 1, (255, 236, 160))
    draw_star(img, 336, 119, 1, (255, 236, 160))


def make_wallpaper():
    W, H = 480, 270
    rng = random.Random(98)
    img = Image.new("RGB", (W, H), SKY_STOPS[0][1])
    px = img.load()

    # 天空
    for y in range(H):
        for x in range(W):
            px[x, y] = sky_color(x, y)

    # 星星
    star_colors = [(255, 244, 207), (255, 219, 232), (190, 236, 226), (255, 231, 174)]
    for _ in range(95):
        x, y = rng.randrange(W), rng.randrange(0, 154)
        px[x, y] = rng.choice(star_colors)
    for _ in range(16):
        x, y = rng.randrange(10, W - 10), rng.randrange(8, 123)
        draw_star(img, x, y, rng.choice((1, 2, 2, 3)), rng.choice(star_colors))

    draw_moon(img, 80, 58, 25)
    draw_rainbow(img, 312, 191, 133, 5.4, [
        (246, 164, 186), (251, 199, 167), (252, 230, 168),
        (185, 230, 190), (160, 206, 236), (186, 185, 240),
    ])

    # 云朵（先远后近）
    draw_cloud(img, 125, 92, 88, 24, (250, 231, 242), (211, 188, 234), (165, 144, 206))
    draw_cloud(img, 26, 103, 107, 28, (252, 232, 243), (203, 184, 232), (157, 139, 201))
    draw_cloud(img, 33, 137, 90, 19, (255, 225, 214), (240, 190, 207), (209, 156, 188))
    draw_cloud(img, 358, 108, 94, 24, (255, 232, 211), (242, 194, 197), (211, 159, 177))
    draw_cloud(img, 144, 44, 48, 12, (250, 233, 245), (202, 184, 232), (164, 147, 205))
    draw_cloud(img, 4, 158, 68, 17, (255, 235, 216), (249, 195, 186), (221, 159, 174))

    # 远近三层山丘
    draw_hill(img, lambda x: 150 + 11 * math.sin(x / 56 + 0.7) + 4 * math.sin(x / 20 + 1.8),
              (137, 112, 181), (83, 66, 130), (171, 143, 205))
    draw_hill(img, lambda x: 165 + 8 * math.sin(x / 45 + 2.3) + 3 * math.sin(x / 15 + 0.4),
              (70, 135, 156), (39, 93, 121), (124, 186, 192))
    draw_hill(img, lambda x: 184 + 7 * math.sin(x / 61 + 0.5) + 2 * math.sin(x / 16 + 0.2),
              (40, 95, 118), (17, 42, 70), (78, 144, 150))

    draw_door(img)

    # 前景的小花和草
    flower_colors = [(253, 173, 196), (255, 230, 152), (255, 243, 211), (188, 180, 244), (251, 170, 161)]
    placed = []
    for _ in range(34):
        x = rng.randrange(14, W - 14)
        y = rng.randrange(205, H - 8)
        if 288 <= x <= 336 and y < 202:
            continue
        if any(abs(x - ox) < 12 and abs(y - oy) < 8 for ox, oy in placed):
            continue
        placed.append((x, y))
        c = rng.choice(flower_colors)
        draw_flower(img, x, y, c)
        if rng.random() < 0.4:
            px[x, y + 2] = (118, 168, 156)
    for _ in range(50):
        x = rng.randrange(6, W - 6)
        y = rng.randrange(196, H - 3)
        c = rng.choice(((79, 146, 148), (95, 167, 155), (60, 121, 134)))
        px[x, y] = c
        if rng.random() < 0.4:
            px[x + 1, y - 1] = c
            px[x - 1, y - 1] = c

    # 右下角淡淡的水印
    pixel_text(img, 388, 250, "DREAM·98", (111, 154, 168), 1)

    OUT.mkdir(parents=True, exist_ok=True)
    big = img.resize((W * 4, H * 4), Image.Resampling.NEAREST)
    big.save(OUT / "wallpaper.png", optimize=True)
    return img


# ---------------------------------------------------------------------------
# 图标：32×32，每个像素都是手摆的色块 + 自动描边
# ---------------------------------------------------------------------------

INK = (54, 40, 78, 255)


def auto_outline(im: Image.Image, color=INK) -> Image.Image:
    """给非透明像素外围描 1px 深梅子色边（透明图上调色板玩法）。"""
    w, h = im.size
    src = im.load()
    out = im.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] != 0:
                continue
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 220:
                    dst[x, y] = color
                    break
    return out


def new_icon(size=32):
    return Image.new("RGBA", (size, size), (0, 0, 0, 0))


def rect(im, x0, y0, x1, y1, color):
    d = ImageDraw.Draw(im)
    d.rectangle([x0, y0, x1, y1], fill=color)


def poly(im, pts, color):
    ImageDraw.Draw(im).polygon(pts, fill=color)


def pset(im, x, y, color):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), color if len(color) == 4 else (*color, 255))


def drop_shadow(im, ys=(27, 28, 29), x0=5, x1=27):
    """在图标底部加一点半透明椭圆影子（不影响已有像素）。"""
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    d.ellipse([x0, min(ys), x1, max(ys)], fill=(18, 18, 46, 70))
    out = Image.alpha_composite(sh, im)
    # 保留原本完全透明的角落，但让影子只在底部空白/后方出现
    return out


def build_computer_icon():
    im = new_icon()
    # 显示器外壳
    poly(im, [(5, 3), (26, 3), (29, 6), (29, 17), (26, 20), (5, 20), (2, 17), (2, 6)], (233, 221, 198, 255))
    rect(im, 5, 4, 26, 4, (255, 246, 222, 255))
    rect(im, 3, 6, 3, 16, (255, 246, 222, 255))
    rect(im, 4, 18, 27, 19, (181, 161, 143, 255))
    rect(im, 28, 9, 28, 17, (181, 161, 143, 255))
    # 深色屏幕和内框
    rect(im, 4, 6, 27, 16, (84, 70, 104, 255))
    rect(im, 5, 7, 26, 15, (25, 38, 72, 255))
    rect(im, 5, 7, 26, 8, (36, 58, 95, 255))
    # 月牙
    crescent = ((8, 9, 11, 10), (8, 10, 10, 11), (8, 11, 10, 12), (9, 12, 10, 13), (10, 13, 11, 13))
    for x0, y0, x1, y1 in crescent:
        rect(im, x0, y0, x1, y1, (255, 221, 133, 255))
    # 星星
    for x, y, c in ((15, 10, (126, 226, 211, 255)), (20, 12, (255, 178, 204, 255)), (23, 9, (185, 196, 255, 255)),
                    (13, 13, (181, 239, 232, 255)), (18, 8, (255, 238, 191, 255))):
        pset(im, x, y, c)
    pset(im, 16, 11, (126, 226, 211, 255))
    # 屏幕上的小门（和网站的门呼应）
    rect(im, 20, 9, 23, 13, (238, 183, 154, 255))
    rect(im, 22, 9, 24, 13, (255, 226, 165, 255))
    pset(im, 22, 11, (131, 81, 95, 255))
    # 电源灯和爱心贴纸
    pset(im, 7, 18, (114, 218, 186, 255))
    pset(im, 22, 18, (240, 140, 167, 255))
    pset(im, 23, 18, (240, 140, 167, 255))
    pset(im, 22, 17, (240, 140, 167, 255))
    # 支架
    rect(im, 13, 21, 19, 22, (166, 147, 140, 255))
    rect(im, 12, 23, 20, 23, (212, 197, 177, 255))
    # 底座 + 键盘
    poly(im, [(7, 24), (25, 24), (29, 27), (29, 28), (3, 28), (3, 27)], (221, 207, 184, 255))
    rect(im, 4, 27, 28, 28, (190, 173, 154, 255))
    for row, y in enumerate((25, 26)):
        for x in range(7, 26, 2):
            if (x + row) % 3 != 0:
                pset(im, x, y, (139, 124, 136, 255))
    rect(im, 9, 27, 22, 27, (147, 131, 147, 255))
    pset(im, 25, 26, (121, 211, 186, 255))
    out = auto_outline(im)
    return drop_shadow(out, (28, 30), 3, 29)


def build_reader_icon():
    im = new_icon()
    body, hi, sh = (151, 132, 228, 255), (216, 207, 255, 255), (94, 78, 163, 255)
    # 软盘本体（右上缺角）
    poly(im, [(4, 3), (24, 3), (28, 7), (28, 28), (4, 28)], body)
    rect(im, 5, 5, 5, 24, hi)
    rect(im, 26, 10, 26, 26, sh)
    rect(im, 6, 26, 25, 27, sh)
    # 金属滑盖
    rect(im, 8, 4, 21, 12, (78, 67, 109, 255))
    rect(im, 9, 5, 20, 11, (211, 216, 232, 255))
    rect(im, 10, 6, 19, 7, (246, 247, 252, 255))
    rect(im, 14, 5, 16, 11, (95, 92, 131, 255))
    rect(im, 15, 6, 15, 10, (160, 157, 198, 255))
    # 奶油色标签
    rect(im, 7, 14, 25, 26, (77, 59, 110, 255))
    rect(im, 8, 15, 24, 25, (255, 244, 211, 255))
    # 标签上的月亮
    moon = [(12, 17), (13, 16), (14, 16), (15, 16), (16, 17), (17, 18), (17, 19), (17, 20), (16, 21), (15, 22), (14, 22), (13, 22), (12, 21)]
    for x, y in moon:
        pset(im, x, y, (99, 83, 156, 255))
    for x, y in ((14, 18), (15, 18), (16, 19), (16, 20), (15, 21), (14, 21), (13, 20), (13, 19)):
        pset(im, x, y, (255, 244, 211, 255))
    # 两颗星星
    for x, y, c in ((20, 17, (240, 145, 172, 255)), (21, 21, (241, 185, 95, 255)), (10, 23, (120, 203, 192, 255))):
        pset(im, x, y, c)
    # 标签底下的一道彩虹
    for x, c in zip(range(9, 24), [(240, 143, 171, 255), (247, 182, 125, 255), (248, 219, 123, 255), (150, 208, 164, 255), (136, 180, 225, 255), (175, 163, 227, 255)] * 3):
        pset(im, x, 24, c)
    out = auto_outline(im)
    return drop_shadow(out, (28, 30), 4, 28)


def build_notebook_icon():
    im = new_icon()
    # 封底：深紫，右侧和底部露出一点厚度
    poly(im, [(8, 3), (26, 3), (28, 5), (28, 27), (26, 29), (8, 29), (6, 27), (6, 5)], (131, 108, 198, 255))
    rect(im, 26, 7, 27, 26, (77, 60, 131, 255))
    rect(im, 8, 28, 26, 28, (77, 60, 131, 255))
    # 纸张
    rect(im, 9, 4, 25, 27, (88, 67, 127, 255))
    rect(im, 10, 5, 24, 26, (255, 247, 222, 255))
    rect(im, 11, 6, 23, 6, (255, 255, 238, 255))
    # 左边装订条 + 线圈
    rect(im, 7, 4, 9, 27, (143, 120, 207, 255))
    for y in (7, 11, 15, 19, 23, 26):
        rect(im, 5, y, 10, y + 1, (78, 62, 122, 255))
        pset(im, 6, y, (211, 201, 255, 255))
        pset(im, 8, y + 1, (106, 88, 165, 255))
    # 页面上的淡紫横线、粉色标题
    rect(im, 12, 8, 18, 9, (234, 143, 171, 255))
    pset(im, 20, 8, (248, 197, 133, 255))
    pset(im, 22, 8, (168, 149, 216, 255))
    for y in (12, 15, 18, 21, 24):
        for x in range(12, 24, 1):
            if x < 23 and ((x + y) % 5 != 0):
                pset(im, x, y, (188, 169, 212, 255))
    # 页面右下的小爱心贴纸
    for x, y in ((19, 20), (21, 20), (18, 21), (19, 21), (20, 21), (21, 21), (22, 21), (19, 22), (20, 22), (21, 22), (20, 23)):
        pset(im, x, y, (240, 142, 168, 255))
    pset(im, 20, 21, (255, 202, 211, 255))
    # 右上角的小黄星
    for x, y in ((22, 10), (23, 9), (21, 10), (23, 10), (22, 11), (22, 12)):
        pset(im, x, y, (248, 201, 104, 255))
    # 铅笔（斜放在右边）
    for i in range(9):
        x, y = 23 + i // 2, 15 + i
        if x < 29 and y < 29:
            pset(im, x, y, (247, 202, 114, 255))
            pset(im, x + 1, y, (247, 202, 114, 255))
    pset(im, 28, 24, (242, 148, 173, 255))
    out = auto_outline(im)
    return drop_shadow(out, (28, 30), 5, 28)


def build_recycle_icon():
    im = new_icon()
    # 纸篓里的纸团（稍微冒出来）
    poly(im, [(11, 5), (17, 4), (20, 8), (11, 9)], (255, 246, 224, 255))
    poly(im, [(11, 5), (15, 6), (17, 4), (14, 9), (11, 9)], (226, 214, 224, 255))
    # 桶身
    poly(im, [(7, 9), (25, 9), (22, 28), (10, 28)], (162, 218, 207, 255))
    rect(im, 9, 12, 10, 25, (214, 246, 234, 255))
    rect(im, 22, 11, 23, 26, (102, 171, 169, 255))
    for x in (13, 16, 19):
        rect(im, x, 13, x, 25, (118, 185, 181, 255))
    # 桶沿
    poly(im, [(5, 8), (27, 8), (26, 11), (6, 11)], (194, 239, 225, 255))
    rect(im, 6, 10, 26, 11, (102, 171, 169, 255))
    # 把手
    rect(im, 12, 4, 20, 5, (194, 239, 225, 255))
    rect(im, 12, 5, 20, 6, (102, 171, 169, 255))
    # 爱心贴纸
    for x, y in ((15, 16), (17, 16), (14, 17), (15, 17), (16, 17), (17, 17), (18, 17), (15, 18), (16, 18), (17, 18), (16, 19)):
        pset(im, x, y, (247, 170, 191, 255))
    pset(im, 16, 17, (255, 225, 228, 255))
    out = auto_outline(im)
    return drop_shadow(out, (28, 30), 5, 26)


def build_start_logo(size=16):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    # 四个飘动的彩色像素瓣（原创的四色“梦风车”）
    shapes = [
        ("#f18da5", [(1, 3), (5, 2), (7, 3), (7, 6), (5, 7), (1, 7)]),
        ("#f5cd6d", [(9, 2), (13, 1), (15, 2), (15, 6), (13, 7), (9, 7)]),
        ("#77c7b8", [(1, 9), (5, 8), (7, 10), (7, 13), (5, 14), (1, 14)]),
        ("#91a5ef", [(9, 9), (13, 8), (15, 10), (15, 13), (13, 14), (9, 14)]),
    ]
    for color, pts in shapes:
        c = tuple(int(color[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
        ImageDraw.Draw(im).polygon(pts, fill=c)
    return im


def build_info_icon():
    im = new_icon(16)
    rect(im, 2, 2, 13, 13, (255, 240, 197, 255))
    rect(im, 3, 1, 12, 1, (255, 250, 223, 255))
    rect(im, 3, 14, 12, 14, (188, 154, 119, 255))
    # 蓝色问号
    for x, y in ((6, 5), (7, 4), (8, 4), (9, 4), (10, 5), (10, 6), (9, 7), (8, 8), (8, 9)):
        pset(im, x, y, (85, 95, 163, 255))
    pset(im, 8, 11, (85, 95, 163, 255))
    return auto_outline(im)


def build_power_icon():
    im = new_icon(16)
    rect(im, 2, 2, 13, 13, (193, 109, 130, 255))
    rect(im, 3, 3, 12, 3, (232, 155, 171, 255))
    rect(im, 2, 11, 13, 12, (145, 74, 102, 255))
    # 电源符号
    for x, y in ((7, 4), (8, 4), (6, 5), (9, 5), (5, 6), (5, 8), (6, 9), (9, 9), (10, 8), (10, 6), (7, 7), (8, 7), (7, 8), (8, 8)):
        pset(im, x, y, (255, 242, 223, 255))
    return auto_outline(im, (86, 40, 62, 255))


def build_cursor():
    raw = [
        "k............",
        "kk...........",
        "kwk..........",
        "kwwk.........",
        "kwwwk........",
        "kwwwwk.......",
        "kwwwwwk......",
        "kwwwwwwk.....",
        "kwwwwwwwk....",
        "kwwwwwwwwk...",
        "kwwwwwwwwwk..",
        "kwwwwwwwwwwk.",
        "kwwwwwkkkkkkk",
        "kwwkwwk......",
        "kwk.kwwk.....",
        "kk..kwwk.....",
        "k....kwwk....",
        ".....kwwk....",
        "......kk.....",
    ]
    im = Image.new("RGBA", (14, 20), (0, 0, 0, 0))
    for y, row in enumerate(raw):
        for x, ch in enumerate(row):
            if ch == "k":
                im.putpixel((x, y), (45, 31, 65, 255))
            elif ch == "w":
                im.putpixel((x, y), (255, 249, 235, 255))
    canvas = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    canvas.paste(im, (0, 0))
    canvas.save(OUT / "cursor-arrow.png")


# ---------------------------------------------------------------------------
# 卡背
# ---------------------------------------------------------------------------

def make_card_back():
    # 4:5，和网页里的卡片外框完全一致，不拉伸
    W, H = 210, 263
    im = Image.new("RGB", (W, H), (30, 31, 77))
    px = im.load()
    top, bottom = (26, 29, 75), (58, 40, 101)
    for y in range(H):
        for x in range(W):
            t = y / (H - 1)
            c = mix(top, bottom, t)
            px[x, y] = tuple(clamp8(v + (threshold(x, y) - 0.5) * 16) for v in c)

    rng = random.Random(1998)
    # 背景细星
    for _ in range(118):
        x, y = rng.randrange(W), rng.randrange(H)
        c = rng.choice(((104, 97, 163), (86, 91, 151), (124, 106, 176), (70, 87, 142)))
        px[x, y] = c
    # 外框：淡紫边 + 深色内线 + 奶油点线
    border = (197, 186, 241)
    for i in range(7):
        for x in range(W):
            px[x, i] = border
            px[x, H - 1 - i] = border
        for y in range(H):
            px[i, y] = border
            px[W - 1 - i, y] = border
    for i in range(7, 10):
        for x in range(W):
            px[x, i] = (26, 24, 56)
            px[x, H - 1 - i] = (26, 24, 56)
        for y in range(H):
            px[i, y] = (26, 24, 56)
            px[W - 1 - i, y] = (26, 24, 56)
    for x in range(12, W - 12):
        if x % 6 < 3:
            px[x, 12] = (228, 210, 154)
            px[x, H - 13] = (228, 210, 154)
    for y in range(12, H - 12):
        if y % 6 < 3:
            px[12, y] = (228, 210, 154)
            px[W - 13, y] = (228, 210, 154)

    # 四角的星光
    for cx, cy in ((23, 23), (W - 24, 23), (23, H - 24), (W - 24, H - 24)):
        for d in range(-4, 5):
            px[cx + d, cy] = (245, 223, 163)
            px[cx, cy + d] = (245, 223, 163)
        px[cx, cy] = (255, 247, 220)
        for dx, dy in ((-2, -2), (2, -2), (-2, 2), (2, 2)):
            px[cx + dx, cy + dy] = (153, 144, 219)

    # 标题 DREAM
    pixel_text(im, 60, 23, "DREAM", (248, 235, 176), 3)

    # 拱门轮廓
    acx, acy = W // 2, 132
    for y in range(50, 214):
        for x in range(22, W - 22):
            # 椭圆环（竖长）
            d = ((x - acx) / 63) ** 2 + ((y - acy) / 75) ** 2
            if 0.86 <= d <= 1.0 or 0.80 <= d <= 0.82:
                px[x, y] = (178, 168, 235) if d > 0.84 else (112, 101, 182)
            if d < 0.80:
                # 拱门内部：更深一点的夜空
                if threshold(x, y) > 0.5:
                    px[x, y] = (27, 29, 79)
    # 拱门内的月牙
    mcx, mcy, mr = acx + 4, 126, 33
    for y in range(mcy - mr, mcy + mr + 1):
        for x in range(mcx - mr, mcx + mr + 1):
            if (x - mcx) ** 2 + (y - mcy) ** 2 <= mr * mr:
                # 用偏移圆挖出月牙
                if (x - (mcx + 16)) ** 2 + (y - (mcy - 9)) ** 2 > (mr - 4) ** 2:
                    px[x, y] = (255, 233, 165)
    # 月牙上的小睡脸
    for x, y in ((84, 118), (85, 119), (86, 120), (87, 120), (88, 119), (89, 118),
                 (100, 117), (101, 118), (102, 119), (103, 119), (104, 118), (105, 117)):
        px[x, y] = (126, 94, 90)
    for x, y in ((81, 128), (82, 128), (83, 128), (103, 127), (104, 127), (105, 127)):
        px[x, y] = (244, 176, 155)
    # 拱门里的小星星和一条小路
    for cx, cy, arm in ((67, 95, 3), (145, 102, 2), (66, 156, 2), (148, 158, 3), (116, 71, 2)):
        draw_star(im, cx, cy, arm, (255, 235, 180))
    for i in range(12):
        x = acx + round(5 * math.sin(i / 3.5))
        y = 170 + i * 3
        if i % 2 == 0:
            px[x, y] = (255, 228, 162)
            px[x + 1, y] = (255, 228, 162)

    # 下方小门（轮廓）
    door_outline = (18, 18, 48)
    dx0, dx1, dy0, dy1 = acx - 13, acx + 13, 219, 238
    for yy in range(dy0, dy1 + 1):
        for xx in range(dx0, dx1 + 1):
            px[xx, yy] = door_outline
    for yy in range(dy0 + 3, dy1 - 1):
        for xx in range(dx0 + 3, dx1 - 2):
            px[xx, yy] = (247, 223, 161) if not (yy < dy0 + 10 and (xx + yy) % 4 == 0) else (255, 237, 187)
    px[dx1 - 5, (dy0 + dy1) // 2] = (239, 130, 160)
    px[dx1 - 5, (dy0 + dy1) // 2 + 1] = (160, 94, 108)
    # 底部菱星
    for x in (W // 2 - 24, W // 2 + 24):
        for dx, dy in ((0, -2), (0, 2), (-2, 0), (2, 0), (0, 0)):
            px[x + dx, 243 + dy] = (198, 186, 242)
    px[W // 2, 243] = (255, 231, 166)

    big = im.resize((W * 2, H * 2), Image.Resampling.NEAREST)
    big.save(OUT / "card-back.png", optimize=True)
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ICONS.mkdir(parents=True, exist_ok=True)
    make_wallpaper()
    make_card_back()
    builders = {
        "computer": build_computer_icon,
        "reader": build_reader_icon,
        "notebook": build_notebook_icon,
        "recycle": build_recycle_icon,
    }
    for name, fn in builders.items():
        fn().save(ICONS / f"{name}.png", optimize=True)
    build_start_logo().save(ICONS / "logo.png", optimize=True)
    build_info_icon().save(ICONS / "info.png", optimize=True)
    build_power_icon().save(ICONS / "power.png", optimize=True)
    build_cursor()
    print("generated:", ", ".join(sorted(p.name for p in OUT.rglob("*") if p.is_file())))


if __name__ == "__main__":
    main()

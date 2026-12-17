#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成主界面「三件旧物」的手绘 SVG 素材。

运行：python tools/build-room-art.py
输出：assets/room/computer.svg、notebook.svg、console.svg

这些图由脚本生成只是方便调整重复元素（键帽、纸页条纹、像素图案）；
网页运行时不需要 Python，直接使用 assets/room/ 里的静态 SVG。
"""

from __future__ import annotations

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "room"
OUT.mkdir(parents=True, exist_ok=True)

INK = "#563a4f"
INK_SOFT = "#76566a"


def fmt(n: float) -> str:
    text = f"{n:.2f}".rstrip("0").rstrip(".")
    return "0" if text == "-0" else text


def esc(text: str) -> str:
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def rect(x, y, w, h, rx=0, fill="none", stroke=None, sw=0, extra=""):
    attrs = [f'x="{fmt(x)}"', f'y="{fmt(y)}"', f'width="{fmt(w)}"', f'height="{fmt(h)}"']
    if rx:
        attrs.append(f'rx="{fmt(rx)}"')
    attrs.append(f'fill="{fill}"')
    if stroke:
        attrs.append(f'stroke="{stroke}" stroke-width="{fmt(sw)}"')
    if extra:
        attrs.append(extra)
    return "<rect " + " ".join(attrs) + "/>"


def circle(cx, cy, r, fill="none", stroke=None, sw=0, extra=""):
    attrs = [f'cx="{fmt(cx)}"', f'cy="{fmt(cy)}"', f'r="{fmt(r)}"', f'fill="{fill}"']
    if stroke:
        attrs.append(f'stroke="{stroke}" stroke-width="{fmt(sw)}"')
    if extra:
        attrs.append(extra)
    return "<circle " + " ".join(attrs) + "/>"


def ellipse(cx, cy, rx, ry, fill="none", stroke=None, sw=0, extra=""):
    attrs = [f'cx="{fmt(cx)}"', f'cy="{fmt(cy)}"', f'rx="{fmt(rx)}"', f'ry="{fmt(ry)}"', f'fill="{fill}"']
    if stroke:
        attrs.append(f'stroke="{stroke}" stroke-width="{fmt(sw)}"')
    if extra:
        attrs.append(extra)
    return "<ellipse " + " ".join(attrs) + "/>"


def path(d, fill="none", stroke=None, sw=0, extra=""):
    attrs = [f'd="{d}"', f'fill="{fill}"']
    if stroke:
        attrs.append(f'stroke="{stroke}" stroke-width="{fmt(sw)}" stroke-linecap="round" stroke-linejoin="round"')
    if extra:
        attrs.append(extra)
    return "<path " + " ".join(attrs) + "/>"


def text(x, y, content, size, fill=INK, family=None, weight="700", anchor="start", extra=""):
    family = family or "'Courier New', Courier, monospace"
    return (
        f'<text x="{fmt(x)}" y="{fmt(y)}" font-family="{family}" font-size="{fmt(size)}" '
        f'font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" {extra}>{esc(content)}</text>'
    )


def star_path(cx, cy, outer, inner, points=5, rotation=-90):
    coords = []
    for i in range(points * 2):
        radius = outer if i % 2 == 0 else inner
        angle = math.radians(rotation + i * 180 / points)
        coords.append((cx + math.cos(angle) * radius, cy + math.sin(angle) * radius))
    return "M " + " L ".join(f"{fmt(x)} {fmt(y)}" for x, y in coords) + " Z"


# ---------------------------------------------------------------------------
# 1. 旧电脑
# ---------------------------------------------------------------------------

def stitch_bunny_pattern():
    """25 × 25 的小像素：一只蜷着睡觉的奶油色兔子。返回合并过横向连续的 rect 列表。"""
    cols, rows = 25, 25
    grid = [["" for _ in range(cols)] for _ in range(rows)]

    def put(c, r, color):
        if 0 <= c < cols and 0 <= r < rows:
            grid[r][c] = color

    def mirrored_pairs(left_cols, r, color):
        for c in left_cols:
            put(c, r, color)
            put(cols - 1 - c, r, color)

    # 两只长耳朵（先画在后面，耳根会被脑袋盖住）。
    for r in range(0, 12):
        if r == 0:
            cols_inner = [6, 7, 8]
        else:
            cols_inner = [5, 6, 7, 8]
        mirrored_pairs(cols_inner, r, "W")
    for r in range(1, 9):
        mirrored_pairs([6, 7], r, "P")

    # 圆滚滚的身体，藏在脑袋后面。
    for r in range(rows):
        for c in range(cols):
            dx = (c - 12) / 7.2
            dy = (r - 21.6) / 5.0
            if dx * dx + dy * dy <= 1:
                put(c, r, "W")

    # 脑袋。
    for r in range(rows):
        for c in range(cols):
            dx = (c - 12) / 8.8
            dy = (r - 13.6) / 7.5
            if dx * dx + dy * dy <= 1:
                put(c, r, "W")

    # 脑门上的几撮软毛。
    for c, r in [(11, 6), (12, 6), (12, 7), (11, 7)]:
        put(c, r, "W")

    # 闭着的眼睛（两道弯弯的小月牙）。
    for c, r in [(7, 14), (8, 13), (9, 14), (15, 14), (16, 13), (17, 14)]:
        put(c, r, "K")
    # 腮红。
    for c in (5, 6, 18, 19):
        put(c, 16, "B")
    # 小鼻子与嘴巴。
    put(11, 15, "N")
    put(12, 15, "N")
    put(12, 16, "N")
    put(12, 17, "K")
    put(11, 18, "K")
    put(13, 18, "K")
    # 前爪。
    for c in (8, 9, 15, 16):
        put(c, 22, "S")
    for c in (9, 15):
        put(c, 23, "S")
    # 压在脸颊边的一小块粉色爱心贴纸。
    for c, r in [(19, 10), (20, 9), (21, 9), (22, 10), (20, 11), (21, 11), (21, 12)]:
        put(c, r, "H")

    # 把右下边缘压暗一点，像素小人立刻有了体积。
    base = [row[:] for row in grid]
    for r in range(rows):
        for c in range(cols):
            if base[r][c] != "W":
                continue
            below = base[r + 1][c] if r + 1 < rows else ""
            right = base[r][c + 1] if c + 1 < cols else ""
            below_right = base[r + 1][c + 1] if r + 1 < rows and c + 1 < cols else ""
            if below != "W" or below_right != "W":
                grid[r][c] = "w"
            elif right != "W":
                grid[r][c] = "w"

    colors = {
        "W": "#fff0da",
        "w": "#e9cbd8",
        "P": "#f5a9bd",
        "K": "#432c52",
        "B": "#f4a3b8",
        "N": "#e4849f",
        "S": "#f8c4d0",
        "H": "#f08ca8",
    }

    parts = []
    cell = 8
    for r in range(rows):
        c = 0
        while c < cols:
            color = grid[r][c]
            if not color:
                c += 1
                continue
            start = c
            while c < cols and grid[r][c] == color:
                c += 1
            parts.append(rect(start * cell, r * cell, (c - start) * cell, cell, fill=colors[color]))
    return "".join(parts)


def computer_screen():
    """显示器玻璃里的夜：星、月、睡兔和三个 Z。"""
    s = []
    s.append('<g clip-path="url(#screenClip)">')
    s.append(rect(234, 105, 372, 254, 17, "url(#screenSky)"))
    s.append(ellipse(268, 330, 190, 120, "url(#screenRose)"))
    s.append(ellipse(560, 140, 180, 130, "url(#screenBlue)"))
    s.append(ellipse(418, 260, 128, 110, "url(#bunnyGlow)"))

    # 稀疏的像素星星。
    stars = [
        (262, 150, 4), (286, 178, 3), (306, 128, 5), (338, 154, 3), (360, 122, 4),
        (392, 142, 3), (444, 126, 4), (474, 160, 3), (504, 132, 5), (528, 176, 3),
        (566, 196, 4), (586, 146, 3), (254, 232, 3), (282, 258, 4), (304, 210, 3),
        (560, 248, 4), (584, 286, 3), (566, 318, 4), (256, 306, 3), (274, 338, 4),
        (506, 332, 3), (458, 344, 4), (304, 320, 3), (588, 246, 3), (332, 186, 4),
    ]
    star_colors = ["#ffe7a8", "#fff3da", "#f6b9d0", "#b8c6f4", "#ffe7a8", "#fff3da"]
    for i, (x, y, size) in enumerate(stars):
        s.append(rect(x, y, size, size, fill=star_colors[i % len(star_colors)], extra='shape-rendering="crispEdges" opacity=".9"'))

    # 十字形闪光像素。
    for x, y, u, color in [(310, 240, 3, "#ffe8a3"), (534, 214, 3, "#ffe8a3"), (486, 118, 3, "#f5bdd1"), (368, 302, 2.5, "#c1ccf5"), (562, 164, 2.5, "#fff0da")]:
        s.append(
            f'<g fill="{color}" shape-rendering="crispEdges" opacity=".95">'
            + rect(x + u, y, u, u, fill=color)
            + rect(x, y + u, u, u, fill=color)
            + rect(x + u, y + u, u, u, fill=color)
            + rect(x + 2 * u, y + u, u, u, fill=color)
            + rect(x + u, y + 2 * u, u, u, fill=color)
            + "</g>"
        )

    # 像素月牙：一个大圆减去偏一点的圆，用矩形格拼出来。
    moon = []
    for r in range(15):
        for c in range(15):
            x, y = c - 7, r - 7
            inside = x * x + y * y <= 48
            cut = (x - 3.2) ** 2 + (y + 1.4) ** 2 <= 40
            if inside and not cut:
                moon.append((c, r))
    s.append(f'<g transform="translate(266 124)" fill="#ffe6a0" shape-rendering="crispEdges" opacity=".96">')
    for c, r in moon:
        s.append(rect(c * 5, r * 5, 5, 5, fill="#ffe6a0"))
    s.append("</g>")
    s.append(ellipse(303, 155, 52, 46, "url(#moonHalo)"))

    # 睡兔。
    s.append('<g transform="translate(320 150)" shape-rendering="crispEdges">')
    s.append(stitch_bunny_pattern())
    s.append("</g>")

    # 三个从小到大的 Z。
    def z_shape(x, y, u, color, opacity=1.0):
        rows = ["11111", "00010", "00100", "01000", "11111"]
        out = [f'<g transform="translate({fmt(x)} {fmt(y)})" fill="{color}" shape-rendering="crispEdges" opacity="{opacity}">']
        for r, line in enumerate(rows):
            c = 0
            while c < 5:
                if line[c] == "0":
                    c += 1
                    continue
                start = c
                while c < 5 and line[c] == "1":
                    c += 1
                out.append(rect(start * u, r * u, (c - start) * u, u, fill=color))
        out.append("</g>")
        return "".join(out)

    s.append(z_shape(506, 148, 3.2, "#ffe8ac", 0.86))
    s.append(z_shape(530, 126, 4.2, "#f7bfd1", 0.92))
    s.append(z_shape(562, 100, 5.2, "#fff0d2", 0.96))

    # 屏幕扫描线、暗角与玻璃反光。
    s.append(rect(234, 105, 372, 254, 17, "url(#scanlines)", extra='opacity=".9"'))
    s.append(rect(234, 105, 372, 254, 17, "url(#screenVignette)"))
    s.append(path("M 236 111 L 386 105 L 300 359 L 234 359 Z", fill="url(#screenGlare)"))
    s.append(rect(234, 105, 372, 254, 17, "none", "rgba(255,250,240,.22)", 2.2))
    s.append("</g>")
    return "".join(s)


def build_computer():
    out = []
    out.append('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 760" width="840" height="760" fill="none">')
    out.append("<title>一台米白色的九十年代旧电脑</title>")
    out.append("<defs>")
    out.append("""
    <linearGradient id="shell" x1="0.05" y1="0" x2="0.82" y2="1">
      <stop offset="0" stop-color="#fcefd9"/><stop offset=".38" stop-color="#f1dabd"/>
      <stop offset=".78" stop-color="#e3c5a8"/><stop offset="1" stop-color="#d6b19f"/>
    </linearGradient>
    <linearGradient id="caseShell" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f6e6cd"/><stop offset=".5" stop-color="#ecd3b5"/>
      <stop offset="1" stop-color="#d7b49d"/>
    </linearGradient>
    <linearGradient id="keyShell" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#faeedb"/><stop offset="1" stop-color="#e3c7ab"/>
    </linearGradient>
    <linearGradient id="keyCap" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff7e8"/><stop offset="1" stop-color="#f1deca"/>
    </linearGradient>
    <linearGradient id="keyPink" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f6bcc6"/><stop offset="1" stop-color="#e695a8"/>
    </linearGradient>
    <linearGradient id="keyButter" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe9a6"/><stop offset="1" stop-color="#f1cf7f"/>
    </linearGradient>
    <linearGradient id="keyBlue" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b7c7ef"/><stop offset="1" stop-color="#96acdf"/>
    </linearGradient>
    <radialGradient id="washPink"><stop offset="0" stop-color="#ef9fb3" stop-opacity=".46"/><stop offset="1" stop-color="#ef9fb3" stop-opacity="0"/></radialGradient>
    <radialGradient id="washButter"><stop offset="0" stop-color="#ffe19a" stop-opacity=".42"/><stop offset="1" stop-color="#ffe19a" stop-opacity="0"/></radialGradient>
    <radialGradient id="washLilac"><stop offset="0" stop-color="#b2a5e0" stop-opacity=".34"/><stop offset="1" stop-color="#b2a5e0" stop-opacity="0"/></radialGradient>
    <radialGradient id="washMint"><stop offset="0" stop-color="#a4d6c2" stop-opacity=".32"/><stop offset="1" stop-color="#a4d6c2" stop-opacity="0"/></radialGradient>
    <linearGradient id="screenSky" x1="0" y1="0" x2="0.7" y2="1">
      <stop offset="0" stop-color="#1f1b45"/><stop offset=".45" stop-color="#3d3474"/>
      <stop offset=".8" stop-color="#66549a"/><stop offset="1" stop-color="#9b7ba8"/>
    </linearGradient>
    <radialGradient id="screenRose"><stop offset="0" stop-color="#f293b0" stop-opacity=".55"/><stop offset="1" stop-color="#f293b0" stop-opacity="0"/></radialGradient>
    <radialGradient id="screenBlue"><stop offset="0" stop-color="#88a9f0" stop-opacity=".45"/><stop offset="1" stop-color="#88a9f0" stop-opacity="0"/></radialGradient>
    <radialGradient id="bunnyGlow"><stop offset="0" stop-color="#ffd2d6" stop-opacity=".36"/><stop offset="1" stop-color="#ffd2d6" stop-opacity="0"/></radialGradient>
    <radialGradient id="moonHalo"><stop offset="0" stop-color="#ffe6a0" stop-opacity=".22"/><stop offset="1" stop-color="#ffe6a0" stop-opacity="0"/></radialGradient>
    <radialGradient id="screenVignette"><stop offset=".55" stop-color="#0b0824" stop-opacity="0"/><stop offset="1" stop-color="#0b0824" stop-opacity=".44"/></radialGradient>
    <linearGradient id="screenGlare" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <pattern id="scanlines" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="1.6" fill="#0a0724" opacity=".26"/>
    </pattern>
    <radialGradient id="mouseWash"><stop offset="0" stop-color="#f4c3cf" stop-opacity=".5"/><stop offset="1" stop-color="#f4c3cf" stop-opacity="0"/></radialGradient>
    <linearGradient id="underMonitor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6c465f" stop-opacity=".30"/>
      <stop offset="1" stop-color="#6c465f" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="monClip"><rect x="160" y="36" width="520" height="426" rx="34"/></clipPath>
    <clipPath id="caseClip"><rect x="116" y="446" width="586" height="128" rx="20"/></clipPath>
    <clipPath id="screenClip"><rect x="234" y="105" width="372" height="254" rx="17"/></clipPath>
    <clipPath id="boardClip"><path d="M 26 6 H 536 Q 554 6 560 24 L 586 118 Q 594 141 570 142 H 18 Q -4 142 2 119 L 20 26 Q 25 6 47 6 Z"/></clipPath>
    <clipPath id="mouseClip"><path d="M -48 10 C -48 -34 48 -34 48 10 L 45 30 C 42 48 25 54 0 54 C -25 54 -42 48 -45 30 Z"/></clipPath>
    <filter id="wobble" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency=".013 .022" numOctaves="2" seed="7" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="2" seed="9" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 .34  0 0 0 0 .22  0 0 0 0 .30  0 0 0 1.2 -.2"/>
    </filter>
    <filter id="softGlow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="5"/>
    </filter>
    """)
    out.append("</defs>")
    out.append('<g filter="url(#wobble)">')

    # ---- 线缆：先画，压在设备后面 ----
    out.append(path("M 556 606 C 606 590 610 558 600 530", stroke=INK, sw=6))
    out.append(path("M 744 646 C 730 606 778 608 797 574 C 813 542 782 516 742 505 C 706 494 694 472 700 450", stroke=INK, sw=6))
    out.append(path("M 744 646 C 730 606 778 608 797 574 C 813 542 782 516 742 505 C 706 494 694 472 700 450", stroke="#9a7589", sw=2, extra='opacity=".65"'))

    # ---- 显像管监视器 ----
    out.append(rect(172, 48, 520, 426, 34, "#b08e9f"))  # 外壳的厚度
    out.append(rect(160, 36, 520, 426, 34, "url(#shell)", INK, 6.5))
    out.append('<g clip-path="url(#monClip)">')
    out.append(ellipse(222, 392, 250, 190, "url(#washPink)"))
    out.append(ellipse(514, 82, 240, 150, "url(#washButter)"))
    out.append(ellipse(668, 296, 190, 210, "url(#washLilac)"))
    out.append(ellipse(360, 480, 280, 120, "url(#washMint)"))
    out.append(rect(160, 36, 520, 426, 34, "none", extra='filter="url(#grain)" opacity=".15"'))
    out.append("</g>")
    # 塑料壳上的手绘高光。
    out.append(path("M 187 96 C 185 70 197 54 222 52", stroke="#fff8e9", sw=6, extra='opacity=".62"'))
    out.append(path("M 630 54 C 656 57 666 70 667 90", stroke="#fff8e9", sw=5, extra='opacity=".4"'))

    # 屏幕凹槽。
    out.append(rect(206, 78, 428, 310, 36, "#7b5d78", INK, 6))
    out.append(rect(213, 85, 414, 296, 30, "none", "#a88b9d", 2.5, 'opacity=".7"'))
    out.append(rect(222, 93, 396, 280, 24, "#2d274e", INK, 6))
    out.append(computer_screen())

    # 屏幕下方：手写风铭牌、指示灯、奶油色按钮。
    out.append(text(198, 433, "DREAM·98", 23, "#82617a", weight="700", extra='letter-spacing="4.5"'))
    out.append(path("M 199 443 Q 252 447 312 442", stroke="#a88398", sw=2.2, extra='opacity=".7"'))
    out.append(circle(568, 422, 9.5, "#8e6c83", INK, 3.5))
    out.append(circle(568, 422, 4.6, "#aee7ba"))
    out.append(circle(568, 422, 12, "#b7f0c2", extra='opacity=".28" filter="url(#softGlow)"'))
    out.append(rect(590, 407, 50, 28, 9, "url(#keyButter)", INK, 4))
    out.append(path(star_path(615, 421, 7.5, 3.4), fill="#8a5c66", extra='opacity=".8"'))
    # 显示器右下与左下的小点缀：圆点螺丝、星形贴纸。
    out.append(circle(646, 443, 3.2, "#9f7d8f"))
    out.append('<g transform="translate(194 396) rotate(-11)">')
    out.append(circle(0, 0, 21, "#fffaef"))
    out.append(path(star_path(0, 0, 19, 9), fill="#f7da82", stroke=INK_SOFT, sw=3.2))
    out.append(circle(-5, -4, 1.6, "#8e6567", extra='opacity=".5"'))
    out.append("</g>")

    # ---- 主机箱 ----
    out.append(rect(128, 457, 586, 128, 22, "#b18f9f"))
    out.append(rect(116, 446, 586, 128, 20, "url(#caseShell)", INK, 6.5))
    out.append('<g clip-path="url(#caseClip)">')
    out.append(ellipse(236, 565, 210, 100, "url(#washPink)"))
    out.append(ellipse(590, 460, 220, 95, "url(#washButter)"))
    out.append(ellipse(710, 560, 140, 130, "url(#washLilac)"))
    out.append(rect(116, 446, 586, 128, 20, "none", extra='filter="url(#grain)" opacity=".16"'))
    # 显示器压在机箱上的柔和暗部。
    out.append(rect(206, 446, 438, 26, 10, "url(#underMonitor)"))
    out.append("</g>")
    out.append(path("M 140 462 H 670", stroke="#fff6e3", sw=4, extra='opacity=".5"'))

    # 软驱。
    out.append(rect(146, 478, 152, 76, 9, "#f9ecd8", INK, 4.6))
    out.append(rect(160, 490, 122, 14, 5, "#d8bfa9", "#9e7d8e", 2, 'opacity=".75"'))
    out.append(circle(166, 498, 3.2, "#e9837c"))
    out.append(rect(182, 516, 98, 11, 4, "#4a3149", INK, 3))
    out.append(rect(238, 518, 36, 3.5, 1.75, "#c9aab8", extra='opacity=".55"'))
    out.append(rect(256, 537, 24, 10, 3, "#e6ccb7", INK_SOFT, 2.2))
    out.append(path("M 265 540.5 v4.2 m -2.1 -2.1 l 2.1 2.1 l 2.1 -2.1", stroke=INK_SOFT, sw=1.6))
    out.append(text(167, 547, "3.5", 10.5, "#8d6a7e", weight="700"))

    # 光驱与它下面的手写标签。
    out.append(rect(314, 478, 174, 47, 8, "#f9ecd8", INK, 4.6))
    out.append(rect(330, 499, 140, 5.5, 2.75, "#4a3149", extra='opacity=".9"'))
    out.append(circle(464, 512, 5.2, "#e8cdb8", INK, 2.4))
    out.append(rect(330, 517, 26, 3.5, 1.75, "#b89aa9", extra='opacity=".7"'))
    out.append(text(330, 550, "dream OS 98", 16, "#8d627c", weight="700", extra='letter-spacing="1.4"'))
    out.append(path("M 330 557 Q 392 561 458 555", stroke="#c193a3", sw=2, extra='opacity=".65"'))

    # 散热格栅。
    for i in range(8):
        out.append(rect(510 + i * 12.2, 482, 5.6, 38, 2.8, "#a78291", extra='opacity=".78"'))
    out.append(rect(510, 530, 94, 5, 2.5, "#a78291", extra='opacity=".5"'))
    out.append(rect(510, 540, 62, 5, 2.5, "#a78291", extra='opacity=".5"'))

    # 电源键与灯。
    out.append(rect(628, 480, 48, 31, 8, "url(#keyButter)", INK, 4.6))
    out.append(path("M 652 488 v8.5 a6.2 6.2 0 1 0 -0.1 -11.5", stroke=INK, sw=3, extra='opacity=".8"'))
    out.append(circle(653, 536, 5.4, "#a7dfb1", INK, 3))
    out.append(text(632, 557, "PWR", 10, "#8d687b", weight="700", extra='letter-spacing="1.5"'))

    # 机箱上的爱心贴纸。
    out.append('<g transform="translate(488 548) rotate(8)">')
    out.append('<path d="M 0 12 C -15 -2 -28 12 -14 24 L 0 36 L 14 24 C 28 12 15 -2 0 12 Z" fill="#fffaef" stroke="none" transform="scale(1.12) translate(-1 -3)"/>')
    out.append(path("M 0 12 C -15 -2 -28 12 -14 24 L 0 36 L 14 24 C 28 12 15 -2 0 12 Z", fill="#f2a3b6", stroke=INK_SOFT, sw=3.2))
    out.append(path("M -8 13 Q -13 15 -15 20", stroke="#fff1dd", sw=2.4, extra='opacity=".72"'))
    out.append("</g>")

    # ---- 键盘 ----
    out.append('<g transform="translate(38 600) rotate(-1.2 290 70)">')
    out.append('<path d="M 26 6 H 536 Q 554 6 560 24 L 586 118 Q 594 141 570 142 H 18 Q -4 142 2 119 L 20 26 Q 25 6 47 6 Z" fill="url(#keyShell)" stroke="' + INK + '" stroke-width="6.5" stroke-linejoin="round"/>')
    out.append('<g clip-path="url(#boardClip)">')
    out.append(ellipse(200, 130, 220, 80, "url(#washPink)"))
    out.append(ellipse(470, 30, 220, 100, "url(#washButter)"))
    out.append(ellipse(590, 110, 120, 80, "url(#washLilac)"))
    out.append('<rect x="0" y="0" width="610" height="150" fill="none" filter="url(#grain)" opacity=".14"/>')
    out.append("</g>")
    out.append('<path d="M 45 12 Q 285 4 530 11" stroke="#fffaf0" stroke-width="3.8" stroke-linecap="round" opacity=".55"/>')

    rows = [
        (12, 38, 532, 16.5, 3.6,
         ["ESC", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", "⏻"],
         [1] * 14, {0: "pink", 13: "butter"}),
        (31.8, 34, 538, 16.5, 3.4,
         ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "back"],
         [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.55], {}),
        (51.6, 30, 545, 16.5, 3.3,
         ["tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"],
         [1.4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.35], {}),
        (71.4, 26, 551, 16.5, 3.2,
         ["caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "enter"],
         [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.95], {11: "butter"}),
        (91.2, 22, 558, 16.5, 3.1,
         ["shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "shift"],
         [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.05], {}),
        (111, 18, 565, 16.5, 3.1,
         ["ctrl", "fn", "alt", "", "alt", "fn", "ctrl"],
         [1.45, 1.05, 1.15, 5.1, 1.15, 1.05, 1.45], {3: "blue", 0: "lilac", 6: "lilac"}),
    ]
    fills = {
        "cream": "url(#keyCap)",
        "pink": "url(#keyPink)",
        "butter": "url(#keyButter)",
        "blue": "url(#keyBlue)",
        "lilac": "#d5c4e8",
    }
    for y, left, right, h, gap, labels, weights, special in rows:
        total = sum(weights)
        usable = (right - left) - gap * (len(labels) - 1)
        x = left
        for i, (label, weight) in enumerate(zip(labels, weights)):
            w = usable * weight / total
            kind = special.get(i, "cream")
            out.append(rect(x, y, w, h, 4.2, fills[kind], "#6a4a60", 2.8))
            # 键帽上沿的一抹亮光。
            out.append(rect(x + 2.6, y + 1.9, max(w - 5.2, 1), 2.1, 1.05, "#fffaf0", extra='opacity=".33"'))
            if label and label != "⏻":
                size = 8.4 if len(label) > 1 else 9.8
                if label in ("ESC", "enter", "shift", "caps", "tab", "back", "ctrl", "alt", "fn"):
                    size = 6.9
                color = "#5a3a50" if kind != "cream" else "#765568"
                out.append(text(x + w / 2, y + h * 0.66, label, size, color, weight="700", anchor="middle", extra='letter-spacing=".1"'))
            elif label == "⏻":
                out.append(f'<g transform="translate({fmt(x + w / 2)} {fmt(y + h * 0.57)})" fill="none" stroke="{INK}" stroke-width="1.8" stroke-linecap="round"><path d="M 0 -4 V 0.4 M -2.9 -2 A 3.7 3.7 0 1 0 2.9 -2"/></g>')
            # 空格键的小爱心。
            if y == 111 and label == "":
                out.append(f'<path d="M {fmt(x + w / 2)} {fmt(y + 8.8)} c -2.6 -1.8 -4.4 0.4 -2.4 2.3 l 2.4 2.1 l 2.4 -2.1 c 2 -1.9 0.2 -4.1 -2.4 -2.3 Z" fill="{INK}" opacity=".55"/>')
            x += w + gap
    out.append("</g>")

    # ---- 鼠标 ----
    out.append('<g transform="translate(738 676) rotate(-8)">')
    out.append('<path d="M -48 10 C -48 -34 48 -34 48 10 L 45 30 C 42 48 25 54 0 54 C -25 54 -42 48 -45 30 Z" fill="#d8b09f" transform="translate(6 8)" stroke="' + INK + '" stroke-width="6.5"/>')
    out.append('<path d="M -48 10 C -48 -34 48 -34 48 10 L 45 30 C 42 48 25 54 0 54 C -25 54 -42 48 -45 30 Z" fill="url(#shell)" stroke="' + INK + '" stroke-width="6.5" stroke-linejoin="round"/>')
    out.append('<g clip-path="url(#mouseClip)">')
    out.append(ellipse(-12, -4, 50, 36, "url(#mouseWash)"))
    out.append('<rect x="-55" y="-40" width="110" height="100" filter="url(#grain)" opacity=".14"/>')
    out.append("</g>")
    # 左右键的分缝与滚轮。
    out.append(path("M 0 -30 V -5", stroke=INK, sw=3.6))
    out.append(path("M -43 4 Q 0 -13 43 4", stroke=INK, sw=3.6))
    out.append(rect(-8, -27, 16, 23, 8, "#c594a4", INK, 3.6))
    out.append(path("M -2 -21 V -11", stroke="#fff3e3", sw=2.4, extra='opacity=".7"'))
    out.append(path("M 36 -14 C 41 -10 44 -2 44 4", stroke="#fff8e9", sw=4.5, extra='opacity=".55"'))
    # 鼠标上的小爱心。
    out.append(f'<path d="M 2 24 c -6 -4.2 -11 1 -6 5.6 l 6 5.4 l 6 -5.4 c 5 -4.6 0 -9.8 -6 -5.6 Z" fill="#f2a3b6" stroke="{INK_SOFT}" stroke-width="2.6" transform="rotate(-8 2 28)"/>')
    out.append("</g>")

    # ---- 显示器右上角的便利贴 ----
    out.append('<g transform="translate(640 14) rotate(7)">')
    out.append(rect(5, 8, 108, 96, 5, "rgba(82,51,70,.20)"))
    out.append(rect(0, 0, 108, 96, 5, "#ffe8a1", INK, 4.6))
    out.append(path("M 108 72 L 83 96 L 108 96 Z", fill="#f3cd78", stroke=INK, sw=4))
    out.append(path("M 10 20 Q 38 16 68 18", stroke="#fff6d4", sw=4, extra='opacity=".6"'))
    out.append(text(13, 39, "今晚", 25, "#654153", "'KaiTi', 'STKaiti', 'Kaiti SC', 'Microsoft YaHei', sans-serif", "700", extra='letter-spacing="2"'))
    out.append(text(13, 78, "好梦", 34, "#654153", "'KaiTi', 'STKaiti', 'Kaiti SC', 'Microsoft YaHei', sans-serif", "700", extra='letter-spacing="1"'))
    out.append(path(star_path(86, 50, 10.5, 4.6), fill="#e79bae", stroke="#8e5d70", sw=2.4))
    # 半透明和纸胶带。
    out.append('<g transform="rotate(-4 54 2)">')
    out.append(rect(23, -12, 62, 23, 2.5, "#f5bcc8", extra='opacity=".86"'))
    out.append(path("M 30 -8 L 30 7 M 38 -9 L 38 9 M 78 -7 L 78 8", stroke="#fff7ee", sw=2, extra='opacity=".5"'))
    out.append("</g>")
    out.append("</g>")

    out.append("</g>")  # wobble
    out.append("</svg>")
    return "\n".join(out)


# ---------------------------------------------------------------------------
# 2. 手绘记事本
# ---------------------------------------------------------------------------

HAND = "'KaiTi', 'STKaiti', 'Kaiti SC', 'Microsoft YaHei', sans-serif"


def notebook_tape(x, y, w, h, fill, rotation, stripe="#fff8ee", stripes=6):
    """一段半透明和纸胶带：斜纹、两端轻微的不规则感。"""
    s = [f'<g transform="rotate({fmt(rotation)} {fmt(x + w / 2)} {fmt(y + h / 2)})" opacity=".92">']
    s.append(rect(x, y, w, h, 2.5, fill))
    for i in range(1, stripes):
        lx = x + w * i / (stripes + 1)
        s.append(path(f"M {fmt(lx)} {fmt(y + 2)} L {fmt(lx + h * 0.34)} {fmt(y + h - 2)}", stroke=stripe, sw=3, extra='opacity=".55"'))
    s.append(path(f"M {fmt(x + 2)} {fmt(y + 2)} H {fmt(x + w - 2)}", stroke="#fff", sw=1.8, extra='opacity=".32"'))
    s.append("</g>")
    return "".join(s)


def hand_star(cx, cy, r, fill, rotation=-12, sw=3.0):
    return (
        f'<g transform="rotate({fmt(rotation)} {fmt(cx)} {fmt(cy)})">'
        + path(star_path(cx, cy, r, r * 0.46, 4, -90), fill=fill, stroke=INK_SOFT, sw=sw)
        + "</g>"
    )


def little_bunny_face(cx, cy, s=1.0):
    """记事本里用蜡笔画的小兔头（实心、圆润，和电脑里的像素兔不同）。"""
    g = [f'<g transform="translate({fmt(cx)} {fmt(cy)}) scale({fmt(s)})">']
    g.append(f'<ellipse cx="-8" cy="-16" rx="5.2" ry="12" fill="#fff4de" stroke="{INK}" stroke-width="3.2"/>')
    g.append(f'<ellipse cx="8" cy="-16" rx="5.2" ry="12" fill="#fff4de" stroke="{INK}" stroke-width="3.2"/>')
    g.append('<ellipse cx="-8" cy="-16" rx="2.3" ry="7.4" fill="#f4a8ba"/>')
    g.append('<ellipse cx="8" cy="-16" rx="2.3" ry="7.4" fill="#f4a8ba"/>')
    g.append(f'<ellipse cx="0" cy="1" rx="15.5" ry="13.2" fill="#fff4de" stroke="{INK}" stroke-width="3.2"/>')
    g.append(f'<circle cx="-5.4" cy="0" r="1.9" fill="{INK}"/><circle cx="5.4" cy="0" r="1.9" fill="{INK}"/>')
    g.append('<ellipse cx="-10" cy="4.4" rx="3.1" ry="1.8" fill="#f4a8ba"/>')
    g.append('<ellipse cx="10" cy="4.4" rx="3.1" ry="1.8" fill="#f4a8ba"/>')
    g.append('<path d="M 0 3.3 l -1.8 2.4 h 3.6 Z" fill="#d97f96"/>')
    g.append(f'<path d="M 0 5.7 q -2 3.2 -4.5 1.6 M 0 5.7 q 2 3.2 4.5 1.6" fill="none" stroke="{INK}" stroke-width="2" stroke-linecap="round"/>')
    g.append("</g>")
    return "".join(g)


def notebook_cloud(cx, cy, s=1.0):
    """绘本里的云朵：几团奶油色填实，边缘带一条不十分规整的梅子色描边。"""
    puffs = [(-25, 4, 17), (25, 4, 17), (-10, -7, 19), (11, -10, 21), (0, 6, 20)]
    g = [f'<g transform="translate({fmt(cx)} {fmt(cy)}) scale({fmt(s)})">']
    for px, py, pr in puffs:
        g.append(circle(px, py + 1, pr, "#fffaf0", INK, 4.4))
    for px, py, pr in puffs:
        g.append(circle(px, py, pr - 2.3, "#fffaf0"))
    g.append(path("M -30 13 Q -14 18 3 14 Q 19 17 33 12", stroke="#c2a8bd", sw=2.4, extra='opacity=".55"'))
    g.append("</g>")
    return "".join(g)


def notebook_rainbow(cx, cy):
    s = []
    bands = [
        (82, "#ea98ae"),
        (68.5, "#f1af8f"),
        (55, "#efd17f"),
        (41.5, "#9dd0b4"),
        (28, "#93b0e2"),
        (15, "#bea5dc"),
    ]
    for radius, color in bands:
        s.append(path(f"M {fmt(cx - radius)} {fmt(cy)} A {fmt(radius)} {fmt(radius)} 0 0 1 {fmt(cx + radius)} {fmt(cy)}", stroke=color, sw=11.6))
    # 彩色铅笔的纸纹：在每道颜色上轻轻叠一列断断续续的浅色短划。
    for radius, color in bands:
        s.append(path(f"M {fmt(cx - radius)} {fmt(cy)} A {fmt(radius)} {fmt(radius)} 0 0 1 {fmt(cx + radius)} {fmt(cy)}", stroke="#fffaf0", sw=2.2, extra='opacity=".34" stroke-dasharray="2 9"'))
    return "".join(s)


def notebook_doodle_inside(s):
    """装饰用的返回元素集中在这里，便于控制层叠顺序。"""
    return s


def build_notebook():
    o = []
    o.append('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 720" width="680" height="720" fill="none">')
    o.append("<title>一本画满涂鸦的手绘记事本</title>")
    o.append("<defs>")
    o.append("""
    <linearGradient id="coverGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#cdd4ee"/><stop offset=".42" stop-color="#aab5dd"/>
      <stop offset="1" stop-color="#8e98c7"/>
    </linearGradient>
    <linearGradient id="paperGrad" x1="0" y1="0" x2=".6" y2="1">
      <stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#fdf3e1"/>
      <stop offset="1" stop-color="#f8ead4"/>
    </linearGradient>
    <radialGradient id="paperPeach"><stop offset="0" stop-color="#f5b8a5" stop-opacity=".28"/><stop offset="1" stop-color="#f5b8a5" stop-opacity="0"/></radialGradient>
    <radialGradient id="paperMint"><stop offset="0" stop-color="#a5d8c3" stop-opacity=".24"/><stop offset="1" stop-color="#a5d8c3" stop-opacity="0"/></radialGradient>
    <radialGradient id="paperLilac"><stop offset="0" stop-color="#c6afe3" stop-opacity=".22"/><stop offset="1" stop-color="#c6afe3" stop-opacity="0"/></radialGradient>
    <radialGradient id="coverRose"><stop offset="0" stop-color="#f2a7ba" stop-opacity=".38"/><stop offset="1" stop-color="#f2a7ba" stop-opacity="0"/></radialGradient>
    <radialGradient id="coverButter"><stop offset="0" stop-color="#ffe69b" stop-opacity=".38"/><stop offset="1" stop-color="#ffe69b" stop-opacity="0"/></radialGradient>
    <linearGradient id="bindingShade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8b6c87" stop-opacity=".22"/><stop offset="1" stop-color="#8b6c87" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="pencilBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffeaa0"/><stop offset=".45" stop-color="#f7d376"/><stop offset="1" stop-color="#e7b75d"/>
    </linearGradient>
    <linearGradient id="ribbonGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f3abbc"/><stop offset="1" stop-color="#de7e98"/>
    </linearGradient>
    <pattern id="dotGrid" width="27" height="27" patternUnits="userSpaceOnUse">
      <circle cx="13.5" cy="13.5" r="1.45" fill="#b29dba" opacity=".55"/>
    </pattern>
    <pattern id="ruleLines" width="27" height="27" patternUnits="userSpaceOnUse">
      <path d="M 0 26.5 H 27" stroke="#b6c3dd" stroke-width="1.5" opacity=".4"/>
    </pattern>
    <clipPath id="pageClip"><rect x="152" y="108" width="384" height="494" rx="12"/></clipPath>
    <clipPath id="coverClip"><rect x="120" y="84" width="448" height="550" rx="30"/></clipPath>
    <clipPath id="scrapClip"><rect x="166" y="224" width="160" height="172" rx="4"/></clipPath>
    <clipPath id="doorWindowClip"><rect x="228" y="262" width="34" height="40" rx="3"/></clipPath>
    <filter id="nbWobble" x="-4%" y="-4%" width="108%" height="108%">
      <feTurbulence type="fractalNoise" baseFrequency=".013 .021" numOctaves="2" seed="12" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="nbGrain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".78" numOctaves="2" seed="5" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .23  0 0 0 0 .30  0 0 0 1.15 -.18"/>
    </filter>
    """)
    o.append("</defs>")
    o.append('<g filter="url(#nbWobble)">')

    # ---- 封面（下面露出厚度的暗边）----
    o.append(rect(129, 94, 448, 550, 30, "#7f88b3"))
    o.append(rect(120, 84, 448, 550, 30, "url(#coverGrad)", INK, 6.5))
    o.append('<g clip-path="url(#coverClip)">')
    o.append(ellipse(180, 590, 240, 180, "url(#coverRose)"))
    o.append(ellipse(520, 120, 220, 170, "url(#coverButter)"))
    o.append(ellipse(500, 600, 200, 150, "url(#paperLilac)"))
    o.append(rect(120, 84, 448, 550, 30, "none", extra='filter="url(#nbGrain)" opacity=".17"'))
    o.append("</g>")
    # 布面封面的缝线；大部分被纸页盖住，只在四周露出一圈虚线。
    o.append(rect(133, 97, 422, 524, 22, "none", "#f4effa", 2.8, 'stroke-dasharray="2 10" opacity=".62"'))
    o.append(path("M 148 100 Q 340 88 540 98", stroke="#fffaf3", sw=4, extra='opacity=".35"'))
    # 封面底部露出的两颗小星星。
    o.append(hand_star(155, 617, 7.5, "#ffe7a1", -14, 2.2))
    o.append(hand_star(543, 611, 6.2, "#f5b7c8", 10, 2.1))

    # ---- 书签丝带（从内页底下垂出来）----
    o.append('<g transform="rotate(2 478 640)">')
    o.append(path("M 465 594 C 462 622 470 653 464 702 L 483 685 L 500 704 C 496 665 497 623 492 594 Z", fill="url(#ribbonGrad)", stroke=INK, sw=5.4))
    o.append(path("M 477 606 C 477 638 480 656 477 677", stroke="#ffdbe3", sw=2.6, extra='opacity=".55"'))
    o.append("</g>")

    # ---- 厚厚一沓纸的侧边 ----
    o.append(rect(156, 115, 382, 494, 12, "#d9c3ad", INK, 5))
    o.append(rect(154, 112, 383, 493, 12, "#ecdbc4", "#816176", 4))
    o.append(rect(152, 108, 384, 494, 12, "url(#paperGrad)", INK, 6.2))

    # ---- 纸页底色、纸纹与圆点 ----
    o.append('<g clip-path="url(#pageClip)">')
    o.append(ellipse(210, 580, 190, 130, "url(#paperPeach)"))
    o.append(ellipse(530, 140, 190, 160, "url(#paperMint)"))
    o.append(ellipse(500, 520, 160, 150, "url(#paperLilac)"))
    o.append(rect(152, 108, 384, 494, fill="url(#ruleLines)", extra='opacity=".46"'))
    o.append(rect(152, 108, 384, 494, fill="url(#dotGrid)", extra='opacity=".4"'))
    o.append(rect(152, 108, 384, 60, fill="url(#bindingShade)"))
    o.append(rect(152, 108, 384, 494, 0, "none", extra='filter="url(#nbGrain)" opacity=".14"'))
    # 左侧一条浅粉色的页边线。
    o.append(path("M 181 138 V 589", stroke="#eebbc2", sw=2.2, extra='opacity=".58"'))
    o.append("</g>")

    # ---- 页面内容：标题 ----
    o.append('<g transform="rotate(-1.6 340 170)">')
    o.append(text(338, 183, "梦的记事本", 43, "#583a54", HAND, "700", "middle", 'letter-spacing="2.5"'))
    o.append(path("M 224 199 C 270 193 300 204 339 198 C 382 192 418 202 451 196", stroke="#e593a9", sw=4.2, extra='opacity=".9"'))
    o.append(path("M 233 207 C 280 202 306 211 345 205", stroke="#efc26d", sw=3, extra='opacity=".8"'))
    o.append("</g>")
    o.append(hand_star(195, 152, 11, "#f7d983", -16, 2.4))
    o.append(hand_star(480, 160, 8.2, "#f2aebf", 15, 2.2))
    o.append(circle(204, 187, 3, "#b7a5df"))
    o.append(circle(463, 139, 2.8, "#9fcfc0"))

    # ---- 左上：用和纸胶带贴着一张蜡笔画小门 ----
    o.append('<g transform="rotate(-3.6 246 310)">')
    o.append(rect(170, 229, 160, 172, 4, "rgba(86,58,79,.16)"))
    o.append(rect(166, 224, 160, 172, 4, "#fff9e9", INK, 4.4))
    o.append('<g clip-path="url(#scrapClip)">')
    o.append(ellipse(286, 268, 72, 62, "url(#paperMint)"))
    o.append(ellipse(190, 362, 74, 66, "url(#paperPeach)"))
    o.append("</g>")

    # 铅笔纹理的小门。
    o.append(rect(213, 250, 64, 126, 5, "#dca88b", "#604057", 4.4))
    o.append(rect(219, 256, 52, 54, 3, "#e9bfa3", "#604057", 3))
    o.append(path("M 220 290 l 3 -7 M 262 300 l 3 -7 M 218 366 l 3 -9 M 270 365 l 2 -8 M 223 344 l 2 -6 M 266 312 l 2 -5", stroke="#f9dfcb", sw=2.2, extra='opacity=".7"'))
    o.append(rect(228, 262, 34, 40, 3, "#7e9dd9", "#604057", 3))
    o.append('<g clip-path="url(#doorWindowClip)">')
    o.append(path("M 228 295 Q 238 281 248 294", stroke="#f7d580", sw=3.2))
    o.append(path("M 232 299 Q 242 288 252 299", stroke="#f3a8bc", sw=3))
    o.append(circle(259, 280, 2, "#ffe8a1"))
    o.append(circle(237, 275, 1.6, "#ffe8a1"))
    o.append(little_bunny_face(246, 289, 0.53))
    o.append("</g>")
    o.append(rect(222, 320, 46, 42, 3, "#e9bfa3", "#604057", 3))
    o.append(path("M 228 348 l 3 -7 M 262 352 l 3 -7", stroke="#f9dfcb", sw=2.2, extra='opacity=".65"'))
    o.append(circle(270, 337, 4.7, "#f2cd7e", "#604057", 2.8))
    o.append(hand_star(224, 355, 6.4, "#f7da83", -14, 2))
    o.append(path("M 302 260 l 3.1 6.6 7.2.9 -5.2 4.9 1.3 7.1 -6.4 -3.4 -6.4 3.4 1.3 -7.1 -5.2 -4.9 7.2 -.9 Z", fill="#f7d77d", stroke=INK_SOFT, sw=2.4))
    o.append(f'<path d="M 305 366 c -5.4 -3.8 -10 1 -5.5 5.2 l 5.5 4.8 l 5.5 -4.8 c 4.5 -4.2 -.1 -9 -5.5 -5.2 Z" fill="#ef98ad" stroke="{INK_SOFT}" stroke-width="2.4" transform="rotate(8 305 372)"/>')
    # 贴画上方的薄荷色和纸胶带。
    o.append(notebook_tape(202, 213, 88, 25, "#9ed3c0", -7, "#fff8e8", 7))
    o.append("</g>")
    o.append('<g transform="rotate(-2 250 426)">')
    o.append(text(176, 421, "第 7 页，那扇门还在。", 21, "#7d5b75", HAND, "700", extra='letter-spacing=".4"'))
    o.append("</g>")

    # ---- 右上：蜡笔彩虹与两朵云 ----
    o.append('<g transform="rotate(1.2 447 290)">')
    o.append(notebook_rainbow(447, 326))
    o.append(notebook_cloud(391, 323, 0.62))
    o.append(notebook_cloud(503, 323, 0.62))
    o.append("</g>")
    o.append(hand_star(517, 242, 7.5, "#f5d47d", 18, 2.1))
    o.append(hand_star(377, 256, 5.6, "#f1a6bc", -9, 2))
    o.append('<text x="432" y="385" font-family="' + HAND.replace('"', "") + '" font-size="19.5" font-weight="700" fill="#7d5b75" text-anchor="middle" transform="rotate(1 432 380)">雨停以后，会有彩虹。</text>')

    # ---- 下半页：手写的三件小事 ----
    o.append('<g transform="rotate(.7 337 500)">')
    o.append(text(187, 461, "今天的小事：", 26, "#a35d79", HAND, "700", extra='letter-spacing="1.2"'))
    o.append(path("M 187 470 Q 220 473 248 469 Q 275 466 300 471", stroke="#e8b6b6", sw=3.2, extra='opacity=".8"'))
    todos = [
        (500, "给窗台上的星星浇点水", True),
        (537, "和路过的兔子说晚安", True),
        (574, "等一扇门，轻轻打开", False),
    ]
    for baseline, label, checked in todos:
        bx, by = 187, baseline - 23
        o.append(rect(bx, by, 24, 24, 5.5, "#fff8e8", "#684860", 3.4))
        if checked:
            o.append(path(f"M {bx + 4.4} {by + 12.4} L {bx + 10.2} {by + 18.4} L {bx + 20} {by + 5.6}", stroke="#d27b94", sw=4.6))
        else:
            # 还没打勾的方框里，轻轻画一颗小点，像笔尖犹豫了一下。
            o.append(circle(bx + 12, by + 12.5, 1.7, "#d9a3ad", extra='opacity=".85"'))
        o.append(text(224, baseline, label, 25, "#5c4059", HAND, "700", extra='letter-spacing=".8"'))
    o.append("</g>")

    # 纸上的另外几粒彩色铅笔点与小涂鸦。
    o.append(circle(179, 486, 2.8, "#a8c9eb"))
    o.append(circle(512, 414, 2.6, "#f0b7c8"))
    o.append(hand_star(492, 450, 6, "#f3cd7d", 8, 1.9))
    o.append(f'<path d="M 477 554 q 6 -6.4 11.4 -1.6 q 5.4 -4.8 11.4 1.6 q -5.4 8.2 -11.4 12.4 q -6 -4.2 -11.4 -12.4 Z" fill="none" stroke="#d58fa5" stroke-width="2.6" stroke-linejoin="round" opacity=".8"/>')
    o.append(path("M 179 561 q 4 -7 8 0 q 5 -9 10 -1", stroke="#ddb06d", sw=2.4, extra='opacity=".8"'))

    # ---- 右下角的折角 ----
    o.append(path("M 536 566 Q 519 589 500 602 L 525 602 Q 536 602 536 591 Z", fill="#f1dfc8", stroke=INK, sw=4.8))
    o.append(path("M 524 582 Q 529 589 531 598", stroke="#ccb19f", sw=2.2, extra='opacity=".6"'))

    # ---- 顶部线圈：一圈压着一圈的小小金属弹簧 ----
    centers = [177 + i * 33 for i in range(11)]
    for cx in centers:
        o.append(ellipse(cx + 1.8, 133, 10.2, 8.4, "rgba(91,62,80,.2)"))
        o.append(ellipse(cx, 128.5, 5.3, 6.2, "#6d516e", INK, 2.2))
    for cx in centers:
        o.append(rect(cx - 11.5, 70, 23, 67, 11.5, "none", INK, 9.2))
        o.append(rect(cx - 11.5, 70, 23, 67, 11.5, "none", "#d9c9df", 4.1))
        o.append(path(f"M {cx - 6.4} 80 Q {cx - 5.2} 76 {cx - 2.2} 75", stroke="#fffaf4", sw=2.6, extra='opacity=".85"'))
        o.append(path(f"M {cx + 5} 124 Q {cx + 7} 126 {cx + 8.4} 127", stroke="#9180a2", sw=2.2, extra='opacity=".8"'))

    # ---- 右上角的和纸胶带（压在封面上，也盖住一点点线圈）----
    o.append('<g transform="translate(487 92) rotate(-21)">')
    o.append(rect(0, 0, 108, 31, 2.5, "#f5b9c6", extra='opacity=".9"'))
    for i in range(1, 12):
        lx = i * 9
        o.append(path(f"M {lx} 2 L {lx + 9} 29", stroke="#fff5e9", sw=2.4, extra='opacity=".55"'))
    o.append(path("M 3 3 H 104", stroke="#fff", sw=1.8, extra='opacity=".35"'))
    o.append("</g>")

    # ---- 别在左上角的一枚小回形针 ----
    o.append('<g transform="rotate(24 170 206)">')
    o.append(path("M 164 181 V 218 Q 164 231 172.5 231 Q 181 231 181 218 V 188 Q 181 176 172.5 176 Q 164 177 164 187 V 219", stroke=INK, sw=6.6, extra='opacity=".95"'))
    o.append(path("M 164 181 V 218 Q 164 231 172.5 231 Q 181 231 181 218 V 188 Q 181 176 172.5 176 Q 164 177 164 187 V 219", stroke="#f1b4c2", sw=3.1))
    o.append("</g>")

    # ---- 一支靠在封面下沿的铅笔 ----
    o.append('<g transform="rotate(-11 186 675)">')
    # 铅笔的软阴影。
    o.append(path("M 30 691 L 96 702 L 327 702 Q 334 690 326 679", stroke="rgba(83,55,77,.22)", sw=5, extra='transform="translate(1 5)"'))
    # 笔尖的木头与石墨。
    o.append(path("M 22 678 L 64 661 Q 55 677 64 695 Z", fill="#f0c997", stroke=INK, sw=5.6))
    o.append(path("M 22 678 L 41 671 Q 38 678 41 684 Z", fill="#553a4e", stroke=INK, sw=4.2))
    # 笔杆。
    o.append(rect(62, 660, 206, 37, 5, "url(#pencilBody)", INK, 5.8))
    o.append(path("M 70 667 H 262", stroke="#fff6c6", sw=3.2, extra='opacity=".65"'))
    o.append(path("M 68 688 H 260", stroke="#c8934f", sw=2.6, extra='opacity=".55"'))
    # 笔杆上的小涂鸦。
    o.append(path(star_path(122, 678, 9, 4.2), fill="#e99aaf", extra='opacity=".82"'))
    o.append(path(star_path(220, 681, 6.4, 3), fill="#fff1bf", stroke="#c39954", sw=1.8))
    # 金属箍与橡皮。
    o.append(rect(256, 657, 27, 43, 3, "#d6c8d9", INK, 5))
    o.append(path("M 264 663 V 694 M 272 663 V 694", stroke="#a595ac", sw=2.4))
    o.append(path("M 277 660 H 307 Q 320 661 320 678 Q 320 696 307 696 H 277 Z", fill="#f2a3b5", stroke=INK, sw=5.8))
    o.append(path("M 284 665 Q 291 663 296 664", stroke="#ffd6df", sw=3.2, extra='opacity=".76"'))
    o.append("</g>")

    o.append("</g>")  # nbWobble
    o.append("</svg>")
    return "\n".join(o)


# ---------------------------------------------------------------------------
# 3. 复古掌上游戏机
# ---------------------------------------------------------------------------

PIXEL_FONT = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    " ": ["00000"] * 7,
}


def pixel_text_rects(content, x, y, u, color, gap=1.0, opacity=1.0):
    """用 5×7 的点阵字拼小屏幕上的字，返回 (svg 片段, 宽度)。"""
    parts = [f'<g fill="{color}" shape-rendering="crispEdges" opacity="{opacity}">']
    cursor = x
    for ch in content:
        glyph = PIXEL_FONT[ch]
        for r, line in enumerate(glyph):
            c = 0
            while c < 5:
                if line[c] == "0":
                    c += 1
                    continue
                start = c
                while c < 5 and line[c] == "1":
                    c += 1
                parts.append(rect(cursor + start * u, y + r * u, (c - start) * u, u, fill=color))
        cursor += (5 + (1.4 if ch == " " else gap)) * u if ch != " " else 4.2 * u
    parts.append("</g>")
    return "".join(parts), cursor - x


def pixel_text_width(content, u, gap=1.0):
    width = 0
    for ch in content:
        width += (4.2 if ch == " " else 5 + gap) * u
    return width - (gap * u if content and content[-1] != " " else 0)


def console_door():
    """小屏幕中央的一扇像素门，门里是彩虹兔——和开屏的门呼应。"""
    cols, rows = 22, 30
    grid = [["." for _ in range(cols)] for _ in range(rows)]

    def put(c, r, color):
        if 0 <= c < cols and 0 <= r < rows:
            grid[r][c] = color

    F, W, w, d, B, b, S, P, Q, Y, K, H = "F", "W", "w", "d", "B", "b", "S", "P", "Q", "Y", "K", "H"

    # 门框：圆角、金黄色的贴纸描边，深色屏幕上才亮得起来。
    for c in range(6, 16):
        put(c, 0, F)
    for c in range(4, 18):
        put(c, 1, F)
    for r in range(1, 29):
        put(4, r, F)
        put(17, r, F)
    for c in range(4, 18):
        put(c, 28, F)
    for c in range(5, 17):
        put(c, 29, F)
    for r in range(2, 28):
        for c in range(5, 17):
            put(c, r, W)
    for r in range(2, 28):
        put(16, r, w)
    for r in range(3, 28, 4):
        put(15, r, w)
    # 门板顶端的提亮。
    for c in (6, 7, 8, 9):
        put(c, 2, F)
    put(5, 3, F)

    # 上半部的窗。
    for r in range(5, 17):
        for c in range(6, 16):
            put(c, r, d)
    for r in range(6, 16):
        for c in range(7, 15):
            put(c, r, B)

    # 蓝色夜空里的几粒亮点。
    for c, r in [(7, 7), (8, 14), (14, 7), (12, 6), (13, 15)]:
        put(c, r, Y if (c + r) % 2 else b)

    # 像素小兔：两只竖耳、圆脸、闭着的眼睛和粉鼻子。
    for c in (8, 9, 12, 13):
        put(c, 7, S)
    put(9, 8, P); put(12, 8, P)
    for c in (8, 9, 12, 13):
        put(c, 9, S)
    for c in range(8, 14):
        put(c, 10, S)
    for c in range(7, 15):
        put(c, 11, S)
    for c in (7, 8, 14, 13):
        put(c, 12, Q)
    for c in range(8, 14):
        put(c, 12, S)
    put(8, 12, Q); put(14, 12, Q)
    put(9, 12, P); put(10, 12, P)
    put(8, 11, K); put(13, 11, K)
    for c in (8, 9, 12, 13):
        put(c, 13, S)
    put(10, 13, w); put(11, 13, w)
    for c in (9, 10, 11, 12):
        put(c, 14, S)
    put(8, 15, Y); put(13, 15, Y)

    # 门把手和下半部的护板。
    put(15, 14, Y); put(16, 14, Y); put(15, 15, Y); put(16, 15, Y)
    for r in range(19, 27):
        for c in range(7, 15):
            put(c, r, d)
    for r in range(20, 26):
        for c in range(8, 14):
            put(c, r, W)
    for c in range(8, 14):
        put(c, 20, w)
        put(c, 25, w)
    # 护板中央一颗歪歪的粉色小爱心。
    for c, r in [(10, 22), (11, 22), (9, 23), (10, 23), (11, 23), (12, 23), (9, 24), (10, 24), (11, 24), (12, 24), (10, 25), (11, 25)]:
        put(c, r, H)
    # 门板底部的小星光。
    put(6, 23, Y)
    put(15, 11, Y)
    for c, r in [(5, 8), (6, 14), (15, 4), (15, 25)]:
        if grid[r][c] == W or grid[r][c] == w:
            put(c, r, w)

    colors = {
        "F": "#ffe3a2", "W": "#f3c5b2", "w": "#d99dac", "d": "#7a5176",
        "B": "#6387d6", "b": "#8ea9ea", "S": "#fff3df", "P": "#f38faf",
        "Q": "#ffd0c9", "Y": "#ffe487", "K": "#53395f", "H": "#ff9bb6",
    }
    parts = [rect(0, 0, cols * 3.05, rows * 3.05, fill="none")]
    for r in range(rows):
        c = 0
        while c < cols:
            color = grid[r][c]
            if color == ".":
                c += 1
                continue
            start = c
            while c < cols and grid[r][c] == color:
                c += 1
            parts.append(rect(start * 3.05, r * 3.05, (c - start) * 3.05, 3.05, fill=colors[color]))
    return "".join(parts)


def console_star_sticker(cx, cy, r):
    s = [f'<g transform="rotate(-12 {fmt(cx)} {fmt(cy)})">']
    s.append(path(star_path(cx, cy, r, r * 0.49), fill="#fffaf0", stroke="#fffaf0", sw=11))
    s.append(path(star_path(cx, cy, r, r * 0.49), fill="#f7d782", stroke=INK_SOFT, sw=3.6))
    s.append(path(f"M {fmt(cx - r * 0.28)} {fmt(cy - r * 0.34)} q {fmt(r * 0.12)} {fmt(-r * 0.24)} {fmt(r * 0.3)} {fmt(-r * 0.2)}", stroke="#fff7dc", sw=2.6, extra='opacity=".8"'))
    s.append("</g>")
    return "".join(s)


def build_console():
    o = []
    o.append('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 640" width="520" height="640" fill="none">')
    o.append("<title>一台冒着小星星的薄荷色复古掌机</title>")
    o.append("<defs>")
    o.append("""
    <linearGradient id="shellGrad" x1=".05" y1="0" x2=".9" y2="1">
      <stop offset="0" stop-color="#d9f0e2"/><stop offset=".3" stop-color="#b9e0ce"/>
      <stop offset=".72" stop-color="#9bcdbb"/><stop offset="1" stop-color="#83b6aa"/>
    </linearGradient>
    <linearGradient id="cartGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffefb0"/><stop offset="1" stop-color="#f0c978"/>
    </linearGradient>
    <linearGradient id="dpadGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#806b91"/><stop offset=".45" stop-color="#5b486d"/><stop offset="1" stop-color="#473758"/>
    </linearGradient>
    <linearGradient id="btnRose" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#ffc6d2"/><stop offset=".45" stop-color="#f3a0b5"/><stop offset="1" stop-color="#df829e"/>
    </linearGradient>
    <linearGradient id="btnButter" x1=".2" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="#fff0b5"/><stop offset=".45" stop-color="#f8d88f"/><stop offset="1" stop-color="#e9bc6e"/>
    </linearGradient>
    <linearGradient id="btnSlate" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b9b3df"/><stop offset="1" stop-color="#8c84bd"/>
    </linearGradient>
    <linearGradient id="charmGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff0b2"/><stop offset="1" stop-color="#f1b978"/>
    </linearGradient>
    <linearGradient id="conSky" x1="0" y1="0" x2=".35" y2="1">
      <stop offset="0" stop-color="#171737"/><stop offset=".42" stop-color="#2c2a63"/>
      <stop offset=".8" stop-color="#5a4386"/><stop offset="1" stop-color="#a5649c"/>
    </linearGradient>
    <radialGradient id="conRose"><stop offset="0" stop-color="#ff8eb3" stop-opacity=".55"/><stop offset="1" stop-color="#ff8eb3" stop-opacity="0"/></radialGradient>
    <radialGradient id="conBlue"><stop offset="0" stop-color="#7e9ce8" stop-opacity=".38"/><stop offset="1" stop-color="#7e9ce8" stop-opacity="0"/></radialGradient>
    <radialGradient id="doorHalo"><stop offset="0" stop-color="#ffd38a" stop-opacity=".52"/><stop offset=".55" stop-color="#ffbb8d" stop-opacity=".2"/><stop offset="1" stop-color="#ffbb8d" stop-opacity="0"/></radialGradient>
    <radialGradient id="conVignette"><stop offset=".55" stop-color="#0b0824" stop-opacity="0"/><stop offset="1" stop-color="#0b0824" stop-opacity=".46"/></radialGradient>
    <linearGradient id="conGlare" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="shellRose"><stop offset="0" stop-color="#f5a1b9" stop-opacity=".38"/><stop offset="1" stop-color="#f5a1b9" stop-opacity="0"/></radialGradient>
    <radialGradient id="shellButter"><stop offset="0" stop-color="#ffeb9c" stop-opacity=".44"/><stop offset="1" stop-color="#ffeb9c" stop-opacity="0"/></radialGradient>
    <radialGradient id="shellLilac"><stop offset="0" stop-color="#b9a5e8" stop-opacity=".35"/><stop offset="1" stop-color="#b9a5e8" stop-opacity="0"/></radialGradient>
    <radialGradient id="shellCream"><stop offset="0" stop-color="#fff8e7" stop-opacity=".55"/><stop offset="1" stop-color="#fff8e7" stop-opacity="0"/></radialGradient>
    <pattern id="conScan" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="1.55" fill="#09061d" opacity=".27"/>
    </pattern>
    <clipPath id="glassClip"><rect x="157" y="144" width="196" height="160" rx="13"/></clipPath>
    <clipPath id="shellClip"><rect x="88" y="72" width="334" height="516" rx="52"/></clipPath>
    <clipPath id="bezelClip"><rect x="134" y="120" width="242" height="224" rx="29"/></clipPath>
    <filter id="conWobble" x="-4%" y="-4%" width="108%" height="108%">
      <feTurbulence type="fractalNoise" baseFrequency=".014 .024" numOctaves="2" seed="21" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.8" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="conGrain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".76" numOctaves="2" seed="4" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 .28  0 0 0 0 .2  0 0 0 0 .3  0 0 0 1.2 -.2"/>
    </filter>
    <filter id="softLED" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="4"/></filter>
    """)
    o.append("</defs>")
    o.append('<g filter="url(#conWobble)">')

    # ---- 挂绳与星星小挂饰（先画，起点藏在机身后）----
    o.append(path("M 414 468 C 450 466 468 484 462 510 C 457 532 458 542 470 548", stroke=INK, sw=5.6))
    o.append(path("M 414 468 C 450 466 468 484 462 510 C 457 532 458 542 470 548", stroke="#f2d896", sw=2.2, extra='stroke-dasharray="2 7" opacity=".9"'))
    o.append(circle(470, 553, 6.4, "none", INK, 4.4))
    o.append(circle(470, 553, 6.4, "none", "#f4d794", 2))
    o.append('<g transform="rotate(-13 473 584)">')
    o.append(path(star_path(473, 585, 27, 13.2), fill="url(#charmGrad)", stroke=INK, sw=5.6))
    o.append(path(star_path(473, 585, 12.5, 6.4), fill="#fff1c0", stroke="#b1885f", sw=2.2, extra='opacity=".85"'))
    o.append(circle(462, 575, 2.2, "#fffbe7", extra='opacity=".85"'))
    o.append("</g>")

    # ---- 露出机身的游戏卡带 ----
    o.append('<g transform="translate(0 6) rotate(-3 240 80)">')
    o.append(rect(162, 20, 170, 112, 16, "#c39d63"))  # 卡带厚度
    o.append(rect(154, 12, 172, 110, 16, "url(#cartGrad)", INK, 6.4))
    o.append(rect(186, 2, 108, 25, 10, "#ffedac", INK, 6))
    o.append(rect(196, 9, 24, 4.2, 2.1, "#c9a761", extra='opacity=".8"'))
    o.append(rect(230, 9, 54, 4.2, 2.1, "#c9a761", extra='opacity=".8"'))
    # 标签贴纸。
    o.append(rect(177, 27, 128, 59, 8, "#fff7e7", INK, 4.2))
    # 标签上的像素心。
    heart_rows = ["01110", "11111", "11111", "01110", "00100"]
    o.append('<g transform="translate(189 38)" shape-rendering="crispEdges">')
    for r, line in enumerate(heart_rows):
        for c, ch in enumerate(line):
            if ch == "1":
                o.append(rect(c * 3.1, r * 3.1, 3.1, 3.1, fill="#ef8aa5"))
    o.append("</g>")
    o.append(text(212, 49, "DREAM", 17.8, "#6b4664", weight="700", extra='letter-spacing="1.7"'))
    o.append(text(214, 62, "梦的卡带 · 07", 13.1, "#956979", HAND, "700", extra='letter-spacing=".4"'))
    o.append(path(star_path(290, 38, 5, 2.3), fill="#e8bd62"))
    o.append(path("M 171 107 Q 226 114 302 107", stroke="#fff4c0", sw=3, extra='opacity=".42"'))
    o.append("</g>")

    # ---- 机身：厚度、正面、水彩晕染与纸纹 ----
    o.append(rect(100, 84, 334, 514, 52, "#6a9994"))
    o.append(rect(89, 75, 334, 514, 52, "#73a59c"))
    o.append(rect(88, 72, 334, 516, 52, "url(#shellGrad)", INK, 7))
    o.append('<g clip-path="url(#shellClip)">')
    o.append(ellipse(150, 290, 170, 210, "url(#shellCream)"))
    o.append(ellipse(140, 530, 185, 150, "url(#shellRose)"))
    o.append(ellipse(375, 145, 160, 150, "url(#shellButter)"))
    o.append(ellipse(390, 360, 135, 170, "url(#shellLilac)"))
    o.append(ellipse(250, 600, 250, 90, "url(#shellCream)"))
    o.append(rect(88, 72, 334, 516, 52, "none", extra='filter="url(#conGrain)" opacity=".17"'))
    o.append("</g>")
    # 塑料边缘的手绘高光。
    o.append(path("M 111 150 C 109 121 119 100 144 94", stroke="#f5fffa", sw=6, extra='opacity=".6"'))
    o.append(path("M 393 102 C 407 108 413 123 413 142", stroke="#f5fffa", sw=4.6, extra='opacity=".4"'))
    o.append(path("M 122 556 C 134 574 151 579 173 580", stroke="#fffaf1", sw=4, extra='opacity=".28"'))
    o.append(rect(99, 84, 312, 492, 43, "none", "#ecfff7", 2.8, 'opacity=".32"'))

    # ---- 屏幕：深色面框、玻璃里的像素游戏标题画面 ----
    o.append(rect(137, 124, 242, 224, 29, "#1f1c3c", extra='opacity=".35"'))
    o.append(rect(134, 120, 242, 224, 29, "#302c52", INK, 6.2))
    o.append('<g clip-path="url(#bezelClip)">')
    o.append(ellipse(168, 133, 117, 70, "url(#shellCream)"))
    o.append(rect(134, 120, 242, 224, 29, "none", extra='filter="url(#conGrain)" opacity=".15"'))
    o.append("</g>")
    o.append(rect(142, 128, 226, 208, 23, "none", "#655f8e", 2.4, 'opacity=".62"'))
    # 电源灯。
    o.append(circle(147, 131.5, 10, "#ff8b9e", extra='opacity=".28" filter="url(#softLED)"'))
    o.append(circle(147, 131.5, 4.2, "#ff9caf", INK, 2))
    o.append(circle(145.8, 130.2, 1.2, "#ffe5df", extra='opacity=".85"'))

    o.append('<g clip-path="url(#glassClip)">')
    o.append(rect(157, 144, 196, 160, 13, "url(#conSky)"))
    o.append(ellipse(177, 286, 112, 85, "url(#conRose)"))
    o.append(ellipse(335, 153, 100, 76, "url(#conBlue)"))
    # 画面背景里的零星像素星。
    for (x, y, s, c) in [(167, 160, 3, "#ffe7a4"), (341, 162, 3, "#fff0d2"), (168, 205, 2.6, "#f3b6ce"),
                         (343, 213, 3, "#ffe7a4"), (172, 254, 2.6, "#c0cbf4"), (337, 260, 2.6, "#ffe7a4"),
                         (174, 287, 3, "#fff0d2"), (336, 284, 3, "#f2b5cb"), (190, 152, 2.4, "#c1cbf3"),
                         (318, 152, 2.4, "#ffe7a4")]:
        o.append(rect(x, y, s, s, fill=c, extra='shape-rendering="crispEdges" opacity=".9"'))
    for x, y, u, c in [(178, 180, 2.2, "#ffe7a4"), (333, 182, 2.2, "#f3b6ce"), (182, 273, 2, "#fff0d2"), (326, 270, 2, "#ffe7a4")]:
        o.append(f'<g fill="{c}" shape-rendering="crispEdges"><rect x="{x}" y="{y + u}" width="{u}" height="{u}"/><rect x="{x + u}" y="{y}" width="{u}" height="{u}"/><rect x="{x + 2 * u}" y="{y + u}" width="{u}" height="{u}"/><rect x="{x + u}" y="{y + u}" width="{u}" height="{u}"/><rect x="{x + u}" y="{y + 2 * u}" width="{u}" height="{u}"/></g>')

    # 标题 DREAM。
    title = "DREAM"
    tw = pixel_text_width(title, 3.0)
    tx = 157 + (196 - tw) / 2
    title_svg, _ = pixel_text_rects(title, tx, 151.5, 3.0, "#ffe8a7")
    o.append(title_svg)

    # 门后的暖光。
    o.append(ellipse(255, 225, 72, 64, "url(#doorHalo)"))

    # 像素门。
    o.append('<g transform="translate(221.45 177.5)" shape-rendering="crispEdges">')
    o.append(console_door())
    o.append("</g>")

    # 底部的小字 PRESS START。
    prompt = "PRESS START"
    pw = pixel_text_width(prompt, 2.05)
    px = 157 + (196 - pw) / 2
    prompt_svg, _ = pixel_text_rects(prompt, px, 283, 2.05, "#ffd1df", opacity=0.96)
    o.append(prompt_svg)

    # 扫描线、暗角和弧面玻璃的反光。
    o.append(rect(157, 144, 196, 160, 13, "url(#conScan)", extra='opacity=".86"'))
    o.append(rect(157, 144, 196, 160, 13, "url(#conVignette)"))
    o.append(path("M 158 150 L 255 144 L 204 304 L 157 304 Z", fill="url(#conGlare)"))
    o.append(rect(157, 144, 196, 160, 13, "none", "rgba(255,250,240,.2)", 2))
    o.append("</g>")
    # 面框上的压痕高光与型号字。
    o.append(path("M 143 148 C 142 132 151 126 166 126", stroke="#a49bc9", sw=2.6, extra='opacity=".5"'))
    o.append(text(255, 331, "DREAM BOY", 13.5, "#a6d3d2", weight="700", anchor="middle", extra='letter-spacing="2.6" opacity=".85"'))
    o.append(circle(360, 326.5, 2.2, "#ef8ca7"))
    o.append(circle(350, 326.5, 2.2, "#f7d883"))

    # ---- 十字方向键 ----
    hx, hy, hw, hh, hr = 132, 397, 116, 38, 13
    vx, vy, vw, vh, vr = 171, 358, 38, 116, 13
    # 键底的软阴影。
    o.append(rect(hx + 2, hy + 6, hw, hh, hr, "#547e7e", extra='opacity=".45"'))
    o.append(rect(vx + 2, vy + 6, vw, vh, vr, "#547e7e", extra='opacity=".45"'))
    for box in [(hx, hy, hw, hh, hr), (vx, vy, vw, vh, vr)]:
        o.append(rect(*box, "url(#dpadGrad)", INK, 6.2))
    for box in [(hx, hy, hw, hh, hr), (vx, vy, vw, vh, vr)]:
        o.append(rect(*box, "url(#dpadGrad)"))
    o.append(path("M 142 404 Q 150 397 177 397", stroke="#bba7c8", sw=3, extra='opacity=".5"'))
    o.append(path("M 178 368 Q 180 362 190 360", stroke="#bba7c8", sw=3, extra='opacity=".45"'))
    for d, fill_ in [
        ("M 190 369 L 199 380 H 181 Z", "#cbb7d8"),
        ("M 190 463 L 181 452 H 199 Z", "#cbb7d8"),
        ("M 143 416 L 154 407 V 425 Z", "#cbb7d8"),
        ("M 237 416 L 226 407 V 425 Z", "#cbb7d8"),
    ]:
        o.append(path(d, fill=fill_, extra='opacity=".8"'))
    o.append(circle(190, 416, 5.5, "#30233f", extra='opacity=".22"'))

    # ---- A / B 圆键 ----
    for cx, cy, grad, label in [(304, 437, "btnButter", "B"), (359, 402, "btnRose", "A")]:
        o.append(circle(cx + 1.5, cy + 6, 26.5, "#4d7e79", extra='opacity=".55"'))
        o.append(circle(cx, cy, 26.5, f"url(#{grad})", INK, 6.3))
        o.append(ellipse(cx - 8, cy - 11, 10.5, 5.6, "#fffaf0", extra='opacity=".40" transform="rotate(-28 ' + fmt(cx - 8) + " " + fmt(cy - 11) + ')"'))
        o.append(text(cx, cy + 8.3, label, 23, "#5a3a50", weight="700", anchor="middle", extra='opacity=".78"'))
    # A 键右上角的一笔小亮光。
    o.append(path("M 372 380 Q 378 383 382 390", stroke="#ffd7df", sw=3.2, extra='opacity=".7"'))

    # ---- SELECT / START 斜放的小长键 ----
    o.append('<g transform="rotate(-20 250 512)">')
    for cx, label in [(212, "SELECT"), (288, "START")]:
        o.append(rect(cx - 29, 506, 58, 19, 9.5, "#557e82", extra='opacity=".42"'))
        o.append(rect(cx - 29, 501, 58, 19, 9.5, "url(#btnSlate)", INK, 4.6))
        o.append(path(f"M {cx - 19} 506 Q {cx - 8} 503 {cx + 7} 503.5", stroke="#eee8ff", sw=2.4, extra='opacity=".6"'))
        o.append(text(cx, 537, label, 10.5, "#315c63", weight="700", anchor="middle", extra='letter-spacing="1.7"'))
    o.append("</g>")

    # ---- 右下角的扬声器斜孔 ----
    o.append('<g transform="rotate(-28 340 556)" stroke="#447476" stroke-width="6.2" stroke-linecap="round" opacity=".6">')
    for i in range(5):
        yy = 540 + i * 8
        o.append(f'<path d="M 312 {yy} H 368"/>')
    o.append("</g>")
    # 扬声器孔上缘的受光细线。
    o.append('<g transform="rotate(-28 340 556)" stroke="#f0fff7" stroke-width="1.8" stroke-linecap="round" opacity=".5">')
    for i in range(5):
        yy = 536 + i * 8
        o.append(f'<path d="M 314 {yy} H 366"/>')
    o.append("</g>")

    # ---- 侧边的音量拨轮 ----
    o.append(rect(412, 243, 22, 54, 10, "#e7b982", INK, 5.6))
    o.append(path("M 420 252 V 288 M 426 250 V 290 M 432 254 V 286", stroke="#9f765f", sw=2.2, extra='opacity=".65"'))
    o.append(path("M 416 249 V 289", stroke="#fff0c9", sw=2.2, extra='opacity=".55"'))

    # ---- 小星星贴纸、螺丝与细小的装饰 ----
    o.append(console_star_sticker(154, 548, 21))
    for sx, sy in [(118, 105), (392, 105), (118, 558), (392, 557)]:
        o.append(circle(sx, sy, 5.2, "#d8eee3", INK_SOFT, 4.4, 'opacity=".8"'))
        o.append(path(f"M {sx - 2.3} {sy} h 4.6 M {sx} {sy - 2.3} v 4.6", stroke="#678d8e", sw=1.7, extra='opacity=".72"'))
    # 几粒手绘的小糖屑。
    o.append(circle(385, 527, 2.7, "#f1b5c4"))
    o.append(circle(122, 312, 2.6, "#f6d98f"))
    o.append(circle(382, 160, 2.3, "#f0b8c8"))
    o.append(path(star_path(379, 545, 5.2, 2.4), fill="#fff4d6", extra='opacity=".85"'))

    o.append("</g>")  # conWobble
    o.append("</svg>")
    return "\n".join(o)


if __name__ == "__main__":
    (OUT / "computer.svg").write_text(build_computer(), encoding="utf-8")
    (OUT / "notebook.svg").write_text(build_notebook(), encoding="utf-8")
    (OUT / "console.svg").write_text(build_console(), encoding="utf-8")
    print("wrote computer.svg, notebook.svg, console.svg")

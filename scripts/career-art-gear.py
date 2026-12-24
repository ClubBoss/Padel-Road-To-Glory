#!/usr/bin/env python3
"""Draws public/assets/career-art/gear/*.webp from the project's own painted gear (public/assets/premium-equipment), and
the same shirts as Alex wears them (public/assets/career-art/worn) from the terracotta shirt layers.

One colour and one mark per series: 1 green band, 2 blue sash, 3 clay chevron, 4 gold double chevron, as on the shoes,
the shorts and the corner mark. A power racket is a diamond, a control racket stays round. Needs Pillow and numpy.
Run: python3 scripts/career-art-gear.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = 'public/assets/premium-equipment/', 'public/assets/career-art/gear/'
LAYERS, WORN = 'public/assets/wave-x3/alex/', 'public/assets/career-art/worn/'
SERIES = {1: (96, 168, 82), 2: (62, 148, 214), 3: (206, 84, 52), 4: (226, 168, 48)}
# Keep equal to JERSEY_RGB in src/experimental/integratedMatch/wornEquipment.ts.
SHIRT = {1: (88, 146, 74), 2: (56, 130, 190), 3: (190, 82, 52), 4: (206, 158, 56)}
MARK = {1: (232, 246, 206), 2: (222, 244, 255), 3: (255, 226, 196), 4: (255, 246, 206)}
# Marks in a unit square: x to the right, y down.
SHAPES = {
    1: [[(-1.2, -.17), (1.2, -.17), (1.2, .17), (-1.2, .17)]],
    2: [[(-1.2, .72), (1.2, -.98), (1.2, -.52), (-1.2, 1.18)]],
    3: [[(-1.2, -.95), (0, .1), (1.2, -.95), (1.2, -.45), (0, .6), (-1.2, -.45)]],
    4: [[(-1.2, -1.25), (0, -.2), (1.2, -1.25), (1.2, -.88), (0, .17), (-1.2, -.88)],
        [(-1.2, -.6), (0, .45), (1.2, -.6), (1.2, -.23), (0, .82), (-1.2, -.23)]],
}


def load(name):
    return np.asarray(Image.open(f'{SRC}{name}-512.png').convert('RGBA')).astype(np.float32)


def light(a):
    return a[..., :3] @ np.array([.3, .59, .11], np.float32)


def soft(mask, radius=.8):
    return np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius)), np.float32) / 255


def orange(a):
    """Dyed parts of the source: warm and saturated. Cream trim, grip and the dark face stay out."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    top = a[..., :3].max(-1)
    sat = (top - a[..., :3].min(-1)) / np.maximum(top, 1)
    return soft((sat > .52) & (r > g * 1.22) & (g >= b * .95) & (a[..., 3] > 0))


def dye(a, mask, colour, ref=None):
    """Repaints the masked part and keeps its painted light and folds."""
    lum = light(a)
    ref = ref or np.median(lum[mask > .6])
    k = (lum / ref)[..., None]
    c = np.array(colour, np.float32)
    out = np.where(k < 1, c * (.06 + .94 * k), c + (255 - c) * np.clip((k - 1) * .55, 0, .75))
    a[..., :3] += (np.clip(out, 0, 255) - a[..., :3]) * mask[..., None]


def mark(series, cx, cy, sx, sy):
    m = Image.new('L', (1024, 1024))
    d = ImageDraw.Draw(m)
    for shape in SHAPES[series]:
        d.polygon([((cx + x * sx) * 2, (cy + y * sy) * 2) for x, y in shape], fill=255)
    return np.asarray(m.resize((512, 512), Image.LANCZOS), np.float32) / 255


def save(a, name, fill=246, turn=0):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    if turn:
        im = im.convert('RGBa').rotate(turn, Image.BICUBIC, expand=True).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    s = fill / max(im.size)
    im = im.convert('RGBa').resize((round(im.width * s), round(im.height * s)), Image.LANCZOS).convert('RGBA')
    page = Image.new('RGBA', (256, 256))
    page.paste(im, ((256 - im.width) // 2, (256 - im.height) // 2))
    page.save(f'{OUT}{name}.webp', quality=88, method=6)


def diamond(a, cx=252, cy=158, rx=128, ry=126):
    """Pulls the round head into a rounded diamond and leaves the throat and the handle where they are."""
    y, x = np.mgrid[0:512, 0:512].astype(np.float32)
    u, v = (x - cx) / rx, (y - cy) / ry
    angle = np.arctan2(u, v)  # 0 points at the handle
    c, s = np.abs(np.cos(angle)), np.abs(np.sin(angle))
    p = 1.22
    reach = 1.14 * (c ** p + s ** p) ** (-1 / p)
    hold = np.clip((np.abs(angle) - .45) / .5, 0, 1)
    k = 1 + (reach - 1) * hold * hold * (3 - 2 * hold)
    sx, sy = np.clip(cx + (x - cx) / k, 0, 510.99), np.clip(cy + (y - cy) / k, 0, 510.99)
    x0, y0 = sx.astype(int), sy.astype(int)
    fx, fy = (sx - x0)[..., None], (sy - y0)[..., None]
    b = a.copy()
    b[..., :3] *= a[..., 3:] / 255
    b = (b[y0, x0] * (1 - fx) + b[y0, x0 + 1] * fx) * (1 - fy) + (b[y0 + 1, x0] * (1 - fx) + b[y0 + 1, x0 + 1] * fx) * fy
    b[..., :3] /= np.maximum(b[..., 3:] / 255, 1 / 255)
    return b


def racket(series, role):
    a = load('backyard-rally-racket')
    y, x = np.mgrid[0:512, 0:512]
    a[(x > 278) & (y > 385)] = 0  # the strap only makes the head smaller at 38 px
    # Padding at the top gives the diamond's tip room.
    a = np.pad(a, ((24, 0), (0, 0), (0, 0)))[:512]
    if role == 'drive':
        a = diamond(a, cy=182)
    rim = orange(a)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    yy, xx = np.mgrid[0:512, 0:512]
    face = soft((r < g * 1.2) & (light(a) < 130) & (a[..., 3] > 200) & (yy < 305) & (((xx - 252) / 150) ** 2 + ((yy - 182) / 150) ** 2 < 1), .6) * (1 - rim)
    colour = np.array(SERIES[series], np.float32)
    dye(a, face, colour * .3 + np.array([16, 26, 34]))
    dye(a, face * mark(series, 252, 178, 118, 72), MARK[series], ref=52)
    dye(a, rim, SERIES[series])
    save(a, f'{series}-racket-{role}', turn=22)


def soft_goods(slot, series):
    a = load(f'backyard-rally-{slot}')
    cloth = orange(a)
    ref = float(np.median(light(a)[cloth > .6]))
    dye(a, cloth, SERIES[series], ref)
    if slot == 'jersey':
        yy, xx = np.mgrid[0:512, 0:512]
        body = soft((np.abs(xx - 256) < 104 - 14 * np.sin(np.clip((yy - 150) / 260, 0, 1) * np.pi)) & (yy > 120) & (yy < 440), 1)
        dye(a, cloth * body * mark(series, 256, 225, 110, 62), MARK[series], ref * 1.08)
    save(a, f'{series}-{slot}')


def worn(pose, series):
    a = np.asarray(Image.open(f'{LAYERS}alex-{pose}-jersey-backyard.webp').convert('RGBA')).astype(np.float32)
    # The layer is terracotta (208, 98, 42) times the painted light, so its luminance gives that light back.
    gain = light(a) / float(light(np.array([[208, 98, 42]], np.float32))[0])
    a[..., :3] = np.clip(np.array(SHIRT[series], np.float32) * gain[..., None], 0, 255)
    Image.fromarray(a.astype(np.uint8), 'RGBA').save(f'{WORN}alex-{pose}-jersey-t{series}.webp', lossless=True, method=6)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(WORN, exist_ok=True)
    for n in SERIES:
        for p in ('home', 'showcase'):
            worn(p, n)
    for n in SERIES:
        for r in ('drive', 'precision'):
            racket(n, r)
        for s in ('jersey', 'overgrip', 'wristband', 'shoes', 'shorts'):
            soft_goods(s, n)

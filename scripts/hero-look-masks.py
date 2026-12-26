#!/usr/bin/env python3
"""Finds the hair and the bare skin of the painted hero and writes one mask per picture: red is hair, green is skin.

The masks only say where a colour goes; src/experimental/heroLook paints it. Run again after the hero's art changes:
    python3 scripts/hero-look-masks.py            (needs numpy, scipy and Pillow)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ASSETS = Path(__file__).resolve().parent.parent / 'public/assets'
OUT = ASSETS / 'career-art/look'
# The outline of the face, the box of the eyebrows, the rows of the eyes, and where the sideburns begin, in pixels of each picture.
FACES = {
    'face': ('career-art/faces/alex.webp', dict(
        face=[(222, 150), (335, 150), (352, 190), (352, 232), (345, 265), (318, 316), (290, 322), (250, 308), (222, 288), (218, 262), (200, 252), (188, 236), (186, 206), (196, 198), (214, 203), (220, 190)],
        hair_to=300, skin_light=128, brow=(184, 200), eyes=(200, 218), side=(222, 342), side_to=262, thick=3, neck=(300, 196, 330))),
    'home': ('wave-x3/alex/alex-home-base.webp', dict(
        face=[(47, 24), (70, 20), (72, 30), (72, 44), (66, 54), (50, 50), (44, 46), (42, 40), (42, 30)],
        hair_to=50, skin_light=96, brow=(26, 30), eyes=(29, 34), side=(48, 71), side_to=46, thick=1)),
    'showcase': ('wave-x3/alex/alex-showcase-base.webp', dict(
        face=[(100, 44), (144, 44), (149, 62), (149, 78), (143, 96), (130, 113), (116, 113), (100, 100), (94, 88), (84, 84), (83, 70), (92, 68), (97, 60)],
        hair_to=110, skin_light=120, brow=(60, 69), eyes=(69, 76), side=(97, 146), side_to=100, thick=1)),
}
SLEEPER = 'sprites/hero_rest.png'
HAND = 'wave-x3/alex/alex-showcase-hand-front.webp'


def patches(mask, least):
    """Drops specks smaller than `least` pixels."""
    label, count = nd.label(mask, np.ones((3, 3)))
    size = nd.sum(mask, label, range(1, count + 1))
    return np.isin(label, [i + 1 for i, n in enumerate(size) if n >= least])


def read(path):
    a = np.asarray(Image.open(ASSETS / path).convert('RGBA')).astype(int)
    r, g, b, alpha = (a[..., i] for i in range(4))
    solid = alpha > 40
    warm = solid & (r > g * 1.08) & (g > b * 1.02) & (r - b > 14)
    skin_hue = (g < r * .86) & (g > r * .42) & (b < r * .80)
    return a, .299 * r + .587 * g + .114 * b, solid, warm, skin_hue


def hero(path, s):
    a, light, solid, warm, skin_hue = read(path)
    high, wide = light.shape
    y, x = np.mgrid[:high, :wide]
    shape = Image.new('L', (wide, high))
    ImageDraw.Draw(shape).polygon(s['face'], fill=1)
    face = np.asarray(shape).astype(bool)
    brow_top, brow_end = s['brow']
    eye_top, eye_end = s['eyes']
    side = (x < s['side'][0]) | (x > s['side'][1])
    below = y >= eye_top

    # Everything warm round the face is hair; inside the face only the dark locks and eyebrows are.
    hair = (y < s['hair_to']) & solid & ((~face & (warm | ((light < 70) & (a[..., 0] >= a[..., 2])))) | (face & warm & (light < s['skin_light']) & (y < brow_end)))
    hair &= ~(face & below & ~side)
    hair |= (y >= eye_top - 2) & (y < s['side_to']) & side & warm & (light < s['skin_light'] * .8)
    hair &= ~(below & (light >= s['skin_light'] * .86))
    hair = patches(hair, 12)

    skin = warm & ~hair & (light > 58) & skin_hue
    skin &= ~((y > eye_top - 1) & (y < eye_end) & face & (light < 110))
    skin |= face & warm & ~hair & (light >= 78)
    skin |= face & ~hair & ~skin & (light >= s['skin_light']) & (y < brow_top) & nd.binary_dilation(skin, iterations=2)
    # The dark outline of the jaw and the ear is thinner than hair.
    body = nd.binary_dilation(nd.binary_opening(hair, iterations=s['thick']), iterations=s['thick'] + 1)
    hair &= body | ~below
    # Light pixels where the hair meets the forehead belong to the forehead.
    for _ in range(3):
        edge = hair & (light >= s['skin_light'] * .92) & nd.binary_dilation(skin) & nd.binary_dilation(face, iterations=4)
        hair &= ~edge
        skin |= edge
    if 'neck' in s:  # The portrait's shirt has a warm trim below the neck.
        top, left, right = s['neck']
        skin &= (y < top) | ((x > left) & (x < right))
    return hair, patches(skin, 60)


def asleep():
    """The curled up hero of the old room, brought to today's hero: the same hair, and socks instead of sneakers."""
    a, light, solid, warm, skin_hue = read(SLEEPER)
    high, wide = light.shape
    y, x = np.mgrid[:high, :wide]
    face = (x >= 46) & (x < 65) & (y >= 8) & (y < 34)
    skin = patches(solid & (light > 88) & (a[..., 0] > a[..., 2] + 40) & (((x >= 46) & (y >= 8) & (y < 27)) | ((x >= 55) & (y >= 26) & (y < 34))), 12)
    hair = (x >= 47) & (y < 27) & solid & ~skin & (a[..., 0] > a[..., 2] + 6) & (light > 22) & ~(face & (y >= 13))
    skin |= solid & (x >= 46) & (x < 51) & (y >= 15) & (y < 26) & (a[..., 0] > a[..., 2] + 40)
    hair &= ~skin
    picture = a.copy().astype(float)
    picture[hair, :3] = picture[hair, :3] * 1.45 + (10, 2, -4)
    feet = solid & (light > 24) & (y >= 52) & (x < np.where(y < 61, 13, 16))
    tone = np.clip(nd.median_filter(light, 3)[feet, None] / 230, .25, 1)
    picture[feet, :3] = np.array((236, 232, 222)) * (.68 + .32 * tone)
    picture = Image.fromarray(np.clip(picture, 0, 255).astype(np.uint8), 'RGBA')
    picture.save(ASSETS / 'wave-x3/alex/alex-home-asleep.webp', lossless=True, quality=100, method=6)
    return hair, skin


def save(name, hair, skin):
    mask = np.zeros((*hair.shape, 3), np.uint8)
    mask[..., 0] = hair * 255
    mask[..., 1] = (skin & ~hair) * 255
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(mask).save(OUT / f'alex-{name}.webp', lossless=True, quality=100, method=6)
    print(name, 'hair', int(hair.sum()), 'skin', int(skin.sum()), (OUT / f'alex-{name}.webp').stat().st_size, 'bytes')


if __name__ == '__main__':
    for name, (path, spec) in FACES.items():
        save(name, *hero(path, spec))
    save('home-asleep', *asleep())
    a, light, _, warm, skin_hue = read(HAND)  # The cream grip beside the fingers is paler than skin.
    save('showcase-hand', np.zeros(light.shape, bool), patches(warm & (light > 58) & skin_hue & (a[..., 0] - a[..., 2] > 62), 60))

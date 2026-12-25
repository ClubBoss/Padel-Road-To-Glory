#!/usr/bin/env python3
"""Draws public/assets/career-art/faces/*.webp from the project's own four painted busts (Mia, Leo, Mateo, Alex).

Hair, skin, shirt, headband, beard and earrings follow each rival's older pixel portrait, so nobody turns into someone else.
Needs Pillow and numpy. Run: python3 scripts/career-art-faces.py [name ...]
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = 'public/assets/career-art/faces/'
INK = (44, 26, 24)
# Points are in the 512 px frame of the source bust. `face` keeps brows and eyes out of the hair, `beard` is the jaw line.
BASES = {
    'mia': dict(src='wave-x3/busts/bust-mia-leo-a', hair_to=300, dark=128, ear=(214, 222),
                face=[(232, 172), (262, 150), (300, 158), (345, 166), (351, 215), (330, 262), (302, 277), (262, 262), (238, 228)],
                band=[(200, 140), (250, 116), (310, 112), (366, 134), (369, 152), (312, 130), (252, 136), (203, 162)]),
    'leo': dict(src='wave-x3/busts/bust-mia-leo-b', off=-512, hair_to=232, dark=112, ear=(196, 208),
                face=[(236, 160), (270, 142), (330, 142), (348, 160), (350, 215), (330, 262), (302, 277), (262, 262), (232, 226)],
                beard=[(228, 212), (240, 226), (262, 240), (284, 238), (304, 226), (326, 230), (340, 226), (348, 206), (346, 240),
                       (330, 264), (306, 276), (282, 272), (252, 256), (232, 236)], lips=(309, 236, 26, 7),
                band=[(190, 142), (236, 118), (300, 112), (360, 126), (360, 144), (300, 130), (238, 138), (192, 162)]),
    'mateo': dict(src='wave-x8/busts/bust-mateo', off=-1024, hair_to=250, dark=92, ear=(187, 246),
                  face=[(224, 176), (262, 170), (330, 174), (352, 178), (346, 250), (330, 300), (300, 318), (250, 300), (226, 262)],
                  beard=[(222, 240), (236, 262), (254, 262), (280, 254), (312, 254), (330, 260), (346, 236), (345, 270), (330, 302),
                         (304, 318), (276, 314), (244, 294), (226, 266)], lips=(290, 270, 32, 11),
                  band=[(186, 162), (236, 138), (296, 132), (354, 146), (354, 164), (296, 150), (238, 158), (188, 182)]),
}
BASES['alex'] = dict(BASES['mateo'], src='wave-x3/busts/bust-alex', dark=118, hair_to=280)

# name: base, hair, skin, shirt, trim, extras (bun, bob, band, beard, ears)
PEOPLE = {
    'nora': ('mia', (214, 128, 52), (250, 196, 148), (128, 146, 74), (232, 212, 164), {'bun'}),
    'sam': ('leo', (92, 58, 56), (222, 148, 104), (76, 128, 110), (150, 186, 160), set()),
    'inez': ('mia', (150, 84, 50), (226, 164, 118), (76, 116, 156), (226, 198, 96), {'bun', 'ears'}),
    'dani': ('mateo', (128, 84, 48), (246, 196, 138), (124, 86, 110), (218, 192, 120), set()),
    'lina': ('mia', (128, 88, 78), (238, 176, 146), (78, 136, 150), (178, 218, 194), {'bob', 'band'}),
    'hugo': ('alex', (128, 100, 62), (226, 168, 112), (132, 134, 80), (226, 204, 148), {'beard'}),
    'rafa': ('mateo', (150, 84, 50), (248, 184, 130), (82, 140, 172), (190, 226, 246), {'band'}),
    'bea': ('mia', (150, 72, 116), (216, 158, 124), (168, 100, 138), (240, 212, 196), {'bun'}),
    'camila': ('mia', (112, 70, 50), (214, 144, 98), (172, 94, 76), (236, 170, 96), {'bob', 'ears'}),
    'diego': ('leo', (104, 68, 100), (220, 176, 130), (112, 114, 164), (222, 190, 108), set()),
    'marcos': ('leo', (76, 54, 42), (228, 168, 124), (72, 140, 120), (164, 214, 178), {'beard'}),
    'elena': ('mia', (92, 78, 96), (240, 176, 120), (104, 110, 126), (196, 160, 142), {'bob'}),
    'nadia': ('mia', (128, 92, 148), (242, 196, 160), (78, 126, 156), (184, 216, 238), {'ears'}),
    'victor': ('mateo', (62, 48, 70), (206, 140, 94), (142, 132, 188), (222, 196, 236), {'band'}),
    'valeria': ('mia', (176, 96, 112), (242, 198, 154), (160, 92, 114), (230, 200, 142), {'ears'}),
    'tomas': ('alex', (160, 116, 62), (234, 176, 134), (100, 134, 118), (230, 208, 156), set()),
    'jules': ('mia', (170, 80, 46), (252, 202, 162), (172, 58, 52), (250, 206, 124), {'bob'}),
    'ren': ('leo', (58, 64, 92), (222, 158, 122), (172, 58, 52), (250, 206, 124), {'band'}),
    'yara': ('mia', (100, 66, 92), (230, 166, 130), (46, 138, 150), (166, 244, 232), {'band'}),
    'noa': ('mateo', (96, 74, 58), (206, 148, 110), (46, 138, 150), (166, 244, 232), set()),
    'bruno': ('mateo', (72, 62, 62), (214, 146, 104), (176, 108, 76), (240, 174, 128), {'beard'}),
    'alba': ('mia', (156, 98, 56), (242, 178, 114), (88, 160, 164), (190, 232, 218), {'bun', 'band'}),
    'santi': ('leo', (122, 116, 120), (224, 166, 130), (110, 114, 188), (190, 200, 242), {'beard'}),
    'clara': ('mia', (212, 146, 72), (250, 188, 140), (208, 148, 116), (250, 214, 174), set()),
    'helena': ('mia', (176, 142, 100), (250, 206, 156), (160, 120, 86), (238, 212, 150), {'bun', 'ears'}),
    'marco': ('alex', (128, 118, 134), (222, 168, 128), (118, 98, 148), (222, 186, 110), {'beard'}),
    'aya': ('mia', (72, 78, 122), (252, 208, 172), (52, 98, 172), (254, 222, 112), {'bob'}),
    'emil': ('alex', (176, 130, 66), (234, 180, 142), (52, 98, 172), (254, 222, 112), set()),
}


def light(a):
    return a[..., :3] @ np.array([.3, .59, .11], np.float32)


def blur(mask, radius):
    return np.asarray(Image.fromarray((np.clip(mask, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius)), np.float32) / 255


def shape(points, curve=2):
    m = Image.new('L', (1024, 1024))
    ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in points], fill=255)
    return blur(np.asarray(m.resize((512, 512), Image.LANCZOS), np.float32) / 255, curve)


def dye(a, mask, colour, ref=None, soft=1.0):
    """Repaints the masked part and keeps its painted light; soft < 1 flattens that light."""
    lum = light(a)
    k = ((lum / (ref or np.median(lum[mask > .6]))) ** soft)[..., None]
    c = np.array(colour, np.float32)
    out = np.where(k < 1, c * (.05 + .95 * k), c + (255 - c) * np.clip((k - 1) * .5, 0, .7))
    a[..., :3] += (np.clip(out, 0, 255) - a[..., :3]) * mask[..., None]


def cut(a, keep):
    """Removes hair outside `keep` and closes the new edge with the bust's own dark outline."""
    solid = a[..., 3] / 255
    edge = np.clip(blur(1 - keep, 2.2) * 2.2, 0, 1) * (keep > .5) * (solid > .5)
    a[..., :3] += (np.array(INK, np.float32) - a[..., :3]) * (edge * .8)[..., None]
    a[..., 3] *= keep


def face(name):
    base, hair, skin, shirt, trim, extra = PEOPLE[name]
    b = BASES[base]
    a = np.asarray(Image.open(f'public/assets/{b["src"]}.webp').convert('RGBA')).astype(np.float32)
    yy, xx = np.mgrid[0:512, 0:512]
    r, g, bl = a[..., 0], a[..., 1], a[..., 2]
    lum, solid = light(a), a[..., 3] > 60
    top = a[..., :3].max(-1)
    sat = (top - a[..., :3].min(-1)) / np.maximum(top, 1)
    inner = shape(b['face'], 1)
    # Cloth first: orange on Mia and Leo, teal and navy on Mateo and Alex.
    if base in ('mia', 'leo'):
        cloth = solid & (yy > 285) & (r > g * 1.75) & (sat > .62)
        cloth |= solid & (yy > 420) & (r > g * 1.6) & (sat > .55) & (xx > 170) & (xx < 390)
        cream = solid & (yy > 262) & (sat < .34) & (lum > 120)
    else:
        cloth = solid & (yy > 290) & (bl > r * 1.12)
        cream = solid & (yy > 285) & (sat < .34) & (lum > 120)
    hairy = solid & (yy < b['hair_to']) & (lum < b['dark']) & (inner < .5)
    if base == 'alex':  # his lit strands are as bright as skin
        hairy |= solid & (yy < 142) & (inner < .5) & (lum < 215)
    neck = (xx > 226) & (xx < 330) & (yy > 236)
    hairy &= ~neck
    warm = solid & ~cloth & ~cream & (r > g) & (g > bl * .95) & (lum > 62)
    skinny = warm & ((inner > .5) | ~hairy)
    hair_mask, skin_mask, cloth_mask = blur(hairy, .7), blur(skinny, .7), blur(cloth, .7)
    navy = cloth & (lum < 78) & (yy < 400) if base in ('mateo', 'alex') else np.zeros_like(cloth)
    skin_ref = float(np.median(lum[skinny & (inner > .5)]))
    # Skin moves towards the portrait's tone by a gentle multiply, so lips, blush and shadow stay painted.
    now = np.median(a[skinny & (inner > .5)][:, :3], axis=0)
    gain = np.array(skin, np.float32) / now
    a[..., :3] += (np.clip(a[..., :3] * gain, 0, 255) - a[..., :3]) * skin_mask[..., None]
    dye(a, cloth_mask, shirt, ref=float(np.median(lum[cloth & ~navy])))
    dye(a, blur(cream, .7), np.array(trim, np.float32) * .4 + np.array((244, 236, 214)) * .6)
    # The dark heads carry little light of their own; a softer curve keeps strands visible in a lighter colour.
    dye(a, hair_mask, hair, ref=float(np.median(lum[hairy])) * 1.02, soft=1.0 if base in ('mia', 'alex') else .8)
    brow = blur(solid & (inner > .5) & (lum < 74) & (yy < (178 if base in ('mia', 'leo') else 200)), .6)
    a[..., :3] += (np.array(hair, np.float32) * .42 - a[..., :3]) * (brow * .7)[..., None]
    if 'beard' in extra:
        m = shape(b['beard'], 3)
        x, y, w, h = b['lips']
        m = m * (1 - np.clip(1.5 - np.hypot((xx - x) / w, (yy - y) / h) * 1.2, 0, 1)) * (a[..., 3] / 255)
        grain = 1 + .05 * np.sin(xx * .9 + yy * 1.7)
        tone = np.array(hair, np.float32) * .78 * (light(a) / (skin_ref * float(gain.mean())))[..., None] * grain[..., None]
        a[..., :3] += (np.clip(tone, 0, 255) - a[..., :3]) * (m * .84)[..., None]
    if 'bun' in extra or 'bob' in extra:
        # The pony tail goes; a bun keeps its knot as a round one, a bob keeps only what lies behind the ear.
        knot = 1 - np.clip(np.hypot((xx - 192) / 46, (yy - 98) / 46) * 12 - 11.5, 0, 1)
        tail = shape([(100, 40), (232, 40), (222, 84), (208, 120), (203, 165), (196, 200), (204, 232), (222, 262), (222, 292), (100, 292)], 2)
        if 'bob' in extra:
            tail = shape([(100, 40), (240, 40), (206, 88), (190, 128), (184, 170), (182, 205), (192, 240), (214, 262), (222, 292), (100, 292)], 3)
            knot = np.zeros_like(tail)
        tail = np.where(cloth | cream | (skinny & (xx > 190)), 0, tail)
        cut(a, np.where((yy > 292) & ~hairy, 1, np.maximum(1 - tail, knot)))
        a[..., 3] *= ~((xx < 176) & (yy > 270) & (yy < 298))  # the tip of the tail above the shoulder
    if 'band' in extra:
        m = np.clip((shape(b['band'], 5) - .5) * 5 + .5, 0, 1) * (a[..., 3] / 255)
        glow = 1.04 - .32 * np.clip((235 - xx) / 60, 0, 1) - .12 * np.clip((xx - 320) / 40, 0, 1)
        a[..., :3] += (np.clip(np.array(trim, np.float32) * glow[..., None], 0, 255) - a[..., :3]) * m[..., None]
        rim = np.clip(blur(m, 1.6) - m, 0, 1) * 1.6 + np.clip(m - blur(m, 1.6), 0, 1) * .8
        a[..., :3] += (np.array(INK, np.float32) - a[..., :3]) * np.clip(rim, 0, .85)[..., None] * (a[..., 3:] / 255)
    if 'ears' in extra:
        x, y = b['ear']
        d = np.hypot(xx - x, yy - y)
        for radius, colour in ((7, INK), (5, (238, 198, 86))):
            a[..., :3] += (np.array(colour, np.float32) - a[..., :3]) * np.clip(radius + .5 - d, 0, 1)[..., None]
    # Shown at 140 px at most, so 320 px stays sharp on a dense screen and light in a list of pairs.
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').convert('RGBa').resize((320, 320), Image.LANCZOS)
    im.convert('RGBA').save(f'{OUT}{name}.webp', quality=86, method=6)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for person in sys.argv[1:] or PEOPLE:
        face(person)

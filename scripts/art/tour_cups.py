"""Original pixel-art trophies for the four Tour cups (Open, Regional, National, World).

Drawn from code on a 64 px grid and doubled, to stand beside the club trophies from visual_world_rewards.py.
Run: python3 scripts/art/tour_cups.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'public/assets/visual-world/rewards'
INK = '#141c26'


def canvas(halo):
    im = Image.new('RGBA', (64, 64))
    d = ImageDraw.Draw(im)
    d.ellipse((9, 5, 53, 50), fill=halo + '38')
    d.ellipse((14, 53, 49, 58), fill='#08101899')
    return im, d


def base(d, dark, mid, plate, tiers=1):
    d.polygon([(17, 55), (18, 48), (46, 48), (47, 55)], fill=mid, outline=INK)
    d.line((19, 54, 45, 54), fill=dark)
    d.rectangle((25, 50, 39, 52), fill=plate)
    if tiers > 1:
        d.rectangle((22, 44, 42, 48), fill=mid, outline=INK)
        d.line((23, 47, 41, 47), fill=dark)


def sparkle(d, *spots):
    for x, y in spots:
        d.line((x - 1, y, x + 1, y), fill='#fffbe6')
        d.line((x, y - 1, x, y + 1), fill='#fffbe6')


def open_cup():
    """Bronze: a padel racket whose face is a cup rim, for the first cup of the Tour."""
    im, d = canvas('#d28b4c')
    base(d, '#3c2519', '#6e4329', '#e0a066')
    d.polygon([(28, 48), (29, 38), (35, 38), (36, 48)], fill='#a8622f', outline=INK)
    d.line((30, 40, 30, 47), fill='#dd9a5b')
    d.ellipse((17, 7, 47, 39), fill='#c77c40', outline=INK)
    d.ellipse((20, 10, 44, 36), fill='#8f4f28')
    d.arc((19, 9, 45, 37), 130, 260, fill='#f6c58b', width=2)
    for y in range(14, 34, 5):
        for x in range(24, 42, 5):
            if (x - 32) ** 2 + (y - 23) ** 2 < 112:
                d.rectangle((x, y, x + 1, y + 1), fill='#f0b070')
    sparkle(d, (18, 12), (47, 20))
    return im


def regional_cup():
    """Silver: a tall lidded cup with ring handles."""
    im, d = canvas('#a9c9dc')
    base(d, '#27343f', '#4d606e', '#d8e8f0')
    for box in ((9, 17, 23, 33), (41, 17, 55, 33)):
        d.ellipse(box, outline=INK, width=4)
        d.ellipse((box[0] + 1, box[1] + 1, box[2] - 1, box[3] - 1), outline='#b9cfdb', width=2)
    d.polygon([(28, 48), (30, 40), (34, 40), (36, 48)], fill='#8fa9b8', outline=INK)
    d.polygon([(18, 17), (46, 17), (43, 32), (37, 40), (27, 40), (21, 32)], fill='#a9c1cf', outline=INK)
    d.polygon([(21, 18), (27, 18), (27, 37), (23, 31)], fill='#f2fafd')
    d.polygon([(39, 18), (44, 18), (41, 31), (37, 37)], fill='#7892a3')
    d.rectangle((19, 24, 45, 26), fill='#3f7fa0')
    d.polygon([(19, 16), (24, 10), (40, 10), (45, 16)], fill='#c6dae5', outline=INK)
    d.line((25, 11, 30, 11), fill='#ffffff')
    d.ellipse((29, 4, 35, 10), fill='#dff24f', outline=INK)
    d.point((31, 6), fill='#ffffff')
    sparkle(d, (15, 11), (50, 13))
    return im


def national_cup():
    """Gold: a broad shield salver with a laurel."""
    im, d = canvas('#eac14c')
    base(d, '#2c1c40', '#4a3169', '#f4d467', 2)
    d.polygon([(27, 45), (30, 36), (34, 36), (37, 45)], fill='#c48a1f', outline=INK)
    d.ellipse((12, 6, 52, 41), fill='#e2ab2c', outline=INK)
    d.arc((13, 7, 51, 40), 140, 270, fill='#fff0b0', width=2)
    d.ellipse((17, 10, 47, 37), fill='#f3cb55', outline='#a8731a')
    for i, (x, y) in enumerate(((21, 27), (20, 22), (22, 17), (25, 31))):
        d.ellipse((x, y, x + 3, y + 4), fill='#3f8f5c')
        d.ellipse((61 - x, y, 64 - x, y + 4), fill='#3f8f5c')
    d.polygon([(32, 13), (35, 20), (42, 20), (36, 25), (38, 32), (32, 28), (26, 32), (28, 25), (22, 20), (29, 20)], fill='#fff4c2', outline='#a8731a')
    sparkle(d, (13, 13), (51, 13))
    return im


def world_cup():
    """The Tour's summit: a globe lifted by two golden wings."""
    im, d = canvas('#7fd6ff')
    base(d, '#0f2b3f', '#1d4e6d', '#ffe48a', 2)
    d.polygon([(26, 45), (29, 35), (35, 35), (38, 45)], fill='#d99c22', outline=INK)
    left = [(30, 38), (18, 32), (9, 14), (17, 19), (15, 9), (23, 18), (25, 27)]
    for wing, light in ((left, '#ffe99a'), ([(64 - x, y) for x, y in left], '#f2bf3d')):
        d.polygon(wing, fill=light, outline=INK)
    d.line((14, 17, 22, 29), fill='#d99c22')
    d.line((50, 17, 42, 29), fill='#b87c14')
    d.ellipse((20, 6, 44, 30), fill='#2f8fc4', outline=INK)
    d.polygon([(24, 12), (30, 9), (33, 12), (29, 17), (30, 21), (26, 22), (23, 17)], fill='#7fd07a')
    d.polygon([(35, 15), (40, 13), (42, 18), (38, 23), (35, 20)], fill='#7fd07a')
    d.polygon([(30, 25), (35, 24), (33, 28)], fill='#7fd07a')
    d.arc((21, 7, 43, 29), 180, 260, fill='#c8f0ff', width=2)
    d.polygon([(28, 6), (28, 1), (30, 3), (32, 0), (34, 3), (36, 1), (36, 6)], fill='#ffe07a', outline=INK)
    sparkle(d, (8, 9), (56, 9))
    return im


for name, draw in (('open', open_cup), ('regional', regional_cup), ('national', national_cup), ('world', world_cup)):
    draw().resize((128, 128), Image.NEAREST).save(OUT / f'cup-{name}.webp', lossless=True, method=6)

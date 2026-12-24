"""Original pixel-art objects a home can be missing: padel bag, dumbbells, camera on a tripod.

Every home then has one object for gear, one for training and one for clips. Drawn on a small grid and doubled.
Run: python3 scripts/art/home_props.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'public/assets/visual-world/home'
INK = '#17120f'


def sheet(w, h):
    im = Image.new('RGBA', (w, h))
    return im, ImageDraw.Draw(im)


def bag():
    """A padel bag lying along the floor grid with two grips out of its open end."""
    im, d = sheet(76, 56)
    d.ellipse((6, 34, 72, 54), fill='#0a060599')
    for dx in (0, 7):
        d.line((56 + dx, 16 - dx // 2, 68 + dx // 2, 8 - dx // 2), fill=INK, width=6)
        d.line((56 + dx, 16 - dx // 2, 67 + dx // 2, 8 - dx // 2), fill='#e9e2cf' if dx else '#e2683c', width=3)
    d.polygon([(4, 34), (12, 24), (54, 8), (68, 14), (70, 30), (64, 37), (22, 52), (8, 47)], fill='#1f6f78', outline=INK)
    d.polygon([(6, 34), (13, 25), (54, 9), (67, 14), (24, 31)], fill='#2f97a0')
    d.polygon([(24, 32), (68, 16), (69, 30), (63, 36), (23, 51)], fill='#17525a')
    d.line((24, 32, 67, 16), fill='#f2c14e', width=2)
    d.line((24, 32, 23, 50), fill=INK)
    d.polygon([(34, 37), (54, 30), (54, 36), (34, 43)], fill='#f3ead2', outline=INK)
    d.arc((22, 4, 50, 34), 200, 330, fill=INK, width=4)
    d.arc((22, 4, 50, 34), 202, 328, fill='#d9a63a', width=2)
    d.line((14, 26, 52, 11), fill='#7fd3d6')
    return im


def weights():
    """Two dumbbells and a kettlebell on a rolled-out mat."""
    im, d = sheet(84, 56)
    d.polygon([(2, 32), (42, 12), (82, 32), (42, 52)], fill='#2b3f5c', outline=INK)
    d.polygon([(8, 32), (42, 15), (76, 32), (42, 49)], outline='#5d83b3')

    def bell(x, y):
        d.line((x + 4, y + 10, x + 24, y), fill=INK, width=6)
        d.line((x + 4, y + 10, x + 24, y), fill='#c9d2da', width=3)
        for ox, oy in ((0, 5), (19, -5)):
            d.ellipse((x + ox - 2, y + oy - 3, x + ox + 9, y + oy + 12), fill='#30343c', outline=INK)
            d.arc((x + ox, y + oy - 1, x + ox + 7, y + oy + 10), 150, 280, fill='#8a93a1', width=2)

    bell(15, 26)
    bell(31, 34)
    d.arc((49, 8, 65, 26), 170, 370, fill=INK, width=5)
    d.arc((50, 9, 64, 25), 170, 370, fill='#e9b949', width=3)
    d.ellipse((46, 17, 68, 38), fill='#e2683c', outline=INK)
    d.arc((49, 20, 64, 35), 160, 260, fill='#ffb48a', width=2)
    return im


def camera():
    """A phone with a ring light on a tripod: where clips are recorded."""
    im, d = sheet(48, 92)
    d.ellipse((4, 78, 46, 91), fill='#0a060599')
    for x, y in ((8, 86), (40, 84), (27, 89)):
        d.line((24, 46, x, y), fill=INK, width=5)
        d.line((24, 46, x, y), fill='#6d7683', width=2)
    d.line((24, 34, 24, 58), fill=INK, width=5)
    d.line((24, 34, 24, 58), fill='#a4adb9', width=2)
    d.ellipse((2, 1, 46, 45), fill='#fff3cf', outline=INK)
    d.ellipse((4, 3, 44, 43), outline='#ffffff', width=2)
    d.ellipse((9, 8, 39, 38), fill='#3a2c20', outline=INK)
    d.rounded_rectangle((16, 10, 32, 37), 3, fill='#1b222c', outline=INK)
    d.rectangle((18, 13, 30, 33), fill='#3f9fbf')
    d.polygon([(18, 33), (18, 26), (24, 21), (30, 27), (30, 33)], fill='#e7a24a')
    d.ellipse((26, 14, 29, 17), fill='#ff5a4a')
    return im


OUT.mkdir(parents=True, exist_ok=True)
for name, im in (('bag', bag()), ('weights', weights()), ('camera', camera())):
    im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(OUT / f'{name}.webp', lossless=True, method=6)

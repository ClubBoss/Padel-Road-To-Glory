"""
Seven project-authored overlays for the club stages: what each funded club project changes on site.
Transparent 480x240 lossless WebP drawn on the same 240x120 pixel grid as stage-club-{0..3}.
Deterministic Python/Pillow recipe. No external images, stock art, fonts or AI generators.
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'public/assets/visual-world/projects'
OUT.mkdir(parents=True, exist_ok=True)
W, H = 240, 120


def layer():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def glow(im, shape, colour):
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(ov).polygon(shape, fill=colour)
    im.alpha_composite(ov)


def kid(d, x, y, shirt, hair, racket=None, skin='#e2ab82'):
    """A junior player, 17 px tall, feet at y."""
    d.ellipse((x - 5, y - 1, x + 6, y + 2), fill=(8, 18, 34, 110))
    d.rectangle((x - 3, y - 5, x - 1, y), fill=skin); d.rectangle((x + 1, y - 5, x + 3, y), fill=skin)
    d.rectangle((x - 3, y - 1, x - 1, y), fill='#f2f2ea'); d.rectangle((x + 1, y - 1, x + 3, y), fill='#f2f2ea')
    d.rectangle((x - 3, y - 7, x + 3, y - 4), fill='#24344c')
    d.rectangle((x - 4, y - 12, x + 4, y - 7), fill=shirt); d.rectangle((x - 5, y - 11, x - 5, y - 8), fill=skin); d.rectangle((x + 5, y - 11, x + 5, y - 8), fill=skin)
    d.rectangle((x - 3, y - 18, x + 3, y - 13), fill=skin); d.rectangle((x - 3, y - 19, x + 3, y - 17), fill=hair); d.rectangle((x - 4, y - 18, x - 4, y - 15), fill=hair)
    d.point((x - 1, y - 15), fill='#1a1a22'); d.point((x + 2, y - 15), fill='#1a1a22')
    if racket:
        d.line((x + 6, y - 9, x + 8, y - 12), fill='#1f1a18', width=1); d.ellipse((x + 6, y - 20, x + 12, y - 12), fill=racket, outline='#1f1a18')
        for px, py in ((8, -17), (10, -17), (9, -15)): d.point((x + px, y + py), fill='#1f1a18')


def floodlights():
    im, d = layer()
    for x in (30, 90, 150, 210):
        glow(im, [(x - 9, 15), (x + 9, 15), (x + 34, 119), (x - 34, 119)], (232, 246, 255, 46))
        glow(im, [(x - 5, 15), (x + 5, 15), (x + 17, 119), (x - 17, 119)], (255, 255, 255, 38))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 3, W, 4), fill='#8fa3b3'); d.rectangle((0, 9, W, 10), fill='#5f7484')
    for x in range(0, W, 8): d.line((x, 4, x + 4, 9), fill='#74899a'); d.line((x + 4, 9, x + 8, 4), fill='#74899a')
    for x in (30, 90, 150, 210):
        d.rectangle((x - 11, 10, x + 11, 16), fill='#18222c'); d.rectangle((x - 10, 13, x + 10, 16), fill='#f7fdff')
        for i in range(-8, 10, 5): d.rectangle((x + i, 14, x + i + 2, 15), fill='#c9eeff')
    return im


def junior_rackets():
    im, d = layer()
    # A rack of small rackets beside the court and three juniors who use them.
    d.rectangle((4, 70, 22, 104), fill='#5b3a24', outline='#2a1a10'); d.rectangle((6, 84, 20, 85), fill='#2a1a10'); d.rectangle((6, 100, 20, 101), fill='#2a1a10')
    for y0, row in ((72, ('#e8b84a', '#4fb4c4')), (88, ('#d65f4a', '#7fc36a'))):
        for i, c in enumerate(row):
            d.ellipse((6 + i * 7, y0, 12 + i * 7, y0 + 8), fill=c, outline='#1f1a18'); d.line((9 + i * 7, y0 + 8, 9 + i * 7, y0 + 11), fill='#1f1a18')
    kid(d, 62, 96, '#e8b84a', '#3b2417', '#4fb4c4'); kid(d, 112, 92, '#d65f4a', '#c98a3c', '#e8b84a', '#c98b62'); kid(d, 168, 110, '#7fc36a', '#20151a', '#d65f4a')
    for x, y in ((84, 88), (140, 100), (142, 101)): d.rectangle((x, y, x + 1, y + 1), fill='#dcf44e')
    return im


def wind_wall():
    im, d = layer()
    glow(im, [(0, 32), (W, 32), (W, 78), (0, 78)], (190, 236, 246, 62))
    d = ImageDraw.Draw(im)
    for x in range(0, W + 1, 40):
        glow(im, [(x + 8, 34), (x + 14, 34), (x + 4, 76), (x - 2, 76)], (255, 255, 255, 70)); d = ImageDraw.Draw(im)
    for x in range(0, W + 1, 40):
        d.rectangle((x - 1, 30, x + 1, 79), fill='#eef6f6'); d.point((x + 1, 30), fill='#8aa6b0'); d.line((x + 1, 31, x + 1, 79), fill='#9fb9c2')
    d.rectangle((0, 30, W, 31), fill='#eef6f6'); d.rectangle((0, 77, W, 79), fill='#c9dade')
    # Wind sock over the wall: the wind stays outside.
    d.line((198, 12, 198, 30), fill='#eef6f6'); d.polygon([(199, 12), (199, 18), (216, 17), (216, 14)], fill='#e0563c')
    d.rectangle((204, 13, 207, 17), fill='#f7efe0'); d.rectangle((212, 14, 214, 17), fill='#f7efe0')
    return im


def youth_stand():
    im, d = layer()
    for i in range(3):
        y = 88 + i * 9; d.rectangle((4, y, 86 - i * 0, y + 9), fill=('#46617f', '#3a526c', '#2f4359')[i]); d.line((4, y, 86, y), fill='#9ab4c9')
    colours, hair = ('#e8b84a', '#d65f4a', '#7fc36a', '#59c3ff', '#f2f2ea'), ('#3b2417', '#c98a3c', '#20151a', '#7a3a20')
    for row in range(3):
        for k in range(9):
            x, y, n = 9 + k * 9 - (row % 2) * 3, 87 + row * 9, row * 5 + k * 3
            d.rectangle((x - 3, y - 4, x + 3, y), fill=colours[n % 5]); d.rectangle((x - 2, y - 10, x + 2, y - 5), fill=('#e2ab82', '#c98b62', '#f0c39c')[n % 3]); d.rectangle((x - 2, y - 11, x + 2, y - 9), fill=hair[n % 4])
            if n % 4 == 0: d.line((x + 3, y - 4, x + 5, y - 10), fill='#e2ab82'); d.rectangle((x + 4, y - 14, x + 8, y - 11), fill='#e8b84a')
    d.rectangle((3, 72, 4, 118), fill='#e8b84a'); d.rectangle((86, 78, 87, 118), fill='#e8b84a')
    return im


def scholarship():
    im, d = layer()
    # A long club banner for the scholarship and its first holder on court.
    d.rectangle((196, 18, 228, 21), fill='#ffd76a'); d.polygon([(198, 21), (226, 21), (226, 74), (212, 66), (198, 74)], fill='#7d2434'); d.polygon([(200, 21), (224, 21), (224, 69), (212, 62), (200, 69)], fill='#9c3042')
    d.ellipse((205, 26, 219, 42), fill='#ffd76a', outline='#5f1826'); d.rectangle((211, 42, 213, 50), fill='#ffd76a')
    for x, y in ((209, 31), (212, 31), (215, 31), (210, 35), (214, 35), (212, 38)): d.point((x, y), fill='#5f1826')
    for i, x in enumerate((206, 212, 218)): d.polygon([(x, 52), (x + 1, 55), (x + 3, 55), (x + 1, 57), (x + 2, 60), (x, 58), (x - 2, 60), (x - 1, 57), (x - 3, 55), (x - 1, 55)], fill='#ffe9a8')
    d.rectangle((166, 112, 190, 118), fill='#e9dfcb', outline='#3b3230'); d.rectangle((168, 114, 188, 115), fill='#d9ae5a')
    kid(d, 178, 111, '#f2f2ea', '#3b2417', '#ffd76a')
    d.rectangle((168, 100, 173, 104), fill='#f7efe0', outline='#7a5a30')
    return im


def hometown_roof():
    im, d = layer()
    # Laminated timber arches and roof lights over the brick hall.
    d.rectangle((0, 0, W, 5), fill='#d9a45c'); d.line((0, 5, W, 5), fill='#7a4d24'); d.line((0, 0, W, 0), fill='#f2cf8c')
    for x in range(-20, W + 20, 40):
        d.rectangle((x + 6, 1, x + 34, 4), fill='#cfeef6'); d.line((x + 20, 1, x + 20, 4), fill='#7a4d24')
    for x in (0, 80, 160, 240):
        for k, c in ((0, '#7a4d24'), (1, '#c98f4a'), (2, '#e3b36c'), (3, '#7a4d24')):
            d.line((x - 4 + k + (k > 1), 6, x - 4 + k + (k > 1), 71), fill=c)
        d.line((x, 26, x + 20, 6), fill='#7a4d24', width=3); d.line((x, 26, x - 20, 6), fill='#7a4d24', width=3)
        d.line((x, 25, x + 19, 6), fill='#c98f4a', width=1); d.line((x, 25, x - 19, 6), fill='#c98f4a', width=1)
    for x in (18, 98, 178): glow(im, [(x, 6), (x + 28, 6), (x + 52, 119), (x + 12, 119)], (255, 240, 200, 34))
    return im


def academy():
    im, d = layer()
    # The academy on the hill between the tower and the clubhouse, with its own glass court.
    d.rectangle((50, 34, 108, 61), fill='#f3ead6', outline='#5a4636'); d.rectangle((50, 30, 108, 34), fill='#2f7a86', outline='#1c4a52'); d.rectangle((52, 58, 106, 61), fill='#cbb893')
    d.rectangle((70, 22, 88, 34), fill='#f3ead6', outline='#5a4636'); d.rectangle((68, 19, 90, 22), fill='#2f7a86', outline='#1c4a52')
    d.ellipse((75, 23, 83, 31), fill='#e8b84a', outline='#5a4636'); d.rectangle((78, 31, 80, 34), fill='#5a4636')
    for x in (54, 62, 90, 98): d.rectangle((x, 38, x + 5, 47), fill='#8fd0dc', outline='#2f4d55'); d.line((x + 1, 45, x + 4, 40), fill='#e6fbff')
    d.rectangle((73, 42, 85, 61), fill='#2f4d55'); d.rectangle((75, 44, 78, 61), fill='#ffdf94'); d.rectangle((80, 44, 83, 61), fill='#ffdf94')
    d.rectangle((54, 51, 69, 56), fill='#2d86a5', outline='#e9f1ee'); d.line((61, 51, 61, 56), fill='#e9f1ee'); d.rectangle((89, 51, 104, 56), fill='#2d86a5', outline='#e9f1ee'); d.line((96, 51, 96, 56), fill='#e9f1ee')
    d.line((46, 14, 46, 61), fill='#5a4636'); d.polygon([(47, 14), (60, 17), (47, 21)], fill='#e0563c')
    return im


for n, draw in enumerate((floodlights, junior_rackets, wind_wall, youth_stand, scholarship, hometown_roof, academy), 1):
    draw().resize((W * 2, H * 2), Image.NEAREST).save(OUT / f'project-{n}.webp', lossless=True, method=6)

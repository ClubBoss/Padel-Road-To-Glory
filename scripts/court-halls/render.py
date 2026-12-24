"""Authors the Clay, Coast and Arena court plates from the project's own brick-hall court.

The turf, lines, net, near glass and side fences are the original pixels (the turf only shifts in tone), so the
calibrated projection stays exact. Everything around the court is painted here in the same camera and pixel grid.
Run: python3 scripts/court-halls/render.py <outDir>   (needs Pillow and numpy) -> clay.webp, coast.webp, arena.webp
"""
import math, random, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'src/assets/integrated-match/prebaked/court.webp'
W, H = 448, 600  # scene grid: one cell is 2x2 plate pixels. The match HUD covers about the top 74 rows on a phone.
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
yy, xx = np.mgrid[0:H, 0:W]
DITHER = BAYER[yy % 4, xx % 4]
# Ground plane of the plate: metres from the centre line, and distance from the camera.
SY = yy * 2 + 247.0
GD = 31946 / SY
GX = (xx * 2 - 448) / (45 * SY / 719)


def P(x, h, d):
    """World point (metres right, metres up, camera distance) -> scene cell."""
    s = 31946 / d / 719
    return ((448 + x * 45 * s) / 2, (-247 + 719 * s - h * 34 * s) / 2)


def rgb(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)


def noise(seed, cell):
    """Blocky value noise, stretched along x like the brush marks of the original."""
    r = np.random.default_rng(seed).random((H // cell[1] + 2, W // cell[0] + 2))
    return r[yy // cell[1], xx // cell[0]]


class Scene:
    def __init__(self, seed):
        self.a = np.zeros((H, W, 3)); self.r = random.Random(seed)

    def mask(self, pts):
        m = Image.new('1', (W, H)); ImageDraw.Draw(m).polygon([tuple(p) for p in pts], fill=1); return np.array(m)

    def ramp(self, m, colors, t):
        """Fill by tone 0..1 across flat colours, dithered at every step."""
        c = np.array([rgb(x) for x in colors]); k = np.clip(t, 0, 1) * (len(c) - 1)
        i = np.clip(np.floor(k + (DITHER - .5) * .9 + .5), 0, len(c) - 1).astype(int); self.a[m] = c[i][m]

    def poly(self, pts, fill, ink=None, w=1):
        im = Image.fromarray(self.a.astype('uint8')); d = ImageDraw.Draw(im); pts = [tuple(p) for p in pts]
        d.polygon(pts, fill=fill)
        if ink: d.line(pts + pts[:1], fill=ink, width=w)
        self.a = np.array(im, float)

    def draw(self, fn):
        im = Image.fromarray(self.a.astype('uint8')); fn(ImageDraw.Draw(im)); self.a = np.array(im, float)

    def light(self, cx, cy, rx, ry, color, k):
        """Additive glow in three hard steps."""
        t = np.clip(1 - np.hypot((xx - cx) / rx, (yy - cy) / ry), 0, 1); t = np.floor(t * 4 + DITHER) / 4
        self.a = np.clip(self.a + rgb(color) * (t * k)[..., None], 0, 255)

    def shade(self, m, k): self.a[m] *= k

    def foliage(self, blobs, tones, n, size=2):
        """Leaf clumps: dark mass first, lit leaves toward the upper left."""
        r = self.r; ink, *rest = tones
        def go(d):
            for x, y, rx, ry in blobs: d.ellipse((x - rx - 1, y - ry - 1, x + rx + 1, y + ry + 1), fill=ink)
            for tone, c in enumerate(rest):
                for x, y, rx, ry in blobs:
                    for _ in range(int(n * rx * ry / 20 / (1 + tone * .5))):
                        a, q = r.random() * 6.283, r.random() ** .5; k = tone / len(rest)
                        px, py = x + math.cos(a) * rx * q * (1 - k * .3) - rx * k * .3, y + math.sin(a) * ry * q * (1 - k * .3) - ry * k * .35
                        d.line((px, py, px + r.choice((-1, 1)) * size, py + size * .5), fill=c, width=1)
                        d.point((px, py + 1), fill=c)
        self.draw(go)

    def cypress(self, x, h, d, tones, wide=.55):
        (bx, by), (_, ty) = P(x, 0, d), P(x, h, d); s = 31946 / d / 719 * 22.5 * wide; n = max(6, int((by - ty) / 5))
        blobs = [(bx + self.r.uniform(-.8, .8), ty + (by - ty) * (i + .6) / n, max(1.2, s * math.sin(math.pi * min(1, (i + .7) / n) ** .62) ** .8 + .8), (by - ty) / n * .9) for i in range(n)]
        self.foliage(blobs, tones, 9)

    def palm(self, x, h, d, lean, tones, size=1.0):
        (bx, by), (tx, ty) = P(x, 0, d), P(x, h, d); tx += lean; k = 31946 / d / 719 * size
        def trunk(dr):
            for i in range(41):
                t = i / 40; px = bx + (tx - bx) * t ** 1.6; py = by + (ty - by) * t; w = (3.6 - 1.4 * t) * k
                dr.rectangle((px - w - 1, py - 2, px + w + 1, py + 2), fill='#24161c')
            for i in range(41):
                t = i / 40; px = bx + (tx - bx) * t ** 1.6; py = by + (ty - by) * t; w = (3.6 - 1.4 * t) * k
                dr.rectangle((px - w, py - 2, px + w, py + 2), fill='#6d4638' if i % 2 else '#855845'); dr.rectangle((px + w * .2, py - 2, px + w, py + 2), fill='#a8714f' if i % 2 else '#54342f')
        self.draw(trunk)
        def fronds(dr):
            for j, ang in enumerate((-172, -8, -150, -30, -128, -52, -92, 165, 15)):
                a = math.radians(ang + self.r.uniform(-6, 6)); L = (30 + self.r.uniform(-3, 4)) * k; pts = []
                for i in range(15):
                    t = i / 14; pts.append((tx + math.cos(a) * L * t, ty + math.sin(a) * L * t * .75 + L * .62 * t * t))
                for i, (px, py) in enumerate(pts):
                    t = i / 14; leaf = (9 * math.sin(math.pi * min(1, t * .85 + .12)) + 1) * k; side = 1 if math.cos(a) >= 0 else -1
                    dr.line((px, py, px + side * leaf * .55, py + leaf), fill=tones[0], width=2)
                    dr.line((px, py, px + side * leaf * .7, py + leaf * .75), fill=tones[1 + (i + j) % 2], width=1)
                    dr.line((px, py - 1, px + side * leaf * .8, py + leaf * .1 - 1), fill=tones[3] if i % 2 else tones[2], width=1)
        self.draw(fronds)

    def bench(self, side, d0, d1, wood, x=6.35):
        A = lambda X, h, d: P(side * X, h, d)
        for d in (d0 + .3, d1 - .3):
            self.poly([A(x, 0, d), A(x, .55, d), A(x + .6, .55, d), A(x + .6, 0, d)], '#1b1c26', '#0e0e16')
        self.poly([A(x - .1, .6, d0), A(x - .1, .6, d1), A(x - .1, .42, d1), A(x - .1, .42, d0)], wood[2], '#1b1116')
        self.poly([A(x - .1, .6, d0), A(x + .7, .6, d0), A(x + .7, .6, d1), A(x - .1, .6, d1)], wood[0], '#1b1116')
        for q in (.17, .43): self.draw(lambda dr: dr.line((A(x + q, .6, d0), A(x + q, .6, d1)), fill=wood[1]))

    def pot(self, x, d, r, h, tones, leaf, size):
        (bx, by), (_, ty) = P(x, 0, d), P(x, h, d); k = 31946 / d / 719 * 22.5 * r
        self.draw(lambda dr: (dr.ellipse((bx - k * 1.2, by - k * .35, bx + k * 1.5, by + k * .45), fill='#1a1014'),
            dr.polygon([(bx - k, ty), (bx + k, ty), (bx + k * .72, by), (bx - k * .72, by)], fill=tones[1], outline='#1f1216'),
            dr.polygon([(bx + k * .2, ty + 1), (bx + k - 1, ty + 1), (bx + k * .66, by - 1), (bx + k * .15, by - 1)], fill=tones[0]),
            dr.rectangle((bx - k * 1.12, ty - k * .22, bx + k * 1.12, ty + k * .14), fill=tones[2], outline='#1f1216')))
        q = k * size; self.foliage([(bx, ty - q * .9, q, q * .9), (bx - q * .6, ty - q * .5, q * .6, q * .6), (bx + q * .6, ty - q * .5, q * .6, q * .6), (bx, ty - q * 1.7, q * .6, q * .7)], leaf, 9)


GREEN = ('#142018', '#24452b', '#3c6b33', '#6b9440')
SUNNY = ('#16241c', '#2a4d30', '#4a7839', '#8aa84a')


def cloud(s, x, y, w, tones):
    def go(d):
        for i, c in enumerate(tones):
            for j in range(5): k = w * (1 - abs(j - 2) * .3); X = x + (j - 2) * w * .55; d.ellipse((X - k * .5, y - k * .34 + i * 2, X + k * .5, y + k * .1 + i * 2), fill=c)
            d.rectangle((x - w * 1.35, y + i * 2, x + w * 1.35, y + 1 + i * 2), fill=c)
    s.draw(go)


def clay():
    s = Scene(11)
    s.ramp(yy < 260, ['#2f6fa6', '#4b8fbd', '#7db4ca', '#b9d3c8', '#f0dcae', '#f6cf93'], yy / 190)
    for c in ((62, 92, 28), (322, 92, 34), (226, 84, 20)): cloud(s, *c, ('#fff0d2', '#f3cfa4'))
    x = np.arange(W)
    for base, amp, col, lit, f in ((168, 13, '#7f9f8e', '#93b096', .017), (180, 10, '#557f52', '#6a9258', .027)):
        top = base - amp * np.sin(x * f + base) - amp * .4 * np.sin(x * f * 2.7); m = (yy > top[xx]) & (yy < 260)
        s.ramp(m, [col, lit], noise(base, (7, 2)) * .9)
    # vineyard rows on the near hill
    for i in range(9): s.draw(lambda d: d.line((0, 186 + i * 3, W, 190 + i * 3), fill='#48703f' if i % 2 else '#7fa055'))
    # clubhouse
    X0, X1, Y0, Y1 = 214, 372, 142, 200
    s.poly([(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)], '#e9d3a8', '#3a221c')
    m = s.mask([(X0 + 1, Y0 + 1), (X1 - 1, Y0 + 1), (X1 - 1, Y1), (X0 + 1, Y1)]); s.ramp(m, ['#c99f72', '#e2c290', '#f3dfb4', '#f7e8c4'], .72 + (noise(3, (6, 2)) - .5) * .5 - (yy - Y0) * .003)
    s.poly([(X0 - 12, Y0 + 3), (X0 + 16, Y0 - 25), (X1 - 16, Y0 - 25), (X1 + 12, Y0 + 3)], '#b9502f', '#3a1a16')
    m = s.mask([(X0 - 10, Y0 + 2), (X0 + 16, Y0 - 24), (X1 - 16, Y0 - 24), (X1 + 10, Y0 + 2)])
    s.ramp(m, ['#7e2f22', '#a94529', '#c9623a', '#e08a52'], np.where((xx + (yy // 4) * 2) % 5 == 0, .15, .55 + ((yy % 4) == 0) * -.25 + noise(8, (5, 4)) * .4))
    def windows(d):
        d.rectangle((X0, Y0 + 3, X1, Y0 + 6), fill='#a07a58')
        for i in range(6):
            x0 = X0 + 9 + i * 25
            d.pieslice((x0, Y0 + 12, x0 + 13, Y0 + 26), 180, 360, fill='#3a221c'); d.rectangle((x0, Y0 + 19, x0 + 13, Y1), fill='#3a221c')
            d.pieslice((x0 + 2, Y0 + 14, x0 + 11, Y0 + 25), 180, 360, fill='#2c5b63'); d.rectangle((x0 + 2, Y0 + 20, x0 + 11, Y1), fill='#2c5b63')
            d.line((x0 + 3, Y0 + 32, x0 + 9, Y0 + 20), fill='#8fc4bd'); d.line((x0 + 6, Y0 + 15, x0 + 6, Y1), fill='#3a221c')
            d.rectangle((x0 - 1, Y0 + 11, x0 + 14, Y0 + 11), fill='#fff0cc')
    s.draw(windows)
    # bell tower
    tx = 118
    s.poly([(tx, 88), (tx + 42, 88), (tx + 42, 200), (tx, 200)], '#e0c79c', '#3a221c')
    m = s.mask([(tx + 1, 89), (tx + 41, 89), (tx + 41, 200), (tx + 1, 200)]); s.ramp(m, ['#b78c66', '#d6b588', '#ecd6aa', '#f8e9c6'], .95 - (xx - tx) / 60 + (noise(5, (6, 2)) - .5) * .4)
    s.poly([(tx - 6, 89), (tx + 21, 60), (tx + 48, 89)], '#b9502f', '#3a1a16'); m = s.mask([(tx - 3, 88), (tx + 21, 62), (tx + 45, 88)])
    s.ramp(m, ['#7e2f22', '#a94529', '#c9623a', '#e08a52'], .8 - (xx - tx) / 60 - ((yy % 4) == 0) * .3)
    def tower(d):
        d.rectangle((tx - 3, 89, tx + 45, 92), fill='#8a6448', outline='#3a221c')
        d.ellipse((tx + 9, 98, tx + 33, 122), fill='#3a221c'); d.ellipse((tx + 11, 100, tx + 31, 120), fill='#fbf1d6')
        for i in range(12): a = i * math.pi / 6; d.point((tx + 21 + 8 * math.cos(a), 110 + 8 * math.sin(a)), fill='#3a221c')
        d.line((tx + 21, 110, tx + 21, 103), fill='#3a221c'); d.line((tx + 21, 110, tx + 26, 112), fill='#3a221c')
        for x0 in (tx + 7, tx + 24): d.pieslice((x0, 132, x0 + 11, 144), 180, 360, fill='#3a221c'); d.rectangle((x0, 138, x0 + 11, 158), fill='#3a221c')
        d.ellipse((tx + 10, 144, tx + 15, 151), fill='#d9a54a'); d.ellipse((tx + 27, 144, tx + 32, 151), fill='#d9a54a')
        d.rectangle((tx - 2, 164, tx + 44, 166), fill='#a07a58')
    s.draw(tower)
    # clay apron, lit in long strokes, with drag-net marks running down the court
    g = yy > 196; t = .5 + (noise(21, (14, 2)) - .5) * .35 + .22 * np.sin(GX * 1.4 + GD * .35) - np.clip((yy - 380) / 700, 0, 1)
    s.ramp(g, ['#7a3521', '#93452a', '#ad5835', '#c46c42', '#d98552'], t); m = g & (np.abs((GX * 3) % 1 - .5) < .05); s.shade(m, .93)
    # far terrace wall and hedge
    d0 = 46.4; A = lambda X, h: P(X, h, d0)
    s.foliage([(i * 9, A(0, 2.05)[1], 8, 7) for i in range(51)], GREEN, 7)
    s.poly([A(-14, 0), A(-14, 1.5), A(14, 1.5), A(14, 0)], '#d9b98a', '#3a221c'); m = s.mask([A(-14, .1), A(-14, 1.4), A(14, 1.4), A(14, .1)])
    s.ramp(m, ['#b98a62', '#d8b485', '#ecd2a2'], .62 + (noise(31, (8, 3)) - .5) * .6); y = A(0, 1.5)[1]; s.draw(lambda d: (d.rectangle((0, y - 2, W, y + 1), fill='#b5603c'), d.line((0, y - 3, W, y - 3), fill='#e39a68'), d.line((0, y + 2, W, y + 2), fill='#5a2c20')))
    for side in (-1, 1):
        for d in (45, 41, 37, 33.5, 30.5, 28): s.cypress(side * (8.9 + (d < 34) * .5), 7.4 + s.r.uniform(-.8, .8), d, SUNNY if side < 0 else GREEN, .62)
        q = lambda h, d: P(side * 7.45, h, d)
        s.poly([q(0, 46.4), q(1.25, 46.4), q(1.25, 22), q(0, 22)], '#d9b98a', '#3a221c')
        m = s.mask([q(.06, 46), q(1.2, 46), q(1.2, 22), q(.06, 22)]); s.ramp(m, ['#a87750', '#c99c6c', '#e4c391', '#f3dcae'], (.72 if side > 0 else .5) + (noise(40 + side, (7, 2)) - .5) * .5)
        s.poly([q(1.25, 46.4), P(side * 7.9, 1.25, 46.4), P(side * 7.9, 1.25, 22), q(1.25, 22)], '#c8764a', '#4a2219')
        for d in range(24, 46, 2): s.draw(lambda dr: dr.line((q(1.25, d), P(side * 7.9, 1.25, d)), fill='#8e4129'))
        m = s.mask([q(0, 46.4), P(side * 6.6, 0, 46.4), P(side * 6.6, 0, 22), q(0, 22)]) & g
        if side < 0: s.shade(m, .78)
        s.pot(side * 6.75, 42.6, .3, .62, ('#8a3d26', '#b85a36', '#d57a4c'), SUNNY, 1.5); s.pot(side * 6.8, 37.2, .34, .7, ('#8a3d26', '#b85a36', '#d57a4c'), SUNNY, 1.6)
        s.bench(side, 32.2, 35.4, ('#b98452', '#7d4f33', '#6b4029'))
    s.light(448 * .93, 20, 210, 180, '#ffd27a', .34)
    return s, '#ffd9a0', (1.06, .97, 1.02)


def coast():
    s = Scene(23); hz = 148
    s.ramp(yy < hz, ['#274a7d', '#3f6a99', '#7489ad', '#c08f9f', '#f0a583', '#ffc98a'], yy / hz * 1.02)
    for c in ((190, 92, 24), (292, 84, 30), (410, 104, 22)): cloud(s, *c, ('#ffd9b0', '#d98f8f'))
    sx = 318
    s.light(sx, 128, 120, 90, '#ff9e4a', .5); s.draw(lambda d: (d.ellipse((sx - 26, 104, sx + 26, 156), fill='#ffb85a'), d.ellipse((sx - 23, 107, sx + 23, 153), fill='#ffe59a')))
    sea = yy >= hz; t = (yy - hz) / 120
    s.ramp(sea, ['#3e8fa8', '#2b7f9e', '#1f6a8c', '#1a5877'], t + (noise(4, (9, 1)) - .5) * .5)
    r = s.r
    def glint(d):
        for y in range(hz + 1, 330):
            k = (y - hz); w = 14 + k * .35
            for _ in range(3 if y % 2 else 1): x = sx + r.uniform(-w, w); L = 3 + k * .06; d.line((x - L, y, x + L, y), fill=r.choice(('#ffd98c', '#ffb768', '#f6a06a')))
            if y % 3 == 0:
                for _ in range(5): x = r.uniform(0, W); L = 2 + k * .05; d.line((x - L, y, x + L, y), fill=r.choice(('#79c0c6', '#5aa9b8', '#a8d8d0')))
    s.draw(glint)
    # headland with the lighthouse
    x = np.arange(W); top = 150 - 24 * np.exp(-((x - 112) / 34.) ** 2) - 11 * np.exp(-((x - 60) / 40.) ** 2) - 7 * np.exp(-((x - 160) / 24.) ** 2)
    m = (yy > top[xx]) & (yy < 156) & (xx < 205); s.ramp(m, ['#1c3a38', '#2b5546', '#48734c', '#77914f'], .9 - (yy - top[xx]) / 24 + (noise(9, (5, 2)) - .5) * .5)
    s.draw(lambda d: (d.line((8, 156, 200, 156), fill='#f1d9a8'), d.line((0, 157, 206, 157), fill='#d6eee0')))
    lx = 112
    def light(d):
        for i in range(5):
            y0 = 127 - i * 8; w0, w1 = 10.5 - i * .9, 10.5 - (i + 1) * .9; c = ('#c8403a', '#f6ead2')[i % 2]; k = ('#8c2a32', '#c9b6a4')[i % 2]
            d.polygon([(lx - w0, y0), (lx + w0, y0), (lx + w1, y0 - 8), (lx - w1, y0 - 8)], fill=c, outline='#2b1a22'); d.polygon([(lx - w0 + 1, y0 - 1), (lx - w0 * .3, y0 - 1), (lx - w1 * .3, y0 - 7), (lx - w1 + 1, y0 - 7)], fill=k)
        d.rectangle((lx - 9, 86, lx + 9, 88), fill='#2b1a22'); d.rectangle((lx - 5, 76, lx + 5, 86), fill='#ffe9a0', outline='#2b1a22'); d.line((lx, 76, lx, 86), fill='#2b1a22')
        d.polygon([(lx - 8, 76), (lx + 8, 76), (lx, 67)], fill='#c8403a', outline='#2b1a22')
        d.rectangle((lx + 14, 116, lx + 34, 127), fill='#f0dfc2', outline='#2b1a22'); d.polygon([(lx + 11, 116), (lx + 37, 116), (lx + 30, 107), (lx + 18, 107)], fill='#a84437', outline='#2b1a22'); d.rectangle((lx + 21, 119, lx + 26, 124), fill='#ffd27a')
    s.draw(light); s.light(lx, 81, 46, 24, '#ffd98a', .45)
    def boats(d):
        for x, y, k in ((236, 160, 1), (392, 166, 1.5), (30, 172, 1.4)):
            d.polygon([(x - 8 * k, y), (x + 8 * k, y), (x + 5 * k, y + 3 * k), (x - 6 * k, y + 3 * k)], fill='#5a3230'); d.polygon([(x, y - 1), (x, y - 17 * k), (x + 8 * k, y - 1)], fill='#fff0d6'); d.polygon([(x - 1, y - 1), (x - 1, y - 13 * k), (x - 6 * k, y - 1)], fill='#e9b79a')
    s.draw(boats)
    # boardwalk
    deck = (yy > P(0, 0, 46.6)[1]) & (np.abs(GX) < 7.35); row = np.floor(GD * 2.6); tone = np.modf(np.sin(row * 12.99) * 437.5)[0] ** 2
    s.ramp(deck, ['#5a3a35', '#7a4f3f', '#99684b', '#b98257', '#d29c68'], .3 + tone * .45 + (noise(6, (12, 1)) - .5) * .3 + np.clip(GX / 30, -.2, .2))
    s.shade(deck & (np.abs(np.modf(GD * 2.6)[0]) < .1), .55); j = np.floor((GX + row * 1.7) / 3.1); s.shade(deck & (np.abs(np.modf((GX + row * 1.7) / 3.1 + 9)[0]) < .012), .6)
    # rails: far, then both sides
    def rail(a, b, n, far):
        for i in range(n + 1):
            t = i / n; X = a[0] + (b[0] - a[0]) * t; d = 1 / ((1 / a[1]) + (1 / b[1] - 1 / a[1]) * t); (x0, y0), (x1, y1) = P(X, 0, d), P(X, 1.25, d); w = 1.6 * 31946 / d / 719
            s.draw(lambda dr: (dr.rectangle((x0 - w, y1 - 2, x0 + w, y0), fill='#e9ddc6', outline='#33272f'), dr.line((x0 - w + 1, y1, x0 - w + 1, y0 - 1), fill='#b3a59a')))
        for h, w, c in ((.42, 1, '#cdbfae'), (.8, 1, '#cdbfae'), (1.25, 3, '#f4ead4')):
            p, q = P(a[0], h, a[1]), P(b[0], h, b[1]); s.draw(lambda dr: (dr.line((p[0], p[1] + 1, q[0], q[1] + 1), fill='#33272f', width=w + 2), dr.line((p, q), fill=c, width=w)))
    rail((-7.3, 46.4), (7.3, 46.4), 9, True)
    tones = ('#13261f', '#1f4a35', '#357047', '#8fae55')
    for side in (-1, 1):
        rail((side * 7.3, 46.4), (side * 7.3, 24), 9, False)
        s.pot(side * 6.7, 41.9, .36, .5, ('#3e6f7a', '#64a0a4', '#9cc9c0'), GREEN, .9)
        s.bench(side, 31.8, 35, ('#d6b184', '#94694c', '#7c523f'))
    s.palm(-6.75, 6.6, 42, -14, tones, 1.1); s.palm(6.75, 6.2, 42, 14, tones, 1.1)
    # string lights over the court
    for y0, sag, n in ((40, 26, 13), (74, 26, 11)):
        pts = [(W * i / 60, y0 + sag * (1 - (i / 30 - 1) ** 2)) for i in range(61)]; s.draw(lambda d: d.line(pts, fill='#2a2030'))
        for i in range(n):
            t = (i + .5) / n; x0, y1 = W * t, y0 + sag * (1 - (2 * t - 1) ** 2); s.draw(lambda d: (d.rectangle((x0 - 1, y1, x0 + 1, y1 + 2), fill='#2a2030'), d.ellipse((x0 - 2, y1 + 2, x0 + 2, y1 + 7), fill='#ffeeb4'))); s.light(x0, y1 + 4, 12, 12, '#ffb85a', .42)
    return s, '#ffcf9e', (.95, 1.08, 1.02)


def arena():
    s = Scene(37); r = s.r
    s.ramp(yy < H, ['#0a0d1a', '#10162a', '#18203c'], yy / 260 + (noise(2, (10, 3)) - .5) * .2)
    skins = ('#f0bd92', '#c98a62', '#8e5a42', '#e3a87c'); shirts = ('#e5594f', '#f0b54a', '#4fb3a8', '#5d7fe0', '#e9e4d4', '#9a6bd0', '#4a5a86', '#39476f', '#39476f', '#2c3659')
    def fan(d, x, y, k, dim):
        c = lambda h: tuple(int(v * dim) for v in rgb(h)); b = c(r.choice(shirts)); up = r.random() < .13
        d.rectangle((x - 2.6 * k, y - 3.6 * k, x + 2.6 * k, y + k), fill=b); d.rectangle((x + 1.0 * k, y - 3 * k, x + 2.6 * k, y + k), fill=tuple(int(v * .7) for v in b))
        sk = r.choice(skins); d.ellipse((x - 1.6 * k, y - 7 * k, x + 1.6 * k, y - 3.4 * k), fill=c(sk)); d.rectangle((x - 1.6 * k, y - 7.2 * k, x + 1.6 * k, y - 5.9 * k), fill=c(r.choice(('#2a1c1c', '#4a2f22', '#7c5430', '#1c1c26'))))
        if up:
            for q in (-1, 1): d.line((x + q * 2.4 * k, y - 3 * k, x + q * 3.2 * k, y - 8 * k), fill=c(sk), width=max(1, int(k)))
    # far stand
    for i in range(12, -1, -1):
        y = 196 - i * 8.4; k = 1.15 - i * .035; dim = .80 - i * .04
        def row(d):
            d.rectangle((0, y, W, y + 9), fill=tuple(int(v * dim) for v in rgb('#222c4d'))); d.line((0, y, W, y), fill=tuple(int(v * dim) for v in rgb('#3c4a78')))
            x = r.uniform(0, 5)
            while x < W:
                if not (abs((x + 20) % 150 - 75) < 5): fan(d, x, y, k, dim)
                x += 6.4 * k + r.uniform(0, 1.6)
        s.draw(row)
    # side stands, back rows first
    for side in (-1, 1):
        for i in range(8, -1, -1):
            X, h = 7.6 + i * .85, 1.15 + i * .62; A = lambda X, h, d: P(side * X, h, d); dim = .82 - i * .05; c = lambda v: tuple(int(q * dim) for q in rgb(v))
            s.poly([A(X, h - .7, 46.4), A(X, h, 46.4), A(X, h, 22), A(X, h - .7, 22)], c('#1b2442')); s.poly([A(X, h, 46.4), A(X + .85, h, 46.4), A(X + .85, h, 22), A(X, h, 22)], c('#2a3560')); s.draw(lambda d: d.line((A(X, h, 46.4), A(X, h, 22)), fill=c('#46568c')))
            d = 46.
            while d > 22:
                (x, y), k = A(X + .4, h, d), 31946 / d / 719 * 1.28
                if -10 < x < W + 10 and not (39.2 < d < 40.2): s.draw(lambda dr: fan(dr, x, y, k, dim))
                d -= .74 + r.uniform(0, .12)
    # floor
    g = (yy > P(0, 0, 46.5)[1]) & (np.abs(GX) < 7.2)
    s.ramp(g, ['#141c36', '#1c2748', '#27345c', '#344675'], .42 + (noise(12, (16, 2)) - .5) * .35 + .22 * np.sin(GX * 1.1 - GD * .5)); s.shade(g & (np.abs(np.modf(GX / 1.6 + 9.5)[0] - .5) < .012), .72); s.shade(g & (np.modf(GD / 2.2)[0] < .03), .72)
    # LED boards
    def board(p):
        s.poly(p, '#131a33', '#070912'); s.draw(lambda d: (d.line((p[1], p[2]), fill='#ffcf6a', width=2), d.line((p[0], p[3]), fill='#8a6a34')))
    B = lambda X, h: P(X, h, 46.5); board([B(-7.2, 0), B(-7.2, 1.35), B(7.2, 1.35), B(7.2, 0)])
    for i in range(-4, 5):
        x, y = B(i * 1.55, .68); s.draw(lambda d: d.polygon([(x - 9, y + 4), (x - 5, y - 4), (x + 9, y - 4), (x + 5, y + 4)], fill=('#f0b54a', '#3f6fd8', '#e9e4d4')[i % 3]))
    for side in (-1, 1):
        q = lambda h, d: P(side * 7.2, h, d); board([q(0, 46.5), q(1.05, 46.5), q(1.05, 22), q(0, 22)])
        for i, d in enumerate(np.arange(45, 23, -2.6)): s.poly([q(.3, d), q(.75, d), q(.75, d - 1.7), q(.3, d - 1.7)], ('#f0b54a', '#3f6fd8', '#e9e4d4')[i % 3])
        s.bench(side, 32, 35.2, ('#4f64a8', '#2c3a6c', '#25305a'), 6.1)
        s.draw(lambda dr: [(dr.rectangle((x - 4, y - 7, x + 4, y + 2), fill='#e9e4d4', outline='#0c1020'), dr.rectangle((x - 4, y - 3, x + 4, y - 2), fill='#f0b54a')) for x, y in (P(side * 6.55, .1, 37.4), P(side * 6.6, .1, 39))])
    # roof truss, lamps and the scoreboard
    def roof(d):
        d.rectangle((0, 0, W, 70), fill='#0a0d18')
        for y in (42, 68): d.rectangle((0, y, W, y + 3), fill='#2b3558'); d.line((0, y, W, y), fill='#55669c')
        for i in range(0, W, 22): d.line((i, 45, i + 11, 68), fill='#28325a', width=2); d.line((i + 11, 68, i + 22, 45), fill='#28325a', width=2)
    s.draw(roof)
    lamps = (52, 124, 324, 396)
    for x in lamps: s.draw(lambda d: (d.rectangle((x - 17, 74, x + 17, 86), fill='#1b2340', outline='#05070f'), [d.rectangle((x - 14 + i * 10, 77, x - 7 + i * 10, 83), fill='#fff3cc') for i in range(3)]))
    for x, to in zip(lamps, (120, 175, 273, 328)):
        m = s.mask([(x - 12, 86), (x + 12, 86), (to + 46, 330), (to - 46, 330)]); s.a[m] = np.clip(s.a[m] + rgb('#8fa6e8') * (.17 * np.clip(1 - (yy - 86) / 230, 0, 1) * (DITHER < .8))[m][..., None], 0, 255); s.light(x, 81, 44, 30, '#ffe2a0', .55)
    def score(d):
        d.line((186, 70, 186, 86), fill='#55669c', width=2); d.line((262, 70, 262, 86), fill='#55669c', width=2)
        d.rectangle((168, 84, 280, 140), fill='#05070f'); d.rectangle((170, 86, 278, 138), fill='#ffcf6a'); d.rectangle((173, 89, 275, 135), fill='#152044')
        d.polygon([(212, 97), (236, 97), (233, 113), (227, 118), (221, 118), (215, 113)], fill='#ffcf6a'); d.arc((205, 98, 217, 111), 60, 300, fill='#ffcf6a', width=2); d.arc((231, 98, 243, 111), 240, 120, fill='#ffcf6a', width=2)
        d.rectangle((222, 118, 226, 123), fill='#e0a040'); d.rectangle((214, 123, 234, 127), fill='#ffcf6a'); d.line((217, 100, 218, 111), fill='#fff3cc', width=2)
        for q in (-1, 1): [d.rectangle((224 + q * (28 + i * 8) - 2, 104 + i % 2 * 6, 224 + q * (28 + i * 8) + 2, 108 + i % 2 * 6), fill='#5d7fe0') for i in range(3)]
    s.draw(score); s.light(224, 112, 90, 50, '#ffb84a', .16)
    return s, '#c9d6ff', (.80, .84, 1.04)


def plate(make):
    s, glass, tone = make(); src = np.array(Image.open(SRC).convert('RGB'), float); h, w = src.shape[:2]
    out = np.repeat(np.repeat(s.a, 2, 0), 2, 1); Y, X = np.mgrid[0:h, 0:w]; r, g, b = (src[..., i] for i in range(3))
    def area(pts, size=(w, h)): m = Image.new('1', size); ImageDraw.Draw(m).polygon(pts, fill=1); return np.array(m)
    ink, steel, lit = rgb('#191d2a'), rgb('#3a4657'), rgb('#7b8c9c')
    # far enclosure: glass below, mesh above, the original posts and rails redrawn in place
    far = area([(222, 378), (674, 378), (674, 472), (222, 472)]); streak = ((X + Y * .8) % 214 < 40) | (np.abs((X + Y * .8) % 214 - 58) < 6)
    out[far] = out[far] * .84 + rgb(glass) * .10; out[far & streak] = out[far & streak] * .88 + 255 * .10
    mesh = area([(205, 340), (691, 340), (691, 378), (205, 378)]); out[mesh] *= .9; out[mesh & ((X % 10 < 2) | (Y % 8 < 2))] = ink
    for x in (221, 305, 397, 497, 587, 675): out[338:472, x - 3:x + 3] = ink; out[338:472, x - 1:x + 1] = steel
    for y in (335, 376): out[y:y + 7, 205:692] = ink; out[y + 2:y + 4, 205:692] = lit if y == 335 else steel
    # side fences keep their own steel; the warm hall behind the mesh gives way to the new scene
    for side in (0, 1):
        poly = [(202, 332), (226, 332), (224, 472), (42, 1062), (30, 1168), (8, 1168), (8, 810), (202, 408)]; m = area([(w - 1 - x, y) if side else (x, y) for x, y in poly])
        a = np.clip((38 - np.maximum(r - b, (g - b) * 1.6 + 6)) / 26, 0, 1); a = np.where(m, a, 0)[..., None]
        steelish = src.copy(); steelish[..., 0] = np.minimum(r, b + 4); out = np.where(m[..., None], out * .9, out) * (1 - a) + steelish * a
    # court, net and near glass: original pixels, turf tone only
    court = area([(222, 468), (674, 468), (856, 1058), (870, 1058), (890, 1168), (6, 1168), (26, 1058), (40, 1058)]) | area([(130, 684), (766, 684), (766, 752), (130, 752)])
    fence = area([(222, 472), (40, 1062), (8, 1062), (8, 810), (202, 332)]) | area([(674, 472), (856, 1062), (888, 1062), (888, 810), (694, 332)])
    keep = court & ~(fence & ~area([(130, 684), (766, 684), (766, 752), (130, 752)])); keep &= ~((Y > 1158) & (r - b > 12)); turf = np.clip((b - r - 25) / 45, 0, 1)[..., None]
    out[keep] = (src * (1 - turf) + src * np.array(tone) * turf)[keep]
    # The match stretches the last rows down to its controls: broad calm boards there, not single cells.
    band = out[1176:1200].mean(0); edges = list(range(0, w + 1, 64))
    for a0, a1 in zip(edges, edges[1:]): out[1190:, a0:a1] = band[a0:a1].mean(0); out[1190:, a0:a0 + 2] = band[a0:a1].mean(0) * .72
    return Image.fromarray(np.clip(out, 0, 255).astype('uint8'))


if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else 'court-halls-out'); out.mkdir(parents=True, exist_ok=True)
    for name, make in (('clay', clay), ('coast', coast), ('arena', arena)):
        if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
        im = plate(make); im.save(out / f'{name}.webp', quality=86, method=6); print(name, (out / f'{name}.webp').stat().st_size)

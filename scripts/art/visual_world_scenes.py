"""
Original project-authored pixel-art club training/showcase stage backdrops (4 clubs)
and 6 Arena Cup specialist rival busts (Yara & Noa, Jules & Ren, Aya & Emil).

Deterministic Python/Pillow 12.2.0 recipe. Zero external images, stock art,
fonts, AI generators, or copied IP.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2] / 'public/assets/visual-world'
STAGES = ROOT / 'stages'
PORTRAITS = ROOT / 'portraits'
STAGES.mkdir(parents=True, exist_ok=True)
PORTRAITS.mkdir(parents=True, exist_ok=True)


def draw_stage(club: int) -> Image.Image:
    w, h = 240, 120
    im = Image.new('RGBA', (w, h), (0, 0, 0, 255))
    ov = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    od = ImageDraw.Draw(ov)

    if club == 0:
        # Municipal Club: warm indoor brick clubhouse, arched sunlit windows, cobalt court floor
        d.rectangle((0, 0, w, 72), fill='#422c24')
        # Subtle brick masonry courses
        for y in range(4, 70, 6):
            off = 6 if (y // 6) % 2 else 0
            d.line((0, y, w, y), fill='#32201a', width=1)
            for x in range(off, w, 14):
                d.line((x, y, x, y + 6), fill='#32201a', width=1)
        # 3 arched industrial sunlit windows
        for wx in (26, 98, 170):
            d.rounded_rectangle((wx, 10, wx + 44, 54), radius=14, fill='#1e1714')
            d.rounded_rectangle((wx + 3, 13, wx + 41, 51), radius=11, fill='#638b9c')
            d.rectangle((wx + 3, 32, wx + 41, 51), fill='#a6c8c6')
            # Translucent warm sunbeams composited cleanly via alpha_composite
            od.polygon([(wx + 4, 52), (wx + 40, 52), (wx + 24, 110), (wx - 8, 110)], fill=(255, 224, 152, 42))
            # Mullions
            d.line((wx + 22, 12, wx + 22, 52), fill='#261d19', width=2)
            d.line((wx + 3, 32, wx + 41, 32), fill='#261d19', width=2)
        # Hanging Edison warm club lamps
        for lx in (60, 120, 180):
            d.line((lx, 0, lx, 16), fill='#1c1512', width=2)
            d.polygon([(lx - 7, 22), (lx + 7, 22), (lx + 4, 16), (lx - 4, 16)], fill='#24201e')
            d.ellipse((lx - 3, 21, lx + 3, 25), fill='#ffe49e')
        # Padel glass divider & cobalt practice turf floor
        d.rectangle((0, 64, w, 72), fill='#223540')
        d.rectangle((0, 72, w, h), fill='#1b5878')
        d.line((0, 72, w, 72), fill='#9ee3f0', width=1)
        d.line((0, 96, w, 96), fill='#d9f4fa', width=2)
        d.line((120, 72, 120, h), fill='#d9f4fa', width=2)
        # Ball hopper on right corner
        d.rectangle((204, 74, 224, 88), fill='#22303a')
        for bx, by in ((208, 76), (213, 75), (218, 76), (210, 79), (216, 79)):
            d.ellipse((bx, by, bx + 3, by + 3), fill='#dcf44e')

    elif club == 1:
        # Regional Clay Circuit: sunlit Mediterranean sky, olive hills, cypresses, Tuscan villa & terracotta court
        for y in range(66):
            t = y / 65
            r = int(56 + t * 172)
            g = int(102 + t * 102)
            b = int(146 + t * 22)
            d.line((0, y, w, y), fill=(r, g, b))
        # Rolling Tuscan olive hills
        d.polygon([(0, 66), (48, 42), (112, 54), (178, 38), (240, 50), (240, 66)], fill='#4c6642')
        # Cream stucco clubhouse & terracotta roof
        d.rectangle((116, 28, 224, 62), fill='#ddd2bc')
        d.polygon([(110, 30), (122, 18), (218, 18), (230, 30)], fill='#a64c30')
        for win in range(126, 214, 18):
            d.rectangle((win, 36, win + 9, 48), fill='#2c4a3c')
        # Bell tower on left
        d.rectangle((22, 12, 46, 62), fill='#cfc3ac')
        d.polygon([(18, 14), (34, 4), (50, 14)], fill='#a64c30')
        d.ellipse((28, 20, 40, 32), fill='#eee4d0', outline='#3c3228')
        # Cypress silhouettes
        for cx, cy in ((12, 62), (62, 62), (82, 64), (232, 62)):
            d.polygon([(cx, cy - 28), (cx - 6, cy), (cx + 6, cy)], fill='#29452c')
        # Terracotta clay terrace + cobalt padel turf strip
        d.rectangle((0, 62, w, 74), fill='#9e5033')
        d.line((0, 62, w, 62), fill='#f2cba0', width=1)
        d.rectangle((0, 74, w, h), fill='#1b5f7a')
        d.rectangle((0, 74, 24, h), fill='#9e5033')
        d.rectangle((w - 24, 74, w, h), fill='#9e5033')
        d.line((24, 74, 24, h), fill='#f7e4c8', width=2)
        d.line((w - 24, 74, w - 24, h), fill='#f7e4c8', width=2)
        d.line((24, 98, w - 24, 98), fill='#f7e4c8', width=2)

    elif club == 2:
        # Coastal Masters: sunset ocean horizon, striped lighthouse, palm fronds & seaside boardwalk court
        for y in range(46):
            t = y / 45
            r = int(28 + t * 184)
            g = int(66 + t * 102)
            b = int(106 + t * 44)
            d.line((0, y, w, y), fill=(r, g, b))
        # Sun glow over sea
        d.ellipse((174, 24, 206, 54), fill='#ffe496')
        # Sea water + golden horizon reflections
        d.rectangle((0, 44, w, 68), fill='#1b4c6b')
        for sy in range(48, 66, 4):
            d.line((164, sy, 214, sy), fill='#f5c470', width=1)
            d.line((18, sy + 1, 96, sy + 1), fill='#488ba8', width=1)
        # Headland + red-and-white striped lighthouse
        d.polygon([(14, 52), (42, 36), (72, 52)], fill='#2a4d42')
        d.rectangle((36, 12, 48, 38), fill='#f0ece2')
        for ly in (16, 24, 32):
            d.rectangle((36, ly, 48, ly + 4), fill='#c44236')
        d.rectangle((35, 8, 49, 13), fill='#ffe89c')
        d.polygon([(34, 8), (42, 3), (50, 8)], fill='#c44236')
        # Festoon harbor string lights hanging cleanly on a smooth catenary wire
        pts = [(x, int(8 + 16 * (1 - ((x - 120) / 120) ** 2))) for x in range(0, w + 1, 6)]
        d.line(pts, fill='#2b3842', width=1)
        for lx in range(18, 224, 22):
            ly = int(8 + 16 * (1 - ((lx - 120) / 120) ** 2))
            od.ellipse((lx - 4, ly - 2, lx + 4, ly + 6), fill=(255, 232, 160, 64))
            d.ellipse((lx - 2, ly, lx + 2, ly + 4), fill='#ffefba')
        # Soft sunlit palm fronds framing the right edge
        for ang_pts in (
            [(240, 42), (218, 34), (206, 40), (222, 42), (240, 46)],
            [(240, 46), (212, 44), (200, 52), (218, 50), (240, 50)],
            [(240, 38), (222, 24), (212, 26), (226, 34), (240, 42)],
        ):
            d.polygon(ang_pts, fill='#214734')
        # Wooden boardwalk & crisp aqua coastal turf
        d.rectangle((0, 66, w, 78), fill='#7a5234')
        for bx in range(0, w, 12):
            d.line((bx, 66, bx, 78), fill='#543620', width=1)
        d.rectangle((0, 78, w, h), fill='#176e88')
        d.line((0, 78, w, 78), fill='#9ef6ff', width=1)
        d.line((0, 100, w, 100), fill='#e0fbff', width=2)
        d.line((120, 78, 120, h), fill='#e0fbff', width=2)

    else:
        # Champions Arena: dramatic night stadium bowl, tiered stands, jumbotron & golden spotlight beams
        d.rectangle((0, 0, w, 70), fill='#0d1224')
        # Stadium tiered crowd stands
        for row in range(20, 64, 5):
            d.rectangle((0, row, w, row + 4), fill='#18223d' if (row // 5) % 2 else '#131b30')
            for sx in range(4, w - 4, 6):
                col = ('#e8b85a', '#6ad8cf', '#e87862', '#8fa8e6')[(sx + row) % 4]
                d.rectangle((sx, row + 1, sx + 2, row + 2), fill=col)
        # Overhead steel gantry & soft translucent golden spotlight beams
        d.rectangle((0, 8, w, 13), fill='#222b45')
        for lx in (32, 82, 158, 208):
            d.rectangle((lx - 5, 11, lx + 5, 15), fill='#fff0b8')
            od.polygon([(lx - 4, 15), (lx + 4, 15), (lx + 30, 118), (lx - 30, 118)], fill=(255, 228, 158, 36))
            od.polygon([(lx - 2, 15), (lx + 2, 15), (lx + 14, 118), (lx - 14, 118)], fill=(255, 242, 196, 28))
        # Central suspended championship jumbotron
        d.rectangle((92, 4, 148, 26), fill='#0b0f1c', outline='#f5c366')
        d.rectangle((95, 7, 145, 23), fill='#172c4d')
        d.polygon([(115, 10), (125, 10), (123, 18), (117, 18)], fill='#ffd666')
        d.rectangle((118, 18, 122, 21), fill='#ffd666')
        # Royal blue-gold LED perimeter board & midnight stadium turf
        d.rectangle((0, 64, w, 73), fill='#1c2c52')
        d.line((0, 65, w, 65), fill='#ffd666', width=2)
        d.rectangle((0, 73, w, h), fill='#144b75')
        d.line((0, 73, w, 73), fill='#ffd666', width=1)
        d.line((0, 97, w, 97), fill='#eef6ff', width=2)
        d.line((120, 73, 120, h), fill='#eef6ff', width=2)

    im = Image.alpha_composite(im, ov)
    return im.resize((480, 240), Image.Resampling.NEAREST)


# 6 Arena Cup Specialist Portraits matching existing 64->192px pixel bust craft
ARENA_PORTRAITS = {
    # Glass Cup · Yara & Noa (coastal teal & silver counterattack kits)
    'yara': ('bun', '#18222a', '#2c2230', '#543c4d', '#8e6b82', '#8f5940', '#cf916a', '#f8c69d', '#1c4d54', '#2e8894', '#a8f2eb'),
    'noa': ('short', '#162229', '#2b2421', '#4a3a30', '#876d5b', '#764730', '#b57852', '#e8b083', '#1c4d54', '#2e8894', '#a8f2eb'),
    # Overhead Cup · Jules & Ren (fiery amber-crimson & charcoal net-pressure kits)
    'jules': ('wave', '#241c20', '#38221e', '#6e3a28', '#b56742', '#995e42', '#da9870', '#ffcca0', '#5c2424', '#a83c32', '#ffd180'),
    'ren': ('spiky', '#1c1a24', '#22222c', '#35374a', '#636887', '#8a583d', '#ca8d68', '#f5be95', '#5c2424', '#a83c32', '#ffd180'),
    # Precision Cup · Aya & Emil (royal sapphire & gold placement kits)
    'aya': ('bob', '#191d2b', '#1d1e2b', '#2f324a', '#5f648a', '#966248', '#d69d78', '#ffd0ac', '#1e3561', '#3562a8', '#ffe082'),
    'emil': ('swept', '#1a1e29', '#382a1e', '#6e5032', '#b38852', '#9c664a', '#dda37c', '#ffd4b0', '#1e3561', '#3562a8', '#ffe082'),
}


def draw_arena_bust(name: str, style: str, ink: str, dark: str, hair: str, shine: str,
                    skin_s: str, skin: str, lit: str, shirt_s: str, shirt: str, trim: str) -> Image.Image:
    im = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    def p(col, *pts):
        d.polygon(list(zip(pts[::2], pts[1::2])), fill=col)

    # Shoulders & athletic cup jersey
    p(ink, 6, 63, 7, 52, 15, 44, 24, 41, 28, 36, 43, 37, 47, 43, 57, 47, 61, 55, 62, 63)
    p(shirt_s, 8, 63, 9, 53, 17, 46, 27, 43, 43, 43, 55, 49, 59, 55, 59, 63)
    p(shirt, 11, 56, 18, 48, 26, 45, 33, 52, 41, 54, 44, 46, 51, 48, 54, 59, 55, 63, 17, 63)
    p(trim, 23, 45, 28, 42, 36, 44, 44, 43, 47, 46, 39, 55, 35, 54, 30, 51)
    # Diagonal cup sash stripe
    d.line((16, 56, 27, 47), fill=trim, width=2)
    d.line((44, 56, 54, 49), fill=trim, width=2)

    # Neck & head
    p(skin_s, 29, 34, 42, 35, 42, 43, 44, 46, 39, 51, 34, 50, 27, 45, 29, 41)
    p(skin, 31, 38, 40, 36, 39, 44, 42, 46, 37, 49, 33, 46, 31, 44)
    p(ink, 19, 14, 25, 8, 32, 6, 43, 9, 48, 15, 49, 23, 48, 32, 44, 40, 38, 44, 33, 42, 26, 37, 20, 30, 18, 23)
    p(skin_s, 22, 19, 31, 12, 43, 13, 47, 18, 47, 30, 44, 37, 38, 41, 34, 40, 26, 35, 22, 30)
    p(skin, 25, 18, 33, 12, 41, 13, 46, 18, 46, 29, 43, 36, 38, 40, 31, 37, 26, 33, 24, 27)
    p(lit, 33, 16, 42, 15, 45, 19, 45, 25, 41, 27, 44, 31, 40, 34, 35, 33, 33, 36, 30, 34)

    # Eyes, brows, nose & determined smile
    p(dark, 27, 22, 32, 21, 36, 21, 36, 23, 31, 22)
    p(dark, 39, 21, 43, 20, 46, 21, 45, 22, 41, 22)
    p('#fff2d6', 29, 24, 34, 24, 35, 25, 30, 26)
    p('#fff2d6', 40, 24, 44, 23, 44, 25, 40, 25)
    p(ink, 32, 24, 34, 24, 34, 26, 32, 26)
    p(ink, 42, 23, 43, 23, 43, 25, 42, 25)
    p(skin_s, 38, 25, 39, 29, 42, 30, 39, 31, 36, 31)
    p('#7a403a', 33, 34, 38, 34, 42, 33, 41, 35, 36, 36)

    # Distinct hairstyles & athletic headbands
    if style == 'bun':
        p(ink, 17, 16, 11, 12, 12, 5, 19, 2, 27, 5, 37, 6, 47, 11, 48, 17, 41, 15, 33, 13, 25, 21, 23, 30, 18, 24)
        p(hair, 18, 14, 13, 10, 14, 6, 19, 4, 26, 7, 36, 8, 45, 12, 46, 15, 39, 13, 32, 12, 24, 20, 22, 27, 19, 22)
        p(shine, 16, 6, 21, 6, 24, 9, 18, 10)
        p(trim, 20, 15, 31, 11, 45, 12, 46, 15, 31, 14, 21, 18)  # athletic headband
    elif style == 'short':
        p(ink, 18, 22, 17, 13, 21, 6, 35, 5, 46, 9, 48, 16, 43, 14, 35, 12, 25, 14, 23, 24)
        p(hair, 19, 17, 20, 10, 26, 7, 36, 7, 44, 10, 46, 14, 41, 12, 33, 11, 25, 12, 22, 21)
        p(shine, 23, 9, 34, 8, 41, 10, 33, 10, 25, 11)
    elif style == 'wave':
        p(ink, 16, 26, 15, 14, 20, 6, 35, 4, 46, 9, 49, 17, 42, 15, 33, 13, 25, 19, 23, 34, 26, 40, 20, 38, 16, 31)
        p(hair, 18, 23, 18, 13, 23, 7, 35, 6, 44, 10, 46, 15, 40, 13, 32, 12, 24, 18, 22, 31, 24, 37, 20, 34)
        p(shine, 22, 9, 34, 7, 41, 10, 32, 10, 23, 14)
    elif style == 'spiky':
        p(ink, 17, 21, 16, 12, 20, 5, 27, 7, 32, 3, 38, 7, 45, 6, 48, 14, 43, 13, 35, 12, 25, 13, 23, 23)
        p(hair, 19, 17, 19, 11, 23, 7, 28, 9, 33, 5, 38, 9, 44, 8, 46, 13, 40, 11, 32, 11, 24, 12, 22, 20)
        p(shine, 24, 9, 32, 7, 40, 10, 32, 10)
        p(trim, 19, 15, 32, 12, 46, 13, 46, 15, 32, 14, 20, 17)
    elif style == 'bob':
        p(ink, 16, 30, 15, 15, 21, 6, 36, 5, 47, 10, 48, 18, 42, 14, 32, 13, 24, 19, 24, 33, 20, 35)
        p(hair, 18, 28, 17, 15, 23, 8, 36, 7, 44, 11, 46, 16, 40, 13, 31, 12, 23, 18, 23, 30, 19, 31)
        p(shine, 21, 10, 35, 8, 42, 11, 31, 11, 22, 15)
    else:
        p(ink, 17, 22, 17, 12, 23, 5, 38, 4, 48, 9, 49, 17, 43, 14, 35, 12, 26, 14, 23, 24)
        p(hair, 19, 17, 20, 10, 26, 7, 38, 6, 45, 10, 46, 14, 40, 12, 33, 11, 25, 12, 22, 21)
        p(shine, 24, 8, 37, 7, 43, 10, 34, 10, 26, 11)

    return im.resize((192, 192), Image.Resampling.NEAREST)


for c in range(4):
    draw_stage(c).save(STAGES / f'stage-club-{c}.webp', lossless=True, method=6)

for name, spec in ARENA_PORTRAITS.items():
    draw_arena_bust(name, *spec).save(PORTRAITS / f'{name}.webp', lossless=True, method=6)

print(f'Generated 4 club stage backdrops and 6 Arena Cup portraits in {ROOT}')

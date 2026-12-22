"""
Original project-authored pixel-art reward cases (8 closed/open rarity chests)
and 4 bespoke club championship trophies for Padel: Road to Glory.

Deterministic Python/Pillow 12.2.0 recipe. Zero external images, stock art,
fonts, AI generators, or copied IP.
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'public/assets/visual-world/rewards'
OUT.mkdir(parents=True, exist_ok=True)

CHEST_THEMES = {
    'common': ('#142127', '#2b4752', '#44707d', '#c99b63', '#f4d9a6', (140, 210, 200)),
    'rare': ('#101d2e', '#1e4b7a', '#2f7ec4', '#72d2ff', '#d4f4ff', (102, 204, 255)),
    'epic': ('#1b122b', '#49257a', '#7c3dc4', '#d18aff', '#f2dbff', (200, 132, 255)),
    'legendary': ('#1c150c', '#573b14', '#9c6c1e', '#ffd45e', '#fff6c8', (255, 214, 92)),
}


def draw_chest(grade: str, opened: bool) -> Image.Image:
    im = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, 'RGBA')
    ink, dark, body, trim, lit, glow_rgb = CHEST_THEMES[grade]

    # Ambient ground shadow
    d.ellipse((10, 48, 54, 58), fill=(6, 12, 16, 115))

    # Open radiant light burst behind & inside case
    if opened:
        d.polygon([(32, 34), (10, 4), (24, 4)], fill=(*glow_rgb, 48))
        d.polygon([(32, 34), (26, 2), (38, 2)], fill=(*glow_rgb, 68))
        d.polygon([(32, 34), (40, 4), (54, 4)], fill=(*glow_rgb, 48))
        d.ellipse((12, 12, 52, 46), fill=(*glow_rgb, 42))

    # Case body (front + depth)
    d.rounded_rectangle((11, 29, 53, 52), radius=4, fill=ink)
    d.rounded_rectangle((13, 31, 51, 50), radius=3, fill=body)
    d.rectangle((13, 42, 51, 50), fill=dark)

    # Reinforced metal straps & corner guards
    for sx in (18, 43):
        d.rectangle((sx, 31, sx + 3, 50), fill=trim)
        d.line((sx, 31, sx, 50), fill=lit, width=1)
    # Corner brackets
    for cx, cy in ((13, 46), (47, 46)):
        d.rectangle((cx, cy, cx + 4, cy + 4), fill=trim)

    if not opened:
        # Closed sculpted lid + top handle
        d.rectangle((25, 14, 39, 19), fill=ink)
        d.rectangle((27, 16, 37, 18), fill=trim)
        d.rounded_rectangle((10, 18, 54, 32), radius=4, fill=ink)
        d.rounded_rectangle((12, 20, 52, 30), radius=3, fill=body)
        d.line((13, 21, 51, 21), fill=lit, width=2)
        for sx in (18, 43):
            d.rectangle((sx, 20, sx + 3, 30), fill=trim)
        # Center lock clasp
        d.rectangle((27, 25, 37, 36), fill=ink)
        d.rectangle((28, 26, 36, 35), fill=trim)
        d.rectangle((30, 28, 34, 33), fill=lit if grade == 'legendary' else dark)
        if grade in ('epic', 'legendary'):
            d.rectangle((31, 29, 33, 31), fill='#ffffff')
    else:
        # Tilted open lid behind
        d.polygon([(11, 29), (15, 11), (49, 11), (53, 29)], fill=ink)
        d.polygon([(13, 28), (16, 13), (48, 13), (51, 28)], fill=dark)
        d.line((16, 13, 48, 13), fill=trim, width=2)
        # Luminous open interior rim
        d.polygon([(13, 28), (51, 28), (49, 33), (15, 33)], fill=lit)
        d.rectangle((26, 26, 38, 32), fill='#ffffff')
        # Front clasp open below lip
        d.rectangle((28, 33, 36, 39), fill=ink)
        d.rectangle((29, 34, 35, 38), fill=trim)
        # Sparkle pixels floating above open chest
        for px, py in ((19, 10), (32, 6), (45, 11), (25, 18), (40, 17)):
            d.rectangle((px, py, px + 1, py + 1), fill=lit)
            d.point((px, py - 1), fill='#ffffff')

    return im.resize((128, 128), Image.Resampling.NEAREST)


def draw_trophy(stage: int) -> Image.Image:
    im = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, 'RGBA')

    # Warm celebratory back glow
    glows = [(238, 198, 122, 36), (242, 162, 98, 40), (112, 224, 240, 42), (255, 214, 96, 52)]
    d.ellipse((10, 6, 54, 50), fill=glows[stage])
    d.ellipse((14, 51, 50, 59), fill=(6, 12, 16, 115))

    ink = '#151c22'
    # Plinth base (wood -> limestone -> slate -> royal obsidian)
    plinths = [('#472c1c', '#6e462d', '#e8c47a'), ('#7d6b58', '#b5a28b', '#e5a45c'),
               ('#1d3544', '#2e556b', '#8ee6f5'), ('#1e1933', '#362e5c', '#ffd666')]
    p_dark, p_body, p_plate = plinths[stage]
    d.polygon([(18, 46), (46, 46), (49, 55), (15, 55)], fill=ink)
    d.polygon([(19, 47), (45, 47), (47, 54), (17, 54)], fill=p_body)
    d.rectangle((18, 52, 46, 54), fill=p_dark)
    d.rectangle((25, 49, 39, 52), fill=p_plate)

    if stage == 0:
        # Municipal Brass & Silver Cup
        d.polygon([(28, 37), (36, 37), (39, 46), (25, 46)], fill=ink)
        d.polygon([(29, 38), (35, 38), (37, 45), (27, 45)], fill='#d6a856')
        # Twin handles
        d.arc((12, 15, 25, 31), 90, 270, fill=ink, width=4)
        d.arc((13, 16, 24, 30), 90, 270, fill='#efc878', width=2)
        d.arc((39, 15, 52, 31), 270, 90, fill=ink, width=4)
        d.arc((40, 16, 51, 30), 270, 90, fill='#efc878', width=2)
        # Chalice bowl
        d.polygon([(19, 13), (45, 13), (42, 30), (35, 38), (29, 38), (22, 30)], fill=ink)
        d.polygon([(21, 15), (43, 15), (40, 29), (34, 36), (30, 36), (24, 29)], fill='#e0b462')
        d.polygon([(24, 16), (31, 16), (29, 31), (25, 28)], fill='#fff0bc')
        d.line((20, 15, 44, 15), fill='#fff6d4', width=2)
    elif stage == 1:
        # Regional Terracotta & Gold Mediterranean Amphora
        d.polygon([(27, 38), (37, 38), (40, 46), (24, 46)], fill=ink)
        d.polygon([(28, 39), (36, 39), (38, 45), (26, 45)], fill='#b85a38')
        # Curved amphora handles
        d.arc((14, 16, 26, 34), 90, 270, fill=ink, width=4)
        d.arc((15, 17, 25, 33), 90, 270, fill='#e6a95e', width=2)
        d.arc((38, 16, 50, 34), 270, 90, fill=ink, width=4)
        d.arc((39, 17, 49, 33), 270, 90, fill='#e6a95e', width=2)
        # Amphora body
        d.polygon([(23, 11), (41, 11), (38, 18), (44, 26), (41, 36), (35, 40), (29, 40), (23, 36), (20, 26), (26, 18)], fill=ink)
        d.polygon([(25, 13), (39, 13), (36, 19), (42, 26), (39, 35), (34, 38), (30, 38), (25, 35), (22, 26), (28, 19)], fill='#c96840')
        d.rectangle((22, 25, 42, 29), fill='#e8b364')
        d.polygon([(26, 19), (31, 19), (29, 35), (25, 33)], fill='#f6cfa0')
        d.line((24, 13, 40, 13), fill='#ffe8b8', width=2)
    elif stage == 2:
        # Coastal Sapphire Wave Sculpture + Golden Padel Sphere
        d.polygon([(22, 46), (20, 31), (26, 17), (38, 11), (44, 17), (37, 24), (32, 31), (40, 38), (42, 46)], fill=ink)
        d.polygon([(24, 45), (22, 31), (28, 18), (38, 13), (42, 17), (35, 24), (30, 32), (38, 39), (40, 45)], fill='#3498c4')
        d.polygon([(24, 42), (24, 31), (29, 20), (37, 15), (34, 21), (28, 31)], fill='#8df0f7')
        # Perched golden padel ball crest
        d.ellipse((30, 22, 43, 35), fill=ink)
        d.ellipse((31, 23, 42, 34), fill='#e8f556')
        d.arc((33, 24, 41, 32), 200, 340, fill='#ffffff', width=1)
    else:
        # Champions Arena Golden Crown Chalice
        d.polygon([(27, 37), (37, 37), (41, 46), (23, 46)], fill=ink)
        d.polygon([(28, 38), (36, 38), (39, 45), (25, 45)], fill='#d99726')
        # Ornate gold wing handles
        d.polygon([(11, 18), (22, 16), (23, 30), (15, 32)], fill=ink)
        d.polygon([(13, 20), (21, 18), (21, 28), (16, 30)], fill='#ffd666')
        d.polygon([(53, 18), (42, 16), (41, 30), (49, 32)], fill=ink)
        d.polygon([(51, 20), (43, 18), (43, 28), (48, 30)], fill='#ffd666')
        # Grand chalice + crown rim
        d.polygon([(18, 11), (24, 15), (32, 8), (40, 15), (46, 11), (43, 31), (36, 38), (28, 38), (21, 31)], fill=ink)
        d.polygon([(20, 14), (25, 17), (32, 11), (39, 17), (44, 14), (41, 30), (35, 36), (29, 36), (23, 30)], fill='#f2b838')
        d.polygon([(24, 17), (31, 14), (30, 34), (25, 30)], fill='#fff2b0')
        # Crimson & emerald championship center gem
        d.polygon([(32, 20), (36, 25), (32, 30), (28, 25)], fill=ink)
        d.polygon([(32, 22), (34, 25), (32, 28), (30, 25)], fill='#5cead6')

    # Crisp highlight stars
    for sx, sy in ((18, 11), (46, 13)):
        d.point((sx, sy), fill='#ffffff')
        d.point((sx + 1, sy), fill='#fff2b2')
        d.point((sx, sy + 1), fill='#fff2b2')

    return im.resize((128, 128), Image.Resampling.NEAREST)


for g in ('common', 'rare', 'epic', 'legendary'):
    draw_chest(g, False).save(OUT / f'chest-{g}-closed.webp', lossless=True, method=6)
    draw_chest(g, True).save(OUT / f'chest-{g}-open.webp', lossless=True, method=6)

for st in range(4):
    draw_trophy(st).save(OUT / f'trophy-club-{st}.webp', lossless=True, method=6)

print(f'Generated 12 original reward & trophy pixel-art assets in {OUT}')

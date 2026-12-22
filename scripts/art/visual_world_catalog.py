"""
Original project-authored catalog pixel art for all 56 non-shoe/non-short
equipment models (14 rackets, 14 jerseys, 14 overgrips, 14 wristbands)
across Tiers 1-4 and existing grades (common, rare, epic, legendary).

Deterministic Python/Pillow 12.2.0 recipe. Zero external images, stock art,
fonts, AI generators, or copied IP. Indexed strictly by existing ARCHIVE_MODELS
IDs in src/experimental/bplus/archive.ts.
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'public/assets/visual-world/catalog'
OUT.mkdir(parents=True, exist_ok=True)

# 4 Club Circuit Tier Palettes: (outline, dark, primary, accent, highlight)
TIER_PALETTES = {
    1: ('#152229', '#234a54', '#398896', '#d88356', '#f4d9a6'),  # T1 Backyard: teal & warm clay
    2: ('#241614', '#693424', '#b85a38', '#e5a45c', '#ffe4b0'),  # T2 Regional Clay: terracotta & limestone
    3: ('#0e1f2d', '#1c4d73', '#2c86b5', '#5ce0d4', '#d8fbff'),  # T3 Coastal Masters: ocean sapphire & aqua
    4: ('#141320', '#2b2548', '#463f78', '#e9b74c', '#fff0b2'),  # T4 Champions Arena: royal obsidian & gold
}

# Rarity Trim Palettes: (rim, glow, badge)
GRADE_TRIM = {
    'common': ('#8fa5ad', '#b8cbd1', '#6e848c'),
    'rare': ('#52b8ff', '#a8e0ff', '#2c7ec4'),
    'epic': ('#c47aff', '#ebd0ff', '#7d39c4'),
    'legendary': ('#ffd25a', '#fff4ba', '#d48b1c'),
}

GRADES = ('common', 'rare', 'epic', 'legendary')


def draw_racket(tier: int, grade: str) -> Image.Image:
    im = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, 'RGBA')
    ink, dark, body, accent, lit = TIER_PALETTES[tier]
    rim, glow, badge = GRADE_TRIM[grade]
    g_idx = GRADES.index(grade)

    # Diagonal orientation: handle bottom-left -> head top-right
    # Subtle rarity aura behind epic/legendary rackets
    if g_idx >= 2:
        aura = (196, 122, 255, 36) if grade == 'epic' else (255, 210, 90, 48)
        d.ellipse((14, 4, 58, 48), fill=aura)

    # Racket head silhouette by tier (T1 round, T2 teardrop, T3 aero teardrop, T4 power diamond)
    if tier == 1:
        outer = [(25, 10), (35, 6), (47, 8), (55, 16), (57, 28), (53, 39), (44, 45), (33, 44), (24, 37), (20, 26), (21, 17)]
        inner = [(28, 14), (36, 10), (45, 12), (51, 18), (53, 27), (49, 36), (42, 41), (34, 40), (27, 34), (24, 25), (25, 18)]
    elif tier == 2:
        outer = [(26, 8), (37, 5), (49, 8), (57, 17), (57, 29), (51, 40), (41, 46), (31, 44), (24, 37), (21, 25), (22, 15)]
        inner = [(29, 12), (37, 9), (47, 12), (53, 19), (53, 28), (48, 37), (40, 42), (32, 40), (27, 34), (25, 25), (26, 17)]
    elif tier == 3:
        outer = [(27, 7), (39, 4), (51, 8), (58, 18), (57, 31), (49, 42), (39, 47), (30, 44), (23, 36), (20, 24), (22, 14)]
        inner = [(30, 11), (39, 8), (49, 12), (54, 19), (53, 29), (46, 38), (38, 42), (31, 40), (26, 33), (24, 24), (26, 16)]
    else:
        # T4 Pro Power Diamond
        outer = [(31, 5), (44, 5), (56, 14), (58, 25), (52, 38), (41, 46), (31, 44), (23, 36), (20, 22), (24, 11)]
        inner = [(33, 9), (43, 9), (52, 16), (54, 25), (48, 35), (40, 41), (32, 40), (26, 33), (24, 22), (27, 14)]

    # Throat bridge & handle
    d.polygon([(26, 38), (34, 44), (23, 55), (15, 48)], fill=ink)
    d.polygon([(17, 45), (24, 51), (13, 60), (6, 54)], fill=ink)
    # Grip wrap
    d.polygon([(17, 47), (22, 51), (13, 59), (8, 55)], fill=dark)
    for k in range(4):
        gx, gy = 9 + k * 3, 55 - k * 2
        d.line((gx, gy, gx + 4, gy + 3), fill=lit if g_idx >= 2 else '#dfd7c4', width=1)
    # Butt cap
    d.polygon([(6, 54), (11, 59), (9, 61), (4, 56)], fill=rim if g_idx >= 1 else accent)

    # Outer frame outline + tier rim body
    d.polygon(outer, fill=ink)
    frame_in = [(int(39 + (x - 39) * 0.91), int(25 + (y - 25) * 0.91)) for x, y in outer]
    d.polygon(frame_in, fill=body)

    # Rarity bevel accent along top-right & lower rim
    if g_idx >= 1:
        d.line(frame_in[:5], fill=rim, width=2)
    if g_idx >= 2:
        d.line(frame_in[4:8], fill=glow, width=2)
    if grade == 'legendary':
        d.line(frame_in[7:] + [frame_in[0]], fill='#ffe485', width=2)

    # Carbon hitting face
    face_fill = '#1b2730' if tier < 4 else '#181826'
    d.polygon(inner, fill=face_fill)
    # Diagonal carbon-weave highlight band across face
    d.polygon([(28, 22), (44, 11), (49, 14), (32, 27)], fill=dark)
    if g_idx >= 2:
        d.polygon([(31, 31), (48, 19), (51, 22), (35, 35)], fill=badge)

    # Throat triangular cutout & bridge strut
    d.polygon([(25, 38), (32, 43), (24, 49), (19, 44)], fill=body)
    d.polygon([(25, 40), (29, 43), (25, 46), (22, 43)], fill=ink)
    if g_idx >= 1:
        d.line((25, 38, 32, 43), fill=rim, width=1)

    # Center emblem stripe by tier & rarity
    if tier >= 2:
        d.polygon([(36, 21), (43, 21), (40, 29), (33, 29)], fill=accent if g_idx < 3 else '#ffd966')
    if grade == 'legendary':
        d.rectangle((37, 23, 41, 27), fill='#fff6c8')

    # Crisp padel hole matrix (perforations)
    for hx in (30, 35, 40, 45, 49):
        for hy in (15, 20, 25, 30, 35):
            if (hx - 39) ** 2 + (hy - 25) ** 2 <= 135:
                d.rectangle((hx, hy, hx + 1, hy + 1), fill='#0a1116')

    # Specular glint top-left of frame
    d.line((30, 10, 36, 8), fill=lit if g_idx < 2 else glow, width=1)
    return im.resize((128, 128), Image.Resampling.NEAREST)


def draw_jersey(tier: int, grade: str) -> Image.Image:
    im = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, 'RGBA')
    ink, dark, body, accent, lit = TIER_PALETTES[tier]
    rim, glow, badge = GRADE_TRIM[grade]
    g_idx = GRADES.index(grade)

    if g_idx >= 2:
        aura = (196, 122, 255, 32) if grade == 'epic' else (255, 210, 90, 44)
        d.ellipse((10, 8, 54, 56), fill=aura)

    # Torso + sleeves silhouette
    sil = [(21, 9), (28, 12), (36, 12), (43, 9), (55, 16), (59, 28), (49, 32), (46, 26),
           (46, 55), (18, 55), (18, 26), (15, 32), (5, 28), (9, 16)]
    d.polygon(sil, fill=ink)
    inner = [(22, 11), (28, 14), (36, 14), (42, 11), (53, 17), (56, 27), (49, 29), (44, 24),
             (44, 53), (20, 53), (20, 24), (15, 29), (8, 27), (11, 17)]
    d.polygon(inner, fill=body)

    # Left shadow & shoulder depth
    d.polygon([(20, 24), (25, 24), (25, 53), (20, 53)], fill=dark)
    d.polygon([(11, 17), (22, 11), (21, 22), (8, 27)], fill=dark)

    # Distinct club pattern per tier
    if tier == 1:
        # Classic horizontal club chest band
        d.rectangle((20, 26, 44, 33), fill=dark)
        d.rectangle((20, 28, 44, 31), fill=accent)
    elif tier == 2:
        # Regional diagonal Mediterranean sash
        d.polygon([(20, 40), (44, 18), (44, 25), (20, 47)], fill=accent)
        d.line((20, 39, 44, 17), fill=lit, width=1)
    elif tier == 3:
        # Coastal ocean chevron V-band
        d.polygon([(20, 25), (32, 34), (44, 25), (44, 31), (32, 40), (20, 31)], fill=accent)
        d.line((20, 24, 32, 33, 44, 24), fill=lit, width=1)
    else:
        # Champions royal gold double chevron + dark side panels
        d.polygon([(20, 23), (32, 33), (44, 23), (44, 28), (32, 38), (20, 28)], fill=accent)
        d.polygon([(20, 31), (32, 41), (44, 31), (44, 34), (32, 44), (20, 34)], fill=lit)

    # Collar by tier (polo vs V-neck vs pro)
    if tier == 1:
        d.polygon([(22, 11), (28, 14), (31, 19), (24, 18)], fill=lit)
        d.polygon([(42, 11), (36, 14), (33, 19), (40, 18)], fill=lit)
    else:
        d.polygon([(24, 11), (32, 19), (40, 11), (37, 11), (32, 16), (27, 11)], fill=rim if g_idx >= 1 else lit)
    d.polygon([(27, 11), (32, 16), (37, 11)], fill=ink)

    # Sleeve cuffs & rarity detailing
    cuff = rim if g_idx >= 1 else accent
    d.line((9, 26, 15, 29), fill=cuff, width=2)
    d.line((55, 26, 49, 29), fill=cuff, width=2)
    if g_idx >= 1:
        d.line((20, 52, 44, 52), fill=rim, width=2)
    if g_idx >= 2:
        # Woven chest crest on right chest
        d.polygon([(35, 19), (41, 19), (41, 24), (38, 26), (35, 24)], fill=ink)
        d.polygon([(36, 20), (40, 20), (40, 23), (38, 25), (36, 23)], fill=glow)
    if grade == 'legendary':
        # Gold shoulder piping & radiant crest star
        d.line((11, 17, 22, 11), fill='#ffe891', width=2)
        d.line((42, 11, 53, 17), fill='#ffe891', width=2)
        d.point((38, 22), fill='#ffffff')

    return im.resize((128, 128), Image.Resampling.NEAREST)


def draw_overgrip(tier: int, grade: str) -> Image.Image:
    im = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, 'RGBA')
    ink, dark, body, accent, lit = TIER_PALETTES[tier]
    rim, glow, badge = GRADE_TRIM[grade]
    g_idx = GRADES.index(grade)

    if g_idx >= 2:
        aura = (196, 122, 255, 34) if grade == 'epic' else (255, 210, 90, 46)
        d.ellipse((8, 12, 56, 54), fill=aura)

    # Unrolling diagonal tape tail behind/bottom-right
    d.polygon([(36, 36), (56, 44), (52, 54), (28, 46)], fill=ink)
    d.polygon([(36, 38), (54, 45), (51, 52), (31, 45)], fill=body)
    d.line((36, 38, 54, 45), fill=lit, width=1)
    # Adhesive finishing tape tip
    d.polygon([(48, 43), (54, 45), (51, 52), (45, 50)], fill=rim if g_idx >= 1 else accent)

    # Main 3D coiled overgrip cylinder
    d.ellipse((10, 14, 48, 50), fill=ink)
    d.ellipse((12, 16, 46, 48), fill=dark)
    # Top spiral face
    d.ellipse((12, 15, 46, 36), fill=ink)
    d.ellipse((14, 17, 44, 34), fill=body)
    # Inner cardboard core hole
    d.ellipse((23, 21, 35, 29), fill=ink)
    d.ellipse((25, 23, 33, 28), fill='#10181f')
    # Spiral wrap rings on top face
    d.arc((16, 18, 42, 33), 0, 360, fill=lit, width=1)
    d.arc((19, 19, 39, 31), 20, 320, fill=dark, width=1)

    # Side cylindrical wall with shading
    d.chord((12, 24, 46, 48), 0, 180, fill=body)
    d.arc((13, 25, 45, 47), 15, 165, fill=dark, width=3)

    # Tier & rarity surface craft (perforations, stripes, gold seal)
    if g_idx >= 1:
        for px in range(18, 42, 4):
            d.point((px, 37), fill=ink)
            d.point((px + 2, 41), fill=ink)
        d.arc((13, 22, 45, 40), 10, 170, fill=rim, width=2)
    if g_idx >= 2:
        d.arc((14, 26, 44, 44), 20, 160, fill=glow, width=1)
        # Embossed pro grip band label
        d.rectangle((24, 34, 34, 42), fill=ink)
        d.rectangle((25, 35, 33, 41), fill=badge)
    if grade == 'legendary':
        d.rectangle((27, 36, 31, 40), fill='#fff5bd')
        d.arc((14, 17, 44, 34), 200, 340, fill='#ffe485', width=2)

    return im.resize((128, 128), Image.Resampling.NEAREST)


def draw_wristband(tier: int, grade: str) -> Image.Image:
    im = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, 'RGBA')
    ink, dark, body, accent, lit = TIER_PALETTES[tier]
    rim, glow, badge = GRADE_TRIM[grade]
    g_idx = GRADES.index(grade)

    if g_idx >= 2:
        aura = (196, 122, 255, 34) if grade == 'epic' else (255, 210, 90, 46)
        d.ellipse((10, 10, 54, 54), fill=aura)

    # 3D cylindrical terry wristband
    d.polygon([(13, 18), (51, 18), (50, 46), (14, 46)], fill=ink)
    d.ellipse((13, 12, 51, 26), fill=ink)
    d.ellipse((14, 40, 50, 52), fill=ink)

    # Body fill + curved shading
    d.rectangle((15, 20, 49, 45), fill=body)
    d.ellipse((15, 41, 49, 50), fill=body)
    # Left/right cylindrical shadow
    d.rectangle((15, 20, 21, 46), fill=dark)
    d.rectangle((44, 20, 49, 46), fill=dark)
    # Top opening (inner terry cavity)
    d.ellipse((15, 14, 49, 25), fill=dark)
    d.ellipse((18, 16, 46, 23), fill='#111a21')

    # Tier & grade horizontal athletic stripes
    d.rectangle((15, 29, 49, 36), fill=accent)
    if g_idx >= 1:
        d.rectangle((15, 26, 49, 28), fill=rim)
        d.rectangle((15, 37, 49, 39), fill=rim)
    else:
        d.line((15, 29, 49, 29), fill=lit, width=1)

    # Terry knit vertical ribs
    for rx in range(18, 47, 3):
        d.line((rx, 21, rx, 25), fill=dark, width=1)
        d.line((rx, 41, rx, 46), fill=dark, width=1)

    # Epic/Legendary woven shield clasp emblem
    if g_idx >= 2:
        d.polygon([(27, 27), (37, 27), (37, 37), (32, 41), (27, 37)], fill=ink)
        d.polygon([(28, 28), (36, 28), (36, 36), (32, 39), (28, 36)], fill=badge)
        d.rectangle((30, 30, 34, 34), fill=glow)
    if grade == 'legendary':
        d.arc((15, 14, 49, 25), 0, 180, fill='#ffe891', width=2)
        d.arc((15, 41, 49, 50), 0, 180, fill='#ffe891', width=2)

    return im.resize((128, 128), Image.Resampling.NEAREST)


DRAWERS = {
    'racket': draw_racket,
    'jersey': draw_jersey,
    'overgrip': draw_overgrip,
    'wristband': draw_wristband,
}

count = 0
for tier in (1, 2, 3, 4):
    grades = GRADES[:3] if tier < 3 else GRADES
    for slot, fn in DRAWERS.items():
        for grade in grades:
            img = fn(tier, grade)
            img.save(OUT / f'{tier}-{slot}-{grade}.webp', lossless=True, method=6)
            count += 1

print(f'Generated {count} original catalog pixel-art assets in {OUT}')

"""Placeholder spectators for the Career World court: python3 scripts/career-art-crowd.py
Writes public/assets/career-art/crowd/1.webp ... 9.webp. Painted files under the same names replace them, no code changes.
Each file: 576 x 272, transparent, one person in three poses side by side (192 x 272 each): watching, clapping, cheering."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / 'public/assets/career-art/crowd'
W, H, SCALE = 24, 34, 8
SKIN = [('#d9a077', '#b77d58'), ('#a96f4a', '#855335'), ('#e6b58f', '#c48f6b'), ('#7d4f36', '#5f3a27')]
HAIR = ['#2a1d1a', '#5a3825', '#8a6a42', '#3b3b46', '#94908a']
SHIRT = [('#6d7f9c', '#526280'), ('#8c6a86', '#6c4f68'), ('#5f8a74', '#476a59'), ('#a07a5d', '#7d5d45'),
         ('#8a8f98', '#696e78'), ('#9c5f5f', '#794646'), ('#546a92', '#3f5174')]


def person(look: int, pose: str) -> Image.Image:
    image = Image.new('RGBA', (W, H))
    draw = ImageDraw.Draw(image)
    (skin, shade), hair, (shirt, fold) = SKIN[look % 4], HAIR[look * 2 % 5], SHIRT[look % 7]
    parts = [(8, 27, 8, 7, '#2c3342'), (7, 15, 10, 12, shirt), (6, 16, 12, 9, shirt), (14, 16, 4, 11, fold), (8, 22, 5, 1, fold)]
    if look % 3 == 0:
        parts += [(11, 15, 2, 12, '#d8d3c6')]
    parts += [(10, 12, 4, 4, shade), (8, 5, 8, 7, skin), (9, 12, 6, 1, skin), (14, 6, 2, 6, shade), (10, 8, 1, 1, '#2b2020'),
              (13, 8, 1, 1, '#2b2020'), (11, 10, 2, 1, shade), (8, 3, 8, 3, hair), (9, 2, 6, 1, hair), (7, 4, 1, 4, hair), (16, 4, 1, 4, hair)]
    if look % 3 == 1:
        parts += [(6, 5, 2, 11, hair), (16, 5, 2, 11, hair)]
    if look % 4 == 3:
        parts += [(8, 2, 8, 3, '#b8b2a4'), (6, 5, 11, 1, '#8f897c')]
    parts += {
        'watch': [(4, 17, 2, 8, shirt), (18, 17, 2, 8, fold), (4, 25, 2, 2, skin), (18, 25, 2, 2, shade)],
        'clap': [(5, 17, 2, 5, shirt), (17, 17, 2, 5, fold), (6, 20, 4, 2, shirt), (14, 20, 4, 2, fold), (10, 18, 4, 4, skin), (12, 18, 1, 4, shade)],
        'cheer': [(4, 7, 2, 11, shirt), (18, 7, 2, 11, fold), (4, 3, 2, 4, skin), (18, 3, 2, 4, shade), (10, 10, 4, 2, '#5a2a26')],
    }[pose]
    for grow in (1, 0):  # an outline first, then the colours
        for x, y, w, h, color in parts:
            draw.rectangle((x - grow, y - grow, x + w - 1 + grow, y + h - 1 + grow), fill='#161a24' if grow else color)
    return image


OUT.mkdir(parents=True, exist_ok=True)
for look in range(9):
    sheet = Image.new('RGBA', (3 * W, H))
    for i, pose in enumerate(('watch', 'clap', 'cheer')):
        sheet.paste(person(look, pose), (i * W, 0))
    sheet.resize((3 * W * SCALE, H * SCALE), Image.NEAREST).save(OUT / f'{look + 1}.webp', lossless=True)

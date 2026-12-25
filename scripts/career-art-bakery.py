"""Placeholder of Rosa's bakery for the story: python3 scripts/career-art-bakery.py
Writes public/assets/career-art/scenes/bakery.webp (720 x 1280). A painted file under the same name replaces it, no code changes."""
from PIL import Image, ImageDraw

W, H, S = 90, 160, 8
im = Image.new('RGB', (W, H), '#6b3f2c')
d = ImageDraw.Draw(im)
box = lambda x, y, w, h, c: d.rectangle((x, y, x + w - 1, y + h - 1), fill=c)
for y in range(0, 92, 7):  # tiles behind the counter
    for x in range(-(y // 7 % 2) * 6, W, 12):
        box(x, y, 11, 6, '#7b4a33')
box(0, 0, W, 5, '#3a211a')
for x in range(0, W, 10):  # awning
    box(x, 5, 10, 11, '#c4494a' if x // 10 % 2 else '#f3e3c0')
    d.ellipse((x, 12, x + 9, 19), fill='#c4494a' if x // 10 % 2 else '#f3e3c0')
box(27, 26, 36, 15, '#3a211a'); box(28, 27, 34, 13, '#24423b')  # the score comes before the prices
for x, h in ((33, 7), (38, 5), (48, 6), (54, 7)):
    box(x, 30, 3, h, '#e9f0dc')
box(44, 31, 1, 2, '#e9f0dc'); box(44, 35, 1, 2, '#e9f0dc')
for y in (56, 74):  # shelves with bread
    box(6, y, 78, 3, '#3a211a'); box(6, y, 78, 1, '#a06a3f')
    for i, x in enumerate(range(9, 78, 12)):
        long = (i + y) % 3 == 0
        d.ellipse((x, y - 8, x + (10 if long else 8), y - 1), fill='#a55a22')
        d.ellipse((x + 1, y - 8, x + (9 if long else 7), y - 3), fill='#d98f45')
        box(x + 3, y - 7, 1, 3, '#f3c98a'); box(x + 6, y - 7, 1, 3, '#f3c98a')
for x in (18, 70):  # lamps
    box(x, 16, 1, 8, '#2a1814'); d.ellipse((x - 4, 22, x + 4, 28), fill='#ffd98a'); box(x - 5, 21, 11, 3, '#2a1814')
box(0, 92, W, 5, '#d8a566'); box(0, 97, W, 2, '#8a5a33'); box(0, 99, W, 61, '#4a2a20')
for x in range(4, W, 21):
    box(x, 105, 17, 48, '#5c3627'); box(x + 2, 107, 13, 44, '#532f23')
im.resize((W * S, H * S), Image.NEAREST).save('public/assets/career-art/scenes/bakery.webp', quality=88, method=6)

"""The shields of the three World League divisions, to stand beside the painted Tour cups.

A shield with the number of the division on the pedestal of a painted cup, drawn at four times the size and reduced.
Run: python3 scripts/art/league_shields.py
"""
from math import cos, pi, sin
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2] / 'public/assets'
ICONS, OUT = ROOT / 'career-art/icons', ROOT / 'visual-world/rewards'
K, N = 4, 256
S = N * K


def shield(cx, top, w, h, steps=40):
    """Flat top with a small rise in the middle, straight shoulders and a pointed foot."""
    right = [(cx, top - h * .05), (cx + w * .28, top + h * .015), (cx + w / 2, top - h * .01), (cx + w / 2, top + h * .5)]
    right += [(cx + w / 2 * cos(t * pi / 2) ** .8, top + h * .5 + h * .5 * sin(t * pi / 2)) for t in (i / steps for i in range(1, steps))]
    right.append((cx, top + h))
    return right + [(2 * cx - x, y) for x, y in reversed(right[1:-1])]


def mask(points):
    m = Image.new('L', (S, S))
    ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in points], fill=255)
    return m


def blend(light, mid, dark):
    """Light from the upper left, as on the painted cups."""
    ramp = Image.linear_gradient('L').resize((S * 2, S * 2)).rotate(38, resample=Image.BILINEAR)
    ramp = ramp.crop((S // 2, S // 2, S // 2 + S, S // 2 + S))
    half = lambda a, b, box: Image.composite(Image.new('RGB', (S, S), b), Image.new('RGB', (S, S), a), ramp.point(lambda v: max(0, min(255, (v - box) * 2))))
    return Image.composite(half(mid, dark, 128), half(light, mid, 0), ramp.point(lambda v: 255 if v > 128 else 0))


def numeral(d, count, cx, top, h, fill, grow=0):
    """Straight serif strokes, wide enough to be read at 28 pixels."""
    w, gap = 15, 9
    left = cx - (count * w + (count - 1) * gap) / 2
    for i in range(count):
        x = left + i * (w + gap)
        d.rectangle([(x - grow) * K, (top - grow) * K, (x + w + grow) * K, (top + h + grow) * K], fill=fill)
    for y in (top, top + h - 9):
        d.rectangle([(left - 6 - grow) * K, (y - grow) * K, (left + count * w + (count - 1) * gap + 6 + grow) * K, (y + 9 + grow) * K], fill=fill)


def draw(div, cup, metal, face, ink):
    im = Image.new('RGBA', (S, S))
    stand = Image.open(ICONS / f'cup-{cup}.webp').convert('RGBA')
    stand.paste((0, 0, 0, 0), (0, 0, N, 204))
    im.alpha_composite(stand.resize((S, S), Image.LANCZOS))
    foot = [(112, 176), (144, 176), (152, 210), (104, 210)]
    im.paste(ImageChops.multiply(blend(*metal), Image.new('RGB', (S, S), '#d8d8d8')), mask(foot))
    rim, edge, well = shield(128, 24, 150, 172), shield(128, 27, 143, 164), shield(128, 40, 116, 134)
    im.paste(ink, mask(rim))
    im.paste(blend(*metal), mask(edge))
    im.paste(ink, mask(shield(128, 38, 120, 138)))
    im.paste(blend(*face), mask(well))
    # A net across the shield: the League is played on every court of the world.
    net = Image.new('RGBA', (S, S)); d = ImageDraw.Draw(net)
    for i in range(-16, 32):
        d.line([(i * 14 * K, 0), ((i * 14 + 220) * K, S)], fill=(255, 255, 255, 26), width=K)
        d.line([((i * 14) * K, S), ((i * 14 + 220) * K, 0)], fill=(255, 255, 255, 26), width=K)
    im.paste(Image.alpha_composite(im, net), mask(well))
    number = Image.new('L', (S, S)); numeral(ImageDraw.Draw(number), div, 128, 70, 62, 255)
    outer = Image.new('L', (S, S)); numeral(ImageDraw.Draw(outer), div, 128, 70, 62, 255, 3)
    im.paste(ink, outer); im.paste(blend(*metal), number)
    shine = ImageChops.subtract(mask(edge), ImageChops.offset(mask(edge), 3 * K, 3 * K)).filter(ImageFilter.GaussianBlur(K))
    im.paste('#ffffff', shine.point(lambda v: v * 6 // 10))
    im.resize((N, N), Image.LANCZOS).save(OUT / f'league-{div}.webp', quality=90, method=6)


draw(3, 'open', ('#f3b27c', '#c27a45', '#7c4522'), ('#2c6d8c', '#1b4c68', '#0f2f45'), '#3a1c0d')
draw(2, 'regional', ('#f6fbff', '#b4c2cd', '#6f808d'), ('#3a6fae', '#254c85', '#142d56'), '#1d2731')
draw(1, 'national', ('#ffe9a0', '#e3b13b', '#9a6a17'), ('#8a4fb0', '#5d2f82', '#371a52'), '#3d2408')

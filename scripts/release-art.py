#!/usr/bin/env python3
"""Draws public/assets/release/*: the app icons and the picture shown when a link is shared.

Made only from the project's own art. Needs Pillow. Run: python3 scripts/release-art.py
"""
import os
from PIL import Image, ImageDraw, ImageFilter

ART = 'public/assets/'
OUT = ART + 'release/'


def load(path):
    return Image.open(ART + path + '.webp').convert('RGBA')


def glow(size, centre, radius, colour):
    layer = Image.new('RGBA', size)
    x, y = centre
    ImageDraw.Draw(layer).ellipse((x - radius, y - radius, x + radius, y + radius), fill=colour)
    return layer.filter(ImageFilter.GaussianBlur(radius * .45))


def put(canvas, art, height, centre):
    art = art.crop(art.getbbox())
    art = art.resize((round(art.width * height / art.height), height), Image.LANCZOS)
    shadow = Image.new('RGBA', canvas.size)
    x, y = round(centre[0] - art.width / 2), round(centre[1] - height / 2)
    shadow.paste((4, 14, 20, 150), (x + height // 40, y + height // 28), art.getchannel('A'))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(height / 45)))
    canvas.alpha_composite(art, (x, y))


def icon(safe):
    """`safe` keeps the racket inside the circle a phone may cut the icon to."""
    im = Image.new('RGBA', (1024, 1024), (15, 74, 82, 255))
    im.alpha_composite(glow(im.size, (512, 430), 420, (44, 158, 150, 255)))
    lines = ImageDraw.Draw(im)
    lines.line((0, 800, 1024, 800), fill=(214, 244, 236, 120), width=14)
    lines.line((512, 800, 512, 1024), fill=(214, 244, 236, 120), width=14)
    put(im, load('career-art/gear/4-racket-drive'), 640 if safe else 800, (490, 500))
    r, (x, y) = (62, (735, 700)) if safe else (78, (800, 745))
    ball = Image.new('RGBA', im.size)
    draw = ImageDraw.Draw(ball)
    draw.ellipse((x - r, y - r, x + r, y + r), fill=(222, 240, 84), outline=(38, 44, 24), width=12)
    disc = Image.new('L', im.size)
    ImageDraw.Draw(disc).ellipse((x - r + 11, y - r + 11, x + r - 11, y + r - 11), fill=255)
    seams = Image.new('RGBA', im.size)
    draw = ImageDraw.Draw(seams)
    draw.arc((x - r * 2, y - r, x - r * .15, y + r), -62, 62, fill=(250, 252, 226), width=11)
    draw.arc((x + r * .15, y - r, x + r * 2, y + r), 118, 242, fill=(250, 252, 226), width=11)
    ball.paste(seams, (0, 0), Image.composite(seams.getchannel('A'), Image.new('L', im.size), disc))
    im.alpha_composite(ball)
    return im.convert('RGB')


def share():
    stage = load('visual-world/stages/stage-club-3')
    scale = max(1200 / stage.width, 630 / stage.height)
    stage = stage.resize((round(stage.width * scale), round(stage.height * scale)), Image.NEAREST)
    left, top = (stage.width - 1200) // 2, (stage.height - 630) // 2
    im = stage.crop((left, top, left + 1200, top + 630))
    im.alpha_composite(Image.new('RGBA', im.size, (8, 20, 30, 70)))
    put(im, load('wave-x3/busts/bust-mia-leo-b'), 430, (960, 420))
    put(im, load('wave-x3/busts/bust-mia-leo-a'), 430, (760, 420))
    put(im, load('wave-x3/busts/bust-alex'), 540, (330, 365))
    return im.convert('RGB')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    plain = icon(False)
    for side in (192, 512):
        plain.resize((side, side), Image.LANCZOS).save(f'{OUT}icon-{side}.png', optimize=True)
    plain.resize((224, 224), Image.LANCZOS).save(f'{OUT}boot.webp', quality=80, method=6)  # the first picture: light enough to arrive at once
    icon(True).resize((512, 512), Image.LANCZOS).save(f'{OUT}icon-maskable.png', optimize=True)
    share().save(f'{OUT}share.jpg', quality=84, optimize=True)

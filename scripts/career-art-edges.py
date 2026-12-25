#!/usr/bin/env python3
"""Alex, Mia and Leo for Career World without the light ragged edge left from cutting them out: the edge is trimmed and gets the
thin dark outline of the painted set. The source busts stay as they are for older profiles.
Needs Pillow. Run: python3 scripts/career-art-edges.py
"""
from PIL import Image, ImageChops, ImageFilter

SRC, OUT = 'public/assets/wave-x3/busts/', 'public/assets/career-art/faces/'
OUTLINE = (44, 26, 24)


def clean(im):
    w, h = im.size
    # The bottom edge is the crop of the picture, not an outline: extend it before trimming.
    tall = Image.new('RGBA', (w, h + 16))
    tall.paste(im, (0, 0))
    tall.paste(im.crop((0, h - 1, w, h)).resize((w, 16)), (0, h))
    solid = tall.getchannel('A').point(lambda v: 255 if v > 128 else 0)
    body = solid.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.1)).point(lambda v: max(0, min(255, (v - 90) * 3)))
    inner = solid.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(1.1))
    rgb = Image.composite(tall.convert('RGB'), Image.new('RGB', tall.size, OUTLINE), inner)
    # Keep what is already dark at the edge, darken only the light fringe.
    rgb = ImageChops.darker(rgb, tall.convert('RGB').filter(ImageFilter.MinFilter(3)).point(lambda v: min(255, v + 90)))
    rgb.putalpha(body)
    return rgb.crop((0, 0, w, h))


if __name__ == '__main__':
    for source, name in (('bust-alex', 'alex'), ('bust-mia-leo-a', 'mia'), ('bust-mia-leo-b', 'leo')):
        clean(Image.open(f'{SRC}{source}.webp').convert('RGBA')).save(f'{OUT}{name}.webp', 'WEBP', quality=88, method=6)

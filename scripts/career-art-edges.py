#!/usr/bin/env python3
"""Alex, Mia and Leo for Career World without the light ragged edge left from cutting them out: the light pixels take
the colour beside them and a thin dark outline of the painted set. No hair is cut. The source busts stay as they are for older profiles.
Needs Pillow. Run: python3 scripts/career-art-edges.py
"""
from PIL import Image, ImageChops, ImageFilter, ImageMath

SRC, OUT = 'public/assets/wave-x3/busts/', 'public/assets/career-art/faces/'
OUTLINE = (44, 26, 24)


def clean(im):
    """The silhouette stays to the last hair. Only light pixels of the rim take the colour that lies just inside them."""
    w, h = im.size
    # The bottom edge is the crop of the picture, not an outline: extend it first.
    tall = Image.new('RGBA', (w, h + 16))
    tall.paste(im, (0, 0))
    tall.paste(im.crop((0, h - 1, w, h)).resize((w, 16)), (0, h))
    rgb, solid = tall.convert('RGB'), tall.getchannel('A').point(lambda v: 255 if v > 100 else 0)
    core = solid.filter(ImageFilter.MinFilter(7))
    # Colours of the core spread outwards ring by ring.
    spread, known = Image.composite(rgb, Image.new('RGB', tall.size), core), core
    for _ in range(12):
        near, weight = spread.filter(ImageFilter.BoxBlur(1)), known.filter(ImageFilter.BoxBlur(1))
        ring = ImageChops.subtract(weight.point(lambda v: 255 if v else 0), known)
        full = Image.merge('RGB', [ImageMath.lambda_eval(lambda a: a['convert'](a['min'](a['c'] * 255 / a['max'](a['w'], 1), 255), 'L'), c=c, w=weight) for c in near.split()])
        spread, known = Image.composite(full, spread, ring), ImageChops.lighter(known, ring)
    light = ImageChops.subtract(rgb.convert('L'), spread.convert('L')).point(lambda v: min(255, max(0, v - 6) * 14))
    rim = ImageChops.multiply(ImageChops.subtract(solid, core), light)
    out = Image.composite(spread, rgb, ImageChops.multiply(rim, known))
    edge = ImageChops.subtract(solid, solid.filter(ImageFilter.MinFilter(3))).filter(ImageFilter.GaussianBlur(.8)).point(lambda v: min(150, v))
    out = Image.composite(ImageChops.darker(out, Image.new('RGB', tall.size, OUTLINE)), out, edge)
    out.putalpha(ImageChops.darker(tall.getchannel('A').filter(ImageFilter.GaussianBlur(.6)), solid.filter(ImageFilter.MaxFilter(3))))
    return out.crop((0, 0, w, h))


if __name__ == '__main__':
    for source, name in (('bust-alex', 'alex'), ('bust-mia-leo-a', 'mia'), ('bust-mia-leo-b', 'leo')):
        clean(Image.open(f'{SRC}{source}.webp').convert('RGBA')).save(f'{OUT}{name}.webp', 'WEBP', quality=88, method=6)

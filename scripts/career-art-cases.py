#!/usr/bin/env python3
"""Puts the three pictures of every large case on one spot, so that only the lid moves when they change, and makes them light for a phone.

Run once on fresh 768 px files from the art order: python3 scripts/career-art-cases.py [folder with the fresh files]
"""
import sys
from PIL import Image

OUT = 'public/assets/career-art/cases/'
SIZE, FOOT, SPAN = 640, (214, 622), 406  # canvas; the front corner of the case on the ground; from that corner to the right edge


def corner(im):
    """The lowest point of the case and its right edge, without the soft light around it."""
    solid = im.getchannel('A').point(lambda a: 255 if a > 200 else 0)
    left, _, right, bottom = solid.getbbox()
    row = solid.crop((left, bottom - 3, right, bottom)).getbbox()
    return left + (row[0] + row[2]) / 2, bottom, right


for rank in ('common', 'rare', 'epic', 'legendary'):
    for state in ('closed', 'ajar', 'open'):
        name = f'{rank}-{state}.webp'
        im = Image.open((sys.argv[1].rstrip('/') + '/' if len(sys.argv) > 1 else OUT) + name).convert('RGBA')
        if im.width == SIZE:
            sys.exit('These files are done already')
        x, y, right = corner(im)
        k = SPAN / (right - x)
        # One step from the source to the canvas, so the drawing is resampled only once.
        out = im.transform((SIZE, SIZE), Image.AFFINE, (1 / k, 0, x - FOOT[0] / k, 0, 1 / k, y - FOOT[1] / k), Image.BICUBIC)
        out.save(OUT + name, quality=80, method=6)
        print(name, round(k, 3), out.getchannel('A').point(lambda a: 255 if a > 200 else 0).getbbox())

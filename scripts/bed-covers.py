#!/usr/bin/env python3
"""Raises each bed's own covers over a sleeping body: the painted bedding of the room is bent over a hump and shaded, nothing new is painted.

Writes one transparent picture per bed, the size of its room, which the Living Home lays over the athlete's shoulders. Run again after a room's art changes:
    python3 scripts/bed-covers.py            (needs numpy, scipy and Pillow)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ASSETS = Path(__file__).resolve().parent.parent / 'public/assets'
K = 3  # drawn larger, then reduced
# All points in % of the room. `cover` is the bedding that can move, `head` the middle of the neck, `feet` the soles, `across` the bed's width towards the viewer.
BEDS = [
    dict(room='wave-x2/room-0-warm.webp', neck=(23.2, 60.6), feet=(37.2, 66.8), across=(-.886, .463), wide=4.3, high=2.7,
         cover=[(28.6, 58.3), (30.6, 58.4), (32.4, 59.6), (43.9, 65.4), (43.4, 66.2), (35.4, 70.2), (33.4, 70), (33.2, 75.2), (31.5, 74.2), (20.6, 69), (18.2, 67.6), (18.1, 65), (19.6, 63.1)]),
    dict(room='unified-career/room-1.webp', neck=(28.5, 58), feet=(43, 65), across=(-.89, .46), wide=4.1, high=2.4,
         cover=[(34.7, 54.9), (36, 55), (39.4, 56.8), (51.4, 62.6), (39.1, 67.6), (38.1, 68.3), (38.1, 73.9), (36.3, 73.5), (25.4, 67.5), (22.1, 65.8), (22.2, 61.6), (23.3, 60.1)]),
    dict(room='unified-career/room-2.webp', neck=(26.6, 57.7), feet=(41.2, 64.6), across=(-.89, .46), wide=4.1, high=2.4,
         cover=[(33.4, 54.3), (34.6, 54.4), (37.1, 55.8), (42.1, 58.3), (50.9, 62.9), (38.7, 67.6), (38.2, 68.3), (38, 74.2), (36.1, 73.7), (34.9, 73.3), (28.9, 69.9), (23.5, 66.9), (20.1, 65.8), (20.2, 62), (21.3, 60.3)]),
    dict(room='unified-career/room-3.webp', neck=(26, 57.4), feet=(37.8, 62.9), across=(-.89, .46), wide=4.1, high=2.4,
         cover=[(32.7, 53.7), (33.8, 53.8), (36.3, 55.2), (40.4, 57.1), (47, 60.5), (35.8, 67.3), (34.4, 67.4), (33.9, 72.1), (31.6, 71.7), (26.6, 69.1), (22.5, 66.6), (19.4, 65.2), (19.7, 61.3), (20.9, 60)]),
]
# Height of a body lying on its back, from the neck to the soles: chest, waist, hips, knees, shins, toes.
ALONG, RISE = [-.35, -.02, .16, .34, .48, .66, .82, .93, 1.02, 1.2], [.5, .84, 1, .8, .88, .8, .64, .74, .6, 0]
WIDTH = [.95, 1, 1, .92, .95, .84, .74, .74, .66, .5]


def hump(bed, x, y):
    """Height over the bed, how far along the body and how far across it, for points of the bed's plane."""
    (nx, ny), (fx, fy), (ax, ay) = bed['neck'], bed['feet'], bed['across']
    ux, uy = fx - nx, fy - ny
    turn = ux * ay - uy * ax
    along = ((x - nx) * ay - (y - ny) * ax) / turn
    across = ((y - ny) * ux - (x - nx) * uy) / turn
    side = across / (bed['wide'] * np.interp(along, ALONG, WIDTH))
    body = np.clip(1 - np.abs(side) ** 2.2, 0, 1) ** .8
    creases = 1 + .07 * np.sin(along * 21 + side * 2.4) * np.clip(1 - np.abs(side), 0, 1)
    return bed['high'] * nd.gaussian_filter1d(np.interp(along, ALONG, RISE), 1, axis=1) * body * creases, along, side


def raised(bed):
    room = Image.open(ASSETS / bed['room']).convert('RGB')
    size = room.width
    s = size * K
    big = np.asarray(room.resize((s, s), Image.LANCZOS)).astype(float)
    mask = Image.new('L', (s, s))
    ImageDraw.Draw(mask).polygon([(x * s / 100, y * s / 100) for x, y in bed['cover']], fill=255)
    cover = np.asarray(mask) > 0
    y, x = np.mgrid[:s, :s] * 100. / s
    h, along, side = hump(bed, x, y)
    h = np.where(cover, nd.gaussian_filter(h, K * 1.5), 0)
    fall = np.gradient(h, axis=0) * s / 100  # above 0 on the far side of the body, below 0 on the side of the viewer
    light = 1 + .1 * np.clip(fall, 0, 1) - .2 * np.clip(-fall, 0, 1.3)
    foot = np.exp(-((np.abs(side) - 1.04) / .13) ** 2) * (side > 0) * (along > -.1) * (along < 1.05)
    light -= .16 * foot
    paint = np.clip(big * light[..., None] ** np.array((.8, 1.08, 1.06)), 0, 255)  # warm shadows, as in the rooms

    out, source = np.zeros((s, s, 3)), np.full((s, s), -1.)
    rows = np.arange(s)
    lift = h * s / 100
    for c in np.flatnonzero(cover.any(0)):
        own = rows[cover[:, c]]
        top = own - lift[own, c]
        # From the far side to the near one, so that the near side hides what is behind the body.
        for a, b, p, q in zip(top[:-1], top[1:], own[:-1], own[1:]):
            if q - p > 1 or b <= a:
                continue
            for r in range(int(np.ceil(a)), int(np.floor(b)) + 1):
                out[r, c], source[r, c] = paint[p, c], p
    drawn = source >= 0
    drawn = nd.binary_closing(drawn, iterations=2) | drawn
    holes = drawn & (source < 0)
    if holes.any():
        at = nd.distance_transform_edt(source < 0, return_distances=False, return_indices=True)
        out[holes], source[holes] = out[at[0][holes], at[1][holes]], source[at[0][holes], at[1][holes]]
    # The far outline of the body, drawn as the room draws its own lines.
    step = np.zeros_like(source)
    step[1:] = source[1:] - source[:-1]
    ridge = drawn & (step > K * 3) & np.roll(drawn, 1, 0)
    ridge |= drawn & ~np.roll(drawn, 1, 0) & (np.take_along_axis(lift, np.clip(source, 0, s - 1).astype(int), 0) > K * 2)
    line = nd.binary_dilation(ridge, iterations=K - 1) & drawn
    out[line] = out[line] * .3 + np.array((38, 20, 18)) * .7
    picture = np.dstack([out, drawn * 255.])
    picture[~drawn, :3] = nd.uniform_filter(out, (5, 5, 0))[~drawn]
    return Image.fromarray(np.clip(picture, 0, 255).astype(np.uint8), 'RGBA').resize((size, size), Image.BOX)


if __name__ == '__main__':
    for tier, bed in enumerate(BEDS):
        path = ASSETS / f'career-homes/bed-cover-{tier}.webp'
        raised(bed).save(path, quality=88, alpha_quality=95, method=6)
        print(path.name, path.stat().st_size, 'bytes')

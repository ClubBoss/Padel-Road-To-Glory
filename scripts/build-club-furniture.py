"""Draw replacement furniture from original pixel primitives. Requires Pillow."""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "public/assets/club-furniture"
OUT.mkdir(exist_ok=True)
INK = "#232332"
WOOD = "#86563f"
LIT = "#b67a52"
SHADE = "#53374a"
BRASS = "#dcaa65"
CREAM = "#e8d3a5"


def draw(name, size):
    w, h = size
    tier_two = name.endswith("t2")
    kind = name.split("_")[0]
    im = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(im)
    d.ellipse((1, h - 5, w - 2, h - 1), fill=(18, 22, 34, 110))

    def plate(points, color):
        d.polygon(points, fill=color, outline=INK)

    def legs(xs, y):
        for x in xs:
            d.rectangle((x, y, x + 2, h - 4), fill=WOOD, outline=INK)

    if kind == "bed":
        legs((4, w - 6), h - 8)
        plate([(2, 8), (12, 3), (13, 21), (w-2, 21), (w-2, h-7), (2, h-4)], WOOD)
        plate([(6, 15), (w-9, 12), (w-3, h-12), (7, h-10)], CREAM)
        color = "#4a937f" if tier_two else "#787496"
        plate([(13, 19), (w-7, 14), (w-3, h-12), (13, h-10)], color)
        d.line((15, h-13, w-5, h-15), fill="#ddd0b4")
        d.rectangle((5, 15, 13, 21), fill="#f8e8ca", outline=INK)
    elif kind == "desk":
        legs((4, w-7), 10)
        plate([(2, 7), (w-6, 5), (w-2, 10), (4, 13)], LIT)
        plate([(4, 13), (w-2, 10), (w-2, 14), (4, 17)], WOOD)
        if tier_two:
            d.rectangle((w-16, 15, w-6, h-7), fill=SHADE, outline=INK)
            d.line((w-13, 18, w-8, 18), fill=BRASS)
    elif kind == "chair":
        legs((5, w-5), 19)
        seat = "#32766b" if tier_two else WOOD
        plate([(3, 3), (w-5, 3), (w-5, 17), (3, 18)], seat)
        d.line((5, 6, w-7, 6), fill=BRASS)
        plate([(3, 18), (w-5, 16), (w-2, 21), (5, 23)], seat)
    elif kind == "pc":
        d.rectangle((w//2-2, 17, w//2+2, h-6), fill=SHADE)
        d.rectangle((4, h-6, w-5, h-4), fill=INK)
        d.rectangle((1, 2, w-2, 18), fill=INK, outline=LIT)
        d.rectangle((3, 4, w-4, 15), fill="#214953")
        d.line((5, 12, 5, 7, w-7, 7, w-7, 12, 5, 12), fill="#71ad9a")
        d.line((w//2, 7, w//2, 12), fill="#71ad9a")
    elif kind == "decor":
        d.rectangle((4, 13, w-5, h-4), fill=WOOD, outline=INK)
        d.rectangle((3, 4, w-4, 17), fill="#29575d" if tier_two else "#244449", outline=LIT)
        d.line((6, 6, w-7, 6), fill="#85b5a8")
        d.point((w//2, 11), fill=BRASS)
        d.point((w//2+1, 10), fill=BRASS)
    else:
        plate([(2, 6), (w//2, 2), (w-3, 6), (w-3, h-4), (2, h-4)], LIT)
        d.rectangle((w//2-1, 5, w//2+1, h-5), fill=CREAM)
        d.line((2, 8, w-3, 8), fill=SHADE)
    return im


SIZES = {
    "bed_t1": (130, 90), "bed_t2": (140, 97),
    "desk_t1": (112, 84), "desk_t2": (126, 94),
    "chair_t1": (56, 68), "chair_t2": (62, 74),
    "pc_t1": (52, 50), "pc_t2": (68, 54),
    "decor_t1": (72, 68), "decor_t2": (90, 78), "parcel_box": (40, 34),
}
for name, size in SIZES.items():
    logical = tuple((n + 1) // 2 for n in size)
    draw(name, logical).resize(size, Image.Resampling.NEAREST).save(OUT / (name + ".png"), optimize=True)

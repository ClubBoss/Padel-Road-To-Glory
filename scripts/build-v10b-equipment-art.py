"""Rebuild original hand-authored pixel tiles with Pillow. No external input art."""
from pathlib import Path
from PIL import Image, ImageDraw

OUTPUT = Path(__file__).resolve().parents[1] / "public/assets/v10b"
OUTPUT.mkdir(parents=True, exist_ok=True)
INK = "#221d22"
CREAM = "#f5d6a1"

# Front-facing head outlines share one diagonal product-photo perspective.
PROFILES = {
    "round": [(8, 1), (21, 1), (27, 4), (30, 10), (30, 21), (27, 27), (21, 31), (9, 31), (3, 27), (0, 21), (0, 10), (3, 4)],
    "drop": [(7, 1), (22, 1), (28, 5), (30, 12), (28, 22), (23, 28), (17, 32), (13, 32), (7, 28), (2, 22), (0, 12), (2, 5)],
    "diamond": [(5, 1), (24, 1), (29, 5), (30, 14), (26, 23), (18, 31), (12, 31), (4, 23), (0, 14), (1, 5)],
    "oval": [(10, 0), (20, 0), (26, 4), (29, 11), (29, 22), (25, 30), (18, 33), (11, 33), (4, 30), (0, 22), (0, 11), (4, 4)],
}
# Edge highlight, edge shadow, face, face shadow, and grip.
MODELS = {
    "borrowed": ("round", "#d3a96d", "#654630", "#ae8662", "#79573f", "#503832"),
    "sparrow": ("oval", "#f8bb68", "#9b573b", "#34565a", "#284347", "#794833"),
    "club-touch": ("round", "#96d8ae", "#396f6c", "#3d887c", "#2d645d", "#ca8556"),
    "club-drive": ("diamond", "#ffe0a2", "#813c32", "#c75d40", "#934332", "#512e2d"),
    "club-blend": ("drop", "#f5c87b", "#947344", "#6c804a", "#4c603d", "#755844"),
    "placement": ("oval", "#cae4dd", "#467d89", "#416a83", "#2e4f63", "#b68863"),
    "overhead": ("diamond", "#ffe5a9", "#a7753d", "#51405c", "#312b43", "#7d493b"),
    "kingfisher": ("drop", "#bce6cc", "#378287", "#2b778b", "#215364", "#c86a43"),
}


def color_alpha(hex_color, alpha):
    return tuple(int(hex_color[index:index + 2], 16) for index in (1, 3, 5)) + (alpha,)


def racket(name, profile, light, rim_shadow, face, shade, grip):
    frame = Image.new("RGBA", (48, 53))
    draw = ImageDraw.Draw(frame)
    points = [(x + 8, y + 4) for x, y in PROFILES[profile]]
    center_x, center_y = 23, 19
    inner = [(center_x + round((x - center_x) * .84), center_y + round((y - center_y) * .84)) for x, y in points]
    draw.polygon([(12, 30), (19, 35), (21, 41), (26, 41), (29, 35), (35, 30), (32, 24), (15, 24)], rim_shadow, INK)
    draw.rectangle((20, 38, 26, 49), grip, INK, 1)
    for y in range(40, 48, 2):
        draw.line((21, y, 25, y - 1), "#ddac7c")
    draw.rectangle((19, 48, 27, 50), rim_shadow, INK)
    draw.polygon(points, rim_shadow, INK, 2)
    draw.line(points[-3:] + points[:5], light, 2)
    draw.polygon(inner, face, INK)
    face_mask = Image.new("1", frame.size)
    ImageDraw.Draw(face_mask).polygon(inner, fill=1)
    for y in range(7, 34):
        for x in range(10, 36):
            if face_mask.getpixel((x, y)) and x + y >= 51:
                draw.point((x, y), shade)
    if name == "kingfisher":
        draw.polygon([(11, 16), (22, 24), (34, 12), (33, 19), (23, 28), (11, 19)], "#f1a161")
    elif name == "overhead":
        draw.line([(12, 18), (23, 12), (33, 16)], "#c8934e", 2)
        draw.line([(13, 22), (23, 17), (32, 20)], "#c8934e", 1)
    elif name == "placement":
        draw.line([(18, 9), (15, 20), (21, 30)], "#97ccd0", 2)
        draw.line([(28, 9), (30, 19), (24, 30)], "#97ccd0", 1)
    elif name == "club-drive":
        draw.line([(13, 17), (22, 13), (33, 16), (24, 26)], "#f3a26a", 2)
    elif name == "club-touch":
        draw.arc((13, 10, 32, 27), 65, 275, "#aad7a0", 2)
    elif name == "club-blend":
        draw.polygon([(15, 19), (23, 11), (31, 19), (23, 27)], "#b8ad66", "#d8bd76")
    elif name == "sparrow":
        draw.line([(13, 16), (20, 13), (26, 23), (33, 18)], "#e6a966", 2)
    else:
        draw.line([(14, 14), (20, 12), (23, 13)], "#e0b47a")
        draw.line([(29, 25), (25, 27)], "#5a443a")
    for y in (13, 17, 21, 25):
        for x in (16, 20, 24, 28, 32):
            xx = x - (2 if y in (17, 25) else 0)
            if all(face_mask.getpixel((xx + dx, y + dy)) for dx, dy in [(0, 0), (2, 2), (-2, -2)]):
                draw.point((xx + 1, y + 1), rim_shadow)
                draw.point((xx, y), INK)
    tile = Image.new("RGBA", (64, 64))
    rotated = frame.rotate(-31, Image.Resampling.NEAREST, expand=True)
    xy = ((64 - rotated.width) // 2, (64 - rotated.height) // 2)
    shadow = Image.new("RGBA", rotated.size, color_alpha(INK, 92))
    shadow.putalpha(rotated.getchannel("A").point(lambda a: a * 92 // 255))
    tile.alpha_composite(shadow, (xy[0] + 2, xy[1] + 3))
    tile.alpha_composite(rotated, xy)
    tile.save(OUTPUT / (name + ".png"), optimize=True)


for model, colors in MODELS.items():
    racket(model, *colors)

case = Image.new("RGBA", (88, 64))
pen = ImageDraw.Draw(case)
pen.polygon([(6, 49), (48, 61), (82, 45), (39, 34)], color_alpha(INK, 92))
pen.polygon([(6, 24), (44, 36), (44, 55), (8, 44)], "#8e5337", INK, 2)
pen.polygon([(44, 36), (82, 18), (80, 39), (44, 55)], "#624234", INK, 2)
pen.polygon([(6, 24), (43, 7), (81, 18), (44, 37)], "#be8150", INK, 2)
pen.line([(10, 24), (43, 9), (77, 18)], "#efbf7d", 2)
pen.polygon([(15, 24), (43, 11), (72, 19), (44, 33)], "#665549", "#dfae71", 1)
pen.polygon([(17, 24), (29, 18), (59, 26), (47, 32)], "#5b6960")
pen.polygon([(37, 15), (43, 13), (70, 19), (65, 22)], "#807761")
pen.polygon([(40, 19), (51, 17), (56, 22), (46, 26), (37, 24)], "#d3a26b", INK)
pen.line([(49, 20), (45, 22), (44, 23)], CREAM, 1)
for x, y in [(12, 29), (34, 36), (69, 27)]:
    pen.polygon([(x, y), (x + 5, y + 1), (x + 5, y + 7), (x, y + 6)], "#c59a66", INK)
    pen.point((x + 2, y + 2), CREAM)
case.save(OUTPUT / "racket-case.png", optimize=True)

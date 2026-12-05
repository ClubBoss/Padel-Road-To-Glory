"""Draw the original municipal padel club on a 300 x 330 pixel grid."""
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw

art = Image.new("RGB", (300, 330), "#242331")
draw = ImageDraw.Draw(art)
rng = Random(13)

draw.rectangle((0, 22, 299, 153), fill="#7f4e47")
for y in range(25, 140, 7):
    for x in range(-12 + (y % 2) * 7, 300, 14):
        draw.rectangle((x, y, x + 12, y + 5),
                       fill=rng.choice(("#8e584c", "#a36552", "#95594f", "#ad7058")))
        draw.line((x + 1, y, x + 11, y), fill="#b7785e")

# Glazed clerestory and the coastal skyline above the far enclosure.
for left, right in ((39, 103), (108, 191), (196, 260)):
    draw.rectangle((left - 3, 30, right + 3, 75), fill="#352f38")
    for y in range(33, 72):
        color = (169 + y, 99 + y, 95 + y // 2)
        draw.line((left, y, right, y), fill=color)
    draw.rectangle((left, 65, right, 72), fill="#786277")
    for x in range(left + 1, right - 5, 8):
        height = rng.randint(3, 16)
        draw.rectangle((x, 67 - height, x + 4, 71), fill="#766477")
    for x in range(left, right, 18):
        draw.rectangle((x, 32, x + 1, 73), fill="#423848")
    draw.line((left, 51, right, 51), fill="#554351")
    draw.rectangle((left - 4, 73, right + 4, 76), fill="#d29670")

# Warm light on the masonry, cooler corners below the exposed trusses.
light = Image.new("RGBA", art.size)
light_draw = ImageDraw.Draw(light)
for left, right in ((38, 105), (108, 192), (195, 262)):
    light_draw.polygon(((left, 74), (right, 74), (right + 13, 116), (left + 19, 116)),
                       fill=(251, 176, 98, 38))
art.paste(light, mask=light.getchannel("A"))
for x in (8, 267):
    draw.rectangle((x, 43, x + 23, 70), fill="#513743")
    draw.rectangle((x + 2, 45, x + 21, 67), fill="#293e4a")
    draw.rectangle((x + 5, 49, x + 18, 51), fill="#cea27a")
    draw.line(((x + 9, 61), (x + 16, 54), (x + 18, 57), (x + 13, 63)), fill="#72b0a3", width=2)
    draw.line((x + 9, 61, x + 6, 64), fill="#dac399", width=2)

for y in (5, 18):
    draw.rectangle((0, y, 299, y + 6), fill="#3c303c")
    draw.line((0, y, 299, y), fill="#986d5c")
for x in (15, 115, 182, 282):
    draw.line((x, 0, x + (150 - x) // 4, 26), fill="#58404a", width=3)
for x in (74, 150, 226):
    draw.line((x, 8, x, 19), fill="#594751")
    draw.rectangle((x - 12, 19, x + 12, 23), fill="#a87762")
    draw.line((x - 9, 23, x + 9, 23), fill="#ffd6a0", width=2)

# Concourse and two-tone turf. Keep the footprint shared by all match sprites.
draw.polygon(((0, 107), (299, 107), (299, 329), (0, 329)), fill="#523e45")
for y in range(119, 330, 12):
    draw.line((0, y, 299, y), fill="#695049")
for side in (-1, 1):
    for offset in (10, 30, 51):
        x = 150 + side * (75 + offset)
        end_x = 150 + side * (130 + offset)
        draw.line((x, 113, end_x, 329), fill="#44343d")
    for x in [11, 289] if side == 1 else [29, 271]:
        draw.rectangle((x - 2, 140, x + 2, 204), fill="#8d6555")
        draw.line((x + 2, 145, x + 2, 201), fill="#c68c68")
draw.polygon(((83, 98), (217, 98), (294, 294), (6, 294)), fill="#0e292f")
draw.polygon(((88, 102), (212, 102), (280, 282), (20, 282)), fill="#28636a")
for y in range(103, 282):
    inset = round(88 - (y - 102) * 68 / 180)
    shade = 3 * ((y // 13) % 2)
    draw.line((inset, y, 300 - inset, y), fill=(36 - shade, 97 - shade, 103 - shade))
    for _ in range(7):
        x = rng.randrange(inset + 2, 298 - inset)
        draw.point((x, y), fill=rng.choice(("#38767a", "#2c6d73", "#22555d")))

# Side and back glass. Reflections are authored separately from the court markings.
for glass in [((25, 234), (87, 77), (87, 104), (25, 278)),
              ((275, 234), (213, 77), (213, 104), (275, 278)),
              ((87, 77), (213, 77), (213, 101), (87, 101))]:
    pane = Image.new("RGBA", art.size)
    pane_draw = ImageDraw.Draw(pane)
    pane_draw.polygon(glass, fill=(104, 177, 176, 40), outline=(152, 201, 192, 180))
    art.paste(pane, mask=pane.getchannel("A"))
for x in (87, 113, 150, 187, 213):
    draw.line((x, 77, x, 102), fill="#385258", width=2)
    draw.line((x + 1, 80, x + 1, 97), fill="#84a8a1")
reflection = Image.new("RGBA", art.size)
reflection_draw = ImageDraw.Draw(reflection)
reflection_draw.polygon(((31, 244), (72, 132), (76, 128), (35, 247)), fill=(196, 228, 200, 66))
reflection_draw.polygon(((269, 248), (228, 138), (224, 135), (266, 252)), fill=(198, 224, 202, 53))
art.paste(reflection, mask=reflection.getchannel("A"))
for left, right, top, base in [(71, 229, 118, 147), (50, 250, 170, 206), (25, 275, 232, 282)]:
    for x in (left, right):
        draw.line((x, top, x, base), fill="#233a43", width=3)
        draw.line((x + 1, top, x + 1, base - 3), fill="#89ada4")

lines = "#b5d1bb"
draw.line(((88, 102), (212, 102), (280, 282), (20, 282), (88, 102)), fill=lines, width=2)
draw.line((77, 130, 223, 130), fill=lines, width=2)
draw.line((36, 240, 264, 240), fill=lines, width=2)
draw.line((150, 130, 150, 240), fill=lines, width=2)

# Club benches and gear outside the playing area.
for x in (8, 247):
    draw.rectangle((x, 113, x + 44, 120), fill="#342f39")
    draw.rectangle((x + 4, 119, x + 7, 126), fill="#272a35")
    draw.rectangle((x + 36, 119, x + 39, 126), fill="#272a35")
    draw.rectangle((x, 111, x + 44, 115), fill="#b08060")
for x in (9, 273):
    draw.rectangle((x, 198, x + 14, 213), fill="#302d3a")
    draw.rectangle((x + 2, 199, x + 12, 209), fill="#39646b")
    draw.rectangle((x + 3, 199, x + 11, 201), fill="#88a89e")
for x in (25, 267):
    draw.rectangle((x, 303, x + 17, 321), fill="#342f3a")
    draw.rectangle((x + 2, 302, x + 15, 308), fill="#b07660")
    for dx, dy in ((2, 300), (-3, 293), (10, 291), (15, 298)):
        draw.rectangle((x + dx, dy, x + dx + 7, dy + 3), fill="#517769")

out = Path(__file__).resolve().parents[1] / "public/assets/w13"
out.mkdir(exist_ok=True)
def save_venue(scene, name, crop):
    scene.save(out / (name + "-court.png"), optimize=True)
    net = ImageDraw.Draw(scene)
    net.rectangle((56, 174, 244, 184), fill="#23474d")
    for x in range(58, 244, 4):
        net.line((x, 175, x, 183), fill="#50767a")
    net.line((56, 174, 244, 174), fill="#d2d0b4", width=2)
    scene.crop(crop).resize((576, 448), Image.Resampling.NEAREST).save(
        out / (name + "-training.png"), optimize=True
    )


def coastal(scene):
    d = ImageDraw.Draw(scene)
    for y in range(77):
        d.line((0, y, 299, y), fill=(133 + y, 162 + y // 3, 188 - y // 3))
    d.rectangle((0, 51, 299, 79), fill="#497b89")
    d.polygon(((0, 66), (48, 48), (90, 51), (141, 80), (0, 81)), fill="#817878")
    d.polygon(((0, 73), (49, 56), (85, 59), (126, 79), (0, 81)), fill="#b09a80")
    for x in range(10, 298, 17):
        y = rng.randrange(56, 77)
        d.line((x, y, min(299, x + rng.randrange(6, 24)), y), fill="#90b8b5")
    for x in range(12, 106, 8):
        y = rng.randrange(62, 70)
        d.rectangle((x, y, x + 4, 72), fill="#dbbc8f")
    d.rectangle((0, 78, 299, 83), fill="#c49b74")
    for x in (33, 268):
        d.rectangle((x, 38, x + 2, 105), fill="#465259")
        d.rectangle((x - 8, 37, x + 10, 43), fill="#354556")
        d.rectangle((x - 7, 40, x + 9, 42), fill="#ffdf9e")
    return scene


def arena(scene):
    d = ImageDraw.Draw(scene)
    d.rectangle((0, 0, 299, 79), fill="#202635")
    for y in range(26, 80, 9):
        d.rectangle((0, y, 299, y + 6), fill="#374456")
        d.line((0, y, 299, y), fill="#58677c")
        for x in range(3 + y % 3, 295, 7):
            if rng.random() < .68:
                d.rectangle((x, y, x + 2, y + 2), fill=rng.choice(("#dcc1a3", "#9f735e", "#a7adbc")))
                d.rectangle((x - 1, y + 3, x + 3, y + 5), fill=rng.choice(("#9f5768", "#685e90", "#456173")))
    for x in (22, 239):
        d.rectangle((x, 8, x + 40, 17), fill="#718193")
        for i in range(0, 35, 6):
            d.rectangle((x + 3 + i, 11, x + 6 + i, 15), fill="#f1d5a0")
    d.rectangle((118, 17, 182, 54), fill="#434f67")
    d.rectangle((121, 20, 179, 50), fill="#1e313b")
    d.rectangle((128, 25, 172, 45), outline="#89c0ad")
    d.line((150, 25, 150, 45), fill="#89c0ad")
    d.line((136, 26, 136, 44), fill="#89c0ad")
    d.line((164, 26, 164, 44), fill="#89c0ad")
    return scene


save_venue(coastal(art.copy()), "coastal", (0, 39, 300, 306))
save_venue(arena(art.copy()), "arena", (0, 17, 300, 306))
save_venue(art, "municipal", (0, 70, 300, 303))


# The pro shop is attached to the club, but the shift is at a grip bench.
shop = Image.new("RGB", (288, 224), "#24343e")
d = ImageDraw.Draw(shop)
d.rectangle((0, 0, 287, 148), fill="#7c4d47")
for y in range(4, 148, 9):
    for x in range(-13 + (y % 2) * 8, 288, 16):
        d.rectangle((x, y, x + 14, y + 7), fill=rng.choice(("#a36b53", "#945c50", "#895548", "#b3785e")))
d.rectangle((0, 150, 287, 223), fill="#55424a")
for y in range(153, 224, 10):
    d.line((0, y, 287, y), fill="#755646")
for x in range(-24, 320, 28):
    d.line((144 + (x - 144) // 3, 150, x, 223), fill="#4a3742")
d.rectangle((23, 30, 110, 108), fill="#42343e")
d.rectangle((27, 33, 106, 104), fill="#c79260")
for x in range(29, 107, 5):
    for y in range(36, 104, 5):
        d.point((x, y), fill="#976345")
for x, tint in ((40, "#7cc2ae"), (63, "#e1a458"), (86, "#d97267")):
    d.ellipse((x - 8, 44, x + 8, 68), fill="#293b45", outline="#302a36")
    d.ellipse((x - 6, 46, x + 6, 66), fill=tint)
    d.rectangle((x - 2, 68, x + 2, 84), fill="#433945")
    for py in range(50, 64, 4):
        for px in range(x - 3, x + 4, 3):
            d.point((px, py), fill="#36434b")
d.rectangle((157, 23, 259, 104), fill="#372c37")
for y in range(27, 101):
    d.line((161, y, 255, y), fill=(130 + y, 103 + y // 2, 82 + y // 2))
for x in (161, 193, 225, 255):
    d.line((x, 27, x, 101), fill="#815b53", width=3)
d.line((161, 62, 255, 62), fill="#815b53", width=3)
d.rectangle((29, 140, 105, 193), fill="#45303a")
d.rectangle((35, 148, 100, 188), fill="#805241")
d.polygon(((23, 138), (106, 138), (118, 150), (24, 150)), fill="#d3a372")
d.rectangle((36, 142, 77, 147), fill="#4e7572")
d.ellipse((40, 140, 53, 147), fill="#8dc6af", outline="#253b43")
d.rectangle((53, 142, 64, 145), fill="#3f3541")
d.rectangle((70, 138, 83, 145), fill="#e5bd85", outline="#71544a")
d.rectangle((209, 128, 273, 169), fill="#46323b")
d.rectangle((214, 130, 268, 162), fill="#ad7954")
d.line((214, 146, 268, 146), fill="#5d4343", width=2)
for x in (217, 231, 245, 259):
    d.rectangle((x, 138, x + 7, 145), fill="#6c9d93")
    d.rectangle((x, 154, x + 7, 161), fill="#c29665")
shop.resize((576, 448), Image.Resampling.NEAREST).save(out / "pro-shop.png", optimize=True)

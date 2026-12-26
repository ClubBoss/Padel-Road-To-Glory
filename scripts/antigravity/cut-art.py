#!/usr/bin/env python3
"""Cuts raw sheets into the game's files and checks them, so an image agent never has to write or run its own image code.

  python3 scripts/antigravity/cut-art.py next [sheet]  the next (or named) sheet to draw: prompt file, attachments, aspect, where to save
  python3 scripts/antigravity/cut-art.py faces-1       cuts art-raw/faces-1.(png|jpg|webp), writes the files and one preview
  python3 scripts/antigravity/cut-art.py status        what is ready, what is missing; also draws art-raw/preview/all.webp
  python3 scripts/antigravity/cut-art.py list          (for the game) names the finished families in painted.json

Needs Pillow only (python3 -m pip install pillow). Prints OK or one line per problem.
"""
import glob
import io
import json
import os
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

HERE, RAW, ART = 'scripts/antigravity/', 'art-raw/', 'public/assets/'
SHEETS = json.load(open(HERE + 'set.json', encoding='utf-8'))
BACK = (20, 48, 58)
OPEN = 5  # sheets of older waves are finished and are never asked for again
TODO = [s for s in SHEETS if s['wave'] >= OPEN]


def raw(id):
    found = [f for f in glob.glob(f'{RAW}{id}.*') if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))]
    return max(found, key=os.path.getmtime) if found else None


def clear_background(im):
    """A picture without transparency has one flat colour behind it (magenta by request); that colour becomes transparent."""
    if im.getchannel('A').getextrema()[0] < 40:
        return im, None
    corners = [im.getpixel(p)[:3] for p in ((3, 3), (im.width - 4, 3), (3, im.height - 4), (im.width - 4, im.height - 4))]
    if max(max(abs(a - b) for a, b in zip(corners[0], c)) for c in corners) > 40:
        return im, 'no transparency and no flat background'
    key = corners[0]
    far = ImageChops.difference(im.convert('RGB'), Image.new('RGB', im.size, key)).split()
    far = ImageChops.lighter(ImageChops.lighter(far[0], far[1]), far[2])
    alpha = far.point(lambda v: 0 if v < 45 else 255 if v > 110 else round((v - 45) * 255 / 65)).filter(ImageFilter.MinFilter(3))
    if key[0] > 180 and key[2] > 180 and key[1] < 90:  # magenta light left on the edge
        r, g, b = im.convert('RGB').split()
        spill = ImageChops.subtract(ImageChops.darker(r, b), g)
        near = alpha.filter(ImageFilter.MinFilter(5)).point(lambda v: 255 if v < 250 else 0)
        cut = ImageChops.multiply(spill, near)
        im = Image.merge('RGBA', (ImageChops.subtract(r, cut), g, ImageChops.subtract(b, cut), alpha))
    else:
        im.putalpha(alpha)
    return im, None


def cell_of(im, sheet, n):
    w, h = im.width / sheet['cols'], im.height / sheet['rows']
    x, y = n % sheet['cols'], n // sheet['cols']
    return im.crop((round(x * w), round(y * h), round((x + 1) * w), round((y + 1) * h)))


def solid_box(im):
    return im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()


def fit(cell, spec):
    """The finished picture and a list of problems."""
    w, h, how, bad = spec['w'], spec['h'], spec['fit'], []
    if how == 'cover':
        scale = max(w / cell.width, h / cell.height)
        big = cell.convert('RGB').resize((round(cell.width * scale), round(cell.height * scale)), Image.LANCZOS)
        if scale > spec.get('soft', 1.35):
            bad.append(f'too small ({cell.width}x{cell.height}), will look soft')
        x, y = (big.width - w) // 2, (big.height - h) // 2
        return big.crop((x, y, x + w, y + h)), bad
    box = solid_box(cell)
    if not box or (box[2] - box[0]) * (box[3] - box[1]) < cell.width * cell.height * .06:
        return None, ['cell is empty']
    if box[0] <= 1 or box[2] >= cell.width - 1 or box[1] <= 1 or (how != 'bust' and box[3] >= cell.height - 1):
        bad.append('touches the edge of its cell: it is cut or runs into its neighbour')
    art = cell.crop(box)
    if how == 'photo':  # a flat picture: only its inside, without the edge
        x, y = art.width * .025, art.height * .025
        return ImageOps.fit(art.crop((round(x), round(y), round(art.width - x), round(art.height - y))).convert('RGB'), (w, h), Image.LANCZOS), bad
    out = Image.new('RGBA', (w, h))
    if how == 'bust':  # one head size and one shoulder line for everybody
        scale = min(h * .94 / art.height, w * 1.04 / art.width)
        art = art.resize((round(art.width * scale), round(art.height * scale)), Image.LANCZOS)
        head = solid_box(art.crop((0, 0, art.width, max(1, art.height // 3)))) or (0, 0, art.width, 1)
        out.paste(art, (round(w / 2 - (head[0] + head[2]) / 2), h - art.height))
        if 'shirt' in spec:
            low = art.crop((round(art.width * .3), round(art.height * .82), round(art.width * .7), art.height))
            rgb = [sum(v * c for v, c in enumerate(band.histogram(low.getchannel('A').point(lambda a: 255 if a > 200 else 0)))) / max(1, sum(band.histogram(low.getchannel('A').point(lambda a: 255 if a > 200 else 0)))) for band in low.convert('RGB').split()]
            if sum((a - b) ** 2 for a, b in zip(rgb, spec['shirt'])) ** .5 > 85:
                bad.append(f'shirt colour is far from {"#%02x%02x%02x" % tuple(spec["shirt"])}')
        return out, bad
    x0, y0, x1, y1 = spec.get('box') or (w * .05, h * .05, w * .95, h * .95)
    scale = min((x1 - x0) / art.width, (y1 - y0) / art.height)
    art = art.resize((max(1, round(art.width * scale)), max(1, round(art.height * scale))), Image.LANCZOS)
    top = y0 if 'box' in spec and y0 < h * .1 else y1 - art.height if 'box' in spec else (y0 + y1 - art.height) / 2
    out.paste(art, (round((x0 + x1 - art.width) / 2), round(top)))
    return out, bad


def strip(cells, spec):
    """One person in several poses, side by side, all in the scale of the first pose and on one foot line."""
    w, h, bad, out = spec['w'], spec['h'], [], Image.new('RGBA', (spec['w'] * len(cells), spec['h']))
    boxes = [solid_box(c) for c in cells]
    if not all(boxes):
        return None, ['a pose is missing']
    scale = min([h * .96 / (boxes[0][3] - boxes[0][1])] + [w * .98 / (b[2] - b[0]) for b in boxes])
    for n, (cell, b) in enumerate(zip(cells, boxes)):
        if b[0] <= 1 or b[2] >= cell.width - 1 or b[1] <= 1:
            bad.append(f'pose {n + 1} touches the edge of its cell')
        art = cell.crop(b)
        art = art.resize((round(art.width * scale), round(art.height * scale)), Image.LANCZOS)
        if art.height > h:
            bad.append(f'pose {n + 1} is {round((art.height / h - 1) * 100)}% too tall: raised hands are cut')
        out.paste(art, (n * w + (w - art.width) // 2, h - art.height))
    return out, bad


def still(cells, spec):
    """Frames of one motion, side by side. Every frame keeps its place in the cell, so the body does not jump; only the foot line is evened out."""
    w, h, bad, out = spec['w'], spec['h'], [], Image.new('RGBA', (spec['w'] * len(cells), spec['h']))
    boxes = [solid_box(c) for c in cells]
    if not all(boxes):
        return None, ['a frame is missing']
    scale = min([h * .97 / max(b[3] - b[1] for b in boxes), w / cells[0].width * 1.15])
    for n, (cell, b) in enumerate(zip(cells, boxes)):
        if b[0] <= 1 or b[2] >= cell.width - 1 or b[1] <= 1 or b[3] >= cell.height - 1:
            bad.append(f'frame {n + 1} touches the edge of its cell')
        art = cell.crop(b).resize((round((b[2] - b[0]) * scale), round((b[3] - b[1]) * scale)), Image.LANCZOS)
        x = round(w / 2 + (b[0] - cell.width / 2) * scale)
        out.paste(art, (n * w + max(0, min(w - art.width, x)), h - art.height))
    return out, bad


def drift(cells):
    """The usual faults of a motion sheet: his shirt changes colour, or he turns round. A turn shows only where the head is far to one side, as in push-ups."""
    bad, first = [], None
    for n, cell in enumerate(cells):
        cell = cell.copy()
        cell.thumbnail((160, 160), Image.LANCZOS)
        shirt, hair = [], []
        data = cell.tobytes()
        for i in range(len(data) // 4):
            r, g, b, a = data[i * 4:i * 4 + 4]
            if a > 200 and g > r + 35 and b > r + 35:
                shirt.append((r, g, b, i % cell.width))
            elif a > 200 and i // cell.width < cell.height * .9 and r > g + 25 and g >= b and r < 165:
                hair.append(i % cell.width)
        if len(shirt) < 60:
            bad.append(f'frame {n + 1}: the teal shirt is missing')
            continue
        now = [sum(p[k] for p in shirt) / len(shirt) for k in range(4)]
        side = sum(hair) / len(hair) - now[3] if hair else 0
        if first is None:
            first = (now, side)
        elif max(abs(a - b) for a, b in zip(now[:3], first[0])) > 32:
            bad.append(f'frame {n + 1}: the shirt has another tone')
        elif abs(first[1]) > 12 and abs(side) > 12 and side * first[1] < 0:
            bad.append(f'frame {n + 1}: he faces the other way')
    return bad


def save(im, path, limit):
    for quality in range(90, 39, -6):
        data = io.BytesIO()
        im.save(data, 'WEBP', quality=quality, method=6)
        if len(data.getvalue()) <= limit * 1024:
            break
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as out:
        out.write(data.getvalue())
    return None if len(data.getvalue()) <= limit * 1024 else f'over {limit} KB'


def cut(sheet):
    source = raw(sheet['id'])
    if not source:
        return [f'art-raw/{sheet["id"]}.png is missing']
    im, problems, done = Image.open(source).convert('RGBA'), [], []
    want = eval_ratio(sheet['aspect'])
    if abs(im.width / im.height / want - 1) > .12:
        problems.append(f'picture is {im.width}x{im.height}, expected {sheet["aspect"]}')
    if sheet['transparent']:
        im, trouble = clear_background(im)
        if trouble:
            return problems + [trouble]
    step = sheet.get('strip', 1)
    for n in range(0, len(sheet['cells']), step):
        spec = sheet['cells'][n]
        art, bad = fit(cell_of(im, sheet, n), spec) if step == 1 else (still if sheet.get('still') else strip)([cell_of(im, sheet, n + i) for i in range(step)], spec)
        name = os.path.splitext(os.path.basename(spec['path']))[0]
        if spec['path'].startswith('career-art/home/'):
            bad += drift([cell_of(im, sheet, n + i) for i in range(step)])
        if art is not None:
            bad.append(save(art, ART + spec['path'], spec['kb']))
            if 'thumb' in spec:
                bad.append(save(art.resize((256, 256), Image.LANCZOS), spec['thumb'], 14))
            done += [art] if step == 1 or not spec['path'].startswith('career-art/home/') else [art.crop((i * spec['w'], 0, (i + 1) * spec['w'], spec['h'])) for i in range(step)]
        problems += [f'{name}: {b}' for b in bad if b]
    preview(sheet['id'], done)
    return problems


def eval_ratio(text):
    a, b = text.split(':')
    return int(a) / int(b)


def preview(id, arts):
    """Top: every picture large. Bottom: the same at the size a phone shows it."""
    if not arts:
        return
    side, small = (300, 58) if len(arts) > 1 else (520, 0)
    cols = min(4, len(arts))
    rows = -(-len(arts) // cols)
    board = Image.new('RGB', (cols * side, rows * side + (small + 12 if small else 0)), BACK)
    for n, art in enumerate(arts):
        for size, x, y in ((side - 12, n % cols * side + 6, n // cols * side + 6), (small, 6 + n * (small + 8), rows * side + 6)):
            if size and x + size <= board.width:
                tiny = art.convert('RGBA')
                tiny.thumbnail((size, size), Image.LANCZOS)
                board.paste(tiny, (x, y), tiny)
    os.makedirs(RAW + 'preview', exist_ok=True)
    board.save(f'{RAW}preview/{id}.webp', quality=85)


def status():
    ready = [s for s in TODO if raw(s['id'])]
    print(f'{len(ready)} of {len(TODO)} sheets drawn; missing: ' + (', '.join(s['id'] for s in TODO if s not in ready) or 'none'))
    paths = [ART + c['path'] for s in ready for c in s['cells'] if os.path.exists(ART + c['path'])]
    if paths:
        board = Image.new('RGB', (14 * 92, -(-len(paths) // 14) * 92), BACK)
        for n, path in enumerate(paths):
            im = Image.open(path).convert('RGBA')
            im.thumbnail((86, 86), Image.LANCZOS)
            board.paste(im, (n % 14 * 92 + 3, n // 14 * 92 + 3), im)
        os.makedirs(RAW + 'preview', exist_ok=True)
        board.save(RAW + 'preview/all.webp', quality=85)
        print('preview: art-raw/preview/all.webp')


def upcoming(ids=()):
    for s in SHEETS if ids else TODO:
        if s['id'] in ids or not ids and not raw(s['id']):
            refs = ' '.join(f'{HERE}refs/{r}' for r in s['refs'])
            wave = [w for w in SHEETS if w['wave'] == s['wave']]
            done = sum(bool(raw(w['id'])) for w in wave)
            if not ids and not done and s['wave'] > OPEN:
                print(f'WAVE {s["wave"] - 1} IS COMPLETE: commit and push it before you draw this sheet')
            print(f'wave: {s["wave"]}, {done} of {len(wave)} sheets drawn')
            print(f'sheet: {s["id"]}\nprompt: {HERE}prompts/{s["id"]}.txt\nattach: {refs}\naspect: {s["aspect"]}\nsave as: art-raw/{s["id"]}.png')
            return
    print('ALL SHEETS DRAWN')


def family(slot):
    folder, name = slot.split('/')
    if folder == 'faces':
        return slot if name in ('mateo', 'sofia', 'lucas') else None
    return {'icons': name.split('-')[0], 'stages': 'club', 'projects': 'club', 'world': 'world', 'props': 'props', 'things': 'things', 'brands': 'brands', 'gym': 'gym', 'home': slot, 'matchday': 'matchday'}.get(folder)


def list_painted():
    """Only whole families are named, so no screen mixes a painted picture with an older one. Other art uses fixed file names."""
    slots = [c['path'][len('career-art/'):-len('.webp')] for s in SHEETS for c in s['cells'] if c['path'].startswith('career-art/')]
    slots = sorted({s for s in slots if family(s)})
    missing = {family(s) for s in slots if not os.path.exists(f'{ART}career-art/{s}.webp')}
    ready = sorted(s for s in slots if family(s) not in missing)
    with open('src/experimental/careerWorld/painted.json', 'w', encoding='utf-8') as out:
        out.write(json.dumps(ready, indent=1) + '\n')
    print(f'{len(ready)} painted pictures in use; still older: ' + (', '.join(sorted(missing)) or 'none'))


if __name__ == '__main__':
    what = sys.argv[1:] or ['next']
    if what[0] == 'next':
        upcoming(what[1:])
    elif what == ['list']:
        list_painted()
    elif what == ['status']:
        status()
    else:
        known = {s['id']: s for s in SHEETS}
        for id in known if what == ['all'] else what:
            if id not in known:
                sys.exit(f'unknown sheet {id}')
            problems = cut(known[id])
            print(f'{id}: ' + ('OK' if not problems else 'CHECK\n  ' + '\n  '.join(problems)) + f'  preview art-raw/preview/{id}.webp')

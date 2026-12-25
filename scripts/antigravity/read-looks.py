#!/usr/bin/env python3
"""Takes hair, skin and shirt colours from finished portraits and writes them where the court reads them, so a player on court
always looks like the drawing, even when the artist chose another colour (a gap above 50).

  python3 scripts/antigravity/read-looks.py nora sam ...   these people
  python3 scripts/antigravity/read-looks.py --check nora   only shows the difference
  python3 scripts/antigravity/read-looks.py world          everybody of the world ranking

Run it only on painted files. Needs Pillow.
"""
import json
import os
import sys
from PIL import Image

HERE, ART = 'src/experimental/careerWorld/', 'public/assets/career-art/'
FILES = {'people.json': 'faces', 'worldPeople.json': 'world'}


def middle(im, box, keep=lambda c: True):
    """The middle colour of the lighter half of a region: outline and deep shadow do not count."""
    w, h = im.size
    region = im.crop(tuple(round(v * s) for v, s in zip(box, (w, h, w, h))))
    found = [p[:3] for p in region.get_flattened_data() if p[3] > 200] if hasattr(region, 'get_flattened_data') else [p[:3] for p in region.getdata() if p[3] > 200]
    found = sorted((c for c in found if max(c) > 26 and keep(c)), key=sum)
    found = found[len(found) // 4:]
    return [sorted(c[i] for c in found)[len(found) // 2] for i in range(3)] if len(found) > 40 else None


def look(path):
    im = Image.open(path).convert('RGBA').resize((256, 256), Image.LANCZOS)
    top = im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()[1] / 256
    skin = middle(im, (.44, top + .27, .62, top + .43))
    far = lambda c: skin is None or sum(abs(a - b) for a, b in zip(c, skin)) > 60
    return {'hair': middle(im, (.3, top + .02, .72, top + .13), far), 'skin': skin, 'shirt': middle(im, (.26, .86, .74, .99))}


def main():
    args = [a for a in sys.argv[1:] if a != '--check']
    for name, folder in FILES.items():
        lines = open(HERE + name, encoding='utf-8').read().split('\n')
        people = json.loads('\n'.join(lines))
        for who, person in people.items():
            path = f'{ART}{folder}/{who}.webp'
            if who not in args and not (folder == 'world' and 'world' in args) or not os.path.exists(path):
                continue
            seen = look(path)
            for part, colour in seen.items():
                if not colour:
                    print(f'{who}: {part} not found, kept')
                    continue
                gap = round(sum((a - b) ** 2 for a, b in zip(colour, person[part])) ** .5)
                print(f'{who}: {part} {person[part]} -> {colour}  difference {gap}')
                # Smaller gaps are the shading of the drawing, not another colour.
                if '--check' not in sys.argv and gap > 50:
                    row = next(i for i, line in enumerate(lines) if line.strip().startswith(f'"{who}"'))
                    lines[row] = lines[row].replace(f'"{part}": {json.dumps(person[part])}', f'"{part}": {json.dumps(colour)}')
        if '--check' not in sys.argv:
            open(HERE + name, 'w', encoding='utf-8').write('\n'.join(lines))


if __name__ == '__main__':
    main()

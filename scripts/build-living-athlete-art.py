"""Export the original W08 pixel atlas and portraits. Requires Pillow."""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'public/assets/w08'
OUT.mkdir(exist_ok=True)
WIDTH, HEIGHT = 48, 52
INK = '#152130'
SOLE = '#a0a7a4'
SHOE = '#efdfbf'
PANTS = '#324559'

# Row order is the runtime contract in livingAthleteArt.ts.
PEOPLE = [
    ('hero', '#e9ac79', '#b77056', '#382a34', '#745047', '#548370', '#98c6a0', 'swept'),
    ('hero_club', '#e9ac79', '#b77056', '#382a34', '#745047', '#25927e', '#9ce1ba', 'swept'),
    ('hero_pro', '#e9ac79', '#b77056', '#382a34', '#745047', '#247885', '#f0c778', 'swept'),
    ('mateo', '#ba7951', '#854633', '#2b252a', '#54423a', '#457baa', '#b9d4ea', 'short'),
    ('sofia', '#e6ad89', '#aa695c', '#50332f', '#89574a', '#5367a8', '#bdb9e6', 'tail'),
    ('lucas', '#b98261', '#794b3e', '#302b35', '#625063', '#507eaa', '#9cd5d9', 'curl'),
    ('elena', '#d59770', '#9f6250', '#342a38', '#7f5167', '#944e59', '#ebae86', 'tail'),
    ('rival_a', '#b98366', '#7e4839', '#332b33', '#64434b', '#ba6559', '#f4a575', 'curl'),
    ('rival_b', '#efb78c', '#aa6d5c', '#704a39', '#b4784f', '#b78842', '#efd084', 'short'),
    ('mara', '#d49a75', '#8d5b45', '#483830', '#a37654', '#755c86', '#e1aeb1', 'tail'),
    ('rafi', '#b27c58', '#794b3d', '#5c5556', '#a19789', '#426071', '#e3c198', 'short'),
]
POSES = ['idle', 'ready', 'rear', 'step', 'swing', 'overhead', 'celebrate', 'reset',
         'barista', 'lift', 'run', 'eat', 'rest', 'study', 'run_stride', 'work_reach', 'lift_high', 'eat_sip', 'stretch',
         'breathe', 'volley', 'lob', 'glass', 'serve', 'rest_breathe', 'wave']


def athlete(person, pose):
    _, skin, skin_low, hair, hair_lit, kit, trim, haircut = person
    im = Image.new('RGBA', (WIDTH, HEIGHT))
    d = ImageDraw.Draw(im)

    def plate(coords, fill):
        d.polygon(coords, fill=fill, outline=INK)

    def limb(points, tone, width=5):
        d.line(points, fill=INK, width=width + 2, joint='curve')
        d.line(points, fill=tone, width=width, joint='curve')

    if pose in ('rest', 'rest_breathe'):
        plate([(5, 33), (27, 31), (38, 34), (43, 40), (42, 45), (9, 45), (4, 41)], kit)
        d.rectangle((9, 36, 28, 38), fill=trim)
        d.rectangle((24, 40, 40, 44), fill=PANTS)
        plate([(30, 29), (38, 28), (43, 32), (43, 38), (38, 41), (31, 39), (28, 34)], skin)
        d.rectangle((33, 29, 40, 31), fill=hair)
        d.line((33, 36, 35, 36), fill=INK)
        if pose == 'rest_breathe':
            d.line((12, 35, 25, 34), fill=trim)
        return im

    # Ground anchor stays at y=46 across all frames so motion cannot detach the shoes.
    crouch = pose in ('ready', 'rear', 'step', 'swing', 'study', 'eat', 'eat_sip', 'glass', 'serve', 'volley')
    y = 10 + 3 * crouch + (pose == 'breathe')
    lean = {'step': -3, 'swing': 2, 'run': 2, 'run_stride': 2, 'overhead': -1, 'reset': -1}.get(pose, 0)
    x = 23 + lean
    left, right = {'step': (10, 28), 'swing': (12, 33), 'run': (11, 32),
                   'run_stride': (17, 30), 'ready': (15, 31), 'rear': (15, 31),
                   'reset': (17, 29)}.get(pose, (17, 29))

    for hip, foot, knee in [(x - 4, left, left + 2), (x + 4, right, right - 1)]:
        limb([(hip, 35), (knee, 40), (foot, 44)], PANTS, 5)
        d.line((foot - 1, 41, foot + 1, 43), fill=skin_low, width=2)
        plate([(foot - 3, 43), (foot + 2, 43), (foot + 4, 45), (foot + 4, 46),
               (foot - 4, 46), (foot - 4, 45)], SHOE)
        d.line((foot - 3, 46, foot + 3, 46), fill=SOLE)

    plate([(x - 6, y + 10), (x + 4, y + 10), (x + 9, y + 13), (x + 8, y + 21),
           (x + 6, y + 24), (x + 6, 36), (x - 7, 36), (x - 7, y + 22),
           (x - 10, y + 19), (x - 9, y + 14)], kit)
    d.line((x - 7, y + 15, x - 4, y + 13, x + 4, y + 13), fill=trim, width=2)
    d.line((x + 6, y + 20, x + 4, 34, x - 4, 34), fill='#273e42', width=2)
    if pose == 'rear':
        d.line((x - 3, y + 18, x + 3, y + 18), fill=trim, width=2)
        d.line((x + 3, y + 19, x - 1, y + 24), fill=trim)
    elif person[0] != 'hero':
        d.rectangle((x - 4, y + 17, x - 2, y + 19), fill=trim)

    # Neck, face, hair and a directional highlight. Front face is reused in portraits.
    d.rectangle((x - 3, y + 6, x + 3, y + 12), fill=skin_low)
    plate([(x - 5, y - 5), (x + 4, y - 5), (x + 7, y - 2), (x + 7, y + 6),
           (x + 4, y + 10), (x - 3, y + 9), (x - 6, y + 6), (x - 7, y - 1)], skin)
    if pose == 'rear':
        d.polygon([(x-6,y-2),(x-3,y-5),(x+4,y-5),(x+6,y-2),(x+6,y+6),
                   (x+3,y+9),(x-3,y+8),(x-6,y+5)], fill=hair)
        d.line((x - 4, y - 2, x + 2, y - 4, x + 5, y - 1), fill=hair_lit)
    else:
        d.line((x + 5, y + 2, x + 5, y + 7, x + 2, y + 8), fill=skin_low)
        d.line((x - 4, y + 3, x - 3, y + 3), fill=INK)
        d.line((x + 1, y + 3, x + 2, y + 3), fill=INK)
        d.point((x - 1, y + 5), fill='#f4c49a')
        d.line((x - 2, y + 7, x + 1, y + 7), fill=skin_low)
        d.polygon([(x-6,y-2),(x-3,y-5),(x+4,y-5),(x+7,y-2),(x+6,y+4),
                   (x+4,y+1),(x+1,y-1),(x-3,y+1),(x-5,y+5)], fill=hair)
    if haircut == 'tail':
        d.line((x + 6, y + 1, x + 8, y + 6, x + 7, y + 11), fill=hair, width=4)
        d.point((x + 7, y + 6), fill=trim)
    elif haircut == 'curl':
        d.line((x - 4, y - 5, x + 5, y - 5), fill=hair, width=3)
        d.point((x + 1, y - 6), fill=hair_lit)
    if person[0] == 'hero_pro':
        d.line((x - 5, y - 1, x + 5, y - 1), fill=trim)
    else:
        d.line((x - 4, y - 3, x + 1, y - 4), fill=hair_lit)

    hands = {
        'volley': ((x-7,y+17),(x+16,y+14)), 'lob': ((x-9,y+22),(x+14,y+9)),
        'glass': ((x-9,y+15),(x+13,y+24)), 'serve': ((x-14,y+22),(x+12,y+26)),
        'wave': ((x-8,y+22),(x+12,y+5)),
        'ready': ((x-12, y+22), (x+12, y+19)), 'rear': ((x-12, y+22), (x+12, y+19)),
        'step': ((x-13, y+21), (x+11, y+17)), 'swing': ((x-11,y+21),(x+15,y+15)),
        'overhead': ((x-10,y+19),(x+11,y+7)), 'celebrate': ((x-10,y+10),(x+11,y+8)),
        'reset': ((x-8,y+23),(x+7,y+25)), 'barista': ((x-9,y+21),(x+10,y+19)),
        'work_reach': ((x-9,y+21),(x+13,y+15)), 'lift': ((x-12,y+22),(x+12,y+22)),
        'lift_high': ((x-11,y+13),(x+11,y+13)), 'run': ((x-12,y+17),(x+9,y+24)),
        'run_stride': ((x-8,y+24),(x+11,y+15)), 'eat': ((x-6,y+19),(x+8,y+18)),
        'eat_sip': ((x-6,y+19),(x+5,y+10)), 'stretch': ((x-6,y-1),(x+8,y+3)), 'study': ((x-9,y+22),(x+11,y+19)),
    }
    left_hand, right_hand = hands.get(pose, ((x - 9, y + 22), (x + 9, y + 22)))
    limb([(x-8,y+15), (x-9,y+19), left_hand], skin_low, 4)
    limb([(x+7,y+15), (x+9,y+18), right_hand], skin, 4)
    rx, ry = right_hand
    if pose in ('ready', 'rear', 'step', 'swing', 'overhead', 'reset', 'volley', 'lob', 'glass', 'serve'):
        lift = 7 if pose in ('overhead', 'swing') else 5
        limb([(rx,ry),(rx+2,ry-lift)], '#b69170', 2)
        cx, cy = rx+2, ry-lift-3
        plate([(cx-2,cy-4),(cx+2,cy-4),(cx+4,cy-2),(cx+4,cy+2),
               (cx+2,cy+4),(cx-2,cy+4),(cx-4,cy+2),(cx-4,cy-2)], '#324c59')
        d.line((cx-2,cy-3,cx+2,cy-3), fill=trim)
        for px, py in [(cx-1,cy-1), (cx+2,cy), (cx-2,cy+1), (cx+1,cy+2)]:
            d.point((px,py), fill='#b9ba9f')
    elif pose in ('barista', 'work_reach', 'eat', 'eat_sip'):
        d.rectangle((rx-2,ry-4,rx+2,ry+1), fill=SHOE, outline=INK)
        d.point((rx+3,ry-2), fill=SHOE)
    elif pose in ('lift', 'lift_high'):
        d.line((left_hand[0],ry,right_hand[0],ry), fill='#adbac0', width=2)
        for hx in (left_hand[0], right_hand[0]):
            d.rectangle((hx-2,ry-3,hx+2,ry+3), fill=PANTS, outline=INK)
    elif pose == 'study':
        plate([(rx-5,ry-1),(rx+3,ry-3),(rx+5,ry+1),(rx-3,ry+3)], '#d8c78c')
    return im


def portrait(person):
    im = Image.new('RGBA', (48,48), '#21323b')
    d = ImageDraw.Draw(im)
    d.rectangle((3,3,44,44), fill='#523d3b')
    d.rectangle((4,4,43,31), fill='#334b52')
    d.polygon([(30,4),(43,4),(43,39),(14,39)], fill='#7b5748')
    d.rectangle((34,8,39,26), fill='#d79a61')
    d.line((33,17,40,17), fill='#845a4b', width=2)
    bust = athlete(person,'idle').crop((12,2,35,26)).resize((46,48), Image.Resampling.NEAREST)
    im.alpha_composite(bust,(1,6))
    return im


sheet = Image.new('RGBA', (WIDTH * len(POSES), HEIGHT * len(PEOPLE)))
for row, person in enumerate(PEOPLE):
    for col, pose in enumerate(POSES):
        sheet.alpha_composite(athlete(person, pose), (col * WIDTH,row * HEIGHT))
    if not person[0].startswith('rival'):
        portrait(person).save(OUT / (person[0] + '-portrait.png'), optimize=True)
sheet.save(OUT / 'athletes.png', optimize=True)

#!/usr/bin/env python3
"""Writes the art order for an image agent: scripts/antigravity/{set.json,prompts/*.txt,refs/*.webp}.

One sheet is one generation. Small things share a sheet, so they come out in one hand and cost one call.
Needs Pillow. Run: python3 scripts/antigravity/make-pack.py
"""
import json
import os
from PIL import Image

HERE, ART = 'scripts/antigravity/', 'public/assets/'
PEOPLE = json.load(open('src/experimental/careerWorld/people.json', encoding='utf-8'))
STYLE = ('STYLE, the same for every picture of this set: hand-painted 2D game art like the attached style board. Clean dark brown outline '
         '(#2c1a18) of even thickness, soft cel shading with two or three tones and a thin warm rim light, key light from the upper left. '
         'Warm terracotta, cream and gold against deep teal and navy; rich colour, never neon, never grey. Slightly stylised, friendly, premium. '
         'Not pixel art, not 3D, not photo, not anime, not flat vector. Original design: no text, letters, numbers, logos, brands, watermark or real person.')
COURT = ('STYLE: detailed pixel art exactly like the players on the attached court board: hard square pixels of one size, thin dark outline (#1c1420), three or four tones per colour, '
         'the same realistic proportions and head size. Not painted, not smooth, not blocky toy figures. Original people: no text, letters, logos, brands, watermark or real person.')
CLEAR = 'Background: fully transparent PNG. If transparency is not possible, one flat pure magenta #FF00FF with no shadow on it.'
WHERE = {(2, 2): ('top left', 'top right', 'bottom left', 'bottom right')}


def grid(cols, rows, what):
    return (f'One image, an exact invisible grid of {cols} columns and {rows} rows, equal cells, no lines or frames between them. Each cell holds {what}, '
            'centred, with a clear empty margin of at least 8 percent; nothing crosses into another cell. ')


def cells(cols, rows, items):
    place = WHERE.get((cols, rows)) or [f'row {i // cols + 1}, column {i % cols + 1}' for i in range(cols * rows)]
    return ' '.join(f'({place[i]}) {text}.' for i, text in enumerate(items))


hexa = lambda c: '#%02x%02x%02x' % tuple(c)
LOOK = {'bun': 'hair in a bun', 'bob': 'short bob', 'band': 'sports headband', 'beard': 'short beard', 'ears': 'small gold earrings'}
WOMEN = set('nora inez lina bea camila elena nadia valeria jules yara alba clara helena aya'.split())
# One trait of shape each, so that people differ by face and not only by colour.
TRAIT = dict(
    nora='30s, round face, freckles, kind smile', sam='30s, square jaw, buzz cut', inez='sharp cheekbones, confident smirk', dani='wide friendly face, messy fringe',
    lina='narrow face, thick straight brows', hugo='40s, broad nose, sun lines by the eyes', rafa='long face, tousled hair, half smile', bea='dimples, soft chin, bright smile',
    camila='strong jaw, determined look', diego='thin face, slicked back hair', marcos='heavy brows, full cheeks', elena='high forehead, calm grey eyes',
    nadia='large eyes, long high ponytail', victor='shaved sides, small scar through one brow', valeria='pointed chin, winged eyeliner, high ponytail', tomas='boyish face, cowlick, grin',
    jules='gap-toothed grin, curly hair', ren='angular face, undercut', yara='full lips, braids tied back', noa='oval face, short twists',
    bruno='thick neck, bent nose, calm', alba='thin straight nose, straight fringe', santi='lean face, silver at the temples', clara='wavy ponytail, light lashes, gentle look',
    helena='45, elegant mature face, stern look', marco='50, deep-set eyes, tired warm smile', aya='heart-shaped face, blunt fringe', emil='long nose, wavy hair to the ears')


def person(name):
    p = PEOPLE[name]
    extras = ', '.join(LOOK[e] for e in p['extras'] if not (e == 'bun' and 'ponytail' in TRAIT[name]))
    return (f'{"woman" if name in WOMEN else "man"}, {TRAIT[name]}{", " + extras if extras else ""}; hair {hexa(p["hair"])}, skin {hexa(p["skin"])}, '
            f'polo shirt {hexa(p["shirt"])} with collar {hexa(p["trim"])}')


SHEETS = []


def sheet(id, group, cols, rows, items, prompt, aspect='1:1', refs=(), clear=True, style=STYLE, board='style-board.webp', strip=1, still=False):
    """items: (output path without public/assets/, width, height, KB limit, fit, reference picture or None, description)."""
    text = '\n'.join(filter(None, [prompt + (cells(cols, rows, [i[6] for i in items]) if cols * rows > 1 else items[0][6] + '.'), CLEAR if clear else 'Full picture edge to edge, no frame.', style]))
    open(f'{HERE}prompts/{id}.txt', 'w', encoding='utf-8').write(text + '\n')
    names = [board, *refs]
    have = [i[5] for i in items]
    if any(have):
        cw, ch = (320, round(320 * items[0][2] / items[0][1])) if cols * rows == 1 else (256, 256)
        if cols * rows == 1:
            cw, ch = cw * 2, ch * 2
        board = Image.new('RGB', (cw * cols, ch * rows), (70, 84, 92))
        for n, path in enumerate(have):
            if not path:
                continue
            im = Image.open(ART + path).convert('RGBA')
            if cols * rows > 1 and im.getbbox():
                im = im.crop(im.getbbox())
            scale = min(cw * .94 / im.width, ch * .94 / im.height) if cols * rows > 1 else max(cw / im.width, ch / im.height)
            im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
            board.paste(im, (n % cols * cw + (cw - im.width) // 2, n // cols * ch + (ch - im.height) // 2), im)
        board.save(f'{HERE}refs/{id}.webp', quality=82, method=6)
        names.append(f'{id}.webp')
    SHEETS.append(dict(id=id, group=group, aspect=aspect, cols=cols, rows=rows, transparent=clear, refs=names, **({'strip': strip} if strip > 1 else {}), **({'still': True} if still else {}),
                       cells=[dict(path=i[0], w=i[1], h=i[2], kb=i[3], fit=i[4], **(i[7] if len(i) > 7 else {})) for i in items]))


def style_board():
    board = Image.new('RGB', (1024, 768), (16, 44, 54))
    for path, x, y, side in (('wave-x3/busts/bust-alex', 0, 0, 340), ('wave-x3/busts/bust-mia-leo-a', 342, 0, 340), ('wave-x3/busts/bust-mia-leo-b', 684, 0, 340),
                             ('unified-career/room-3', 0, 344, 424), ('unified-career/room-0', 430, 344, 424),
                             ('career-art/gear/4-racket-drive', 858, 350, 160), ('career-art/gear/3-shoes', 858, 550, 160)):
        im = Image.open(ART + path + '.webp').convert('RGBA').resize((side, side), Image.LANCZOS)
        board.paste(im, (x, y), im)
    board.save(HERE + 'refs/style-board.webp', quality=88, method=6)


def later():
    """Second order, 25 Dec: story, starting kit and the people behind the glass."""
    sheet('story-people', 4, 2, 1, [
        ('career-art/faces/rosa.webp', 512, 512, 45, 'bust', 'career-art/faces/rosa.webp', 'Rosa, woman of about 65, small-town baker: round warm face, laugh lines, silver hair in a loose bun, cream blouse, flour-dusted apron straps'),
        ('career-art/faces/maestro.webp', 512, 512, 45, 'bust', 'career-art/faces/maestro.webp', 'the Maestro, man of about 60 who only claims to be a champion: swept-back silver hair, thin moustache, vain raised eyebrow, spotless white polo, sunglasses hanging on the collar'),
    ], grid(2, 1, 'one head-and-shoulders portrait, three-quarter view turned to the right, same head size and eye line, shoulders cut by the bottom of the cell')
        + 'The second attached picture shows placeholders in the same order: keep hair and clothes colours, but give both a much older face of their own. ', aspect='16:9')
    sheet('bakery', 4, 1, 1, [('career-art/scenes/bakery.webp', 720, 1280, 130, 'cover', 'career-art/scenes/bakery.webp', "Inside Rosa's small-town bakery in the morning: brick wall, two shelves of golden bread, striped awning over the counter window, "
          'warm lamps, a blank chalk score board with chalk strokes only, dark wooden counter below')],
          'Tall story picture for a phone screen, one clear focus in the upper two thirds, bottom third calm and dark for text, no people, no readable writing. Keep the layout of the second attached picture. ', aspect='9:16', clear=False)
    duck = ('duck sticker flat in the middle of the face, nothing else to see', 'duck sticker with one lower corner curled up, two small white wave lines showing under it',
            'duck sticker half peeled and shifted up, white wave lines and a small white flame showing', 'face free: white wave lines, a small flame, three wind lines and a small mountain in white; the duck sticker now sits small on the grip')
    prop = lambda name, text: (f'career-art/props/{name}.webp', 240, 400, 30, 'box', None, text, {'box': (8, 8, 232, 392)})
    sheet('keepsakes', 4, 3, 2, [prop(f'duck-{i}', f'pink padel racket standing upright, grip down, {text}') for i, text in enumerate(duck)] + [prop('ticket', 'single cream raffle ticket pinned by a red pin, a small duck drawing in the middle')]
          + [('career-art/props/lost-pair.webp', 592, 328, 45, 'photo', None, 'one faded sepia photograph lying flat and level, wide rectangle without a border, its picture filling it to the edges: an old glass padel court, two players at the net as dark silhouettes with their backs to the light, one stretching up for a smash, the other fallen on the ground')],
          grid(3, 2, 'one keepsake seen straight from the front') + 'The first four are the very same pink racket with a cheerful yellow duck sticker, same size, angle and light; only the sticker moves. ', aspect='4:3')
    kit = lambda slot, ref, text: (f'career-art/icons/kit-{slot}.webp', 256, 256, 22, 'object', ref, text)
    X8 = 'wave-x8/equipment/equip-'
    sheet('starting-kit', 4, 3, 2, [
        kit('racket', 'wave-x3/equipment/equip-northglass-racket.webp', 'simple first padel racket, dark navy face with round holes, teal rim, white grip'), kit('jersey', X8 + 'starter-jersey.webp', 'plain first sports shirt'),
        kit('overgrip', X8 + 'cream-overgrip.webp', 'roll of cream grip tape'), kit('wristband', X8 + 'navy-wristband.webp', 'plain navy wristband'),
        kit('shorts', 'duet-visual-excellence/kit/equip-starter-shorts.webp', 'plain sports shorts'), kit('shoes', 'duet-visual-excellence/kit/equip-starter-shoes.webp', 'pair of simple white sports shoes with teal details, no stripes logo'),
    ], grid(3, 2, 'one bold object, readable at 40 px, resting shadow not drawn') + "The second attached picture shows today's placeholders in the same order: keep their colours. Honest beginner's gear, clean but modest. ", aspect='4:3')
    crowd = ('man of 30, black short hair, denim blue open jacket over a cream shirt', 'woman of 40, long light brown hair, plum sweater', 'man of 65, grey hair, glasses, moss green cardigan',
             'man of 50, dark skin, flat cream cap, brown jacket', 'woman of 25, long black hair, light grey hoodie', 'man of 35, dark skin, short curls, brick red sweater',
             'boy of 14, blond hair, navy jacket', 'woman of 60, dark skin, grey hair, cream head scarf, dusty blue coat', 'woman of 30, brown bob, lilac blouse')
    poses = ('watching, arms down', 'clapping, hands together at the chest', 'cheering, mouth open, elbows bent and both fists raised no higher than the top of the head')
    for k, (first, last) in enumerate(((0, 5), (5, 9))):
        items = [(f'career-art/crowd/{i + 1}.webp', 192, 272, 30, 'strip', None, f'{crowd[i]}: {pose}') for i in range(first, last) for pose in poses]
        sheet(f'crowd-{k + 1}', 4, 3, last - first, items, grid(3, last - first, 'one padel spectator, front view, from the head down to the thighs, body centred, thighs cut by the bottom of the cell')
              + 'Every row is one person in three poses: same face, clothes, scale and head position, only arms and mouth change. No yellow, orange or teal clothes. ',
              aspect='9:16' if last - first == 5 else '3:4', style=COURT, board='court-board.webp', strip=3)


# What the player meets first comes first. A wave is about one quota window (11 pictures) and ends with a push.
WAVES = (
    'faces-1 faces-2 faces-3 faces-4 faces-5 faces-6 faces-7 faces-8 awards-1 awards-2 stage-0',
    'starting-kit story-people bakery keepsakes trophies chests emblems stage-1 stage-2 stage-3 projects',
    'things-1 things-2 things-3 matchday-1 matchday-2 crowd-1 crowd-2 home-5 home-6 home-7 home-8',
    'chapter-8 chapter-9 chapter-10 chapter-11 chapter-12 world-1 world-2 sofia-body victory motion-alex',
    'case-common case-rare case-epic case-legendary',
    # The first motion is the test: if it fails twice the agent skips the other motions (see PROMPT.md).
    'room-2 room-3 room-4 home-pushups home-gear-1 home-gear-2 home-rope home-footwork home-wall home-throws home-overheads league',
)


def life():
    """Third order, 25 Dec: things for the home and the signs of the sponsors."""
    thing = lambda id, text: (f'career-art/things/{id}.webp', 256, 256, 22, 'box', None, text, {'box': (8, 26, 248, 246)})
    logo = lambda id, text: (f'career-art/brands/{id}.webp', 256, 256, 18, 'box', None, 'square sign with rounded corners filling most of its cell: ' + text, {'box': (0, 0, 256, 256)})
    obj = grid(3, 3, 'one object for a cosy room, simple strong silhouette, readable at 44 px, resting shadow not drawn')
    sheet('things-1', 5, 3, 3, [
        thing('goldfish', 'orange goldfish in a round glass bowl on a small wooden stand'),
        thing('cat', 'grey cat sitting, face to the viewer, unimpressed look'),
        thing('dog', 'ginger dog sitting with a yellow-green ball in its mouth, happy'),
        thing('tortoise', 'small tortoise walking, seen from the side, calm face'),
        thing('parrot', 'red parrot with blue and yellow wing on a wooden perch'),
        thing('duck', 'real yellow duck standing, proud look'),
        thing('cactus', 'cactus with one pink flower in a terracotta pot'),
        thing('records', 'record player on a small wooden cabinet with records on the shelf'),
        thing('telescope', 'brass and navy telescope on a wooden tripod'),
    ], obj + 'Six pets of a padel player, charming and full of character, then three things that stand on the floor. Everything complete down to its feet. ')
    sheet('things-2', 5, 3, 3, [
        thing('arcade', 'violet arcade machine, a tiny padel court on its screen'),
        thing('aquarium', 'wide aquarium on a wooden cabinet, two orange and two yellow fish'),
        thing('piano', 'dark red upright piano with open keys'),
        thing('fridge', 'small red drinks fridge with a glass door, rows of orange, yellow and green bottles'),
        thing('glasscourt', 'table model of a blue padel court with glass walls and a tiny net'),
        thing('coffee', 'chrome and red espresso machine on a wooden stand, a cup under it'),
        thing('cuckoo', 'wooden cuckoo clock with a small yellow duck looking out of its door, two weights'),
        thing('socks', 'two pairs of striped socks, red and teal, pegged on a short string'),
        thing('onair', 'red glowing studio lamp sign on two short chains, a white microphone symbol on it'),
    ], obj + 'Six things that stand on the floor, seen from the front and slightly from above, complete down to their feet, then three that hang on a wall. ')
    sheet('things-3', 5, 3, 3, [
        thing('poster', 'old paper cup poster with a torn lower edge, painted racket and ball, colour bars instead of words'),
        thing('neon', 'round neon lamp shaped like a padel ball, yellow-green light on a dark square board'),
        thing('map', 'folded paper map with a dashed route between small pins'),
        thing('window', 'arched stained glass window with a yellow-green ball in the middle, red, gold, blue and teal glass'),
        logo('rayo', 'yellow lightning bolt on orange'),
        logo('muro', 'four glass blocks on blue, one of them yellow-green'),
        logo('globo', 'cream coffee cup on dark brown, a dotted lob curve above it'),
        logo('doble', 'one yellow and one white sock side by side on teal'),
        logo('pista', 'white television with a violet play triangle on violet'),
    ], obj + 'Four things that hang on a wall, seen straight from the front, nothing behind them, then five flat painted signs of invented sponsors, picture only, all exactly the same size and shape. ')


def players():
    """Last wave: new frames for the players on court. They need work in code before they are used."""
    A = 'src/assets/integrated-match/'
    for name, path in (('alex', 'alex_forehand_strokes_sheet_1796937149137'), ('mateo', 'mateo_full_motion_sheet_1796937148702'), ('nora-sam', 'nora_sam_rivals_sheet_1796937159593')):
        im = Image.open(f'{A}{path}.jpg').convert('RGB')
        im.thumbnail((1024, 1024), Image.LANCZOS)
        im.save(f'{HERE}refs/court-{name}.webp', quality=88, method=6)
    face = Image.open(ART + 'career-art/faces/sofia.webp').convert('RGBA')
    flat = Image.new('RGB', face.size, (70, 84, 92))
    flat.paste(face, (0, 0), face)
    flat.save(HERE + 'refs/sofia-face.webp', quality=88, method=6)
    rule = ('Same person, kit colours, body size and drawing as on the attached court board. One scale, all feet on one line per row, the standing foot under the middle of the cell. '
            'No racket: the playing hand is closed as if it held a grip. No shadow. ')
    frame = lambda who, act, text: (f'career-art/motion/{who}-{act}.webp', 320, 400, 110, 'strip', None, text)
    steps = lambda stroke: (f'{stroke}, 1 of 5: ready stance, knees bent, both hands in front', f'{stroke}, 2 of 5: backswing, shoulders turned, playing hand back',
                            f'{stroke}, 3 of 5: contact, playing arm reaching out at hip height, weight on the front foot', f'{stroke}, 4 of 5: follow-through, playing hand across the body at shoulder height',
                            f'{stroke}, 5 of 5: recovery, almost back in the ready stance')
    # The charge of a stroke lifts the fist in three steps, so the near players need those three in one light and one shirt tone.
    charge = ('forehand, 1 of 5: turned side-on, playing fist drawn back at waist height', 'forehand, 2 of 5: same stance, playing fist drawn back at shoulder height',
              'forehand, 3 of 5: same stance, playing fist drawn back above the shoulder, elbow high', 'forehand, 4 of 5: contact, playing arm reaching out at hip height, weight on the front foot',
              'forehand, 5 of 5: follow-through, playing hand across the body at shoulder height')
    # Only Alex was drawn: hands and sides changed from frame to frame, so the other five were dropped on 26 Dec.
    for who, text, back, board in (('alex', 'man with tousled brown hair, teal shirt, navy shorts', True, 'alex'),):
        side = 'right' if back else 'left'
        view = 'from behind, facing away from the viewer' if back else 'from the front, facing the viewer'
        sheet(f'motion-{who}', 6, 5, 2, [frame(who, act, t) for act in ('forehand', 'backhand') for t in (charge if back and act == 'forehand' else steps(act))],
              grid(5, 2, 'the same padel player, whole body, seen ' + view) + f'The player is the {text}. Right-handed: the playing hand is the one on the {side} side of the picture; a forehand is hit on the {side} side of the body, '
              f'a backhand on the other side. Every row is one stroke in five even steps, read from left to right; the body turns gradually, no two neighbours jump. Exactly the same shirt tone and light in all ten. ' + rule, aspect='16:9', style=COURT, board=f'court-{board}.webp', strip=5, still=True)
    poses = ('ready stance, knees bent', 'running to the right, first step', 'running to the right, second step', 'arms spread before a stroke', 'forehand contact, arm out to the right', 'backhand contact, arm across to the left',
             'smash, right arm straight up, on the toes', 'landing after the smash, right arm still high')
    sheet('sofia-body', 6, 4, 2, [frame('sofia', 'rear', t) for t in poses], grid(4, 2, 'the same woman, whole body, seen from behind, facing away from the viewer')
          + 'She is Sofia from the second attached picture: dark brown ponytail, teal shirt with navy shoulders, navy shorts, woman\'s build. Same poses, size and drawing as the player on the attached court board, who stays another person. '
          + rule.replace('Same person, kit colours, body size and drawing as on the attached court board. ', ''), aspect='4:3', refs=('sofia-face.webp',), style=COURT, board='court-mateo.webp', strip=8, still=True)
    who = {'mia': 'woman with a brown ponytail, orange shirt', 'leo': 'man with black hair, orange shirt', 'nora': 'woman with a blond bun, cream shirt with green shoulders', 'sam': 'man with a black buzz cut, grey-green shirt'}
    sheet('victory', 6, 4, 2, [frame(n, 'victory', f'{t}: {pose}') for n, t in who.items() for pose in ('fist clenched at the chest, shouting with joy', 'both arms up, elbows bent, on the toes')],
          grid(4, 2, 'one padel player, whole body, front view') + 'Four players from the attached court boards, two joyful poses each, side by side. ' + rule, aspect='4:3', refs=('court-nora-sam.webp',), style=COURT, board='court-board.webp', strip=2, still=True)


def living():
    """Fifth order, 26 Dec: the exercises and the equipment of the Living Home trial, the prizes of the World League."""
    alex = Image.open(ART + 'wave-x3/alex/alex-home-base.webp').convert('RGBA')
    board = Image.new('RGB', (1024, 896), (108, 112, 124))
    whole, head = alex.resize((alex.width * 3, alex.height * 3), Image.NEAREST), alex.crop((20, 0, 100, 146)).resize((480, 876), Image.NEAREST)
    board.paste(whole, (70, 13), whole)
    board.paste(head, (500, 10), head)
    board.save(HERE + 'refs/home-alex.webp', quality=92, method=6)
    pixel = ('STYLE: detailed pixel art exactly like the attached athlete: hard square pixels of one size, thin dark outline (#1c1420), three or four tones per colour, the same realistic proportions and head size. '
             'Not painted, not smooth, not a blocky toy figure. No text, letters, logos, brands or watermark.')
    rules = ('The attached picture shows him: the whole athlete on the left, his head and chest enlarged on the right. In all four cells he is this very man: tousled brown hair, teal polo with cream collar, navy shorts, '
             'navy wristbands on both wrists, white socks, white and teal shoes. Four moments of one exercise, read left to right, then the lower row. Exactly the same camera, body size, colours and light in all four; '
             'he looks the same way in all four and never turns round; only the parts named below move. The lowest point of the body stands at the same height in every cell. No floor, no shadow, no motion lines, no other objects. ')
    def motion(drill, view, poses, extra=''):
        sheet(f'home-{drill}', 7, 2, 2, [(f'career-art/home/{drill}.webp', 320, 320, 60, 'strip', None, p) for p in poses],
              grid(2, 2, 'the same athlete, whole body, ' + view) + rules + extra, style=pixel, board='home-alex.webp', strip=4, still=True)
    front = 'standing, seen from the front and turned slightly to the right side of the picture, as in the attached picture'
    motion('pushups', 'doing push-ups, seen exactly from the side, head on the right, feet on the left', (
        'top of the push-up: arms straight, body one straight line from head to heels', 'one third down: elbows slightly bent, body straight', 'two thirds down: elbows bent at a right angle, body straight',
        'lowest point: chest just above the ground, body straight'), 'Hands and toes stay on the same two spots in all four; face towards the ground in front of him, mouth closed. ')
    motion('rope', front, (
        'on both feet, knees slightly bent', 'springing up: legs straight, on the tips of the toes', 'left foot down, right knee lifted a little', 'right foot down, left knee lifted a little'),
        'He is skipping, but do NOT draw the rope: only a short black handle in each fist. Elbows close to the body, both forearms out to the sides at hip height, exactly the same arms in all four. ')
    motion('footwork', front, (
        'low ready stance, feet wider than the shoulders', 'the foot on the right side of the picture steps out, wide stance', 'both feet close together under the body, on the toes', 'the foot on the left side of the picture steps out, wide stance'),
        'Quick side steps: knees bent, back straight, both forearms in front of the chest with loose fists, the same arms in all four; only the legs change. ')
    racket = ('He holds one padel racket, always in the same hand, the one on the left side of the picture; the other hand is empty. A padel racket is short, with a thick solid dark blue face with small round holes: '
              'NO strings, no net, no long neck. Same racket in all four. No ball. ')
    motion('wall', front, (
        'ready: racket in front of the belly, knees bent', 'racket drawn back low beside the hip, shoulders turned a little', 'racket swung forward at hip height, arm almost straight', 'follow-through: racket in front of the opposite shoulder'), racket)
    motion('throws', front, (
        'holding the ball with both hands against the chest, knees bent', 'ball pushed out in front of the chest, arms half stretched', 'arms fully stretched to the front, hands open and EMPTY, the ball is gone',
        'arms coming back half bent, hands open and EMPTY, ready to catch'), 'A brown leather medicine ball the size of his head, only in the first two cells. ')
    motion('overheads', front, (
        'ready: racket raised beside the head, empty hand pointing up', 'racket dropped behind the head, elbow high', 'racket arm straight up at full stretch, on the toes', 'follow-through: racket low in front of the body'),
        racket + 'Leave enough empty room above him for the raised racket. ')

    # Homes 2 to 4 with the narrow bed of home 1, standing the same way: one sleeping figure fits everywhere and the floor stays free for the training mat.
    first = Image.open(ART + 'wave-x2/room-0-warm.webp').convert('RGB')
    first.crop((60, 400, 460, 720)).resize((1000, 800), Image.LANCZOS).save(HERE + 'refs/room-bed.webp', quality=88, method=6)
    rooms = {2: ('a warm shared flat', 'a simple honey-coloured wooden frame, one navy pillow with cream stripes, navy blanket with cream and terracotta stripes', 'the shelf, the desk with the laptop, the lamp and its bedside table, the rug, the plants, the window'),
             3: ('a club studio', 'a dark walnut frame, one cream pillow, cream blanket with a broad deep green band', 'the empty wall shelf, the wall cabinet, the desk with the computer and its chair, the globe lamp on its bedside table, the rug, the open balcony doors'),
             4: ('a court loft', 'a dark walnut frame with a thin gold line, one deep green pillow with gold edges, cream blanket with a deep green band', 'the lit wall niche with its three blocks, the desk with the screens and its chair, the lamp on its marble bedside table, the rug, the tree in the corner, the balcony doors')}
    for n, (name, bed, stay) in rooms.items():
        Image.open(f'{ART}unified-career/room-{n - 1}.webp').convert('RGB').save(f'{HERE}refs/room-{n}.webp', quality=92, method=6)
        sheet(f'room-{n}', 7, 1, 1, [(f'career-homes/single-{n}.webp', 900, 900, 160, 'cover', None, f'The new bed: {bed}; the blanket is turned down a little below the pillow and reaches over the long side towards the viewer; the pillow lies flat; nobody in the bed, nothing on it and nothing standing in front of it')],
              f'Edit the first attached picture, {name} as an isometric cutaway room. Change ONLY the bed. Replace it with a narrow single bed for one person that stands exactly like the bed of the second attached picture: headboard against the left wall, '
              'pillow at the left, foot end towards the lower right, about two thirds as wide as a double bed. Its headboard stands where the bed stood at the left wall. Where the old bed was wider, paint the same floor and wall as around it, empty. '
              f'Everything else stays where it is, same size and colours: {stay}. If the bedside table is in the way, move only it next to the pillow. Same camera, room outline, dark surroundings and light. No people, no new objects. ',
              clear=False, board=f'room-{n}.webp', refs=('room-bed.webp',), style='STYLE: exactly the brush, outline, shading and colours of the first attached picture, so that the new bed cannot be told from the old furniture. No text, letters, logos or watermark.')

    thing = lambda id, text: (f'career-art/gym/{id}.webp', 256, 256, 24, 'box', None, text, {'box': (6, 6, 250, 250)})
    obj = grid(3, 3, 'one piece of home training equipment, simple strong silhouette, readable at 44 px, seen from the front right and clearly from above like furniture in an isometric room, resting shadow not drawn')
    grow = ('Two kinds of equipment in four ranks each, then one mat. Every rank is plainly richer than the one before: rank 1 worn and second-hand, rank 2 decent and new, rank 3 professional in teal and steel, rank 4 champion\'s in navy and gold. '
            'Every object complete, nothing on or behind it. ')
    sheet('home-gear-1', 7, 3, 3, [
        thing('power-0', 'strength, rank 1: two small old iron dumbbells with chipped paint'), thing('power-1', 'strength, rank 2: two black dumbbells and one terracotta kettlebell'),
        thing('power-2', 'strength, rank 3: low steel rack with three pairs of teal dumbbells'), thing('power-3', 'strength, rank 4: polished navy and gold rack with dumbbells and a kettlebell with gold rings'),
        thing('agility-0', 'footwork, rank 1: three faded orange cones in a row'), thing('agility-1', 'footwork, rank 2: five bright orange cones and a short rope ladder lying flat'),
        thing('agility-2', 'footwork, rank 3: teal agility ladder lying flat with two low steel hurdles'), thing('agility-3', 'footwork, rank 4: navy ladder with gold rungs lying flat, two gold and navy hurdles, small round light pods beside it'),
        thing('mat-0', 'plain blue-grey training mat lying flat, a wide diamond in isometric view with a thin lighter border line, empty'),
    ], obj + grow)
    sheet('home-gear-2', 7, 3, 3, [
        thing('control-0', 'ball control, rank 1: old wicker basket with four yellow-green balls'), thing('control-1', 'ball control, rank 2: wire ball basket on legs full of yellow-green balls'),
        thing('control-2', 'ball control, rank 3: teal and steel ball cart full of balls with a small framed rebound net beside it'), thing('control-3', 'ball control, rank 4: navy and gold ball machine with a full round ball hopper on top'),
        thing('endurance-0', 'endurance, rank 1: worn skipping rope with wooden handles, loosely coiled on the ground'), thing('endurance-1', 'endurance, rank 2: new red skipping rope neatly coiled, beside it a water bottle'),
        thing('endurance-2', 'endurance, rank 3: short steel stand with two teal skipping ropes hanging on it'), thing('endurance-3', 'endurance, rank 4: navy and gold stand with a golden skipping rope and a round stopwatch without digits'),
        thing('mat-1', 'thick navy training mat lying flat, a wide diamond in isometric view with a gold border and a teal inner line, empty'),
    ], obj + grow)
    prize = lambda name, text: (f'career-art/icons/{name}.webp', 256, 256, 24, 'object', None, text)
    sheet('league', 7, 2, 2, [
        prize('league-3', 'third prize of a world league: heavy bronze shield on a dark wooden base, a teal enamel globe in relief on it'), prize('league-2', 'second prize: larger silver shield with small wings on a black base, a blue enamel globe in relief'),
        prize('league-1', 'the greatest prize of the whole game: golden shield with laurel, wings and a crown on a violet base, a glowing violet enamel globe in relief with small gems around it'),
        prize('home-bag', 'teal canvas sports bag with tan leather straps, the white grip of a padel racket sticking out of the open zip; only the grip is visible, no racket face, no strings'),
    ], grid(2, 2, 'one bold object with a simple strong silhouette, readable at 40 px, resting shadow not drawn') + 'Three prizes that belong together, each clearly grander than the one before, bases on one line; then one bag. No numbers or letters on them. ')


def court_board():
    im = Image.open('src/assets/integrated-match/mia_leo_full_motion_sheet_1796937151444.jpg').convert('RGB')
    im.thumbnail((1024, 1024), Image.LANCZOS)
    im.save(HERE + 'refs/court-board.webp', quality=88, method=6)


def main():
    for folder in ('prompts', 'refs'):
        os.makedirs(HERE + folder, exist_ok=True)
    style_board()
    court_board()

    bust = grid(2, 2, 'one head-and-shoulders portrait of a padel player, three-quarter view turned to the right, same head size and eye line in every cell, shoulders cut by the bottom of the cell')
    keep = ('The second attached picture shows placeholders in the same order: keep each hair colour, shirt colour and headband, but give every person a clearly different face, '
            'head shape, age and hairstyle, readable at 44 px. ')
    names = list(PEOPLE)
    for k in range(7):
        four = names[k * 4:k * 4 + 4]
        sheet(f'faces-{k + 1}', 1, 2, 2, [(f'career-art/faces/{n}.webp', 512, 512, 45, 'bust', f'career-art/faces/{n}.webp', person(n), {'shirt': PEOPLE[n]['shirt']}) for n in four], bust + keep)
    sheet('faces-8', 1, 2, 2, [
        ('career-art/faces/girl.webp', 512, 512, 45, 'bust', None, 'shy girl of about 11 in a plain sports T-shirt, neat hair, a borrowed oversized padel racket resting on her shoulder'),
        ('career-art/faces/mateo.webp', 512, 512, 45, 'bust', 'wave-x/portrait-mateo.webp', 'Mateo, man, warm wide smile, short black hair, teal polo with navy shoulders'),
        ('career-art/faces/sofia.webp', 512, 512, 45, 'bust', 'wave-x/portrait-sofia.webp', 'Sofia, woman, focused look, dark brown ponytail, teal polo with navy shoulders'),
        ('career-art/faces/lucas.webp', 512, 512, 45, 'bust', 'wave-x/portrait-lucas.webp', 'Lucas, man, calm thoughtful look, sandy tousled hair, teal polo with navy shoulders'),
    ], bust + 'The second attached picture shows three of them today: keep them recognisable. ')

    obj = 'one bold object with a simple strong silhouette, readable at 40 px, resting shadow not drawn'
    icon = lambda name, text, ref=None: (f'career-art/{name}.webp', 256, 256, 22, 'object', ref, text)
    award = lambda name, text: icon('awards/' + name, text)
    sheet('awards-1', 1, 3, 3, [
        award('character', 'phoenix feather lying over a padel racket'), award('tactics', 'small chalk court board with one arrow'), award('team', 'two hands holding one racket'),
        award('clubs', 'club pennant on a short pole'), award('rivals', 'two crossed padel rackets'), award('lessons', 'open tactics notebook with a pencil'),
        award('partners', 'two sports caps side by side, teal and terracotta'), award('defence', 'round shield with a ball mark'), award('arena', 'arena entrance arch with lights'),
    ], grid(3, 3, obj) + 'Achievement emblems of a padel career, no ring or frame around them. ')
    medal = {'glass': 'wave-x8/career/medal-glass-cup.webp', 'overhead': 'duet-visual-excellence/career/medal-overhead-cup.webp', 'precision': 'duet-visual-excellence/career/medal-precision-cup.webp'}
    sheet('awards-2', 1, 3, 3, [
        award('tours', 'travel suitcase with plain picture stickers'), award('cups', 'tall silver cup'), award('collection', 'folded sports kit with shoes on top'),
        award('home', 'small house with one lit window'), award('projects', 'trowel and a few bricks'), award('clips', 'curl of film strip'),
        icon('icons/medal-glass', 'gold medal on a blue ribbon, glass wall relief', medal['glass']), icon('icons/medal-overhead', 'gold medal on a red ribbon, smash relief', medal['overhead']),
        icon('icons/medal-precision', 'gold medal on a green ribbon, target relief', medal['precision']),
    ], grid(3, 3, obj) + 'Achievement emblems and medals of a padel career, no ring or frame around them. ')
    R = 'visual-world/rewards/'
    sheet('trophies', 1, 3, 3, [
        icon('icons/trophy-club-0', 'club trophy: classic golden two-handled cup, wooden base', R + 'trophy-club-0.webp'), icon('icons/trophy-club-1', 'club trophy: terracotta clay amphora with gold handles', R + 'trophy-club-1.webp'),
        icon('icons/trophy-club-2', 'club trophy: blue glass wave holding a yellow ball', R + 'trophy-club-2.webp'), icon('icons/trophy-club-3', 'club trophy: golden crown with a teal gem', R + 'trophy-club-3.webp'),
        icon('icons/cup-open', 'tour cup, step 1: bronze padel racket on a base', R + 'cup-open.webp'), icon('icons/cup-regional', 'tour cup, step 2: silver lidded cup with a yellow ball on top', R + 'cup-regional.webp'),
        icon('icons/cup-national', 'tour cup, step 3: gold star plate with laurel', R + 'cup-national.webp'), icon('icons/cup-world', 'tour cup, step 4, the grandest: globe held by golden wings with a small crown', R + 'cup-world.webp'),
    ], grid(3, 3, obj) + 'Eight trophies; the last cell stays empty. Same base height, richer from step to step. The second attached picture shows today\'s placeholders in the same order. ')
    chests = [(g, s) for s in ('closed', 'open') for g in ('common', 'rare', 'epic', 'legendary')]
    tint = {'common': 'teal and copper', 'rare': 'blue and silver', 'epic': 'violet and silver', 'legendary': 'gold and deep navy with a laurel lock'}
    sheet('chests', 1, 4, 2, [icon(f'icons/chest-{g}-{s}', f'{s} sports chest, {tint[g]}' + (', warm light rising from inside' if s == 'open' else ''), f'{R}chest-{g}-{s}.webp') for g, s in chests],
          grid(4, 2, obj) + 'The same sports equipment chest in four ranks: closed in the top row, open in the bottom row, one size and one angle. The second attached picture shows today\'s placeholders in the same order. ', aspect='16:9')
    # Large cases for the opening scene: the painted small ones are the pattern, one sheet per rank keeps the detail.
    says = (('closed', 'closed, lid down and locked'), ('ajar', 'lid lifted by a hand\'s width, a bright line of golden light in the gap, the inside not visible'), ('open', 'lid fully open, soft golden light inside, nothing else in it'))
    for g in tint:
        sheet(f'case-{g}', 1, 2, 2, [(f'career-art/cases/{g}-{s}.webp', 768, 768, 90, 'object', None if s == 'ajar' else f'career-art/icons/chest-{g}-{"open" if s == "open" else "closed"}.webp', text) for s, text in says],
              grid(2, 2, 'the same sports equipment chest') + f'Rank colours: {tint[g]}. Redraw the chest of the second attached picture large and rich in detail: wood and leather grain, worn metal edges, rivets, stitched straps. '
              'It is one chest at three moments: exactly the same body, size, angle and place in every cell, only the lid moves. The last cell stays empty. No rays outside the chest, no glow behind it, no ground. ')
    E = 'duet-visual-excellence/career/emblem-'
    sheet('emblems', 1, 3, 3, [
        icon('icons/emblem-club-0', 'gold-edged shield of a brick hometown club: crossed rackets and a ball', 'wave-x8/career/emblem-municipal-club.webp'),
        icon('icons/emblem-club-1', 'gold-edged shield of a clay club: clock tower, cypress trees', E + 'regional-clay-circuit.webp'),
        icon('icons/emblem-club-2', 'gold-edged shield of a seaside club: red and white lighthouse, sail', E + 'coastal-masters.webp'),
        icon('icons/emblem-club-3', 'gold-edged shield of a champions arena: gold cup under lights', E + 'champions-arena.webp'),
        icon('icons/home-bag', 'teal sports bag with a racket handle sticking out', 'visual-world/home/bag.webp'), icon('icons/home-camera', 'ring light on a tripod with a phone in it', 'visual-world/home/camera.webp'),
        icon('icons/home-weights', 'dumbbells and a terracotta kettlebell on a navy mat', 'visual-world/home/weights.webp'),
    ], grid(3, 3, obj) + 'The second attached picture shows today\'s placeholders in the same order; the last two cells stay empty. ')

    stage = lambda n, text: sheet(f'stage-{n}', 2, 1, 1, [(f'career-art/stages/stage-club-{n}.webp', 960, 480, 90, 'cover', f'visual-world/stages/stage-club-{n}.webp', text)],
                                  'Wide establishing view of a padel club, camera at eye height behind the near baseline, blue or clay court with white lines in the lower half, horizon in the middle, no people. '
                                  'Keep the layout of the second attached picture. ', aspect='16:9', clear=False)
    stage(0, 'Hometown municipal hall: brick walls, three arched windows with evening sun, old lamps, worn blue court')
    stage(1, 'Regional clay club on a hill: terracotta court, clock tower, cypress trees, white clubhouse with a tiled roof, golden hour')
    stage(2, 'Coastal club on a wooden pier: teal court, striped lighthouse, string lights, sails, low orange sun over the sea')
    stage(3, 'Champions arena at night: navy stands full of soft lights, scoreboard with a gold cup, blue glass court under beams')
    frame = lambda n: f'visual-world/projects/project-{n}.webp'
    boxes = {1: (0, 6, 480, 240), 2: (8, 140, 362, 226), 3: (0, 24, 480, 160), 4: (6, 144, 180, 238), 5: (332, 36, 458, 238), 6: (0, 0, 480, 240), 7: (92, 28, 218, 124)}
    built = {1: 'row of four modern floodlights hanging from a slim beam, soft light cones', 2: 'junior corner: three children with small rackets, a ball basket and a wooden equipment shelf',
             3: 'long new glass court wall with slim steel posts and a small red flag', 4: 'small wooden spectator stand filled with cheering fans', 5: 'tall burgundy banner with a gold cup beside a small golden player statue',
             6: 'timber roof with wooden posts and three warm hanging lamps', 7: 'white academy building with a red flag and a ball sign over the door'}
    sheet('projects', 2, 2, 4, [(f'career-art/projects/project-{n}.webp', 960, 480, 65, 'box', frame(n), built[n], {'box': [v * 2 for v in boxes[n]]}) for n in range(1, 8)],
          grid(2, 4, 'one wide object seen straight from the front') + 'Things the player builds at a club; the last cell stays empty. The second attached picture shows today\'s placeholders in the same order. ')

    home = lambda name, room, text: sheet(f'home-{room + 1}', 2, 1, 1, [(f'career-homes/{name}.webp', 900, 900, 145, 'cover', f'career-homes/{name}.webp', text, {'thumb': f'src/assets/mobile-art/room-{room}.webp'})],
                                          'Isometric cutaway room. Keep exactly the camera, floor diamond, wall height and dark surroundings of the second attached picture, and the brush detail of the two rooms on the style board: '
                                          'hand-placed wood grain, soft contact shadows, one warm and one cool light source. Middle of the floor empty. No people, no trophies. ', clear=False)
    home('coach-house', 4, "Coach's house: leather sofa, tactics board, table-tennis table, racket rail, kilim, coffee table; green lamp, late afternoon window")
    home('training-villa', 5, 'Training villa: plunge pool, massage bench, treadmill, framed jersey, sea window; noon light, cool bounce from the pool')
    home('academy-wing', 6, 'Academy wing: mini court, lockers, bench row, analysis screens, view of the courts; cool evening, warm court lights')
    home('champions-estate', 7, 'Champion\'s estate: fireplace, green sofa, bookshelf, chequered marble floor, empty trophy wall, racket on a plinth; warm fire, dark wood')

    scene = lambda n, text: sheet(f'chapter-{n}', 2, 1, 1, [(f'career-art/scenes/chapter-{n}.webp', 720, 1280, 130, 'cover', None, text)],
                                  'Tall story picture for a phone screen, one clear focus in the upper two thirds, bottom third calm and dark for text, no people, no readable writing. ', aspect='9:16', clear=False)
    scene(8, 'Club hall noticeboard with one clean empty page and a world map beside it, evening lamp')
    scene(9, 'Empty glass padel court after closing, one lamp still on, long shadows, quiet blue night')
    scene(10, 'Club terrace table at sunset, a big silver cup used as a teapot, steam, mismatched tea glasses')
    scene(11, 'Small club court at golden hour with bunting and full benches seen from behind the net, two old rackets leaning on the net')
    scene(12, 'Club door open to bright morning light, noticeboard beside it, a racket bag by the step')
    clubs = ('municipal-club', 'regional-clay-circuit', 'coastal-masters', 'champions-arena')
    says = ('Hometown brick hall with arched windows and old lamps', 'Clay club with a clock tower, cypress trees and a warm evening sky', 'Seaside court on a pier with a lighthouse and string lights at dusk', 'Night arena, full stands of soft lights, scoreboard with a gold cup')
    for k in (0, 2):
        sheet(f'matchday-{k // 2 + 1}', 3, 2, 1, [(f'career-art/matchday/{clubs[n]}.webp', 720, 1280, 130, 'cover', None if n == 0 else f'duet-visual-excellence/matchday/matchday-{clubs[n]}.webp', says[n], {'soft': 1.5}) for n in (k, k + 1)],
              'Two separate tall pictures side by side, each exactly half of the image, meeting in the middle without a gap or frame. Each is a background behind match text on a phone: a padel court seen from behind the near baseline, '
              'the place in the upper half, calm dark court below, low contrast, no people. ', clear=False)

    # The court reads the same table, so a player looks alike in the list and in the match.
    world = json.load(open('src/experimental/careerWorld/worldPeople.json', encoding='utf-8'))
    names = list(world)
    for k in range(2):
        items = [(f'career-art/world/{name}.webp', 256, 256, 16, 'bust', None, f'{world[name]["sex"]}, {world[name]["words"]}') for name in names[k * 20:k * 20 + 20]]
        sheet(f'world-{k + 1}', 3, 5, 4, items, grid(5, 4, 'one head-and-shoulders portrait of a padel player, three-quarter view, same head size in every cell') + 'Every person has a different face and age. ', aspect='4:3')
    later()
    life()
    players()
    living()
    order = [id for wave in WAVES for id in wave.split()]
    assert sorted(order) == sorted(s['id'] for s in SHEETS)
    SHEETS.sort(key=lambda s: order.index(s['id']))
    for s in SHEETS:
        s['wave'] = next(n for n, wave in enumerate(WAVES) if s['id'] in wave.split())
        del s['group']
    json.dump(SHEETS, open(HERE + 'set.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(len(SHEETS), 'sheets,', sum(len(s['cells']) for s in SHEETS), 'pictures;', 'sheets by wave', [len(w.split()) for w in WAVES])


if __name__ == '__main__':
    main()

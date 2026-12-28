#!/usr/bin/env python3
"""Cut the original Antigravity order-5 sheets without isolated matte specks.
The raw art remains untouched; frame masks refer to this cut. Run from repo:
python3 scripts/home-exercise-art.py /path/to/art-raw
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets/career-art/home'
SIZE = 320
# The reference sheets are 2 x 2, with one athlete per quadrant. A single common scale
# per sheet, centered horizontally, aligns real pixels rather than transparent specks.
DRILLS = ('pushups', 'rope', 'footwork', 'wall')

def frames(path, drill):
    image = Image.open(path).convert('RGBA')
    w, h = image.size
    cells = []
    for n in range(4):
        cell = image.crop((w*(n%2)//2, h*(n//2)//2, w*(n%2+1)//2, h*(n//2+1)//2))
        a = np.asarray(cell).copy()
        labels, _ = nd.label(a[...,3] > 60, np.ones((3,3)))
        counts = np.bincount(labels.ravel()); counts[0] = 0
        # Keep the authored edge; remove only disconnected matte dust.
        connected = labels == counts.argmax()
        a[...,3] *= nd.binary_dilation(connected, iterations=2)
        cell = Image.fromarray(a)
        cells.append(cell.crop(cell.getbbox()))
    scale = min(304/max(c.width for c in cells), 296/max(c.height for c in cells))
    print(drill, 'source boxes', [c.size for c in cells], 'scale', scale)
    for n, cell in enumerate(cells):
        art = cell.resize((round(cell.width*scale),round(cell.height*scale)), Image.Resampling.LANCZOS)
        frame = Image.new('RGBA',(SIZE,SIZE))
        lift = [0,10,4,7][n] if drill == 'rope' else 0
        frame.paste(art, ((SIZE-art.width)//2, 312-art.height-lift))
        yield frame

def mask(frame, drill, number):
    a = np.array(frame).astype(float)
    r,g,b,alpha = a.transpose(2,0,1)
    y,x=np.mgrid[:SIZE,:SIZE]
    solid=alpha>130
    light=.299*r+.587*g+.114*b
    warm=solid & (r>g*1.09) & (g>b*1.03) & (r-b>15)
    def polygon(points):
        area=Image.new('L',(SIZE,SIZE));ImageDraw.Draw(area).polygon(points,fill=1)
        return np.asarray(area).astype(bool)
    # Hand-registered hairline, wrists and ankle bounds in the cut frames.
    # These must be reviewed if the underlying artist's sheet changes.
    if drill=='pushups':
        hy=[0,20,37,75][number]
        hairarea=polygon([(243,117+hy),(310,117+hy),(316,176+hy),(298,176+hy),(291,163+hy),(269,161+hy),(263,174+hy),(248,168+hy)])
        shoearea=(x<78)&(y>251)&~warm
        shortsarea=polygon([(95,190),(164,166),(192,241),(165,283),(96,286)])
        wristarea=polygon([[(194,276),(219,276),(228,296),(189,301)],[(182,278),(207,275),(215,298),(184,301)],[(170,278),(194,277),(204,298),(167,301)],[(156,277),(178,277),(187,296),(154,301)]][number])
        wristarea |= polygon([[(250,267),(269,270),(274,293),(241,292)],[(249,269),(271,272),(277,291),(245,292)],[(238,273),(260,273),(268,292),(235,292)],[(234,274),(255,275),(266,292),(230,291)]][number])
    elif drill in ('footwork', 'wall'):
        face_box = (y >= 34) & (y <= 64) & (x >= 146) & (x <= 194)
        hairarea = (y < 60) & (x > 104) & (x < 216) & ~face_box
        shortsarea = (y >= 162) & (y <= 228) & (x >= 80) & (x <= 232)
        shoearea = (y >= 274) & ~warm
        wristarea = (y >= 96) & (y <= 166) & (x >= 72) & (x <= 246) & ~shortsarea
    else:
        hy=[0,-13,-4,-5][number]
        hairarea=polygon([(134,7+hy),(184,7+hy),(190,45+hy),(174,40+hy),(160,43+hy),(156,60+hy),(141,58+hy),(133,44+hy)])
        # Socks stay as painted, only the leather and shoe trim changes.
        shoearea=(y>=[278,262,273,261][number])&(x>100)&(x<221)&~warm
        shortsarea=(x>113)&(x<209)&(y>125)&(y<221)
        dy=[0,-14,-4,-4][number]
        wristarea=polygon([(87,132+dy),(111,140+dy),(105,157+dy),(86,154+dy)])
        wristarea|=polygon([(205,132+dy),(224,139+dy),(226,157+dy),(205,153+dy)])
    hair=warm & hairarea
    skin=warm & ~hair & (light>47)
    teal=solid & (g>r+14)&(b>r+12)&(g>52)&(r<145)
    navy=solid & (b>r+4)&(b>g+2)&(light<132)&~teal
    shirt=teal & ((x>92) if drill=='pushups' else (y<185))
    shorts=navy&shortsarea
    wrist=navy&wristarea
    body=solid&shoearea&((light>110)|teal)
    accent=body&teal
    # Palette ids in one lossless grayscale register. Exclude semitransparent background.
    m=np.zeros((SIZE,SIZE),np.uint8)
    for label,part in [(1,hair),(2,skin),(3,shirt),(4,shorts),(5,body&~accent),(6,accent),(7,wrist)]:
        m[part]=label
    return Image.fromarray(m)

if __name__=='__main__':
    src=Path(sys.argv[1]);OUT.mkdir(parents=True, exist_ok=True)
    for drill in DRILLS:
        strip=Image.new('RGBA',(SIZE*4,SIZE));register=Image.new('L',(SIZE*4,SIZE))
        for n,frame in enumerate(frames(src/f'home-{drill}.png',drill)):
            strip.paste(frame,(n*SIZE,0));register.paste(mask(frame,drill,n),(n*SIZE,0))
        strip.save(OUT/f'{drill}.webp',quality=90,method=6)
        register.convert('RGB').save(OUT/f'{drill}-parts.webp',lossless=True,method=6)

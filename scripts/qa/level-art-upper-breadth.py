"""Six authored upper families, 36 models x four additive finishes, exact L1 alpha.
Run at repo root (Pillow); no modification of existing registry or source bytes.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageFilter
import json,re,hashlib,math
ROOT=Path('public')
OUT=ROOT/'assets/career-art/level-art-test'
DATA=Path('src/experimental/waveX2/gearLevelArtTestData.json')
FAMILIES={'Solar Set':'solar','Emerald Set':'emerald','Street Stop':'street-stop','Table Ace':'table-ace','Disco Set':'disco-set','Court Chord':'court-chord'}
PALETTES={
 'solar':('#f58b42','#b64737','#ffe3ae','#d9a55d'),
 'emerald':('#5cb8a0','#185b58','#e4dcb2','#a0efd2'),
 'street-stop':('#f29a44','#aa4c36','#ecebdc','#fed579'),
 'table-ace':('#de4f40','#482e33','#f1dfb9','#dcb263'),
 'disco-set':('#79c5e0','#747da9','#edf7fe','#d8b5fc'),
 'court-chord':('#ad7849','#694625','#e7c997','#d6a657'),
}
# Construction-specific zones x,y (normalized canvas 256); do not cover
# racket handle/soundhole, STOP lettering or glass transparency; no new shape.
ZONES={
 'solar':{'racket':(146,87,48,57),'shoes':(145,144,86,41),'jersey':(128,113,53,68),'shorts':(128,144,82,64),'overgrip':(132,147,96,38),'wristband':(130,116,78,39)},
 'emerald':{'racket':(143,81,48,58),'shoes':(143,144,86,37),'jersey':(128,112,55,65),'shorts':(128,142,82,65),'overgrip':(133,147,99,37),'wristband':(130,112,80,39)},
 'street-stop':{'racket':(149,93,62,62),'shoes':(132,151,77,45),'jersey':(129,120,63,70),'shorts':(128,139,75,59),'overgrip':(129,134,87,51),'wristband':(136,115,76,54)},
 'table-ace':{'racket':(158,89,63,60),'shoes':(129,133,89,32),'jersey':(128,124,48,64),'shorts':(128,129,84,59),'overgrip':(125,133,84,49),'wristband':(128,123,86,35)},
 'disco-set':{'racket':(144,81,42,49),'shoes':(135,133,82,33),'jersey':(128,122,63,69),'shorts':(128,122,42,77),'overgrip':(130,134,83,49),'wristband':(128,128,86,90)},
 'court-chord':{'racket':(167,67,35,29),'shoes':(130,131,86,37),'jersey':(129,127,61,69),'shorts':(128,131,77,70),'overgrip':(133,124,86,42),'wristband':(128,127,90,49)}
}
# Per-slot selected panel/seam strokes. Coordinates are on exact existing art.
SEAMS={
 'racket':[[(-.82,.5),(-.95,-.04),(-.69,-.65),(-.15,-.92),(.46,-.81),(.84,-.38)],[(.83,-.28),(.92,.25),(.46,.84),(-.14,.96)]],
 'shoes':[[(-.96,.38),(-.52,.72),(.16,.83),(.76,.63),(.96,.32)],[(-.63,-.35),(-.12,-.1),(.16,.36),(.57,.42)]],
 'jersey':[[(-.92,-.64),(-.65,-.75),(-.39,-.48),(-.33,.03)],[(-.82,.83),(-.48,.93),(.48,.93),(.82,.83)]],
 'shorts':[[(-.86,-.69),(-.77,-.02),(-.67,.54),(-.34,.82)],[(.86,-.69),(.77,-.02),(.67,.54),(.34,.82)]],
 'overgrip':[[(-.94,-.02),(-.63,.3),(-.18,.47),(.35,.34),(.85,-.08)],[(.25,.61),(.61,.43),(.95,.06)]],
 'wristband':[[(-.93,.18),(-.54,.48),(.15,.50),(.91,.14)],[(-.82,-.38),(-.24,-.52),(.32,-.42),(.82,-.21)]],
}
S=3
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def render(base,family,slot,level):
    from PIL import ImageColor
    alpha=base.getchannel('A'); img=base.copy(); cx,cy,rx,ry=ZONES[family][slot]; palette=[ImageColor.getrgb(p) for p in PALETTES[family]]
    for stage in range(2,level+1):
        layer=Image.new('RGBA',(256*S,256*S)); d=ImageDraw.Draw(layer)
        def pos(p):return ((cx+p[0]*rx)*S,(cy+p[1]*ry)*S)
        def line(points,c=0,w=4,a=220):d.line([pos(p) for p in points],fill=(*palette[c],a),width=round(w*S),joint='curve')
        def poly(points,c=0,a=125):d.polygon([pos(p) for p in points],fill=(*palette[c],a))
        def diamond(x,y,r=.12,c=3,a=220):
            poly([(x-r,y),(x,y-r),(x+r,y),(x,y+r)],c,a)
        def dots(points,c=2,r=2):
            for p in points:
                x,y=pos(p);d.ellipse((x-r*S,y-r*S,x+r*S,y+r*S),fill=(*palette[c],240))
        def dash(points,c=2,w=3):
            for p,q in zip(points,points[1:]):
                dist=math.hypot((q[0]-p[0])*rx,(q[1]-p[1])*ry);count=max(1,int(dist/10))
                for k in range(count):line([(p[0]+(q[0]-p[0])*k/count,p[1]+(q[1]-p[1])*k/count),(p[0]+(q[0]-p[0])*(k+.6)/count,p[1]+(q[1]-p[1])*(k+.6)/count)],c,w)
        def seams(c,w=4):
            for ss in SEAMS[slot]:line(ss,c,w)
        if family=='solar':
            if stage==2:
                seams(0,5)
            elif stage==3:
                for side in [-1,1]:
                    poly([(side*.84,-.48),(side*.22,-.16),(side*.64,.11),(side*.82,.63),(side*.94,.2)],1,170)
                    line([(side*.84,-.48),(side*.22,-.16),(side*.64,.11)],0,4)
            elif stage==4:
                for ss in SEAMS[slot]:dash(ss,2,3)
                line([(-.40,.62),(-.08,.42),(.22,.62)],2,4)
            else:
                for x in [-.17,.08,.33]:
                    line([(x-.12,.24),(x,-.04),(x+.12,.24)],3,5)
        elif family=='emerald':
            if stage==2:seams(0,5)
            elif stage==3:
                for x,y in [(-.52,-.24),(.45,-.12),(.1,.45)]:
                    poly([(x-.28,y),(x,y-.32),(x+.28,y),(x,y+.32)],0,130)
                    poly([(x,y-.32),(x+.28,y),(x,y+.10)],1,180)
                    line([(x-.28,y),(x,y-.32),(x+.28,y)],2,3)
            elif stage==4:seams(2,4);line([(-.58,.28),(0,.61),(.58,.28)],0,4)
            else:
                diamond(.20,.14,.20,3);line([(.20,-.06),(.20,.34)],2,3);diamond(-.36,.37,.10,3)
        elif family=='street-stop':
            # STOP text is protected: only peripheral octagon rim and exposed bolts.
            if slot=='racket':
                octa=[(-.9,-.22),(-.58,-.78),(.15,-.94),(.80,-.54),(.96,.14),(.58,.82),(-.12,.97),(-.8,.50),(-.9,-.22)]
                if stage==2:line(octa,0,5)
                elif stage==3:dots([(-.55,-.59),(.57,-.45),(.64,.52),(-.52,.53)],2,4)
                elif stage==4:dash(octa,2,3)
                else:
                    line([(-.82,-.10),(-.69,-.40),(-.45,-.68)],3,5);line([(.82,.3),(.62,.62),(.3,.82)],3,5)
            else:
                if stage==2:seams(0,6)
                elif stage==3:
                    for x in [-.55,.36]:poly([(x-.13,-.55),(x+.10,-.55),(x+.26,.52),(x+.03,.52)],1,170)
                elif stage==4:
                    line([(-.78,.18),(.74,.18)],2,7);dash(SEAMS[slot][0],2,3)
                else:
                    for x in [-.38,-.03,.32]:
                        line([(x-.15,.45),(x+.10,.11),(x+.22,.11)],3,5)
        elif family=='table-ace':
            if stage==2:seams(2,5)
            elif stage==3:
                # Stippled rubber panel (textiles translate as technical mesh).
                for x in range(-3,4):
                    for y in range(-3,4):
                        if x*x+y*y<15:dots([(x*.16,y*.18+.18)],1,2.4)
                poly([(-.68,-.02),(-.44,-.38),(-.29,-.12),(-.50,.38)],1,120)
            elif stage==4:seams(0,4);dash(SEAMS[slot][1],2,3)
            else:
                line([(-.40,.02),(-.13,-.22),(.12,.02),(.38,-.22)],3,6)
                line([(-.30,.23),(-.10,.06),(.10,.23),(.30,.06)],2,3)
        elif family=='disco-set':
            # Existing glass stays intact and face mostly transparent. Tiles are
            # local mirror-metal motifs; glass gets only glints on perimeter.
            if slot=='racket':
                if stage==2:seams(0,4)
                elif stage==3:
                    for x,y in [(-.62,-.63),(.72,-.4),(.57,.54)]:diamond(x,y,.12,1,150)
                elif stage==4:line([(-.75,.49),(-.86,.09),(-.51,-.70)],2,4)
                else:
                    for x,y in [(-.65,-.48),(.54,.48)]:
                        line([(x-.12,y),(x+.12,y)],3,4);line([(x,y-.13),(x,y+.13)],2,3)
            else:
                if stage==2:seams(0,5)
                elif stage==3:
                    for x in range(-3,4):
                        for y in range(-2,3):
                            if abs(x)+abs(y)<5:
                                xx=x*.22;yy=y*.25;poly([(xx-.095,yy-.11),(xx+.095,yy-.11),(xx+.095,yy+.11),(xx-.095,yy+.11)],(x+y)%3,150)
                elif stage==4:seams(2,5)
                else:
                    for x,y in [(-.53,-.2),(.37,.25),(.05,-.48)]:
                        diamond(x,y,.15,3);line([(x-.13,y),(x+.13,y)],2,3);line([(x,y-.13),(x,y+.13)],2,3)
        else:
            # Instrument: narrow grain/inlay, never across strings/soundhole.
            if stage==2:seams(0,4)
            elif stage==3:
                for i in range(4):
                    x=-.65+i*.31
                    line([(x,-.62),(x+.12,-.27),(x-.08,.13),(x+.06,.52)],1,3,150)
            elif stage==4:
                for ss in SEAMS[slot]:dash(ss,2,3)
                line([(-.55,.63),(.05,.71),(.55,.58)],2,4)
            else:
                diamond(-.29,.22,.15,3);diamond(.04,.32,.11,2);diamond(.35,.22,.15,3)
        layer=layer.resize(base.size,Image.Resampling.LANCZOS)
        # Exact source alpha, and no adornment in perforated holes / glass
        # translucency; use full-opacity source mask, softened at AA edge.
        opaque=alpha if family=='disco-set' and slot=='racket' else alpha.point(lambda a:max(0,min(255,(a-160)*255//95)))
        layer.putalpha(ImageChops.multiply(layer.getchannel('A'),opaque))
        img=Image.alpha_composite(img,layer);img.putalpha(alpha)
    return img

def main():
    entries={}
    for p in ('mythicCatalogArtTestData.ts','literalFamilyArtTestData.ts'):
        source=Path('src/experimental/waveX2/'+p).read_text()
        for id,b in re.findall(r'"(r:[^"]+)":\s*(\{[^}]+\})',source):
            d=json.loads(b)
            if d['family'] in FAMILIES:entries[id]=(FAMILIES[d['family']],d['path'])
    # Mythic base headwear currently lives in separate real headwear mapping.
    entries['r:wristband:mythic:steady']=('solar','/assets/career-art/headwear-test/r-wristband-mythic-steady.webp')
    entries['r:wristband:mythic:flex']=('emerald','/assets/career-art/headwear-test/r-wristband-mythic-flex.webp')
    assert len(entries)==36
    prior=json.loads(DATA.read_text());assert all(k not in prior or prior[k].get('family')==v[0] for k,v in entries.items())
    result={}; boards=Path('/tmp/upper-level-boards');boards.mkdir(exist_ok=True)
    for id,(family,path) in entries.items():
        src=ROOT/path.lstrip('/');base=Image.open(src).convert('RGBA');assert base.size==(256,256)
        slot=id.split(':')[1];item={'base':path,'sha256':sha(src),'family':family,'levels':{}}
        previous=base
        for l in range(2,6):
            im=render(base,family,slot,l);assert im.getchannel('A').tobytes()==base.getchannel('A').tobytes()
            assert ImageChops.difference(im.convert('RGB'),previous.convert('RGB')).getbbox(),(id,l)
            dst=OUT/f'{family}-{slot}-l{l}.webp';assert not dst.exists() or dst.is_file()
            im.save(dst,format='WEBP',quality=97,alpha_quality=100,method=6,exact=True)
            actual=Image.open(dst).convert('RGBA');assert actual.getchannel('A').tobytes()==base.getchannel('A').tobytes(),id
            item['levels'][str(l)]={'path':'/'+str(dst.relative_to(ROOT)),'sha256':sha(dst)}
            previous=im
        result[id]=item
    DATA.write_text(json.dumps({**prior,**result},indent=2)+'\n')
    slots=['racket','shoes','jersey','shorts','overgrip','wristband']
    for family in FAMILIES.values():
        board=Image.new('RGB',(560,650),'#13272c');draw=ImageDraw.Draw(board)
        for j,slot in enumerate(slots):
            id,item=next((k,v) for k,v in result.items() if v['family']==family and k.split(':')[1]==slot)
            draw.text((4,j*105+4),slot,fill='white')
            for l in range(1,6):
                p=item['base'] if l==1 else item['levels'][str(l)]['path']
                im=Image.open(ROOT/p.lstrip('/')).convert('RGBA');im.thumbnail((96,96));x=55+(l-1)*100;y=j*105+8
                board.paste(im,(x,y),im);draw.text((x+3,y+2),str(l),fill='#ffdb99')
        board.save(boards/f'{family}.png')
    print('36 exact models, 144 new WebP, 6 boards; encoded exact alpha.')
if __name__=='__main__':main()

"""Author four reviewed L1 families into exact standalone I–V card variants.
Requires existing Pillow. Every derived pixel is clipped to original alpha; no
resizing L1, source overwrite, external SVG request or independent generation.
Previous Street/Iron registry entries and files are preserved byte-for-byte.
Run at repository root: python3 scripts/qa/level-art-family-breadth.py
Default WebP quality97 with exact alpha, visually sampled vs lossless.
Optional --lossless reconstructs the retained reference variants.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops
import hashlib, json, math, sys
R=Path('public/assets/career-art')
OUT=R/'level-art-test'
DATA=Path('src/experimental/waveX2/gearLevelArtTestData.json')
SLOTS=['racket','shoes','jersey','shorts','overgrip','wristband']
# Exact existing model/source references; headwear uses actual current headwear
# art, not retained mechanical wristband art.
families={
 'metro':('rare',['drive','sprint','motion','flex','firm','steady'],[
 'rarity-gear/rare/racket-drive.webp','lower-catalog-test/r-shoes-rare-sprint.webp','lower-catalog-test/r-jersey-rare-motion.webp','lower-catalog-test/r-shorts-rare-flex.webp','lower-catalog-test/r-overgrip-rare-firm.webp','headwear-test/r-wristband-rare-steady.webp']),
 'protector':('epic',['precision','stability','focus','balance','touch','swift'],[
 'rarity-gear/epic/racket-precision.webp','lower-catalog-test/r-shoes-epic-stability.webp','lower-catalog-test/r-jersey-epic-focus.webp','lower-catalog-test/r-shorts-epic-balance.webp','lower-catalog-test/r-overgrip-epic-touch.webp','headwear-test/r-wristband-epic-swift.webp']),
 'glacier':('mythic',['precision','stability','focus','balance','touch','swift'],[
 'mythic-racket-test/prism.png','mythic-catalog-test/r-shoes-mythic-stability.webp','mythic-catalog-test/r-jersey-mythic-focus.webp','mythic-catalog-test/r-shorts-mythic-balance.webp','mythic-catalog-test/r-overgrip-mythic-touch.webp','headwear-test/r-wristband-mythic-swift.webp']),
 'pizza-maestro':('legendary',['allround','tempo','versatile','stride','hybrid','flex'],[
 'pizza-family-test/racket-pizza-peel.png','pizza-family-test/shoes-clog.png','pizza-family-test/jersey-chef-jacket.png','pizza-family-test/shorts-apron.png','pizza-family-test/overgrip-cloth.png','pizza-family-test/headwear-toque.png'])
}
# Slot-by-slot registered 256px art composition. Each tuple is one cumulative
# stage: II anchoring detail; III construction/technical material;
# IV edge/binding; V model-specific signature. Geometry is local to source.
# P translucent material polygon; L stitched/bound edge; H mesh hexes;
# D stitch seam (dashed); M engraved small mark.
def L(points,width=5,color=0):return ('line',points,width,color)
def P(points,color=1,alpha=130):return ('poly',points,alpha,color)
def D(points,width=3,color=2):return ('dash',points,width,color)
def H(x,y,nx,ny,r=8,color=1):return ('hex',(x,y,nx,ny,r),2,color)
def M(x,y,kind,color=3,size=12):return ('mark',(x,y,kind,size),3,color)
REC={
'metro':{
 'racket':[[L([(85,136),(179,91),(195,92)],6)], [P([(88,121),(151,68),(183,77),(105,136)],1,165),L([(92,125),(176,69)],4,0)], [L([(94,104),(120,73),(153,62),(185,73),(204,110)],3,2),D([(41,204),(70,218)],4,2)], [M(176,106,'chevron',3,15),L([(101,144),(133,126)],5,3)]],
 'shoes':[[L([(49,145),(87,128),(114,145)],6)], [P([(40,137),(76,123),(110,143),(95,162),(65,150)],1,160),L([(39,172),(102,181),(169,189),(215,179)],5,0)], [D([(100,114),(136,137),(161,161)],4,2),L([(38,175),(91,192),(203,197)],3,2)], [M(174,166,'chevron',3,17),L([(155,183),(196,182)],5,3)]],
 'jersey':[[L([(136,79),(182,49),(196,72)],6)], [P([(115,101),(173,80),(183,124),(126,153)],1,150),L([(116,153),(183,124)],5,0)], [L([(65,47),(79,67),(53,101)],4,2),D([(70,214),(94,228),(162,228),(185,215)],4,2)], [M(155,118,'chevron',3,16),L([(156,162),(186,147)],4,3)]],
 'shorts':[[L([(155,166),(208,128),(216,146)],6)], [P([(151,171),(205,135),(219,179),(180,215)],1,160),L([(158,173),(211,141)],5,0)], [D([(45,82),(58,176),(71,219)],4,2),L([(144,219),(170,222),(211,202)],3,2)], [M(184,178,'chevron',3,15),L([(177,201),(203,184)],4,3)]],
 'overgrip':[[L([(32,140),(56,153),(67,149)],5)], [P([(44,145),(112,158),(147,151),(128,176),(75,174)],1,150),L([(35,161),(111,178),(170,161)],5,0)], [D([(28,121),(78,145),(139,144),(206,122)],4,2),D([(161,197),(212,167)],3,2)], [M(178,173,'chevron',3,13),L([(188,190),(213,177)],4,3)]],
 'wristband':[[L([(55,86),(88,80),(100,103)],6)], [P([(42,90),(85,78),(112,92),(102,124),(54,121)],1,155),L([(43,123),(104,135)],5,0)], [D([(37,77),(100,66),(173,88),(224,123)],3,2),L([(57,145),(119,141),(178,162)],3,2)], [M(84,109,'chevron',3,15),L([(141,105),(168,115)],5,3)]],
},
'protector':{
 'racket':[[L([(93,109),(113,74),(158,54),(188,77)],6)], [H(118,96,3,3,11),L([(81,139),(86,101),(113,68)],7,1)], [L([(97,145),(114,159),(154,165),(195,132)],4,2),D([(40,206),(63,218)],4,2)], [M(165,92,'shield',3,15),L([(115,151),(147,150)],5,3)]],
 'shoes':[[L([(55,151),(100,132),(137,151)],6)], [H(91,139,3,2,10),P([(154,146),(195,140),(216,155),(206,175),(156,170)],1,125)], [L([(44,174),(89,186),(163,196),(218,179)],5,2),D([(100,116),(143,139)],4,2)], [M(183,157,'shield',3,15),L([(170,185),(203,179)],5,3)]],
 'jersey':[[L([(65,75),(87,57),(106,78)],6),L([(153,77),(174,57),(196,78)],6)], [H(70,100,2,4,9),H(186,100,2,4,9),P([(89,150),(111,125),(145,125),(167,150),(152,180),(104,180)],1,100)], [D([(77,182),(82,226),(173,226),(178,182)],4,2),L([(93,44),(128,62),(161,44)],4,2)], [M(128,117,'shield',3,17),L([(105,193),(151,193)],4,3)]],
 'shorts':[[L([(47,99),(68,115),(72,151)],6),L([(183,151),(187,115),(209,99)],6)], [H(54,147,2,4,9),H(186,147,2,4,9),P([(40,175),(75,181),(87,216),(53,222)],1,140)], [D([(44,57),(100,62),(156,62),(211,57)],4,2),L([(40,223),(105,234),(151,234),(216,223)],4,2)], [M(65,183,'shield',3,14),L([(166,204),(190,198)],5,3)]],
 'overgrip':[[L([(29,134),(80,151),(152,147),(218,121)],5)], [H(72,137,5,2,10),P([(161,166),(215,142),(224,164),(176,193)],1,100)], [D([(33,158),(85,178),(146,177),(202,153)],4,2),L([(174,192),(210,168)],4,2)], [M(180,166,'shield',3,13),L([(63,178),(107,181)],4,3)]],
 'wristband':[[L([(52,105),(99,78),(148,94)],6)], [H(133,103,4,2,8),P([(55,118),(113,98),(132,120),(100,145),(48,145)],1,100)], [L([(38,149),(94,168),(152,159),(194,142)],4,2),D([(110,81),(163,91),(220,122)],3,2)], [M(174,113,'shield',3,13),L([(61,145),(97,155)],5,3)]],
},
'glacier':{
 'racket':[[L([(100,109),(133,73),(181,85)],5)], [P([(107,114),(141,72),(162,107),(144,136)],1,120),P([(155,111),(187,80),(211,118),(189,145)],0,130)], [L([(86,130),(94,89),(118,60),(162,52),(197,75),(215,115),(195,151)],5,2),D([(42,200),(64,212)],4,2)], [M(168,111,'crystal',3,19),L([(123,152),(150,144)],5,3)]],
 'shoes':[[L([(53,143),(91,120),(113,148)],5)], [P([(52,145),(92,123),(113,147),(86,169)],1,130),P([(135,152),(177,146),(204,167),(165,179)],0,135)], [L([(41,169),(95,189),(181,195),(222,177)],5,2),D([(89,106),(130,135),(161,152)],4,2)], [M(179,165,'crystal',3,16),L([(155,186),(197,183)],5,3)]],
 'jersey':[[L([(81,87),(105,111),(128,93),(151,111),(176,87)],5)], [P([(87,104),(107,78),(129,107),(114,147),(91,131)],1,125),P([(149,82),(171,105),(162,136),(143,148),(128,108)],0,125)], [L([(69,63),(94,73),(105,98)],4,2),L([(187,63),(162,73),(151,98)],4,2),D([(80,216),(128,229),(176,216)],4,2)], [M(128,165,'crystal',3,18),L([(116,185),(140,185)],4,3)]],
 'shorts':[[L([(51,101),(77,140),(51,177)],5),L([(205,101),(179,140),(205,177)],5)], [P([(43,137),(77,140),(92,181),(65,220),(43,193)],1,125),P([(213,137),(179,140),(164,181),(191,220),(213,193)],0,125)], [L([(39,222),(85,231),(110,217)],5,2),L([(217,222),(171,231),(146,217)],5,2),D([(53,57),(205,57)],4,2)], [M(183,184,'crystal',3,16),L([(65,208),(78,192)],5,3)]],
 'overgrip':[[L([(42,133),(75,152),(107,143),(137,157)],5)], [P([(42,137),(77,121),(112,142),(82,164)],1,135),P([(140,147),(177,127),(212,145),(181,171)],0,125)], [L([(28,127),(87,147),(162,143),(216,121)],4,2),D([(152,195),(210,164)],4,2)], [M(182,165,'crystal',3,14),L([(79,173),(110,166)],5,3)]],
 'wristband':[[L([(54,110),(99,90),(132,107)],5)], [P([(66,111),(99,86),(132,106),(111,139)],1,125),P([(137,101),(171,90),(196,119),(162,138)],0,135)], [L([(40,143),(104,165),(159,149),(204,129)],4,2),D([(101,75),(171,89),(222,119)],3,2)], [M(135,123,'crystal',3,15),L([(72,151),(107,159)],5,3)]],
},
'pizza-maestro':{
 'racket':[[D([(96,132),(117,108),(144,91),(173,73)],4)], [L([(81,138),(90,107),(126,79),(158,56),(184,59),(208,80)],7,1),P([(106,130),(160,87),(189,90),(154,123),(123,149)],0,65)], [L([(91,151),(124,159),(161,140),(201,106)],4,2),D([(48,187),(73,209)],4,2)], [M(159,108,'wheat',3,18),L([(116,142),(143,126)],4,3)]],
 'shoes':[[D([(54,138),(100,126),(141,146)],4)], [P([(43,143),(77,119),(115,132),(99,159),(66,161)],1,120),L([(52,169),(103,186),(172,188),(211,171)],6,1)], [L([(40,174),(92,193),(180,197),(219,182)],4,2),D([(111,143),(155,151),(189,160)],3,2)], [M(174,162,'wheat',3,15),L([(158,182),(199,179)],4,3)]],
 'jersey':[[D([(78,69),(89,99),(73,125)],4),D([(178,69),(167,99),(183,125)],4)], [P([(90,143),(112,143),(112,182),(91,182)],1,100),P([(145,144),(169,143),(166,182),(145,182)],1,100),L([(76,191),(85,222),(171,222),(180,191)],5,1)], [D([(96,69),(105,216)],4,2),D([(159,69),(151,216)],4,2),L([(64,123),(80,130)],4,2),L([(176,130),(192,123)],4,2)], [M(154,93,'wheat',3,15),L([(89,215),(119,223),(151,219)],4,3)]],
 'shorts':[[D([(63,103),(86,113),(86,141),(64,137)],4)], [P([(64,119),(95,119),(96,158),(65,158)],1,90),L([(58,170),(105,180),(153,180),(199,170)],6,1)], [D([(61,64),(116,66),(167,63),(197,64)],4,2),L([(54,172),(109,185),(151,185),(203,172)],4,2)], [M(128,136,'wheat',3,18),L([(88,159),(167,159)],4,3)]],
 'overgrip':[[D([(36,139),(82,157),(132,155),(217,120)],4)], [P([(39,145),(83,160),(131,159),(153,150),(143,174),(79,174),(45,159)],1,90),L([(37,157),(86,182),(160,175),(220,146)],5,1)], [D([(31,123),(87,145),(152,139),(217,114)],4,2),D([(165,177),(220,146)],4,2)], [M(179,164,'wheat',3,13),L([(158,176),(199,158)],4,3)]],
 'wristband':[[D([(72,132),(128,122),(187,133)],4)], [P([(74,132),(126,140),(188,132),(184,154),(78,154)],1,100),L([(73,156),(126,162),(187,151)],5,1)], [D([(72,156),(124,168),(188,157)],4,2),L([(80,176),(127,183),(183,174)],4,2)], [M(129,151,'wheat',3,17),L([(82,168),(175,169)],4,3)]],
 }
}
PALETTES={
 'metro':[(240,116,53),(29,78,129),(235,235,223),(249,180,91)],
 'protector':[(67,143,208),(72,104,151),(193,212,229),(126,186,237)],
 'glacier':[(125,156,221),(63,153,184),(220,249,255),(184,156,239)],
 'pizza-maestro':[(163,97,43),(177,114,62),(244,223,179),(196,119,57)],
}
S=3
def render(base,family,slot,level):
 img=base.copy()
 alpha=img.getchannel('A')
 for stage in REC[family][slot][:level-1]:
  lay=Image.new('RGBA',(256*S,256*S));d=ImageDraw.Draw(lay)
  def px(points):return [(round(x*S),round(y*S)) for x,y in points]
  def color(c,a=235):return (*PALETTES[family][c],a)
  def line(points,width,c,a=235):d.line(px(points),fill=color(c,a),width=round(width*S),joint='curve')
  for kind,args,w,c in stage:
   if kind=='line':line(args,w,c)
   elif kind=='poly':d.polygon(px(args),fill=color(c,w))
   elif kind=='dash':
    for (x,y),(xx,yy) in zip(args,args[1:]):
     dx,dy=xx-x,yy-y;length=math.hypot(dx,dy)
     if length==0:continue
     for t in range(0,round(length),8):
      q=min(t+5,length);line([(x+t/length*dx,y+t/length*dy),(x+q/length*dx,y+q/length*dy)],w,c)
   elif kind=='hex':
    x,y,nx,ny,r=args
    for i in range(nx):
     for j in range(ny):
      cx=x+i*r*1.6;cy=y+j*r*1.74+(i%2)*r*.87
      pts=[(cx+r*math.cos(k*math.pi/3),cy+r*math.sin(k*math.pi/3)) for k in range(6)]
      line(pts+[pts[0]],w,c,205)
   elif kind=='mark':
    x,y,name,size=args
    if name=='chevron':
     line([(x-size,y+size*.45),(x,y-size*.55),(x+size,y+size*.45)],4,c);line([(x-size*.68,y+size*.65),(x,y),(x+size*.68,y+size*.65)],3,c)
    elif name=='shield':
     points=[(x-size*.6,y-size*.65),(x+size*.6,y-size*.65),(x+size*.5,y+size*.2),(x,y+size*.75),(x-size*.5,y+size*.2)]
     d.polygon(px(points),fill=color(1,200));line(points+[points[0]],3,c);line([(x-size*.25,y),(x,y+size*.25),(x+size*.3,y-size*.25)],3,c)
    elif name=='crystal':
     pts=[(x,y-size*.85),(x+size*.52,y),(x,y+size*.85),(x-size*.52,y)]
     d.polygon(px(pts),fill=color(1,165));line(pts+[pts[0]],3,c);line([(x,y-size*.85),(x,y+size*.85)],2,2)
    elif name=='serve':
     line([(x-size*.55,y+size*.6),(x-size*.55,y-size*.55),(x+size*.6,y-size*.55)],3,c)
     line([(x-size*.12,y+size*.15),(x+size*.48,y+size*.15)],3,c)
    elif name=='rally':
     line([(x-size*.6,y),(x-size*.15,y+size*.45),(x+size*.65,y-size*.4)],3,c)
     line([(x-size*.35,y-size*.45),(x+size*.15,y-size*.45)],3,c)
    elif name=='harbor':
     d.ellipse([*px([(x-size*.18,y-size*.7)])[0],*px([(x+size*.18,y-size*.32)])[0]],outline=color(c),width=3*S)
     line([(x,y-size*.32),(x,y+size*.55)],3,c)
     line([(x-size*.55,y-size*.06),(x+size*.55,y-size*.06)],3,c)
     line([(x-size*.55,y+size*.25),(x-size*.28,y+size*.55),(x+size*.28,y+size*.55),(x+size*.55,y+size*.25)],3,c)
    elif name=='dune':
     d.arc([*px([(x-size*.65,y-size*.5)])[0],*px([(x+size*.65,y+size*.55)])[0]],180,360,fill=color(c),width=3*S)
     line([(x-size*.7,y+size*.08),(x+size*.7,y+size*.08)],3,c)
     line([(x-size*.5,y+size*.40),(x,y+size*.28),(x+size*.5,y+size*.40)],3,c)
    elif name=='vortex':
     line([(x-size*.6,y+size*.5),(x+size*.18,y-size*.65),(x+size*.55,y-size*.4),(x-size*.2,y+size*.65)],4,c)
    elif name=='pulse':
     line([(x-size*.8,y+.2*size),(x-size*.4,y+.2*size),(x-size*.16,y-.62*size),(x+size*.15,y+.55*size),(x+size*.39,y-.08*size),(x+size*.8,y-.08*size)],3,c)
    else: # engraved wheat sprig
     line([(x,y+size*.65),(x,y-size*.65)],3,c)
     for t in [-.45,-.1,.25]:
      line([(x,y+size*t),(x-size*.43,y+size*(t-.32))],3,c)
      line([(x,y+size*t),(x+size*.43,y+size*(t-.32))],3,c)
  lay=lay.resize((256,256),Image.Resampling.LANCZOS)
  lay.putalpha(ImageChops.multiply(lay.getchannel('A'),alpha))
  img=Image.alpha_composite(img,lay);img.putalpha(alpha)
 return img
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 entries=json.loads(DATA.read_text())
 old={k:v for k,v in entries.items() if k.split(':')[2] in ['common','ultra']}
 assert len(old)==12
 for family,(rarity,roles,paths) in families.items():
  for slot,role,relative in zip(SLOTS,roles,paths):
   id=f'r:{slot}:{rarity}:{role}';src=R/relative;base=Image.open(src).convert('RGBA')
   assert base.size==(256,256),id
   item={'base':'/assets/career-art/'+relative,'sha256':sha(src),'family':family,'levels':{}}
   previous=base
   for level in range(2,6):
    derived=render(base,family,slot,level)
    assert derived.getchannel('A').tobytes()==base.getchannel('A').tobytes(),id
    diff=ImageChops.difference(derived.convert('RGB'),previous.convert('RGB'))
    assert diff.getbbox(),(id,level)
    file=OUT/f'{family}-{slot}-l{level}.webp'
    derived.save(file,format='WEBP',lossless='--lossless' in sys.argv,quality=97,alpha_quality=100,method=6,exact=True)
    assert Image.open(file).convert('RGBA').getchannel('A').tobytes()==base.getchannel('A').tobytes(),(id,level,'encoded alpha')
    item['levels'][str(level)]={'path':'/assets/career-art/level-art-test/'+file.name,'sha256':sha(file)}
    previous=derived
   entries[id]=item
 assert all(entries[k]==v for k,v in old.items())
 DATA.write_text(json.dumps(entries,indent=2)+'\n')
 print('24 exact models, 96 new standalone card variants; old 12 unchanged.')
if __name__=='__main__':main()

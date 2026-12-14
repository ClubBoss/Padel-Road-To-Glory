"""Original shelf drawings. No traced reference pixels, no external assets."""
from pathlib import Path
from PIL import Image, ImageDraw
out=Path(__file__).resolve().parents[2]/'public/assets/grand-art'
out.mkdir(parents=True,exist_ok=True)
palettes=[('#334552','#72826a','#a8ad77'),('#233746','#487f97','#8ecbd3'),('#40333e','#875341','#e4a579'),('#433a2e','#a48b53','#e8d5a0')]
grades=['common','rare','epic','legendary']
for tier,(shade,body,light) in enumerate(palettes,1):
 for n,grade in enumerate(grades[:3 if tier<3 else 4]):
  for slot in ('shorts','shoes'):
   im=Image.new('RGBA',(48,48));d=ImageDraw.Draw(im)
   ink='#17252c'
   if slot=='shoes':
    def shoe(x,y,front):
     def p(c,*a):d.polygon([(x+i,y+j) for i,j in zip(a[::2],a[1::2])],fill=c)
     p(ink,0,2,7,0,13,3,15,7,23,10,31,11,34,14,34,18,29,20,1,20,0,16)
     p(shade,2,3,7,2,12,5,15,9,22,12,31,12,33,15,30,16,2,16)
     p(body,2,4,7,3,10,5,13,10,20,14,29,14,31,15,5,15)
     p(light,10,6,12,6,15,10,19,11,21,13,18,13,14,11)
     p('#c6c5ac',2,16,31,16,32,17,29,18,2,18)
     for j in range(n+1):
      d.line((x+7+j*3,y+11,x+8+j*3,y+9),fill=light)
     if tier==2: p(light,3,4,7,3,8,5,5,9,3,9)
     if tier==3: p(light,16,12,19,11,24,13,29,13,29,14,20,14)
     if tier==4: p(light,2,10,5,9,8,10,12,13,8,14,2,14)
     if n>=2: p(light,23,12,28,12,30,14,25,14)
     if front:d.line((x+23,y+15,x+29,y+15),fill=light)
    shoe(4,7,False);shoe(10,20,True)
   else:
    d.polygon([(10,7),(38,7),(43,38),(27,41),(24,28),(21,41),(5,38)],fill=ink)
    d.polygon([(11,10),(37,10),(41,36),(29,39),(25,26),(23,26),(19,39),(7,36)],fill=shade)
    d.polygon([(12,11),(36,11),(38,34),(30,36),(25,23),(23,23),(18,36),(10,34)],fill=body)
    d.rectangle((11,9,37,12),fill=light)
    d.line((23,12,22,17),fill=ink);d.line((25,12,26,16),fill=ink)
    d.line((33,15,31,20,33,24),fill=shade)
    d.line((14,16,16,20,14,24),fill=shade)
    for j in range(n+1):
     d.line((10+j,28,11+j,34),fill=light)
     d.line((36-j,28,37-j,34),fill=light)
    if tier==2:d.polygon([(30,15),(36,15),(37,20),(30,22)],fill=shade)
    if tier==3:d.line((13,12,15,18,14,21,16,25),fill=light,width=2)
    if tier==4:
     d.line((11,34,18,34,20,32),fill=light)
     d.line((28,32,31,34,37,34),fill=light)
    if n>=2:d.rectangle((31,24,35,26),fill=light)
   im.resize((96,96),Image.Resampling.NEAREST).save(out/f'{tier}-{slot}-{grade}.webp',lossless=True,method=6)

"""Reproduce the 26 exact registered DiscoMan limb coverage masks.
Run from repo root with Pillow. Exact connected source components selected individually
against original core atlas pose grids, with measured cuff cuts. Output is run-length source-coordinate
data; neither original images nor existing equipment masks are modified.
"""
from PIL import Image, ImageDraw
from pathlib import Path
import hashlib, json, sys
base=Path('src/assets/integrated-match')
manifest=json.loads((base/'prebaked/manifest.json').read_text())
core=Image.open(base/'prebaked/core.webp').convert('RGBA')
wear=Image.open(base/'worn-equipment/alex-masks.webp').convert('RGBA')
wm=json.loads((base/'worn-equipment/manifest.json').read_text())
# Explicit exact connected-component witness sizes from the source image,
# individually inspected against the original pose grid. Upper/L (lower).
# Hand/face/hair/sock components never selected. Two physically connected
# hand+arm components use an additional measured wrist cut plane.
P={
0:([314,409],[919,687]), 1:([287,281],[510,476]), 2:([319,268],[522,478]),
3:([211,119],[479,387]), 4:([302,224],[925]), 5:([291,216],[831]),
6:([293,214],[518,431]), 7:([352,238],[595,473]), 8:([320,179],[585,496]),
9:([110],[886]), 10:([293,247],[606,459]), 11:([336],[330,283]),
12:([203,163],[386,285]), 13:([131,126],[310,301]), 14:([218,205],[512,431]),
15:([376,199],[543,447]), 16:([386,265],[442,423]), 17:([354,233],[649,441]),
18:([285,268],[466,427]), 19:([301,209],[525,436]), 20:([419,205],[619,513]),
21:([188,165],[355,278]), 22:([185,178],[279,268]), 23:([209,108],[520]),
24:([255,150],[325,230]), 25:([374,351],[543,494]),
}
def warm(r,g,b,alpha):
 return alpha>=120 and r>=40 and r>=g+7 and r>=b+9 and g>=b-1
def components(s):
 w,h=s.size;p=s.load()
 remaining={(x,y) for y in range(h) for x in range(w) if warm(*p[x,y])}
 result={}
 while remaining:
  xy=remaining.pop();stack=[xy];part=[xy]
  while stack:
   x,y=stack.pop()
   for dx,dy in ((0,1),(0,-1),(1,0),(-1,0)):
    q=(x+dx,y+dy)
    if q in remaining:
     remaining.remove(q);stack.append(q);part.append(q)
  if len(part)>20:
   result.setdefault(len(part),[]).append(part)
 return result
def wrist_cut(n,size,x,y,w,h):
 # Exact actual wrist cut for connected hand/arm components only.
 if n==0 and size==409:return y<h*.527
 if n==20 and size==419:return x>w*.130
 if n==25 and size==351:return x<w*.848
 return True
def runs(points):
 out=[]
 for q in points:
  if out and out[-2]+out[-1]==q:out[-1]+=1
  else:out.extend([q,1])
 return out
out={}
board=Image.new('RGB',(7*168,4*216),(21,37,45));draw=ImageDraw.Draw(board)
for n,(upper_ids,lower_ids) in P.items():
 id=f's{n}';f=manifest['frames'][id];w,h=f['tw'],f['th'];s=core.crop((f['x'],f['y'],f['x']+w,f['y']+h));x,y,_,_=wm['frames'][id]['maskRect'];old=wear.crop((x,y,x+w,y+h))
 upper=[];lower=[];pixels=s.load();m=old.load();preview=s.copy();parts=components(s)
 hx=f['handX']*w/f['width'];hy=f['handY']*h/f['height'];handR=max(3, w*.048)
 for ids,target,upper_slot in [(upper_ids,upper,True),(lower_ids,lower,False)]:
  for size in ids:
   selected=[v for v in parts[size] if upper_slot or min(y for x,y in v)>h*.5]
   assert len(selected)==1,(n,size)
   for x,y in selected[0]:
    r,g,b,alpha=pixels[x,y];mr,mg,mb,ma=m[x,y]
    if ma==255 and (mr==255 or mg==255 or mb==255):continue
    if ((x-hx)**2+(y-hy)**2)**.5<handR:continue
    if upper_slot and not wrist_cut(n,size,x,y,w,h):continue
    # Front ready pose has its left hand touching the outer thigh in source.
    if n==0 and not upper_slot and size==919 and y<h*.62 and x<w*.20:continue
    target.append(y*w+x)
    l=round(.299*r+.587*g+.114*b);preview.putpixel((x,y),(min(255,l+45),min(255,l+58),min(255,l+67),alpha))
 upper.sort();lower.sort()
 assert upper and lower,id
 out[id]={'w':w,'h':h,'upper':runs(upper),'lower':runs(lower)}
 x=(n%7)*168;y=(n//7)*216
 p=preview.resize((round(w*.95),round(h*.95)),Image.Resampling.NEAREST)
 board.paste(p,(x+4,y+18),p);draw.text((x+4,y+2),f'{id}  U{len(upper)} / L{len(lower)}',fill='white')
target=Path('src/experimental/integratedMatch/discomanFabricMasks.json')
target.write_text(json.dumps(out,separators=(',',':'))+'\n')
print('26 exact masks',hashlib.sha256(target.read_bytes()).hexdigest(),target.stat().st_size)
if len(sys.argv)>1:board.save(sys.argv[1])

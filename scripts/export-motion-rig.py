"""Export authored PR62 texture articulation. Python/Pillow; no runtime dependency."""
from pathlib import Path
import json, math, hashlib
from PIL import Image, ImageDraw, ImageChops
ROOT=Path(__file__).resolve().parents[1]
source=ROOT/'docs/evidence/bplus-motion-rig/source/smash-rig.json'
rig=json.loads(source.read_text())
ref=rig['reference']
keys=rig['keyframes']
base=Image.open(ROOT/'public/assets/art-quality/athlete-atlas.png').convert('RGBA')
n=25
times=[i*.22/6 if i<=6 else .22+(i-6)*.78/18 for i in range(n)]
def interp(t):
    for i in range(len(keys)-1):
        if keys[i]['t']<=t<=keys[i+1]['t']+1e-8:
            a,b=keys[i],keys[i+1];u=(t-a['t'])/(b['t']-a['t'])
            return {k:[a.get(k,v)[j]*(1-u)+b.get(k,v)[j]*u for j in (0,1)] for k,v in ref.items()}
    return {k:keys[-1].get(k,v) for k,v in ref.items()}
def part_transform(im,part,pts):
    a,b=ref[part['a']],ref[part['b']];p,q=pts[part['a']],pts[part['b']]
    dx,dy=b[0]-a[0],b[1]-a[1];ex,ey=q[0]-p[0],q[1]-p[1]
    angle=math.atan2(ey,ex)-math.atan2(dy,dx)
    scale=max(.78,min(1.20,math.hypot(ex,ey)/max(1,math.hypot(dx,dy))))
    if part['id']=='racket':scale=1
    c,s=math.cos(angle)/scale,math.sin(angle)/scale
    mask=Image.new('L',(128,128));ImageDraw.Draw(mask).polygon(part['polygon'],fill=255)
    # One ownership mask for the racket prevents duplicated racket/head pixels
    # across independently transformed parts. The hand remains in the forearm.
    if part['id']!='racket':
        racket_mask=Image.new('L',(128,128))
        ImageDraw.Draw(racket_mask).polygon(next(x['polygon'] for x in rig['parts'] if x['id']=='racket'),fill=255)
        mask=ImageChops.subtract(mask,racket_mask)
    crop=im.copy();crop.putalpha(ImageChops.multiply(im.getchannel('A'),mask))
    return crop.transform((128,128),Image.Transform.AFFINE,(c,s,a[0]-c*p[0]-s*p[1],-s,c,a[1]+s*p[0]-c*p[1]),resample=Image.Resampling.BICUBIC)
frames=Image.new('RGBA',(128*n,128*10))
for row in range(10):
    im=base.crop((7*128,row*128,8*128,(row+1)*128))
    for i,t in enumerate(times):
        if i==6: out=im.copy()
        else:
            out=Image.new('RGBA',(128,128));pts=interp(t)
            for part in rig['parts']:out.alpha_composite(part_transform(im,part,pts))
        frames.paste(out,(i*128,row*128))
dest=ROOT/'public/assets/motion-rig/smash-atlas.png';frames.save(dest,optimize=True)
# Contact sheet, exact contact frame #6.
preview=Image.new('RGB',(128*5,128*2),'#456473')
for j,i in enumerate([0,2,4,6,8,10,13,16,20,24]):
    f=frames.crop((i*128,0,(i+1)*128,128));preview.paste(f,(j%5*128,j//5*128),f)
preview.save(ROOT/'docs/evidence/bplus-motion-rig/source/contact-sheet.png')
meta={'sourceSha256':hashlib.sha256(base.tobytes()).hexdigest(),'frames':n,'frameTimes':times,'contactFrame':6,'footAnchor':rig['feetAnchor'],'atlasSha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'provenance':'PR62 original Alex raster, newly authored 2D cutout rig and keyframes; contact is exact PR62 cell.'}
(ROOT/'docs/evidence/bplus-motion-rig/source/export.json').write_text(json.dumps(meta,indent=2)+'\n')
print(meta)

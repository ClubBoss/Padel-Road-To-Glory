"""Validate existing atlas and real browser capture samples; no fixture generation."""
import json,math
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
d=root/'docs/evidence/bplus-motion-rig'
atlas=Image.open(root/'public/assets/motion-rig/smash-atlas.png')
src=Image.open(root/'public/assets/art-quality/athlete-atlas.png')
contact_equal=[atlas.crop((6*128,i*128,7*128,(i+1)*128)).tobytes()==src.crop((7*128,i*128,8*128,(i+1)*128)).tobytes() for i in range(10)]
assert all(contact_equal)
mask=atlas.crop((6*128,4*128,7*128,5*128)).getchannel('A')
xy=[(x/2-32,y/2-59) for y in range(128) for x in range(128) if mask.getpixel((x,y))>127]
out=[]
for name in ['runtime/393-1x-samples.json','runtime/393-4x-samples.json','runtime/far/393-1x-samples.json']:
    samples=json.loads((d/name).read_text())
    hit=[(s,r) for s in samples for r in s['rigs'] if r['stage']=='strike' and r['frame']==6 and r['screen'] and r['ballScreen']]
    if not hit:
        out.append({'case':name,'limit':'No sampled contact frame'})
        continue
    s,r=min(hit,key=lambda x:abs(x[0]['phase']-.22))
    a,b,c,e,tx,ty=r['screen'];bx,by=r['ballScreen']
    dist=min(math.hypot(a*x+c*y+tx-bx,b*x+e*y+ty-by) for x,y in xy)
    plant=[r['screen'][4:6] for s in samples for r in s['rigs'] if r['stage']=='strike' and .22<=s['phase']<=.46 and r['screen']]
    drift=max((math.dist(x,plant[0]) for x in plant),default=0) if plant else None
    out.append({'case':name,'samplePhase':s['phase'],'frame':r['frame'],'racketMaskDistanceScreenPx':dist,'rootDriftScreenPx':drift,'plantSamples':len(plant),'actor':r['actor']})
coverage={}
for row in range(10):
    counts=[sum(1 for x in atlas.crop((i*128,row*128,(i+1)*128,(row+1)*128)).getchannel('A').getdata() if x>127) for i in range(25)]
    coverage[str(row)]={'min':min(counts),'max':max(counts),'contact':counts[6]}
result={'contactIdenticalToPR62AllTenLayers':contact_equal,'coverage':coverage,'runtime':out,'limit':'Nearest registered racket-mask pixel proxy, not physical ball/racket collision or proof of foot planting. Source joint trajectories hand-authored; foot lock and occlusion not proven.'}
(d/'source/contact-and-layer-proof.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))

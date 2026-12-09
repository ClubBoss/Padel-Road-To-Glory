"""Convert Blender beauty and ID renders to the existing PR63 25x10 atlas contract.
Input is build-blender-motion-pilot.py output. All frames use ONE fixed projection.
"""
import json, math, hashlib, os
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
src=Path(os.environ.get('PADEL_BLENDER_OUT',str(ROOT/'docs/evidence/bplus-blender-motion/source')))
out=ROOT/'docs/evidence/bplus-blender-motion/source'
out.mkdir(parents=True,exist_ok=True)
m=json.loads((src/'projection.json').read_text())
contact=m['frames'][6]
fx=(contact['footL'][0]+contact['footR'][0])/2
fy=(contact['footL'][1]+contact['footR'][1])/2
rx,ry=contact['racket']
# one fixed uniform scale, stable floor anchor; no per-frame resizing or root shifts.
scale=80/(fy-ry)
tx=64-fx*scale
ty=118-fy*scale
def registered(im,method):
 return im.transform((128,128),Image.Transform.AFFINE,(1/scale,0,-tx/scale,0,1/scale,-ty/scale),resample=method)
atlas=Image.new('RGBA',(3200,1280))
rows=['base','jersey','shorts','shoes','racket','overgrip','wristband','hair','skin','cap']
palette=np.array([[255,0,0],[0,255,0],[0,0,255],[255,255,0],[255,0,255],[0,255,255],[137,137,137],[255,255,255]],dtype=np.float32)
counts={x:[] for x in rows}
for i in range(25):
 beauty=registered(Image.open(src/f'beauty-{i+1:02}.png').convert('RGBA'),Image.Resampling.BICUBIC)
 ids=registered(Image.open(src/f'mask-{i+1:02}.png').convert('RGBA'),Image.Resampling.NEAREST)
 a=np.array(beauty);b=np.array(ids)
 # keep actual original 3D lighting and preserve alpha. Pixel-scale palette quantization
 # gives a consistent raster texture without introducing artificial VFX.
 a[:,:,:3]=(np.round(a[:,:,:3].astype(np.float32)/9)*9).clip(0,255).astype(np.uint8)
 beauty=Image.fromarray(a,'RGBA')
 atlas.paste(beauty,(i*128,0));counts['base'].append(int(np.sum(a[:,:,3]>127)))
 d=((b[:,:,:3,None].astype(np.float32)-palette.T[None,None,:,:])**2).sum(axis=2)
 index=d.argmin(axis=2)
 luma=np.asarray(beauty.convert('L')).copy()
 for k in range(8):
  mask=(index==k)&(b[:,:,3]>127)&(a[:,:,3]>0)
  # preserve original shading in monochrome overlay
  layer=np.zeros((128,128,4),dtype=np.uint8)
  layer[:,:,:3]=luma[:,:,None]
  layer[:,:,3]=np.where(mask,a[:,:,3],0)
  counts[rows[k+1]].append(int(np.sum(layer[:,:,3]>127)))
  atlas.paste(Image.fromarray(layer,'RGBA'),(i*128,(k+1)*128))
 counts['cap'].append(0)
dest=ROOT/'public/assets/motion-rig/blender-smash-atlas.png';atlas.save(dest,optimize=True)
sheet=Image.new('RGB',(640,256),'#456473')
d=ImageDraw.Draw(sheet)
for j,i in enumerate([0,2,4,6,8,10,13,16,20,24]):
 f=atlas.crop((i*128,0,(i+1)*128,128));sheet.paste(f,(j%5*128,j//5*128),f);d.text((j%5*128+3,j//5*128+3),str(i),fill='white')
sheet.save(out/'blender-contact-sheet.png')
report={'sourceResolution':192,'logicalFrame':64,'rawFrame':128,'frameCount':25,'rowCount':10,'frameTimes':[x['t'] for x in m['frames']],
 'fixedProjection':{'scale':scale,'translate':[tx,ty],'feetAnchor':[64,118],'contactRacketProjected':[rx*scale+tx,ry*scale+ty],'target':[94,38]},
 'counts':{k:{'min':min(x),'max':max(x),'contact':x[6]} for k,x in counts.items()},
 'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'knownLimit':'cap row absent; existing cap identities are not reproduced by this original model'}
(out/'export.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))

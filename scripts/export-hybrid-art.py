"""Deterministic source-derived asset export. Input: verified original AI Studio zip."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from scipy.ndimage import label,find_objects,binary_fill_holes,map_coordinates
import hashlib,zipfile,io,json,sys
root=Path(__file__).resolve().parents[1];out=root/'public/assets/hybrid-art';e=root/'docs/evidence/bplus-hybrid-art'
z=Path(sys.argv[1]);assert hashlib.sha256(z.read_bytes()).hexdigest()=='3b18d1aab43a68d75bf43d0720cad4901161eadf736a3ac4c0d10888dd23383f'
out.mkdir(parents=True,exist_ok=True);e.mkdir(parents=True,exist_ok=True)
zipf=zipfile.ZipFile(z);sources={}
for n in zipf.namelist():
 if n.startswith('src/assets/images/') and n.endswith('.jpg'):
  raw=zipf.read(n);sources[n.split('/')[-1]]=(raw,np.asarray(Image.open(io.BytesIO(raw)).convert('RGB')))
def get(prefix):
 return next((n,a) for n,(raw,a) in sources.items() if n.startswith(prefix))
# x,y: unique connected component start, socket in normalized tight component bounds.
# Manual right-hand observations. Excluded shots are exported only to diagnostic board.
spec={
'alex-rear':('alex_rear',364,[
 ('ready',92,14,.72,.46),('runA',416,14,.78,.43),('runB',731,17,.85,.47),('forehand',63,390,.94,.30),('backhand-uncertain',550,393,.92,.22),('overhead-left-uncertain',1026,60,.08,.35)]),
'alex-front':('alex_front',358,[
 ('ready',72,26,.13,.59),('runA',396,26,.19,.49),('runB',734,26,.20,.49),('forehand',388,410,.86,.40),('backhand',737,410,.10,.25),('overhead-uncertain',63,410,.06,.48),('celebrate',1108,393,.18,.05),('raised-fist',1090,23,.17,.05)]),
'mateo-rear':('mateo',341,[
 ('ready',126,29,.88,.56),('runA',436,29,.94,.41),('runB',694,29,.94,.43),('forehand',109,404,.94,.41),('backhand',571,405,.29,.40),('overhead',1058,232,.91,.04)]),
'mia-front':('rivals',350,[
 ('ready',98,28,.07,.59),('runA',419,28,.24,.48),('forehand',740,28,.94,.40)]),
'leo-front':('rivals',350,[
 ('ready',89,406,.10,.59),('runA',419,410,.17,.49),('forehand',745,410,.94,.39),('backhand',1049,38,.06,.22),('overhead-left-uncertain',1087,389,.06,.25)])
}
def components(a):
 r,g,b=a.astype(int).transpose(2,0,1)
 mag=(np.minimum(r,b)-g>36)&(r>110)&(b>110)
 L,n=label(~mag);s=find_objects(L);counts=np.bincount(L.ravel())
 return [(i+1,(v[1].start,v[0].start,v[1].stop,v[0].stop)) for i,v in enumerate(s) if counts[i+1]>1500],L
def sprite(a,L,k,box):
 x1,y1,x2,y2=box;rgb=a[y1:y2,x1:x2].copy();mask=L[y1:y2,x1:x2]==k
 # Preserve original opaque colors; no global hue key applied to foreground. Remove disconnected JPEG noise.
 # Keep actual holes (legs and racket throat), do not fill silhouette holes.
 rgb[~mask]=0
 return Image.fromarray(np.dstack([rgb,mask.astype('uint8')*255]),'RGBA')
reg={};diagnostics=[];runtime={}
allowed={'alex-rear':{'ready','runA','runB','forehand'},'alex-front':{'ready','runA','runB','forehand','backhand','celebrate'},'mateo-rear':{'ready','runA','runB','forehand','backhand'},'mia-front':{'ready','runA','forehand'},'leo-front':{'ready','runA','forehand','backhand'}}
for actor,(prefix,baseheight,poses) in spec.items():
 n,a=get(prefix);comps,L=components(a)
 for pose,x,y,hx,hy in poses:
  k,box=next((i,b) for i,b in comps if b[:2]==(x,y));im=sprite(a,L,k,box)
  ar=np.asarray(im);w,h=im.size;foot=np.where(ar[max(0,h-round(h*.045)):, :,3]>0)[1];fx=float(np.mean(foot));fy=h-1
  hand=(round(hx*w),round(hy*h));handOpaque=bool(ar[min(h-1,hand[1]),min(w-1,hand[0]),3])
  # Same authored scale for every frame of one set; 3x logical output, no per-frame fitting.
  factor=156/baseheight;sz=(round(w*factor),round(h*factor));scaled=im.resize(sz,Image.Resampling.LANCZOS)
  nm=actor+'-'+pose;meta={'source':n,'crop':box,'sourceSize':[w,h],'footSource':[fx,fy],'handSource':hand,'socketOpaque':handOpaque,'logicalWidth':w*52/baseheight,'logicalHeight':h*52/baseheight,'foot':[fx*52/baseheight,fy*52/baseheight],'hand':[hand[0]*52/baseheight,hand[1]*52/baseheight],'runtime':pose in allowed[actor] and handOpaque}
  if meta['runtime']:
   path=out/(nm+'.png');scaled.save(path,optimize=True);meta['sha256']=hashlib.sha256(path.read_bytes()).hexdigest();meta['bytes']=path.stat().st_size
   runtime[nm]={k:meta[k] for k in ['logicalWidth','logicalHeight','foot','hand']}
  reg[nm]=meta;diagnostics.append((nm,scaled,meta))
# Racket: upright independent crops, preserve actual source graphics. Neutral starter derivative uses
# only chromatic rim pixels (teal -> slate), no assertion of exact archive model for starter.
n,a=get('padel_rackets');comps,L=components(a)
for key,xy in [('northglass',(30,22)),('backyard',(36,472))]:
 k,box=next((i,b) for i,b in comps if b[:2]==xy);im=sprite(a,L,k,box);w,h=im.size
 for model in [key]+(['starter'] if key=='northglass' else []):
  copy=im.copy()
  if model=='starter':
   arr=np.asarray(copy).copy();r,g,b=arr[:,:,:3].astype(int).transpose(2,0,1);m=(g>r+12)&(b>r+8)&(arr[:,:,3]>0);v=(.299*r+.587*g+.114*b)/119
   for j,c in enumerate([103,119,128]):arr[:,:,j][m]=np.clip(v[m]*c,0,255).astype('uint8')
   copy=Image.fromarray(arr)
  # Physical source measured grip center approximately 47% width, 87% height, face center 50%, 26%.
  path=out/('racket-'+model+'.png');copy.resize((round(w*84/h),84),Image.Resampling.LANCZOS).save(path,optimize=True)
  reg['racket-'+model]={'source':n,'crop':box,'logicalWidth':w*22/h,'logicalHeight':22,'grip':[w*22/h*.47,22*.87],'face':[w*22/h*.50,22*.26],'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
# Court rectification: pixel anchors manually measured on the actual 896x1200 JPEG.
n,a=get('indoor');targetY=np.array([0,48,86,126,174,185,239,288,312,330],float)
srcY=np.array([0,378,472,542,694,749,926,1058,1152,1200],float)
left=np.array([82,82,82,71,56,56,41,28,28,28],float)
sl=np.array([220,208,220,198,148,140,82,41,41,41],float)
sr=np.array([676,688,676,698,748,756,814,855,855,855],float)
Y,X=np.indices((660,600),dtype=float);y=Y/2;x=X/2
v=np.interp(y,targetY,srcY);tl=np.interp(y,targetY,left);tr=300-tl
l=np.interp(y,targetY,sl);r=np.interp(y,targetY,sr)
u=np.where(x<tl,x/tl*l,np.where(x>tr,r+(x-tr)/tl*(895-r),l+(x-tl)/(tr-tl)*(r-l)))
warped=np.stack([map_coordinates(a[:,:,i],[np.clip(v,0,1199),np.clip(u,0,895)],order=1,mode='nearest') for i in range(3)],axis=-1).astype('uint8')
cp=out/'municipal-court.webp';Image.fromarray(warped).save(cp,'WEBP',quality=94,method=6)
reg['court']={'source':n,'targetY':targetY.tolist(),'sourceY':srcY.tolist(),'targetLeft':left.tolist(),'sourceLeft':sl.tolist(),'sourceRight':sr.tolist(),'bytes':cp.stat().st_size,'sha256':hashlib.sha256(cp.read_bytes()).hexdigest()}
# diagnostic board: actual export previews, feet and socket markers.
board=Image.new('RGB',(7*220,4*245),'#20242c');d=ImageDraw.Draw(board)
for i,(nm,im,m) in enumerate(diagnostics):
 x=(i%7)*220;y=(i//7)*245;im.thumbnail((210,205));xx=x+(220-im.width)//2;yy=y+28;board.paste(im,(xx,yy),im)
 d.text((x+3,y+2),nm,fill='white');d.text((x+3,y+14),'runtime' if m['runtime'] else 'diagnostic only',fill='#82d9b4' if m['runtime'] else '#efb35e')
 for key,color in [('foot','#8de8b1'),('hand','#f4be62')]:
  px=xx+m[key][0]/m['logicalWidth']*im.width;py=yy+m[key][1]/m['logicalHeight']*im.height;d.ellipse((px-3,py-3,px+3,py+3),fill=color)
board.save(e/'source-registration.jpg',quality=96)
(e/'asset-register.json').write_text(json.dumps({'sourceZipSha256':hashlib.sha256(z.read_bytes()).hexdigest(),'masters':{n:{'sha256':hashlib.sha256(raw).hexdigest(),'size':list(a.shape[:2][::-1])} for n,(raw,a) in sources.items()},'assets':reg},indent=2)+'\n')
(root/'src/experimental/w19/visual/hybridArtData.ts').write_text('// Generated by scripts/export-hybrid-art.py; source registration in asset-register.json.\nexport const hybridFrames = '+json.dumps(runtime,separators=(',',':'))+' as const;\nexport const hybridRackets = '+json.dumps({k.removeprefix('racket-'):{x:v for x,v in reg[k].items() if x in ['logicalWidth','logicalHeight','grip','face']} for k in reg if k.startswith('racket-')},separators=(',',':'))+' as const;\n')
print('runtime frames',len(runtime),'bytes',sum(f.stat().st_size for f in out.iterdir()))
print('excluded sockets',[(k,v['socketOpaque']) for k,v in reg.items() if 'runtime' in v and not v['runtime']])

from PIL import Image,ImageDraw
from scipy.ndimage import label,binary_closing,binary_fill_holes,map_coordinates
import numpy as np
from pathlib import Path
import sys,json
# Manually annotated source cell regions. Source pixels are 362x362; output is 128x128 (64 logical pixels).
# Each row: shirt bbox, shorts bbox, shoes y, racket head polygon bbox, grip polygon bbox, hair bbox, wrist polygon, foot x, flip, contact height.
# Foot anchor chosen within actual stance; contact anchor calibrated against existing trace projection.
P=[
 ('ready',(122,75,243,176),(109,156,236,222),280,(226,102,292,170),(204,159,240,189),(177,25,248,82),[(207,172),(215,166),(224,177),(217,182)],183,False),
 ('rear',(122,77,247,174),(119,163,260,229),277,None,None,(145,25,214,82),None,187,False),
 ('step',(115,77,227,175),(111,156,209,230),270,(218,117,287,177),(191,161,237,194),(175,24,246,79),[(195,179),(201,171),(211,178),(205,186)],167,False),
 ('reset',(100,70,222,177),(117,163,236,227),281,(82,205,139,276),(85,188,118,225),(137,12,205,71),[(87,189),(96,188),(101,198),(91,201)],176,False),
 ('serve',(124,59,249,172),(118,154,218,221),280,(38,177,91,236),(65,149,91,190),(188,36,262,99),[(72,145),(80,145),(85,155),(77,160)],170,True),
 ('volley',(101,96,199,192),(92,176,194,243),282,(265,68,329,130),(246,122,281,148),(150,41,216,103),[(246,136),(257,132),(262,142),(252,148)],165,False),
 ('lob',(122,94,202,195),(121,184,215,245),284,(232,13,291,75),(219,68,256,100),(109,41,170,99),[(221,92),(228,85),(237,94),(229,101)],162,False),
 ('overhead',(117,87,234,185),(133,177,249,246),280,(110,0,166,51),(91,43,128,77),(136,48,194,101),[(89,65),(97,59),(104,70),(95,77)],210,True),
 ('glass',(95,125,203,218),(90,184,171,245),287,(250,253,317,310),(221,239,265,277),(186,105,249,166),[(218,249),(225,244),(235,254),(227,261)],132,False),
 ('swing',(109,80,196,193),(107,176,229,238),280,(260,49,329,112),(237,101,278,129),(122,25,185,83),[(239,109),(249,103),(257,112),(247,118)],172,False),
 ('idle',(104,68,210,174),(126,161,212,224),282,(110,205,160,266),(110,192,136,227),(135,7,197,63),[(105,184),(115,183),(120,194),(109,198)],161,False),
 ('celebrate',(118,92,239,186),(137,175,250,242),280,(71,0,130,56),(63,49,106,85),(136,46,199,107),[(65,65),(74,59),(82,70),(72,77)],182,False),
]
# Logical contact targets: renderer has one existing feet anchor and six shot heights.
CONTACT={'serve':(15,-14),'volley':(15,-27),'lob':(15,-37),'overhead':(15,-40),'glass':(15,-16),'swing':(15,-30)}
LAYERS=['base','jersey','shorts','shoes','racket','overgrip','wristband','hair','skin','cap']
source=Image.open(sys.argv[1]).convert('RGBA'); out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
W=128;S=.31;ANCHOR=(64,118) # 2x raster; logical foot y=59, x=32
atlas=Image.new('RGBA',(W*len(P),W*len(LAYERS)));details=[]
for idx,(name,jb,sb,sy,rb,gb,hb,wr,fx,flip) in enumerate(P):
 r,c=divmod(idx,4); a=np.array(source.crop((c*362,r*362,(c+1)*362,(r+1)*362)))
 R,G,B=a[:,:,:3].astype(float).transpose(2,0,1);good=(a[:,:,3]>145)&~((R>180)&(R>G*1.8)&(R>B*1.7))&~((R>200)&(G>180)&(B<90))
 l,n=label(good);cnt=np.bincount(l.ravel());cnt[0]=0;good=l==cnt.argmax();Y,X=np.indices(good.shape); fy=int(np.where(good)[0].max())
 def box(b):
  if b is None:return np.zeros_like(good)
  x1,y1,x2,y2=b;return (X>=x1)&(X<=x2)&(Y>=y1)&(Y<=y2)&good
 skin=((R-G)>36)&((G-B)>17)&(R>90)&(R>1.17*G)&(R<2.3*G)&good
 # Jersey beige/teal and shadow clusters only, not skin. Dark shorts/racket are disjoint by spatial hand labels.
 shirt=box(jb)&~skin&(R+G+B>95)
 # Dark fabric shading and edges remain contiguous; avoid a stippled recolor mask.
 shirt=binary_closing(shirt,iterations=2)&good&~skin
 filled=binary_fill_holes(shirt); holes=filled&~shirt; hlabels,hn=label(holes)
 hc=np.bincount(hlabels.ravel());hc[0]=999999;shirt=shirt|((hc[hlabels]<90)&good)
 short=box(sb)&~skin&(B>=R*.70)&(R+G+B<450)&~shirt
 short=binary_closing(short,iterations=1)&good&~shirt&~skin
 shoe=(Y>=sy)&good&~skin
 racket=box(rb)&~skin&(R+G+B<475)&~shirt&~short
 grip=box(gb)&~skin&(R+G+B<480)&~racket&~shirt&~short
 hair=box(hb)&~skin&(R+G+B<370)
 # Preserve original color, remove fringe. Lightness mask preserves texture while tinting.
 base=a.copy();base[:,:,3]=np.where(good,255,0);base[~good,:3]=0
 # Fit shot contact to racket head: slight uniform-ish vertical calibration while preserving ground anchor.
 cx=(rb[0]+rb[2])/2 if rb else fx;cy=(rb[1]+rb[3])/2 if rb else fy
 scale_x=S;scale_y=S
 if name in CONTACT:
  tx,ty=CONTACT[name];dx=(cx-fx)*(-1 if flip else 1);dy=fy-cy
  # Preserve physical proportions; constrain vertical calibration and use actual stance anchor.
  scale_y=np.clip((-2*ty)/max(1,dy),.29,.33)
  if dx>0:scale_x=np.clip(2*tx/dx,.29,.33)
 def transform(img):
  # Original cell to output frame, independently calibrate shot vertical span; no engine coordinates change.
  sx=-scale_x if flip else scale_x
  inv=(1/sx,0,fx-ANCHOR[0]/sx,0,1/scale_y,fy-ANCHOR[1]/scale_y)
  outim=img.transform((W,W),Image.Transform.AFFINE,inv,Image.Resampling.BICUBIC)
  if name in ('glass','volley','swing','lob','overhead'):
   # Register the distal arm/racket only; leave the stance and central body fixed.
   yy,xx=np.indices((W,W),dtype=float)
   if name=='glass':
    ux=np.clip((xx-ANCHOR[0]-6)/28,0,1);uy=np.clip((yy-ANCHOR[1]+46)/30,0,1);dy,dx=9,6
   else:
    ux=np.clip((xx-ANCHOR[0]-5)/16,0,1);uy=np.clip((ANCHOR[1]-yy-25)/25,0,1);dy,dx={'volley':(-11,0),'swing':(-12,0),'lob':(-10,0),'overhead':(-11,0)}[name]
   weight=ux*ux*(3-2*ux)*uy*uy*(3-2*uy)
   arr=np.asarray(outim).astype(float)
   warped=np.stack([map_coordinates(arr[:,:,k],[yy+dy*weight,xx+dx*weight],order=1,mode='constant',cval=0) for k in range(4)],axis=2)
   outim=Image.fromarray(np.clip(warped,0,255).astype(np.uint8))
  ar=np.array(outim);ar[:,:,3]=np.where(ar[:,:,3]>100,255,0);ar[ar[:,:,3]==0,:3]=0
  return Image.fromarray(ar)
 atlas.paste(transform(Image.fromarray(base)),(idx*W,0))
 lum=np.clip((R*.30+G*.59+B*.11)/255,0,1)
 for li,m in enumerate([shirt,short,shoe,racket,grip,None,hair,skin,None],1):
  if m is None:continue
  vals=lum[m]
  lo,hi=(np.percentile(vals,[7,95]) if len(vals)>10 else (.15,.85)); light=np.clip(.38+.62*(lum-lo)/max(.1,hi-lo),.26,1.)
  layer=np.zeros_like(a);layer[:,:,:3]=(light[:,:,None]*255).astype(np.uint8);layer[:,:,3]=np.where(m,255,0)
  atlas.paste(transform(Image.fromarray(layer)),(idx*W,li*W))
 # Explicit raster wrist band and cap, independent of base. No wristband if not equipped.
 if wr:
  band=Image.new('RGBA',(362,362));d=ImageDraw.Draw(band);d.polygon(wr,fill=(213,213,213,255));d.line([wr[0],wr[1]],fill=(247,247,247,255),width=3)
  atlas.paste(transform(band),(idx*W,6*W))
 x1,y1,x2,y2=hb;cap=Image.new('RGBA',(362,362));d=ImageDraw.Draw(cap)
 # Cap shape follows head silhouette, brim to the front; rear pose no forward brim.
 d.polygon([(x1+3,y1+23),(x1+9,y1+7),(x1+24,y1),(x2-9,y1+4),(x2-2,y1+17),(x2-1,y1+25),(x1+4,y1+28)],fill=(173,173,173,255))
 if name!='rear':d.polygon([(x1+22,y1+23),(x2+8,y1+19),(x2+14,y1+24),(x2+6,y1+29),(x1+25,y1+30)],fill=(211,211,211,255))
 d.line([(x1+11,y1+9),(x1+24,y1+4),(x2-11,y1+8)],fill=(233,233,233,255),width=3)
 atlas.paste(transform(cap),(idx*W,9*W))
 details.append({'pose':name,'index':idx,'sourceFeet':[fx,fy],'flipSource':flip,'scale':[float(scale_x),float(scale_y)],'preWarpRacketCenterLogical':[round((cx-fx)*(-1 if flip else 1)*scale_x/2,1),round((cy-fy)*scale_y/2,1)] if rb else None,'targetContact':CONTACT.get(name),'sourceMaskPixels':{k:int(np.count_nonzero(m)) for k,m in zip(['jersey','shorts','shoes','racket','overgrip','hair','skin'],[shirt,short,shoe,racket,grip,hair,skin])}})
atlas.save(out/'athlete-atlas.png',optimize=True)
(out/'athlete-atlas.json').write_text(json.dumps({'framePx':W,'logicalFrame':64,'foot':[32,59],'layers':LAYERS,'poses':details},indent=2)+'\n')
# Mobile-size visual preview on muted court. Compare original base and independent layered colors.
prev=Image.new('RGB',(6*128,4*132),'#284c54');d=ImageDraw.Draw(prev)
def tinted(crop,color):
 ar=np.array(crop); v=ar[:,:,0:1]/255; ar[:,:,:3]=(v*np.array(color)).astype('uint8');return Image.fromarray(ar)
for i,pose in enumerate(P):
 for j in range(2):
  im=atlas.crop((i*W,0,(i+1)*W,W))
  if j:
   for k,col in [(1,(186,106,61)),(2,(71,139,115)),(3,(83,160,169)),(4,(187,154,65)),(5,(154,210,230)),(6,(169,119,52))]:im.alpha_composite(tinted(atlas.crop((i*W,k*W,(i+1)*W,(k+1)*W)),col))
  x=(i%6)*128;y=(i//6)*264+j*132;prev.paste(im,(x,y),im);d.text((x+3,y+4),pose[0]+(' kit' if j else ''),fill='white')
prev.save(out/'preview.png')

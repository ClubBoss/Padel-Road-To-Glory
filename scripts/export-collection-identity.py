"""Source-verified optical variants; only selected 30 degree variants shipped."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageOps
import hashlib,json
root=Path(__file__).resolve().parents[1]; e=root/'docs/evidence/bplus-collection-identity'; p=root/'public/assets/premium-equipment'
models=[
('1:racket:common','backyard-rally-racket',root/'docs/evidence/bplus-premium-racket/source/Padel_Backyard_Rally_Racket_Master_1254.png',1109685,'b4be236c136c3f51900a53a94204fa282b3d060bc19ee813f6ca044f5c8fe3d4'),
('1:racket:epic','backyard-pro-racket',e/'source/Padel_Backyard_Pro_Racket_Master_1254.png',1180315,'acee2cbaf71932a1ec026457e944ed839d9ac2273c305192d4d2c41a35b8baad'),
('2:racket:common','northglass-rally-racket',e/'source/Padel_Northglass_Rally_Racket_Master_1254.png',1031412,'a74246a909925db251a4ae2d27be507aa0350dacfb286a133f233157cbccfc41')]
sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
reg={};variants={}
def bbox(im,t):return im.getchannel('A').point(lambda x:255 if x>=t else 0).getbbox()
for id,slug,path,size,h in models:
 assert path.stat().st_size==size and sha(path)==h
 im=Image.open(path);assert im.size==(1254,1254) and im.mode=='RGBA'
 # trim only near-transparent fringe, preserving all alpha>=8; keep one-pixel safety margin.
 b=bbox(im,8);b=(max(0,b[0]-1),max(0,b[1]-1),min(im.width,b[2]+1),min(im.height,b[3]+1))
 trimmed=im.crop(b)
 reg[id]={'source':str(path.relative_to(root)),'bytes':size,'sha256':h,'trim':list(b),'variants':[]}
 for angle in [0,30,45]:
  # counterclockwise diagonal; premultiplied-alpha interpolation inside Pillow RGBA.
  rotated=trimmed.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
  box=bbox(rotated,8);box=(max(0,box[0]-1),max(0,box[1]-1),min(rotated.width,box[2]+1),min(rotated.height,box[3]+1));rotated=rotated.crop(box)
  for n in [256,512]:
   k=round(n*.9);ratio=k/max(rotated.size);w,h2=map(lambda v:round(v*ratio),rotated.size)
   canvas=Image.new('RGBA',(n,n));canvas.paste(rotated.resize((w,h2),Image.Resampling.LANCZOS),((n-w)//2,(n-h2)//2))
   f=(p if angle==30 else e/'optical')/f'{slug}-a{angle}-{n}.png';f.parent.mkdir(exist_ok=True);canvas.save(f,optimize=True)
   a=canvas.getchannel('A');assert a.getextrema()[0]==0 and a.getbbox()[0]>0 and a.getbbox()[2]<n and a.getbbox()[1]>0 and a.getbbox()[3]<n
   reg[id]['variants'].append({'angle':angle,'size':n,'bytes':f.stat().st_size,'sha256':sha(f),'path':str(f.relative_to(root)),'opaqueBBox':bbox(canvas,128),'alphaBBox':a.getbbox()})
   if n==256:variants[id,angle]=canvas
(e/'asset-register.json').write_text(json.dumps(reg,indent=2)+'\n')
board=Image.new('RGB',(960,780),'#171923');d=ImageDraw.Draw(board)
for i,(id,slug,*_) in enumerate(models):
 for j,angle in enumerate([0,30,45]):
  x=j*320;y=i*260;d.text((x+8,y+5),f'{slug} / {angle} deg',fill='white')
  im=variants[id,angle]
  for k,n in enumerate([42,62,72,88]):
   small=im.resize((n,n),Image.Resampling.LANCZOS);b=bbox(small,128);xx=x+8+k*73 if k<3 else x+220
   if k==3:xx=x+220
   board.paste(small,(xx,y+30),small);d.text((xx,y+124),str(n),fill='white')
   gray=ImageOps.grayscale(small).convert('RGBA');gray.putalpha(small.getchannel('A'));board.paste(gray,(xx,y+145),gray)
board.save(e/'optical-color-grayscale.jpg',quality=96)
print(json.dumps({k:[(v['angle'],v['size'],v['bytes'],v['opaqueBBox']) for v in x['variants']] for k,x in reg.items()}))

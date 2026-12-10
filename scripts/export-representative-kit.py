"""PR74 optical fit contract for three approved original masters, no rotation."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageOps
import hashlib,json
root=Path(__file__).resolve().parents[1]
e=root/'docs/evidence/bplus-representative-kit';p=root/'public/assets/premium-equipment';reg={}
models=[('jersey',1855168,'83f5e03044b0054410f43ab42ef82291d5a0b4e16daf2c8c17f63f491c58e712'),('overgrip',1309061,'d012b331209cbb9c298fa75bdae3cc7a32e15cfdfeb70da7251cc98c214265c6'),('wristband',1684772,'6564a7930eeb6c11a05508fe9a8a292ffab426b19c1ac39c4e1487bbbd078199')]
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
for slot,size,h in models:
 f=e/'source'/f'Padel_Backyard_Rally_{slot.title()}_Master_1254.png';assert f.stat().st_size==size and sha(f)==h
 im=Image.open(f);assert im.size==(1254,1254) and im.mode=='RGBA'
 b=im.getchannel('A').point(lambda x:255 if x>=8 else 0).getbbox();b=(max(0,b[0]-1),max(0,b[1]-1),min(1254,b[2]+1),min(1254,b[3]+1));im=im.crop(b)
 data={'master':{'filename':f.name,'bytes':size,'sha256':h},'trim':b,'derivatives':[]}
 for n in [256,512]:
  k=round(n*.9);w,h2=map(lambda v:round(v*k/max(im.size)),im.size);q=Image.new('RGBA',(n,n));q.paste(im.resize((w,h2),Image.Resampling.LANCZOS),((n-w)//2,(n-h2)//2));a=q.getchannel('A');bb=a.getbbox();assert a.getextrema()[0]==0 and min(bb[:2])>0 and max(bb[2:])<n
  out=p/f'backyard-rally-{slot}-{n}.png';q.save(out,optimize=True)
  data['derivatives'].append({'filename':out.name,'size':[n,n],'bytes':out.stat().st_size,'sha256':sha(out),'alphaBBox':bb})
 reg[f'1:{slot}:common']=data
(e/'asset-register.json').write_text(json.dumps(reg,indent=2)+'\n')
board=Image.new('RGB',(540,650),'#171923');d=ImageDraw.Draw(board)
for i,(slot,*_) in enumerate(models):
 im=Image.open(p/f'backyard-rally-{slot}-256.png');y=i*215;d.text((10,y+5),slot,fill='white')
 for x,n in zip([12,120,245,390],[42,62,72,88]):
  small=im.resize((n,n),Image.Resampling.LANCZOS);board.paste(small,(x,y+25),small);gray=ImageOps.grayscale(small).convert('RGBA');gray.putalpha(small.getchannel('A'));board.paste(gray,(x,y+120),gray)
board.save(e/'mobile-scale-art.jpg',quality=96)

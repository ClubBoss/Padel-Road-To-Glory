"""Verified master -> alpha-preserving, optically padded PNG derivatives."""
from pathlib import Path
from PIL import Image, ImageDraw
import hashlib,json,sys
ROOT=Path(__file__).resolve().parents[1]
shoes='--shoes' in sys.argv
racket='--racket' in sys.argv
E=ROOT/('docs/evidence/bplus-shoes-art' if shoes else 'docs/evidence/bplus-premium-racket' if racket else 'docs/evidence/bplus-premium-equipment')
P=ROOT/'public/assets/premium-equipment'
M=E/'source'/('Padel_Backyard_Rally_Shoes_Master_1254.png' if shoes else 'Padel_Backyard_Rally_Racket_Master_1254.png' if racket else 'Padel_Backyard_Rally_Shorts_Master_1254.png')
slug='backyard-rally-shoes' if shoes else 'backyard-rally-racket' if racket else 'backyard-rally-shorts'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(M)==('6f58b64cf77102c100f1ad8f3252d090ecbecdcb54f1d9228933155be2057fef' if shoes else 'b4be236c136c3f51900a53a94204fa282b3d060bc19ee813f6ca044f5c8fe3d4' if racket else 'a34d987e68b12075c5bf2c9fad5f31305ecb7e4d216f53c1d723ad5d147efd90')
assert M.stat().st_size==(1590858 if shoes else 1109685 if racket else 1979017)
im=Image.open(M);assert im.size==(1254,1254) and im.mode=='RGBA'
def measure(i):
 a=i.getchannel('A')
 return {'size':list(i.size),'mode':i.mode,'alphaRange':list(a.getextrema()),'alphaZero':a.histogram()[0],'alphaBBox128':list(a.point(lambda x:255 if x>=128 else 0).getbbox()),'alphaBBox1':list(a.getbbox())}
data={'master':{**measure(im),'bytes':M.stat().st_size,'sha256':sha(M)},'derivatives':[],'method':'Whole square premultiplied-alpha Lanczos resize, centered on transparent square, 90% linear footprint; no crop, no color change, no generation. Pillow '+Image.__version__}
if shoes:
 b=im.getchannel('A').point(lambda x:255 if x>=8 else 0).getbbox()
 b=(max(0,b[0]-1),max(0,b[1]-1),min(im.width,b[2]+1),min(im.height,b[3]+1))
 im=im.crop(b);data['method']='Alpha>=8 trim with one pixel margin; 90% longest-side fit; alpha-preserving Lanczos; zero rotation';data['trim']=b
for n in [256,512]:
 side=round(n*.90);off=(n-side)//2
 canvas=Image.new('RGBA',(n,n),(0,0,0,0))
 if shoes:
  w,h=map(lambda v:round(v*side/max(im.size)),im.size);canvas.paste(im.resize((w,h),Image.Resampling.LANCZOS),((n-w)//2,(n-h)//2))
 else:canvas.paste(im.resize((side,side),Image.Resampling.LANCZOS),(off,off))
 f=P/f'{slug}-{n}.png';canvas.save(f,optimize=True)
 q=Image.open(f);a=q.getchannel('A');assert a.getextrema()[0]==0 and a.getbbox()[0]>0 and a.getbbox()[2]<n and a.getbbox()[3]<n
 data['derivatives'].append({**measure(q),'bytes':f.stat().st_size,'sha256':sha(f),'filename':f.name})
(E/'asset-register.json').write_text(json.dumps(data,indent=2)+'\n')
# Actual display size composites; preserve the same background as existing item portrait.
board=Image.new('RGB',(520,340),'#171923');d=ImageDraw.Draw(board)
for y,(label,src) in enumerate([('Master with same 90% footprint',im),('256px derivative',Image.open(P/f'{slug}-256.png')),('512px derivative',Image.open(P/f'{slug}-512.png'))]):
 d.text((8,y*110+3),label,fill='white')
 for x,n in zip([15,115,225,350],[42,62,72 if shoes else 82,88]):
  tile=Image.new('RGBA',(n,n),'#252c31')
  if y==0:
   k=round(n*.9);w,h=map(lambda v:round(v*k/max(src.size)),src.size);tile.alpha_composite(src.resize((w,h),Image.Resampling.LANCZOS),((n-w)//2,(n-h)//2))
  else:tile.alpha_composite(src.resize((n,n),Image.Resampling.LANCZOS))
  board.paste(tile.convert('RGB'),(x,y*110+20));d.text((x+n+4,y*110+22),str(n),fill='white')
board.save(E/'mobile-scale-art.png')
print(json.dumps(data))

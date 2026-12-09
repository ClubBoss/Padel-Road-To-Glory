"""Assemble observed VFX comparison evidence, never infer retention or preferences."""
from pathlib import Path
import json, hashlib, subprocess, os
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[1]
base=ROOT/'docs/evidence/bplus-formative-vfx'
runtime=base/'runtime'
comparison=base/'comparison';comparison.mkdir(exist_ok=True)
# Earlier A recording used an incorrect wall-clock offset for still selection and
# was superseded by the final CDA run. B primary and B talent were separate runs.
result_files=['result-BCD.json','result-B.json','result-CDA.json','result-H.json','result-C.json','result-D.json']
rows={}
for file in result_files:
 data=json.loads((runtime/file).read_text())
 assert data['base']=='6a569a8cc0203ca61145772da4f7f682a0f27dd5'
 assert not data['errors']
 for r in data['rows']:
  k=(r['mode'],r['case'])
  assert k not in rows,k
  rows[k]=r
primary=['normal','recovery-winner','talent']
modes=['A','B','C','D','H']
for case in primary:
 a=rows['A',case]
 for mode in modes:
  r=rows[mode,case]
  for k in ['fixtureSha','coverageHash','pointRange','width','speed','strokes','tally']:
   assert r[k]==a[k],(case,mode,k)
  assert r['ballError']<.15 and not r['overflow']
  assert all(i['frameTimeOffsetMs']<75 for i in r['images']),(mode,case,r['images'])
  assert len(r['images'])==len(a['images'])
 for mode in ['A','B']:
  assert rows[mode,case]['talentEvents']==[]
assert rows['C','talent']['talentEvents']==rows['D','talent']['talentEvents']==rows['H','talent']['talentEvents']==['14:4']
for k in ['fixtureSha','coverageHash','pointRange','width','speed','strokes','tally']:
 assert rows['C','normal-long'][k]==rows['H','normal-long'][k]
for mode in ['D','H']:
 r=rows[mode,'reduced'];assert r['effectFraction']==r['auraFraction']==r['maxVisible']==0
assert rows['H','accelerated']['coverageHash']==rows['H','recovery-winner']['coverageHash']
for mode in modes:
 assert all((runtime/(mode+'-'+c+'.mp4')).stat().st_size>0 for c in primary)
report={'control':'6a569a8cc0203ca61145772da4f7f682a0f27dd5','primaryCases':primary,'primaryActionsPerMode':sum(rows['A',c]['strokes'] for c in primary),
 'primaryUniquePoints':5,'modeSummary':{},'longComparison':{},'allSessions':list(rows.values()),
 'limits':'RAF samples represent phase visibility during strokes, not wall-time shares, human fatigue, retention or preference; desktop mobile viewport; independent captures, screenshots selected near same normalized phase, not frame-exact.'}
for mode in modes:
 rr=[rows[mode,c] for c in primary];n=sum(x['samples'] for x in rr)
 report['modeSummary'][mode]={'samples':n,'strokes':sum(x['strokes'] for x in rr),'durationMs':sum(x['durationMs'] for x in rr),
  'effectFraction':sum(x['samples']*x['effectFraction'] for x in rr)/n,
  'burstFraction':sum(x['samples']*x['burstFraction'] for x in rr)/n,
  'auraFraction':sum(x['samples']*x['auraFraction'] for x in rr)/n,
  'maxVisible':max(x['maxVisible'] for x in rr),'maxP95':max(x['dtP95'] for x in rr),'maxFrameMs':max(x['dtMax'] for x in rr),'maxBallError':max(x['ballError'] for x in rr)}
for mode in ['C','H']:
 report['longComparison'][mode]=rows[mode,'normal-long']
report['totalSamples']=sum(r['samples'] for r in rows.values());report['totalSessions']=len(rows)
(base/'summary.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='allSessions'},indent=2))
# Actual browser screenshots, not simulated art. Full viewport sheets retain UI/score.
fontpath='/System/Library/Fonts/Supplemental/Arial.ttf'
def font(n):
 return ImageFont.truetype(fontpath,n) if Path(fontpath).exists() else ImageFont.load_default()
labels={'A':'A - Authentic Sport','B':'B - Enhanced Sport','C':'C - Cinematic Sports RPG','D':'D - Extreme Spectacle','H':'H - Selective hybrid'}
for event in ['ordinary','deep-lob','glass','returned-smash','returned-tail','near-returned-smash','recovery','winning-smash','winning-tail','failed-pair-talent']:
 for choice,tag in [(list('ABCD'),'ABCD'),(['C','H'],'CH')]:
  W=393*len(choice); sheet=Image.new('RGB',(W,894),'#18232d');d=ImageDraw.Draw(sheet)
  for i,m in enumerate(choice):
   d.text((i*393+10,8),labels[m],font=font(16),fill='#ffffff')
   img=Image.open(runtime/(m+'-'+event+'.jpg')).convert('RGB');assert img.size==(393,852)
   sheet.paste(img,(i*393,32))
  d.text((8,880),'Actual browser capture - same trace / nearby normalized phase, independent recordings',font=font(10),fill='#c8d3db')
  sheet.save(comparison/(tag+'-'+event+'.jpg'),quality=92,optimize=True)
# Compact native-court crop overview for fast visual review. Crop positions taken from
# full runtime frames; full images remain available to verify all UI/score details.
events=[('ordinary',(20,230,373,618)),('returned-smash',(20,230,373,618)),('returned-tail',(20,230,373,618)),('winning-smash',(20,177,373,565)),('failed-pair-talent',(20,188,373,576))]
cw,ch=282,310
sheet=Image.new('RGB',(cw*len(events)+120,(ch+12)*len(modes)+44),'#18232d');d=ImageDraw.Draw(sheet)
for i,(ev,crop) in enumerate(events):
 d.text((120+i*cw+4,8),ev.replace('-',' '),font=font(16),fill='white')
for j,m in enumerate(modes):
 d.text((8,44+j*(ch+12)+10),m,font=font(26),fill='white')
 for i,(ev,crop) in enumerate(events):
  im=Image.open(runtime/(m+'-'+ev+'.jpg')).convert('RGB').crop(crop).resize((cw,ch),Image.Resampling.LANCZOS)
  sheet.paste(im,(120+i*cw,44+j*(ch+12)))
sheet.save(comparison/'overview-ABCDH.jpg',quality=92,optimize=True)
# Runtime montage at original mobile viewport sizes, aligned to capture start
# (not frame-exact), generated entirely from the recorded MP4s.
ffmpeg=os.environ.get('PADEL_FFMPEG','ffmpeg')
for case,choice,tag in [(c,list('ABCD'),'ABCD') for c in primary]+[(c,['C','H'],'CH') for c in ['normal-long','recovery-winner','talent']]:
 W=394*len(choice)
 strip=Image.new('RGB',(W,32),'#18232d');d=ImageDraw.Draw(strip)
 for i,m in enumerate(choice):d.text((i*394+9,6),labels[m],font=font(17),fill='white')
 label=comparison/(tag+'-label-strip.png');strip.save(label)
 args=[ffmpeg,'-hide_banner','-loglevel','error','-y']
 for m in choice:args+=['-i',str(runtime/(m+'-'+case+'.mp4'))]
 args+=['-i',str(label)]
 f=';'.join(f'[{i}:v]fps=30,setpts=PTS-STARTPTS,scale=394:852,setsar=1[v{i}]' for i in range(len(choice)))
 f+=';'+''.join(f'[v{i}]' for i in range(len(choice)))+f'hstack=inputs={len(choice)}:shortest=1,pad={W}:884:0:32:color=0x18232d[stack];[stack][{len(choice)}:v]overlay=0:0:repeatlast=1[out]'
 args+=['-filter_complex',f,'-map','[out]','-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p',str(comparison/(tag+'-'+case+'.mp4'))]
 subprocess.run(args,check=True)
 label.unlink()
print('COMPARISON_READY',len(rows),'sessions',report['totalSamples'],'samples')

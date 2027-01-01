"""Targeted material refinement for ten exact P1 models. No new source shape.
Output standalone TEST override WebPs and per-ID level fragment only.
All existing originals, accepted stages, alpha and registry bytes untouched.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageColor
import json,hashlib,math
import numpy as np
ROOT=Path('public')
REG=Path('src/experimental/waveX2/gearLevelArtTestData.json')
OUT=ROOT/'assets/career-art/level-art-quality-test'
FRAG=Path('src/experimental/waveX2/gearLevelUpperQualityData.json')
MODELS={
 'iron-boot':('r:shoes:ultra:sprint',1),
 'iron-cargo':('r:shorts:ultra:flex',1),
 'iron-wrap':('r:overgrip:ultra:firm',1),
 'table-shoe':('r:shoes:legendary:stability',3),
 'table-shirt':('r:jersey:legendary:focus',3),
 'chord-shoe':('r:shoes:ultra:tempo',2),
 'chord-shirt':('r:jersey:ultra:versatile',2),
 'chord-shorts':('r:shorts:ultra:stride',3),
 'chord-wrap':('r:overgrip:ultra:hybrid',2),
 'disco-glass':('r:racket:ultra:precision',2),
}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
S=3
def layer(im,ops,glass=False):
    src=im.copy();alpha=src.getchannel('A')
    # Geometry-aware material tint retains underlying texture and lighting.
    for op in ops:
        kind,points,col,w,a=op
        rgb=ImageColor.getrgb(col)
        lay=Image.new('RGBA',(256*S,256*S));draw=ImageDraw.Draw(lay)
        pts=[(round(x*S),round(y*S)) for x,y in points]
        if kind=='panel':
            draw.polygon(pts,fill=(255,255,255,255))
            mask=lay.getchannel('A').resize((256,256),Image.Resampling.LANCZOS)
            # retain base tonal variation in new material; no flat stamps
            arr=np.asarray(im.convert('RGB'),dtype=np.float32);lum=arr@np.array([.299,.587,.114])
            local=np.asarray(mask)>128;avg=float(lum[local].mean()) if local.any() else 100
            shade=np.clip((lum-avg)*.78,-90,90)
            colored=np.clip(np.array(rgb)[None,None,:]+shade[:,:,None],0,255).astype('uint8')
            material=Image.fromarray(colored,'RGB').convert('RGBA')
            material.putalpha(mask.point(lambda p:int(p*a/255)))
            lay=material
        else:
            if kind=='line':draw.line(pts,fill=(*rgb,a),width=round(w*S),joint='curve')
            elif kind=='dot':
                for x,y in pts:draw.ellipse((x-w*S,y-w*S,x+w*S,y+w*S),fill=(*rgb,a))
            elif kind=='dash':
                for (x,y),(u,v) in zip(points,points[1:]):
                    dist=math.hypot(u-x,v-y);n=max(1,int(dist/8))
                    for k in range(n):
                        q=[((x+(u-x)*t/n)*S,(y+(v-y)*t/n)*S) for t in (k,k+.52)]
                        draw.line(q,fill=(*rgb,a),width=round(w*S))
            lay=lay.resize((256,256),Image.Resampling.LANCZOS)
        # Draw only on actual source material, preserve exact transparency.
        # Glass edge retains original alpha; strong edge RGB can still read.
        mask=alpha.point(lambda p: min(255,p*2) if glass else max(0,min(255,(p-160)*255//95)))
        lay.putalpha(ImageChops.multiply(lay.getchannel('A'),mask))
        im=Image.alpha_composite(im,lay);im.putalpha(alpha)
    return im
def P(pts,c,a=210):return ('panel',pts,c,0,a)
def L(pts,c,w=5,a=235):return ('line',pts,c,w,a)
def D(pts,c,w=3,a=225):return ('dash',pts,c,w,a)
def B(pts,c,r=4,a=230):return ('dot',pts,c,r,a)
# Hand-authored construction paths match each specific L1 item. II–V layers
# build distinct materials, edging and a focused signature/capstone.
RECIPE={
'iron-boot':{
1:[P([(14,135),(31,97),(52,120),(60,151),(32,175)],'#494942'),P([(144,184),(181,159),(217,159),(240,180),(235,196),(165,209)],'#454647'),L([(27,170),(65,191),(129,208),(190,207),(231,193)],'#af8953',5),B([(79,80),(91,102),(110,121),(132,138)],'#d1a05a',3)],
2:[L([(22,143),(34,111),(53,129),(59,153),(34,177)],'#c69a54',5),L([(149,181),(181,160),(215,160),(235,177)],'#d5a56b',5)],
3:[P([(58,128),(96,108),(132,140),(167,164),(142,180),(104,173)],'#737268',185),L([(60,129),(96,108),(132,140)],'#d8b176',5),D([(64,139),(106,160),(140,177)],'#ebca89',3)],
4:[L([(17,180),(70,204),(137,220),(203,209),(240,192)],'#d9bb8b',6),L([(152,191),(194,176),(233,180)],'#c2b6a0',5)],
5:[P([(164,176),(183,167),(202,169),(201,182),(182,192),(164,190)],'#b99555',245),L([(164,176),(183,167),(202,169),(201,182),(182,192),(164,190),(164,176)],'#f0d39d',4),L([(173,179),(183,174),(192,179)],'#494942',4)]
},
'iron-cargo':{
1:[P([(28,101),(61,109),(70,166),(60,205),(29,198)],'#3a4039',185),P([(189,109),(228,102),(229,199),(198,207),(183,169)],'#3a4039',185),L([(31,34),(71,31),(112,35),(154,35),(224,30)],'#ad8c5c',4)],
2:[P([(31,124),(63,129),(68,158),(37,157)],'#887e5b',200),P([(193,129),(225,123),(221,157),(189,158)],'#887e5b',200),D([(33,163),(62,167),(64,191),(37,193)],'#d4b57b',4),D([(194,168),(222,162),(220,195),(195,192)],'#d4b57b',4)],
3:[P([(41,126),(56,128),(58,145),(41,145)],'#414745',245),P([(202,125),(218,123),(218,144),(202,146)],'#414745',245),L([(42,128),(55,130),(55,142),(42,141)],'#d8ae63',4),L([(203,128),(216,126),(216,141),(203,143)],'#d8ae63',4)],
4:[L([(30,214),(68,230),(106,227)],'#c7aa7c',5),L([(151,227),(198,231),(228,214)],'#c7aa7c',5)],
5:[L([(39,173),(49,164),(61,173),(49,183),(39,173)],'#f0d39d',5),L([(197,176),(209,166),(221,176),(209,186),(197,176)],'#f0d39d',5)]
},
'iron-wrap':{
1:[P([(16,102),(54,122),(118,135),(182,122),(230,96),(232,132),(181,163),(115,173),(57,160),(16,143)],'#414744',195),L([(19,120),(61,141),(124,151),(184,137),(226,114)],'#c49757',6)],
2:[L([(19,137),(61,157),(123,166),(185,152),(224,129)],'#dab677',5),P([(181,172),(222,143),(229,157),(195,189),(155,218),(146,204)],'#555a4c',175)],
3:[L([(17,108),(62,129),(121,139),(183,127),(228,102)],'#e3c192',5),D([(158,205),(192,179),(222,147)],'#ba965c',4)],
4:[L([(25,148),(68,166),(125,176),(184,161),(228,132)],'#e0bd77',7),L([(145,213),(180,184),(222,150)],'#a6aba0',4)],
5:[P([(156,202),(172,190),(184,200),(167,214)],'#ba9558',245),L([(156,202),(172,190),(184,200),(167,214),(156,202)],'#ffe0a1',4),L([(163,203),(172,197),(177,202)],'#454b49',3)]
},
'table-shoe':{
3:[P([(36,111),(54,97),(78,107),(104,128),(100,144),(59,137),(31,124)],'#473b3c',190),L([(36,111),(54,97),(78,107),(104,128)],'#f5dfb8',4),L([(31,124),(59,137),(100,144)],'#ac433b',5)],
4:[P([(158,158),(189,148),(214,153),(231,169),(202,180),(164,179)],'#b8483d',205),L([(158,158),(189,148),(214,153),(231,169)],'#e7c6a0',5),D([(38,139),(73,151),(101,154)],'#dca263',3)],
5:[L([(29,155),(78,180),(132,191),(204,185),(233,172)],'#c88345',5),L([(179,166),(187,158),(195,166),(202,158)],'#f7e2b8',5)]
},
'table-shirt':{
3:[P([(57,109),(80,139),(104,163),(102,218),(72,221),(62,171)],'#733337',180),P([(194,109),(172,139),(151,163),(153,218),(182,221),(193,171)],'#733337',180),L([(82,148),(103,167),(101,221)],'#f4dcae',4),L([(173,148),(151,167),(153,221)],'#f4dcae',4)],
4:[L([(59,132),(76,149),(82,217)],'#e5aa6a',5),L([(196,132),(179,149),(173,217)],'#e5aa6a',5),L([(79,224),(128,231),(179,224)],'#c85343',6)],
5:[P([(111,110),(127,101),(145,110),(143,130),(127,139),(111,130)],'#9b3c34',225),L([(114,112),(127,105),(141,112),(140,128),(127,135),(114,128),(114,112)],'#e8bb76',4),L([(118,121),(127,114),(136,121)],'#f6e0b5',3)]
},
'chord-shoe':{
2:[P([(27,99),(46,117),(79,144),(70,169),(27,145)],'#82513a',210),L([(24,101),(50,122),(80,145)],'#e0b07a',6)],
3:[P([(90,119),(117,103),(147,118),(176,143),(155,153),(118,141)],'#754735',220),L([(90,119),(117,103),(147,118),(176,143)],'#e2b57c',6),L([(90,134),(119,125),(155,147)],'#b48251',4)],
4:[L([(21,155),(67,179),(124,193),(189,190),(228,172)],'#e2bf8c',6),D([(31,143),(84,167),(140,181),(205,177)],'#f8db9e',4)],
5:[P([(111,120),(130,111),(145,128),(127,139)],'#c19b5d',248),L([(111,120),(130,111),(145,128),(127,139),(111,120)],'#f8dca0',4),L([(119,124),(130,118),(137,129)],'#6f4832',4)]
},
'chord-shirt':{
2:[P([(104,22),(129,32),(150,22),(157,52),(140,73),(128,53),(115,73),(97,52)],'#194d50',220),L([(104,27),(116,50),(128,60),(140,50),(150,27)],'#e4c78f',5),P([(29,108),(48,119),(62,113),(61,128),(45,137),(26,126)],'#23595a',220),P([(227,108),(209,119),(194,113),(195,128),(211,137),(230,126)],'#23595a',220)],
3:[P([(146,83),(173,83),(174,117),(148,119)],'#1b5151',225),L([(146,83),(173,83),(174,117),(148,119),(146,83)],'#dfc594',4),L([(145,92),(173,92)],'#ba8d58',5)],
4:[L([(57,227),(87,236),(128,237),(168,236),(199,227)],'#e1bf85',7),L([(28,125),(45,134),(61,128)],'#efca8a',5),L([(228,125),(211,134),(195,128)],'#efca8a',5)],
5:[P([(149,96),(160,90),(170,96),(170,107),(160,113),(149,107)],'#b38452',240),L([(149,96),(160,90),(170,96),(170,107),(160,113),(149,107),(149,96)],'#f7dba3',3),L([(154,102),(160,97),(166,102)],'#245857',3)]
},
'chord-shorts':{
3:[P([(42,66),(66,71),(79,96),(69,103),(47,91)],'#ae8759',170),P([(189,71),(214,66),(209,91),(187,103),(177,96)],'#ae8759',170),L([(42,66),(66,71),(79,96)],'#886142',5),L([(214,66),(189,71),(177,96)],'#886142',5)],
4:[L([(28,201),(68,216),(105,213)],'#b98b58',7),L([(151,213),(188,216),(228,201)],'#b98b58',7),D([(34,206),(66,218),(102,216)],'#f5e3b6',3),D([(154,216),(190,218),(222,206)],'#f5e3b6',3)],
5:[P([(42,106),(57,110),(61,124),(48,129),(38,118)],'#a47b4a',220),L([(42,106),(57,110),(61,124),(48,129),(38,118),(42,106)],'#e1be7c',4),L([(43,116),(49,112),(55,118)],'#694c33',3),L([(66,50),(112,57),(160,57),(194,50)],'#a27447',5)]
},
'chord-wrap':{
2:[P([(21,103),(62,126),(124,139),(184,127),(231,101),(230,130),(184,155),(124,167),(65,154),(21,133)],'#805536',195),L([(21,107),(62,130),(124,143),(184,131),(231,105)],'#e5c48d',6)],
3:[L([(22,131),(65,154),(123,167),(185,154),(228,129)],'#dfb979',8),P([(177,171),(218,145),(225,159),(190,198),(157,221),(147,207)],'#a27749',215)],
4:[L([(21,118),(64,141),(123,154),(185,141),(230,116)],'#416a64',7),D([(153,211),(184,185),(219,154)],'#f6dfae',4)],
5:[P([(158,202),(172,191),(187,198),(171,213)],'#2e6460',245),L([(158,202),(172,191),(187,198),(171,213),(158,202)],'#f2d7a0',4),L([(165,202),(173,197),(181,201)],'#b98a5b',3)]
},
'disco-glass':{
2:[L([(103,26),(200,61),(201,68),(151,161),(64,129),(58,121),(103,26)],'#8fd9e0',6),L([(84,158),(103,166),(73,217)],'#b6cbcc',5)],
3:[L([(103,26),(121,28),(192,54),(201,61)],'#eaf8fb',7),L([(151,161),(165,137),(185,100),(200,68)],'#416e84',6),P([(72,174),(86,181),(70,212),(56,206)],'#7894ad',230),L([(70,184),(83,192),(76,204),(63,196)],'#d6eeef',4)],
4:[L([(103,26),(200,61),(201,68),(151,161),(64,129),(58,121),(103,26)],'#d0f5ff',6),L([(60,117),(71,93),(91,47),(103,26)],'#74a9c4',5),L([(63,216),(77,222),(72,236),(57,229)],'#f2d7ff',6)],
5:[L([(106,30),(130,38),(145,44)],'#f4ffff',10),L([(190,60),(200,66),(192,83)],'#ead0ff',9),L([(151,160),(136,156),(123,151)],'#e7f9ff',8),L([(80,183),(64,215)],'#cee7ef',6),B([(102,30),(199,65),(151,158)],'#e8fcff',3)]
}
}
def main():
    data=json.loads(REG.read_text());OUT.mkdir(exist_ok=True)
    out={}
    for family,(id,start) in MODELS.items():
        old=data[id];source=ROOT/old['base'][1:]
        prior=old['base'] if start<=2 else old['levels'][str(start-1)]['path']
        base=Image.open(ROOT/prior[1:]).convert('RGBA')
        alpha=Image.open(source).convert('RGBA').getchannel('A')
        assert base.getchannel('A').tobytes()==alpha.tobytes()
        e={'sourceBase':old['base'],'sourceSha256':old['sha256'],'levels':{}}
        # start II uses untouched I; start III preserves old II as input.
        # Rebuild upper levels from actual previous accepted stage, not prior
        # rejected stencil art. Iron I is a new Alpha-only base override.
        im=base
        for l in range(start,6):
            im=layer(im,RECIPE[family][l],glass=family=='disco-glass')
            dst=OUT/f'{family}-l{l}.webp'
            im.save(dst,format='WEBP',quality=97,alpha_quality=100,method=6,exact=True)
            actual=Image.open(dst).convert('RGBA');assert actual.getchannel('A').tobytes()==alpha.tobytes(),id
            e['levels'][str(l)]={'path':'/'+str(dst.relative_to(ROOT)),'sha256':sha(dst)}
        out[id]=e
    FRAG.write_text(json.dumps(out,indent=2)+'\n')
    print(len(out),'models',sum(len(e['levels']) for e in out.values()),'exact-alpha independent assets')
if __name__=='__main__':main()

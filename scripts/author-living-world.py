"""Original hand-composed isometric scene; deterministic vector source, no downloaded art."""
from pathlib import Path
from random import Random
from math import sin,cos,pi
OUT=Path(__file__).resolve().parents[1]/'public/assets/living-world'
OUT.mkdir(parents=True,exist_ok=True)
s=[]; rng=Random(67)
def add(t):s.append(t)
def group(n):add(f'<g id="{n}">')
def end():add('</g>')
def p(x,y,z=0):return (220+17.5*(x-y),145+8.75*(x+y)-z)
def poly(points,fill,stroke=None,sw=.65,opacity=1):
 pts=' '.join(f'{x:.2f},{y:.2f}' for x,y in points);add(f'<polygon points="{pts}" fill="{fill}"'+(f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"' if stroke else '')+(f' opacity="{opacity}"' if opacity!=1 else '')+'/>')
def world(points,fill,stroke=None,sw=.65,opacity=1):poly([p(*a) for a in points],fill,stroke,sw,opacity)
def line(points,color,width=1,opacity=1):
 pts=' '.join(f'{x:.2f},{y:.2f}' for x,y in points);add(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linejoin="round" stroke-linecap="square" opacity="{opacity}"/>')
def wline(points,color,width=1,opacity=1):line([p(*a) for a in points],color,width,opacity)
def rect(x,y,w,h,fill):add(f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" fill="{fill}"/>')
def box(x,y,z,w,d,h,colors,stroke='#624637',sw=.65):
 # top, visible front-x and front-y faces
 a,b,c=colors
 world([(x,y,z+h),(x+w,y,z+h),(x+w,y+d,z+h),(x,y+d,z+h)],a,stroke,sw)
 world([(x+w,y,z),(x+w,y+d,z),(x+w,y+d,z+h),(x+w,y,z+h)],b,stroke,sw)
 world([(x,y+d,z),(x+w,y+d,z),(x+w,y+d,z+h),(x,y+d,z+h)],c,stroke,sw)
def floorrect(x,y,w,d,c,opacity=1):world([(x,y,.2),(x+w,y,.2),(x+w,y+d,.2),(x,y+d,.2)],c,opacity=opacity)
def wallx(x,y,z,w,h,c,stroke=None):world([(x,y,z),(x+w,y,z),(x+w,y,z+h),(x,y,z+h)],c,stroke)
def wally(x,y,z,d,h,c,stroke=None):world([(x,y,z),(x,y+d,z),(x,y+d,z+h),(x,y,z+h)],c,stroke)
add('<svg xmlns="http://www.w3.org/2000/svg" width="440" height="352" viewBox="0 0 440 352" shape-rendering="crispEdges">')
add('<defs><radialGradient id="ambient"><stop stop-color="#383738"/><stop offset="1" stop-color="#191b25"/></radialGradient><linearGradient id="glass" x2="0" y2="1"><stop stop-color="#afd2ca"/><stop offset="1" stop-color="#eacb91"/></linearGradient></defs>')
group('ambient');add('<rect width="440" height="352" fill="url(#ambient)"/>');add('<ellipse cx="220" cy="297" rx="174" ry="39" fill="#0e1119" opacity=".48"/>');end()
group('room-shell')
# floor platform with exposed edge
world([(0,0,-10),(10,0,-10),(10,10,-10),(0,10,-10)],'#47372e')
world([(10,0,0),(10,10,0),(10,10,-10),(10,0,-10)],'#725042','#392e2d')
world([(0,10,0),(10,10,0),(10,10,-10),(0,10,-10)],'#9a694d','#392e2d')
world([(0,0,0),(10,0,0),(10,10,0),(0,10,0)],'#ad7952','#50372d',1.2)
# exposed floorboards: varied warm worn grain and offset joins
for iy in range(15):
 y=iy*10/15; d=10/15
 edges=[0]+([2.0,5.1,8.3] if iy%2 else [1.0,4.2,7.4])+[10]
 for x,x2 in zip(edges,edges[1:]):
  floorrect(x,y,x2-x,d,rng.choice(['#a87450','#b78357','#bd895f','#a47150','#c08c60','#ad7955']))
  wline([(x,y,.4),(x2,y,.4)],'#684938',.62,.78)
  wline([(x,y,.4),(x,y+d,.4)],'#76503a',.65)
  for _ in range(3):
   xx=x+rng.random()*max(.05,x2-x-.2); yy=y+.08+rng.random()*(d-.18)
   wline([(xx,yy,.5),(min(x2,xx+rng.uniform(.25,1.3)),yy,.5)],rng.choice(['#6b4c38','#d6a574']),.45,.38)
# cutaway walls, both back walls
world([(0,0,0),(0,10,0),(0,10,125),(0,0,125)],'#a7826c','#63493b',1)
world([(0,0,0),(10,0,0),(10,0,125),(0,0,125)],'#d7ad85','#63493b',1)
# plaster mottling, staggered pixels
for face in (0,1):
 for _ in range(165):
  q=rng.uniform(.3,9.7);z=rng.uniform(9,119);w=rng.uniform(.08,.4);h=rng.uniform(.5,2.0)
  c=rng.choice(['#a3816b','#b18b72','#a9876e']) if face==0 else rng.choice(['#cda47f','#dfb790','#d2a982'])
  if face==0:wally(0,q,z,w,h,c)
  else:wallx(q,0,z,w,h,c)
# dark baseboard and highlights
wally(0,0,0,10,5,'#765441','#654536');wallx(0,0,0,10,5,'#8c6348','#654536')
wline([(0,0,5),(0,10,5)],'#d1a175',1)
wline([(0,0,5),(10,0,5)],'#f0c08a',1)
# wall thickness/caps
world([(0,0,125),(0,10,125),(-.16,10,125),(-.16,0,125)],'#f0c6a0','#614a3e')
world([(0,0,125),(10,0,125),(10,-.16,125),(0,-.16,125)],'#f7d3a8','#614a3e')
wally(-.16,9.85,0,.15,125,'#8e6957')
end()
group('window-and-light')
# actual window in right wall; landscape built inside bounded rectangle
wallx(4.9,0,55,3.65,55,'#795341','#654637');wallx(5.08,-.02,57,3.29,51,'#b4d2ca')
wallx(5.08,-.03,57,3.29,15,'#96a48a')
for x,z,w,h in [(5.15,62,.47,18),(5.78,59,.58,23),(6.54,61,.36,15),(7.03,58,.62,22),(7.78,60,.54,14)]:
 wallx(x,-.04,z,w,h,'#c8ba91');wallx(x+.08,-.05,z+6,.10,3,'#738f8e')
# sunlight/horizon panes
wallx(6.66,-.08,57,.11,51,'#795341');wallx(5.08,-.08,81,3.29,3,'#795341')
wline([(5.15,-.09,107),(8.29,-.09,107)],'#f8e0b1',1.3)
box(4.8,-.06,53,3.87,.30,3,('#f4c590','#b37e50','#956747'))
# rollup shade only at top
wallx(4.91,-.12,104,3.62,7,'#b88b65')
for z in [105,107,109]:wline([(4.95,-.15,z),(8.49,-.15,z)],'#ead0a1',.8)
# warm reflected light under sill
wallx(5.0,-.10,45,3.45,7,'#e7ba88')
# daylight lies on floor, not fake light beams over assets
world([(4.9,0,.6),(8.45,0,.6),(6.9,7.4,.6),(3.15,7.4,.6)],'#f9d795',opacity=.39)
for x in [5.05,6.67,8.38]:
 wline([(x,0,.8),(x-1.65,7.4,.8)],'#654f42',2,.16)
end()
group('bed')
# humble single bed, along left wall, no owned premium possessions
floorrect(.55,3.65,3.35,5.65,'#503d35',.46)
# left visible leg supports and base
for x,y in [(1.03,4.05),(3.05,4.05),(1.03,8.4),(3.05,8.4)]:
 box(x,y,0,.17,.18,13,('#b68b62','#775039','#956340'))
box(.85,3.95,10,2.6,4.7,7,('#b6895c','#865d42','#9b6e4b'))
box(.86,3.95,17,2.57,4.67,8,('#e3d2ad','#a99c87','#c3b394'))
# headboard simple slats
box(.83,3.85,0,2.67,.17,40,('#c69b70','#74503b','#ad7c50'))
for x in [1.1,1.75,2.4,3.05]:
 wline([(x,4.04,26),(x,4.04,38)],'#76513d',.8)
# cream pillow and slate teal blanket, folded bands
box(1.05,4.14,25,2.12,.85,4,('#f2e3c5','#b8aa92','#d8c9ab'))
wline([(1.16,4.32,29.2),(3.02,4.32,29.2)],'#fff3d9',1.2)
box(.90,5.24,25,2.53,3.39,2.6,('#547b79','#375957','#406967'))
for y in [5.40,5.59,8.1,8.33]:wline([(.96,y,27.8),(3.35,y,27.8)],'#8eaaa0',1)
for x in [1.10,1.61,2.26,2.95]:
 wline([(x,5.85,27.9),(x+.15,7.9,27.9)],'#365b5c',.9,.7)
wline([(3.45,5.25,26),(3.45,8.61,26)],'#c1c5a9',1.1)
for i in range(5):wline([(1.02+i*.48,8.03,28),(1.02+i*.48,8.58,28)],'#aac1ac',.5,.65)
end()
group('desk-and-chair')
floorrect(5.7,.5,3.7,2.8,'#72503c',.37)
# small worn desk, plain chair, paper notebook, lamp
for x,y in [(6.06,.38),(8.92,.38),(6.06,1.7),(8.92,1.7)]:
 box(x,y,0,.18,.18,39,('#bb885a','#765039','#9d6c48'))
box(5.93,.22,39,3.32,1.85,4,('#cb9968','#8f603f','#ac794d'))
for i in range(4):
 wline([(6.1,.5+i*.35,43.2),(9.05,.5+i*.35,43.2)],'#8e623f',.55,.75)
box(8.05,.4,25,1.03,1.5,13,('#bd8758','#80563e','#a8724b'))
wline([(8.1,1.92,31),(9.0,1.92,31)],'#674635',.8)
wline([(8.4,1.94,34),(8.72,1.94,34)],'#d8b281',1.4)
# notebook and modest lamp, no computer in borrowed room
box(6.13,.93,43.2,1.08,.70,1,('#ead9b5','#b2a38a','#cabb9d'))
for i in range(4):wline([(6.24,1.03+i*.12,44.4),(7.06,1.03+i*.12,44.4)],'#9a9e88',.45)
wline([(6.65,1.58,44.4),(7.4,1.56,44.4)],'#365b5b',1.2)
box(8.45,.66,43.3,.51,.45,1.5,('#b9ac86','#756c55','#948767'))
wline([(8.7,.86,45),(8.7,.86,59),(8.45,.86,63)],'#4f5d50',2)
box(8.13,.55,57,.60,.66,5,('#e5c58c','#a68a59','#b89a68'))
# chair tucked in front
for x,y in [(6.65,2.28),(7.65,2.28),(6.65,3.3),(7.65,3.3)]:
 box(x,y,0,.12,.12,20,('#ba8c61','#71503c','#9c704e'))
box(6.55,2.18,20,1.33,1.32,2.8,('#b98c63','#805a40','#a4744c'))
box(6.58,3.34,20,1.26,.12,24,('#b58b64','#805a40','#a87550'))
for z in [31,37,41]:wline([(6.7,3.48,z),(7.72,3.48,z)],'#d3ab7e',1)
end()
group('sport-corner')
# starter training mat on open floor; simple wall racket, no trophies
floorrect(4.8,6.25,3.7,1.75,'#503d36',.30)
floorrect(4.72,6.17,3.7,1.75,'#476c6a')
floorrect(4.83,6.26,3.48,1.55,'#638983')
for y in [6.29,7.68]:wline([(4.9,y,.9),(8.21,y,.9)],'#b0bca3',.8)
for x in [5.05,5.5,5.95,6.4,6.85,7.3,7.75]:wline([(x,6.34,.9),(x,7.64,.9)],'#385d5d',.45,.52)
# Empty hook: the canonical athlete renderer supplies the only carried racket.
# Avoid implying ownership of an extra racket in the early room.
rx,ry=p(0,2.1,74)
add(f'<g transform="translate({rx},{ry})"><path d="M-2 -3h4v6h-4z" fill="#a28d74"/><path d="M0 1v5l3 1v-4" fill="none" stroke="#665849" stroke-width="1.4"/></g>')
# small ball by mat only (environment prop, not gameplay)
bx,by=p(8.65,6.55,2.0);add(f'<ellipse cx="{bx}" cy="{by+2}" rx="4" ry="1.7" fill="#594e38" opacity=".5"/><circle cx="{bx}" cy="{by}" r="3.6" fill="#d3cf75"/><path d="M{bx-3} {by-1}q3 -3 6 0" stroke="#f5e8b6" fill="none" stroke-width=".8"/>')
end()
add('</svg>');(OUT/'borrowed-room.svg').write_text('\n'.join(s)+'\n')
# Separate authored apparel source with actual Tier 1 copper and common beige.
(OUT/'backyard-rally-shorts.svg').write_text('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128" shape-rendering="crispEdges">
<g id="shadow"><path d="M23 110h82v5H23z" fill="#10141a" opacity=".42"/></g>
<g id="silhouette" stroke="#49372f" stroke-width="2" stroke-linejoin="round">
<path d="M29 19H99L101 34 110 99 106 106 73 107 64 79 55 107 21 106 18 99 27 34Z" fill="#b56d43"/>
<path d="M29 19H99L101 32H27Z" fill="#e5d3aa"/>
</g>
<g id="material">
<path d="M29 34h30l-4 15-5 26-2 26H23l4-31Z" fill="#c58250"/>
<path d="M68 34h30l8 65-9 3H76l-7-26Z" fill="#a25b38"/>
<path d="M31 36h10l-6 28-4 32H24l6-52Z" fill="#da9865"/>
<path d="M52 39h10l2 39-9 27-8-1 4-24Z" fill="#8b5035"/>
<path d="M66 40h7l3 30 4 25-7 9-9-26Z" fill="#794934"/>
<path d="M80 35h15l4 15-4 1-6-12Z" fill="#c18152"/>
<path d="M38 71h11v2H38zM36 74h7v2h-7zM83 83h12v2H83zM86 86h9v2h-9z" fill="#e4aa75" opacity=".6"/>
</g>
<g id="trim-and-seams">
<path d="M29 33h5l-8 63 21 1-1 5-25-1Z" fill="#d9c69f"/>
<path d="M94 33h5l8 68-24 1-1-5 20-1Z" fill="#e5d3aa"/>
<path d="M31 24h67v2H31z" fill="#f3e4c5"/>
<path d="M29 30h71v3H29z" fill="#ad997b"/>
<path d="M61 22h3v12h-3zM66 22h3v12h-3z" fill="#6d5c48"/>
<path d="M62 29h7v3h-7zM62 32h3v10h-3zM67 32h3v7h-3z" fill="#f5e8c6"/>
<path d="M36 40h2l-5 16h-2Z M89 40h2l5 16h-2Z" fill="#754831"/>
<path d="M37 40h2l-5 15h-2Z M88 40h2l5 15h-2Z" fill="#e0a06f"/>
<path d="M25 103h25v2H25zM78 103h26v2H78z" fill="#744733"/>
<path d="M82 94h8v2h-8zM85 91h5v2h-5z" fill="#f0dfb9"/>
</g></svg>
''')
print('WROTE',OUT)

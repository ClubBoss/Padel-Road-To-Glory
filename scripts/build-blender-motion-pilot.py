"""Original bounded athlete sculpt + skinned rig + authored smash. Blender 5.x.
Run: blender -b --factory-startup --python scripts/build-blender-motion-pilot.py
No downloaded models, textures, plugins, or motion data.
"""
import bpy, math, json, os
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion
from mathutils import Euler
from mathutils.geometry import intersect_line_plane
from bpy_extras.object_utils import world_to_camera_view
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('PADEL_BLENDER_OUT',str(ROOT/'docs/evidence/bplus-blender-motion/source')))
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
S=bpy.context.scene
V=Vector
def v(x):return V(x)
def material(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.78
 return m
mats={k:material(k,c) for k,c in {
 'skin':(.62,.32,.18),'skinShade':(.43,.21,.12),'hair':(.067,.034,.025),'hairLight':(.12,.057,.032),
 'jersey':(.76,.69,.53),'jerseyTrim':(.27,.33,.31),'shorts':(.065,.115,.17),'shortsTrim':(.21,.31,.38),
 'shoes':(.80,.76,.66),'sole':(.22,.24,.23),'sock':(.77,.77,.68),'racket':(.11,.17,.20),'rim':(.23,.48,.45),
 'grip':(.56,.45,.31),'wrist':(.37,.17,.10),'eye':(.034,.023,.019),'white':(.75,.69,.60)
 }.items()}
# 1. Original proportioned athlete, neutral rest pose, metres.
rest={
 'pelvis':(0,0,.91),'waist':(0,0,1.03),'chest':(0,0,1.27),'neck':(0,0,1.43),'head':(0,-.012,1.60),'crown':(0,.015,1.77),
 'hipL':(-.116,0,.92),'kneeL':(-.14,-.015,.49),'ankleL':(-.16,0,.105),'toeL':(-.16,-.17,.055),
 'hipR':(.116,0,.92),'kneeR':(.14,-.015,.49),'ankleR':(.16,0,.105),'toeR':(.16,-.17,.055),
 'shoulderL':(-.224,0,1.385),'elbowL':(-.465,0,1.23),'wristL':(-.65,-.035,1.075),'handL':(-.73,-.045,1.01),
 'shoulderR':(.224,0,1.385),'elbowR':(.465,0,1.23),'wristR':(.65,-.035,1.075),'handR':(.73,-.045,1.01),
 'racketTop':(.92,-.045,.84)}
rest={k:v(x) for k,x in rest.items()}
bones=[
 ('pelvis','pelvis','waist',None),('spine','waist','chest','pelvis'),('chest','chest','neck','spine'),('head','neck','crown','chest'),
 ('thigh.L','hipL','kneeL','pelvis'),('shin.L','kneeL','ankleL','thigh.L'),('foot.L','ankleL','toeL','shin.L'),
 ('thigh.R','hipR','kneeR','pelvis'),('shin.R','kneeR','ankleR','thigh.R'),('foot.R','ankleR','toeR','shin.R'),
 ('upper.L','shoulderL','elbowL','chest'),('fore.L','elbowL','wristL','upper.L'),('hand.L','wristL','handL','fore.L'),
 ('upper.R','shoulderR','elbowR','chest'),('fore.R','elbowR','wristR','upper.R'),('hand.R','wristR','handR','fore.R'),
 ('racket','handR','racketTop','hand.R')]
A=bpy.data.armatures.new('Athlete skeleton');rig=bpy.data.objects.new('Alex | articulated master',A);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for name,a,b,parent in bones:
 e=A.edit_bones.new(name);e.head=rest[a];e.tail=rest[b]
 if parent:e.parent=A.edit_bones[parent]
 e.use_deform=True
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True
R={n:rig.data.bones[n].matrix_local.copy() for n,_,_,_ in bones}
groups={}
def skin_obj(obj,weights,kind):
 obj.parent=rig
 mod=obj.modifiers.new('Athlete skin','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True
 for name,entries in weights.items():
  g=obj.vertex_groups.new(name=name)
  for idx,w in entries:
   if w>0:g.add([idx],w,'REPLACE')
 obj['surface_group']=kind;groups[obj.name]=kind
 return obj
def mesh(name,verts,faces,mat,weights,kind,smooth=True):
 me=bpy.data.meshes.new(name+' mesh');me.from_pydata(verts,[],faces);me.update()
 o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(mats[mat])
 if smooth:
  for p in me.polygons:p.use_smooth=True
 return skin_obj(o,weights,kind)
def solid(name,center,scale,mat,bone,kind,rot=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=1,location=center)
 o=bpy.context.object;o.name=name;o.scale=scale
 if rot:o.rotation_euler=rot
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 o.data.materials.append(mats[mat]);[setattr(p,'use_smooth',True) for p in o.data.polygons]
 return skin_obj(o,{bone:[(i,1) for i in range(len(o.data.vertices))]},kind)
def rings(name,rows,mat,kind,n=20):
 # rows = centre, cross-section right and depth vectors, radii, bone weights
 vs=[];weights={}
 for center,ax,ay,rx,ry,ws in rows:
  for j in range(n):
   a=j*2*math.pi/n;pt=v(center)+v(ax)*rx*math.cos(a)+v(ay)*ry*math.sin(a)
   idx=len(vs);vs.append(pt)
   for bone,w in ws.items():weights.setdefault(bone,[]).append((idx,w))
 fs=[]
 for k in range(len(rows)-1):
  for j in range(n):fs.append((k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j))
 fs.extend([tuple(reversed(range(n))),tuple((len(rows)-1)*n+j for j in range(n))])
 return mesh(name,vs,fs,mat,weights,kind)
def torso(name,rows,mat,kind):
 return rings(name,[((0,y,z),(1,0,0),(0,1,0),rx,ry,w) for z,y,rx,ry,w in rows],mat,kind,28)
torso('Tailored performance shirt',[
 (.91,0,.153,.108,{'pelvis':1}),(.96,0,.164,.113,{'pelvis':.8,'spine':.2}),(1.04,-.006,.151,.103,{'pelvis':.2,'spine':.8}),
 (1.14,-.006,.174,.114,{'spine':1}),(1.25,-.009,.211,.125,{'spine':.45,'chest':.55}),(1.34,0,.251,.113,{'chest':1}),
 (1.39,.002,.219,.086,{'chest':1}),(1.425,0,.076,.067,{'chest':1})],'jersey','jersey')
torso('Shirt collar',[(1.404,-.002,.082,.069,{'chest':1}),(1.43,0,.074,.060,{'chest':1})],'jerseyTrim','jersey')
torso('Shorts waistband',[(.875,0,.159,.112,{'pelvis':1}),(.948,0,.16,.114,{'pelvis':1})],'shorts','shorts')
torso('Neck',[(1.38,0,.059,.053,{'chest':1}),(1.445,0,.058,.053,{'head':1}),(1.49,-.005,.064,.062,{'head':1})],'skin','skin')
# head sculpted cross-sections, not spherical featureless head
torso('Head sculpt',[(1.47,-.010,.047,.065,{'head':1}),(1.50,-.022,.071,.079,{'head':1}),(1.55,-.011,.087,.094,{'head':1}),
 (1.61,0,.095,.099,{'head':1}),(1.67,.009,.092,.090,{'head':1}),(1.72,.02,.064,.070,{'head':1}),(1.745,.02,.018,.022,{'head':1})],'skin','skin')
for side in [-1,1]:
 solid('Ear '+str(side),(side*.095,.003,1.576),(.017,.028,.044),'skin','head','skin')
 solid('Eye '+str(side),(side*.039,-.100,1.613),(.017,.008,.008),'eye','head','skin')
 solid('Brow '+str(side),(side*.039,-.099,1.632),(.023,.009,.007),'hair','head','hair',Euler((0,side*.12,0)))
solid('Nose',(0,-.106,1.592),(.020,.027,.028),'skin','head','skin',Euler((.17,0,0)))
solid('Mouth',(0,-.092,1.536),(.032,.006,.006),'skinShade','head','skin')
torso('Hair silhouette',[(1.635,.022,.097,.092,{'head':1}),(1.687,.018,.100,.093,{'head':1}),(1.741,.02,.086,.090,{'head':1}),(1.772,.02,.057,.063,{'head':1}),(1.785,.02,.018,.025,{'head':1})],'hair','hair')
for j in range(7):
 x=(j-3)*.024;solid('Swept fringe %s'%j,(x,-.067,1.664+(.025 if j>2 else 0)),(.023,.029,.025),'hairLight' if j in [3,4] else 'hair','head','hair',Euler((.4,0,-.30)))
def limb_rows(a,b,rows):
 p=rest[a];q=rest[b];d=(q-p).normalized()
 ax=d.cross(v((0,1,0))).normalized();ay=d.cross(ax).normalized()
 return [(p+(q-p)*t,ax,ay,rx,ry,w) for t,rx,ry,w in rows]
for side in ['L','R']:
 upper='upper.'+side;fore='fore.'+side;hand='hand.'+side;thigh='thigh.'+side;shin='shin.'+side;foot='foot.'+side
 sh,el,wr='shoulder'+side,'elbow'+side,'wrist'+side
 hip,kn,an='hip'+side,'knee'+side,'ankle'+side
 # blended joint ring topology for skin, fitted sleeves and shorts over the skin
 arm=limb_rows(sh,el,[(0,.067,.062,{upper:1}),(.26,.068,.058,{upper:1}),(.58,.059,.05,{upper:1}),(.84,.049,.043,{upper:.85,fore:.15}),(1,.044,.041,{upper:.5,fore:.5})])
 arm+=limb_rows(el,wr,[(.17,.048,.043,{upper:.2,fore:.8}),(.39,.05,.041,{fore:1}),(.72,.034,.032,{fore:1}),(1,.025,.025,{fore:1})])
 rings('Continuous skin arm '+side,arm,'skin','skin')
 rings('Set-in shirt sleeve '+side,limb_rows(sh,el,[(-.42,.081,.076,{'chest':.5,upper:.5}),(-.04,.084,.079,{'chest':.15,upper:.85}),(.24,.077,.070,{upper:1}),(.43,.069,.062,{upper:1})]),'jersey','jersey')
 rings('Sleeve binding '+side,limb_rows(sh,el,[(.39,.073,.064,{upper:1}),(.445,.072,.063,{upper:1})]),'jerseyTrim','jersey')
 p=(rest[wr]+rest['hand'+side])*.5
 solid('Shaped hand '+side,p,(.039,.036,.063),'skin',hand,'skin',Euler((0,(-.8 if side=='R' else .8),0)))
 leg=limb_rows(hip,kn,[(0,.096,.096,{thigh:1}),(.28,.090,.092,{thigh:1}),(.60,.073,.075,{thigh:1}),(.86,.056,.053,{thigh:.85,shin:.15}),(1,.056,.055,{thigh:.5,shin:.5})])
 leg+=limb_rows(kn,an,[(.17,.054,.055,{thigh:.20,shin:.8}),(.36,.063,.057,{shin:1}),(.60,.052,.046,{shin:1}),(.90,.034,.032,{shin:1}),(1,.032,.030,{shin:1})])
 rings('Continuous athletic leg '+side,leg,'skin','skin')
 rings('Tailored shorts '+side,limb_rows(hip,kn,[(-.08,.101,.106,{thigh:.6,'pelvis':.4}),(.10,.108,.104,{thigh:1}),(.40,.098,.098,{thigh:1}),(.54,.089,.091,{thigh:1})]),'shorts','shorts')
 rings('Shorts edge '+side,limb_rows(hip,kn,[(.52,.090,.092,{thigh:1}),(.56,.090,.092,{thigh:1})]),'shortsTrim','shorts')
 rings('Ankle sock '+side,limb_rows(kn,an,[(.80,.041,.041,{shin:1}),(1.04,.040,.040,{shin:1})]),'sock','shoes')
 x=rest[an].x
 solid('Court shoe upper '+side,(x,-.062,.072),(.060,.126,.062),'shoes',foot,'shoes')
 solid('Court outsole '+side,(x,-.071,.025),(.064,.133,.021),'sole',foot,'shoes')
 for i in range(3):solid('Lace '+side+str(i),(x,-.04-i*.024,.124-i*.006),(.034,.008,.007),'white',foot,'shoes')
rings('Wrist sweatband',limb_rows('elbowR','wristR',[(.81,.033,.032,{'fore.R':1}),(.94,.031,.030,{'fore.R':1})]),'wrist','wristband')
# Solid perforated padel racket, rim and actual grip attached to racket bone
p=rest['handR'];q=rest['racketTop'];d=(q-p).normalized();a=d.cross(v((0,1,0))).normalized();b=d.cross(a).normalized()
# length 0.43m: grip at hand, head extends beyond
def racket_coord(t,x,y,p=p.copy(),d=d.copy(),a=a.copy(),b=b.copy()):return p+d*t+a*x+b*y
def rring(name,rs,mat,kind):
 return rings(name,[(racket_coord(t,0,0),a,b,rx,ry,{'racket':1}) for t,rx,ry in rs],mat,kind,32)
rring('Racket handle',[(-.105,.016,.015),(.04,.016,.015),(.092,.020,.017)],'grip','overgrip')
rring('Racket throat',[(.06,.020,.015),(.12,.052,.015),(.16,.086,.016)],'racket','racket')
# flat teardrop head, real holes via mesh grid in face silhouette; no boolean cost
center=.24;rx=.127;rz=.145
verts=[];faces=[]
N=44
for z in range(N):
 for x in range(N):
  u=(x+.5-N/2)*.0064;w=(z+.5-N/2)*.0068
  if (u/rx)**2+(w/rz)**2>1:continue
  if any((u-hx)**2+(w-hz)**2<.009**2 for hx in [-.072,-.036,0,.036,.072] for hz in [-.078,-.039,0,.039,.078]):continue
  i=len(verts);verts.extend([racket_coord(center+w+dz,u+dx,-.012) for dx,dz in [(-.0032,-.0034),(.0032,-.0034),(.0032,.0034),(-.0032,.0034)]])
  faces.append((i,i+1,i+2,i+3))
o=mesh('Perforated carbon face',verts,faces,'racket',{'racket':[(i,1) for i in range(len(verts))]},'racket',False)
mod=o.modifiers.new('Carbon thickness','SOLIDIFY');mod.thickness=.024
# elliptical perimeter tube
verts=[];faces=[]
for i in range(64):
 t=2*math.pi*i/64
 for j in range(8):
  u=2*math.pi*j/8
  verts.append(racket_coord(center+(rz+.008*math.cos(u))*math.sin(t),(rx+.008*math.cos(u))*math.cos(t),.014*math.sin(u)))
for i in range(64):
 for j in range(8):faces.append((i*8+j,i*8+(j+1)%8,((i+1)%64)*8+(j+1)%8,((i+1)%64)*8+j))
mesh('Racket colored rim',verts,faces,'rim',{'racket':[(i,1) for i in range(len(verts))]},'racket')
# 2. Authored sporting key states. Support feet are explicitly planted
# during coil/contact/follow-through; knees/elbows solved with fixed lengths.
# World forward is -Y. Wrist coordinates in rotating chest space.
keys=[
 [0,(-.08,.11,.82),-12,-12,(.02,-.27,-.21),(-.19,-.29,-.17),(-.25,.03),(.14,.10),0,0,(.38,-.38,.55)],
 [.08,(-.035,.055,.83),-25,-36,(.34,.04,-.16),(-.27,-.21,.05),(-.19,-.02),(.24,.15),.055,0,(.22,.20,.8)],
 [.14,(0,0,.84),-35,-60,(.32,.13,.045),(-.38,-.16,.10),(-.23,-.12),(.24,.15),0,0,(.15,.35,.85)],
 [.22,(-.045,-.055,.85),12,42,(.29,-.18,.34),(-.26,-.28,-.16),(-.23,-.12),(.24,.15),0,0,(.55,-.30,.76)],
 [.32,(-.07,-.10,.84),36,70,(-.09,-.42,.10),(-.27,-.19,-.21),(-.23,-.12),(.24,.15),0,0,(-.32,-.88,-.24)],
 [.46,(-.09,-.10,.79),37,60,(-.31,-.25,-.24),(-.15,-.17,-.28),(-.23,-.12),(.24,.15),0,0,(-.7,-.38,-.55)],
 [.68,(-.02,-.01,.82),4,7,(.07,-.29,-.22),(-.16,-.24,-.23),(-.15,-.07),(.18,.025),0,.052,(.30,-.5,.56)],
 [1,(0,0,.82),-12,-12,(.10,-.26,-.21),(-.18,-.26,-.21),(-.18,-.03),(.18,.03),0,0,(.33,-.45,.61)]
]
def blend(t):
 for i in range(len(keys)-1):
  if keys[i][0]<=t<=keys[i+1][0]+1e-8:
   x,y=keys[i],keys[i+1];u=(t-x[0])/(y[0]-x[0]);u=u*u*(3-2*u)
   return [t]+[tuple(a+(b-a)*u for a,b in zip(q,r)) if isinstance(q,tuple) else q+(r-q)*u for q,r in zip(x[1:],y[1:])]
 return keys[-1]
def rz(a):return Matrix.Rotation(math.radians(a),3,'Z')
def solve_joint(a,b,l1,l2,pole):
 direction=b-a;dist=min(l1+l2-.0001,max(abs(l1-l2)+.0001,direction.length))
 n=direction.normalized();b=a+n*dist;x=(l1*l1-l2*l2+dist*dist)/(2*dist)
 q=pole-n*pole.dot(n)
 if q.length<.001:q=v((0,-1,0))
 q.normalize();h=math.sqrt(max(0,l1*l1-x*x))
 return a+n*x+q*h,b
def pose(t):
 _,p,yaw,twist,wr,wl,fl,fr,liftL,liftR,rd=blend(t)
 p=v(p);Y=rz(yaw);T=rz(twist)
 j={'pelvis':p,'waist':p+v((0,0,.12)),'chest':p+v((0,-.035,.36)),'neck':p+v((0,-.025,.52))}
 j['crown']=j['neck']+v((0,-.012,.34))
 for side,sgn,f,lift,w in [('L',-1,fl,liftL,wl),('R',1,fr,liftR,wr)]:
  j['hip'+side]=p+Y@v((sgn*.116,0,.015))
  ankle=v((*f,.105+lift))
  j['knee'+side],j['ankle'+side]=solve_joint(j['hip'+side],ankle,.431,.387,Y@v((0,-1,.12)))
  F=rz(-15 if side=='L' else 20);j['toe'+side]=j['ankle'+side]+F@v((sgn*.025,-.17,-.05))
  j['shoulder'+side]=j['chest']+T@v((sgn*.224,0,.115))
  wrist=j['shoulder'+side]+T@v(w)
  j['elbow'+side],j['wrist'+side]=solve_joint(j['shoulder'+side],wrist,.287,.253,T@v((sgn*.75,.38,-.7)))
  hv=(j['wrist'+side]-j['elbow'+side]).normalized()
  j['hand'+side]=j['wrist'+side]+hv*.103
 j['racketTop']=j['handR']+T@v(rd).normalized()*.255
 return j
times=[i*.22/6 if i<=6 else .22+(i-6)*.78/18 for i in range(25)]
# set global pose matrices, parent order. Preserve bone lengths and do not stretch the mesh.
for i,t in enumerate(times):
 S.frame_set(i+1);j=pose(t)
 for name,a,b,parent in bones:
  restaxis=(rest[b]-rest[a]).normalized();axis=(j[b]-j[a]).normalized()
  Q=restaxis.rotation_difference(axis)
  if name in ['pelvis','spine','chest','head']:
   yaw=blend(t)[2 if name=='pelvis' else 3];Q=Quaternion((0,0,1),math.radians(yaw)) @ Q
  M=Q.to_matrix().to_4x4()@R[name];M.translation=j[a]
  pb=rig.pose.bones[name];pb.rotation_mode='QUATERNION';pb.matrix=M;bpy.context.view_layer.update()
  pb.rotation_mode='QUATERNION';pb.keyframe_insert('location',frame=i+1,group=name);pb.keyframe_insert('rotation_quaternion',frame=i+1,group=name)
  pb.keyframe_insert('scale',frame=i+1,group=name)
S.frame_start=1;S.frame_end=25;S.render.fps=30
# 3. Orthographic warm sport portrait sprite camera; no VFX
bpy.ops.object.camera_add(location=(4.2,-6.8,3.4))
cam=bpy.context.object;cam.name='Court sprite camera';target=v((0,0,.98));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.35;S.camera=cam
S.render.engine='BLENDER_WORKBENCH';S.render.resolution_x=192;S.render.resolution_y=192;S.render.resolution_percentage=100;S.render.film_transparent=True
S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA'
shade=S.display.shading;shade.light='STUDIO';shade.studio_light='paint.sl' if any(x.name=='paint.sl' for x in bpy.context.preferences.studio_lights) else 'basic.sl';shade.color_type='MATERIAL';shade.show_shadows=True;shade.show_cavity=True;shade.cavity_type='BOTH';shade.curvature_ridge_factor=1.3;shade.curvature_valley_factor=1.0
shade.show_specular_highlight=True;shade.show_object_outline=False
S.view_settings.view_transform='Standard'
S.display.render_aa='8'
S.frame_set(7)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'athlete-smash.blend'))
# Export a reproducible registration log; projection of planted foot origins and head/racket.
meta=[]
for i,t in enumerate(times):
 S.frame_set(i+1);j=pose(t)
 def project(x):
  p=world_to_camera_view(S,cam,x);return [round(p.x*192,4),round((1-p.y)*192,4)]
 # racket face centre from evaluated bone
 rb=rig.pose.bones['racket'];p=rb.matrix @ R['racket'].inverted() @ racket_coord(.24,0,0)
 meta.append({'frame':i+1,'t':t,'footL':project(j['toeL']),'footR':project(j['toeR']),'racket':project(p),'targets':{k:list(x) for k,x in j.items()}})
(OUT/'projection.json').write_text(json.dumps({'resolution':192,'frames':meta,'groups':groups,'method':'original scripted geometry and skinned Blender rig; hand-authored motion, no motion capture'},indent=2))
if os.environ.get('PADEL_BLENDER_PREVIEW')=='1':
 for f in [1,5,7,10,13,25]:
  S.frame_set(f);S.render.filepath=str(OUT/('preview-%02d.png'%f));bpy.ops.render.render(write_still=True)
else:
 for f in range(1,26):
  S.frame_set(f);S.render.filepath=str(OUT/('beauty-%02d.png'%f));bpy.ops.render.render(write_still=True)
 # second flat color pass for original equipment, skin and hair masks
 palette={'jersey':(1,0,0),'shorts':(0,1,0),'shoes':(0,0,1),'racket':(1,1,0),'overgrip':(1,0,1),'wristband':(0,1,1),'hair':(.25,.25,.25),'skin':(1,1,1)}
 for o in rig.children:
  o.color=(*palette[o['surface_group']],1)
 shade.color_type='OBJECT';shade.light='FLAT';shade.show_shadows=False;shade.show_cavity=False;shade.show_specular_highlight=False
 S.display.render_aa='OFF'
 for f in range(1,26):
  S.frame_set(f);S.render.filepath=str(OUT/('mask-%02d.png'%f));bpy.ops.render.render(write_still=True)
print('MOTION_MASTER_READY',len(bones),len(groups),OUT)

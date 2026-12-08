import bpy, math, sys, os, random
from mathutils import Vector
from math import sin,cos,pi
OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'public','assets')
# Original soft, rounded mascot meshes for this game's existing illustrated heroes.
def mat(name,c,r=.64,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=metal
 return m
def empty(name,parent=None,loc=(0,0,0)):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.parent=parent;o.location=loc;return o
def assign(o,m,parent,location):
 o.parent=parent;o.location=location;o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def sphere(name,parent,loc,scale,m,segments=28,rings=18):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,radius=1)
 o=bpy.context.object;o.name=name;assign(o,m,parent,loc);o.scale=scale;return o
def tube(name,parent,pts,r,m,radii=None):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=10;cu.bevel_depth=r;cu.bevel_resolution=3
 sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for i,(p,v) in enumerate(zip(sp.bezier_points,pts)):
  p.co=v;p.handle_left_type=p.handle_right_type='AUTO'
  if radii:p.radius=radii[i]
 o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o);o.parent=parent;o.data.materials.append(m);return o
def mesh(name,parent,verts,faces,m):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);assign(o,m,parent,(0,0,0));return o
def ring(name,parent,loc,major,minor,m,scale=(1,1,1),rot=(0,0,0)):
 bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=10,major_radius=major,minor_radius=minor)
 o=bpy.context.object;o.name=name;assign(o,m,parent,loc);o.scale=scale;o.rotation_euler=rot;return o
def rounded_poly(name,parent,poly,depth,m,bevel=.045):
 verts=[(x,-depth/2,z) for x,z in poly]+[(x,depth/2,z) for x,z in poly];n=len(poly)
 faces=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 o=mesh(name,parent,verts,faces,m);mod=o.modifiers.new('Soft edges','BEVEL');mod.width=bevel;mod.segments=5;mod.affect='EDGES';o.modifiers.new('Weighted normals','WEIGHTED_NORMAL');return o
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for a in list(bpy.data.materials):bpy.data.materials.remove(a)
def make(ginger):
 clear()
 # sRGB-like palette supplied in scene-linear values for soft warm shading.
 fur=mat('Fur',(.64,.24,.085) if ginger else (.26,.27,.32),.82)
 pale=mat('Cream',(.87,.75,.55) if ginger else (.60,.61,.62),.84)
 blush=mat('Blush',(.77,.36,.28),.84);pink=mat('Inner ear',(.64,.24,.22),.78)
 dark=mat('Eye outlines',(.12,.066,.045),.6);pupil=mat('Pupil',(.012,.008,.009),.22)
 ivory=mat('Eyes ivory',(.93,.88,.74),.38);irisOuter=mat('Iris outer',(.035,.12,.021),.45);iris=mat('Iris green',(.18,.42,.055),.29);irisLight=mat('Iris light',(.42,.63,.115),.35)
 shine=mat('Catchlights',(.98,.98,.98),.16);nose=mat('Nose',(.52,.22,.23),.39)
 knit=mat('Outfit sweater',(.63,.26,.26) if ginger else (.045,.18,.085),.88);knitDark=mat('Knit stitches',(.48,.16,.17) if ginger else (.035,.14,.065),.95)
 trim=mat('Clothing trim',(.79,.66,.47) if ginger else (.80,.76,.61),.84)
 green=mat('Emerald ribbon',(.025,.35,.12),.52);greenDark=mat('Ribbon shadow',(.013,.19,.075),.58)
 pants=mat('Outfit bottoms',(.82,.73,.53) if ginger else (.55,.46,.32),.83);plaid=mat('Plaid',(.66,.56,.40),.9)
 red=mat('Holiday red',(.61,.045,.06),.83);white=mat('Winter cream',(.92,.90,.83),.9)
 root=empty('MascotRoot');torso=empty('Torso',root)
 # Rounded sweater shape: sloping shoulders, natural broad hem, not segmented balls.
 body=sphere('Sweater',torso,(0,0,.70),(.365,.245,.365),knit)
 ring('Sweater hem',torso,(0,0,.43),.28,.036,trim,(1.08,.76,1))
 ring('Collar',torso,(0,0,1.005),.175,.04,trim,(1,.91,1))
 # embroidery detail follows convex front.
 for x in [-.19,-.10,0,.10,.19]:
  for j in range(5):
   z=.49+j*.084;d=1-(x/.365)**2-((z-.70)/.365)**2
   if d<=0:continue
   y=-.245*math.sqrt(d)-.002
   tube('Knit stitch',torso,[(x-.019,y,z+.022),(x,y-.006,z),(x+.019,y,z+.022)],.0046,knitDark)
 head=empty('Head',torso,(0,-.015,1.26))
 # Sculpted soft cheek silhouette with warm, smoothly painted cream muzzle.
 headmesh=sphere('Sculpted head',head,(0,0,.025),(.54,.397,.418),fur,64,40)
 me=headmesh.data
 # analytical fur paint following actual surface, avoiding detached shapes.
 attr=me.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='POINT')
 def smoother(x):return max(0,min(1,x))**2*(3-2*max(0,min(1,x)))
 base=fur.diffuse_color[:3];cream=pale.diffuse_color[:3]
 for v in me.vertices:
  x,y,z=v.co;factor=smoother((-z-.12+ .12*math.exp(-((abs(x)-.35)/.28)**2))/.24)*smoother((-y+.30)/.65)
  # ivory cheeks and chin, diffuse forehead accent, subtle mottled color
  noise=1+0.028*math.sin(33*x+25*y)*math.sin(43*z+10*y)
  c=tuple((base[i]*(1-factor)+cream[i]*factor)*noise for i in range(3));attr.data[v.index].color=(*c,1)
  # widen cheeks slightly, narrow the temples smoothly
  v.co.x*=1+.065*math.exp(-((z+.28)/.46)**2)-.075*max(z,0)**2
 furCopy=fur.copy();furCopy.name='Painted plush face';furCopy.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(1,1,1,1)
 vc=furCopy.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='COLOR_0';furCopy.node_tree.links.new(vc.outputs['Color'],furCopy.node_tree.nodes.get('Principled BSDF').inputs['Base Color']);headmesh.data.materials[0]=furCopy
 # Plush ears with rounded edges and softly inset inner ears.
 for side in (-1,1):
  ep=empty('EarL' if side<0 else 'EarR',head,(side*.35,.035,.278))
  poly=[(-.18,-.045),(-.11,.16),(-.015,.32),(.055,.35),(.126,.20),(.19,-.06)]
  o=rounded_poly('Soft ear',ep,[(side*x,z) for x,z in poly],.145,fur,.054);o.rotation_euler[1]=side*.13
  inside=rounded_poly('Pink ear inset',ep,[(side*x,z) for x,z in [(-.115,-.015),(-.04,.17),(.045,.255),(.092,.16),(.12,-.025)]],.027,pink,.026);inside.location.y=-.09;inside.rotation_euler[1]=side*.13
  # Soft tufts in ear base.
  sphere('Ear fluff',ep,(side*.035,-.109,-.02),(.11,.032,.055),pale,24,16)
 # Eye centers are near surface; shallow ellipsoids read as inlaid eyes, not protruding eyeballs.
 for side in (-1,1):
  x=side*.209
  eye=empty('EyeL' if side<0 else 'EyeR',head,(x,-.355,.075))
  eye.rotation_euler[2]=side*.19;eye.rotation_euler[1]=side*.10;eye.scale.z=.72
  sphere('Velvet eye rim',eye,(0,0,0),(.160,.013,.147),dark)
  sphere('Eye cream',eye,(0,-.022,0),(.151,.014,.137),ivory)
  sphere('Iris ring',eye,(0,-.043,-.004),(.108,.010,.125),irisOuter)
  sphere('Amber iris',eye,(0,-.056,-.004),(.102,.009,.118),iris)
  sphere('Warm lower iris',eye,(0,-.066,-.029),(.088,.006,.084),irisLight)
  sphere('Pupil',eye,(0,-.066,.008),(.066,.008,.083),pupil)
  sphere('Big catchlight',eye,(-.033,-.079,.054),(.022,.007,.024),shine,28,16)
  sphere('Small catchlight',eye,(.029,-.076,-.032),(.012,.006,.012),shine,20,12)
  browpts=[(x-.09,-.335,.271),(x,-.35,.298),(x+.09,-.333,.279)]
  tube('Soft brow',head,browpts,.009,fur if ginger else dark,radii=[.3,1,.3])
  if ginger:
   for j in range(2):
    tube('Lash',eye,[(side*(.138-j*.023),-.008,.105+j*.035),(side*(.177-j*.012),-.013,.147+j*.033),(side*(.184-j*.008),-.005,.17+j*.032)],.009,dark,[.85,1,.08])
 # A tiny muzzle and a smile, no uncanny human teeth.
 sphere('Muzzle',head,(0,-.350,-.127),(.215,.055,.107),pale)
 n=rounded_poly('Small pink nose',head,[(-.059,.017),(0,-.036),(.059,.017),(.036,.039),(-.036,.039)],.034,nose,.018);n.location=(0,-.420,-.072)
 smile=empty('Smile',head)
 tube('Friendly smile',smile,[(-.107,-.400,-.127),(-.064,-.414,-.157),(0,-.422,-.168),(.063,-.414,-.157),(.107,-.400,-.127)],.012,dark,[.4,1,1,1,.4])
 mouth=empty('Mouth',head,(0,-.422,-.155))
 sphere('Mouth shadow',mouth,(0,0,0),(.083,.012,.045),dark);sphere('Tongue',mouth,(0,-.013,-.024),(.047,.006,.015),blush)
 # Sculpted cheek tufts and whiskers, following natural feline anatomy.
 for side in (-1,1):
  for i in range(3):
   rootpt=(side*.205,-.365,-.12+i*.034)
   sphere('Whisker follicle',head,rootpt,(.008,.005,.008),fur,12,8)
   tube('Fine whisker',head,[rootpt,(side*.36,-.405,-.11+i*.055),(side*.54,-.405,-.155+i*.087)],.0031,pale,[.8,.7,.035])
  for j in range(3):
   tube('Cheek grooming tuft',head,[(side*.37,-.15,-.08+j*.05),(side*.52,-.13,-.10+j*.05),(side*(.57+j*.013),-.105,-.145+j*.044)],.025,fur,[1,.65,.025])
 # Fine real geometric strands on the visible fur. Compact strip mesh, not millions of particles.
 rng=random.Random(741 if ginger else 419);verts=[];faces=[];colors=[]
 for i in range(4400):
  z=rng.uniform(-1,1);a=rng.random()*2*pi;r=math.sqrt(max(0,1-z*z));x=r*cos(a);y=r*sin(a)
  # Leave eye, muzzle, nose and eyebrows unobstructed.
  if y<-.48 and (abs(abs(x)-.39)<.30 and -.18<z<.48 or abs(x)<.43 and -.60<z<-.08):continue
  p0=Vector((.54*x,.397*y,.025+.418*z));n=Vector((x/.54,y/.397,z/.418)).normalized()
  d=Vector((x*.30,.02,-.52));d=(d-n*d.dot(n))
  if d.length<.05:d=Vector((1,0,0))
  d=d.normalized();t=n.cross(d).normalized();length=rng.uniform(.012,.029)*(1.36 if abs(x)>.65 else 1);width=rng.uniform(.0016,.0031)
  mid=p0+n*length*.36+d*length*.44;tip=p0+n*length*.46+d*length
  j=len(verts);verts += [p0-t*width,p0+t*width,mid+t*width*.58,mid-t*width*.58,tip];faces += [(j,j+1,j+2,j+3),(j+3,j+2,j+4)]
  f=smoother((-z-.12)/.24)*smoother((-y+.30)/.65);tone=rng.uniform(.76,1.14);c=tuple(min(1,(base[k]*(1-f)+cream[k]*f)*tone) for k in range(3));colors.extend([(*c,1)]*5)
 strandmat=fur.copy();strandmat.name='Fine groomed fur';strandmat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(1,1,1,1)
 vcolor=strandmat.node_tree.nodes.new('ShaderNodeVertexColor');vcolor.layer_name='COLOR_0';strandmat.node_tree.links.new(vcolor.outputs['Color'],strandmat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 strands=mesh('Groomed fur strands',head,verts,faces,strandmat);attr2=strands.data.color_attributes.new(name='COLOR_0',type='FLOAT_COLOR',domain='POINT')
 for i,c in enumerate(colors):attr2.data[i].color=c
 # Sweep a few tapered locks across the forehead, retaining a clear eye line.
 for i in range(5):
  x=-.22+i*.087
  tube('Swept fur lock',head,[(x-.08,-.13,.37),(x,-.225,.42),(x+.11,-.307,.32)],.047,fur,[.78,1,.04])
 # Ribbon: organic padded bow, no branded mark copied from promotional assets.
 logoWhite=mat('Emblem white',(.97,.98,.90),.43)
 def badge(parent,loc,r):
  g=empty('SberEmblem',parent,loc)
  sphere('Embroidered green patch',g,(0,0,0),(r,.014,r),green,32,20)
  points=[(r*.69*cos(a),-.018,r*.69*sin(a)) for a in [(.70+j*(2*pi-.69)/23) for j in range(24)]]
  tube('White circle emblem',g,points,r*.072,logoWhite)
  tube('White check',g,[(-r*.36,-.021,r*.10),(-r*.06,-.024,-r*.22),(r*.57,-.021,r*.34)],r*.093,logoWhite)
  return g
 if ginger:
  bow=empty('Bow',head,(.32,-.205,.34));bow.rotation_euler[1]=-.18
  for side in (-1,1):
   o=sphere('Ribbon wing',bow,(side*.087,0,0),(.096,.042,.062),green);o.rotation_euler[1]=-side*.32
   tube('Ribbon tail',bow,[(side*.02,.008,-.025),(side*.053,.012,-.094),(side*.083,.018,-.135)],.029,green,[.84,1,.1])
  badge(bow,(0,-.037,0),.043)
 else:
  detail=empty('GearPoloDetail',torso)
  for z0,z1 in [(.51,.60),(.73,.82)]:
   vv=[];ff=[];N=64;M=8
   for j in range(M+1):
    zz=z0+(z1-z0)*j/M;rad=math.sqrt(max(.01,1-((zz-.70)/.365)**2))
    for k in range(N):
     a=k*2*pi/N;vv.append((.368*rad*cos(a),.248*rad*sin(a),zz))
   for j in range(M):
    for k in range(N):ff.append((j*N+k,j*N+(k+1)%N,(j+1)*N+(k+1)%N,(j+1)*N+k))
   mesh('Woven ivory polo stripe',detail,vv,ff,white)
  for side in (-1,1):
   fold=rounded_poly('Polo collar',detail,[(0,.02),(side*.10,.01),(side*.19,-.08),(side*.07,-.12)],.025,green,.012);fold.location=(0,-.208,1.015)
  badge(torso,(.18,-.226,.88),.083)
 # Limbs pivot as connected, soft garment geometry.
 for side in (-1,1):
  arm=empty('ArmL' if side<0 else 'ArmR',torso,(side*.31,0,.88))
  sleeve=sphere('Sleeve',arm,(side*.025,0,-.145),(.114,.112,.205),knit)
  ring('Rib cuff',arm,(side*.025,0,-.295),.104,.020,trim,(1,1,1))
  sphere('Paw',arm,(side*.025,-.018,-.345),(.104,.095,.105),pale)
  # Subtle paw seam, sculpted thumb
  sphere('Thumb',arm,(side*-.046,-.032,-.335),(.044,.045,.065),pale,24,16)
  leg=empty('LegL' if side<0 else 'LegR',root,(side*.15,0,.48))
  sphere('Trouser leg' if not ginger else 'Leg fur',leg,(0,0,-.174),(.102,.10,.225),pants if not ginger else fur)
  sphere('Plush foot',leg,(0,-.052,-.39),(.125,.15,.09),pale)
  if not ginger:ring('Trouser cuff',leg,(0,0,-.258),.104,.023,trim)
 if ginger:
  bpy.ops.mesh.primitive_cone_add(vertices=64,radius1=.366,radius2=.245,depth=.245)
  sk=bpy.context.object;sk.name='Rounded skirt';assign(sk,pants,torso,(0,0,.408));sk.scale.y=.74
  mod=sk.modifiers.new('Soft hem','BEVEL');mod.width=.027;mod.segments=4
  for j in range(16):
   a=j*2*pi/16
   tube('Plaid vertical',torso,[(.246*cos(a),.183*sin(a),.523),(.305*cos(a),.229*sin(a),.405),(.35*cos(a),.268*sin(a),.298)],.008,plaid)

 tail=empty('Tail',root,(0,.20,.43))
 tube('Fluffy curved tail',tail,[(0,0,0),(.19,.13,.06),(.38,.16,.23),(.39,.14,.45),(.28,.11,.54)],.091,fur,[.75,1,1.12,1.08,.71])
 sphere('Cream tail tip',tail,(.275,.108,.54),(.092,.085,.098),pale)
 # Wardrobe groups are toggled by the game. Outfit variations stay on the same fit/rig.
 hat=empty('GearHat',head,(-.07,.025,.45))
 sphere('Winter hat band',hat,(0,0,0),(.245,.20,.065),white)
 o=sphere('Winter cap',hat,(.035,.035,.115),(.195,.17,.19),red);o.rotation_euler[1]=.36
 sphere('Pom pom',hat,(.147,.025,.255),(.073,.073,.073),white)
 glasses=empty('GearGlasses',head)
 for side in (-1,1):
  ring('Round glasses',glasses,(side*.209,-.442,.075),.166,.017,greenDark,(1,1.04,1),(pi/2,0,0))
 tube('Glasses bridge',glasses,[(-.05,-.445,.1),(0,-.465,.12),(.05,-.445,.1)],.014,greenDark)
 scarf=empty('GearScarf',torso)
 ring('Cozy scarf',scarf,(0,-.005,.985),.20,.062,mat('Scarf amber',(.78,.39,.07),.90))
 tailSc=sphere('Scarf end',scarf,(.18,-.245,.84),(.074,.042,.19),mat('Scarf end',(.76,.35,.055),.9));tailSc.rotation_euler[1]=-.18
 bag=empty('GearBag',torso)
 sphere('School backpack',bag,(0,.27,.68),(.25,.135,.27),mat('Backpack jade',(.08,.38,.22),.73))
 for side in (-1,1):tube('Backpack strap',bag,[(side*.18,.12,.95),(side*.19,-.19,.88),(side*.21,-.205,.65),(side*.19,.12,.48)],.032,greenDark)
 sport=empty('GearSport',head)
 ring('Sport headband',sport,(0,0,.255),.438,.026,green,(1,.76,1))
 for name in ['GearHat','GearGlasses','GearScarf','GearBag','GearSport','Mouth']:bpy.data.objects[name].hide_render=True
 head.scale=(.90,.92,.93)
 for child in list(torso.children):child.location.z+=.055
 # Select only the full asset; include all accessories in GLB via render visibility disabled only for preview.
 bpy.ops.object.select_all(action='DESELECT')
 for o in bpy.context.scene.objects:o.select_set(True)
 bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'mascot-'+('ginger' if ginger else 'gray')+'.glb'),export_format='GLB',use_selection=True,export_materials='EXPORT',export_yup=True,export_apply=True)
 return root
def render(ginger):
 root=make(ginger)
 for name in ['GearHat','GearGlasses','GearScarf','GearBag','GearSport','Mouth']:
  for o in bpy.data.objects[name].children_recursive:o.hide_render=True
 # Relaxed arm pose for preview.
 for n,sign in [('ArmL',-1),('ArmR',1)]:
  bpy.data.objects[n].rotation_euler[1]=sign*.11
 # camera, soft light, shadow on seamless warm studio floor
 world=bpy.context.scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.51,.44,1);world.node_tree.nodes['Background'].inputs[1].default_value=.55
 floor=mat('Studio floor',(.26,.39,.30),.8)
 bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0));bpy.context.object.data.materials.append(floor)
 def area(name,loc,energy,size,color):
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=energy;l.data.shape='DISK';l.data.size=size;l.data.color=color;l.rotation_euler=(Vector((0,0,.95))-l.location).to_track_quat('-Z','Y').to_euler()
 area('Key',(-3,-4,5),390,4,(1,.92,.78));area('Fill',(3,-2,3),200,3,(.8,.91,1));area('Rim',(1,3,4),450,2,(1,.93,.72))
 bpy.ops.object.camera_add(location=(.16,-5.3,1.38));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.95))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.27;bpy.context.scene.camera=cam
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_x=500;scene.render.resolution_y=560;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG';scene.render.filepath=os.path.join(os.path.dirname(OUT), 'mascot-preview-'+('ginger' if ginger else 'gray')+'.png');bpy.ops.render.render(write_still=True)
for ginger in [True,False]:
 if "--preview" in sys.argv:render(ginger)
 else:make(ginger)

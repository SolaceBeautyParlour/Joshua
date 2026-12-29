"""Joshua V8: Rephidim cinematic set. Procedural prototype, no external assets."""
import bpy, math, random, os
from pathlib import Path
from mathutils import Vector
out=Path(os.environ["JOSHUA_BRIDGE_OUTPUT"]); out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
rng=random.Random(71)
def material(n,c,rough=.8):
 m=bpy.data.materials.new(n); m.diffuse_color=(*c,1); m.use_nodes=True
 p=m.node_tree.nodes.get("Principled BSDF"); p.inputs["Base Color"].default_value=(*c,1); p.inputs["Roughness"].default_value=rough
 return m
sand=material("Sand",(.52,.32,.16)); rock=material("Ochre rock",(.32,.15,.075)); pale=material("Limestone",(.58,.39,.22)); wood=material("Cedar",(.19,.08,.035)); cloth=material("Linen",(.73,.61,.43)); red=material("Woven red",(.32,.055,.025)); water=material("Water",(.07,.29,.32),.18)
def finish(o,n,m):
 o.name=n; o.data.materials.append(m); return o
def cube(n,loc,dim,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=dim; return finish(o,n,m)
def rockobj(n,loc,sc,m):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=loc); o=bpy.context.object; o.scale=sc; o.rotation_euler[2]=rng.uniform(-.6,.6); return finish(o,n,m)
cube("GROUND",(0,0,-.18),(65,65,.35),sand)
for i in range(20):
 x=-28+i*3; rockobj("RIDGE_%02d"%i,(x,21,2.4),(4,4,rng.uniform(4,7)),rock)
for side in (-1,1):
 for i in range(9):
  rockobj("SIDE_%d_%d"%(side,i),(side*23,-13+i*3.5,1),(3,3,rng.uniform(2,4)),pale)
for i in range(24):
 x=rng.uniform(-19,19); y=rng.uniform(-13,16)
 if abs(x)>5: rockobj("SCATTER_%02d"%i,(x,y,.1),(.5,.5,rng.uniform(.2,.5)),pale)
cube("POOL",(-7,5,.025),(5,3,.04),water)
for i in range(12):
 a=2*math.pi*i/12; rockobj("POOL_EDGE",(-7+2.7*math.cos(a),5+1.7*math.sin(a),.12),(.55,.45,.3),rock)
for x in (8,12):
 for y in (3,7): cube("TENT_POLE",(x,y,1.1),(.12,.12,2.2),wood)
me=bpy.data.meshes.new("Tent cloth"); me.from_pydata([(7.6,2.6,2.1),(12.4,2.6,2.1),(10,2.6,3.2),(7.6,7.4,2.1),(12.4,7.4,2.1),(10,7.4,3.2)],[],[(0,3,5,2),(2,5,4,1)]); me.update()
o=bpy.data.objects.new("TENT_ROOF",me); bpy.context.collection.objects.link(o); o.data.materials.append(cloth)
for i in range(4): cube("ALTAR_STEP",(0,11,.12+i*.23),(3-i*.35,2.4-i*.25,.24),pale)
# Camp furnishings, off the central path
for i in range(5):
 x=7+i*.5; y=1.8
 rockobj("POT",(x,y,.22),(.19,.19,.25),rock)
cube("WOVEN_MAT",(10,5,.035),(2.4,2.5,.04),red)
# Procedural surface detail
for mat,scale,strength in [(sand,5,.16),(rock,3,.23),(pale,4,.18),(wood,7,.12),(cloth,18,.08),(red,18,.08)]:
 nodes=mat.node_tree.nodes; links=mat.node_tree.links
 bs=nodes.get("Principled BSDF")
 noise=nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value=scale
 noise.inputs["Detail"].default_value=3
 bump=nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value=strength
 bump.inputs["Distance"].default_value=.12
 links.new(noise.outputs["Fac"],bump.inputs["Height"]); links.new(bump.outputs["Normal"],bs.inputs["Normal"])
for i in range(12):
 x=-25+i*4.5
 rockobj("STRATUM_%02d"%i,(x,17,2.0),(3.2,1.2,.45),pale)
for i in range(18):
 x=rng.uniform(-4,4); y=rng.uniform(-12,8)
 rockobj("TRAIL_STONE_%02d"%i,(x,y,.035),(.16,.12,.08),pale)
scene=bpy.context.scene
scene.render.engine="CYCLES"; scene.cycles.samples=16; scene.cycles.use_denoising=True
scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
scene.render.fps=30; scene.frame_start=1; scene.frame_end=120
bpy.ops.object.light_add(type="SUN",location=(-12,-10,18)); sun=bpy.context.object
sun.rotation_euler=(.52,-.44,-.61); sun.data.energy=3; sun.data.color=(1,.78,.52); sun.data.angle=.12
bpy.ops.object.camera_add(); cam=bpy.context.object; scene.camera=cam; cam.data.lens=38
for frame,loc,target in [(1,(15,-24,12),(0,5,1)),(60,(12,-21,10),(0,6,1)),(120,(9,-18,8),(0,7,1))]:
 cam.location=loc; cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
 cam.keyframe_insert(data_path="location",frame=frame); cam.keyframe_insert(data_path="rotation_euler",frame=frame)

# V11: deterministic scene production extensions; no external assets required.
# Shot cameras and markers are retained in the editable scene.
for name,frame,loc,target,lens in [
 ("SHOT_01_ESTABLISH",1,(15,-24,12),(0,5,1),38),
 ("SHOT_02_POOL",41,(-12,-7,4),(-7,5,.3),45),
 ("SHOT_03_ALTAR",81,(4,2,3),(0,11,1),50)]:
 bpy.ops.object.camera_add(location=loc)
 c=bpy.context.object; c.name=name; c.data.lens=lens
 c.rotation_euler=(Vector(target)-c.location).to_track_quat("-Z","Y").to_euler()
 marker=scene.timeline_markers.new(name,frame=frame); marker.camera=c
scene.camera=bpy.data.objects["SHOT_01_ESTABLISH"]
# Soft atmospheric fill; scene remains lightweight.
bpy.ops.object.light_add(type="AREA",location=(0,-8,12))
fill=bpy.context.object; fill.name="CINEMA_FILL"; fill.data.energy=1800; fill.data.shape="DISK"; fill.data.size=12
fill.rotation_euler=(Vector((0,5,0))-fill.location).to_track_quat("-Z","Y").to_euler()
# Reusable scene metadata for game integration (Blender custom properties).
for name,loc,kind in [("SPAWN_PLAYER",(0,-10,0),"spawn"),("TRIGGER_WATER",(-7,5,0),"interaction"),("TRIGGER_ALTAR",(0,9,0),"interaction")]:
 bpy.ops.object.empty_add(type="PLAIN_AXES",location=loc)
 obj=bpy.context.object; obj.name=name; obj["joshua_kind"]=kind
# Mobile asset export excludes cameras, lights and markers; master retains them.
scene["joshua_pipeline"]="11"; scene["joshua_chapter"]="Rephidim"
scene.frame_set(1)



# V11: terrain and set dressing, grouped for editing; deterministic and lightweight.
# Keep original gameplay corridor and trigger coordinates unchanged.
import math
def group(name):
 c=bpy.data.collections.new(name); scene.collection.children.link(c); return c
terrain=group("V11 - Terrain details")
props=group("V11 - Camp details")
def move_to(o,c):
 for col in list(o.users_collection): col.objects.unlink(o)
 c.objects.link(o)
def mesh_patch(name,verts,faces,mat,col):
 me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
 o=bpy.data.objects.new(name,me); col.objects.link(o); o.data.materials.append(mat); return o
# Low relief ground outside the central playable corridor.
for side in (-1,1):
 for j in range(6):
  cx=side*(12+j%2*3); cy=-12+j*4.5
  verts=[]; faces=[]; n=7
  for y in range(n):
   for x in range(n):
    u=x/(n-1); v=y/(n-1)
    h=.018+.32*math.sin(math.pi*u)*math.sin(math.pi*v)*(0.8+0.2*rng.random())
    verts.append((cx+(u-.5)*5,cy+(v-.5)*4,h))
  for y in range(n-1):
   for x in range(n-1):
    a=y*n+x; faces.append((a,a+1,a+n+1,a+n))
  o=mesh_patch("DUNE_%d_%d"%(side,j),verts,faces,sand,terrain)
  for f in o.data.polygons: f.use_smooth=True
# Campfire ring, wood and pottery are visual dressing, not gameplay collision.
for i in range(10):
 a=2*math.pi*i/10
 o=rockobj("FIRE_RING_%02d"%i,(6+0.75*math.cos(a),-1+0.75*math.sin(a),.12),(.22,.18,.14),pale); move_to(o,props)
for i in range(3):
 o=cube("FIREWOOD_%02d"%i,(6,-1,.13+i*.07),(.95,.12,.12),wood); o.rotation_euler[2]=i*1.05; move_to(o,props)
# Tent ropes and stakes.
def rod(name,a,b,r,mat,col):
 a,b=Vector(a),Vector(b); d=b-a
 bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=r,depth=d.length,location=(a+b)/2)
 o=bpy.context.object; o.name=name; o.rotation_euler=d.to_track_quat("Z","Y").to_euler(); o.data.materials.append(mat); move_to(o,col)
for x in (7.6,12.4):
 for y in (2.6,7.4):
  xx=x+(-.8 if x<10 else .8); yy=y+(-.7 if y<5 else .7)
  rod("TENT_GUY", (x,y,2.1),(xx,yy,.08),.018,cloth,props)
  rod("TENT_STAKE",(xx,yy,0),(xx,yy,.25),.045,wood,props)
# Lighting and material variation; no external textures.
for mat,lo,hi in [(sand,(.32,.19,.09,1),(.64,.43,.23,1)),(rock,(.19,.08,.04,1),(.43,.23,.12,1)),(pale,(.38,.25,.14,1),(.68,.49,.29,1))]:
 nodes=mat.node_tree.nodes; links=mat.node_tree.links
 bs=nodes.get("Principled BSDF")
 noise=nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value=3.2; noise.inputs["Detail"].default_value=3
 ramp=nodes.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].color=lo; ramp.color_ramp.elements[1].color=hi
 links.new(noise.outputs["Fac"],ramp.inputs[0]); links.new(ramp.outputs["Color"],bs.inputs["Base Color"])
# Review budget: CPU-friendly preview samples; editable master retains full resolution.
scene.cycles.samples=8
scene.render.threads_mode="FIXED"; scene.render.threads=4
scene["joshua_pipeline"]="11"


# V12: production set dressing and gameplay metadata.
# Keep all additions outside the central route; deterministic, no external dependencies.
details=group("V12 - Story props")
def vessel(name,loc,scale):
 x,y,z=loc
 # Lathed pottery profile with a hollow lip.
 profile=[(0,.08),(.12,.1),(.22,.22),(.23,.36),(.15,.48),(.12,.53),(.15,.56),(.12,.57),(.10,.52)]
 verts=[]; faces=[]; n=12
 for rad,h in profile:
  for i in range(n):
   a=2*math.pi*i/n; verts.append((x+scale*rad*math.cos(a),y+scale*rad*math.sin(a),z+scale*h))
 for j in range(len(profile)-1):
  for i in range(n):
   a=j*n+i; b=j*n+(i+1)%n; faces.append((a,b,b+n,a+n))
 o=mesh_patch(name,verts,faces,rock,details)
 for p in o.data.polygons: p.use_smooth=True
 return o
for i in range(4): vessel("WATER_JAR_%02d"%i,(7.4+i*.45,2.1,.02),.8+i*.1)
for i in range(3): vessel("STORAGE_JAR_%02d"%i,(12.5,4+i*.6,.02),1.2)
# Cloth hanging at the rear of the tent, leaving its entrance open.
o=cube("TENT_REAR_PANEL",(10,7.32,1.15),(4.5,.045,1.85),cloth); move_to(o,details)
# Woven border strips and a low wooden bench.
for x in (8.9,11.1):
 o=cube("MAT_BORDER",(x,5,.065),(.08,2.4,.025),cloth); move_to(o,details)
o=cube("BENCH_SEAT",(11.3,6.3,.52),(1.4,.45,.12),wood); move_to(o,details)
for x in (10.8,11.8):
 o=cube("BENCH_LEG",(x,6.3,.25),(.12,.35,.5),wood); move_to(o,details)
# Game-facing collision proxies are exported separately, never rendered.
coll=group("V12 - Collision proxies")
for name,loc,dim in [
 ("COLLIDER_TENT",(10,5,1),(4.8,4.8,2)),
 ("COLLIDER_ALTAR",(0,11,.5),(3,2.4,1)),
 ("COLLIDER_POOL",(-7,5,.08),(5,3,.16))]:
 o=cube(name,loc,dim,pale); move_to(o,coll); o["joshua_kind"]="collision"; o.hide_render=True
# Gameplay route anchors, separate from visual geometry.
for name,loc in [("ROUTE_START",(0,-10,0)),("ROUTE_MID",(0,0,0)),("ROUTE_END",(0,8,0)),("INTERACT_JAR",(7.4,2.1,0))]:
 bpy.ops.object.empty_add(type="PLAIN_AXES",location=loc); o=bpy.context.object; o.name=name; move_to(o,details); o["joshua_kind"]="route"
scene["joshua_pipeline"]="12"

# V13: cinematic action layer. Stylized blocking rigs, not final character models.
cast=group("V13 - Character blocking")
def actor(name,origin,bodymat,offset):
 root=bpy.data.objects.new(name+"_ROOT",None); cast.objects.link(root)
 root.location=origin; root["joshua_kind"]="cinematic_actor"
 def part(n,loc,sc,mat):
  o=rockobj(name+"_"+n,loc,sc,mat); move_to(o,cast); o.parent=root
  return o
 part("ROBE",(0,0,1.0),(.34,.23,.64),bodymat)
 part("HEAD",(0,0,1.75),(.18,.17,.22),pale)
 part("HOOD",(0,.06,1.85),(.23,.21,.15),cloth)
 for side in (-1,1):
  part("ARM",(side*.35,0,1.15),(.13,.15,.43),bodymat)
  part("FOOT",(side*.16,-.07,.22),(.13,.23,.18),wood)
 for f,delta in [(1,0),(40,.35),(80,.7),(120,1)]:
  root.location=(origin[0]+offset[0]*delta,origin[1]+offset[1]*delta,origin[2])
  root.keyframe_insert(data_path="location",frame=f)
 return root
actor("JOSHUA_BLOCK",(-1,-6,0),red,(.4,3))
actor("ELDER_BLOCK",(1,-5,0),cloth,(-.3,2))
# Campfire glow and stylized flame geometry for cinematic previews.
flame=material("Fire amber",(.95,.22,.025),.45)
bs=flame.node_tree.nodes.get("Principled BSDF")
bs.inputs["Emission Color"].default_value=(1,.15,.015,1)
bs.inputs["Emission Strength"].default_value=2.5
for i in range(4):
 o=rockobj("FIRE_FLAME_%d"%i,(6+(i-1.5)*.12,-1,.34),(.13,.13,.35+i*.05),flame); move_to(o,cast)
bpy.ops.object.light_add(type="POINT",location=(6,-1,.8))
o=bpy.context.object; o.name="FIRE_GLOW"; o.data.energy=80; o.data.color=(1,.32,.08); o.data.shadow_soft_size=.6; move_to(o,cast)
scene["joshua_pipeline"]="13"

# V14: animation blocking and shot timing. Preserve editable roots.
# Character parts use local coordinates under their respective root.
for rootname in ("JOSHUA_BLOCK_ROOT","ELDER_BLOCK_ROOT"):
 root=bpy.data.objects.get(rootname)
 if root is None: continue
 prefix=rootname[:-5]
 for child in root.children:
  if "_ARM" not in child.name: continue
  base=child.rotation_euler.copy()
  for frame,angle in [(1,0),(20,.12),(40,-.12),(60,.12),(80,-.1),(100,.1),(120,0)]:
   child.rotation_euler=base
   child.rotation_euler[0]+=angle
   child.keyframe_insert(data_path="rotation_euler",frame=frame)
# Camera cuts: explicit markers bind shots to their intended frames.
# Frame 1-40: establishing; 41-80: water; 81-120: altar.
# Add named story beats for downstream game sequencing.
for name,frame in [("BEAT_01_ARRIVAL",1),("BEAT_02_WATER",41),("BEAT_03_ALTAR",81)]:
 scene.timeline_markers.new(name,frame=frame)
scene["joshua_pipeline"]="14"
scene["joshua_status"]="blocking_not_final"
scene["joshua_fps_target"]=30
# Keep preview render cost bounded on CPU-only machines.
scene.cycles.samples=8

# V15: chapter objective data in Blender Z-up coordinates.
import json
chapter={"version":15,"chapter":"rephidim","coordinates":"blender_z_up",
"spawn":[0,-10,0],"walk_bounds":[-12,12,-12,14],
"objectives":[
{"id":"arrival","position":[0,-4,0],"radius":1.5,"next":"water","text":"Follow the camp path."},
{"id":"water","position":[-7,5,0],"radius":2,"next":"altar","text":"Investigate the water."},
{"id":"altar","position":[0,9,0],"radius":2,"next":None,"text":"Reach the altar."}],
"shots":[{"id":"arrival","start":1,"end":40,"camera":"SHOT_01_ESTABLISH"},{"id":"water","start":41,"end":80,"camera":"SHOT_02_POOL"},{"id":"altar","start":81,"end":120,"camera":"SHOT_03_ALTAR"}],
"colliders":[{"id":"tent","center":[10,5,1],"size":[4.8,4.8,2]},{"id":"altar","center":[0,11,.5],"size":[3,2.4,1]}],"fps_target":30}
(out/"chapter_v15.json").write_text(json.dumps(chapter,indent=2),encoding="utf-8")
for item in chapter["objectives"]:
 o=bpy.data.objects.new("OBJECTIVE_"+item["id"].upper(),None); details.objects.link(o)
 o.location=item["position"]; o.empty_display_size=.35
 o["joshua_kind"]="objective"; o["objective_id"]=item["id"]; o["radius"]=item["radius"]
scene["joshua_pipeline"]="17"
scene["joshua_status"]="prototype_requires_game_runtime"


# V17: cinematic environment refinement and modular production assets.
# Preserve the original editable set, scene scale and objective coordinates.
from mathutils import Vector
import json
detail=group("V17 - Cinematic set dressing")
def rod17(name,a,b,r,mat):
 a,b=Vector(a),Vector(b); d=b-a
 bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=r,depth=d.length,location=(a+b)/2)
 o=bpy.context.object; o.name=name; o.rotation_euler=d.to_track_quat("Z","Y").to_euler()
 o.data.materials.append(mat); move_to(o,detail); return o
def bevel17(o,amount=.06):
 mod=o.modifiers.new("Soft worn edges","BEVEL"); mod.width=amount; mod.segments=2
 mod=o.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
# Layered altar capstones and carved grooves.
for i in range(6):
 x=-1.25+i*.5
 o=cube("ALTAR_CAPSTONE",(x,11,.99),(.48,1.65,.16),pale); move_to(o,detail); bevel17(o,.035)
for side in (-1,1):
 for i in range(5):
  x=side*(.5+i*.36)
  rod17("ALTAR_INLAY",(x,10.15,.99),(x,10.4,.99),.022,rock)
# Tent seams, hanging ties, and cross supports.
for y in (2.6,7.4):
 rod17("RIDGE_BEAM",(7.6,y,2.1),(10,y,3.2),.065,wood)
 rod17("RIDGE_BEAM",(10,y,3.2),(12.4,y,2.1),.065,wood)
rod17("RIDGE_BEAM",(10,2.6,3.2),(10,7.4,3.2),.08,wood)
for i in range(9):
 y=2.65+i*.57
 rod17("CANVAS_SEAM",(7.6,y,2.12),(10,y,3.22),.012,cloth)
 rod17("CANVAS_SEAM",(10,y,3.22),(12.4,y,2.12),.012,cloth)
# Ripple rings in pool, kept on the water surface.
for i in range(4):
 bpy.ops.mesh.primitive_torus_add(major_radius=.32+i*.24,minor_radius=.012,major_segments=32,minor_segments=6,location=(-7,5,.056))
 o=bpy.context.object; o.name="WATER_RIPPLE"; o.data.materials.append(water); move_to(o,detail)
# Small clusters of desert pebbles and vegetation away from the route.
drygrass=material("Dry grass",(.31,.26,.10))
for i in range(65):
 x=rng.uniform(-19,19); y=rng.uniform(-12,16)
 if abs(x)<5 or (-11<x<-3 and 2<y<8) or (6<x<14 and 1<y<9): continue
 for j in range(4):
  a=j*1.57+rng.uniform(-.4,.4)
  rod17("GRASS",(x,y,.02),(x+.15*math.cos(a),y+.15*math.sin(a),rng.uniform(.2,.45)),.018,drygrass)
# More physically plausible water and warm late-afternoon atmosphere.
bs=water.node_tree.nodes.get("Principled BSDF")
bs.inputs["Metallic"].default_value=.12
bs.inputs["Roughness"].default_value=.16
nodes=water.node_tree.nodes; links=water.node_tree.links
noise=nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value=7
bump=nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value=.15; bump.inputs["Distance"].default_value=.04
links.new(noise.outputs["Fac"],bump.inputs["Height"]); links.new(bump.outputs["Normal"],bs.inputs["Normal"])
scene.world.color=(.18,.22,.3)
scene.view_settings.view_transform="AgX"
scene.cycles.samples=24
scene.render.threads_mode="FIXED"; scene.render.threads=4
scene["joshua_pipeline"]="17"; scene["joshua_status"]="cinematic_prototype"

# V18: replace block figures with articulated, stylised production prototypes.
# Keep existing animated root transforms and shot layout.
cast18=group("V18 - Articulated cast")
skin18=material("Warm skin",(.36,.19,.105),.72)
hair18=material("Dark hair",(.065,.038,.022),.86)
leather18=material("Leather",(.15,.075,.035),.78)
gold18=material("Bronze",(.42,.25,.09),.38)
def oval18(name,loc,scale,mat,parent):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=(0,0,0))
 o=bpy.context.object; o.name=name; move_to(o,cast18); o.parent=parent
 o.location=loc; o.scale=scale; o.data.materials.append(mat)
 for p in o.data.polygons: p.use_smooth=True
 return o
def limb18(name,top,bottom,r1,r2,mat,parent):
 a,b=Vector(top),Vector(bottom); d=b-a
 bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=r2,radius2=r1,depth=d.length)
 o=bpy.context.object; o.name=name; move_to(o,cast18); o.parent=parent
 o.location=(a+b)/2; o.rotation_euler=d.to_track_quat("Z","Y").to_euler(); o.data.materials.append(mat)
 for p in o.data.polygons: p.use_smooth=True
 return o
for rootname,robe in [("JOSHUA_BLOCK_ROOT",red),("ELDER_BLOCK_ROOT",cloth)]:
 root=bpy.data.objects.get(rootname)
 if not root: continue
 for child in list(root.children): bpy.data.objects.remove(child,do_unlink=True)
 oval18("Torso",(0,0,1.28),(.29,.18,.39),robe,root)
 limb18("Woven tunic",(0,0,1.18),(0,0,.62),.25,.38,robe,root)
 limb18("Belt",(0,0,1.12),(0,0,1.03),.28,.29,leather18,root)
 oval18("Buckle",(0,-.27,1.08),(.09,.035,.06),gold18,root)
 oval18("Neck",(0,0,1.59),(.12,.12,.17),skin18,root)
 oval18("Head",(0,-.015,1.78),(.19,.17,.24),skin18,root)
 oval18("Hair",(0,.035,1.94),(.20,.18,.13),hair18,root)
 oval18("Nose",(0,-.18,1.78),(.055,.07,.065),skin18,root)
 for side in (-1,1):
  oval18("Eye",(side*.078,-.168,1.82),(.035,.018,.018),hair18,root)
  oval18("Ear",(side*.19,0,1.78),(.035,.055,.07),skin18,root)
  limb18("Sleeve",(side*.24,0,1.48),(side*.39,0,1.18),.15,.12,robe,root)
  limb18("Forearm",(side*.39,0,1.18),(side*.43,-.04,.91),.10,.075,skin18,root)
  oval18("Hand",(side*.43,-.04,.87),(.08,.07,.12),skin18,root)
  limb18("Leg",(side*.15,0,.72),(side*.16,0,.18),.13,.09,leather18,root)
  oval18("Sandal",(side*.16,-.08,.10),(.12,.23,.09),leather18,root)
 if rootname.startswith("ELDER"):
  oval18("Beard",(0,-.14,1.62),(.15,.10,.19),hair18,root)
scene["joshua_pipeline"]="19"
scene["joshua_status"]="articulated_prototype_not_final"

# V19: independent pivot animation for the stylised cast.
# Parent limb meshes to joint empties in local space, preserving their pose.
from mathutils import Vector
import json
for rootname in ("JOSHUA_BLOCK_ROOT","ELDER_BLOCK_ROOT"):
 root=bpy.data.objects.get(rootname)
 if not root: continue
 for side in (-1,1):
  for label,parts,pivot in [
   ("ARM",("Sleeve","Forearm","Hand"),(side*.24,0,1.48)),
   ("LEG",("Leg","Sandal"),(side*.15,0,.72))]:
   members=[o for o in list(root.children) if o.name.split(".")[0] in parts and o.location.x*side>0]
   joint=bpy.data.objects.new(rootname+"_"+label+("_L" if side<0 else "_R"),None)
   cast18.objects.link(joint); joint.parent=root; joint.location=pivot
   for o in members:
    loc=o.location.copy(); o.parent=joint; o.location=loc-Vector(pivot)
   for f,phase in [(1,0),(15,1),(30,0),(45,-1),(60,0),(75,1),(90,0),(105,-1),(120,0)]:
    joint.rotation_euler=(phase*side*(.18 if label=="LEG" else -.12),0,0)
    joint.keyframe_insert(data_path="rotation_euler",frame=f)
# Explicitly exclude collision proxies from visual export; supply them in metadata.
chapter=json.loads((out/"chapter_v15.json").read_text(encoding="utf-8"))
chapter["version"]=19
chapter["fps_target"]=30
chapter["frame_rate"]=30
chapter["duration_frames"]=120
chapter["coordinate_note"]="Blender Z-up; convert to engine coordinates on import"
chapter["colliders"].append({"id":"pool","center":[-7,5,.08],"size":[5,3,.16]})
chapter["status"]="prototype_requires_runtime_integration"
(out/"chapter_v19.json").write_text(json.dumps(chapter,indent=2),encoding="utf-8")
scene["joshua_pipeline"]="19"
scene["joshua_status"]="prototype_requires_runtime_integration"
# Export a master and a portable GLB. Render stills for visual review.
scene.frame_set(1); scene.camera=bpy.data.objects["SHOT_01_ESTABLISH"]
bpy.ops.wm.save_as_mainfile(filepath=str(out/"rephidim_v19.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in scene.objects:
 if (o.type=="MESH" and o.get("joshua_kind")!="collision") or (o.type=="EMPTY" and (o.get("joshua_kind")=="cinematic_actor" or "_BLOCK_ROOT_" in o.name)): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/"rephidim_v19.glb"),export_format="GLB",use_selection=True)
for marker in scene.timeline_markers:
 if marker.camera:
  scene.frame_set(marker.frame); scene.camera=marker.camera
  scene.render.resolution_percentage=60; scene.render.filepath=str(out/(marker.name+".png"))
  bpy.ops.render.render(write_still=True)
scene.frame_set(1); scene.camera=bpy.data.objects["SHOT_01_ESTABLISH"]
scene.render.filepath=str(out/"rephidim_v19.png"); bpy.ops.render.render(write_still=True)
print("JOSHUA_V19_OK")

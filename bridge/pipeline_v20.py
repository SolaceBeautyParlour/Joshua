import bpy, math, json, os
from pathlib import Path
from mathutils import Vector
out=Path(os.environ["JOSHUA_BRIDGE_OUTPUT"])
scene=bpy.context.scene
# Source is the locally generated, editable V19 master.
scene.render.engine="CYCLES"
scene.render.fps=30
scene.frame_start=1; scene.frame_end=120
scene.render.resolution_x=1280; scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.cycles.samples=32
scene.cycles.use_denoising=True
scene.render.image_settings.file_format="PNG"
scene.view_settings.view_transform="AgX"
def collection(name):
 c=bpy.data.collections.get(name)
 if not c:
  c=bpy.data.collections.new(name); scene.collection.children.link(c)
 return c
c=collection("V20 - Direction")
def link(o):
 for col in list(o.users_collection): col.objects.unlink(o)
 c.objects.link(o)
def camera(name,positions,focus,lens):
 data=bpy.data.cameras.new(name); o=bpy.data.objects.new(name,data); c.objects.link(o)
 data.lens=lens; data.clip_end=200
 for frame,loc in positions:
  o.location=loc; o.rotation_euler=(Vector(focus)-o.location).to_track_quat("-Z","Y").to_euler()
  o.keyframe_insert(data_path="location",frame=frame); o.keyframe_insert(data_path="rotation_euler",frame=frame)
 return o
shots=[
 ("V20_01_Arrival",1,40,[(1,(8,-14,6)),(40,(5,-10,4))],(0,-3,1),35),
 ("V20_02_Water",41,80,[(41,(-12,0,3.5)),(80,(-10,2,2.5))],(-7,5,.3),45),
 ("V20_03_Altar",81,120,[(81,(5,4,3.2)),(120,(3,7,2.6))],(0,11,1),40)]
# Remove old timeline markers so cuts are deterministic.
for m in list(scene.timeline_markers): scene.timeline_markers.remove(m)
for name,start,end,positions,focus,lens in shots:
 cam=camera(name,positions,focus,lens)
 marker=scene.timeline_markers.new(name,frame=start); marker.camera=cam
# Add restrained, editable lighting accents.
def area(name,loc,target,power,color,size):
 d=bpy.data.lights.new(name,"AREA"); d.energy=power; d.color=color; d.shape="DISK"; d.size=size
 o=bpy.data.objects.new(name,d); c.objects.link(o); o.location=loc
 o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()
area("V20 warm rim",(2,8,7),(0,0,0),1400,(1,.64,.34),5)
area("V20 water fill",(-9,3,5),(-7,5,0),500,(.48,.68,1),4)
# Animate independent joints with a bounded, readable motion cycle.
for rootname in ("JOSHUA_BLOCK_ROOT","ELDER_BLOCK_ROOT"):
 root=bpy.data.objects.get(rootname)
 if not root: continue
 for joint in root.children:
  if joint.type!="EMPTY" or not any(t in joint.name for t in ("_ARM_","_LEG_")): continue
  side=-1 if joint.name.endswith("_L") else 1
  amp=.24 if "_LEG_" in joint.name else -.19
  for f,phase in [(1,0),(10,1),(20,0),(30,-1),(40,0),(50,1),(60,0),(70,-1),(80,0),(90,1),(100,0),(110,-1),(120,0)]:
   joint.rotation_euler=(side*amp*phase,0,0); joint.keyframe_insert(data_path="rotation_euler",frame=f)
# Save editable master before rendering; no destructive changes to V19.
scene["joshua_pipeline"]="20"; scene["joshua_status"]="directed_prototype"
scene.frame_set(1); scene.camera=bpy.data.objects[shots[0][0]]
bpy.ops.wm.save_as_mainfile(filepath=str(out/"rephidim_v20.blend"))
manifest={"version":20,"fps":30,"frames":120,"status":"directed_prototype","shots":[]}
for name,start,end,*_ in shots:
 scene.frame_set(start); scene.camera=bpy.data.objects[name]
 scene.render.resolution_percentage=60
 scene.render.filepath=str(out/(name+".png"))
 bpy.ops.render.render(write_still=True)
 manifest["shots"].append({"id":name,"start":start,"end":end,"camera":name})
(out/"cinematic_v20.json").write_text(json.dumps(manifest,indent=2),encoding="utf-8")
print("JOSHUA_V20_OK")

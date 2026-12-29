"""Joshua V5 pipeline: reusable lightweight asset and cinematic kit."""
import bpy, math, os, json
from mathutils import Vector
from pathlib import Path
out=Path(os.environ["JOSHUA_BRIDGE_OUTPUT"]); out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
def material(name,c):
 m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); m.use_nodes=True
 m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(*c,1)
 return m
sand=material("Sand",(.55,.34,.18)); stone=material("Sandstone",(.38,.19,.09))
cloth=material("Linen",(.72,.61,.43)); skin=material("Skin",(.32,.17,.09))
def finish(o,name,mat):
 o.name=name
 if mat: o.data.materials.append(mat)
 return o
def cube(name,loc,scale,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=scale
 return finish(o,name,mat)
def sphere(name,loc,scale,mat):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=loc)
 o=bpy.context.object; o.scale=scale; return finish(o,name,mat)
cube("GROUND",(0,0,-.1),(40,40,.2),sand)
import random
rng=random.Random(41)
for i in range(12):
 x=-18+i*3.3
 sphere("CLIFF_%02d"%i,(x,16,2),(3,3,3+rng.random()*3),stone)
# Tent roof, simple low-cost geometry
verts=[(-2,-2,0),(2,-2,0),(0,-2,2.4),(-2,2,0),(2,2,0),(0,2,2.4)]
faces=[(0,3,5,2),(2,5,4,1),(0,2,1),(3,4,5)]
me=bpy.data.meshes.new("Tent"); me.from_pydata(verts,[],faces); me.update()
ob=bpy.data.objects.new("TENT",me); bpy.context.collection.objects.link(ob); ob.location=(7,6,0); ob.data.materials.append(cloth)
# Basic articulated character proxy, not a production character.
bpy.ops.object.armature_add(location=(0,0,0)); rig=bpy.context.object; rig.name="CHARACTER_RIG"
bpy.ops.object.mode_set(mode="EDIT")
bone=rig.data.edit_bones[0]; bone.name="Torso"; bone.head=(0,0,.8); bone.tail=(0,0,1.5)
for name,head,tail in [("Head",(0,0,1.5),(0,0,1.9)),("Arm.L",(.2,0,1.4),(.55,0,1.0)),("Arm.R",(-.2,0,1.4),(-.55,0,1.0)),("Leg.L",(.13,0,.8),(.13,0,0)),("Leg.R",(-.13,0,.8),(-.13,0,0))]:
 b=rig.data.edit_bones.new(name); b.head=head; b.tail=tail; b.parent=bone
bpy.ops.object.mode_set(mode="OBJECT")
parts=[("Torso",(0,0,1.15),(.45,.28,.5),cloth),("Head",(0,0,1.75),(.22,.22,.25),skin),("Arm.L",(.38,0,1.2),(.15,.15,.36),skin),("Arm.R",(-.38,0,1.2),(.15,.15,.36),skin),("Leg.L",(.15,0,.45),(.14,.15,.43),cloth),("Leg.R",(-.15,0,.45),(.14,.15,.43),cloth)]
for name,loc,sc,ma in parts:
 o=sphere("BODY_"+name,loc,sc,ma); bpy.context.view_layer.objects.active=rig
 # Preserve world transform while parenting rigid pieces to bones.
 world=o.matrix_world.copy(); o.parent=rig; o.parent_type="BONE"; o.parent_bone=name; o.matrix_world=world
for frame,angle in [(1,0),(13,.45),(25,0)]:
 for name,sign in [("Leg.L",1),("Leg.R",-1),("Arm.L",-1),("Arm.R",1)]:
  p=rig.pose.bones[name]; p.rotation_mode="XYZ"; p.rotation_euler[0]=sign*angle; p.keyframe_insert(data_path="rotation_euler",frame=frame)
scene=bpy.context.scene; scene.frame_start=1; scene.frame_end=25; scene.frame_set(1)
if rig.animation_data and rig.animation_data.action: rig.animation_data.action.name="Walk_Prototype"
bpy.ops.object.camera_add(location=(25,-32,23)); cam=bpy.context.object
cam.name="CINEMATIC_CAMERA"; cam.rotation_euler=(Vector((0,4,1))-cam.location).to_track_quat("-Z","Y").to_euler(); scene.camera=cam
cam.data.lens=35; cam.keyframe_insert(data_path="location",frame=1)
cam.location=(20,-28,18); cam.rotation_euler=(Vector((0,4,1))-cam.location).to_track_quat("-Z","Y").to_euler()
cam.keyframe_insert(data_path="location",frame=25); cam.keyframe_insert(data_path="rotation_euler",frame=25)
bpy.ops.object.light_add(type="AREA",location=(-8,-10,20)); bpy.context.object.data.energy=5000; bpy.context.object.data.size=15
scene.frame_set(1); scene.render.engine="BLENDER_WORKBENCH"; scene.display.shading.color_type="MATERIAL"
scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=str(out/"joshua_pipeline.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in scene.objects:
 if o.type in {"MESH","ARMATURE"}: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/"joshua_pipeline.glb"),export_format="GLB",use_selection=True,export_animations=True)
scene.render.filepath=str(out/"joshua_pipeline.png"); bpy.ops.render.render(write_still=True)
print("JOSHUA_PIPELINE_OK")

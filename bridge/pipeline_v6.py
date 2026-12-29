"""Joshua V6: bounded procedural Rephidim cinematic kit. No external inputs."""
import bpy, math, random, os
from pathlib import Path
from mathutils import Vector
out=Path(os.environ["JOSHUA_BRIDGE_OUTPUT"])
out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng=random.Random(27)
def mat(name,c,rough=.8):
 m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); m.use_nodes=True
 p=m.node_tree.nodes.get("Principled BSDF"); p.inputs["Base Color"].default_value=(*c,1); p.inputs["Roughness"].default_value=rough
 return m
sand=mat("Sand",(.48,.30,.16)); rock=mat("Rock",(.32,.15,.075)); pale=mat("Pale stone",(.53,.32,.18))
wood=mat("Wood",(.16,.075,.032)); linen=mat("Linen",(.68,.55,.36)); water=mat("Water",(.07,.32,.38),.2)
def finish(o,n,m):
 o.name=n; o.data.materials.append(m); return o
def cube(n,loc,dim,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=dim; return finish(o,n,m)
def rockmesh(n,loc,scale,m):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=loc); o=bpy.context.object; o.scale=scale; o.rotation_euler[2]=rng.uniform(-.5,.5); return finish(o,n,m)
cube("GROUND",(0,0,-.18),(65,65,.35),sand)
for i in range(22):
 x=-29+i*2.8
 rockmesh("CLIFF_%02d"%i,(x,20+rng.uniform(-1,1),2.5),(3.8,4,rng.uniform(4,8)),rock)
for side in (-1,1):
 for i in range(10):
  rockmesh("SIDE_%d_%d"%(side,i),(side*23,-13+i*3,1),(3,3,rng.uniform(2,5)),pale)
for i in range(32):
 x=rng.uniform(-19,19); y=rng.uniform(-13,16)
 if abs(x)<4: continue
 rockmesh("SCATTER_%02d"%i,(x,y,.12),(rng.uniform(.25,.8),rng.uniform(.3,.8),rng.uniform(.2,.6)),pale)
cube("WATER_POOL",(-7,5,.025),(5,3,.04),water)
for i in range(9):
 a=2*math.pi*i/9
 rockmesh("POOL_EDGE_%02d"%i,(-7+2.7*math.cos(a),5+1.7*math.sin(a),.12),(.55,.5,.35),rock)
# Open tent: fabric roof and poles
for x in (8,12):
 for y in (3,7):
  cube("TENT_POLE",(x,y,1.1),(.12,.12,2.2),wood)
verts=[(7.6,2.6,2.1),(12.4,2.6,2.1),(10,2.6,3.2),(7.6,7.4,2.1),(12.4,7.4,2.1),(10,7.4,3.2)]
me=bpy.data.meshes.new("Canvas"); me.from_pydata(verts,[],[(0,3,5,2),(2,5,4,1)]); me.update()
o=bpy.data.objects.new("TENT_ROOF",me); bpy.context.collection.objects.link(o); o.data.materials.append(linen)
for i in range(4):
 cube("ALTAR_STEP_%d"%i,(0,11,.12+i*.23),(3-i*.35,2.4-i*.25,.24),pale)
# Camera and lights are cinematic only; not exported to the game.
scene=bpy.context.scene
scene.render.engine="CYCLES"; scene.cycles.samples=16
scene.cycles.use_denoising=True
scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.world.color=(.16,.16,.16)
bpy.ops.object.light_add(type="SUN",location=(-12,-10,18)); sun=bpy.context.object
sun.rotation_euler=(math.radians(30),math.radians(-25),math.radians(-35)); sun.data.energy=3; sun.data.color=(1,.78,.52); sun.data.angle=.12
bpy.ops.object.camera_add(location=(15,-24,12)); cam=bpy.context.object; scene.camera=cam
cam.data.lens=38
def aim(loc,target):
 cam.location=loc; cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
aim((15,-24,12),(0,5,1)); cam.keyframe_insert(data_path="location",frame=1); cam.keyframe_insert(data_path="rotation_euler",frame=1)
aim((11,-20,9),(0,6,1)); cam.keyframe_insert(data_path="location",frame=120); cam.keyframe_insert(data_path="rotation_euler",frame=120)
scene.frame_start=1; scene.frame_end=120; scene.render.fps=24; scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/"rephidim.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in scene.objects:
 if o.type=="MESH": o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/"rephidim.glb"),export_format="GLB",use_selection=True)
scene.render.filepath=str(out/"rephidim.png")
bpy.ops.render.render(write_still=True)
print("JOSHUA_V6_OK")

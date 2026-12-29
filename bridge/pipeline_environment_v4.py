"""Joshua pipeline V4: deterministic lightweight environment generator."""
import bpy, math, os, json
from mathutils import Vector
from pathlib import Path
out=Path(os.environ["JOSHUA_BRIDGE_OUTPUT"])
out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
def mat(name,c):
    m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); return m
sand=mat("Sand",(.53,.32,.15)); rock=mat("Sandstone",(.38,.19,.09)); dark=mat("Shadow rock",(.24,.12,.07))
def mesh(name,verts,faces,material):
    data=bpy.data.meshes.new(name); data.from_pydata(verts,[],faces); data.update()
    ob=bpy.data.objects.new(name,data); bpy.context.collection.objects.link(ob); ob.data.materials.append(material); return ob
# Ground is flat for compatibility with the existing game movement.
mesh("GROUND", [(-20,-20,0),(20,-20,0),(20,20,0),(-20,20,0)],[(0,1,2,3)],sand)
# Simple faceted, deterministic sandstone formations along the perimeter.
import random
rng=random.Random(41)
def cliff(name,x,y,r,h):
    n=7; verts=[]
    for z,scale in [(0,1),(h*.55,.86),(h,.56)]:
        for i in range(n):
            a=2*math.pi*i/n; q=r*scale*rng.uniform(.85,1.15)
            verts.append((x+q*math.cos(a),y+q*math.sin(a),z))
    faces=[]
    for j in range(2):
        for i in range(n):
            a=j*n+i; b=j*n+(i+1)%n; faces.append((a,b,b+n,a+n))
    faces.append(tuple(range(2*n,3*n)))
    return mesh(name,verts,faces,rock)
for i in range(7):
    cliff("COLLIDER_cliff_%02d"%i,-17+i*5.5,16,3.5,6+rng.random()*4)
for side in (-1,1):
    for i in range(4):
        cliff("COLLIDER_side_%s_%s"%(side,i),side*18,-12+i*7,2.8,4+rng.random()*3)
# Camera and lighting are preview-only; excluded from GLB.
bpy.ops.object.camera_add(location=(27,-34,25))
cam=bpy.context.object; cam.name="PREVIEW_camera"; cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'; cam.data.ortho_scale=52; bpy.context.scene.camera=cam
bpy.ops.object.light_add(type='AREA',location=(-10,-12,22))
light=bpy.context.object; light.name="PREVIEW_light"; light.data.energy=4500; light.data.shape='DISK'; light.data.size=18
light.rotation_euler=(Vector((0,0,0))-light.location).to_track_quat('-Z','Y').to_euler()
scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.light='STUDIO'; scene.display.shading.color_type='MATERIAL'
scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
bpy.ops.wm.save_as_mainfile(filepath=str(out/"pipeline_environment.blend"))
bpy.ops.object.select_all(action='DESELECT')
for ob in scene.objects:
    if ob.type=='MESH': ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/"pipeline_environment.glb"),export_format='GLB',use_selection=True,export_cameras=False,export_lights=False)
scene.render.filepath=str(out/"pipeline_environment.png")
bpy.ops.render.render(write_still=True)
print("JOSHUA_ASSET_RESULT="+json.dumps({"ok":True,"blender_version":bpy.app.version_string,"files":["pipeline_environment.blend","pipeline_environment.glb","pipeline_environment.png"],"mesh_count":sum(o.type=="MESH" for o in scene.objects)}))

import bpy, math, os, json
from mathutils import Vector
out=os.environ["JOSHUA_BRIDGE_OUTPUT"]
os.makedirs(out,exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
def mat(name,c):
 m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); m.use_nodes=True
 m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(*c,1)
 return m
sand=mat("Warm sandstone",(.48,.29,.14))
rock=mat("Weathered stone",(.30,.20,.13))
def mesh(name,verts,faces,material):
 m=bpy.data.meshes.new(name); m.from_pydata(verts,[],faces); m.update()
 o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); o.data.materials.append(material); return o
n=33; verts=[]; faces=[]
for j in range(n):
 for i in range(n):
  x=(i-16)*0.75; y=(j-16)*0.75
  z=0.12*math.sin(x*.45)*math.cos(y*.32)+0.06*math.sin(y*.8+x*.2)
  verts.append((x,y,z))
for j in range(n-1):
 for i in range(n-1):
  a=j*n+i; faces.append((a,a+1,a+n+1,a+n))
o=mesh("Terrain_24m",verts,faces,sand)
for p in o.data.polygons: p.use_smooth=True
o["collision"]="mesh"; o["units"]="meters"
for i in range(7):
 x=-8+i*2.6; y=8+math.sin(i*2)*.5
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(x,y,.35))
 o=bpy.context.object; o.name="Rock_%02d"%i; o.scale=(1.3,.85,.7); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(rock); o["collision"]="convex"
bpy.ops.object.select_all(action="SELECT")
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,"chapter1_terrain_prototype.blend"))
bpy.ops.export_scene.gltf(filepath=os.path.join(out,"chapter1_terrain_prototype.glb"),export_format="GLB",export_extras=True)
print("JOSHUA_ASSET_RESULT="+json.dumps({"ok":True,"blend":"chapter1_terrain_prototype.blend","glb":"chapter1_terrain_prototype.glb","objects":len(bpy.context.scene.objects)}))

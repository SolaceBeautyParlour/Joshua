import bpy, os, json, math
from pathlib import Path
from mathutils import Vector
out=Path(os.environ["JOSHUA_BRIDGE_OUTPUT"])
scene=bpy.context.scene
# V21: finish the directed V20 scene; retain all V19/V20 content.
scene.frame_set(1)
scene.render.fps=30
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.cycles.use_denoising=True
scene["joshua_pipeline"]="21"
scene["joshua_status"]="production_prototype_requires_playtest"
# Separate character facial details from environment; parent to existing heads.
heads=[o for o in scene.objects if o.type=="MESH" and o.name.split(".")[0]=="Head"]
for head in heads:
 root=head.parent
 if not root: continue
 def feature(name,loc,scale,mat):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8)
  o=bpy.context.object; o.name=name; o.parent=root; o.location=loc; o.scale=scale
  if mat: o.data.materials.append(mat)
  for p in o.data.polygons: p.use_smooth=True
  return o
 dark=bpy.data.materials.get("Dark hair")
 for side in (-1,1):
  brow=feature("V21_Brow",(side*.075,-.174,1.86),(.055,.012,.012),dark)
  brow.rotation_euler[1]=side*.12
 feature("V21_Mouth",(0,-.176,1.69),(.055,.012,.012),dark)
# Export all visual objects and animation hierarchy, not lights or cameras.
bpy.ops.object.select_all(action="DESELECT")
for o in scene.objects:
 if o.type in {"MESH","EMPTY"} and o.get("joshua_kind")!="collision":
  o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/"rephidim_v21.glb"),export_format="GLB",use_selection=True,export_animations=True,export_frame_range=True)
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/"rephidim_v21.blend"))
manifest=json.loads((out/"cinematic_v20.json").read_text())
manifest.update({"version":21,"status":"production_prototype_requires_playtest","asset":"rephidim_v21.glb","coordinates":"Blender Z-up; glTF exporter converts to Y-up","chapter":"rephidim","fps":30})
manifest["objectives"]=json.loads((out.parent/"v19"/"chapter_v19.json").read_text())["objectives"]
manifest["colliders"]=json.loads((out.parent/"v19"/"chapter_v19.json").read_text())["colliders"]
(out/"manifest_v21.json").write_text(json.dumps(manifest,indent=2))
print("JOSHUA_V21_OK")

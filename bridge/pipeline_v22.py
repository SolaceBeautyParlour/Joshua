import bpy, os, json, math
from pathlib import Path
from mathutils import Vector
out=Path(os.environ["JOSHUA_BRIDGE_OUTPUT"])
scene=bpy.context.scene
scene["joshua_pipeline"]="22"
scene["joshua_status"]="final_batch_candidate"
scene.render.engine="CYCLES"
scene.cycles.samples=32
scene.cycles.use_denoising=True
scene.render.fps=30
scene.frame_start=1; scene.frame_end=120
scene.render.resolution_x=1280; scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.render.film_transparent=False
scene.render.threads_mode="FIXED"; scene.render.threads=4
# Preserve the editable scene and export before rendering.
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/"rephidim_v22.blend"))
bpy.ops.object.select_all(action="DESELECT")
for o in scene.objects:
 if o.type in {"MESH","EMPTY","CAMERA"} and o.get("joshua_kind")!="collision": o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/"rephidim_v22.glb"),export_format="GLB",use_selection=True,export_animations=True,export_frame_range=True,export_cameras=True)
shots=json.loads((out/"manifest_v21.json").read_text())["shots"]
frames=out/"frames"; frames.mkdir(exist_ok=True)
# Render every frame, not just a still per shot. Resume existing valid PNGs.
for f in range(1,121):
 shot=next((s for s in shots if s["start"]<=f<=s["end"]),None)
 if not shot: raise RuntimeError("Missing camera for frame "+str(f))
 scene.frame_set(f); scene.camera=bpy.data.objects[shot["camera"]]
 target=frames/("%04d.png"%f)
 if target.exists() and target.read_bytes()[:8]==b"\x89PNG\r\n\x1a\n": continue
 scene.render.filepath=str(target)
 bpy.ops.render.render(write_still=True)
 print("FRAME",f,"/120",flush=True)
scene.frame_set(1)
print("JOSHUA_V22_OK",flush=True)

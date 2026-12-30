"""V23: short cinematic review of the staged rigged character on the V22 master."""
import bpy, json, math, os, time
from pathlib import Path
from mathutils import Vector

out = Path(os.environ["JOSHUA_BRIDGE_OUTPUT"])
scene = bpy.context.scene
scene.frame_set(1)
model = out / "peasant.glb"
donor = out / "human-base.glb"
if not model.is_file() or not donor.is_file() or not (out / "man.glb").is_file():
    raise RuntimeError("Missing staged character or animation donor")

def import_model(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    objects = set(bpy.data.objects) - before
    meshes = [o for o in objects if o.type == "MESH"]
    rigs = [o for o in objects if o.type == "ARMATURE"]
    if not meshes or len(rigs) != 1:
        raise RuntimeError("Expected meshes and one armature in " + str(path))
    return objects, meshes, rigs[0]

imported, meshes, rig = import_model(model)
# The Quaternius clothing asset is headless. Attach its matching male head.
head_objects, head_meshes, head_rig = import_model(out / "man.glb")
bpy.context.view_layer.update()
for obj in head_meshes:
    world = obj.matrix_world.copy()
    obj.parent = rig
    obj.matrix_world = world
    for modifier in obj.modifiers:
        if modifier.type == "ARMATURE":
            modifier.object = rig
for obj in head_objects - set(head_meshes):
    bpy.data.objects.remove(obj, do_unlink=True)
imported.update(head_meshes)
meshes.extend(head_meshes)
bpy.context.view_layer.update()
points = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector(tuple(min(p[i] for p in points) for i in range(3)))
hi = Vector(tuple(max(p[i] for p in points) for i in range(3)))
height = hi.z - lo.z
if not math.isfinite(height) or height < 0.01:
    raise RuntimeError("Invalid candidate bounds")
scale = 1.8 / height
collection = bpy.data.collections.new("V23 - Character review")
scene.collection.children.link(collection)
motion = bpy.data.objects.new("V23_Character_Motion", None)
collection.objects.link(motion)
normal = bpy.data.objects.new("V23_Character_Alignment", None)
collection.objects.link(normal)
normal.parent = motion
for obj in imported:
    if obj.parent not in imported:
        obj.parent = normal
angle = float(os.environ.get("JOSHUA_CHARACTER_YAW", "0"))
from mathutils import Matrix
center = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
normal.matrix_basis = Matrix.Rotation(math.radians(angle), 4, "Z") @ Matrix.Scale(scale, 4) @ Matrix.Translation(-center)

hero = bpy.data.objects.get("JOSHUA_BLOCK_ROOT")
if hero is None:
    raise RuntimeError("V22 Joshua placeholder root not found")
for root in [hero, bpy.data.objects.get("ELDER_BLOCK_ROOT")]:
    if root:
        for obj in [root, *root.children_recursive]:
            obj.hide_render = True
            obj.hide_viewport = True
for frame, pos in [(1, (-1,-6,-.7)), (40, (-.6,-3,-.7)), (120, (-.6,-3,-.7))]:
    motion.location = pos
    motion.keyframe_insert(data_path="location", frame=frame)

# Transfer rotation changes between corresponding rest-pose bone axes.
# Translation stays on the staging root to avoid duplicate root motion.
donor_objects, _, donor_rig = import_model(donor)
source_anim = donor_rig.animation_data_create()
for track in source_anim.nla_tracks:
    track.mute = True
target_anim = rig.animation_data_create()
target_anim.action = None
for track in target_anim.nla_tracks:
    track.mute = True
source_bones = donor_rig.data.bones
pairs = []
for target in rig.data.bones:
    source = source_bones.get(target.name) or source_bones.get(target.name.lower())
    if source is None:
        source = next((b for b in source_bones if b.name.lower() == target.name.lower()), None)
    if source and target.name.lower() != "root":
        correction = target.matrix_local.to_quaternion().inverted() @ source.matrix_local.to_quaternion()
        pairs.append((source.name, target.name, correction))
if len(pairs) < 20:
    raise RuntimeError("Insufficient matching rig bones: " + str(len(pairs)))
for clip, first, last, period in [("walk",1,40,31), ("idle",41,120,74)]:
    action = bpy.data.actions.get(clip)
    if action is None:
        raise RuntimeError("Missing donor clip: " + clip)
    source_anim.action = action
    baked = bpy.data.actions.new("V23_" + clip)
    target_anim.action = baked
    for frame in range(first, last + 1):
        scene.frame_set(1 + (frame-first) % period)
        for src, dst, correction in pairs:
            source_q = donor_rig.pose.bones[src].matrix_basis.to_quaternion()
            target = rig.pose.bones[dst]
            target.rotation_mode = "QUATERNION"
            target.rotation_quaternion = correction @ source_q @ correction.inverted()
            target.keyframe_insert(data_path="rotation_quaternion", frame=frame)
    target_anim.action = None
    track = target_anim.nla_tracks.new()
    track.name = "V23_" + clip
    strip = track.strips.new("V23_" + clip, first, baked)
    if getattr(baked, "slots", []):
        strip.action_slot = baked.slots[0]
    strip.extrapolation = "NOTHING"
for obj in donor_objects:
    bpy.data.objects.remove(obj, do_unlink=True)
scene.frame_set(1)
def camera(name, start, end, target, lens, first, last):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    obj = bpy.data.objects.new(name, data)
    collection.objects.link(obj)
    for f, pos in [(first, start), (last, end)]:
        obj.location = pos
        obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
        obj.keyframe_insert(data_path="location", frame=f)
        obj.keyframe_insert(data_path="rotation_euler", frame=f)
    return obj

shots = [
    ("arrival", 20, camera("V23_Arrival", (-3.5,-7.5,1.5), (-2.5,-6.5,1.4), (-.8,-4.5,.55), 36, 1, 40)),
    ("water", 60, camera("V23_Water", (-11,1,2.1), (-10,2,1.6), (-7,5,.25), 48, 41, 80)),
    ("altar", 100, camera("V23_Altar", (4,5,2.2), (3,7,1.8), (0,11,.8), 45, 81, 120)),
]
# Replace inherited camera markers so Blender cannot override the review cameras.
for marker in list(scene.timeline_markers):
    if marker.camera:
        scene.timeline_markers.remove(marker)
for name, frame, cam in shots:
    marker = scene.timeline_markers.new("V23_" + name, frame=1 if name == "arrival" else 41 if name == "water" else 81)
    marker.camera = cam
# Keep the original set lighting, adding a soft warm key for the character review.
light = bpy.data.lights.new("V23_Character_Key", "AREA")
light.energy = 350
light.color = (1.0, .78, .56)
light.shape = "DISK"
light.size = 3
lamp = bpy.data.objects.new("V23_Character_Key", light)
collection.objects.link(lamp)
lamp.location = (1, -8, 3.5)
lamp.rotation_euler = (Vector((-1,-5,1.2))-lamp.location).to_track_quat("-Z","Y").to_euler()
scene.render.engine = "CYCLES"
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.render.threads_mode = "FIXED"
scene.render.threads = 4
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene["joshua_pipeline"] = "23"
scene["joshua_status"] = "character_review_pending"
scene.frame_set(1)
scene.camera = shots[0][2]
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out / "rephidim_v23_review.blend"))
report = {"version": 23, "status": "requires_visual_review", "mesh_count": len(meshes),
          "armature_count": 1, "retargeted_bones": len(pairs), "source_height": height, "scale": scale,
          "yaw_degrees": angle, "previews": [], "main_modified": False,
          "limitations": ["Character placement and animation require visual review. Gameplay integration is pending."]}
for name, frame, cam in shots:
    scene.frame_set(frame)
    scene.camera = cam
    target = out / ("preview_" + name + ".png")
    scene.render.filepath = str(target)
    start = time.monotonic()
    bpy.ops.render.render(write_still=True)
    report["previews"].append({"shot": name, "frame": frame, "file": target.name,
                               "seconds": round(time.monotonic()-start, 2)})
(out / "v23-result.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
print("JOSHUA_V23_OK", flush=True)

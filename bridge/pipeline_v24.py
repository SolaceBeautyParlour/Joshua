"""Joshua V24: directed cinematic performance review on the V23 master."""
import bpy, math, json, os, time
from pathlib import Path
from mathutils import Vector, Quaternion

out = Path(os.environ["JOSHUA_BRIDGE_OUTPUT"])
out.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
rig = bpy.data.objects["Armature"]
motion = bpy.data.objects["V23_Character_Motion"]
bones = list(rig.pose.bones)
mesh_objects = [o for o in rig.children_recursive if o.type == "MESH"]
if not mesh_objects:
    raise RuntimeError("Character meshes missing")
# Cache the V23 retargeted poses before replacing the animation.
def sample(frame):
    scene.frame_set(frame)
    return {b.name: b.matrix_basis.to_quaternion().copy() for b in bones}
walk = [sample(f) for f in range(1, 32)]
idle = [sample(f) for f in range(45, 75)]
rig.animation_data_clear()
motion.animation_data_clear()

def smooth(x):
    x = max(0.0, min(1.0, x))
    return x*x*(3-2*x)

def aim_bone(name, direction, strength, facing):
    b = rig.pose.bones.get(name)
    if not b or strength <= 0:
        return
    bpy.context.view_layer.update()
    world = rig.matrix_world @ b.matrix
    current = (world.to_quaternion() @ Vector((0,1,0))).normalized()
    desired = (facing @ Vector(direction)).normalized()
    delta = current.rotation_difference(desired)
    delta = Quaternion().slerp(delta, min(1, strength))
    basis = world.to_quaternion()
    b.rotation_mode = "QUATERNION"
    b.rotation_quaternion = b.rotation_quaternion @ basis.inverted() @ delta @ basis
    bpy.context.view_layer.update()

def turn_bone(name, axis, radians, facing):
    b = rig.pose.bones.get(name)
    if not b or abs(radians) < 1e-6:
        return
    bpy.context.view_layer.update()
    basis = (rig.matrix_world @ b.matrix).to_quaternion()
    delta = Quaternion((facing @ Vector(axis)).normalized(), radians)
    b.rotation_mode = "QUATERNION"
    b.rotation_quaternion = b.rotation_quaternion @ basis.inverted() @ delta @ basis
    bpy.context.view_layer.update()

# Each shot has its own route and acting beat. Cuts reset the staging position.
shots = [
    {"name":"arrival", "first":1, "last":32, "start":(-1,-6), "end":(-1,-4.2)},
    {"name":"water", "first":33, "last":64, "start":(-7,.7), "end":(-7,2.0)},
    {"name":"altar", "first":65, "last":96, "start":(0,7.1), "end":(0,8.7)},
]
previous = {}
ground_samples = []
for shot in shots:
    for frame in range(shot["first"], shot["last"]+1):
        local = frame-shot["first"]
        t = local/31
        walk_weight = 1-smooth((local-(22 if shot["name"]=="arrival" else 4))/(9 if shot["name"]=="arrival" else 8))
        pose = walk[int(local*1.25)%len(walk)]
        rest = idle[local%len(idle)]
        scene.frame_set(frame)
        # All routes face +Y. A small shoulder turn anticipates the next beat.
        yaw = math.pi + (0.07*math.sin(t*math.pi) if shot["name"]=="arrival" else 0)
        facing = Quaternion((0,0,1), yaw)
        travel = smooth(local/(25 if shot["name"]=="arrival" else 9))
        sx,sy=shot["start"]; ex,ey=shot["end"]
        motion.location=(sx+(ex-sx)*travel, sy+(ey-sy)*travel, -.7)
        motion.rotation_mode="QUATERNION"; motion.rotation_quaternion=facing
        for b in bones:
            q = rest[b.name].slerp(pose[b.name], walk_weight)
            b.rotation_mode="QUATERNION"; b.rotation_quaternion=q
        bpy.context.view_layer.update()
        if shot["name"]=="arrival":
            turn_bone("Head",(0,0,1), -.28*math.sin(math.pi*t), facing)
            turn_bone("spine_03",(1,0,0), .055*walk_weight, facing)
        elif shot["name"]=="water":
            reach=smooth((local-7)/12)*(1-.55*smooth((local-25)/6))
            turn_bone("spine_01",(1,0,0), .34*reach, facing)
            turn_bone("spine_03",(1,0,0), .15*reach, facing)
            turn_bone("Head",(1,0,0), .42*reach, facing)
            aim_bone("upperarm_r",(-.20,-.72,-.67),reach,facing)
            aim_bone("lowerarm_r",(-.05,-.55,-.83),reach,facing)
            turn_bone("hand_r",(1,0,0),.13*reach,facing)
        else:
            lift=smooth((local-7)/15)*(1-.12*smooth((local-27)/4))
            turn_bone("Head",(1,0,0),-.15*lift,facing)
            turn_bone("spine_03",(1,0,0),-.06*lift,facing)
            for side,label in [(1,"l"),(-1,"r")]:
                aim_bone("upperarm_"+label,(side*.25,-.72,-.22),lift,facing)
                aim_bone("lowerarm_"+label,(-side*.32,-.56,.76),lift,facing)
        # Ground the evaluated skinned feet. The small correction follows the pose.
        bpy.context.view_layer.update()
        deps=bpy.context.evaluated_depsgraph_get()
        low=1e9
        for obj in mesh_objects:
            if not ("Feet" in obj.name or "Boots" in obj.name):
                continue
            ev=obj.evaluated_get(deps); me=ev.to_mesh()
            if me and me.vertices:
                low=min(low,min((ev.matrix_world @ v.co).z for v in me.vertices))
            ev.to_mesh_clear()
        if low < 1e8:
            motion.location.z -= low
            ground_samples.append(round(low,4))
        motion.keyframe_insert(data_path="location",frame=frame)
        motion.keyframe_insert(data_path="rotation_quaternion",frame=frame)
        for b in bones:
            q=b.rotation_quaternion.copy()
            if b.name in previous:
                q.make_compatible(previous[b.name])
            previous[b.name]=q.copy()
            b.rotation_quaternion=q
            b.keyframe_insert(data_path="rotation_quaternion",frame=frame)
rig.animation_data.action.name="V24_Directed_Performance"
motion.animation_data.action.name="V24_Staged_Routes"

# Remove inherited camera cuts and use independently animated lenses.
for marker in list(scene.timeline_markers):
    if marker.camera:
        scene.timeline_markers.remove(marker)
for obj in bpy.data.objects:
    if obj.type=="LIGHT":
        obj.hide_render=True
collection=bpy.data.collections.new("V24 Cinematography")
scene.collection.children.link(collection)
def light(name, typ, loc, target, energy, color, size):
    data=bpy.data.lights.new(name,typ); data.energy=energy; data.color=color
    if typ=="AREA":
        data.shape="DISK"; data.size=size
    elif typ=="SUN":
        data.angle=size
    obj=bpy.data.objects.new(name,data); collection.objects.link(obj); obj.location=loc
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()
    return obj
light("V24 afternoon sun","SUN",(-10,-8,15),(0,3,0),2.1,(1,.79,.55),.13)
for n,loc,target in [
    ("arrival",(-3,-5,4),(-1,-4,1)),
    ("water",(-9,3,4),(-7,3,1)),
    ("altar",(2,8,4),(0,9,1))]:
    light("V24 soft key "+n,"AREA",loc,target,240,(1,.82,.63),3)
    light("V24 rim "+n,"AREA",(loc[0]+2,loc[1]+3,loc[2]),target,360,(1,.71,.43),2)
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value=(.40,.50,.68,1)
    bg.inputs["Strength"].default_value=.40
scene.render.engine="CYCLES"
scene.cycles.samples=4; scene.cycles.use_denoising=True
scene.render.threads_mode="AUTO"; scene.render.use_persistent_data=True
scene.view_settings.view_transform="AgX"
try:
    scene.view_settings.look="AgX - Medium High Contrast"
except Exception:
    pass
scene.render.fps=24
scene.frame_start=1; scene.frame_end=96
scene.render.resolution_x=576; scene.render.resolution_y=324
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"

scene.render.film_transparent=False
if hasattr(scene,"eevee"):
    try: scene.eevee.taa_render_samples=32
    except Exception: pass
cams=[
    ((-4.7,-5.8,1.35),(-4.4,-3.8,1.45),(-1,-4.8,.55),36),
    ((-9.5,.2,1.35),(-9.0,1.4,1.15),(-7,2.1,.65),42),
    ((3.2,7.2,1.4),(2.7,8.1,1.65),(0,9,.65),40),
]
for shot,(start,end,target,lens) in zip(shots,cams):
    name=shot["name"]
    data=bpy.data.cameras.new("V24_"+name); data.lens=lens
    data.dof.use_dof=True; data.dof.aperture_fstop=5.6
    cam=bpy.data.objects.new("V24_"+name,data); collection.objects.link(cam)
    for f,loc in [(shot["first"],start),(shot["last"],end)]:
        cam.location=loc
        cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
        cam.keyframe_insert(data_path="location",frame=f)
        cam.keyframe_insert(data_path="rotation_euler",frame=f)
    data.dof.focus_distance=(Vector(target)-Vector(start)).length
    marker=scene.timeline_markers.new("V24_"+name,frame=shot["first"]); marker.camera=cam
scene["joshua_pipeline"]="24"
scene["joshua_status"]="directed_review_requires_motion_review"
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"rephidim_v24.blend"))
# Render review frames first. Full sequence rendering is opt-in.
frames=out/"frames"; frames.mkdir(exist_ok=True)
full=os.environ.get("JOSHUA_RENDER_SEQUENCE","1")=="1"
review_frames=[1,16,28,33,48,58,65,80,94]
start_frame=int(os.environ.get("JOSHUA_START_FRAME","1"))
render_frames=range(start_frame,97) if full else review_frames
start=time.monotonic()
for f in render_frames:
    scene.frame_set(f)
    scene.render.filepath=str(frames/("%04d.png"%f))
    bpy.ops.render.render(write_still=True)
    print("V24_FRAME",f,flush=True)
report={"version":24,"status":"requires_motion_review","fps":24,"frames":96,
        "rendered_frames":sum((frames/("%04d.png"%f)).is_file() for f in range(1,97)) if full else len(render_frames),"full_sequence":full,
        "shots":[s["name"] for s in shots],"seconds":round(time.monotonic()-start,2),
        "ground_samples":len(ground_samples),"main_modified":False,
        "limitations":["Procedural performance and retargeted walk; facial performance and cloth simulation remain unfinished."]}
(out/"v24-result.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
print("JOSHUA_V24_OK",flush=True)

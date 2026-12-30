"""V25: foot contacts, crouch and hand direction for the V24 performance."""
import bpy, math, os, json, time
from pathlib import Path
from mathutils import Vector, Quaternion

out=Path(os.environ["JOSHUA_BRIDGE_OUTPUT"])
out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
rig=bpy.data.objects["Armature"]
bones=list(rig.pose.bones)
shots=[(1,32),(33,64),(65,96)]
def smooth(t):
    t=max(0.,min(1.,t))
    return t*t*(3-2*t)
def world_head(name):
    return rig.matrix_world @ rig.pose.bones[name].head
def world_tail(name):
    return rig.matrix_world @ rig.pose.bones[name].tail
def world_rotation(name):
    return (rig.matrix_world @ rig.pose.bones[name].matrix).to_quaternion()
def update():
    bpy.context.view_layer.update()
def rotate_world(name, delta, weight=1.):
    if weight<=0: return
    b=rig.pose.bones[name]
    basis=world_rotation(name)
    d=Quaternion().slerp(delta,min(1.,weight))
    b.rotation_mode="QUATERNION"
    b.rotation_quaternion=b.rotation_quaternion @ basis.inverted() @ d @ basis
    update()
def align_segment(name, child, target):
    start=world_head(name)
    current=(world_head(child)-start).normalized()
    desired=(target-start).normalized()
    if current.length and desired.length:
        rotate_world(name,current.rotation_difference(desired))
def solve_chain(upper, lower, end, target, pole):
    h=world_head(upper); k=world_head(lower); a=world_head(end)
    l1=(k-h).length; l2=(a-k).length
    if min(l1,l2)<1e-5: return False
    v=target-h
    if v.length<1e-6: return False
    d=v.normalized()
    distance=max(abs(l1-l2)+.001,min(l1+l2-.001,v.length))
    bend=pole-h
    bend=bend-d*bend.dot(d)
    if bend.length<1e-5:
        bend=(k-h)-d*(k-h).dot(d)
    if bend.length<1e-5:
        bend=d.cross(Vector((1,0,0)))
    bend.normalize()
    along=(l1*l1-l2*l2+distance*distance)/(2*distance)
    side=math.sqrt(max(0.,l1*l1-along*along))
    knee=h+d*along+bend*side
    endpoint=h+d*distance
    align_segment(upper,lower,knee)
    align_segment(lower,end,endpoint)
    return (endpoint-target).length<.005

# Record the original performance before replacing its action.
poses={}; feet={}; arms={}
for f in range(1,97):
    scene.frame_set(f); update()
    poses[f]={b.name:(b.rotation_quaternion.copy(),b.location.copy(),b.scale.copy()) for b in bones}
    feet[f]={}
    for side in ("l","r"):
        feet[f][side]={"ankle":world_head("foot_"+side).copy(),
                       "toe":world_tail("ball_"+side).copy(),
                       "knee":world_head("calf_"+side).copy(),
                       "rotation":world_rotation("foot_"+side).copy()}
    arms[f]={side:{"elbow":world_head("lowerarm_"+side).copy(),
                   "wrist":world_head("hand_"+side).copy()} for side in ("l","r")}

# Find continuous low-foot contact intervals separately for each camera shot.
contacts={f:{} for f in range(1,97)}
intervals=[]
for first,last in shots:
    for side in ("l","r"):
        active=[]
        for f in range(first,last+2):
            contact=f<=last and feet[f][side]["toe"].z<.055 and feet[f][side]["ankle"].z<.135
            if contact:
                active.append(f)
            elif active:
                if len(active)>=3:
                    # Short contacts avoid pulling a foot across a whole stride.
                    for offset in range(0,len(active),6):
                        segment=active[offset:offset+6]
                        if len(segment)<3: continue
                        anchor=sum((feet[k][side]["ankle"] for k in segment),Vector())/len(segment)
                        for i,k in enumerate(segment):
                            edge=min(i+1,len(segment)-i)
                            contacts[k][side]=(anchor,smooth(edge/2.0))
                        intervals.append((side,segment[0],segment[-1]))
                active=[]

old=rig.animation_data.action
if old: old.use_fake_user=True
rig.animation_data_clear()
previous={}
locked=0; clamped=0; corrections=[]
for f in range(1,97):
    scene.frame_set(f)
    for b in bones:
        q,loc,scale=poses[f][b.name]
        b.rotation_mode="QUATERNION"; b.rotation_quaternion=q
        b.location=loc; b.scale=scale
    update()
    # Lower the body during the water beat, then solve the legs back to the floor.
    water=smooth((f-39)/12)*(1-smooth((f-59)/5)) if 33<=f<=64 else 0.
    if water:
        pelvis=rig.pose.bones["pelvis"]
        basis=(rig.matrix_world @ pelvis.matrix).to_3x3()
        pelvis.location += basis.inverted() @ Vector((0,0,-.070*water))
        update()
    for side in ("l","r"):
        base=feet[f][side]
        target=base["ankle"].copy()
        if side in contacts[f]:
            anchor,weight=contacts[f][side]
            shift=Vector((anchor.x-target.x,anchor.y-target.y,0))*weight
            if shift.length>.045: shift=shift.normalized()*.045
            target+=shift
            corrections.append((target-base["ankle"]).length)
            locked+=1
        if side in contacts[f] or water:
            okay=solve_chain("thigh_"+side,"calf_"+side,"foot_"+side,target,base["knee"])
            if not okay: clamped+=1
            current=world_rotation("foot_"+side)
            rotate_world("foot_"+side,base["rotation"] @ current.inverted())
    if water:
        # Guide the right wrist toward the water, keeping the elbow's original bend plane.
        shoulder=world_head("upperarm_r")
        elbow=world_head("lowerarm_r")
        wrist=world_head("hand_r")
        length=(elbow-shoulder).length+(wrist-elbow).length
        desired=shoulder+Vector((-.12,.79,-.60)).normalized()*(length*.91)
        target=wrist.lerp(desired,water*.88)
        solve_chain("upperarm_r","lowerarm_r","hand_r",target,arms[f]["r"]["elbow"])
        # Rotate the hand toward a flat palm, choosing the closer plane orientation.
        hand=world_head("hand_r")
        index=world_head("index_01_r")-hand
        pinky=world_head("pinky_01_r")-hand
        normal=index.cross(pinky)
        if normal.length>1e-6:
            normal.normalize()
            down=Vector((0,0,-1))
            if normal.dot(down)<0: normal=-normal
            rotate_world("hand_r",normal.rotation_difference(down),water*.35)
    for b in bones:
        q=b.rotation_quaternion.copy()
        if b.name in previous: q.make_compatible(previous[b.name])
        previous[b.name]=q.copy(); b.rotation_quaternion=q
        b.keyframe_insert(data_path="rotation_quaternion",frame=f)
        if b.name=="pelvis":
            b.keyframe_insert(data_path="location",frame=f)
rig.animation_data.action.name="V25_Foot_Locked_Performance"

# Reframe the first moments of the altar shot so the character is visible at the cut.
cam=bpy.data.objects.get("V24_altar")
if cam:
    scene.frame_set(72)
    saved=cam.rotation_euler.copy()
    cam.keyframe_insert(data_path="rotation_euler",frame=72)
    scene.frame_set(65)
    cam.rotation_euler=(Vector((0,7.8,.70))-cam.location).to_track_quat("-Z","Y").to_euler()
    cam.keyframe_insert(data_path="rotation_euler",frame=65)

scene["joshua_pipeline"]="25"
scene["joshua_status"]="foot_lock_review"
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"rephidim_v25.blend"))
frames=out/"frames";frames.mkdir(exist_ok=True)
full=os.environ.get("JOSHUA_RENDER_SEQUENCE","1")=="1"
render_frames=range(1,97) if full else [1,16,28,33,40,48,58,65,72,80,94]
start=time.monotonic()
for f in render_frames:
    scene.frame_set(f)
    scene.render.filepath=str(frames/("%04d.png"%f))
    bpy.ops.render.render(write_still=True)
    print("V25_FRAME",f,flush=True)
report={"version":25,"status":"requires_motion_review","fps":24,"frames":96,
        "rendered_frames":len(render_frames),"full_sequence":full,"contact_intervals":len(intervals),
        "contact_samples":locked,"clamped_chains":clamped,
        "mean_xy_correction":sum(corrections)/max(1,len(corrections)),
        "seconds":round(time.monotonic()-start,2),"main_modified":False,
        "limitations":["Procedural IK and gestures require visual review. Facial acting and cloth simulation remain unfinished."]}
(out/"v25-result.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
print("JOSHUA_V25_OK",flush=True)

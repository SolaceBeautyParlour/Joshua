"""V27: refine the three-shot performance from the V25 master."""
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
def update(): bpy.context.view_layer.update()
def head(n): return rig.matrix_world @ rig.pose.bones[n].head
def tail(n): return rig.matrix_world @ rig.pose.bones[n].tail
def rotation(n): return (rig.matrix_world @ rig.pose.bones[n].matrix).to_quaternion()
def turn(n,delta,weight=1.):
    if weight<=0: return
    b=rig.pose.bones[n]
    basis=rotation(n)
    d=Quaternion().slerp(delta,min(1.,weight))
    b.rotation_mode="QUATERNION"
    b.rotation_quaternion=b.rotation_quaternion @ basis.inverted() @ d @ basis
    update()
def align(n,child,target):
    h=head(n)
    a=head(child)-h
    d=target-h
    if a.length>1e-7 and d.length>1e-7:
        turn(n,a.normalized().rotation_difference(d.normalized()))
def solve_leg(side,target,knee):
    upper="thigh_"+side; lower="calf_"+side; foot="foot_"+side
    h=head(upper); k=head(lower); a=head(foot)
    l1=(k-h).length; l2=(a-k).length; v=target-h
    if min(l1,l2,v.length)<1e-6: return False
    d=v.normalized()
    dist=max(abs(l1-l2)+.001,min(l1+l2-.001,v.length))
    bend=knee-h; bend-=d*bend.dot(d)
    if bend.length<1e-5: bend=(k-h)-d*(k-h).dot(d)
    if bend.length<1e-5: bend=d.cross(Vector((1,0,0)))
    bend.normalize()
    along=(l1*l1-l2*l2+dist*dist)/(2*dist)
    cross=math.sqrt(max(0.,l1*l1-along*along))
    align(upper,lower,h+d*along+bend*cross)
    align(lower,foot,h+d*dist)
    return abs(dist-v.length)<.005

# Sample the source action once, including world-space contact and gaze references.
poses={}; feet={}; support={}
for f in range(1,97):
    scene.frame_set(f); update()
    poses[f]={b.name:(b.rotation_quaternion.copy(),b.location.copy(),b.scale.copy()) for b in bones}
    feet[f]={}
    for side in ("l","r"):
        feet[f][side]={"ankle":head("foot_"+side).copy(),"toe":tail("ball_"+side).copy(),
                       "knee":head("calf_"+side).copy(),"rot":rotation("foot_"+side).copy()}
        v=feet[f][side]
        support[f,side]=v["toe"].z<.055 and v["ankle"].z<.135

# Contact anchors are limited to short intervals so a rolling foot can release naturally.
locks={}; intervals=[]
for first,last in shots:
    for side in ("l","r"):
        active=[]
        for f in range(first,last+2):
            if f<=last and support[f,side]:
                active.append(f)
            elif active:
                for start in range(0,len(active),7):
                    seg=active[start:start+7]
                    if len(seg)<3: continue
                    anchor=sum((feet[k][side]["ankle"] for k in seg),Vector())/len(seg)
                    for i,k in enumerate(seg):
                        weight=smooth(min(i+1,len(seg)-i)/2.5)
                        locks[k,side]=(anchor,weight)
                    intervals.append((side,seg[0],seg[-1]))
                active=[]

# Filter local rotations without mixing poses across camera cuts.
def bounds(f):
    return next((a,b) for a,b in shots if a<=f<=b)
def filtered(f,n):
    a,b=bounds(f)
    q=poses[f][n][0].copy()
    if f==a or f==b: return q
    strength=.20
    if n.startswith(("finger","index","middle","ring","pinky","thumb","hand_")): strength=.34
    elif n in ("Head","neck_01","spine_03","clavicle_l","clavicle_r"): strength=.29
    prev=poses[f-1][n][0].copy();prev.make_compatible(q)
    nxt=poses[f+1][n][0].copy();nxt.make_compatible(q)
    return q.slerp(prev.slerp(nxt,.5),strength*2)

old=rig.animation_data.action if rig.animation_data else None
if old: old.use_fake_user=True
rig.animation_data_clear()
last_q={}; clamped=0; shifts=[]; before_slip=[]; after_slip=[]; previous_feet={}
for f in range(1,97):
    scene.frame_set(f)
    a,b=bounds(f)
    for bone in bones:
        q,loc,scale=poses[f][bone.name]
        bone.rotation_mode="QUATERNION"
        bone.rotation_quaternion=filtered(f,bone.name)
        bone.location=loc;bone.scale=scale
    pelvis=rig.pose.bones["pelvis"]
    if a<f<b:
        pelvis.location=poses[f]["pelvis"][1].lerp(
            (poses[f-1]["pelvis"][1]+poses[f+1]["pelvis"][1])*.5,.20)
    update()
    # Anticipation and settling differ for each performance beat.
    if f<=32:
        phase=(f-1)/31
        look=.035*math.sin(phase*math.pi)
        pitch=-.025
        lean=-.025
        yaw=look
    elif f<=64:
        reach=smooth((f-33)/12)*(1-smooth((f-56)/8))
        look=smooth((f-32)/8)*(1-smooth((f-58)/7))
        pitch=-.20*look
        lean=-.045*reach
        yaw=.045*look
    else:
        lift=smooth((f-65)/13)*(1-smooth((f-85)/11))
        pitch=.15*lift
        lean=.045*lift
        yaw=.04*math.sin((f-65)/31*math.pi)
    turn("spine_01",Quaternion((1,0,0),lean),.65)
    turn("spine_03",Quaternion((0,0,1),yaw),.55)
    turn("neck_01",Quaternion((1,0,0),pitch),.40)
    turn("Head",Quaternion((1,0,0),pitch),.60)
    turn("Head",Quaternion((0,0,1),yaw),.70)
    # A small lateral shift toward the supporting foot adds weight to the step.
    stance=[side for side in ("l","r") if support[f,side]]
    if stance:
        center=sum((feet[f][side]["ankle"].x for side in stance))/len(stance)
        dx=max(-.012,min(.012,(center-head("pelvis").x)*.10))
        basis=(rig.matrix_world @ pelvis.matrix).to_3x3()
        pelvis.location+=basis.inverted() @ Vector((dx,0,0))
        update()
    for side in ("l","r"):
        data=feet[f][side]
        target=data["ankle"].copy()
        if (f,side) in locks:
            anchor,w=locks[f,side]
            delta=Vector((anchor.x-target.x,anchor.y-target.y,0))*w
            if delta.length>.035: delta=delta.normalized()*.035
            target+=delta
            shifts.append(delta.length)
        ok=solve_leg(side,target,data["knee"])
        if not ok: clamped+=1
        cur=rotation("foot_"+side)
        turn("foot_"+side,data["rot"] @ cur.inverted())
    # Slightly stagger finger flexion, keeping the reaching hand open.
    for bone in bones:
        if bone.name.startswith(("index_","middle_","ring_","pinky_")) and "_leaf" not in bone.name:
            amount=.055
            if 33<=f<=64: amount*=1-.75*smooth((f-35)/10)*(1-smooth((f-56)/8))
            if bone.name.startswith("pinky"): amount*=1.35
            bone.rotation_quaternion=bone.rotation_quaternion @ Quaternion((1,0,0),amount)
    update()
    now={side:head("foot_"+side).copy() for side in ("l","r")}
    if f>a:
        for side in ("l","r"):
            if support[f,side] and support[f-1,side] and side in previous_feet:
                before_slip.append((feet[f][side]["ankle"]-feet[f-1][side]["ankle"]).length)
                after_slip.append((now[side]-previous_feet[side]).length)
    previous_feet=now
    for bone in bones:
        q=bone.rotation_quaternion.copy()
        if bone.name in last_q: q.make_compatible(last_q[bone.name])
        last_q[bone.name]=q.copy()
        bone.rotation_quaternion=q
        bone.keyframe_insert(data_path="rotation_quaternion",frame=f,group=bone.name)
        if bone.name=="pelvis":
            bone.keyframe_insert(data_path="location",frame=f,group=bone.name)
rig.animation_data.action.name="V27_Weight_Gaze_Contact"
# Keep the subject visible as the water shot opens.
def frame_water_entry():
    cam=bpy.data.objects["V24_water"]
    samples={}
    for f in range(33,45):
        scene.frame_set(f); update()
        q=cam.matrix_world.to_quaternion()
        target=head("pelvis")+Vector((0,0,.10))
        aim=(target-cam.matrix_world.translation).to_track_quat("-Z","Y")
        samples[f]=(q.copy(),aim.copy())
    prev=None
    for f,(q,aim) in samples.items():
        weight=.80*(1-smooth((f-33)/10))
        result=q.slerp(aim,weight)
        e=result.to_euler("XYZ",prev) if prev is not None else result.to_euler("XYZ")
        cam.rotation_mode="XYZ";cam.rotation_euler=e
        cam.keyframe_insert(data_path="rotation_euler",frame=f)
        prev=e.copy()
frame_water_entry()
# Maintain room for the feet throughout the water shot.
def widen_water_shot():
    cam=bpy.data.objects["V24_water"]
    lenses={}
    for f in range(33,65):
        scene.frame_set(f);update()
        lenses[f]=cam.data.lens
    for f,lens in lenses.items():
        cam.data.lens=lens*.88
        cam.data.keyframe_insert(data_path="lens",frame=f)
widen_water_shot()

scene["joshua_pipeline"]="27"
scene["joshua_status"]="motion_review"
scene.frame_start=1;scene.frame_end=96;scene.render.fps=24
scene.render.resolution_x=720;scene.render.resolution_y=405;scene.render.resolution_percentage=100
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"rephidim_v27.blend"))
frames=out/"frames";frames.mkdir(exist_ok=True)
full=os.environ.get("JOSHUA_RENDER_SEQUENCE","1")=="1"
render_frames=range(1,97) if full else [1,12,22,32,33,40,48,56,64,65,72,80,88,96]
start=time.monotonic()
for f in render_frames:
    scene.frame_set(f)
    scene.render.filepath=str(frames/("%04d.png"%f))
    bpy.ops.render.render(write_still=True)
    print("V27_FRAME",f,flush=True)
report={"version":27,"fps":24,"frames":96,"rendered_frames":len(render_frames),"full_sequence":full,
        "contact_intervals":len(intervals),"clamped_chains":clamped,
        "mean_lock_adjustment":sum(shifts)/max(1,len(shifts)),
        "mean_contact_step_before":sum(before_slip)/max(1,len(before_slip)),
        "mean_contact_step_after":sum(after_slip)/max(1,len(after_slip)),
        "seconds_render":round(time.monotonic()-start,2),"main_modified":False,
        "limitations":["Procedural motion refinement. Facial acting and cloth simulation remain unfinished."]}
(out/"v27-result.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
print("JOSHUA_V27_OK",flush=True)

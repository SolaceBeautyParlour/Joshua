"""V26: Moses at the rock, a directed six-beat cinematic study."""
import bpy, math, random, os, json, time
from pathlib import Path
from mathutils import Vector, Quaternion, noise

out=Path(os.environ["JOSHUA_BRIDGE_OUTPUT"]); out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
rig=bpy.data.objects["Armature"]
motion=bpy.data.objects["V23_Character_Motion"]
alignment=bpy.data.objects["V23_Character_Alignment"]
bones=list(rig.pose.bones)
def update(): bpy.context.view_layer.update()
def head(name): return rig.matrix_world @ rig.pose.bones[name].head
def tail(name): return rig.matrix_world @ rig.pose.bones[name].tail
def basis(name): return (rig.matrix_world @ rig.pose.bones[name].matrix).to_quaternion()
def rot(name,delta,w=1):
    b=rig.pose.bones[name]; q=basis(name)
    b.rotation_mode="QUATERNION"
    b.rotation_quaternion=b.rotation_quaternion @ q.inverted() @ Quaternion().slerp(delta,min(1,max(0,w))) @ q
    update()
def aim(name,child,target):
    h=head(name); v=head(child)-h; d=target-h
    if v.length>1e-5 and d.length>1e-5: rot(name,v.normalized().rotation_difference(d.normalized()))
def chain(upper,lower,end,target,pole):
    h=head(upper); k=head(lower); a=head(end)
    l1=(k-h).length; l2=(a-k).length; v=target-h
    if min(l1,l2,v.length)<1e-5:return 0
    d=v.normalized(); dist=max(abs(l1-l2)+.001,min(l1+l2-.001,v.length))
    p=pole-h; p-=d*p.dot(d)
    if p.length<1e-5:p=(k-h)-d*(k-h).dot(d)
    if p.length<1e-5:p=d.cross(Vector((0,0,1)))
    p.normalize()
    x=(l1*l1-l2*l2+dist*dist)/(2*dist)
    knee=h+d*x+p*math.sqrt(max(0,l1*l1-x*x))
    aim(upper,lower,knee);aim(lower,end,h+d*dist)
    return (head(end)-target).length

# Cache the existing rig's walk and rest poses in motion-local coordinates.
poses=[]; ground=[]
for f in range(1,33):
    scene.frame_set(f);update()
    poses.append({b.name:(b.rotation_quaternion.copy(),b.location.copy()) for b in bones})
    inv=motion.matrix_world.inverted()
    points=[inv @ head("foot_"+s) for s in ("l","r")]
    toes=[inv @ tail("ball_"+s) for s in ("l","r")]
    ground.append(min(min(v.z-.065 for v in points),min(v.z-.015 for v in toes)))
# Retain the character hierarchy and remove the previous set from this new file.
parts=[o for o in rig.children_recursive if not o.name.startswith("Icosphere")]
keep={motion,alignment,rig,*parts}
for obj in list(bpy.data.objects):
    if obj not in keep: bpy.data.objects.remove(obj,do_unlink=True)
for marker in list(scene.timeline_markers):scene.timeline_markers.remove(marker)
motion.animation_data_clear();rig.animation_data_clear()
scene.frame_set(1)
motion.rotation_mode="QUATERNION"
rng=random.Random(2601)
def smooth(t):
    t=max(0.,min(1.,t));return t*t*(3-2*t)
def mix(a,b,t):return a*(1-t)+b*t
def pose_at(walk_phase,weight):
    i=int(walk_phase)%24
    for b in bones:
        q,loc=poses[i][b.name]; qi,li=poses[29][b.name]
        b.rotation_mode="QUATERNION";b.rotation_quaternion=qi.slerp(q,weight);b.location=li.lerp(loc,weight)
def set_keys(r,frame):
    for b in r.pose.bones:
        if b.name.startswith(("index","middle","ring","pinky","thumb")):continue
        b.keyframe_insert(data_path="rotation_quaternion",frame=frame,group=b.name)
        if b.name=="pelvis": b.keyframe_insert(data_path="location",frame=frame,group=b.name)
# Duplicate the skinned hierarchy for the approaching people.
people=[]
originals=[motion,alignment,rig,*parts]
crowd=bpy.data.collections.new("V26 People");scene.collection.children.link(crowd)
for j in range(6):
    mapping={}
    for obj in originals:
        clone=obj.copy();clone.name="Person_%02d_%s"%(j,obj.name)
        clone.animation_data_clear()
        if obj==rig:clone.data=rig.data.copy()
        crowd.objects.link(clone);mapping[obj]=clone
    for obj,clone in mapping.items():
        if obj.parent in mapping:
            clone.parent=mapping[obj.parent];clone.matrix_parent_inverse=obj.matrix_parent_inverse.copy()
        for mod in clone.modifiers:
            if mod.type=="ARMATURE" and mod.object in mapping:mod.object=mapping[mod.object]
    people.append((mapping[motion],mapping[rig],mapping))

# Moses faces the rock (+X). Staff direction is from grip toward the lower tip.
motion.scale=(1.4,)*3
facing=Quaternion((0,0,1),math.pi/2)
staff_keys=[
 (1,(-2.70,3.02,1.45),(.10,0,-.995)),
 (13,(-2.70,3.02,1.45),(.10,0,-.995)),
 (27,(-2.68,3.02,1.84),(-.72,0,-.69)),
 (32,(-2.65,3.02,1.86),(-.65,0,-.76)),
 (36,(-2.309,3.02,1.427),(.957,0,-.292)),
 (38,(-2.309,3.02,1.427),(.957,0,-.292)),
 (49,(-2.68,3.02,1.65),(.20,0,-.98)),
 (63,(-2.80,3.02,1.45),(.10,0,-.995)),
 (120,(-2.80,3.02,1.45),(.10,0,-.995))]
def staff_at(f):
    for (a,p,d),(b,q,e) in zip(staff_keys,staff_keys[1:]):
        if a<=f<=b:
            t=smooth((f-a)/(b-a))
            return Vector(p).lerp(Vector(q),t),Vector(d).lerp(Vector(e),t).normalized()
    return Vector(staff_keys[-1][1]),Vector(staff_keys[-1][2]).normalized()

def mat(name,color,rough=.8):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF");p.inputs["Base Color"].default_value=(*color,1);p.inputs["Roughness"].default_value=rough
    return m
def textured(name,lo,hi,scale,bump):
    m=mat(name,lo);n=m.node_tree.nodes;l=m.node_tree.links;p=n.get("Principled BSDF")
    tex=n.new("ShaderNodeTexNoise");tex.inputs["Scale"].default_value=scale;tex.inputs["Detail"].default_value=5
    ramp=n.new("ShaderNodeValToRGB");ramp.color_ramp.elements[0].color=(*lo,1);ramp.color_ramp.elements[1].color=(*hi,1)
    l.new(tex.outputs["Fac"],ramp.inputs[0]);l.new(ramp.outputs[0],p.inputs["Base Color"])
    b=n.new("ShaderNodeBump");b.inputs["Strength"].default_value=.35;b.inputs["Distance"].default_value=bump
    l.new(tex.outputs["Fac"],b.inputs["Height"]);l.new(b.outputs[0],p.inputs["Normal"])
    return m
sand=textured("Desert sand",(.23,.12,.057),(.63,.40,.20),7,.055)
stone=textured("Weathered sandstone",(.19,.083,.037),(.52,.29,.13),4,.12)
strata=textured("Pale sediment",(.28,.15,.075),(.61,.39,.20),6,.07)
dark=mat("Wet fissure",(.075,.042,.025),.36)
wood=textured("Olive wood",(.075,.033,.012),(.27,.13,.042),5,.03)
water=mat("Spring water",(.055,.26,.30),.19)
n=water.node_tree.nodes;l=water.node_tree.links;bs=n.get("Principled BSDF")
bs.inputs["Transmission Weight"].default_value=.70;bs.inputs["IOR"].default_value=1.333;bs.inputs["Roughness"].default_value=.28
tex=n.new("ShaderNodeTexNoise");tex.noise_dimensions="4D";tex.inputs["Scale"].default_value=14;tex.inputs["Detail"].default_value=3
tex.inputs["W"].default_value=0;tex.inputs["W"].keyframe_insert(data_path='default_value',frame=1)
tex.inputs["W"].default_value=5;tex.inputs["W"].keyframe_insert(data_path='default_value',frame=120)
b=n.new("ShaderNodeBump");b.inputs["Strength"].default_value=.23;b.inputs["Distance"].default_value=.065
l.new(tex.outputs["Fac"],b.inputs["Height"]);l.new(b.outputs["Normal"],bs.inputs["Normal"])
def assign(o,m):o.data.materials.append(m);return o
def ico(name,loc,scale,material,sub=2,rough=.1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=loc)
    o=bpy.context.object;o.name=name
    for v in o.data.vertices:
        d=v.co.normalized()
        v.co*=1+rough*noise.noise_vector(d*3.1+Vector((1.7,4.1,2.3))).x
    o.scale=scale;assign(o,material)
    return o
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.035));assign(bpy.context.object,sand)
rock=ico("Rock at Horeb",(0,3,1.35),(1.55,1.70,1.95),stone,4,.24)
for poly in rock.data.polygons:poly.use_smooth=True
for j in range(8):
    a=2*math.pi*j/8
    ico("Rock footing",(.2+1.05*math.cos(a),3+1.35*math.sin(a),.20),
        (rng.uniform(.28,.55),rng.uniform(.35,.65),rng.uniform(.25,.53)),strata,2,.22)
# Sedimentary ledges on the back and crown.
for j in range(4):
    ico("Sediment ledge",(.32,3,1.5+j*.43),(1.30-j*.16,1.52-j*.16,.15),strata,3,.17)
ico("Dark spring fissure",(-1.47,3.0,1.18),(.09,.34,.13),dark,3,.18)
for j in range(34):
    a=rng.uniform(0,2*math.pi);r=rng.uniform(18,30)
    ico("Desert ridge",(r*math.cos(a),r*math.sin(a),rng.uniform(.2,1.5)),
        (rng.uniform(2,5),rng.uniform(2,4),rng.uniform(1.5,5)),stone,2,.24)
for j in range(48):
    x=rng.uniform(-12,5);y=rng.uniform(-5,10)
    if -6<x<-1 and -.8<y<4:continue
    ico("Desert pebble",(x,y,.01),(rng.uniform(.06,.22),rng.uniform(.06,.24),rng.uniform(.05,.15)),strata,1,.2)
# The spring runs downhill from the fissure into a shallow pool.
start=Vector((-1.53,3,1.18));end=Vector((-4.45,1.12,.055))
verts=[];faces=[];rows=48;cols=10
def jet_center(t):
    c=start.lerp(end,t)
    c.z=1.18+.30*t-1.425*t*t
    c.y+=.055*math.sin(t*math.pi*2)
    return c
for i in range(rows):
    t=i/(rows-1);c=jet_center(t)
    tangent=(jet_center(min(1,t+.01))-jet_center(max(0,t-.01))).normalized()
    side=tangent.cross(Vector((0,0,1))).normalized()
    up=tangent.cross(side).normalized()
    radius=.105+.025*t+.012*math.sin(19*t)
    for j in range(cols):
        a=2*math.pi*j/cols
        p=c+side*(radius*math.cos(a))+up*(radius*.78*math.sin(a))
        verts.append(tuple(p))
for i in range(rows-1):
    for j in range(cols):
        a=i*cols+j;b=i*cols+(j+1)%cols
        faces.append((a,b,b+cols,a+cols))
me=bpy.data.meshes.new("Flow surface");me.from_pydata(verts,[],faces);me.update()
stream=bpy.data.objects.new("Water emerging from rock",me);scene.collection.objects.link(stream);assign(stream,water)
for p in me.polygons:p.use_smooth=True
stream.shape_key_add(name="Full stream")
collapse=stream.shape_key_add(name="Water held at fissure")
for v in collapse.data:v.co=start
collapse.value=1;collapse.keyframe_insert(data_path="value",frame=35)
collapse.value=0;collapse.keyframe_insert(data_path="value",frame=52)
# A shallow, irregular shoreline sits flush with the sand.
verts=[(-4.9,.85,.012)];faces=[]
for ring in range(1,9):
    r=ring/8
    for j in range(80):
        a=2*math.pi*j/80
        edge=1+.10*math.sin(3*a+.8)+.07*math.sin(7*a)+.035*math.sin(13*a)
        verts.append((-4.9+1.55*r*edge*math.cos(a),.85+1.05*r*edge*math.sin(a),.012-.042*r**8))
for j in range(80):faces.append((0,1+j,1+(j+1)%80))
for ring in range(7):
    for j in range(80):
        a=1+ring*80+j;b=1+ring*80+(j+1)%80
        faces.append((a,a+80,b+80,b))
me=bpy.data.meshes.new("Shallow shoreline");me.from_pydata(verts,[],faces);me.update()
pool=bpy.data.objects.new("Gathering pool",me);scene.collection.objects.link(pool);assign(pool,water)
for p in me.polygons:p.use_smooth=True
pool.location=(-4.9,.85,0)
for v in me.vertices:v.co-=Vector((-4.9,.85,0))
pool.scale=(.001,.001,.001);pool.keyframe_insert(data_path="scale",frame=43)
pool.scale=(1,1,1);pool.keyframe_insert(data_path="scale",frame=68)
for j in range(3):
    bpy.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=.012,major_segments=48,minor_segments=6,location=(-4.45,1.12,.07))
    o=bpy.context.object;o.name="Pool ripple";assign(o,water)
    for f in range(50+j*5,121,15):
        o.scale=(.03,.03,.03);o.keyframe_insert(data_path="scale",frame=f)
        o.scale=(.65,.45,.06);o.keyframe_insert(data_path="scale",frame=min(120,f+14))
# Fine moving foam streaks make the direction of the current readable.
foam=mat("Aerated spring foam",(.75,.86,.80),.34)
bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=1)
tmp=bpy.context.object;foam_mesh=tmp.data;foam_mesh.materials.append(foam)
for poly in foam_mesh.polygons:poly.use_smooth=True
bpy.data.objects.remove(tmp,do_unlink=True)
def flow_point(t,side):
    c=jet_center(t)
    c+=Vector((.54,-.84,0))*side*(.105+.025*t)
    c.z+=.055
    return c
for j in range(28):
    o=bpy.data.objects.new("Flow foam streak",foam_mesh);scene.collection.objects.link(o)
    o.rotation_mode="QUATERNION"
    side=rng.uniform(-.76,.76);delay=rng.randint(0,14)
    o.scale=(0,0,0);o.keyframe_insert(data_path="scale",frame=1)
    for born in range(38+delay,120,15):
        for k in range(4):
            t=k/3;f=born+k*5
            if f>120:continue
            c=flow_point(t,side)
            tangent=(flow_point(min(1,t+.01),side)-flow_point(max(0,t-.01),side)).normalized()
            o.location=c;o.rotation_quaternion=Vector((0,1,0)).rotation_difference(tangent)
            o.scale=(.012,.065,.012) if k in (1,2) else (0,0,0)
            o.keyframe_insert(data_path="location",frame=f)
            o.keyframe_insert(data_path="rotation_quaternion",frame=f)
            o.keyframe_insert(data_path="scale",frame=f)
# Ballistic droplets break off the stream near its impact.
dropmesh=bpy.data.meshes.new("Droplet mesh")
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1)
tmp=bpy.context.object;dropmesh=tmp.data;dropmesh.materials.append(water);bpy.data.objects.remove(tmp,do_unlink=True)
for j in range(76):
    o=bpy.data.objects.new("Splash droplet",dropmesh);scene.collection.objects.link(o)
    born=38+j;life=rng.randint(10,18)
    origin=start if j<12 else end+Vector((rng.uniform(-.18,.18),rng.uniform(-.15,.15),.05))
    velocity=Vector((rng.uniform(-1.3,.1),rng.uniform(-.7,.7),rng.uniform(.7,2.2)))
    o.scale=(0,0,0);o.keyframe_insert(data_path="scale",frame=1)
    for step in (0,life//2,life):
        t=step/24
        o.location=origin+velocity*t+Vector((0,0,-4.9*t*t))
        o.keyframe_insert(data_path="location",frame=born+step)
        o.scale=(.024,.024,.045) if step<life else (0,0,0)
        o.keyframe_insert(data_path="scale",frame=born+step)
    o.scale=(0,0,0);o.keyframe_insert(data_path="scale",frame=born-1)

# The staff is a plain wooden walking staff, held at the animated grip.
bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.038,depth=2.1)
staff=bpy.context.object;staff.name="Moses walking staff";assign(staff,wood)
staff.rotation_mode="QUATERNION"
errors=[]
for f in range(1,121):
    scene.frame_set(f)
    grip,d=staff_at(f)
    # Slight weight shift toward the rock at impact and back on recoil.
    impact=smooth((f-29)/7)*(1-smooth((f-38)/12))
    wind=smooth((f-13)/14)*(1-smooth((f-32)/4))
    pose_at(0,0)
    motion.rotation_quaternion=facing
    motion.location=(-2.70+.20*impact-.02*wind,3.02,-.98)
    update()
    # Lean from the spine and turn the head toward the spring after impact.
    rot("spine_01",Quaternion((0,1,0),.20*impact-.08*wind))
    rot("spine_03",Quaternion((0,1,0),.12*impact))
    look=smooth((f-42)/15)
    rot("Head",Quaternion((0,1,0),.15*look))
    for side,offset in [("r",0),("l",.16)]:
        shoulder=head("upperarm_"+side)
        pole=shoulder+Vector((-.10,-.34 if side=="r" else .34,-.17))
        wrist_target=grip-d*offset+Vector((0,.045 if side=="l" else -.045,0))
        err=chain("upperarm_"+side,"lowerarm_"+side,"hand_"+side,wrist_target,pole)
        hand="hand_"+side
        hand_dir=tail(hand)-head(hand)
        desired=grip-d*offset-head(hand)
        if hand_dir.length>1e-5 and desired.length>1e-5:
            rot(hand,hand_dir.normalized().rotation_difference(desired.normalized()),.8)
        if f==36:errors.append(err)
    for b in bones:
        if b.name.startswith(("index","middle","ring","pinky")):
            b.rotation_mode="QUATERNION"
            b.rotation_quaternion=Quaternion((1,0,0),.22 if "01_" in b.name else .13)
            b.keyframe_insert(data_path="rotation_quaternion",frame=f,group=b.name)
    # Adjust the whole character to the floor using the sampled sole height.
    motion.location.z=-1.4*ground[29]
    motion.keyframe_insert(data_path="location",frame=f);motion.keyframe_insert(data_path="rotation_quaternion",frame=f)
    set_keys(rig,f)
    staff.location=grip-d*.10
    staff.rotation_quaternion=Vector((0,0,1)).rotation_difference(-d)
    staff.keyframe_insert(data_path="location",frame=f);staff.keyframe_insert(data_path="rotation_quaternion",frame=f)

# People approach from staggered routes once the stream is visible.
routes=[
 ((-9.0,2.1),(-5.8,.1),69,1.02),((-9.8,.1),(-6.0,-.3),72,.94),
 ((-8.7,4.6),(-5.8,1.6),75,1.00),((-10.3,3.0),(-6.5,.8),78,.91),
 ((-10.8,5.5),(-6.7,1.9),81,.98),((-11.3,1.2),(-6.8,-.5),84,1.04)]
for j,((m,r,_),(startxy,endxy,begin,scale)) in enumerate(zip(people,routes)):
    m.rotation_mode="QUATERNION";m.scale=(scale*1.4,)*3
    direction=Vector((endxy[0]-startxy[0],endxy[1]-startxy[1],0)).normalized()
    yaw=math.atan2(direction.x,-direction.y);q=Quaternion((0,0,1),yaw)
    m.rotation_quaternion=q
    for f in range(1,121,2):
        t=smooth((f-begin)/(120-begin))
        # Start walking before the cut; settle as each person reaches the pool.
        weight=smooth((f-begin+5)/7)*(1-smooth((f-113)/7))
        phase=int((f*1.15+j*4)%24)
        for b in r.pose.bones:
            if b.name not in poses[phase]:continue
            qa,la=poses[phase][b.name];qi,li=poses[29][b.name]
            b.rotation_mode="QUATERNION";b.rotation_quaternion=qi.slerp(qa,weight);b.location=li.lerp(la,weight)
        m.location=(mix(startxy[0],endxy[0],t),mix(startxy[1],endxy[1],t),-scale*1.4*mix(ground[29],ground[phase],weight))
        m.keyframe_insert(data_path="location",frame=f)
        m.keyframe_insert(data_path="rotation_quaternion",frame=f)
        set_keys(r,f)
    # Gentle clothing variation using object-level material slots.
    tint=[(.8,.65,.45),(.62,.73,.82),(.83,.55,.40),(.67,.75,.57),(.77,.61,.50),(.65,.60,.48)][j]
    fabric=mat("People linen %d"%j,tint)
    for obj in r.children_recursive:
        if obj.type=="MESH" and ("Body" in obj.name or "Knees" in obj.name):
            for slot in obj.material_slots:
                slot.link="OBJECT";slot.material=fabric

# Linen head wraps distinguish the cast and follow each head bone.
scene.frame_set(1);update()
wrap_colors=[(.66,.49,.27),(.66,.56,.38),(.43,.52,.48),(.62,.43,.26),(.68,.58,.44),(.50,.48,.37),(.67,.51,.35)]
for j,r in enumerate([rig]+[p[1] for p in people]):
    head_obj=next((o for o in r.children_recursive if o.type=="MESH" and o.name.split("_")[-1].startswith("Head")),None)
    if not head_obj:continue
    ev=head_obj.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh()
    pts=[ev.matrix_world@v.co for v in me.vertices]
    ev.to_mesh_clear()
    if not pts:continue
    lo=Vector(tuple(min(p[k] for p in pts) for k in range(3)))
    hi=Vector(tuple(max(p[k] for p in pts) for k in range(3)))
    c=(lo+hi)/2;size=hi-lo
    fabric=textured("Woven headcloth %d"%j,tuple(v*.72 for v in wrap_colors[j]),wrap_colors[j],18,.014)
    def attach(obj):
        bpy.context.view_layer.update()
        world=obj.matrix_world.copy()
        obj.parent=r;obj.parent_type="BONE";obj.parent_bone="Head"
        bpy.context.view_layer.update()
        obj.matrix_world=world
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=(c.x,c.y,hi.z-size.z*.16))
    cap=bpy.context.object;cap.name="Linen head wrap"
    cap.scale=(size.x*.57,size.y*.57,size.z*.27);assign(cap,fabric)
    for poly in cap.data.polygons:poly.use_smooth=True
    attach(cap)
    for band in range(2):
        bpy.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=.065,major_segments=32,minor_segments=8,
            location=(c.x,c.y,hi.z-size.z*(.27+band*.12)))
        o=bpy.context.object;o.name="Folded linen band"
        o.scale=(size.x*.52,size.y*.52,size.z*.45)
        o.rotation_euler=(.08*(-1 if band else 1),.06,0)
        assign(o,fabric)
        for poly in o.data.polygons:poly.use_smooth=True
        attach(o)

# Cinematography
def light(name,kind,loc,target,power,color,size):
    data=bpy.data.lights.new(name,kind);data.energy=power;data.color=color
    if kind=="AREA":data.shape="DISK";data.size=size
    if kind=="SUN":data.angle=size
    o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()
light("Late desert sun","SUN",(-7,-8,12),(0,3,0),2.5,(1,.77,.50),.09)
light("Spring rim","AREA",(1,5,5),(-2,3,1),500,(1,.75,.46),3)
light("Soft sky fill","AREA",(-6,-2,5),(-2,3,1),280,(.64,.79,1),5)
world=bpy.data.worlds.new("Desert sky");scene.world=world;world.use_nodes=True
world.node_tree.nodes.get("Background").inputs["Color"].default_value=(.40,.53,.70,1)
world.node_tree.nodes.get("Background").inputs["Strength"].default_value=.45
def camera(name,keys,first):
    data=bpy.data.cameras.new(name);data.lens=40;data.dof.use_dof=True;data.dof.aperture_fstop=7.1
    o=bpy.data.objects.new(name,data);scene.collection.objects.link(o)
    for f,loc,target in keys:
        o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()
        o.keyframe_insert(data_path="location",frame=f);o.keyframe_insert(data_path="rotation_euler",frame=f)
    data.dof.focus_distance=(Vector(keys[0][1])-Vector(keys[0][2])).length
    marker=scene.timeline_markers.new(name,frame=first);marker.camera=o
    return o
cam=camera("Strike",[(1,(-6.1,-1.2,1.75),(-2.1,3,1.25)),(36,(-5.7,-.8,1.85),(-1.9,3,1.35)),(48,(-5.8,-.6,1.8),(-2,3,1.2))],1)
camera("Spring",[(49,(-4.8,.0,1.5),(-2.7,2.1,.65)),(76,(-5.5,-.2,1.65),(-3.5,1.5,.45))],49)
camera("People",[(77,(-11,-5,3.0),(-5,1.8,.85)),(120,(-10,-4.2,2.7),(-5.3,1.5,.85))],77)
scene.frame_start=1;scene.frame_end=120;scene.render.fps=24
scene.render.engine="CYCLES";scene.cycles.samples=3;scene.cycles.use_denoising=True
scene.render.threads_mode="AUTO";scene.render.use_persistent_data=True
scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG";scene.view_settings.view_transform="AgX"
try:scene.view_settings.look="AgX - Medium High Contrast"
except Exception:pass
scene["joshua_pipeline"]="26";scene["joshua_status"]="cinematic_study"
def refine_spring():
    import bpy, math
    from mathutils import Vector
    stream=bpy.data.objects["Water emerging from rock"]
    keys=stream.data.shape_keys.key_blocks
    basis=keys[0]
    for i in range(48):
        ring=[basis.data[i*10+j].co.copy() for j in range(10)]
        center=sum(ring,Vector())/10
        for j,p in enumerate(ring):
            delta=p-center
            delta*=.82+.10*math.sin(i*1.7+j*2.4)
            delta.z*=.32
            basis.data[i*10+j].co=center+delta
            stream.data.vertices[i*10+j].co=center+delta
    wm=stream.data.materials[0].copy()
    wm.name="Clear moving spring water"
    stream.data.materials[0]=wm
    bs=wm.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(.78,.91,.93,1)
    bs.inputs["Transmission Weight"].default_value=.94
    bs.inputs["Roughness"].default_value=.16
    for n in wm.node_tree.nodes:
        if n.type=="BUMP":
            n.inputs["Strength"].default_value=.16
            n.inputs["Distance"].default_value=.035
    for meshname in ("Droplet mesh","Droplet mesh.001"):
        m=bpy.data.meshes.get(meshname)
        if m:
            for v in m.vertices:v.co*=.65
    for o in bpy.data.objects:
        if o.name.startswith("Flow foam streak") and o.data:
            if not o.data.get("reduced"):
                for v in o.data.vertices:v.co*=.48
                o.data["reduced"]=True
    cam=bpy.data.objects["Spring"]
    for f,loc,target in [(49,(-7.4,-2.7,2.7),(-2.9,2.0,.75)),
                         (76,(-7.6,-2.8,2.6),(-3.1,1.9,.7))]:
        cam.location=loc
        cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
        cam.keyframe_insert(data_path="location",frame=f)
        cam.keyframe_insert(data_path="rotation_euler",frame=f)
    cam.data.dof.focus_distance=6.5
    stream.data.update()
refine_spring()

scene.frame_set(1);bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"moses_rock_v26.blend"))
frames=out/"frames";frames.mkdir(exist_ok=True)
full=os.environ.get("JOSHUA_RENDER_SEQUENCE","1")=="1"
fs=range(1,121) if full else [int(v) for v in os.environ.get("JOSHUA_PREVIEW_FRAMES","1,27,32,36,40,52,65,77,92,108,120").split(",")]
t=time.monotonic()
for f in fs:
    scene.frame_set(f);scene.render.filepath=str(frames/("%04d.png"%f))
    bpy.ops.render.render(write_still=True);print("V26_FRAME",f,flush=True)
report={"version":26,"scene":"Moses strikes the rock","fps":24,"frames":120,"rendered_frames":len(fs),
        "full_sequence":full,"impact_frame":36,"water_start":36,"crowd":6,
        "hand_target_error_at_impact":errors,"seconds":round(time.monotonic()-t,2),
        "main_modified":False,"limitations":["Procedural water and crowd animation; no fluid simulation or facial acting."]}
(out/"v26-result.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
print("JOSHUA_V26_OK",flush=True)

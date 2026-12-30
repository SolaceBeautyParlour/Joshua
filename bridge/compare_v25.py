import bpy,json
from pathlib import Path
base=Path.home()/"Documents"/"JoshuaBlenderBridge"/"outputs"
def capture(file):
 bpy.ops.wm.open_mainfile(filepath=str(file))
 s=bpy.context.scene;r=bpy.data.objects["Armature"]; result={}
 for f in range(1,97):
  s.frame_set(f); w=r.matrix_world
  result[f]={}
  for side in ("l","r"):
   a=w@r.pose.bones["foot_"+side].head
   t=w@r.pose.bones["ball_"+side].tail
   result[f][side]=(tuple(a),tuple(t))
 return result
a=capture(base/"v24"/"rephidim_v24.blend")
b=capture(base/"v25"/"rephidim_v25.blend")
import math,statistics
groups={"v24":[],"v25":[]}
for f in range(1,96):
 if f in (32,64):continue
 for side in ("l","r"):
  af,tf=a[f][side];an,tn=a[f+1][side]
  if max(tf[2],tn[2])>=.055 or max(af[2],an[2])>=.135:continue
  for label,data in [("v24",a),("v25",b)]:
   p=data[f][side][0];q=data[f+1][side][0]
   groups[label].append(math.hypot(p[0]-q[0],p[1]-q[1]))
report={k:{"samples":len(v),"mean_m_per_frame":statistics.mean(v),"median_m_per_frame":statistics.median(v),"p95_m_per_frame":sorted(v)[int(.95*(len(v)-1))]} for k,v in groups.items()}
print("CONTACT_COMPARISON",json.dumps(report),flush=True)

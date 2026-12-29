import argparse,base64,getpass,hashlib,json,os,pathlib,subprocess,time,urllib.request,urllib.error
REPO="SolaceBeautyParlour/Joshua"; BRANCH="blender-bridge-setup"
API="https://api.github.com/repos/"+REPO+"/contents/"
PINS={"pipeline_v20.py":"daaf04b0aeb5230069a442705dcd0aaf0019b684","pipeline_v21.py":"32ecaeaa46d0ffa241756c99144cade7a7424489"}
def req(path,t,payload=None):
 url=API+path+("?ref="+BRANCH if payload is None else "")
 data=json.dumps(payload).encode() if payload else None
 r=urllib.request.Request(url,data=data,method="PUT" if data else "GET",headers={"Authorization":"Bearer "+t,"Accept":"application/vnd.github+json","User-Agent":"Joshua-Final-Bridge","Content-Type":"application/json"})
 with urllib.request.urlopen(r,timeout=60) as f:return json.load(f)
def read(path,t):
 x=req(path,t);return base64.b64decode(x["content"]),x["sha"]
def write(path,data,t):
 try: _,sha=read(path,t)
 except urllib.error.HTTPError as e:
  if e.code!=404:raise
  sha=None
 p={"message":"Joshua V21 "+path,"branch":BRANCH,"content":base64.b64encode(data).decode()}
 if sha:p["sha"]=sha
 req(path,t,p)
def main():
 p=argparse.ArgumentParser();p.add_argument("--blender",required=True);a=p.parse_args()
 exe=pathlib.Path(a.blender)
 if not exe.is_file():raise SystemExit("Blender not found")
 t=getpass.getpass("GitHub token (hidden): ").strip()
 if not t:raise SystemExit("Token required")
 base=pathlib.Path.home()/"Documents"/"JoshuaBlenderBridge"/"outputs"
 source=base/"v19"/"rephidim_v19.blend"
 out=base/"v21";out.mkdir(parents=True,exist_ok=True)
 if not source.is_file():raise SystemExit("Missing V19 master: "+str(source))
 for name,pin in PINS.items():
  data,_=read("bridge/"+name,t)
  if hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()!=pin:raise SystemExit("Integrity mismatch: "+name)
  (out/name).write_bytes(data)
 env=os.environ.copy();env["JOSHUA_BRIDGE_OUTPUT"]=str(out)
 current=source
 for version in (20,21):
  print("Running V"+str(version),flush=True)
  p=subprocess.run([str(exe),"--background",str(current),"--python-exit-code","1","--python",str(out/("pipeline_v"+str(version)+".py"))],capture_output=True,text=True,timeout=2400,env=env)
  if p.returncode or ("JOSHUA_V"+str(version)+"_OK") not in p.stdout:raise RuntimeError((p.stderr+"\n"+p.stdout)[-3000:])
  current=out/("rephidim_v"+str(version)+".blend")
  if not current.is_file():raise RuntimeError("Missing scene "+str(current))
 glb=out/"rephidim_v21.glb"
 import struct
 data=glb.read_bytes()
 if len(data)<12 or struct.unpack("<4sII",data[:12])!=(b"glTF",2,len(data)):raise RuntimeError("Invalid GLB")
 manifest=json.loads((out/"manifest_v21.json").read_text())
 for shot in manifest["shots"]:
  image=(out/(shot["id"]+".png")).read_bytes()
  if not image.startswith(b"\x89PNG") or len(image)>3*1024*1024:raise RuntimeError("Invalid preview")
  write("bridge/previews_v21/"+shot["id"]+".png.b64",base64.b64encode(image),t)
 write("bridge/previews_v21/manifest.json",(out/"manifest_v21.json").read_bytes(),t)
 result={"ok":True,"output":str(out),"glb_bytes":len(data),"status":"prototype_requires_game_integration","manifest":manifest}
 write("bridge/v21-result.json",json.dumps(result,indent=2).encode(),t)
 print("V21 complete:",out,flush=True)
if __name__=="__main__":
 try:main()
 except Exception as e:print("V21 FAILED:",e,flush=True);raise

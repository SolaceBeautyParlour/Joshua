import os,sys,json,base64,hashlib,pathlib,subprocess,getpass,urllib.request,urllib.error,time
REPO="SolaceBeautyParlour/Joshua"; BRANCH="blender-bridge-setup"
PINS={"pipeline_v20.py":"daaf04b0aeb5230069a442705dcd0aaf0019b684","pipeline_v21.py":"32ecaeaa46d0ffa241756c99144cade7a7424489","pipeline_v22.py":"eb4161651da13e7b0ea98308b277a73e7893b8df","chapter_runtime_v16.mjs":"218959b8de27fcbf1f48f716c5138fa34ec1a600","playtest_v22.html":"ecebd0b0a021e707259b4913026754da0f1fdfe3"}
API="https://api.github.com/repos/"+REPO+"/contents/"
def request(path,token,payload=None):
 url=API+path+("?ref="+BRANCH if payload is None else "")
 req=urllib.request.Request(url,data=json.dumps(payload).encode() if payload else None,method="PUT" if payload else "GET",headers={"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","User-Agent":"Joshua-Final-V22","Content-Type":"application/json"})
 with urllib.request.urlopen(req,timeout=120) as r:return json.load(r)
def read(path,t):
 a=request(path,t);return base64.b64decode(a["content"]),a["sha"]
def write(path,data,t):
 try: _,sha=read(path,t)
 except urllib.error.HTTPError as e:
  if e.code!=404:raise
  sha=None
 p={"message":"Joshua final V22: "+path,"branch":BRANCH,"content":base64.b64encode(data).decode()}
 if sha:p["sha"]=sha
 request(path,t,p)
def main():
 import argparse
 p=argparse.ArgumentParser();p.add_argument("--blender",required=True);a=p.parse_args()
 exe=pathlib.Path(a.blender)
 if not exe.is_file():raise RuntimeError("Blender executable missing")
 t=os.environ.pop("JOSHUA_TOKEN","") or getpass.getpass("GitHub token (hidden): ").strip()
 if not t:raise RuntimeError("Token required")
 base=pathlib.Path.home()/"Documents"/"JoshuaBlenderBridge"/"outputs"
 src=base/"v19"/"rephidim_v19.blend";out=base/"v22";out.mkdir(parents=True,exist_ok=True)
 if not src.is_file():raise RuntimeError("Missing V19 master: "+str(src))
 for name,pin in PINS.items():
  data,_=read("bridge/"+name,t)
  if hashlib.sha1(b"blob "+str(len(data)).encode()+bytes([0])+data).hexdigest()!=pin:raise RuntimeError("Integrity mismatch "+name)
  (out/name).write_bytes(data)
 env=os.environ.copy();env["JOSHUA_BRIDGE_OUTPUT"]=str(out)
 current=src
 for v in (20,21,22):
  print("Running V"+str(v),flush=True)
  log=out/("v"+str(v)+".log")
  with log.open("w",encoding="utf-8") as f:
   proc=subprocess.Popen([str(exe),"--background",str(current),"--python-exit-code","1","--python",str(out/("pipeline_v"+str(v)+".py"))],stdout=f,stderr=subprocess.STDOUT,env=env)
   while proc.poll() is None:
    time.sleep(20)
    print("V"+str(v)+" running; log:",log,flush=True)
  txt=log.read_text(encoding="utf-8",errors="replace")
  if proc.returncode or ("JOSHUA_V"+str(v)+"_OK") not in txt:raise RuntimeError("V"+str(v)+" failed; see "+str(log)+"\\n"+txt[-1500:])
  current=out/("rephidim_v"+str(v)+".blend")
  if not current.is_file():raise RuntimeError("Missing "+str(current))
 glb=out/"rephidim_v22.glb";data=glb.read_bytes()
 import struct
 if len(data)<12 or struct.unpack("<4sII",data[:12])!=(b"glTF",2,len(data)):raise RuntimeError("Invalid GLB")
 if len(data)>90*1024*1024:raise RuntimeError("GLB exceeds safe GitHub contents limit; local output retained")
 spec=json.loads((base/"v19"/"chapter_v19.json").read_text())
 manifest=json.loads((out/"manifest_v21.json").read_text());spec["shots"]=manifest["shots"]
 (out/"chapter.json").write_text(json.dumps(spec,indent=2),encoding="utf-8")
 # Verify the objective chain and coordinates without requiring Node.
 ids=[o["id"] for o in spec["objectives"]]
 assert len(ids)==len(set(ids)) and ids
 assert [o["next"] for o in spec["objectives"]]==ids[1:]+[None]
 for s in manifest["shots"]:
  assert s["start"]<=s["end"]
 assert all((out/"frames"/("%04d.png"%i)).is_file() for i in range(1,121))
 print("Publishing validated candidate to staging branch only",flush=True)
 dest="assets/cinematics/rephidim_v22/"
 write(dest+"rephidim_v22.glb",data,t)
 for name in ("chapter.json","chapter_runtime_v16.mjs","playtest_v22.html"):
  write(dest+name,(out/name).read_bytes(),t)
 result={"ok":True,"status":"candidate_requires_visual_and_gameplay_review","glb_bytes":len(data),"frames":120,"output":str(out),"asset_path":dest,"main_modified":False}
 write("bridge/v22-result.json",json.dumps(result,indent=2).encode(),t)
 print("V22 complete. Local output:",out,flush=True)
 print("Staging asset:",dest,flush=True)
if __name__=="__main__":
 try:main()
 except Exception as e:print("V22 FAILED:",e,flush=True);sys.exit(1)

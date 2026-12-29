import argparse,base64,getpass,hashlib,json,os,pathlib,subprocess,time,urllib.request,urllib.error
REPO="SolaceBeautyParlour/Joshua"; BRANCH="blender-bridge-setup"
API="https://api.github.com/repos/"+REPO+"/contents/"
PIN="daaf04b0aeb5230069a442705dcd0aaf0019b684"
CMD="bridge/v20-command.json"; RESULT="bridge/v20-result.json"
def req(path,token,ref=None,payload=None):
 url=API+path+("?ref="+ref if ref else "")
 data=json.dumps(payload).encode() if payload is not None else None
 r=urllib.request.Request(url,data=data,method="PUT" if data else "GET",headers={"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","User-Agent":"Joshua-Bridge-V20","Content-Type":"application/json"})
 with urllib.request.urlopen(r,timeout=60) as f: return json.load(f)
def read(path,t):
 x=req(path,t,BRANCH); return base64.b64decode(x["content"]),x["sha"]
def write(path,data,t):
 try: _,sha=read(path,t)
 except urllib.error.HTTPError as e:
  if e.code!=404: raise
  sha=None
 p={"message":"V20 output "+path,"branch":BRANCH,"content":base64.b64encode(data).decode()}
 if sha:p["sha"]=sha
 req(path,t,payload=p)
def run(exe,out,t):
 src,_=read("bridge/pipeline_v20.py",t)
 if hashlib.sha1(b"blob "+str(len(src)).encode()+b"\0"+src).hexdigest()!=PIN: raise ValueError("Generator integrity mismatch")
 source=out.parent/"v19"/"rephidim_v19.blend"
 if not source.is_file(): raise ValueError("Missing V19 master: "+str(source))
 out.mkdir(parents=True,exist_ok=True)
 script=out/"pipeline_v20.py"; script.write_bytes(src)
 for name in ("rephidim_v20.blend","cinematic_v20.json","V20_01_Arrival.png","V20_02_Water.png","V20_03_Altar.png"):
  (out/name).unlink(missing_ok=True)
 env=os.environ.copy(); env["JOSHUA_BRIDGE_OUTPUT"]=str(out)
 p=subprocess.run([str(exe),"--background",str(source),"--python-exit-code","1","--python",str(script)],capture_output=True,text=True,timeout=2400,env=env)
 if p.returncode or "JOSHUA_V20_OK" not in p.stdout: raise RuntimeError((p.stderr+"\n"+p.stdout)[-2400:])
 manifest=json.loads((out/"cinematic_v20.json").read_text())
 if len(manifest["shots"])!=3 or not (out/"rephidim_v20.blend").is_file(): raise ValueError("Incomplete output")
 for shot in manifest["shots"]:
  data=(out/(shot["id"]+".png")).read_bytes()
  if not data.startswith(b"\x89PNG") or len(data)>3*1024*1024: raise ValueError("Invalid or oversized preview")
  write("bridge/previews_v20/"+shot["id"]+".png.b64",base64.b64encode(data),t)
 write("bridge/previews_v20/cinematic.json",(out/"cinematic_v20.json").read_bytes(),t)
 return {"ok":True,"shots":manifest["shots"],"blend_bytes":(out/"rephidim_v20.blend").stat().st_size,"status":"directed_prototype","output":str(out)}
def main():
 p=argparse.ArgumentParser();p.add_argument("--blender",required=True);a=p.parse_args()
 exe=pathlib.Path(a.blender)
 if not exe.is_file(): raise SystemExit("Blender not found")
 t=getpass.getpass("GitHub fine-grained token (input hidden): ").strip()
 if not t: raise SystemExit("Token required")
 out=pathlib.Path.home()/"Documents"/"JoshuaBlenderBridge"/"outputs"/"v20"
 print("Joshua Bridge V20 connected.",flush=True)
 while True:
  try:
   raw,sha=read(CMD,t); cmd=json.loads(raw)
   if cmd.get("status")=="queued" and cmd.get("action")=="generate_pipeline":
    print("Generating V20",flush=True)
    try: result=run(exe,out,t)
    except Exception as e: result={"ok":False,"error":str(e)}
    write(RESULT,json.dumps({"task_id":cmd["id"],"result":result},indent=2).encode(),t)
    cmd["status"]="completed"
    req(CMD,t,payload={"message":"Complete V20 task","branch":BRANCH,"sha":sha,"content":base64.b64encode(json.dumps(cmd).encode()).decode()})
    print("V20 result:",result,flush=True); return
  except KeyboardInterrupt: return
  except Exception as e: print("Polling error:",e,flush=True)
  time.sleep(12)
if __name__=="__main__": main()

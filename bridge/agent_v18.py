#!/usr/bin/env python3
"""Joshua V18: pinned generator, validation and explicit publication."""
import argparse, base64, getpass, hashlib, json, os, pathlib, struct, subprocess, time, urllib.request, urllib.error
REPO="SolaceBeautyParlour/Joshua"
BRANCH="blender-bridge-setup"
DEST="asset-prep-20261229"
COMMAND="bridge/v18-command.json"
RESULT="bridge/v18-result.json"
GEN="bridge/pipeline_v18.py"
PIN="aa1412daa048980fe4a96e788affcc6a14b538dd"
API="https://api.github.com/repos/"+REPO+"/contents/"
def req(path,token,ref=None,payload=None):
    url=API+path+("?ref="+ref if ref else "")
    data=json.dumps(payload).encode() if payload is not None else None
    r=urllib.request.Request(url,data=data,method="PUT" if data else "GET",headers={"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","User-Agent":"Joshua-Bridge-V18","Content-Type":"application/json"})
    with urllib.request.urlopen(r,timeout=45) as f: return json.load(f)
def read(path,token,ref):
    x=req(path,token,ref); return base64.b64decode(x["content"]),x["sha"]
def write(path,data,token,branch,message):
    try: _,sha=read(path,token,branch)
    except urllib.error.HTTPError as e:
        if e.code!=404: raise
        sha=None
    p={"message":message,"branch":branch,"content":base64.b64encode(data).decode()}
    if sha: p["sha"]=sha
    req(path,token,payload=p)
def validate(out):
    p=out/"rephidim_v18.glb"
    data=p.read_bytes()
    if len(data)<12 or len(data)>20*1024*1024: raise ValueError("GLB size outside limits")
    magic,version,length=struct.unpack("<4sII",data[:12])
    if magic!=b"glTF" or version!=2 or length!=len(data): raise ValueError("Invalid GLB header")
    chapter=json.loads((out/"chapter_v15.json").read_text(encoding="utf-8"))
    ids=[x["id"] for x in chapter["objectives"]]
    if ids!=["arrival","water","altar"] or chapter["objectives"][-1]["next"] is not None: raise ValueError("Invalid objective chain")
    return {"ok":True,"objectives":ids,"glb_bytes":len(data),"preview_exists":(out/"rephidim_v18.png").is_file(),"blend_exists":(out/"rephidim_v18.blend").is_file()}
def run(action,exe,out,token):
    if action=="health_check":
        p=subprocess.run([str(exe),"--background","--version"],capture_output=True,text=True,timeout=60)
        return {"ok":p.returncode==0,"version":p.stdout[:300]}
    if action=="generate_pipeline":
        source,_=read(GEN,token,BRANCH)
        digest=hashlib.sha1(b"blob "+str(len(source)).encode()+b"\0"+source).hexdigest()
        if digest!=PIN: raise ValueError("Generator integrity check failed")
        out.mkdir(parents=True,exist_ok=True)
        script=out/"rephidim_v18.py"; script.write_bytes(source)
        for name in ("rephidim_v18.glb","rephidim_v18.png","rephidim_v18.blend"):
            (out/name).unlink(missing_ok=True)
        env=os.environ.copy(); env["JOSHUA_BRIDGE_OUTPUT"]=str(out)
        p=subprocess.run([str(exe),"--background","--factory-startup","--python-exit-code","1","--python",str(script)],capture_output=True,text=True,timeout=1800,env=env)
        if p.returncode or "JOSHUA_V18_OK" not in p.stdout: raise RuntimeError((p.stderr+"\n"+p.stdout)[-2200:])
        result=validate(out); result["blender_version"]="5.3"
        for name in ("rephidim_v18.png","SHOT_01_ESTABLISH.png","SHOT_02_POOL.png","SHOT_03_ALTAR.png"):
            data=(out/name).read_bytes()
            if len(data)>3*1024*1024: raise ValueError("Preview too large")
            write("bridge/previews_v18/"+name+".b64",base64.b64encode(data),token,BRANCH,"Upload review preview "+name)
        write("bridge/previews_v18/chapter.json",(out/"chapter_v15.json").read_bytes(),token,BRANCH,"Upload chapter specification")
        result["previews"]="bridge/previews_v18"; return result
    if action=="validate_pipeline": return validate(out)
    if action=="upload_preview":
        result=validate(out)
        for name in ("rephidim_v18.png","SHOT_01_ESTABLISH.png","SHOT_02_POOL.png","SHOT_03_ALTAR.png"):
            data=(out/name).read_bytes()
            if len(data)>3*1024*1024: raise ValueError("Preview too large")
            write("bridge/previews_v18/"+name+".b64",base64.b64encode(data),token,BRANCH,"Upload review preview "+name)
        result["previews"]="bridge/previews_v18"; return result
    if False and action=="publish_pipeline":
        result=validate(out)
        data=(out/"rephidim_v18.glb").read_bytes()
        write("assets/cinematics/rephidim_v18.glb",data,token,DEST,"Publish validated environment pipeline asset")
        result["published_to"]=DEST; return result
    raise ValueError("Action not allowlisted")
def main():
    p=argparse.ArgumentParser(); p.add_argument("--blender",required=True); p.add_argument("--interval",type=int,default=12); a=p.parse_args()
    exe=pathlib.Path(a.blender)
    if not exe.is_file(): raise SystemExit("Blender executable not found")
    token=getpass.getpass("GitHub fine-grained token (input hidden): ").strip()
    if not token: raise SystemExit("Token required")
    out=pathlib.Path.home()/"Documents"/"JoshuaBlenderBridge"/"outputs"/"v18"
    print("Joshua Bridge V18 connected. Output:",out,flush=True)
    print("Waiting for allowlisted tasks. Ctrl+C to stop.",flush=True)
    while True:
        try:
            raw,sha=read(COMMAND,token,BRANCH); cmd=json.loads(raw)
            if cmd.get("status")=="queued":
                ident=str(cmd.get("id","")); action=cmd.get("action")
                print("Received",ident,action,flush=True)
                try: result=run(action,exe,out,token)
                except Exception as e: result={"ok":False,"error":str(e)}
                doc={"task_id":ident,"result":result,"completed_at_utc":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())}
                write(RESULT,json.dumps(doc,indent=2).encode(),token,BRANCH,"V18 task result "+ident)
                cmd["status"]="completed"
                # Use the original SHA to avoid overwriting a newer queued task.
                payload={"message":"Complete V18 task "+ident,"branch":BRANCH,"sha":sha,"content":base64.b64encode(json.dumps(cmd,indent=2).encode()).decode()}
                req(COMMAND,token,payload=payload)
                print("Task finished:",result,flush=True)
        except KeyboardInterrupt: print("Stopped."); return
        except Exception as e: print("Polling error:",e,flush=True)
        time.sleep(max(5,a.interval))
if __name__=="__main__": main()

#!/usr/bin/env python3
"""Joshua Blender Bridge: GitHub-polling, allowlisted local Blender runner."""
import argparse, base64, getpass, hashlib, json, os, pathlib, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

OWNER_REPO = "SolaceBeautyParlour/Joshua"
BRANCH = "blender-bridge-setup"
COMMAND_PATH = "bridge/v3-command.json"
RESULT_PATH = "bridge/v3-result.json"
API = "https://api.github.com"
MARKER = "JOSHUA_BRIDGE_RESULT="

def request_json(url, token, method="GET", payload=None):
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    headers = {"Accept":"application/vnd.github+json","Authorization":"Bearer "+token,
               "X-GitHub-Api-Version":"2022-11-28","User-Agent":"Joshua-Blender-Bridge/1.0"}
    if data is not None: headers["Content-Type"]="application/json"
    req=urllib.request.Request(url,data=data,method=method,headers=headers)
    try:
        with urllib.request.urlopen(req,timeout=30) as response:
            raw=response.read()
            return json.loads(raw.decode("utf-8")) if raw else {}
    except urllib.error.HTTPError as exc:
        detail=exc.read().decode("utf-8","replace")
        raise RuntimeError(f"GitHub API HTTP {exc.code}: {detail[:500]}") from exc

def get_file(path,token):
    url=f"{API}/repos/{OWNER_REPO}/contents/{urllib.parse.quote(path)}?ref={urllib.parse.quote(BRANCH)}"
    item=request_json(url,token)
    return json.loads(base64.b64decode(item["content"]).decode("utf-8")),item["sha"]

def put_file(path,content_text,sha,token,message):
    url=f"{API}/repos/{OWNER_REPO}/contents/{urllib.parse.quote(path)}"
    payload={"message":message,"content":base64.b64encode(content_text.encode("utf-8")).decode("ascii"),"branch":BRANCH}
    if sha: payload["sha"]=sha
    return request_json(url,token,"PUT",payload)

def blender_smoke_test(blender_exe,output_dir,timeout):
    output_dir.mkdir(parents=True,exist_ok=True)
    script=r'''
import bpy, sys, os, json, platform
out=os.environ["JOSHUA_BRIDGE_OUTPUT"]
bpy.ops.wm.read_factory_settings(use_empty=False)
scene=bpy.context.scene
scene.render.engine="BLENDER_EEVEE"
scene.render.resolution_x=160
scene.render.resolution_y=90
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.render.filepath=os.path.join(out,"blender_bridge_smoke.png")
scene.render.image_settings.color_mode="RGBA"
## Render skipped for lightweight bridge health check.
blend_path=os.path.join(out,"blender_bridge_smoke.blend")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
report={"ok":True,"blender_version":bpy.app.version_string,"blender_version_tuple":list(bpy.app.version),
"python_version":sys.version.split()[0],"python_executable":sys.executable,"binary_path":bpy.app.binary_path,
"render_engine":scene.render.engine,"render_resolution":[scene.render.resolution_x,scene.render.resolution_y],
"render_png":None,"blend_file":blend_path,"platform":platform.platform()}
print("JOSHUA_BRIDGE_RESULT="+json.dumps(report))
'''
    env=os.environ.copy()
    env["JOSHUA_BRIDGE_OUTPUT"]=str(output_dir)
    proc=subprocess.run([str(blender_exe),"--background","--python-expr",script],
      capture_output=True,text=True,timeout=timeout,env=env)
    combined=(proc.stdout or "")+"\n"+(proc.stderr or "")
    report=None
    for line in combined.splitlines():
        if line.startswith(MARKER):
            try: report=json.loads(line[len(MARKER):])
            except Exception: pass
    if proc.returncode!=0 or not report:
        return {"ok":False,"return_code":proc.returncode,"stdout_tail":(proc.stdout or "")[-2500:],
                "stderr_tail":(proc.stderr or "")[-2500:]}
    return report


# Only this reviewed, pinned generator may be executed.
ASSET_PATH = "bridge/chapter1_terrain_prototype.py"
ASSET_BLOB_SHA = "dfdbca811ec593c7b3bef64859752c14f41aa844"
def terrain_prototype(blender_exe, output_dir, timeout, token):
    url=f"{API}/repos/{OWNER_REPO}/contents/{ASSET_PATH}?ref={urllib.parse.quote(BRANCH)}"
    item=request_json(url,token)
    source=base64.b64decode(item["content"])
    digest=hashlib.sha1(b"blob "+str(len(source)).encode()+bytes([0])+source).hexdigest()
    if digest != ASSET_BLOB_SHA: raise RuntimeError("Generator integrity check failed.")
    output_dir.mkdir(parents=True,exist_ok=True)
    script_path=output_dir/"chapter1_terrain_prototype.py"
    script_path.write_bytes(source)
    env=os.environ.copy(); env["JOSHUA_BRIDGE_OUTPUT"]=str(output_dir)
    proc=subprocess.run([str(blender_exe),"--background","--factory-startup","--python-exit-code","1","--python",str(script_path)],capture_output=True,text=True,timeout=timeout,env=env)
    report=None
    for line in (proc.stdout or "").splitlines():
        if line.startswith("JOSHUA_ASSET_RESULT="):
            report=json.loads(line.split("=",1)[1])
    if proc.returncode or not report:
        return {"ok":False,"return_code":proc.returncode,"stdout_tail":(proc.stdout or "")[-1800:],"stderr_tail":(proc.stderr or "")[-1800:]}
    return report

def publish_terrain(output_dir, token):
    path=output_dir/"chapter1_terrain_prototype.glb"
    data=path.read_bytes()
    if len(data)>20*1024*1024: raise RuntimeError("Terrain exceeds 20 MB limit")
    target="assets/terrain/chapter1_terrain_prototype.glb"
    url=f"{API}/repos/{OWNER_REPO}/contents/{target}"
    sha=None
    try:
        existing=request_json(url+"?ref=asset-prep-20261229",token)
        sha=existing.get("sha")
    except RuntimeError as exc:
        if "HTTP 404" not in str(exc): raise
    payload={"message":"Add Chapter 1 terrain prototype","content":base64.b64encode(data).decode("ascii"),"branch":"asset-prep-20261229"}
    if sha: payload["sha"]=sha
    request_json(url,token,"PUT",payload)
    return {"ok":True,"path":target,"bytes":len(data)}

def main():
    parser=argparse.ArgumentParser(description="Joshua Blender Bridge agent")
    parser.add_argument("--blender",required=True,help="Full path to blender.exe")
    parser.add_argument("--interval",type=int,default=12)
    parser.add_argument("--once",action="store_true")
    parser.add_argument("--timeout",type=int,default=180)
    args=parser.parse_args()
    blender_exe=pathlib.Path(args.blender).expanduser()
    if not blender_exe.is_file(): raise SystemExit(f"Cannot find blender.exe: {blender_exe}")
    token=getpass.getpass("GitHub fine-grained token (input hidden): ").strip()
    if not token: raise SystemExit("No token supplied.")
    output_dir=pathlib.Path.home()/"Documents"/"JoshuaBlenderBridge"/"outputs"
    print("Joshua Blender Bridge V3 connected.")
    print(f"Repository: {OWNER_REPO} | branch: {BRANCH}")
    print(f"Blender: {blender_exe}")
    print(f"Output folder: {output_dir}")
    print("Waiting for queued allowlisted tasks. Press Ctrl+C to stop.")
    while True:
        try:
            command,command_sha=get_file(COMMAND_PATH,token)
            if command.get("status")=="queued":
                task_id=str(command.get("id",""))
                action=command.get("action")
                print(f"\nReceived task {task_id}: {action}")
                if action=="health_check":
                    try: result=blender_smoke_test(blender_exe,output_dir,args.timeout)
                    except subprocess.TimeoutExpired: result={"ok":False,"error":f"Blender timed out after {args.timeout} seconds."}
                    except Exception as exc: result={"ok":False,"error":repr(exc)}
                elif action=="terrain_prototype":
                    try: result=terrain_prototype(blender_exe,output_dir,args.timeout,token)
                    except subprocess.TimeoutExpired: result={"ok":False,"error":f"Blender timed out after {args.timeout} seconds."}
                    except Exception as exc: result={"ok":False,"error":repr(exc)}
                elif action=="publish_terrain":
                    try: result=publish_terrain(output_dir,token)
                    except Exception as exc: result={"ok":False,"error":repr(exc)}
                else: result={"ok":False,"error":"Action not allowlisted by this bridge version."}
                completed=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
                result_doc={"task_id":task_id,"completed_at_utc":completed,"result":result}
                try: _,result_sha=get_file(RESULT_PATH,token)
                except Exception: result_sha=None
                put_file(RESULT_PATH,json.dumps(result_doc,indent=2),result_sha,token,f"Blender bridge result {task_id}")
                command["status"]="completed"
                command["completed_at_utc"]=completed
                put_file(COMMAND_PATH,json.dumps(command,indent=2),command_sha,token,f"Complete Blender bridge task {task_id}")
                print("Task completed. Result written to bridge/result.json.")
                if result.get("ok"): print(f"Blender {result.get('blender_version')} | render: {result.get('render_png')}")
                else: print("Task reported an error; inspect bridge/result.json.")
                if args.once: return
            else: print(".",end="",flush=True)
        except KeyboardInterrupt:
            print("\nBridge stopped by user."); return
        except Exception as exc: print(f"\nBridge polling error: {exc}")
        if args.once: return
        time.sleep(max(5,args.interval))

if __name__=="__main__": main()

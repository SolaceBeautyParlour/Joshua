"""Run and encode the V27 directed cinematic review from the V25 master."""
import argparse, base64, getpass, hashlib, json, os, shutil, ssl, subprocess, sys, urllib.error, urllib.request
from pathlib import Path

REPO="SolaceBeautyParlour/Joshua"
BRANCH="blender-bridge-setup"
PIPE_SHA="404870b09b8e7dca484041f707c1b0e9a784ad63"
try:
    import certifi
    context=ssl.create_default_context(cafile=certifi.where())
except ImportError:
    context=ssl.create_default_context()

def request(path, token, payload=None):
    url="https://api.github.com/repos/"+REPO+"/contents/"+path
    if payload is None:
        url+="?ref="+BRANCH
    req=urllib.request.Request(url,data=json.dumps(payload).encode() if payload is not None else None,
        method="PUT" if payload is not None else "GET",
        headers={"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json",
                 "User-Agent":"Joshua-V27","Content-Type":"application/json"})
    with urllib.request.urlopen(req,context=context,timeout=120) as response:
        return json.load(response)

def publish(path,data,token):
    try:
        sha=request(path,token)["sha"]
    except urllib.error.HTTPError as error:
        if error.code!=404: raise
        sha=None
    payload={"message":"Joshua V27 review: "+path,"branch":BRANCH,
             "content":base64.b64encode(data).decode()}
    if sha: payload["sha"]=sha
    request(path,token,payload)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--blender",required=True)
    p.add_argument("--no-publish",action="store_true")
    args=p.parse_args()
    blender=Path(args.blender)
    ffmpeg=shutil.which("ffmpeg")
    if not blender.is_file() or not ffmpeg:
        raise RuntimeError("Blender executable and ffmpeg on PATH are required")
    base=Path.home()/"Documents"/"JoshuaBlenderBridge"/"outputs"
    source=base/"v25"/"rephidim_v25.blend"
    if not source.is_file(): raise RuntimeError("Missing V25 master: "+str(source))
    token=os.environ.pop("JOSHUA_TOKEN","") or getpass.getpass("GitHub token (hidden): ").strip()
    if not token: raise RuntimeError("GitHub token required")
    out=base/"v27"; out.mkdir(parents=True,exist_ok=True)
    data=base64.b64decode(request("bridge/pipeline_v27.py",token)["content"])
    digest=hashlib.sha1(b"blob "+str(len(data)).encode()+bytes([0])+data).hexdigest()
    if digest!=PIPE_SHA: raise RuntimeError("Pipeline integrity mismatch")
    (out/"pipeline_v27.py").write_bytes(data)
    env=os.environ.copy(); env["JOSHUA_BRIDGE_OUTPUT"]=str(out); env["JOSHUA_RENDER_SEQUENCE"]="1"
    print("Rendering 96 CPU frames. This can take several minutes.",flush=True)
    with (out/"v27.log").open("w",encoding="utf-8") as log:
        subprocess.run([str(blender),"--background",str(source),"--python-exit-code","1","--python",str(out/"pipeline_v27.py")],
                       env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
    report=json.loads((out/"v27-result.json").read_text(encoding="utf-8"))
    if report["rendered_frames"]!=96: raise RuntimeError("Incomplete render")
    movie=out/"rephidim_v27.mp4"
    subprocess.run([ffmpeg,"-y","-framerate","24","-i",str(out/"frames"/"%04d.png"),"-frames:v","96",
                    "-vf","crop=720:404","-c:v","libx264","-crf","18","-pix_fmt","yuv420p","-movflags","+faststart",str(movie)],check=True)
    if not args.no_publish:
        if movie.stat().st_size>50*1024*1024: raise RuntimeError("Video too large for review upload")
        publish("assets/cinematics/rephidim_v27_review/rephidim_v27.mp4",movie.read_bytes(),token)
        publish("bridge/v27-result.json",(out/"v27-result.json").read_bytes(),token)
    print("V27 review:",movie,flush=True)

if __name__=="__main__":
    try: main()
    except Exception as error:
        print("V27 failed:",error,flush=True); sys.exit(1)

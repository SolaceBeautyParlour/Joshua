"""Run Joshua V23 review on the existing local V22 master."""
import argparse, base64, getpass, hashlib, json, os, ssl, subprocess, sys, urllib.error, urllib.request
from pathlib import Path

REPO = "SolaceBeautyParlour/Joshua"
BRANCH = "blender-bridge-setup"
PIPE_SHA = "5356353cbb54a9d0e04cff72a0686efa62b23ff0"
MODEL_REF = "c20d8db3215edde0f4ce5b7687ed2105be77f651"
MODEL_SHA = "76fb3eb2b23de748368b5fecc0862e06a0321e2c"
PEASANT_SHA = "4177dbb1e04680baa103ed750d1e861d97afc14f"
HEAD_SHA = "bc4b0dcf3aec27660769dfe394ea29201ce50905"
try:
    import certifi
    context = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    context = ssl.create_default_context()

def request(path, token, payload=None):
    url = "https://api.github.com/repos/" + REPO + "/contents/" + path
    if payload is None:
        url += "?ref=" + (MODEL_REF if path.startswith("assets/characters/") else BRANCH)
    req = urllib.request.Request(url, data=json.dumps(payload).encode() if payload is not None else None,
        method="PUT" if payload is not None else "GET",
        headers={"Authorization": "Bearer " + token, "Accept": "application/vnd.github+json",
                 "User-Agent": "Joshua-V23-Review", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, context=context, timeout=120) as response:
        return json.load(response)

def download(path, token, expected):
    data = base64.b64decode(request(path, token)["content"])
    digest = hashlib.sha1(b"blob " + str(len(data)).encode() + bytes([0]) + data).hexdigest()
    if digest != expected:
        raise RuntimeError("Integrity mismatch for " + path)
    return data

def publish(path, data, token):
    try:
        sha = request(path, token)["sha"]
    except urllib.error.HTTPError as error:
        if error.code != 404:
            raise
        sha = None
    payload = {"message": "Joshua V23 review: " + path, "branch": BRANCH,
               "content": base64.b64encode(data).decode()}
    if sha:
        payload["sha"] = sha
    request(path, token, payload)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--blender", required=True)
    parser.add_argument("--no-publish", action="store_true")
    parser.add_argument("--yaw", type=float, default=0, help="Character facing adjustment in degrees")
    args = parser.parse_args()
    exe = Path(args.blender)
    if not exe.is_file():
        raise RuntimeError("Blender executable not found")
    base = Path.home() / "Documents" / "JoshuaBlenderBridge" / "outputs"
    source = base / "v22" / "rephidim_v22.blend"
    if not source.is_file():
        raise RuntimeError("V22 master missing: " + str(source))
    token = os.environ.pop("JOSHUA_TOKEN", "") or getpass.getpass("GitHub token (hidden): ").strip()
    if not token:
        raise RuntimeError("GitHub token required")
    out = base / "v23"
    out.mkdir(parents=True, exist_ok=True)
    (out / "pipeline_v23.py").write_bytes(download("bridge/pipeline_v23.py", token, PIPE_SHA))
    (out / "human-base.glb").write_bytes(download("assets/characters/candidates/human-base.glb", token, MODEL_SHA))
    (out / "peasant.glb").write_bytes(download("assets/characters/quaternius/wear/man/peasant.glb", token, PEASANT_SHA))
    (out / "man.glb").write_bytes(download("assets/characters/quaternius/characters/man.glb", token, HEAD_SHA))
    env = os.environ.copy()
    env["JOSHUA_BRIDGE_OUTPUT"] = str(out)
    env["JOSHUA_CHARACTER_YAW"] = str(args.yaw)
    result = out / "v23-result.json"
    if result.exists():
        result.unlink()
    print("Running V23 animation transfer and three review stills. Log:", out / "v23.log", flush=True)
    with (out / "v23.log").open("w", encoding="utf-8") as log:
        subprocess.run([str(exe), "--background", str(source), "--python-exit-code", "1",
                        "--python", str(out / "pipeline_v23.py")], env=env, stdout=log,
                       stderr=subprocess.STDOUT, check=True)
    if not result.is_file():
        raise RuntimeError("No review report generated; inspect v23.log")
    report = json.loads(result.read_text(encoding="utf-8"))
    if len(report["previews"]) != 3:
        raise RuntimeError("Incomplete review")
    if not args.no_publish:
        for shot in report["previews"]:
            name = shot["file"]
            if name not in {"preview_arrival.png", "preview_water.png", "preview_altar.png"}:
                raise RuntimeError("Unexpected preview name")
            data = (out / name).read_bytes()
            if not data.startswith(bytes.fromhex("89504e470d0a1a0a")):
                raise RuntimeError("Invalid PNG " + name)
            publish("assets/cinematics/rephidim_v23_review/" + name, data, token)
        publish("bridge/v23-result.json", result.read_bytes(), token)
    print("V23 review complete. Local output:", out, flush=True)
    print("Visual review and game integration are still required.", flush=True)

if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("V23 failed:", error, flush=True)
        sys.exit(1)

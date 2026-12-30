"""Create a labeled V25/V27 side-by-side review."""
import argparse, shutil, subprocess
from pathlib import Path

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--base",type=Path,default=Path.home()/"Documents"/"JoshuaBlenderBridge"/"outputs")
    args=p.parse_args()
    base=args.base
    out=base/"v27"
    font=base/"v25"/"arial.ttf"
    shutil.copyfile(font,out/"arial.ttf")
    def panel(label):
        return ("scale=576:324,setsar=1,pad=576:356:0:32:color=0x202020,"
                "drawtext=fontfile=arial.ttf:text="+label+":fontcolor=white:fontsize=18:x=12:y=5")
    filters="[0:v]"+panel("V25 source")+"[a];[1:v]"+panel("V27 refined")+"[b];[a][b]hstack=inputs=2[v]"
    subprocess.run(["ffmpeg","-y","-i",str(base/"v25"/"rephidim_v25.mp4"),
                    "-i",str(out/"rephidim_v27.mp4"),"-filter_complex",filters,
                    "-map","[v]","-an","-c:v","libx264","-crf","18","-pix_fmt","yuv420p",
                    "-movflags","+faststart","-shortest",str(out/"v25-v27-comparison.mp4")],
                   cwd=out,check=True)

if __name__=="__main__": main()

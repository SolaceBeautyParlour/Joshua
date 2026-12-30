import {chromium} from 'playwright';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
const arg=(key,fallback)=>{const i=args.indexOf(key);return i<0?fallback:args[i+1]};
const width=Number(arg('--width',960)),height=Number(arg('--height',540)),fps=Number(arg('--fps',24));
if(![width,height,fps].every(n=>Number.isInteger(n)&&n>0)||width%2||height%2)throw Error('Use positive integer dimensions, even width and height, and a positive integer fps.');
const playbackFps=Number(arg('--playback-fps',fps));
if(!Number.isInteger(playbackFps)||playbackFps<1)throw Error('Invalid playback fps.');
const selected=arg('--stage',null);
const from=Number(arg('--from',0));
const stages=selected===null?[0,1,2,3,4,5,6,7].filter(s=>s>=from):[Number(selected)];
if(stages.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Stage must be 0 through 7.');
const out=path.resolve(arg('--out',path.join(root,'artifacts','chapter-one-film')));
const frames=path.join(out,'frames');
await fs.mkdir(frames,{recursive:true});
if((await fs.readdir(frames)).length)throw Error('Choose an output directory with an empty frames folder.');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.bin':'application/octet-stream','.glb':'model/gltf-binary','.png':'image/png','.hdr':'application/octet-stream','.ogg':'audio/ogg','.wav':'audio/wav'};
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  const file=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
  const data=await fs.readFile(file);
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(data);
 }catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const segments=[];let frame=0;
const prefix=arg('--prefix',null);
if(prefix){
 const manifest=JSON.parse(await fs.readFile(prefix,'utf8'));
 if(manifest.fps!==fps)throw Error('Prefix frame rate differs.');
 for(const s of manifest.segments){
  if(s.startFrame!==frame||s.stage>=stages[0])throw Error('Invalid prefix sequence.');
  for(let i=0;i<s.frames;i++){const name=String(frame++).padStart(6,'0')+'.jpg';await fs.copyFile(path.join(manifest.framesDir,name),path.join(frames,name));}
  segments.push(s);
 }
}
try{
 browser=await chromium.launch({headless:true,executablePath:arg('--browser',undefined),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errors.push(m.text());});
 await page.addInitScript(()=>{
  window.requestAnimationFrame=()=>0;
  localStorage.setItem('joshua.cfg',JSON.stringify({quality:'low',sound:false,battery:true}));
 });
 await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',async route=>{
  const suffix=new URL(route.request().url()).pathname.split('three@0.160.0/')[1];
  const base=path.join(root,'node_modules','three'),file=path.resolve(base,suffix||'');
  if(!file.startsWith(base+path.sep)){await route.abort();return}
  try{await route.fulfill({path:file,headers:{'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'}})}catch{await route.abort()}
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'commit'});
 await page.waitForFunction(()=>!!window.__game,null,{polling:100,timeout:120000});
 await page.evaluate(({width,height})=>{
  const g=window.__game;
  g.renderer.setPixelRatio(1);g.renderer.setSize(width,height,false);
  g.cam.aspect=width/height;g.cam.updateProjectionMatrix();
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const c=canvas.getContext('2d',{alpha:false});
  const wrap=(text,max)=>{
   const lines=[];let line='';
   for(const word of text.split(/\s+/)){const next=line?line+' '+word:word;if(line&&c.measureText(next).width>max){lines.push(line);line=word}else line=next}
   if(line)lines.push(line);return lines;
  };
  window.captureChapterFrame=()=>{
   const s=g.storyFilmStatus;if(!s)return null;
   g.draw();c.drawImage(g.renderer.domElement,0,0,width,height);
   const scale=width/960,top=43*scale,bottom=91*scale;
   c.fillStyle='#15100cf2';c.fillRect(0,0,width,top);c.fillRect(0,height-bottom,width,bottom);
   c.fillStyle='#d6af6d';c.font='bold '+Math.round(15*scale)+'px Georgia';c.textAlign='left';c.textBaseline='middle';
   c.fillText('JOSHUA  /  CHAPTER ONE',24*scale,top/2);
   c.textAlign='right';c.fillText(s.title,width-24*scale,top/2);
   if(s.cue){
    c.textAlign='center';c.fillStyle='#d6af6d';c.font='bold '+Math.round(15*scale)+'px Georgia';
    c.fillText(s.cue[0],width/2,height-bottom+19*scale);
    c.fillStyle='#fff2d8';c.font=Math.round(22*scale)+'px Georgia';
    const lines=wrap(s.cue[1],width-72*scale);
    lines.slice(0,2).forEach((line,i)=>c.fillText(line,width/2,height-bottom+(45+25*i)*scale));
   }
   return canvas.toDataURL('image/jpeg',.9).split(',')[1];
  };
 },{width,height});
 for(const stage of stages){
  await page.evaluate(stage=>{
   const g=window.__game;g.startChapter(1,stage);
   if(stage===2){
    for(let i=0;i<30&&!g.campaignStatus.scene;i++){
     const p=window.routePoints?.[window.routeStep];if(!p)throw Error('Missing water route');
     g.P.pos.set(p[0],0,p[1]);g.P.inv=1000;
     for(let j=0;j<12;j++)g.step(.05);
    }
   }
   g.step(.001);
  },stage);
  const status=await page.evaluate(()=>window.__game.storyFilmStatus);
  if(!status||status.stage!==stage||!status.duration)throw Error('Unable to start scene '+stage+': '+JSON.stringify(status));
  const count=Math.ceil(status.duration*fps)-1,start=frame;
  console.log('Scene',stage,status.title,'frames',count,'starting',start);
  for(let i=0;i<count;i++){
   const data=await page.evaluate(dt=>{
    if(dt)window.__game.step(dt);
    return window.captureChapterFrame();
   },i?1/fps:0);
   if(!data)throw Error('Scene ended early at '+stage+'/'+i+' of '+count);
   await fs.writeFile(path.join(frames,String(frame++).padStart(6,'0')+'.jpg'),Buffer.from(data,'base64'));
   if(i&&i%120===0)console.log('Scene',stage,'frame',i,'total',frame);
  }
  segments.push({stage,title:status.title,startFrame:start,frames:count,duration:count/fps,sceneDuration:status.duration});
 }
 if(errors.length)throw Error(errors.join('\n'));
 const duration=frame/fps;
 await fs.writeFile(path.join(out,'film-report.json'),JSON.stringify({width,height,fps,playbackFps,frames:frame,duration,segments},null,2));
 const ffmpeg=arg('--ffmpeg','ffmpeg');
 const wind=path.join(root,'assets','audio','ambience','desert-wind.ogg');
 const splash=path.join(root,'assets','audio','world-sfx','movement','splash.ogg');
 const water=segments.find(s=>s.stage===2);
 const ff=['-hide_banner','-loglevel','warning','-y','-framerate',String(fps),'-start_number','0','-i',path.join(frames,'%06d.jpg'),'-stream_loop','-1','-i',wind];
 let filter='[1:a]volume=0.17,afade=t=in:d=1,afade=t=out:st='+Math.max(0,duration-1)+':d=1[a]';
 if(water){
  ff.push('-i',splash);
  const delay=Math.round((water.startFrame/fps+water.sceneDuration*.48)*1000);
  filter+=';[2:a]volume=0.65,adelay='+delay+':all=1[b];[a][b]amix=inputs=2:duration=first:normalize=0[m]';
 }else filter+=';[a]anull[m]';
 if(playbackFps!==fps)ff.push('-vf','fps='+playbackFps);
 ff.push('-filter_complex',filter,'-map','0:v','-map','[m]','-t',String(duration),'-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',path.join(out,'chapter-one.mp4'));
 await new Promise((resolve,reject)=>{
  const p=spawn(ffmpeg,ff,{stdio:'inherit'});
  p.on('error',reject);p.on('close',c=>c===0?resolve():reject(Error('ffmpeg exit '+c)));
 });
 console.log('Film complete',frame,'frames',duration.toFixed(2),'seconds');
}finally{
 if(browser)await browser.close();
 server.closeAllConnections();await new Promise(r=>server.close(r));
}

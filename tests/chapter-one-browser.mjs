import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.bin':'application/octet-stream','.glb':'model/gltf-binary','.png':'image/png','.hdr':'application/octet-stream','.ogg':'audio/ogg','.wav':'audio/wav'};
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+path.sep)) {res.writeHead(403).end();return;}
    const data=await fs.readFile(file);
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(data);
  } catch {res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/';
const browserArg=process.argv.indexOf('--browser');
const executablePath=browserArg>=0?process.argv[browserArg+1]:undefined;
const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true});
const page=await context.newPage(), errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});

await page.addInitScript(()=>{
  window.requestAnimationFrame=()=>0;
  if(!localStorage.getItem('joshua.cfg')) localStorage.setItem('joshua.cfg',JSON.stringify({quality:'low',sound:false,battery:true}));
});
// Use the pinned local Three.js package for the same files as the production CDN.
await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',async route=>{
  const suffix=new URL(route.request().url()).pathname.split('three@0.160.0/')[1];
  const base=path.join(root,'node_modules','three');
  const file=path.resolve(base,suffix||'');
  if(!file.startsWith(base+path.sep)){await route.abort();return;}
  try {await route.fulfill({path:file,headers:{'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'}});}
  catch {await route.abort();}
});
async function ready(){await page.waitForFunction(()=>!!window.__game,null,{polling:100,timeout:60000});}
async function status(){return page.evaluate(()=>({campaign:window.__game.campaignStatus,ref:window.__game.rephidimStatus,save:JSON.parse(localStorage.getItem('joshua.save')),unlock:Number(localStorage.getItem('joshua.unlock'))||1}));}
async function skip(){await page.evaluate(()=>{if(window.__game.campaignStatus.scene)document.getElementById('big').click();});}
async function route(){
  return page.evaluate(()=>{
    const g=window.__game;
    for(let i=0;i<30;i++){
      const c=g.campaignStatus;
      if(g.phase==='done'||c.scene||c.id!==1||!['walk','talk','water'].includes(c.kind))break;
      const p=window.routePoints?.[window.routeStep];
      if(!p)throw Error('Missing route point '+JSON.stringify(c));
      g.P.pos.set(p[0],0,p[1]);g.P.inv=1000;
      for(let j=0;j<12;j++)g.step(.05);
    }
    return g.campaignStatus;
  });
}
try {
  console.log('Loading game');await page.goto(url,{waitUntil:'commit',timeout:30000});await ready();console.log('Game ready');
  await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Watch Chapter One film').click());
  assert.equal(await page.locator('#chapterOneFilm video').getAttribute('src'),'assets/cinematics/chapter-one/chapter-one.mp4');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#chapterOneFilm').count(),0);
  await page.evaluate(()=>window.__game.startChapter(1));
  assert.equal((await status()).campaign.stage,0);
  await skip();assert.equal((await route()).stage,1);
  await skip();assert.equal((await route()).stage,2);
  assert.equal((await status()).save.stage,2);
  // A fresh page must restore the campaign checkpoint and its Continue action.
  console.log('Checking checkpoint reload');await page.reload({waitUntil:'domcontentloaded'});await ready();console.log('Reload ready');
  await page.getByRole('button',{name:/Continue: Chapter 1/}).click();
  assert.equal((await status()).campaign.stage,2);
  console.log('Testing water scene');await route();
  let s=await status();assert.equal(s.campaign.scene,true);assert.equal(s.ref.water,false);
  await page.evaluate(()=>{for(let i=0;i<200&&window.__game.campaignStatus.scene;i++)window.__game.step(.05);});
  const captureIndex=process.argv.indexOf('--capture');
  if(captureIndex>=0){const png=await page.evaluate(()=>{window.__game.draw();return window.__game.renderer.domElement.toDataURL('image/png').split(',')[1];});await fs.writeFile(process.argv[captureIndex+1],Buffer.from(png,'base64'));}
  await page.evaluate(()=>{for(let i=0;i<400&&window.__game.campaignStatus.scene;i++)window.__game.step(.05);});
  s=await status();assert.equal(s.campaign.stage,3);assert.equal(s.ref.water,true);
  await skip();assert.equal((await route()).stage,4);
  await skip();
  console.log('Testing battle waves');for(let wave=0;wave<3;wave++){
    s=await status();assert.equal(s.campaign.stage,4);assert.equal(s.ref.wave,wave);
    await page.evaluate(()=>{
      const g=window.__game;g.P.inv=1000;
      for(const e of [...g.enemies])if(!e.dead)g.hurtEnemy(e,100000,0,0,'test');
      g.step(.05);
    });
  }
  s=await status();assert.equal(s.campaign.stage,5);await skip();
  await page.evaluate(()=>{
    const g=window.__game;
    for(let i=0;i<100&&g.seq;i++)g.step(.05);
    g.P.inv=1000;
    for(const e of [...g.enemies])if(!e.dead)g.hurtEnemy(e,100000,0,0,'test');
    g.step(.05);
  });
  console.log('Testing hill coordination');s=await status();assert.equal(s.ref.rally,true);assert.equal(s.campaign.stage,5);
  await page.evaluate(()=>{const g=window.__game;g.P.pos.set(0,0,-22);for(let i=0;i<100&&g.rephidimStatus.rally;i++)g.step(.05);});
  s=await status();assert.equal(s.campaign.stage,6);
  await skip();assert.equal((await route()).stage,7);
  await skip();assert.equal((await route()).id,1);
  assert.equal(await page.getByText('Chapter 1 complete').count(),1);
  s=await status();assert.equal(s.unlock,2);assert.equal(s.save.chapter,2);
  await page.getByRole('button',{name:'Next chapter'}).click();
  s=await status();assert.equal(s.campaign.id,2);assert.equal(s.campaign.stage,0);
  // Skipping the water scene also completes its route and reveals the spring.
  await page.evaluate(()=>window.__game.startChapter(1,2));await route();await skip();
  s=await status();assert.equal(s.campaign.stage,3);assert.equal(s.ref.water,true);
  // Campaign-wide startup/checkpoint coverage (not a full playthrough).
  for(let id=1;id<=14;id++){
    await page.evaluate(id=>window.__game.startChapter(id,0),id);
    if(id===6){
      assert.equal(await page.evaluate(()=>window.__game.phase),'opening','Jericho uses its legacy opening');
      continue;
    }
    const current=await status();
    assert.equal(current.campaign.id,id,'chapter should start: '+id);
    assert.equal(current.campaign.stage,0,'chapter should start at its first stage: '+id);
    assert.equal(current.save?.chapter,id,'checkpoint should identify chapter '+id);
    assert.equal(current.save?.stage,0,'checkpoint should identify initial stage '+id);
    assert.ok(current.campaign.stageCount>0,'chapter should have missions: '+id);
  }
  assert.deepEqual(errors,[]);
  console.log('Chapter One: all eight stages, three waves, rally, water scene, skip, reload and Chapter Two handoff passed.');
} catch(error) { console.error('PLAYTHROUGH ERROR',error);throw error;
} finally {
  await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
}

/* Chapter scenery, selected imported landmarks, terrain, sky and colour grade. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

/* Pyramids are artistic licence (Rephidim is in Sinai, not Egypt). Set false to remove them. */
export const PYRAMIDS=false;

const TAU=Math.PI*2, V3=THREE.Vector3;
let S=1;const R=()=>((S=(S*16807)%2147483647)/2147483647);
const rr=(a,b)=>a+R()*(b-a);

/* ---------- value noise ---------- */
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y,w){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);
  const h=(a,b)=>w?hash(((a%w)+w)%w,((b%w)+w)%w):hash(a,b);
  return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
const fbm=(x,y,o=4,w)=>{let s=0,a=.5,f=1;for(let k=0;k<o;k++){s+=a*noise(x*f,y*f,w&&w*f);f*=2;a*=.5}return s};

/* ---------- canvas textures ---------- */
function tex(w,h,draw,rx=1,ry=1,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=worldQuality==='high'?4:worldQuality==='medium'?2:1;return t}
function pixels(x,w,h,fn){const d=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const c=fn(i,j),k=(j*w+i)*4;d.data[k]=c[0];d.data[k+1]=c[1];d.data[k+2]=c[2];d.data[k+3]=c[3]??255}x.putImageData(d,0,0)}
function normalFrom(size,height,strength){return tex(size,size,(x,n)=>{const H=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)H[j*n+i]=height(i/n,j/n);
  const at=(i,j)=>H[((j+n)%n)*n+(i+n)%n];
  pixels(x,n,n,(i,j)=>{const v=new V3((at(i-1,j)-at(i+1,j))*strength,(at(i,j+1)-at(i,j-1))*strength,1).normalize();return[(v.x*.5+.5)*255,(v.y*.5+.5)*255,(v.z*.5+.5)*255]})},1,1,false)}
function pebbles(x,n,count,min,max){for(let i=0;i<count;i++){const px=R()*n,py=R()*n,r=min+R()*R()*(max-min),a=R()*3;
  const l=110+R()*80;x.fillStyle='rgba(70,40,18,.45)';x.beginPath();x.ellipse(px+r*.5,py+r*.55,r,r*.7,a,0,TAU);x.fill();
  x.fillStyle=`rgb(${l+45|0},${l+12|0},${l*.82|0})`;x.beginPath();x.ellipse(px,py,r,r*.72,a,0,TAU);x.fill();
  x.fillStyle='rgba(255,240,205,.5)';x.beginPath();x.ellipse(px-r*.25,py-r*.25,r*.45,r*.3,a,0,TAU);x.fill()}}

let T;
function textures(){if(T)return T;S=99;
  const sand=tex(1024,1024,(x,n)=>{pixels(x,n,n,(i,j)=>{const u=i/n,v=j/n,a=fbm(u*6,v*6,5,6),b=fbm(u*23+9,v*23,3,23),g=hash(i,j)-.5;
      const k=(a-.5)*1.15+(b-.5)*.55+g*.16;return[205+k*82,167+k*78,121+k*66]});
    pebbles(x,n,1500,1.2,6);pebbles(x,n,60,6,13)},38,38);
  const sandN=normalFrom(512,(u,v)=>fbm(u*14,v*14,5,14)*1.4+Math.sin((v*26+fbm(u*5,v*5,3,5)*5)*TAU)*.07+noise(u*128,v*128,128)*.22,5);sandN.repeat.set(70,70);
  const rock=tex(512,512,(x,n)=>pixels(x,n,n,(i,j)=>{const u=i/n,v=j/n,w=fbm(u*5,v*5,4,5),band=noise(0,(v*14+w*2.2),14),f=fbm(u*30,v*30,3,30);
      const k=(band-.5)*.55+(f-.5)*.7+(w-.5)*.4;return[176+k*120,128+k*105,88+k*82]}),1,1);
  const rockN=normalFrom(256,(u,v)=>fbm(u*8,v*8,5,8)*2+noise(0,v*14+fbm(u*4,v*4,3,4)*2,14)*.6,7);
  const blocks=tex(512,512,(x,n)=>{x.fillStyle='#b99566';x.fillRect(0,0,n,n);const rows=32,h=n/rows;
    for(let r=0;r<rows;r++)for(let px=-(r%2)*14;px<n;){const w=18+R()*22,l=R();x.fillStyle=`rgb(${182+l*45|0},${146+l*40|0},${102+l*32|0})`;x.fillRect(px+1,r*h+1.5,w-2,h-2.5);px+=w}
    for(let i=0;i<9000;i++){x.fillStyle=`rgba(${R()<.5?'70,45,20':'255,235,200'},${R()*.18})`;x.fillRect(R()*n,R()*n,2+R()*3,2)}});
  const cloth=tex(512,512,(x,n)=>{pixels(x,n,n,(i,j)=>{const k=fbm(i/n*7,j/n*7,4,7)-.5,w=((i%4<2)^(j%4<2))?5:-5;return[226+k*55+w,206+k*55+w,170+k*55+w]});
    x.strokeStyle='rgba(120,90,55,.35)';x.lineWidth=2;for(let i=0;i<=n;i+=128){x.beginPath();x.moveTo(i,0);x.lineTo(i,n);x.stroke()}});
  const wood=tex(256,256,(x,n)=>pixels(x,n,n,(i,j)=>{const k=noise(i/6,j/48)*.6+noise(i/2,j/20)*.4-.5;return[132+k*80,88+k*62,52+k*42]}));
  const frond=tex(256,512,(x,w,h)=>{x.clearRect(0,0,w,h);x.lineCap='round';
    for(let i=0;i<58;i++){const t=i/58,y=h-t*h*.95-8,len=(w*.49)*Math.sin(Math.PI*(t*.86+.1));
      for(const s of[-1,1]){const l=R();x.strokeStyle=`rgb(${62+l*55|0},${103+l*62|0},${34+l*22|0})`;x.lineWidth=6.5-t*3;x.beginPath();x.moveTo(w/2,y);
        x.quadraticCurveTo(w/2+s*len*.55,y-18,w/2+s*len,y-48-R()*22);x.stroke()}}
    x.strokeStyle='#8a8238';x.lineWidth=7;x.beginPath();x.moveTo(w/2,h);x.lineTo(w/2,12);x.stroke()});
  const grass=tex(256,256,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<90;i++){const bx=w/2+(R()-.5)*90,top=30+R()*150,l=R();
    x.strokeStyle=`rgb(${105+l*80|0},${118+l*62|0},${48+l*34|0})`;x.lineWidth=2+R()*3;x.beginPath();x.moveTo(bx,h);x.quadraticCurveTo(bx+(bx-w/2)*.3,(h+top)/2,bx+(bx-w/2)*1.2+(R()-.5)*50,top);x.stroke()}});
  const leaves=tex(256,256,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<520;i++){const a=R()*TAU,r=Math.sqrt(R())*112,l=R();x.fillStyle=`rgb(${55+l*75|0},${88+l*72|0},${32+l*28|0})`;
    x.beginPath();x.ellipse(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r*.85,11,5,R()*3,0,TAU);x.fill()}});
  const banner=tex(128,256,(x,w,h)=>{x.fillStyle='#96141c';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=8){x.fillStyle=`rgba(0,0,0,${R()*.18})`;x.fillRect(i,0,4,h)}
    x.strokeStyle='#e8b84a';x.lineWidth=7;x.strokeRect(8,8,w-16,h-16);x.lineWidth=6;x.beginPath();x.arc(w/2,h*.38,28,0,TAU);x.stroke();
    x.beginPath();x.moveTo(w/2,h*.18);x.lineTo(w/2,h*.68);x.moveTo(w*.26,h*.38);x.lineTo(w*.74,h*.38);x.stroke()});
  const flame=tex(64,128,(x,w,h)=>{x.clearRect(0,0,w,h);const g=x.createRadialGradient(32,92,2,32,82,44);g.addColorStop(0,'rgba(255,250,200,1)');g.addColorStop(.35,'rgba(255,180,40,.95)');g.addColorStop(.75,'rgba(235,70,10,.55)');g.addColorStop(1,'rgba(200,30,0,0)');
    x.fillStyle=g;x.beginPath();x.moveTo(32,6);x.bezierCurveTo(46,48,62,68,56,96);x.bezierCurveTo(48,122,16,122,8,96);x.bezierCurveTo(2,68,22,52,32,6);x.fill()});
  const soft=tex(64,64,(x,n)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(40,20,5,.55)');g.addColorStop(1,'rgba(40,20,5,0)');x.fillStyle=g;x.fillRect(0,0,n,n)});
  return T={sand,sandN,rock,rockN,blocks,cloth,wood,frond,grass,leaves,banner,flame,soft};
}

/* Tileable material microstructure. Shared maps keep draw calls and memory bounded. */
let surfaceMaps;
function microSurfaces(){
 if(surfaceMaps)return surfaceMaps;
 const n=256, result={};
 for(const kind of ['sand','stone','wood','metal','cloth']){
  const heights=new Float32Array(n*n), rough=new Float32Array(n*n), ao=new Float32Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x/n,v=y/n,k=y*n+x,grain=noise(u*128,v*128,128),broad=fbm(u*8,v*8,4,8);
   let h=broad*.6+grain*.12, cavity=0, r=.75;
   if(kind==='sand'){h+=Math.sin((v*32+fbm(u*4,v*4,3,4)*3)*TAU)*.12;r=.82+grain*.16;}
   if(kind==='stone'){
    const row=Math.floor(v*12),bx=(u*8+(row%2)*.5)%1,by=(v*12)%1;
    const edge=Math.min(bx,1-bx,by,1-by), mortar=1-Math.min(1,edge*15);
    cavity=mortar;h-=mortar*.42;r=.76+grain*.19;
   }
   if(kind==='wood'){h+=Math.sin((u*42+fbm(u*5,v*5,3,5)*3)*TAU)*.09;r=.62+grain*.25;}
   if(kind==='metal'){cavity=Math.max(0,(broad-.53)*4);h+=cavity*.12;r=.24+cavity*.7+grain*.08;}
   if(kind==='cloth'){h+=Math.sin(u*64*TAU)*Math.sin(v*64*TAU)*.1;r=.88+grain*.1;}
   heights[k]=h;rough[k]=Math.min(1,r);ao[k]=1-Math.min(.65,cavity*.6);
  }
  const at=(x,y)=>heights[((y+n)%n)*n+(x+n)%n];
  const normal=tex(n,n,(ctx)=>pixels(ctx,n,n,(x,y)=>{const a=new V3((at(x-1,y)-at(x+1,y))*5,(at(x,y+1)-at(x,y-1))*5,1).normalize();return[(a.x*.5+.5)*255,(a.y*.5+.5)*255,(a.z*.5+.5)*255]}),1,1,false);
  const pack=tex(n,n,(ctx)=>pixels(ctx,n,n,(x,y)=>{const k=y*n+x;return[ao[k]*255,rough[k]*255,255]}),1,1,false);
  result[kind]={normal,pack};
 }
 return surfaceMaps=result;
}
function enrich(mat,kind,repeat=1){
 const p=microSurfaces()[kind];mat.normalMap=p.normal.clone();mat.normalMap.repeat.set(repeat,repeat);
 mat.normalScale=new THREE.Vector2(.8,.8);
 mat.roughnessMap=p.pack.clone();mat.roughnessMap.repeat.set(repeat,repeat);
 mat.aoMap=mat.roughnessMap;mat.aoMapIntensity=.8;mat.roughness=1;
 // AO uses UV1 in current Three.js; use the same UVs for tiled surfaces.
 return mat;
}
/* ---------- materials ---------- */
let M;
function materials(){if(M)return M;const t=textures(),std=o=>new THREE.MeshStandardMaterial({roughness:.92,metalness:0,...o});
  const cut=(map,extra)=>std({map,alphaTest:.45,side:THREE.DoubleSide,...extra});
  const result=M={rock:std({map:t.rock,normalMap:t.rockN,color:0xe0b48c}),rockPale:std({map:t.rock,normalMap:t.rockN,color:0xfff0d8}),
    pyramid:std({map:t.blocks,color:0xffedd0}),canvas:std({map:t.cloth,side:THREE.DoubleSide,color:0xfff2d8}),
    canvasDark:std({map:t.cloth,side:THREE.DoubleSide,color:0xb08c62}),red:std({map:t.cloth,side:THREE.DoubleSide,color:0xb83226}),
    blue:std({map:t.cloth,side:THREE.DoubleSide,color:0x46689c}),wood:std({map:t.wood}),woodDark:std({map:t.wood,color:0x93765c}),
    stone:std({map:t.blocks,color:0xd9bf9a}),clay:std({color:0xb5653a,map:t.rock,roughness:.65}),gold:std({color:0xe0ad45,metalness:.85,roughness:.32}),
    iron:std({color:0x5b4a3c,metalness:.6,roughness:.5}),trunk:std({map:t.wood,color:0xb08a62}),
    frond:cut(t.frond,{emissive:0x1a2806}),grass:cut(t.grass,{emissive:0x241c08}),leaves:cut(t.leaves,{emissive:0x111c05}),
    banner:std({map:t.banner,side:THREE.DoubleSide}),dates:std({color:0xc47a24,roughness:.6}),
    shade:new THREE.MeshBasicMaterial({map:t.soft,transparent:true,depthWrite:false,fog:true}),
    flame:new THREE.SpriteMaterial({map:t.flame,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,color:new THREE.Color(1.7,1.5,1.2)})};
  for(const k of ['rock','rockPale','stone','pyramid','clay'])enrich(result[k],'stone');
  for(const k of ['wood','woodDark','trunk'])enrich(result[k],'wood');
  for(const k of ['canvas','canvasDark','red','blue','banner'])enrich(result[k],'cloth');
  for(const k of ['gold','iron']){enrich(result[k],'metal');result[k].metalness=k==='gold'?.9:.7;}
  for(const k of ['rock','rockPale','stone','wood','woodDark','gold','iron','clay','canvas','canvasDark','red','blue','banner','frond','grass','leaves']){
    const mat=result[k],thin=['canvas','canvasDark','red','blue','banner','frond','grass','leaves'].includes(k);
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);\n'+
        'outgoingLight += diffuseColor.rgb * rim * '+(thin?'0.14':'0.045')+';\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey=()=>thin?'thin-rim-v1':'surface-rim-v1';
  }
  return result;
}

/* ---------- batching: one mesh per material ---------- */
export function Batch(){
 const by=new Map(),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 const chunkSize=worldQuality==='high'?64:worldQuality==='medium'?80:112;
 return {
  add(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0,parent){
   let g=geo.index?geo.toNonIndexed():geo.clone();
   m4.compose(new V3(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),new V3(sx,sy,sz));
   g.applyMatrix4(m4);
   if(parent)g.applyMatrix4(parent);
   if(!geo.boundingSphere)geo.computeBoundingSphere();
   const worldBound=geo.boundingSphere.clone().applyMatrix4(m4);
   if(parent)worldBound.applyMatrix4(parent);
   const cx=Math.floor((worldBound.center.x+chunkSize*.5)/chunkSize);
   const cz=Math.floor((worldBound.center.z+chunkSize*.5)/chunkSize);
   const key=cx+','+cz;
   if(!by.has(mat))by.set(mat,new Map());
   const chunks=by.get(mat);if(!chunks.has(key))chunks.set(key,[]);
   chunks.get(key).push(g);
  },
  flush(root,{cast=worldQuality==='high',receive=true}={}){
   let meshCount=0;const chunkKeys=new Set();
   for(const [mat,chunks] of by)for(const [key,list] of chunks){
    const merged=mergeGeometries(list,false);
    list.forEach(g=>g.dispose());
    if(!merged)continue;
    merged.computeBoundingSphere();
    const mesh=new THREE.Mesh(merged,mat);
    mesh.castShadow=cast&&!mat.transparent;mesh.receiveShadow=receive&&!mat.transparent;
    mesh.frustumCulled=true;mesh.userData.gfx=true;mesh.userData.staticWorldMesh=true;
    mesh.userData.ownedGeometry=true;mesh.userData.spatialChunk=key;root.add(mesh);
    meshCount++;chunkKeys.add(key);
   }
   by.clear();
   root.userData.staticBatchMeshes=(root.userData.staticBatchMeshes||0)+meshCount;
   root.userData.staticBatchChunks=(root.userData.staticBatchChunks||0)+chunkKeys.size;
  }
 }}

/* ---------- shared shapes ---------- */
let G;
function shapes(){if(G)return G;
  const lumpy=(detail,amp,seed)=>{let g=new THREE.IcosahedronGeometry(1,detail);const p=g.attributes.position,uv=g.attributes.uv,v=new V3();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
      const k=1+(fbm(v.x*2.1+seed,v.y*2.1+v.z*1.7,4)-.47)*amp+(Math.floor(v.y*5+fbm(v.x*3,v.z*3)*1.5)%2)*.045;
      p.setXYZ(i,v.x*k,v.y*k,v.z*k);uv.setXY(i,(Math.atan2(v.z,v.x)/TAU+.5)*3,v.y*.9+.5)}
    g.computeVertexNormals();return g};
  // palm frond: a bent card, pointing +z
  const frond=new THREE.PlaneGeometry(1.25,3,4,10);{const p=frond.attributes.position;
    for(let i=0;i<p.count;i++){const t=(p.getY(i)+1.5)/3,x=p.getX(i);p.setXYZ(i,x*(1-t*.25),Math.sin(t*2.4)*.85-t*t*1.15-Math.abs(x)*.35,t*3)}frond.computeVertexNormals()}
  const tuft=(()=>{const a=new THREE.PlaneGeometry(1,1);a.translate(0,.5,0);const b=a.clone().rotateY(Math.PI/3),c=a.clone().rotateY(-Math.PI/3);
    const g=mergeGeometries([a,b,c]),n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);return g})();
  const jar=new THREE.LatheGeometry([[0,0],[.18,0],[.34,.22],[.38,.45],[.3,.68],[.15,.8],[.14,.9],[.2,.96],[.14,.96],[0,.9]].map(p=>new THREE.Vector2(...p)),14);
  return G={rocks:[lumpy(3,.75,1),lumpy(3,.95,7),lumpy(3,.6,13)],pebble:lumpy(1,.6,3),frond,tuft,jar,
    box:new RoundedBoxGeometry(1,1,1,1,.035),cyl:new THREE.CylinderGeometry(1,1,1,10),taper:new THREE.CylinderGeometry(.7,1,1,9),
    cone:new THREE.ConeGeometry(1,1,4,1,false,Math.PI/4),ball:new THREE.IcosahedronGeometry(1,1),
    disc:new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)};
}

/* ---------- props ---------- */
const frameAt=(x,z,ry)=>new THREE.Matrix4().makeRotationY(ry).setPosition(x,0,z);
function blob(b,x,z,rx,rz,ry=0){b.add(shapes().disc,materials().shade,x,.015+R()*.01,z,rx,1,rz,ry)}
export function palm(b,x,z,h=6){const g=shapes(),m=materials(),lean=rr(-.12,.12),n=9;let px=x,pz=z;
  for(let i=0;i<n;i++){const t=(i+.5)/n,w=.27-.12*t;px=x+Math.sin(lean)*t*t*h*.9;b.add(g.taper,m.trunk,px,t*h,z,w*1.12,h/n*1.08,w*1.12,i)}
  px=x+Math.sin(lean)*h*.9;pz=z;
  for(let j=0;j<13;j++){const a=j/13*TAU+R()*.3,s=rr(.9,1.25);b.add(g.frond,m.frond,px,h-.1,pz,s,s,s,a,j%3===0?-.55:rr(-.2,.25))}
  for(let j=0;j<7;j++)b.add(g.ball,m.dates,px+rr(-.3,.3),h-rr(.2,.55),pz+rr(-.3,.3),.11,.17,.11);
  blob(b,x+.6,z,2.2,1.8)}
export function grass(b,x,z,s=1){b.add(shapes().tuft,materials().grass,x,-.02,z,s*rr(.7,1.3),s*rr(.45,.85),s*rr(.7,1.3),R()*TAU)}
export function shrub(b,x,z,s=1){const g=shapes(),m=materials();for(let i=0;i<9;i++)b.add(g.tuft,m.leaves,x+rr(-.6,.6)*s,rr(-.25,.25)*s,z+rr(-.6,.6)*s,s*1.1,s*rr(.8,1.3),s*1.1,R()*TAU);blob(b,x,z,s,s)}
export function rock(b,x,z,sx,sy,sz,mat,y=0){const g=shapes();b.add(g.rocks[(R()*3)|0],mat||materials().rock,x,y,z,sx,sy,sz,R()*TAU);if(sx<6)blob(b,x+sx*.25,z,sx*1.35,sz*1.35)}
export function jars(b,x,z,n=3){const g=shapes(),m=materials();for(let i=0;i<n;i++){const px=x+(i%3)*.72+rr(-.1,.1),pz=z+((i/3)|0)*.6+rr(-.15,.15),s=rr(.75,1.15);
  b.add(g.jar,m.clay,px,0,pz,s,s,s);b.add(g.cyl,m.woodDark,px,.62*s,pz,.34*s,.05,.34*s);blob(b,px+.15,pz,.55,.5)}}
export function crates(b,x,z,ry=0){const g=shapes(),m=materials(),f=frameAt(x,z,ry);
  for(const [px,py,pz,s] of[[0,.42,0,.84],[.92,.34,.1,.68],[.15,1.14,.02,.6]]){b.add(g.box,m.wood,px,py,pz,s,s,s,rr(-.1,.1),0,0,f);
    for(const e of[-1,1]){b.add(g.box,m.woodDark,px,py+e*s*.43,pz,s*1.06,s*.12,s*1.06,0,0,0,f);b.add(g.box,m.woodDark,px+e*s*.43,py,pz,s*.12,s,s*1.06,0,0,0,f)}}
  blob(b,x+.5,z,1.5,1)}
/* Pavilion tent with a sagging roof, scalloped valance, open front and guy ropes. */
export function tent(b,x,z,ry,w=5,d=4.4,trim){const g=shapes(),m=materials(),f=frameAt(x,z,ry),wall=2.05,peak=1.75;trim=trim||m.red;
  const roof=(()=>{const geo=new THREE.PlaneGeometry(1,1,12,8),p=geo.attributes.position,uv=geo.attributes.uv;
    return side=>{for(let i=0;i<p.count;i++){const u=uv.getX(i),v=uv.getY(i);
      p.setXYZ(i,(u-.5)*(w+.5)*(1-v*.42),wall+v*peak-Math.sin(v*Math.PI)*.22-Math.sin(u*Math.PI*3)**2*.07*(1-v),side*(d/2+.3)*(1-v))}
      geo.computeVertexNormals();return geo.clone()}})();
  for(const s of[-1,1])b.add(roof(s),m.canvas,0,0,0,1,1,1,0,0,0,f);
  // gable ends
  const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-d/2-.3,0,0,d/2+.3,0,peak,0],3));
  tri.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,.5],2));tri.computeVertexNormals();
  for(const s of[-1,1])b.add(tri,m.canvas,s*(w/2+.25),wall,0,1,1,1,0,0,0,f);
  const panel=new THREE.PlaneGeometry(1,1,10,1);{const p=panel.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin((p.getX(i)+.5)*Math.PI*7)*.02);panel.computeVertexNormals()}
  b.add(panel,m.canvas,0,wall/2,-d/2,w,wall,1,0,0,0,f);
  for(const s of[-1,1]){b.add(panel,m.canvas,s*w/2,wall/2,0,d,wall,1,Math.PI/2,0,0,f);
    b.add(panel,m.canvas,s*w*.37,wall/2,d/2,w*.26,wall,1,0,0,0,f);b.add(g.box,trim,s*w*.235,wall*.5,d/2+.04,.13,wall,.05,0,0,0,f)}
  b.add(panel,m.canvasDark,0,wall*.5,-d/2+.08,w*.6,wall,1,0,0,0,f);
  // valance, poles, finials, ropes
  for(const s of[-1,1]){b.add(g.box,trim,0,wall,s*(d/2+.31),w+.55,.14,.05,0,0,0,f);
    for(let i=0;i<14;i++)b.add(g.cone,i%2?trim:m.canvasDark,-w/2-.1+i*(w+.2)/13,wall-.17,s*(d/2+.31),.2,.24,.02,0,Math.PI,0,f);
    for(const t of[-1,1]){b.add(g.cyl,m.wood,s*(w/2+.08),wall*.52,t*(d/2+.14),.07,wall*1.04,.07,0,0,0,f);
      b.add(g.cyl,m.woodDark,s*(w/2+.75),wall*.48,t*(d/2+.5),.015,wall*1.35,.015,0,t*-.3,s*.55,f);
      b.add(g.cyl,m.woodDark,s*(w/2+1.4),.12,t*(d/2+.85),.05,.3,.05,0,0,-s*.3,f)}
    b.add(g.cyl,m.wood,s*(w*.29+.14),wall+peak+.25,0,.06,.7,.06,0,0,0,f);b.add(g.ball,m.gold,s*(w*.29+.14),wall+peak+.66,0,.12,.17,.12,0,0,0,f)}
  b.add(g.box,m.woodDark,0,wall+peak,0,w*.6+.3,.1,.1,0,0,0,f);
  b.add(g.box,m.red,0,.04,d/2+.7,w*.42,.04,1.3,0,0,0,f);
  blob(b,x,z,w*.95,d*.95,ry)}
export function watchtower(b,x,z){const g=shapes(),m=materials();
  for(const s of[-1,1])for(const t of[-1,1])b.add(g.taper,m.wood,x+s*1.25,2.9,z+t*1.25,.17,5.8,.17,0,t*-.045,s*.045);
  for(const y of[1.5,3.4])for(const s of[-1,1]){b.add(g.box,m.woodDark,x,y,z+s*1.25,2.7,.14,.12);b.add(g.box,m.woodDark,x+s*1.25,y,z,.12,.14,2.7);
    b.add(g.box,m.woodDark,x,y+.9,z+s*1.27,3.1,.1,.08,0,0,.64);b.add(g.box,m.woodDark,x+s*1.27,y+.9,z,.08,.1,3.1,0,.64,0)}
  b.add(g.box,m.wood,x,5.5,z,3.5,.25,3.5);
  for(const s of[-1,1])for(let i=-3;i<=3;i++){b.add(g.box,m.woodDark,x+i*.52,6.05,z+s*1.68,.12,.95,.1);b.add(g.box,m.woodDark,x+s*1.68,6.05,z+i*.52,.1,.95,.12)}
  for(const s of[-1,1]){b.add(g.box,m.wood,x,6.55,z+s*1.68,3.5,.13,.16);b.add(g.box,m.wood,x+s*1.68,6.55,z,.16,.13,3.5);for(const t of[-1,1])b.add(g.cyl,m.wood,x+s*1.45,6.9,z+t*1.45,.09,2.6,.09)}
  b.add(g.cone,m.woodDark,x,8.75,z,3.1,1.3,3.1);blob(b,x+.8,z,3,3)}

/* ---------- things that move ---------- */
let movers=[];
export function banner(b,root,x,z,h=4.6,ry=0){const g=shapes(),m=materials();
  b.add(g.cyl,m.woodDark,x,h/2,z,.07,h,.07);b.add(g.ball,m.gold,x,h+.1,z,.14,.2,.14);b.add(g.box,m.woodDark,x,h-.25,z,1.15,.08,.08,ry);
  const geo=new THREE.PlaneGeometry(1,2,6,12);geo.translate(0,-1,0);const base=geo.attributes.position.array.slice();
  const mesh=new THREE.Mesh(geo,m.banner);mesh.position.set(x,h-.28,z);mesh.rotation.y=ry;mesh.castShadow=true;mesh.userData.gfx=true;root.add(mesh);
  const ph=R()*9;movers.push({owner:root,root,fn:t=>{const p=geo.attributes.position;for(let i=0;i<p.count;i++){const y=base[i*3+1];p.setZ(i,.09+Math.sin(t*3+y*3+base[i*3]*2+ph)*-y*.07)}p.needsUpdate=true;geo.computeVertexNormals()}})}
export function brazier(b,root,x,z){const g=shapes(),m=materials();
  for(let i=0;i<3;i++){const a=i/3*TAU;b.add(g.cyl,m.iron,x+Math.cos(a)*.3,.45,z+Math.sin(a)*.3,.05,1,.05,0,-Math.sin(a)*.3,Math.cos(a)*.3)}
  b.add(g.taper,m.iron,x,1,z,.5,.34,.5,0,Math.PI);for(let i=0;i<5;i++)b.add(g.cyl,m.woodDark,x+rr(-.15,.15),1.2,z+rr(-.15,.15),.06,.55,.06,R()*3,1.3);
  const fl=[];for(let i=0;i<4;i++){const s=new THREE.Sprite(m.flame);s.userData.gfx=true;root.add(s);fl.push(s)}
  movers.push({owner:root,root,fn:t=>fl.forEach((s,i)=>{const k=(t*1.6+i*.25)%1;s.position.set(x+Math.sin(t*5+i*2)*.09,1.35+k*.7,z+Math.cos(t*4+i)*.09);
    const w=(1-k)*.75+.1;s.scale.set(w*.72,w*1.35,1)})});blob(b,x,z,.8,.8)}
export function animateScenery(t){movers=movers.filter(m=>m.root.parent);for(const m of movers){let o=m.root,v=true;while(o){v=v&&o.visible;o=o.parent}if(v)m.fn(t)}}

/* ---------- distant landscape ---------- */
function ridge(radius,depth,height,seed,color,haze){const N=240,K=9,pos=[],col=[],idx=[],c=new THREE.Color(),base=new THREE.Color(color),hz=new THREE.Color(haze);
  for(let i=0;i<=N;i++){const a=i/N*TAU,cx=Math.cos(a),cz=Math.sin(a);
    const h=height*(.25+Math.pow(fbm(cx*5+seed,cz*5+seed,5),1.7)*2.3);
    for(let j=0;j<K;j++){const t=j/(K-1),gul=fbm(a*38+seed,t*3,3),rad=radius+t*depth+(gul-.5)*14*(1-Math.abs(t-.5));
      const y=Math.sin(Math.min(1,t*1.4)*Math.PI/2)*h*(.82+gul*.36)*(j===0?0:1)-(j===0?1:0);
      pos.push(Math.sin(a)*rad,y,Math.cos(a)*rad);
      const band=noise(seed,y*.55+gul*1.5);c.copy(base).multiplyScalar(.72+band*.38+(gul-.5)*.5).lerp(hz,.18+(1-t)*.12);col.push(c.r,c.g,c.b)}}
  for(let i=0;i<N;i++)for(let j=0;j<K-1;j++){const a=i*K+j,b=a+K;idx.push(a,a+1,b,b,a+1,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}));mesh.userData.gfx=true;return mesh}
function pyramid(x,z,size){const h=size*.66,g=new THREE.ConeGeometry(size*.707,h,4,1,true,Math.PI/4).toNonIndexed();g.computeVertexNormals();
  const p=g.attributes.position,uv=[];for(let i=0;i<p.count;i++){const y=p.getY(i)+h/2,side=(i/3)|0,u=side%2?p.getX(i):p.getZ(i);uv.push(u/22,y/22)}
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const m=materials().pyramid.clone();m.fog=false;m.emissive.set(0x34404f);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,h/2-1,z);mesh.userData.gfx=true;return mesh}
export function backdrop(root,id){S=500+id;
  const p=WORLD_PROFILES[id]||WORLD_PROFILES[1];
  root.add(ridge(215,30,22,id*3.1,p.ridgeBase,p.ridgeHaze),ridge(168,26,9.5,id*7.7+20,p.ridgeBase2,p.ridgeHaze));
}

/* ---------- common dressing: edges of every outdoor set ---------- */
export function ground(mesh){const t=textures();mesh.material=enrich(new THREE.MeshStandardMaterial({map:t.sand,color:0xfff4e6}),'sand',38);
  // Match the sand's broad ripple normal to the colour tile; shared texture, no extra draw call.
  if(worldQuality==='high'){mesh.material.normalMap=t.sandN.clone();mesh.material.normalMap.repeat.set(38,38);mesh.material.normalScale.set(.48,.48);}
  mesh.receiveShadow=true}
export function sandMaps(){const t=textures();return t}
function litter(b,id,inner){const g=shapes(),m=materials();
  for(let i=0;i<520;i++){const x=rr(-34,34),z=rr(-44,36),s=rr(.025,.09)*(R()<.05?2.2:1);b.add(g.pebble,m.rockPale,x,s*.3,z,s,s*.65,s*.9,R()*6)}
  for(let i=0;i<230;i++){const side=i%2?1:-1,x=side*(inner+Math.pow(R(),1.6)*30),z=rr(-48,36);grass(b,x,z,rr(.6,1.2))}
  for(let i=0;i<60;i++){const x=rr(-inner,inner),z=rr(-40,32);if(Math.abs(x)>4)grass(b,x,z,.45)}}

/* Rephidim: the camp that replaces the old boulder ring. obstacle(x,z,r) keeps collisions honest. */
export function rephidimCamp(root,obstacle){S=1717;const b=Batch(),m=materials();
  // sandstone escarpment, far enough back to show the mountains behind
  for(let i=0;i<46;i++){const a=i/46*TAU;if(Math.cos(a)<-.8)continue;const r=rr(58,74),x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(worldQuality==='high'){rock(b,x,z,rr(4,7),rr(1.1,2.4),rr(4,6));}else{rock(b,x,z,rr(5,9),rr(2.5,6.5),rr(5,8));rock(b,x*.9+rr(-4,4),z*.9+rr(-4,4),rr(2,3.5),rr(1.2,2.8),rr(2,3.5))}}
  // Moses' hill
  for(const [x,y,z,sx,sy,sz] of[[0,-.6,-30,9,2.6,5.5],[-1,1,-31,6.5,2.2,4.4],[.5,2.4,-32,4,1.8,3],[-8,0,-32,4,3,3],[8,0,-33,4.5,3.4,3]])rock(b,x,z-10,sx,sy,sz,m.rock,y);
  obstacle(0,-39,5.5);
  for(const [x,z,ry,trim] of[[-15,12,1.25,m.red],[15,11,-1.25,m.red],[-17,-1,1.5,m.blue],[17,-3,-1.5,m.red],[-13,-16,.85,m.red],[13,-17,-.85,m.blue]]){if(worldQuality!=='high')tent(b,x,z,ry,5,4.2,trim);obstacle(x,z,2.9)}
  for(const [x,z,ry] of[[-27,3,1.4],[27,1,-1.4],[-25,-15,1],[26,-18,-1],[-24,20,1.9],[25,21,-1.9],[-14,-33,.5],[18,-34,-.5],[-38,-6,1.5],[38,-10,-1.5]]){if(worldQuality!=='high')tent(b,x,z,ry,4.4,3.8,R()<.5?m.red:m.blue);obstacle(x,z,2.55);}
  if(worldQuality!=='high')watchtower(b,22,-22);obstacle(22,-22,2.2);
  for(const [x,z] of[[-9.6,14],[8.6,13],[-11,-5],[9.6,-8]]){if(worldQuality!=='high')jars(b,x,z,x<0?4:3);obstacle(x+.7,z,1.1)}
  for(const [x,z,ry] of[[-12.5,7.5,.4],[12,6,-.6],[11.5,-13,.2],[-19,5,1]]){if(worldQuality!=='high')crates(b,x,z,ry);obstacle(x+.4,z,1.1)}
  for(const [x,z] of[[-8,5],[8,-12],[-7,-20],[9.5,19]]){brazier(b,root,x,z);obstacle(x,z,.7)}
  for(const [x,z,h] of[[-11,18,6.5],[11.5,2,5.4],[-20,-9,7],[20,8,6.8],[-9,-24,5.6],[11,-27,6.2],[-22,16,6],[23,-9,5.5],[-19,28,7],[18,27,6.3],[-30,-24,7.5],[31,-28,7],[-34,10,6],[34,12,7.2]]){if(worldQuality!=='high')palm(b,x,z,h);obstacle(x,z,.48);}
  for(const [x,z] of[[-4.5,-19],[10.5,-21]])banner(b,root,x,z,4.6);banner(b,root,11.8,15,4.8,-.5);banner(b,root,-13,1.5,4.4,.5);
  for(let i=0;i<50;i++){const side=i%2?1:-1,x=side*rr(12,36),z=rr(-44,34);if(R()<.55)shrub(b,x,z,rr(.45,.9));else rock(b,x,z,rr(.4,1.5),rr(.3,1),rr(.4,1.3))}
  // Camp life: woven ground coverings and small supplies beside tent entrances.
  // Batch with the static scenery; keep the central route and NPC marks clear.
  if(worldQuality==='high'){
    const g=shapes();
    const mats=[m.red,m.blue,m.canvasDark];
    for(const [x,z,ry] of [[-11.8,10,0],[11.8,9,0],[-13,-3,0],[13,-5,0],[-9,-18,0],[9,-19,0]]){
      // A thin woven mat with a contrasting border, lying flat on the sand.
      b.add(g.box,m.woodDark,x,.025,z,2.05,.035,1.25,ry);
      b.add(g.box,mats[Math.abs(Math.round(x))%3],x,.048,z,1.88,.025,1.1,ry);
      for(const side of [-1,1])b.add(g.box,m.canvas,x+side*.77,.065,z,.09,.015,1.08,ry);
    }
    // Small vessels and bundled provisions near the outer tents, off the main lane.
    for(const [x,z] of [[-23,5],[23,4],[-21,-13],[22,-16],[-20,22],[21,23]]){
      jars(b,x,z,2);
      obstacle(x+.35,z,.95);
    }
  }
  litter(b,1,9);b.flush(root);
  // One low-frequency colour layer breaks up the tiled sand without adding terrain meshes.
  // It sits just above the flat gameplay floor; it is visual-only, never a collision surface.
  if(worldQuality==='high'){
    const wash=tex(512,512,(ctx,n)=>pixels(ctx,n,n,(i,j)=>{
      const u=i/n,v=j/n,edge=Math.min(1,i/36,j/36,(n-1-i)/36,(n-1-j)/36);
      const k=fbm(u*5+13,v*5+7,4),k2=fbm(u*12+4,v*12+2,3);
      const a=Math.min(65,Math.max(0,(k*.75+k2*.25-.38)*160))*edge;
      return [116,78,47,a];
    }));
    wash.wrapS=wash.wrapT=THREE.ClampToEdgeWrapping;
    const veil=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.MeshBasicMaterial({map:wash,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
    veil.rotation.x=-Math.PI/2;veil.position.set(0,-.031,0);veil.userData.gfx=true;veil.userData.noCollide=true;root.add(veil);
  }
  // Low-cost windblown sand drifts at the edges of camp. Keep the central
  // route flat and leave all collision geometry unchanged.
  if(worldQuality==='high'){
    const driftGeo=new THREE.PlaneGeometry(1,1,12,8);
    const pos=driftGeo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i);
      const h=Math.pow(Math.max(0,1-4*x*x),2)*Math.pow(Math.max(0,1-4*y*y),2);
      pos.setZ(i,h*.22);
    }
    driftGeo.computeVertexNormals();
    const driftMat=new THREE.MeshStandardMaterial({color:0xb99462,roughness:1,transparent:true,opacity:.8,depthWrite:false});
    for(const [x,z,w,d,angle] of [[-34,19,7,4,.4],[34,18,8,4,-.3],[-32,-18,6,4,.2],[32,-23,7,4,-.4],[-19,-36,7,3,.3],[20,-37,7,3,-.3]]){
      const drift=new THREE.Mesh(driftGeo,driftMat);
      drift.rotation.set(-Math.PI/2,0,angle);drift.scale.set(w,d,1);
      drift.position.set(x,-.04,z);drift.userData.gfx=true;drift.userData.noCollide=true;root.add(drift);
    }
  }
  // trodden path
  const path=new THREE.Mesh(new THREE.PlaneGeometry(9,62,1,1),new THREE.MeshStandardMaterial({color:0x9a6c44,alphaMap:pathAlpha(),transparent:true,opacity:.34,depthWrite:false,roughness:1}));
  path.rotation.x=-Math.PI/2;path.position.set(0,-.02,2);path.receiveShadow=true;path.userData.gfx=true;root.add(path);
}
let PA;function pathAlpha(){return PA||(PA=tex(128,512,(x,w,h)=>pixels(x,w,h,(i,j)=>{const u=(i/w-.5)*2,k=fbm(i/22,j/22,4),v=Math.max(0,Math.min(1,(1-Math.abs(u))*1.8-.15+(k-.5)*1.4))*Math.min(1,j/60,(h-j)/60)*255;return[v,v,v]}),1,1,false))}

/* Large plain walls get coursed stonework at a constant block size. */
function masonry(o){const t=textures(),p=o.geometry.parameters,g=o.geometry.clone(),uv=g.attributes.uv,dim=[[p.depth,p.height],[p.depth,p.height],[p.width,p.depth],[p.width,p.depth],[p.width,p.height],[p.width,p.height]];
  for(let i=0;i<uv.count;i++){const d=dim[(i/4)|0];uv.setXY(i,uv.getX(i)*d[0]/11,uv.getY(i)*d[1]/11)}
  o.geometry=g;o.material=enrich(new THREE.MeshStandardMaterial({map:t.blocks,color:o.material.color.clone().lerp(new THREE.Color(0xffffff),.55)}),'stone')}
/* Lightweight imported biblical set dressing. GLBs are cached and loaded only for the active chapter. */
const biblicalLoader=new GLTFLoader(),biblicalCache=new Map();
function disposeAssetScene(root){
 if(!root)return;
 const geometries=new Set(),materials=new Set(),textures=new Set();
 const collect=value=>{if(value?.isTexture)textures.add(value);else if(Array.isArray(value))for(const item of value)collect(item);};
 root.traverse(o=>{
  if(o.geometry)geometries.add(o.geometry);
  for(const material of (Array.isArray(o.material)?o.material:[o.material])){
   if(!material||materials.has(material))continue;materials.add(material);
   for(const value of Object.values(material))collect(value);
   if(material.uniforms)for(const uniform of Object.values(material.uniforms))collect(uniform?.value);
  }
 });
 geometries.forEach(geometry=>geometry.dispose());
 materials.forEach(material=>material.dispose());
 textures.forEach(texture=>texture.dispose());
}
const biblicalSets={
  1:[['assets/landmarks/biblical/camp-shelter.glb',-35,-29,3.4,0],['assets/architecture/biblical/watchtower.glb',34,-32,7,Math.PI*.2]],
  2:[['assets/architecture/biblical/israelite-house.glb',-35,-30,4.5,Math.PI*.2],['assets/landmarks/biblical/village-well.glb',33,-28,2.5,0]],
  3:[['assets/architecture/biblical/worship-tent.glb',-34,-30,4.8,0],['assets/architecture/biblical/granary.glb',34,-30,4.2,Math.PI*.5]],
  4:[['assets/architecture/biblical/canaanite-house.glb',-35,-30,4.6,Math.PI*.15],['assets/architecture/biblical/market-stall.glb',34,-29,3.4,Math.PI*.5]],
  5:[['assets/landmarks/biblical/village-well.glb',-34,-29,2.5,0],['assets/landmarks/biblical/memorial-stones.glb',34,-29,2.6,0]],
  6:[['assets/landmarks/biblical/city-gate.glb',0,-56,8,0],['assets/landmarks/biblical/city-wall.glb',-39,-48,6,Math.PI*.5]],
  7:[['assets/architecture/biblical/watchtower.glb',34,-31,7,Math.PI*.2],['assets/architecture/biblical/granary.glb',-35,-29,4.2,0]],
  8:[['assets/landmarks/biblical/stone-altar.glb',0,-34,2.8,0],['assets/landmarks/biblical/memorial-stones.glb',14,-29,2.6,0]],
  9:[['assets/architecture/biblical/village-courtyard.glb',-35,-30,4.5,0],['assets/architecture/biblical/market-stall.glb',34,-29,3.4,Math.PI*.5]],
  10:[['assets/landmarks/biblical/city-gate.glb',0,-56,8,0],['assets/landmarks/biblical/city-wall.glb',-39,-48,6,Math.PI*.5]],
  11:[['assets/landmarks/biblical/city-gate.glb',0,-56,8,0],['assets/architecture/biblical/watchtower.glb',36,-36,7,Math.PI*.2]],
  12:[['assets/landmarks/biblical/city-wall.glb',-39,-48,6,Math.PI*.5],['assets/architecture/biblical/watchtower.glb',36,-36,7,Math.PI*.2]],
  13:[['assets/architecture/biblical/worship-tent.glb',0,-38,4.8,0],['assets/landmarks/biblical/memorial-stones.glb',16,-30,2.6,0]],
  14:[['assets/landmarks/biblical/stone-altar.glb',0,-34,2.8,0],['assets/landmarks/biblical/village-well.glb',31,-28,2.5,0]]
};
/* Curated secondary dressing. Keep the central combat lane clear; these are
   visual set pieces, not collision geometry. Heights are in world units. */
const secondarySets={
  1:[['assets/props/mint/medieval-wooden-cart.glb',-27,-24,1.8,.3],['assets/props/ancient-domestic/clay-jar.glb',-30,-22,1.0,0],['assets/nature/mint/limestone-boulder.glb',29,-25,1.5,.7]],
  2:[['assets/nature/mint/grape-vine-with-grapes.glb',-27,-24,1.5,.2],['assets/nature/mint/olive-tree.glb',29,-25,4,1],['assets/props/ancient-domestic/bowl.glb',-26,-23,.35,0]],
  3:[['assets/props/ancient-domestic/sleeping-mat.glb',-27,-24,.25,0],['assets/props/ancient-domestic/sack.glb',-29,-23,1,0],['assets/nature/mint/limestone-boulder.glb',29,-25,1.6,0]],
  4:[['assets/props/ancient-domestic/clay-jar.glb',-27,-24,1,0],['assets/props/ancient-domestic/bench.glb',28,-24,1,0],['assets/nature/mint/pomegranate-tree.glb',-29,-27,3.5,.4]],
  5:[['assets/nature/mint/palm-tree.glb',-29,-24,5,0],['assets/nature/mint/limestone-boulder.glb',29,-25,1.6,.5]],
  6:[['assets/architecture/mint/ruined-brick-wall.glb',-27,-42,4,.2],['assets/props/mint/medieval-wooden-cart.glb',28,-27,1.8,.3],['assets/props/ancient-domestic/clay-jar.glb',26,-25,1,0]],
  7:[['assets/nature/mint/limestone-boulder.glb',-29,-25,2,0],['assets/props/ancient-domestic/sack.glb',28,-24,1,0]],
  8:[['assets/nature/mint/limestone-boulder.glb',-27,-24,2,.4],['assets/props/ancient-domestic/oil-lamp.glb',27,-24,.6,0]],
  9:[['assets/props/ancient-domestic/bench.glb',-27,-24,1,0],['assets/nature/mint/olive-tree.glb',29,-25,4,.5],['assets/props/ancient-domestic/clay-jar.glb',27,-23,1,0]],
  10:[['assets/architecture/mint/bedouin-tent.glb',-28,-26,3.2,.3],['assets/props/ancient-domestic/sack.glb',27,-24,1,0]],
  11:[['assets/architecture/mint/bedouin-tent.glb',-28,-26,3.2,.3],['assets/nature/mint/limestone-boulder.glb',29,-25,2,.4]],
  12:[['assets/nature/mint/old-oak-tree.glb',-29,-25,5,.4],['assets/props/mint/medieval-wooden-cart.glb',28,-24,1.8,.3]],
  13:[['assets/nature/mint/olive-tree.glb',-29,-25,4,.5],['assets/props/ancient-domestic/clay-jar.glb',27,-24,1,0]],
  14:[['assets/nature/mint/old-oak-tree.glb',-29,-25,5,.4],['assets/props/ancient-domestic/bench.glb',27,-24,1,0]]
};

// Static scenery only: merge compatible opaque meshes within each landmark.
// Keep skinned, animated, transparent and multi-material meshes untouched.
function batchLandmark(root){
 root.updateMatrixWorld(true);
 const inverse=new THREE.Matrix4().copy(root.matrixWorld).invert(),groups=new Map();
 root.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent||o.morphTargetInfluences?.length||o.geometry.morphAttributes&&Object.keys(o.geometry.morphAttributes).length)return;
  const attrs=Object.keys(o.geometry.attributes).sort().map(k=>k+':'+o.geometry.attributes[k].itemSize+':'+o.geometry.attributes[k].normalized).join(',');
  const key=o.material.uuid+'|'+attrs+'|'+o.castShadow+'|'+o.receiveShadow;
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
 });
 for(const list of groups.values()){
  if(list.length<2)continue;
  const geometries=[];
  try{
   for(const o of list){
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));g.clearGroups();geometries.push(g);
   }
   const merged=mergeGeometries(geometries,false);
   if(!merged)continue;
   const mesh=new THREE.Mesh(merged,list[0].material);
   mesh.castShadow=worldQuality==='high'&&list[0].castShadow;mesh.receiveShadow=list[0].receiveShadow;mesh.frustumCulled=true;mesh.userData.staticWorldMesh=true;mesh.userData.ownedGeometry=true;
   root.add(mesh);for(const o of list)o.removeFromParent();
  }catch(error){console.warn('[scenery] Landmark batch skipped',error);}
  finally{geometries.forEach(g=>g.dispose());}
 }
}
function cachedBiblicalModel(path,root,generation){
  let entry=biblicalCache.get(path);
  if(!entry){
    entry={roots:new Set(),scene:null,promise:null};
    entry.promise=biblicalLoader.loadAsync('./'+path).then(g=>{
      entry.scene=g.scene;
      // Batch each unique static asset once, before cloning its instances.
      // Shared geometry and materials stay owned by the cache until chapter release.
      if(entry.roots.size)batchLandmark(entry.scene);
      if(entry.roots.size===0){disposeAssetScene(entry.scene);entry.scene=null;if(biblicalCache.get(path)===entry)biblicalCache.delete(path);return null;}
      return entry.scene;
    }).catch(error=>{if(biblicalCache.get(path)===entry)biblicalCache.delete(path);throw error;});
    biblicalCache.set(path,entry);
  }
  entry.roots.add(root);
  return entry.promise.then(model=>model&&root.userData.biblicalGeneration===generation?model.clone(true):null);
}
export function releaseChapterAssets(root){
 if(!root)return;
 root.userData.biblicalGeneration=(root.userData.biblicalGeneration||0)+1;
 movers=movers.filter(m=>m.owner!==root);
 for(const [path,entry] of [...biblicalCache]){
  entry.roots.delete(root);
  if(entry.roots.size)continue;
  if(biblicalCache.get(path)===entry)biblicalCache.delete(path);
  if(entry.scene){disposeAssetScene(entry.scene);entry.scene=null;}
 }
}
export function getGraphicsRuntimeStatus(){
 const roots=[...staticRoots].filter(root=>root?.parent);
 return {sceneryAnimators:movers.length,cachedModels:biblicalCache.size,cachedModelRoots:[...biblicalCache.values()].reduce((n,e)=>n+e.roots.size,0),spatialBatchMeshes:roots.reduce((n,r)=>n+(r.userData.staticBatchMeshes||0),0),spatialBatchChunks:roots.reduce((n,r)=>n+(r.userData.staticBatchChunks||0),0)};
}
function loadBiblicalSet(root,id){
  staticRoots.add(root);
  if(root.userData.biblicalModelsPromise)return root.userData.biblicalModelsPromise;
  const researchedVillageSets={
    4:[['assets/researched-village/courtyard-house.glb',-35,-30,4.8,Math.PI*.15],['assets/researched-village/mudbrick-house.glb',34,-30,4.6,0]],
    9:[['assets/researched-village/courtyard-house.glb',-35,-30,4.7,0],['assets/researched-village/mudbrick-granary.glb',34,-29,4.3,Math.PI*.5]]
  };
  // Higher-detail set pieces are staged in the preview branch only. Keep the
  // original chapter layouts and combat lane; low quality retains the light set.
  const detailedSets={
    1:[[-15,12,1.25],[15,11,-1.25],[-17,-1,1.5],[17,-3,-1.5],[-13,-16,.85],[13,-17,-.85]].map(([x,z,r])=>['assets/architecture/mint/bedouin-tent.glb',x,z,3.4,r]),
    2:[['assets/researched-village/mudbrick-house.glb',-35,-30,4.5,Math.PI*.2],['assets/landmarks/biblical/village-well.glb',33,-28,2.5,0]],
    3:[['assets/architecture/mint/bedouin-tent.glb',-34,-30,4.8,0],['assets/researched-village/mudbrick-granary.glb',34,-30,4.2,Math.PI*.5]],
    4:researchedVillageSets[4],
    5:biblicalSets[5],
    6:[['assets/architecture/mint/castle-gatehouse.glb',0,-56,8,0],['assets/architecture/mint/stone-castle-wall.glb',-39,-48,6,Math.PI*.5]],
    7:[['assets/architecture/mint/stone-round-tower.glb',34,-31,7,Math.PI*.2],['assets/architecture/mint/desert-adobe-house.glb',-35,-29,4.2,0]],
    8:biblicalSets[8],
    9:researchedVillageSets[9],
    10:[['assets/architecture/mint/castle-gatehouse.glb',0,-56,8,0],['assets/architecture/mint/stone-castle-wall.glb',-39,-48,6,Math.PI*.5]],
    11:[['assets/architecture/mint/castle-gatehouse.glb',0,-56,8,0],['assets/architecture/mint/stone-round-tower.glb',36,-36,7,Math.PI*.2]],
    12:[['assets/architecture/mint/stone-castle-wall.glb',-39,-48,6,Math.PI*.5],['assets/architecture/mint/stone-round-tower.glb',36,-36,7,Math.PI*.2]],
    13:[['assets/architecture/mint/bedouin-tent.glb',0,-38,4.8,0],['assets/landmarks/biblical/memorial-stones.glb',16,-30,2.6,0]],
    14:biblicalSets[14]
  };
  const primary=worldQuality==='high'&&detailedSets[id]?detailedSets[id]:(biblicalSets[id]||[]);
  const specs=[...primary,...(secondarySets[id]||[])];
  // Chapter 1: replace the complete outer camp with imported set pieces.
  // A wide mesa provides a continuous distant desert backdrop, outside the walkable area.
  if(id===1&&worldQuality==='high'){
    for(const [x,z,r] of [[-27,3,1.4],[27,1,-1.4],[-25,-15,1],[26,-18,-1],[-24,20,1.9],[25,21,-1.9],[-14,-33,.5],[18,-34,-.5],[-38,-6,1.5],[38,-10,-1.5]])
      specs.push(['assets/architecture/mint/bedouin-tent.glb',x,z,3.1,r]);
    specs.push(['assets/nature/mint/red-desert-mesa.glb',0,-95,0,0,115]);
    // Complete the camp's large props with imported meshes, retaining the
    // original obstacle footprints and a procedural fallback on load failure.
    const campProps=[
      ['assets/architecture/biblical/watchtower.glb',22,-22,5.4,0],
      ...[[-9.6,14],[8.6,13],[-11,-5],[9.6,-8]].map(([x,z],i)=>['assets/props/ancient-domestic/clay-jar.glb',x,z,1.15,i*.8]),
      ...[[-12.5,7.5,.4],[12,6,-.6],[11.5,-13,.2],[-19,5,1]].map(([x,z,r])=>['assets/props/ancient-domestic/sack.glb',x,z,1.1,r])
    ];
    for(const spec of campProps){spec.campProp=true;specs.push(spec);}
    for(const [x,z,h] of [[-11,18,6.5],[11.5,2,5.4],[-20,-9,7],[20,8,6.8],[-9,-24,5.6],[11,-27,6.2],[-22,16,6],[23,-9,5.5],[-19,28,7],[18,27,6.3],[-30,-24,7.5],[31,-28,7],[-34,10,6],[34,12,7.2]]){
      const spec=['assets/nature/mint/palm-tree.glb',x,z,h,(x+z)*.31];spec.campPalm=true;specs.push(spec);
    }

  }
  // Real, textured CC0 terrain meshes, rather than generated rock silhouettes.
  // Keep the central mission lane open. These are terrain sections, not a
  // complete authored level; the existing mission layout remains authoritative.
  const terrainBase='assets/researched-batches-1-3/03-rocks-terrain/';
  const cliff=(name)=>terrainBase+name+'/'+name+'_1k.gltf';
  const dry=[1,3,4,6,7,8,10,11].includes(id);
  if(worldQuality==='high'){
   const land=dry?cliff('mountainside'):cliff('coastal_cliff_01');
   const flank=dry?cliff('rock_face_01'):cliff('coastal_cliff_02');
   if(id===1)specs.push([land,-82,-8,15,Math.PI/2],[land,82,-8,15,-Math.PI/2]);
   else specs.push([land,-49,-8,15,Math.PI/2],[land,49,-8,15,-Math.PI/2]);
   if(id===1)specs.push([flank,-53,-78,10,0],[flank,53,-78,10,0]);
   else specs.push([flank,-38,-49,10,0],[flank,38,-49,10,0]);
  }
  if(dry)specs.push(['assets/nature/mint/desert-sand-dunes-landscape.glb',0,id===1?-100:-65,7,0]);
  // Populate the playable landscape, not just the distant backdrop.
  const forest=[2,5,9,12,13,14].includes(id);
  const tree=forest?(id===5?'assets/nature/mint/palm-tree.glb':id===14?'assets/nature/mint/old-oak-tree.glb':'assets/nature/mint/olive-tree.glb'):'assets/nature/mint/limestone-boulder.glb';
  const house='assets/researched-village/mudbrick-house.glb';
  const stone='assets/nature/mint/limestone-boulder.glb';
  if(id!==1)for(const side of [-1,1])for(let j=0;j<5;j++){
   const x=side*(17+(j%2)*4),z=17-j*9;
   specs.push([tree,x,z,forest?4.8:2.7,j*.7]);
  }
  if([3,4,6,7,9,10,11,13,14].includes(id)){
   for(const side of [-1,1])for(let j=0;j<3;j++)
    specs.push([house,side*(28+j%2*3),12-j*15,4.7,side*Math.PI/2]);
  }
  if(id!==1)for(const side of [-1,1])for(let j=0;j<3;j++)
   specs.push([stone,side*12,15-j*15,1.4,j]);
  const generation=root.userData.biblicalGeneration??0;root.userData.biblicalGeneration=generation;
  const group=new THREE.Group();group.name='Imported biblical set dressing';group.userData.gfx=true;group.userData.loadedPaths=[];root.add(group);
  root.userData.biblicalModelGroup=group;
  const promise=Promise.all(specs.map(async spec=>{
    const [path,x,z,height,rotation,width]=spec;
    try{
      const model=await cachedBiblicalModel(path,root,generation);
      if(!model||generation!==root.userData.biblicalGeneration)return null;
      const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new V3());
      if(size.y<.001)return null;
      model.name=path.split('/').pop().replace(/\.glb$/i,'');model.scale.setScalar(width?width/Math.max(size.x,size.z):height/size.y);model.rotation.y=rotation;
      if(id===1&&(path.includes('red-desert-mesa')||path.includes('03-rocks-terrain')||path.includes('desert-sand-dunes-landscape')))model.userData.terrainBarrier=true;else if(width)model.userData.noCollide=true;model.position.set(x,0,z);
      model.updateMatrixWorld(true);
      const floor=new THREE.Box3().setFromObject(model);
      const center=floor.getCenter(new V3());
      model.position.x+=x-center.x;model.position.z+=z-center.z;
      model.position.y-=floor.min.y;
      model.traverse(o=>{if(o.isMesh){o.castShadow=worldQuality==='high';o.receiveShadow=true;o.frustumCulled=true;o.userData.staticWorldMesh=true}});
      group.add(model);return model;
    }catch(error){console.warn('[assets] Could not load biblical model:',path,error);return null}
  })).then(models=>{
    if(generation!==root.userData.biblicalGeneration){group.removeFromParent();return 0;}
    // Keep the camp playable if an individual imported tent fails to download.
    if(id===1&&worldQuality==='high'){
      const camp=[[-15,12,1.25],[15,11,-1.25],[-17,-1,1.5],[17,-3,-1.5],[-13,-16,.85],[13,-17,-.85]];
      const fallback=Batch(),m=materials();let needed=false;
      camp.forEach(([x,z,r],i)=>{if(!models[i]){tent(fallback,x,z,r,5,4.2,i%2?m.blue:m.red);needed=true;}});
      const outer=[[-27,3,1.4],[27,1,-1.4],[-25,-15,1],[26,-18,-1],[-24,20,1.9],[25,21,-1.9],[-14,-33,.5],[18,-34,-.5],[-38,-6,1.5],[38,-10,-1.5]];
      outer.forEach(([x,z,r],i)=>{if(!models[primary.length+(secondarySets[id]||[]).length+i]){tent(fallback,x,z,r,4.4,3.8,i%2?m.blue:m.red);needed=true;}});
      if(needed)fallback.flush(root);
    }
    if(id===1&&worldQuality==='high'){
      const fallback=Batch(),m=materials();let needed=false;
      specs.forEach((spec,i)=>{if(!spec.campProp||models[i])return;
        const [path,x,z,,r]=spec;
        if(path.includes('watchtower'))watchtower(fallback,x,z);
        else if(path.includes('clay-jar'))jars(fallback,x,z,x<0?4:3);
        else crates(fallback,x,z,r);
        needed=true;
      });
      if(needed)fallback.flush(root);
      const palms=Batch();let missingPalm=false;
      specs.forEach((spec,i)=>{if(spec.campPalm&&!models[i]){palm(palms,spec[1],spec[2],spec[3]);missingPalm=true;}});
      if(missingPalm)palms.flush(root);
    }
    group.userData.loadedCount=models.filter(Boolean).length;
    group.userData.expectedCount=specs.length;
    group.userData.loadedPaths=models.filter(Boolean).map(model=>model.name);
    return group.userData.loadedCount;
  });
  root.userData.biblicalModelsPromise=promise;
  return promise;
}

/* Other chapters: swap the blob mountains and cone tents for the new ones, then add life at the edges. */
const WORLD_PROFILES={
  1:{name:'Sinai desert ravine',ridgeBase:0x987052,ridgeBase2:0xb18460,ridgeHaze:0xb5c0c8,palms:0,edge:0,shrubChance:.25,watchtower:false,camp:false},
  2:{name:'Eshcol vineyard hills',ridgeBase:0x8b8b65,ridgeBase2:0xa4a17b,ridgeHaze:0xb9c4a8,palms:0,edge:44,shrubChance:.82,watchtower:false,camp:false},
  3:{name:'Plains of Moab',ridgeBase:0xa18464,ridgeBase2:0xb39875,ridgeHaze:0xc4c0ae,palms:3,edge:38,shrubChance:.55,watchtower:false,camp:true},
  4:{name:'Jericho oasis and hill town',ridgeBase:0x9b8062,ridgeBase2:0xb28d69,ridgeHaze:0xc3c7bd,palms:12,edge:42,shrubChance:.72,watchtower:true,camp:false},
  5:{name:'Jordan river valley',ridgeBase:0x8b8e6b,ridgeBase2:0x9e9c75,ridgeHaze:0xb7c5b4,palms:8,edge:40,shrubChance:.76,watchtower:false,camp:false},
  6:{name:'Jericho fortified city',ridgeBase:0x98795c,ridgeBase2:0xb18d6b,ridgeHaze:0xc3c1b7,palms:7,edge:38,shrubChance:.58,watchtower:true,camp:false},
  7:{name:'Ai central highlands',ridgeBase:0x8e8068,ridgeBase2:0xa9987c,ridgeHaze:0xc1c4bd,palms:0,edge:52,shrubChance:.64,watchtower:true,camp:false},
  8:{name:'Mount Ebal limestone country',ridgeBase:0xa39a81,ridgeBase2:0xbab098,ridgeHaze:0xc8c9c0,palms:0,edge:52,shrubChance:.7,watchtower:false,camp:false},
  9:{name:'Gibeon foothill settlement',ridgeBase:0x8f896d,ridgeBase2:0xa8a080,ridgeHaze:0xc0c5b5,palms:1,edge:54,shrubChance:.84,watchtower:false,camp:false},
  10:{name:'Gibeon hill country',ridgeBase:0x92816b,ridgeBase2:0xac967a,ridgeHaze:0xc3c6bd,palms:0,edge:48,shrubChance:.62,watchtower:true,camp:true},
  11:{name:'Southern hill country',ridgeBase:0x987c60,ridgeBase2:0xb09170,ridgeHaze:0xc5c2b8,palms:0,edge:48,shrubChance:.56,watchtower:true,camp:true},
  12:{name:'Northern lake and hill country',ridgeBase:0x78886f,ridgeBase2:0x91a083,ridgeHaze:0xb8c7bd,palms:0,edge:62,shrubChance:.88,watchtower:true,camp:true},
  13:{name:'Shiloh central highlands',ridgeBase:0x8d9270,ridgeBase2:0xa6a786,ridgeHaze:0xc1c8b7,palms:0,edge:58,shrubChance:.88,watchtower:false,camp:false},
  14:{name:'Shechem oak country',ridgeBase:0x7d8968,ridgeBase2:0x98a17d,ridgeHaze:0xb9c5b4,palms:0,edge:60,shrubChance:.9,watchtower:false,camp:false}
};
let worldQuality='high';
const staticRoots=new Set();
export function setQuality(value){
  worldQuality=['low','medium','high'].includes(value)?value:'medium';
  const castStaticShadows=worldQuality==='high';
  for(const root of [...staticRoots]){
    if(!root?.parent){staticRoots.delete(root);continue;}
    root.traverse(o=>{if(o.userData?.staticWorldMesh)o.castShadow=castStaticShadows;});
  }
  const anisotropy=worldQuality==='high'?4:worldQuality==='medium'?2:1;
  for(const collection of [T,surfaceMaps])if(collection)for(const entry of Object.values(collection)){
    if(entry?.isTexture)entry.anisotropy=anisotropy;
    else if(entry)for(const texture of Object.values(entry))if(texture?.isTexture)texture.anisotropy=anisotropy;
  }
}
export function getWorldStatus(root){
  const group=root?.userData?.biblicalModelGroup,id=root?.userData?.worldId,profile=WORLD_PROFILES[id];
  return {chapter:id??null,profile:profile?.name||'Unknown landscape',quality:worldQuality,
    expectedModels:group?.userData?.expectedCount||0,loadedModels:group?.userData?.loadedCount||0,
    batchMeshes:root?.userData?.staticBatchMeshes||0,batchChunks:root?.userData?.staticBatchChunks||0,
    loadedPaths:group?.userData?.loadedPaths||[]};
}
// Sparse world-space motes add depth without screen-space overdraw or collision.
// Low-density world-space mist banks: depth-tested layers, not a screen overlay.
let mistMap;
function mistTexture(){
 if(!mistMap)mistMap=tex(128,128,(ctx,n)=>pixels(ctx,n,n,(x,y)=>{
   const u=(x/n-.5)*2,v=(y/n-.5)*2,d=Math.max(0,1-u*u-v*v);
   const a=d*d*(.55+fbm(x/18,y/18,3)*.45)*255;
   return [220,231,239,a];
 }),1,1,true);
 return mistMap;
}
function atmosphere(root,id){
 if(worldQuality==='low')return;
 if(worldQuality==='high'){
  const mat=new THREE.SpriteMaterial({map:mistTexture(),color:0xb8cbd6,transparent:true,opacity:.11,depthWrite:false});
  for(let i=0;i<12;i++){
   const fog=new THREE.Sprite(mat);fog.position.set(rr(-38,38),rr(.8,2.8),rr(-52,-20));
   fog.scale.set(rr(12,23),rr(2,4),1);fog.userData.gfx=true;root.add(fog);
   const x=fog.position.x,phase=R()*TAU;
   movers.push({owner:root,root:fog,fn:t=>{fog.position.x=x+Math.sin(t*.13+phase)*1.8;}});
  }
 }
 const count=worldQuality==='high'?100:35,positions=new Float32Array(count*3);
 for(let i=0;i<count;i++){positions[i*3]=rr(-22,22);positions[i*3+1]=rr(.3,4.5);positions[i*3+2]=rr(-28,20);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const material=new THREE.PointsMaterial({color:[2,5,9,12,13,14].includes(id)?0xe1e3bd:0xe7c898,size:.045,transparent:true,opacity:.28,depthWrite:false,sizeAttenuation:true});
 const motes=new THREE.Points(geometry,material);motes.userData.gfx=true;root.add(motes);
 movers.push({owner:root,root:motes,fn:t=>{motes.position.x=Math.sin(t*.18)*.6;motes.position.z=Math.cos(t*.13)*.35;}});
}
// Preview world rebuild: retain mission objects and floor, replace old landscape
// silhouettes with a new terrain shell and a populated, solid scenery layout.
function rebuildLandscape(root,id){
 // Remove the old primitive mountain silhouettes; imported terrain set pieces
 // are loaded with the chapter set and share the same lifetime as its assets.
 const old=[];
 root.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.userData.actor||o.userData.noCollide||!o.geometry)return;
  const g=o.geometry,p=g.parameters||{};
  if(g.type==='DodecahedronGeometry' && Math.max(o.scale.x,o.scale.z)*(p.radius||1)>5)old.push(o);
 });
 old.forEach(o=>o.visible=false);
}
export function dress(root,id){rebuildLandscape(root,id);staticRoots.add(root);S=4000+id*31;const b=Batch(),m=materials(),profile=WORLD_PROFILES[id]||WORLD_PROFILES[1];root.userData.worldId=id;
  const old=[];root.updateMatrixWorld(true);
  root.traverse(o=>{if(!o.isMesh||o.userData.gfx||o.isInstancedMesh||o.isSkinnedMesh)return;const g=o.geometry,p=g.parameters||{};
    if((g.type==='DodecahedronGeometry'||g.type==='ConeGeometry')&&Math.max(o.scale.x*(p.radius||1),o.scale.z*(p.radius||1))>6){old.push(o);const v=o.getWorldPosition(new V3()),d=Math.hypot(v.x,v.z);
      const k=d>55?.6:1,sx=o.scale.x*(p.radius||1)*k,sy=o.scale.y*(p.height?p.height/2:p.radius||1)*k;rock(b,v.x*(d>55?1.05:1),v.z*(d>55?1.05:1),sx,sy,o.scale.z*(p.radius||1)*k,m.rock,o.position.y>6?0:Math.min(o.position.y,1))}
    else if(g.type==='CylinderGeometry'&&p.radiusTop<=.15&&p.radialSegments===4){old.push(o);const v=o.getWorldPosition(new V3());tent(b,v.x,v.z,Math.atan2(-v.x,0)*.8,p.radiusBottom*1.18,p.radiusBottom*1.05,o.material.color&&o.material.color.b>o.material.color.r?m.blue:m.red);
      // hide the old floor slab, pole and door that came with the cone
      if(o.parent!==root)for(const c of o.parent.children)old.push(c)}
    else if(g.type==='CircleGeometry'&&p.radius>=100)ground(o);
    else if(g.type==='IcosahedronGeometry'&&(p.radius||1)*o.scale.x>=.8){const c=o.material.color;if(c&&c.g>c.r*.95&&c.g>c.b){old.push(o);const v=o.getWorldPosition(new V3()),s=p.radius*o.scale.x;
      for(let i=0;i<26;i++){const a=R()*TAU,r=Math.sqrt(R())*s*.8;b.add(shapes().tuft,m.leaves,v.x+Math.cos(a)*r,v.y-s*.75+rr(-.3,.55)*s,v.z+Math.sin(a)*r,s*.85,s*rr(.7,1.1),s*.85,R()*TAU)}}}
    else if(g.type==='BoxGeometry'&&p.height>=2.5&&Math.max(p.width,p.depth)>=4){masonry(o)}});
  old.forEach(o=>o.visible=false);
  backdrop(root,id);
  for(let i=0;i<profile.palms;i++){const side=i%2?1:-1;palm(b,side*rr(23,40),rr(-44,30),rr(5.2,7.6))}
  for(let i=0;i<profile.edge;i++){const side=i%2?1:-1,x=side*rr(22,42),z=rr(-44,34);if(R()<profile.shrubChance)shrub(b,x,z,rr(.45,1));else rock(b,x,z,rr(.5,1.6),rr(.35,1),rr(.5,1.4))}
  if(profile.camp){for(const [x,z] of[[-21,6],[21,-8]]){brazier(b,root,x,z);banner(b,root,x*1.1,z-3,4.6,x<0?.5:-.5)}}
  if(profile.watchtower)watchtower(b,29,-32);
  if(id!==1)litter(b,id,16);
  // Small, instanced gravel clusters give the camp floor scale without
  // hundreds of individual draw calls. Keep the mission lane unobstructed.
  if(id===1){
    const g=shapes(),m=materials();
    for(let i=0;i<(worldQuality==='low'?80:260);i++){
      const x=rr(-31,31),z=rr(-34,28);
      if(Math.abs(x)<4)continue;
      const size=rr(.035,.11);
      b.add(g.pebble,m.rockPale,x,size*.28,z,size,size*.55,size*.85,R()*TAU);
    }
  }
  b.flush(root);
  atmosphere(root,id);
  loadBiblicalSet(root,id);
}

/* ---------- sky ---------- */
export const skyFragment=`uniform vec3 top,hor,sunDir;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.13+vec2(7.3,3.1);a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.5,y),.7));
 vec2 p=vec2(atan(v.x,-v.z)*3.4,y*10.);float q=fb(p*.8+3.);float cl=fb(p*1.25+q*1.8);
 float m=smoothstep(.45,.62,cl)*smoothstep(.02,.12,y)*(1.-smoothstep(.55,.9,y));
 float lit=clamp((cl-fb(p*1.25+q*1.8+vec2(.12,.3)))*4.+.55,0.,1.);
 c=mix(c,mix(vec3(.58,.66,.84),vec3(1.12,1.03,.92),lit),m);
 float s=max(dot(v,normalize(vec3(.55,.34,-.76))),0.);c+=vec3(1.,.74,.42)*(pow(s,900.)*5.+pow(s,60.)*.45+pow(s,7.)*.16);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

/* ---------- final colour grade (runs after tone mapping) ---------- */
export const GradeShader={uniforms:{tDiffuse:{value:null},gradeTint:{value:[1,1,1]},gradeStrength:{value:0.28}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 gradeTint;uniform float gradeStrength;varying vec2 v;
 void main(){vec3 c=texture2D(tDiffuse,v).rgb;float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),gradeStrength);
  c*=mix(vec3(.95,.97,1.08),vec3(1.05,1.0,.93),smoothstep(.15,.75,l));
  c*=gradeTint;vec2 q=v-.5;c*=1.-dot(q,q)*.34;gl_FragColor=vec4(c,1.);}`};

/* Cinematic weather is opt-in: preserve original chapter lighting and gameplay by default. */
export const WeatherShader={
 uniforms:{tDiffuse:{value:null},clock:{value:0},strength:{value:0},aspect:{value:1}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float clock,strength,aspect;varying vec2 v;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 float rain(vec2 p,float scale,float speed){
  p.x+=p.y*.16;p*=scale;p.y+=clock*speed;
  vec2 cell=floor(p),f=fract(p);float h=hash(cell);
  float x=abs(f.x-(.12+.76*h)),y=abs(f.y-.5);
  return (1.-smoothstep(.006,.025,x))*(1.-smoothstep(.08,.32,y))*step(.76,h);
 }
 void main(){
  vec3 c=texture2D(tDiffuse,v).rgb;
  if(strength>0.){
   vec2 p=vec2(v.x*aspect,v.y);
   float mist=noise(p*3.+vec2(clock*.025,0.))*.65+noise(p*7.-vec2(clock*.04,0.))*.35;
   float fog=(.025+.07*mist)*smoothstep(.05,.85,v.y);
   float l=dot(c,vec3(.2126,.7152,.0722));
   vec3 cold=mix(vec3(l),c,.84)*vec3(.78,.91,1.08);
   cold=mix(cold,vec3(.30,.39,.48),fog);
   float drops=rain(p,31.,8.)*.18+rain(p,53.,13.)*.10;
   c=mix(c,cold,strength)+vec3(.68,.79,.9)*drops*strength;
  }
  gl_FragColor=vec4(c,1.);
 }`};

/* Animated shallow-water light patterns; attached to the river, not the HUD. */
export function riverCaustics(water){
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 uniforms:{clock:{value:0}},
 vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float clock;varying vec2 p;
 void main(){
  vec2 q=p*vec2(1.8,1.8);float t=clock*.65;
  float a=sin(q.x*2.7+sin(q.y*2.1+t))+sin(q.y*3.1+sin(q.x*1.9-t));
  float b=sin(q.x*4.1-q.y*2.3+t*.8)+sin(q.y*4.4+q.x*1.7-t);
  float c=pow(max(0.,1.-abs(a+b*.45)*.7),5.);
  gl_FragColor=vec4(.42,.78,.84,c*.20);
 }`});
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(12,19),mat);
 plane.rotation.x=-Math.PI/2;plane.position.y=.051;water.add(plane);
 return t=>{mat.uniforms.clock.value=t};
}

/* Planar reflection is limited to the high-quality river surface. */
export function riverReflection(water,enabled){
 const shader={
  uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},
  vertexShader:'uniform mat4 textureMatrix;varying vec4 uvR;void main(){uvR=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;varying vec4 uvR;void main(){vec3 c=texture2DProj(tDiffuse,uvR).rgb;gl_FragColor=vec4(c,.24);}'
 };
 const mirror=new Reflector(new THREE.PlaneGeometry(12,19),{textureWidth:256,textureHeight:256,clipBias:.003,shader});
 mirror.rotation.x=-Math.PI/2;mirror.position.y=.052;mirror.material.transparent=true;mirror.material.depthWrite=false;
 const render=mirror.onBeforeRender;
 mirror.onBeforeRender=function(...args){if(enabled())render.apply(this,args);};
 water.add(mirror);
 return mirror;
}

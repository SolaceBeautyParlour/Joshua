// The spring uses a translucent surface and advected highlights in world space.
export function createRephWater(THREE,group) {
 const clock={value:0};
 const noise=    
 'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+
 'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}\n';
 const vert='varying vec2 vUv;varying vec3 vN;varying vec3 vEye;varying vec3 vWorld;\n'+
 'void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vEye=normalize(-p.xyz);vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*p;}';
 const common={uTime:clock,deep:{value:new THREE.Color(0x397d83)},shallow:{value:new THREE.Color(0x92b9a3)},lightCol:{value:new THREE.Color(0xc5e4dd)}};
 const tail='#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
 const poolFrag='uniform float uTime;uniform vec3 deep,shallow,lightCol;varying vec2 vUv;varying vec3 vN,vEye,vWorld;\n'+noise+
 'void main(){vec2 p=vWorld.xz;float n=noise(p*3.+vec2(uTime*.13,-uTime*.16));float m=noise(p*8.+vec2(-uTime*.2,uTime*.11));'+
 'float edge=length(vUv*2.-1.);float rim=smoothstep(.65,1.,edge);float f=pow(1.-max(0.,dot(normalize(vN),normalize(vEye))),3.);'+
 'float wave=sin(p.x*16.+p.y*10.+n*5.-uTime*1.8);float gl=pow(max(0.,wave),22.)*smoothstep(.45,.8,m);'+
 'vec3 col=mix(deep,shallow,clamp(rim*.68+n*.22,0.,1.));col=mix(col,lightCol,clamp(f*.25+gl*.65,0.,.9));'+
 'float alpha=(.60+.18*f+.08*n)*(1.-smoothstep(.89,1.,edge+n*.025));gl_FragColor=vec4(col,alpha);\n'+tail;
 const streamFrag='uniform float uTime;uniform vec3 deep,shallow,lightCol;varying vec2 vUv;varying vec3 vN,vEye,vWorld;\n'+noise+
 'void main(){float f=pow(1.-max(0.,dot(normalize(vN),normalize(vEye))),2.);'+
 'float n=noise(vec2(vUv.x*8.-uTime*2.1,vUv.y*13.));float s=pow(max(0.,sin(vUv.y*63.+n*3.)),8.);'+
 'float streak=s*smoothstep(.36,.75,n);vec3 col=mix(deep,lightCol,clamp(.18+f*.48+streak*.72,0.,1.));'+
 'gl_FragColor=vec4(col,.20+f*.25+streak*.32);\n'+tail;
 function add(geometry,material,x=0,y=0,z=0){
  const o=new THREE.Mesh(geometry,material);o.userData.ownedGeometry=true;o.position.set(x,y,z);group.add(o);return o;
 }
 const shader=fragmentShader=>new THREE.ShaderMaterial({uniforms:common,vertexShader:vert,fragmentShader,transparent:true,depthWrite:false,side:THREE.DoubleSide});
 const pg=new THREE.CircleGeometry(2.1,80),p=pg.attributes.position;
 for(let i=1;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),a=Math.atan2(y,x);
  const r=1+.10*Math.sin(3*a+.4)+.065*Math.sin(7*a+1.1)+.035*Math.sin(11*a);
  p.setXY(i,x*r,y*r*.76);
 }
 p.needsUpdate=true;pg.computeBoundingSphere();
 const pool=add(pg,shader(poolFrag),6,.075,-17.8);pool.rotation.x=-Math.PI/2;pool.renderOrder=1;
 const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(6,1.35,-19.3),new THREE.Vector3(6.08,1.02,-18.9),new THREE.Vector3(6.07,.4,-18.3),new THREE.Vector3(6,.09,-17.8)]);
 const stream=add(new THREE.TubeGeometry(curve,24,.095,7,false),shader(streamFrag));stream.renderOrder=2;
 const glints=[],ripples=[],foam=[];
 const glMat=new THREE.MeshBasicMaterial({color:0xc5e4dd,transparent:true,opacity:.65,depthWrite:false});
 const glGeo=new THREE.SphereGeometry(1,5,4);
 for(let i=0;i<22;i++){const g=new THREE.Mesh(glGeo,glMat);g.renderOrder=3;group.add(g);glints.push(g);}
 const ringGeo=new THREE.RingGeometry(.975,1,64),rp=ringGeo.attributes.position;
 for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),a=Math.atan2(y,x),r=1+.035*Math.sin(a*5)+.018*Math.sin(a*9);rp.setXY(i,x*r,y*r*.78);}
 for(let i=0;i<3;i++){
  const r=add(ringGeo,new THREE.MeshBasicMaterial({color:0xc5e4dd,transparent:true,depthWrite:false,side:THREE.DoubleSide}),6,.088,-17.8);
  r.rotation.x=-Math.PI/2;r.renderOrder=2;ripples.push(r);
 }
 const foamGeo=new THREE.CircleGeometry(1,8);
 for(let i=0;i<24;i++){
  const g=new THREE.Mesh(foamGeo,glMat),a=i*2.39996,r=.04+.24*Math.sqrt(i/24);
  g.rotation.x=-Math.PI/2;g.position.set(6+Math.cos(a)*r,.092,-17.8+Math.sin(a)*r*.7);g.renderOrder=3;group.add(g);foam.push(g);
 }
 return {curve,glints,ripples,stream,pool,foam,clock,reveal:1};
}
export function updateRephWater(THREE,fx,time) {
 fx.clock.value=time;
 const up=new THREE.Vector3(0,1,0);
 fx.glints.forEach((g,i)=>{
  const u=(time*.72+i/fx.glints.length)%1;
  g.visible=u<fx.reveal;g.position.copy(fx.curve.getPointAt(u));
  g.position.x+=Math.sin(i*4+time*3)*.065;
  g.quaternion.setFromUnitVectors(up,fx.curve.getTangentAt(u));
  g.scale.set(.008,.055+.035*Math.sin(i*3)**2,.008);
 });
 fx.ripples.forEach((r,i)=>{
  const u=(time*.35+i/3)%1;r.visible=fx.reveal>=1;
  r.scale.setScalar(.10+u*1.65);r.material.opacity=(1-u)*.25;
 });
 fx.foam.forEach((g,i)=>{
  g.visible=fx.reveal>=1;const n=.75+.25*Math.sin(time*3+i*2);
  g.scale.set((.016+(i%3)*.006)*n,(.009+(i%4)*.003)*n,1);
 });
}

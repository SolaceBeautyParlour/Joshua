// Procedural environment dressing. Batched geometry keeps draw calls low on mobile.
export function detailWorld(THREE,root,id){
 let seed=1103+id*827;const R=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const unit=new THREE.BoxGeometry(1,1,1), round=new THREE.IcosahedronGeometry(1,1), pole=new THREE.CylinderGeometry(1,1,1,8), batches=new Map(), dummy=new THREE.Object3D();
 const palette={stone:0xb99a70,cream:0xe0c49a,shadow:0x70513b,wood:0x785034,clay:0x9c593c,leaf:0x526d38,light:0x89934e,dark:0x384d30,fruit:0xb78642};
 function put(type,col,x,y,z,sx,sy,sz,ry=0,rx=0,rz=0){const key=type+'_'+col;if(!batches.has(key))batches.set(key,{geo:type==='box'?unit:type==='round'?round:type==='pole'?pole:frond,col,ms:[]});dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();batches.get(key).ms.push(dummy.matrix.clone());}
 const frond=new THREE.BufferGeometry(),v=[],idx=[];
 // Serrated date-palm frond with central ridge.
 for(let i=0;i<=18;i++){let t=i/18,w=Math.sin(Math.PI*t)*(.34+(i%2)*.15),y=.42*Math.sin(Math.PI*t)-.5*t*t;v.push(-w,y,t*2.1,0,y+.07,t*2.1,w,y,t*2.1);if(i<18){let a=i*3;idx.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5)}}
 frond.setAttribute('position',new THREE.Float32BufferAttribute(v,3));frond.setIndex(idx);frond.computeVertexNormals();
 const box=(c,x,y,z,a,b,d)=>put('box',c,x,y,z,a,b,d);
 const town=[4,6,7,9].includes(id), cultivated=[2,4,5,6,7,8,9].includes(id);
 // Low masonry terraces, individual courses, parapets and timber lintels.
 // Set outside the central playable route.
 if(town)for(let side of [-1,1])for(let k=0;k<3;k++){
  const x=side*(22+k%2*5),z=14-k*16,w=5.8,d=4.8,h=3.1+(k%2)*.65;
  box(palette.stone,x,h/2,z,w,h,d);box(palette.cream,x,h+.12,z,w+.4,.24,d+.4);
  for(let j=0;j<4;j++){let yy=.38+j*.72;for(let n=0;n<5;n++){let xx=x-w/2+.55+n*1.14+(j%2)*.18;box(j%2?0xc3a47d:0xb79972,xx,yy,z+d/2+.025,1.06,.62,.08);}}
  box(palette.shadow,x,1.02,z+d/2+.1,1.05,2.05,.12);box(palette.wood,x,2.1,z+d/2+.18,1.5,.22,.3);
  for(let n of [-1,1]){box(palette.cream,x+n*1.9,h+.42,z, .24,.6,d);box(palette.shadow,x+n*1.8,1.9,z+d/2+.12,.7,.7,.12);box(palette.wood,x+n*1.8,2.3,z+d/2+.2,.9,.12,.24);}
  box(palette.cream,x,h+.42,z-d/2,w,.6,.25);
  // Roof beams, storage jars and woven awnings.
  for(let n=0;n<4;n++)box(palette.wood,x-w/2+.6+n*1.5,h-.12,z+d/2+.16,.16,.18,.48);
  for(let n=0;n<3;n++){let xx=x+1.3+n*.48;put('round',palette.clay,xx,.38,z+d/2+.48,.28,.4,.28);put('pole',palette.cream,xx,.72,z+d/2+.48,.16,.1,.16);}
  box(0xb77d50,x-1.65,2.45,z+d/2+.65,1.8,.12,1.25);
 }
 if(cultivated)for(let i=0;i<22;i++){
  let side=i%2?1:-1,x=side*(15+R()*19),z=22-R()*56,h=3.8+R()*2.1;
  // Ringed trunk, layered crown and individual leaf silhouettes.
  put('pole',palette.wood,x,h/2,z,.17,h,.17);
  for(let j=1;j<9;j++)put('pole',palette.shadow,x,h*j/9,z,.19,.07,.19);
  for(let j=0;j<11;j++){let a=j*Math.PI*2/11+R()*.2;put('frond',j%3?palette.leaf:palette.light,x,h,z,1,1,1,a);}
  for(let j=0;j<4;j++)put('round',palette.fruit,x+(R()-.5)*.35,h-.22,z+(R()-.5)*.35,.15,.23,.15);
 }
 for(let i=0;i<55;i++){let side=i%2?1:-1,x=side*(13+R()*22),z=24-R()*58;
  for(let j=0;j<4;j++){let s=.15+R()*.3;put('round',j%2?palette.leaf:palette.dark,x+(R()-.5)*.8,s*.5,z+(R()-.5)*.8,s,s*.8,s);}
 }
 for(const b of batches.values()){const m=new THREE.MeshStandardMaterial({color:b.col,roughness:.9,side:THREE.DoubleSide});const obj=new THREE.InstancedMesh(b.geo,m,b.ms.length);b.ms.forEach((a,i)=>obj.setMatrixAt(i,a));obj.castShadow=true;obj.receiveShadow=true;root.add(obj);}
}

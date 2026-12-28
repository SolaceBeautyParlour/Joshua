/* Lightweight ambient civilian AI for exploration scenes.
   Uses the existing skinned character rig and animation system; no navmesh or physics bodies. */
export function createAmbientNPCs({THREE,scene,human,animate,player,getEnabled,onChatter}){
  const TAU=Math.PI*2, actors=[];
  let anchor=player.pos.clone(), active=false, chatterIn=7, chatterCount=0;
  const looks=[
    {variant:'elder',skin:0x986747,tunic:0xb7a17d,long:true,hair:0x302016,beard:0x302016},
    {variant:'woman',skin:0xa87550,tunic:0x76513f,long:true,hair:0x1a0d08,longHair:true,sash:0xb18b45},
    {variant:'soldier',skin:0x8f6044,tunic:0x75603e,armor:0x76694f,helmet:0x8a7042,spear:true},
    {variant:'elder',skin:0x815338,tunic:0x6e4935,long:true,hair:0xb1a18c,beard:0xb1a18c,longBeard:true},
    {variant:'woman',skin:0x9a6848,tunic:0x8b3b43,long:true,hair:0x24130b,longHair:true,sash:0xc59b54},
    {variant:'soldier',skin:0x9b6b4b,tunic:0x66523a,armor:0x8b754e,helmet:0x78633d,shield:0x62452c}
  ];
  const lines=[
    'The road has been long. May the Lord give us strength.',
    'Have you heard? The people are gathering near the camp.',
    'Keep watch, brother. The land is not yet quiet.',
    'I was speaking with my family about the journey ahead.',
    'May peace go with you, Joshua.',
    'The children are tired. We should find some shade.'
  ];
  function chooseTarget(a){
    const angle=Math.random()*TAU, radius=3+Math.random()*7;
    a.tx=anchor.x+Math.cos(angle)*radius;
    a.tz=anchor.z+Math.sin(angle)*radius;
    a.wait=.8+Math.random()*2.6;
  }
  for(let i=0;i<looks.length;i++){
    const h=human({...looks[i],lod:true});
    h.g.visible=false;scene.add(h.g);
    const angle=i/looks.length*TAU, radius=7+(i%3)*1.7;
    h.g.position.set(anchor.x+Math.cos(angle)*radius,0,anchor.z+Math.sin(angle)*radius);
    const a={h,tx:h.g.position.x,tz:h.g.position.z,wait:Math.random()*2,speed:.85+Math.random()*.45,talk:0,reactCooldown:0,phase:Math.random()*TAU};
    actors.push(a);chooseTarget(a);
  }
  function update(dt,time){
    const enabled=!!getEnabled();
    if(!enabled){if(active){for(const a of actors)a.h.g.visible=false;}active=false;return;}
    if(!active){active=true;for(const a of actors)a.h.g.visible=true;anchor.copy(player.pos);chatterIn=5;}
    const shiftX=player.pos.x-anchor.x,shiftZ=player.pos.z-anchor.z;
    if(Math.hypot(shiftX,shiftZ)>18){
      for(const a of actors){a.h.g.position.x+=shiftX;a.h.g.position.z+=shiftZ;a.tx+=shiftX;a.tz+=shiftZ;}
      anchor.copy(player.pos);
    }
    let closest=null,closestD=Infinity;
    for(const a of actors){const p=a.h.g.position,d=Math.hypot(player.pos.x-p.x,player.pos.z-p.z);if(d<closestD){closestD=d;closest=a;}}
    for(let i=0;i<actors.length;i++){
      const a=actors[i],p=a.h.g.position,dx=a.tx-p.x,dz=a.tz-p.z,d=Math.hypot(dx,dz);
      a.wait-=dt;a.reactCooldown=Math.max(0,a.reactCooldown-dt);a.talk=Math.max(0,a.talk-dt);
      let vx=0,vz=0,walking=false,faceX=dx,faceZ=dz;
      if(a===closest&&closestD<4.2){
        faceX=player.pos.x-p.x;faceZ=player.pos.z-p.z;
        if(a.reactCooldown<=0){a.reactCooldown=8+Math.random()*5;a.talk=1.25;onChatter?.('Villager: “Peace be with you, Joshua.”');}
      }else if(a.wait<=0&&d<.8)chooseTarget(a);
      else if(d>.55){vx=dx/d*a.speed;vz=dz/d*a.speed;walking=true;}
      // Gentle separation prevents the group from bunching into one another.
      for(let j=0;j<actors.length;j++)if(i!==j){const q=actors[j].h.g.position,sx=p.x-q.x,sz=p.z-q.z,sd=Math.hypot(sx,sz);if(sd>0&&sd<1.35){vx+=sx/sd*.75;vz+=sz/sd*.75;}}
      if(walking){const v=Math.hypot(vx,vz)||1;p.x+=vx/v*a.speed*dt;p.z+=vz/v*a.speed*dt;faceX=vx;faceZ=vz;}
      if(Math.hypot(faceX,faceZ)>.01){const wanted=Math.atan2(faceX,faceZ),delta=Math.atan2(Math.sin(wanted-p.rotation.y),Math.cos(wanted-p.rotation.y));p.rotation.y+=delta*Math.min(1,dt*4.5);}
      animate(a.h,dt,walking?.48:0,a.talk>0?{name:'raise',t:1-a.talk/1.25}:null,false,time+a.phase);
      if(a.h.B?.head){a.h.B.head.rotation.y=Math.sin(time*.7+a.phase)*.09+(a===closest&&closestD<4.2?Math.atan2(player.pos.x-p.x,player.pos.z-p.z)*.18:0);}
    }
    chatterIn-=dt;
    if(chatterIn<=0){
      chatterIn=10+Math.random()*9;
      const i=Math.floor(Math.random()*actors.length),a=actors[i],b=actors[(i+1+Math.floor(Math.random()*(actors.length-1)))%actors.length];
      const pa=a.h.g.position,pb=b.h.g.position;
      if(Math.hypot(pa.x-pb.x,pa.z-pb.z)<10){a.talk=1.1;b.talk=1.1;onChatter?.('Villagers: “'+lines[chatterCount++%lines.length]+'”');}
    }
  }
  return {update,getStatus(){return {active,actors:actors.length,visible:actors.filter(a=>a.h.g.visible).length}}};
}

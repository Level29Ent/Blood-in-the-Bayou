'use strict';
// Shared cosmetic explosion effects for vehicles, rockets and other explosive weapons.
(function(){
 if(typeof window==='undefined')return;
 const T=THREE,active=new Map(),root=new T.Group();
 root.name='Layered explosion particles';
 let textures=null;
 const clamp=v=>Math.max(0,Math.min(1,v));
 function texture(kind){
  const c=document.createElement('canvas');c.width=128;c.height=128;
  const x=c.getContext('2d');
  if(kind==='fire'){
   // Turbulent flame texture with several irregular tongues.
   const im=x.createImageData(128,128);
   for(let py=0;py<128;py++)for(let px=0;px<128;px++){
    const u=(px-64)/64,v=1-py/127;
    const n=Math.sin(px*.13+py*.07)*.5+Math.sin(px*.27-py*.16+1.7)*.3+Math.sin(px*.51+py*.39)*.2;
    const bend=.13*Math.sin(v*8)+.08*Math.sin(v*15+1);
    const width=(.78*Math.pow(Math.sin(Math.PI*Math.min(1,v*.92+.08)),.8))*(1-v*.45);
    const edge=1-Math.abs(u-bend)/Math.max(.025,width)+n*.22;
    const tongues=.5+.5*Math.sin(u*13+v*5+n*2);
    const top=1-Math.max(0,v-.55)*1.8*(.55+.45*tongues);
    const bottom=Math.min(1,v/.12);
    const alpha=clamp(edge*3.2)*clamp(top)*bottom*clamp((1-v)*5);
    const heat=clamp(edge*.8*(1-v*.65));
    const i=(py*128+px)*4;
    im.data[i]=255;
    im.data[i+1]=Math.round(125+130*heat);
    im.data[i+2]=Math.round(35+190*heat*heat);
    im.data[i+3]=Math.round(255*alpha);
   }
   x.putImageData(im,0,0);
  }else if(kind==='smoke'){
   const lobes=[[64,66,39],[39,70,25],[48,45,27],[76,40,29],[91,64,26],[76,86,27],[48,87,25]];
   for(const [cx,cy,r] of lobes){
    const g=x.createRadialGradient(cx-r*.2,cy-r*.25,1,cx,cy,r);
    g.addColorStop(0,'rgba(255,255,255,.82)');g.addColorStop(.55,'rgba(225,225,225,.65)');g.addColorStop(1,'rgba(190,190,190,0)');
    x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2);
   }
  }else{
   const g=x.createRadialGradient(64,64,0,64,64,62);
   g.addColorStop(0,'rgba(255,255,230,1)');g.addColorStop(.3,'rgba(255,220,120,1)');g.addColorStop(1,'rgba(255,120,20,0)');
   x.fillStyle=g;x.fillRect(0,0,128,128);
  }
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
 }
 function init(){
  if(textures)return;
  textures={fire:texture('fire'),smoke:texture('smoke'),spark:texture('spark')};
 }
 function dispose(group){
  group.parent?.remove(group);
  group.traverse(o=>{if(o.material)o.material.dispose();});
 }
 function create(e){
  init();if(root.parent!==scene)scene.add(root);
  const group=new T.Group();group.name='Explosion fire, smoke and sparks';
  group.position.set(e.x,(typeof terrainHeight==='function'?terrainHeight(e.x,e.y):0)||0,e.y);
  group.userData.noBatch=true;root.add(group);
  let seed=(Math.abs(Math.floor(e.x*17+e.y*31))%2147483646)+1;
  const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
  const particles=[];
  const add=(kind,count)=>{
   for(let i=0;i<count;i++){
    const mat=new T.SpriteMaterial({map:textures[kind],transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
      blending:kind==='spark'?T.AdditiveBlending:T.NormalBlending});
    const s=new T.Sprite(mat);s.name='explosion '+kind;s.frustumCulled=false;
    s.userData.noBatch=true;s.userData.__gfx=true;
    s.renderOrder=kind==='smoke'?5:kind==='fire'?6:7;
    if(kind==='fire')s.center.set(.5,.12);
    group.add(s);
    particles.push({s,kind,a:rnd()*Math.PI*2,r:Math.sqrt(rnd()),v:rnd(),size:rnd(),delay:rnd()});
   }
  };
  add('smoke',14);add('fire',22);add('spark',24);
  const fx={group,particles,age:Math.max(0,28-e.t),last:typeof frame!=='undefined'?frame:0,x:e.x,y:e.y,scale:Math.max(.55,Math.min(1.35,(e.max||110)/110))};
  active.set(e,fx);return fx;
 }
 function update(){
  if(!scene||!city)return;
  if(state==='menu'){clear();return;}
  for(const e of explosions){
   if(e.wave)continue;
   if(!active.has(e))create(e);
  }
  const now=typeof frame!=='undefined'?frame:0;
  for(const [e,f] of active){
   if(f.last!==now){
    const dt=Math.max(0,now-f.last);f.last=now;
    if(explosions.includes(e))f.age=Math.max(f.age,28-e.t);
    else if(state==='play')f.age+=dt;
   }
   if(f.age>=60||f.city&&f.city!==city){dispose(f.group);active.delete(e);continue;}
   f.city=city;
   const t=f.age/60,k=f.scale;
   const camDist=Math.hypot(camera.position.x-f.x,camera.position.z-f.y);
   const near=clamp((camDist-12)/35);
   for(const p of f.particles){
    const s=p.s,m=s.material;
    const cx=Math.cos(p.a),cz=Math.sin(p.a);
    if(p.kind==='fire'){
     const life=(f.age-p.delay*5)/(23+p.v*13);
     s.visible=life>=0&&life<1;
     if(!s.visible)continue;
     const spread=(4+19*(1-Math.exp(-life*5)))*p.r;
     s.position.set(cx*spread*k,(3+life*(5+p.v*12))*k,cz*spread*k);
     const grow=.45+.55*Math.min(1,life*6);
     const h=(22+p.size*23)*grow*(1-life*.55)*k;
     s.scale.set(h*(.8+p.v*.35),h,1);
     m.rotation=(p.a/Math.PI-1)*.28+Math.sin(f.age*.3+p.a)*.08;
     if(p.size>.65&&life<.55)m.color.setRGB(1,1,.9);
     else if(life<.45)m.color.setRGB(1,.82,.55);
     else m.color.setRGB(.95,.52+.18*(1-life),.22);
     m.opacity=clamp((1-life)*2.4)*near;
    }else if(p.kind==='smoke'){
     const life=(f.age-1-p.delay*5)/49;
     s.visible=life>=0&&life<1;
     if(!s.visible)continue;
     const spread=(4+24*Math.min(1,life*2))*p.r;
     s.position.set((cx*spread+life*9)*k,(12+life*(30+p.v*22))*k,cz*spread*k);
     const h=(13+life*29+p.size*10)*k;
     s.scale.set(h,h*1.12,1);m.rotation=p.a+life*.5;
     const shade=.075+p.size*.09;
     m.color.setRGB(shade,shade*.97,shade*.94);
     m.opacity=Math.min(1,life*5)*clamp((1-life)*1.6)*.82*near;
    }else{
     const life=f.age/(18+p.v*20);
     s.visible=life<1;if(!s.visible)continue;
     const a=f.age,sp=.65+p.v*1.15;
     s.position.set(cx*a*sp*k,Math.max(1,(10+a*(1.1+p.size*1.5)-.065*a*a)*k),cz*a*sp*k);
     s.scale.set(.65*k,(1.5+p.size*1.4)*k,1);
     m.rotation=Math.atan2(-cx,1.2)*.65;
     m.color.setRGB(1,.72,.25);m.opacity=(1-life)*near;
    }
   }
  }
 }
 function clear(){for(const f of active.values())dispose(f.group);active.clear();}
 const base=syncDynamic;
 syncDynamic=function(){const r=base.apply(this,arguments);update();return r;};
 window.level29ExplosionParticles={update,clear,get count(){return active.size;}};
})();

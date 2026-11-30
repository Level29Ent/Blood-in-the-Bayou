'use strict';
// Third-person player upgrade: easier to see on foot, seated behind the wheel while driving,
// and used for remote players in multiplayer (walk/run/idle/defeat animations, car seats).
(function(){
if(typeof window==='undefined'||window.level29CharacterReviewMode)return;
const MODEL='models/Ronniebaby_character.glb',MAX_REMOTE=8;
const NO_DRIVER=new Set(['bicycle','helicopter','estate-apache','apache','tank','steamboat','nolaFerry','paradeFloat']);
const S={driver:null,driverLoading:false,driverFailed:false,remote:new Map(),pending:0,ringTex:null};
function ctor(){return window.level29AnimatedPlayer?.AnimatedPlayer;}
function create(){
  const A=ctor();if(!A||typeof renderer==='undefined'||!renderer)return Promise.reject(Error('player renderer not ready'));
  return Promise.resolve().then(()=>{window.level29PbrAssets.init(renderer);return window.level29PbrAssets.load(MODEL);}).then(g=>new A(THREE,g));
}
function ringTexture(){
  if(S.ringTex)return S.ringTex;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  const grad=g.createRadialGradient(64,64,34,64,64,62);grad.addColorStop(0,'rgba(255,255,255,0)');grad.addColorStop(.62,'rgba(255,255,255,.95)');grad.addColorStop(.8,'rgba(255,255,255,.35)');grad.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=grad;g.fillRect(0,0,128,128);S.ringTex=new THREE.CanvasTexture(c);return S.ringTex;
}
function addRing(inst,color){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(22,22).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:ringTexture(),color,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  m.position.y=.25;m.name='player-ring';m.renderOrder=2;inst.model.add(m);inst.ring=m;return m;
}
// Brighten without adding lights (adding lights would recompile every material).
function lift(inst,amount){
  inst.root.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m||!m.isMeshStandardMaterial||m.userData.l29Lift)continue;m.userData.l29Lift=true;if(m.map&&!m.emissiveMap){m.emissiveMap=m.map;m.emissive=new THREE.Color(amount,amount,amount);}m.envMapIntensity=Math.max(m.envMapIntensity||1,1.4);m.needsUpdate=true;}});
}
function seatFor(mesh,spec,carType){
  const p=mesh?.userData?.profile,L=spec?.len||44,W=spec?.wid||22;
  if(!p)return {x:L*.04,y:3,z:-W*.2,s:.6};
  const open=!!p.open,s=p.van?.68:p.military?.66:.62;
  return {x:Math.max(L*p.rr*.6,L*(p.bf||.25)-11.5),y:(p.belt||10)-(p.van?10.6:9.2)-(open?-.8:0),z:-W*.2,s};
}
function attach(inst,parent,seat){
  if(inst.model.parent!==parent)parent.add(inst.model);
  inst.model.scale.setScalar(seat.s);inst.model.position.set(seat.x,seat.y,seat.z);inst.model.rotation.set(0,Math.PI/2,0);inst.model.visible=true;
  if(inst.ring)inst.ring.visible=false;
}
function detach(inst){if(inst.model.parent&&inst.model.parent!==scene){scene.add(inst.model);}if(inst.ring)inst.ring.visible=true;inst.model.scale.setScalar(1);}
function eligibleCar(c,m){return !!(c&&m&&!c.boat&&!c.helicopter&&!c.dead&&!NO_DRIVER.has(c.type)&&m.userData?.visualVersion===2&&m.userData.profile);}
// ---------- on-foot visibility ----------
let enhanced=null,t0=0;
function enhanceLocal(){
  const inst=window.level29AnimatedPlayer?.instance;if(!inst||enhanced===inst)return;enhanced=inst;
  lift(inst,.09);inst.model.scale.setScalar(1.1);addRing(inst,0xffd27a);
}
function pulse(){const inst=window.level29AnimatedPlayer?.instance;if(inst?.ring&&inst.model.visible){inst.ring.material.opacity=.42+.14*Math.sin(performance.now()/420);}}
// ---------- driving ----------
function updateDriver(dt){
  const c=typeof player!=='undefined'?player?.car:null,m=c&&typeof carMeshes!=='undefined'?carMeshes.get(c):null;
  const show=eligibleCar(c,m)&&typeof view!=='undefined'&&!!view.chase&&['play','pause'].includes(state);
  if(!S.driver){if(show&&!S.driverLoading&&!S.driverFailed){S.driverLoading=true;create().then(i=>{S.driver=i;lift(i,.07);i.model.visible=false;}).catch(e=>{S.driverFailed=true;console.warn('Driver model unavailable',e);}).finally(()=>{S.driverLoading=false;});}return;}
  const d=S.driver;
  if(!show){if(d.model.parent&&d.model.parent!==scene){d.model.parent.remove(d.model);}d.model.visible=false;return;}
  attach(d,m,seatFor(m,c.spec,c.type));
  // Idle breathing plus a subtle lean into turns; the AnimatedPlayer drives the skeleton.
  d.update({x:0,y:0,vx:0,vy:0,hp:c.hp,dead:false},{yaw:0,fire:false,melee:false,sprint:false},dt,0);
  const seat=seatFor(m,c.spec,c.type);d.model.position.set(seat.x,seat.y,seat.z);d.model.rotation.set(0,Math.PI/2,0);d.model.rotation.x=-(m.userData.steer||0)*.12;
}
// ---------- multiplayer ----------
function remoteFor(id,av){
  let r=S.remote.get(id);if(r)return r;
  if(S.remote.size>=MAX_REMOTE||S.pending>0)return null;
  r={inst:null,failed:false,px:av.x,py:av.y,speed:0};S.remote.set(id,r);S.pending++;
  create().then(i=>{r.inst=i;lift(i,.08);i.model.visible=false;scene.add(i.model);addRing(i,new THREE.Color(typeof mpColor==='function'?mpColor(id):'#ffffff'));}).catch(e=>{r.failed=true;console.warn('Remote player model unavailable',e);}).finally(()=>{S.pending--;});
  return r;
}
function updateRemote(dt){
  if(typeof MP==='undefined'||!MP.avatars)return;
  for(const [id,r] of [...S.remote]){if(!MP.avatars.has(id)){if(r.inst){r.inst.model.parent?.remove(r.inst.model);r.inst.dispose?.();}S.remote.delete(id);}}
  for(const [id,av] of MP.avatars){
    const o=(MP.others||[]).find(x=>x.i===id);if(!o)continue;
    const r=remoteFor(id,av);if(!r||!r.inst)continue;
    const inst=r.inst,dx=av.x-r.px,dy=av.y-r.py;r.px=av.x;r.py=av.y;r.speed+=(Math.hypot(dx,dy)-r.speed)*.35;
    if(o.c&&av.car&&av.car.visible){
      av.fig.visible=false;const spec=(typeof CAR_SPECS!=='undefined'&&CAR_SPECS[o.c[0]])||{len:44,wid:22};
      if(eligibleCar({type:o.c[0],spec},av.car)){attach(inst,av.car,seatFor(av.car,spec,o.c[0]));inst.update({x:0,y:0,vx:0,vy:0,hp:1,dead:false},{yaw:0},dt,0);const s=seatFor(av.car,spec);inst.model.position.set(s.x,s.y,s.z);inst.model.rotation.set(0,Math.PI/2,0);}else inst.model.visible=false;
      continue;
    }
    if(inst.model.parent!==scene){detach(inst);}
    av.fig.visible=false;
    const base=Number.isFinite(o.h)?o.h:(typeof terrainHeight==='function'?terrainHeight(av.x,av.y):0);
    inst.update({x:av.x,y:av.y,vx:r.speed,vy:0,hp:o.hp??1,dead:!!o.d,jumpHeight:0},{yaw:o.a,fire:false,melee:false,sprint:r.speed>3.2},dt,base);
    inst.model.visible=true;inst.model.scale.setScalar(1.05);
    if(inst.ring){inst.ring.visible=!o.d;inst.ring.material.opacity=.4+.12*Math.sin(performance.now()/500+id.length);}
  }
}
let last=0;
function tick(){
  S.ticks=(S.ticks|0)+1;const now=performance.now(),dt=last?Math.min(.05,(now-last)/1000):0;last=now;
  for(const step of [()=>enhanceLocal(),pulse,()=>updateDriver(dt),()=>updateRemote(dt)]){try{step();}catch(e){S.lastError=String(e&&e.stack||e).slice(0,500);if(!tick.warned){tick.warned=true;console.warn('Third-person upgrade error',e);}}}
}
if(typeof syncDynamic==='function'){const base=syncDynamic;syncDynamic=function(){const r=base.apply(this,arguments);tick();return r;};}
window.level29ThirdPersonPlus={get driver(){return S.driver;},get remoteCount(){return S.remote.size;},get lastError(){return S.lastError;},get ticks(){return S.ticks|0;},seatFor,eligibleCar};
})();

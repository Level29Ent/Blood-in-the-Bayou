'use strict';
(function(){
// Bounded, non-solid detail on existing grass near the opening route only.
function plan(c,points,blocked){
 const out=[],seen=new Set(),anchors=Object.values(points||{}).filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)).slice(0,18);
 const features=(c.features||[]).filter(f=>Number.isFinite(f.w)&&Number.isFinite(f.h));
 for(const p of anchors)for(let i=0;i<32&&out.length<160;i++){
  const angle=i*2.399963,r=38+(i%7)*18,x=Math.round((p.x+Math.cos(angle)*r)/12)*12,y=Math.round((p.y+Math.sin(angle)*r)/12)*12,key=x+','+y;
  if(seen.has(key))continue;seen.add(key);
  if((c.buildings||[]).concat(features).some(b=>x>b.x-16&&x<b.x+b.w+16&&y>b.y-16&&y<b.y+b.h+16))continue;
  const samples=[[0,0],[-7,-7],[7,-7],[-7,7],[7,7]];
  if(samples.some(([dx,dy])=>c.get(Math.floor((x+dx)/32),Math.floor((y+dy)/32))!==0||blocked(x+dx,y+dy,5)))continue;
  const heights=samples.map(([dx,dy])=>c.heightAt(x+dx,y+dy));
  if(!heights.every(Number.isFinite)||Math.max(...heights)-Math.min(...heights)>.8)continue;
  out.push({x,y,z:heights[0],phase:i,kind:i%3?'grass':'soil'});
 }
 return out;
}
function build(T,items){
 const root=new T.Group();root.name='Opening route · grass islands and leaf litter';root.userData.noBatch=true;
 const dummy=new T.Object3D(),mats=[new T.MeshStandardMaterial({color:'#687451',roughness:1}),new T.MeshStandardMaterial({color:'#75694f',roughness:1})];
 const geo=[new T.ConeGeometry(1,1,3),new T.CircleGeometry(1,8)];
 for(let kind=0;kind<2;kind++){
  const list=items.filter(p=>p.kind===(kind?'soil':'grass')),count=list.length*(kind?1:3);if(!count)continue;
  const mesh=new T.InstancedMesh(geo[kind],mats[kind],count);let n=0;
  for(const p of list)for(let j=0;j<(kind?1:3);j++){
   dummy.position.set(p.x+(kind?0:Math.cos(j*2.1)*2),p.z+(kind?.11:.7),p.y+(kind?0:Math.sin(j*2.1)*2));
   dummy.rotation.set(kind?-Math.PI/2:0,kind?0:p.phase*.7+j,kind?p.phase*.7:0);dummy.scale.set(kind?5:1,kind?3:1.4+(p.phase%3)*.3,kind?1:1);dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix);
  }
  mesh.receiveShadow=true;mesh.castShadow=false;mesh.frustumCulled=true;mesh.userData.noBatch=true;root.add(mesh);
 }
 // Release resources that did not acquire a mesh too.
 root.userData.release=()=>{for(const g of geo)g.dispose();for(const m of mats)m.dispose();};return root;
}
function idlePose(activity,phase,waiting){
 if(!waiting)return {breath:0,head:0,gesture:0};
 return {breath:Math.sin(phase*1.3)*.08,head:Math.sin(phase*.45)*.04,gesture:activity==='talk'?.18+Math.sin(phase*2)*.1:activity==='shop'?.08:0};
}
function soundCue(hour,nearWater,index){
 if(nearWater)return {frequency:180+index%3*35,to:110,duration:.65,volume:.009,type:'water'};
 return hour>=18||hour<6?{frequency:2300+index%3*180,to:2600,duration:.12,volume:.006,type:'insects'}:{frequency:1100+index%4*140,to:1700,duration:.16,volume:.008,type:'birds'};
}
function ambientPlayer(ctx,bus){
 const live=new Set();return {play(cue){if(live.size>=2||ctx.state!=='running')return;const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime;osc.type='sine';osc.frequency.setValueAtTime(cue.frequency,at);osc.frequency.exponentialRampToValueAtTime(cue.to,at+cue.duration);gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(cue.volume,at+.03);gain.gain.exponentialRampToValueAtTime(.0001,at+cue.duration);osc.connect(gain);gain.connect(bus);const entry={osc,gain};live.add(entry);osc.onended=()=>{osc.disconnect();gain.disconnect();live.delete(entry);};osc.start();osc.stop(at+cue.duration+.02);},stop(){for(const {osc,gain}of live){try{osc.stop();}catch(_){}osc.disconnect();gain.disconnect();}live.clear();},get count(){return live.size;}};
}
const api={plan,build,idlePose,soundCue,ambientPlayer};if(typeof module!=='undefined')module.exports=api;if(typeof window==='undefined')return;
window.level29OpeningPolish=api;if(window.level29OpeningReview)return;
let owner=null,root=null,built=false,last=performance.now(),clock=0,next=0,index=0,audio=null,context=null;
function clear(){if(root){root.parent?.remove(root);root.userData.release();}root=null;owner=null;built=false;audio?.stop();}
const tick=update;update=function(){const result=tick.apply(this,arguments),now=performance.now(),dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;
 const prologue=window.level29Prologue;
 if(owner!==city){clear();owner=city;}
 if(!built&&city&&cityGroup&&prologue?.points){root=build(THREE,plan(city,prologue.points,(x,y,r)=>blockedCircle(x,y,r)));cityGroup.add(root);built=true;}
 if(root)root.visible=!!prologue?.active;
 const audible=state==='play'&&prologue?.active&&!player?.dead&&!document.hidden&&soundMode!==2&&!window.level29UX?.modalOpen&&!window.level29OpenWorld?.interior&&!window.level29Streamed?.active&&!window.level29Riverboat?.active;
 if(!audible){audio?.stop();next=clock+1;return result;}
 clock+=dt;
 if(typeof actx==='undefined'||!actx||typeof sfxBus==='undefined'||!sfxBus||actx.state!=='running')return result;
 if(context!==actx){audio?.stop();context=actx;audio=ambientPlayer(actx,sfxBus);}
 if(clock>=next){const p=player.car||player,water=[[-64,0],[64,0],[0,-64],[0,64]].some(([x,y])=>city.get(Math.floor((p.x+x)/32),Math.floor((p.y+y)/32))===4);audio.play(soundCue(prologue.timeHour??12,water,index++));next=clock+3+index%4;}
 return result;};
const rebuild=buildCity;buildCity=function(){clear();return rebuild.apply(this,arguments);};
addEventListener('pagehide',()=>audio?.stop());addEventListener('visibilitychange',()=>{if(document.hidden)audio?.stop();});
})();

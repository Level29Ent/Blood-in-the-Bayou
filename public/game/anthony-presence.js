'use strict';
(function(){
function motion(time,talking=false){return {breath:Math.sin(time*1.7)*.006,sway:Math.sin(time*.63)*.009,head:Math.sin(time*.47)*.055,gesture:talking?Math.max(0,Math.sin(time*2.2))*.22:Math.sin(time*.81)*.025};}
function turn(current,target,dt){const delta=Math.atan2(Math.sin(target-current),Math.cos(target-current));return current+delta*(1-Math.exp(-Math.max(0,Math.min(.05,dt))*3));}
function create(){let time=0,actor=null,model=null,rest=null;
 return {update(m,dt,{player,home,talking=false,combat=false}={}){
  if(actor!==m){actor=m;time=0;model=null;rest=null;}
  time+=Math.max(0,Math.min(.05,dt));
  const u=m.userData,look=motion(time,talking),reference=u.referenceModel;
  if(reference!==model){model=reference;rest=model?{scale:model.scale.clone(),rotation:model.rotation.clone()}:null;}
  if(combat)return; // Existing combat facing and counterattack retain ownership.
  const distance=player&&home?Math.hypot(player.x-home.x,player.y-home.y):Infinity;
  const target=distance<100&&distance>8?-Math.atan2(player.y-home.y,player.x-home.x):-Math.PI/2+Math.sin(time*.23)*.12;
  m.rotation.y=turn(m.rotation.y,target,dt);
  if(model){
   // The upload is a static mesh, not a skinned rig. Keep feet/root fixed and
   // use restrained breathing/weight shifts without editing shared vertices.
   model.scale.set(rest.scale.x*(1-look.breath*.35),rest.scale.y*(1+look.breath),rest.scale.z*(1-look.breath*.35));
   model.rotation.z=rest.rotation.z+look.sway;
   model.rotation.y=rest.rotation.y+look.head*.25;
  }else if(u.body){
   u.body.position.y=0;u.body.rotation.z=look.sway;
   if(u.head)u.head.rotation.y=look.head;
   if(u.armR){u.armR.rotation.z=-.07-look.gesture;u.armR.rotation.x=talking?-.12:0;}
   if(u.armL)u.armL.rotation.z=.04+look.gesture*.35;
   if(u.legL)u.legL.rotation.z=0;if(u.legR)u.legR.rotation.z=0;
  }
 },get seconds(){return time;}};
}
const api={motion,turn,create};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.level29AnthonyPresence=api;
})();

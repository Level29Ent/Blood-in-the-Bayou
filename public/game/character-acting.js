'use strict';
(function(){
function blink(t,phase=0){const x=((t+phase)%6.8+6.8)%6.8;return x<.12?Math.max(.12,Math.abs(x-.06)/.06):1;}
function idle(t){return {breath:Math.sin(t*1.6)*.008,head:Math.sin(t*.43)*.018};}
const api={blink,idle};if(typeof module!=='undefined')module.exports=api;if(typeof window==='undefined')return;const eyes=new WeakMap(),rest=new WeakMap();
// Only existing procedural eyelids/eyes; GLBs without face controls are not distorted.
const pose=poseFigure;poseFigure=function(m){const r=pose.apply(this,arguments),u=m?.userData,face=u?.face;
if(u?.torso&&u?.head&&face&&!u.eyes){
 let neutral=rest.get(m);if(!neutral){neutral={torso:u.torso.scale.y,head:u.head.rotation.z};rest.set(m,neutral);}
 const standing=arguments[5]==='stand',motion=idle((typeof frame==='number'?frame:0)/60+(m.position.x+m.position.z)*.01);
 if(standing&&u.body)u.body.position.y=0; // breathe through the chest, not floating feet
 u.torso.scale.y=neutral.torso*(1+(standing?motion.breath:0));u.head.rotation.z=neutral.head+(standing?motion.head:0);
}
if(!face||m.userData.eyes)return r;let list=eyes.get(face);if(!list){list=face.children.filter(o=>o.isMesh&&Math.abs(o.position.y-18.65)<.01).map(o=>({mesh:o,scale:o.scale.y}));eyes.set(face,list);}const amount=blink((typeof frame==='number'?frame:0)/60,(m.position.x*.013+m.position.z*.017)%6.8);for(const e of list)e.mesh.scale.y=e.scale*amount;return r;};
let soundUntil=0;const sound=snd;snd=function(type){const result=sound.apply(this,arguments);if(type!=='zhit'||typeof actx==='undefined'||!actx||soundMode===2||state!=='play'||performance.now()<soundUntil)return result;soundUntil=performance.now()+80;
 try{const oscillator=actx.createOscillator(),gain=actx.createGain(),t=actx.currentTime;oscillator.type='triangle';oscillator.frequency.setValueAtTime(105,t);oscillator.frequency.exponentialRampToValueAtTime(48,t+.055);gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.075);oscillator.connect(gain);gain.connect(typeof sfxBus!=='undefined'?sfxBus:master);oscillator.start(t);oscillator.stop(t+.08);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};}catch(_){}return result;};
window.level29CharacterActing=api;
})();

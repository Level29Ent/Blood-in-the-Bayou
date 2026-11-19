'use strict';
(function(){
const CYCLE_SECONDS=1200;
function clock(seconds){const hour=(8+seconds/CYCLE_SECONDS*24)%24;return {hour,night:hour<5||hour>=20,dusk:hour>=17&&hour<20||hour>=5&&hour<7};}
function palette(hour,weather){
 const t=clock((hour-8+24)%24/24*CYCLE_SECONDS),night=t.night,dusk=t.dusk;
 return {sky:night?'#141e30':dusk?'#d09875':'#9bbac9',
 haze:night?'#293748':weather==='storm'?'#586977':weather==='rain'?'#70838a':dusk?'#a68573':'#879f9f',
 hemi:night?.38:dusk?.59:.76,sun:night?.14:dusk?.91:1.08,sunColor:night?'#abc6ef':dusk?'#ffc08a':'#fff0d8',
 hemiColor:night?'#92abc9':dusk?'#bed0e2':'#d8e8f3',groundColor:night?'#303b36':'#514d3d',
 dim:{clear:1,fog:.85,rain:.7,storm:.48}[weather]||1,
 density:weather==='fog'?.0032:weather==='storm'?.0027:weather==='rain'?.0023:night?.0022:.0018,
 fog:weather==='fog'?360:weather==='storm'?560:weather==='rain'?760:night?780:1400};
}
if(typeof module!=='undefined')module.exports={clock,palette,CYCLE_SECONDS};if(typeof window==='undefined')return;
let cloudScene=null,cloudCity=null;let elapsed=0,last=performance.now();const tick=update;update=function(){const n=performance.now(),dt=Math.max(0,Math.min(1,(n-last)/1000));last=n;if(state==='play')elapsed+=dt;tick.apply(this,arguments);};
function current(){const hour=window.level29Prologue?.timeHour;return Number.isFinite(hour)?{hour,night:hour<5||hour>=20,dusk:hour>=17&&hour<20||hour>=5&&hour<7}:clock(elapsed);}
isNight=function(){return current().night;};isDusk=function(){return current().dusk;};
const cameraBase=placeCamera;placeCamera=function(){
 const yaw=cameraBase.apply(this,arguments);
 if(!scene?.fog||!scene.background?.isColor)return yaw;
 const c=current(),weather=window.level29Weather?.kind||'clear',p=palette(c.hour,weather);
 scene.background.set(p.sky);
 if(!scene.fog.isFogExp2)scene.fog=new THREE.FogExp2(p.haze,p.density);
 scene.fog.color.set(p.haze);scene.fog.density=p.density;scene.fog.near=60;scene.fog.far=p.fog;
 if(window.level29Graphics?.skyActive&&(cloudScene!==scene||cloudCity!==city)){
  cloudScene=scene;cloudCity=city;
  scene.traverse(o=>{if(o.name==='weather-cloud')o.visible=false;});
 }
 if(hemi){hemi.intensity=p.hemi*p.dim;hemi.color.set(p.hemiColor);hemi.groundColor.set(p.groundColor);}
 if(sun){
  sun.intensity=p.sun*p.dim;sun.color.set(p.sunColor);
  const a=(c.hour-6+(c.night?12:0))/24*Math.PI*2;
  sun.position.set(Math.cos(a)*300,Math.max(35,Math.sin(a)*300),100).normalize().multiplyScalar(900).add(sun.target.position);
 }
 return yaw;
};
window.level29TimeOfDay={get hour(){return current().hour;},get seconds(){return elapsed;},setHour(hour){if(Number.isFinite(hour))elapsed=((hour-8+24)%24)/24*CYCLE_SECONDS;},clock};
})();

'use strict';
(function(){
function mood({night=false,heat=0,enemies=0,clubDistance=Infinity,swamp=false}={}){return {crickets:0,siren:heat>=2?.025:0,bass:Math.max(0,1-clubDistance/220)*.035,intensity:Math.max(0,Math.min(1,heat/5+enemies*.07))};}
const api={mood};if(typeof module!=='undefined')module.exports=api;if(typeof window==='undefined')return;
let terrainMap=null,forCity=null,route=null,routeKey='',nextRoute=0,clock=0,channels=null,context=null,last=performance.now(),bustHold=0,lastBust=-Infinity,intensity=0;
// Navigation is primary HUD, independent of optional arcade/secondary trackers.
const mapEnabled=()=>!window.level29UX?.minimal&&!window.level29Riverboat?.active&&!window.level29OpenWorld?.fish;
const mapActive=()=>mapEnabled()&&(window.level29HudState?window.level29HudState.playable({state,player,map:typeof showMap!=='undefined'&&showMap,modal:!!window.level29UX?.modalOpen,hidden:document.hidden,ad:!!window.bayouAdActive}):!!player&&!player.dead&&state==='play'&&!(typeof showMap!=='undefined'&&showMap)&&!window.level29UX?.modalOpen&&!window.bayouAdActive)&&!window.level29NolaActivities?.match;
const mini=document.createElement('canvas');mini.width=180;mini.height=180;mini.id='nolaRouteMap';mini.style.cssText='display:none;position:fixed;left:max(12px,env(safe-area-inset-left));top:calc(var(--hud-mission-bottom,128px) + 12px);width:145px;height:145px;background:#183239dd;border:1px solid #aa9b69;z-index:30;touch-action:manipulation';mini.setAttribute('role','button');mini.setAttribute('aria-label','Open interactive city map and set a GPS route');mini.tabIndex=0;function openHudMap(){
 if(!mapActive())return;
 if(typeof mouse!=='undefined')mouse.down=false;
 if(typeof releaseTouchGesture==='function')releaseTouchGesture();
 window.level29Bindings?.release?.();
 level29Nola.openMap();
}
mini.onclick=e=>{e.stopPropagation();openHudMap();};mini.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();openHudMap();}};
for(const type of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend'])mini.addEventListener(type,e=>e.stopPropagation());document.body.appendChild(mini);
const hint=document.createElement('div');hint.style.cssText='display:none;position:fixed;left:12px;top:190px;z-index:24;color:#e9d7b3;background:#152c31e0;padding:6px;font:11px monospace;max-width:290px;pointer-events:none';document.body.appendChild(hint);
function clear(){terrainMap=null;route=null;routeKey='';forCity=city;}
// The generated city's terrain is static. Rasterize one pixel per tile once,
// then scroll that small image instead of issuing 2,209 tile draws every frame.
function mapTerrain(){
 if(terrainMap)return terrainMap;
 const layer=document.createElement('canvas');layer.width=city.width;layer.height=city.height;
 const ctx=layer.getContext('2d');if(!ctx)return null;
 for(let y=0;y<city.height;y++)for(let x=0;x<city.width;x++){
  const tile=city.get(x,y);
  ctx.fillStyle=[1,9].includes(tile)?'#6c7c7b':tile===4?'#235870':'#294c3d';
  ctx.fillRect(x,y,1,1);
 }
 terrainMap=layer;return layer;
}
function pathTo(p){if(!p)return null;return level29NolaActivityCore.route(city,player.car||player,p,[1,2,9],(x,y)=>!blockedCircle(x,y,5)&&Math.abs(city.heightAt(x,y))<5);}
// Do not synthesize crickets as a never-ending 3.1kHz pure tone: it sounds
// like tinnitus. Keep only contextual low bass and wanted-level siren ambience.
function stopAudio(){
 for(const ch of channels||[]){try{ch.g.gain.cancelScheduledValues?.(context.currentTime);ch.g.gain.value=0;ch.o.stop();}catch(_){}ch.o.disconnect?.();ch.g.disconnect?.();}
 channels=null;context=null;
}
function audio(){
 if(typeof actx==='undefined'||!actx||typeof sfxBus==='undefined'||!sfxBus||actx.state!=='running')return;
 if(context===actx)return;
 stopAudio();context=actx;channels=[];
 for(const frequency of [430,65]){
  const o=actx.createOscillator(),g=actx.createGain();o.type='sine';o.frequency.value=frequency;g.gain.value=0;o.connect(g);g.connect(sfxBus);o.start();channels.push({o,g});
 }
}
const music=updateMusic;updateMusic=function(){
 music.apply(this,arguments);
 const quiet=state!=='play'||!player||player.dead||window.bayouAdActive||document.hidden||soundMode===2||typeof actx==='undefined'||!actx||actx.state!=='running';
 if(quiet){stopAudio();if(typeof mus!=='undefined')mus.tempo=1;return;}
 audio();if(!channels)return;
 const club=city?.venues?.filter(v=>v.id==='nightclub')||[],p=player.car||player;
 const m=mood({heat,enemies:zombies.filter(z=>z.alive&&Math.hypot(z.x-p.x,z.y-p.y)<140).length,clubDistance:Math.min(Infinity,...club.map(v=>Math.hypot(v.doorX-p.x,v.doorY-p.y)))}),now=actx.currentTime;
 [m.siren,m.bass*(.3+.7*Math.max(0,Math.sin(clock*7)))].forEach((v,i)=>channels[i].g.gain.setTargetAtTime(v,now,.45));
 channels[0].o.frequency.setTargetAtTime(430+Math.sin(clock*2)*140,now,.15);
 if(typeof mus!=='undefined'){intensity+=(m.intensity-intensity)*.04;mus.tempo=1+intensity*.12;}
};
addEventListener('pagehide',stopAudio);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudio();});
// Tab is navigation while playing; normal Tab focus traversal remains untouched inside menus.
addEventListener('keydown',e=>{if(e.key==='Tab'&&state==='play'&&!e.repeat&&!e.target?.closest?.('input,textarea,select,button')&&!mpRole){e.preventDefault();e.stopImmediatePropagation();level29Nola.openMap();}},true);
const draw=render;render=function(){
 const active=mapActive();
 document.documentElement?.style.setProperty('--hud-navigation-height',active?'var(--hud-map-space,159px)':'0px');
 draw.apply(this,arguments);
 mini.style.display='none';hint.style.display=bustHold>0&&state==='play'?'block':'none';
 if(!active)return;
 if(forCity!==city)clear();
 const target=window.level29NolaActivities?.driver?.destination||level29Nola.waypoint||missionTarget();
 const key=target?Math.floor(target.x/32)+','+Math.floor(target.y/32):'none';
 if(routeKey!==key||clock>=nextRoute){routeKey=key;nextRoute=clock+5;route=target?pathTo(target):null;}
 const ctx=mini.getContext('2d');if(!ctx)return;
 mini.style.display='block';ctx.clearRect(0,0,180,180);
 const p=player.car||player,scale=.14;
 ctx.fillStyle='#183239';ctx.fillRect(0,0,180,180);
 const terrain=mapTerrain();
 if(terrain){
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(terrain,90-p.x*scale,90-p.y*scale,city.width*32*scale,city.height*32*scale);
 }
 ctx.strokeStyle='#f1cb70';ctx.lineWidth=2;
 if(route?.length){
  ctx.beginPath();
  for(let i=0;i<route.length;i++){const q=route[i];ctx[i?'lineTo':'moveTo'](90+(q.x-p.x)*scale,90+(q.y-p.y)*scale);}
  ctx.stroke();
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i];
   // Reject distant segments before terrain/camera calculations, not after.
   if(Math.hypot(a.x-p.x,a.y-p.y)>=250)continue;
   const aa=project(a.x,a.y,terrainHeight(a.x,a.y)+.5),bb=project(b.x,b.y,terrainHeight(b.x,b.y)+.5);
   if(aa&&bb){cx.save();cx.strokeStyle='#e8c76b';cx.lineWidth=2;cx.beginPath();cx.moveTo(aa.x,aa.y);cx.lineTo(bb.x,bb.y);cx.stroke();cx.restore();}
  }
 }
 for(const s of level29Nola.sites){const x=90+(s.x-p.x)*scale,y=90+(s.y-p.y)*scale;if(x<3||y<3||x>177||y>177)continue;ctx.fillStyle=s.color;ctx.fillRect(x-2,y-2,4,4);}
 // North stays fixed; the arrow shows the current walking/driving heading.
 const yaw=player.car?player.car.a:(typeof view!=='undefined'?view.yaw:player.aim),angle=Number.isFinite(yaw)?yaw:0,co=Math.cos(angle),si=Math.sin(angle);
 ctx.fillStyle='#fff';ctx.strokeStyle='#10212b';ctx.lineWidth=2;ctx.beginPath();
 ctx.moveTo(90+co*9,90+si*9);ctx.lineTo(90-co*5-si*5,90-si*5+co*5);ctx.lineTo(90-co*2,90-si*2);ctx.lineTo(90-co*5+si*5,90-si*5-co*5);ctx.lineTo(90+co*9,90+si*9);ctx.fill();ctx.stroke();
 // Opaque label bands stay readable over roads, sites and the GPS line.
 ctx.fillStyle='#10212b';ctx.fillRect(0,0,25,23);ctx.fillRect(0,155,180,25);
 ctx.fillStyle='#f2db9d';ctx.font='bold 16px sans-serif';ctx.fillText('N',7,18);
 ctx.font='bold 13px sans-serif';ctx.fillText(route?'GPS · TAP TO OPEN':target?'NO ROAD ROUTE':'MAP · TAP TO OPEN',6,172);
};
const tick=update;update=function(){tick.apply(this,arguments);const now=performance.now(),dt=Math.max(0,Math.min(.1,(now-last)/1000));last=now;if(state!=='play'||!player||player.dead)return;clock+=dt;if(level29Nola.waypoint&&Math.hypot(player.x-level29Nola.waypoint.x,player.y-level29Nola.waypoint.y)<25)level29Nola.setWaypoint(null);if(!mpRole&&heat>=4&&!player.car&&!window.level29Prologue?.active&&!window.level29NolaActivities?.active&&!level29Nola.active&&clock-lastBust>60){const police=city.venues.find(v=>v.id==='police'&&insideVenue(v,player));if(police){bustHold+=dt;hint.style.display='block';hint.textContent='SURRENDER · REMAIN IN STATION '+Math.max(0,3-Math.ceil(bustHold))+'s · LOSE 10% POCKET CASH, BANK SAFE';if(bustHold>=3){const fine=Math.floor(cash*.1);cash-=fine;heat=0;lastBust=clock;bustHold=0;window.level29Save?.save();toast('BUSTED · SURRENDER FINE $'+fine+' · BANK / LOCKERS PROTECTED');}}else bustHold=0;}else bustHold=0;
 // Respectful intimidation is non-lethal: civilian bystanders give the tattooed player space at high heat.
 if(level29Nola.data.tattoo&&heat>=2)for(const s of survivors)if(!s.dead&&!s.following&&!s.storyOperation&&Math.hypot(s.x-player.x,s.y-player.y)<55){const d=Math.max(1,Math.hypot(s.x-player.x,s.y-player.y)),x=s.x+(s.x-player.x)/d*dt*12,y=s.y+(s.y-player.y)/d*dt*12;if(!blockedCircle(x,y,7)){s.x=x;s.y=y;}}};
window.level29NolaNavigation={...api,pathTo,get ownsMap(){return mapActive();},get route(){return route;}};
})();

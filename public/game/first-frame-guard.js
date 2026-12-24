'use strict';
(function(){
let starting=false,queued=false,frames=0,drewWorld=false;
let releaseTimer=null,watchdog=null,stage='',failed=false;
const labels={
 'world-renderer-start':'INITIALIZING WEBGL',
 'world-generation-start':'GENERATING CITY STREETS AND ROUTES',
 'ground-paint-start':'PAINTING THE CITY MAP',
 'world-build-start':'BUILDING THE PLAYABLE CITY',
 'world-build-ready':'DRAWING THE FIRST PLAYABLE FRAME',
};
const loading=document.createElement('div');
loading.id='firstFrameStatus';
loading.setAttribute('role','status');
loading.setAttribute('aria-live','polite');
loading.style.cssText='display:none;position:fixed;inset:0;background:#0a151bef;color:#eedba9;z-index:12000;padding:20vh 8vw;box-sizing:border-box;font:18px monospace;white-space:pre-wrap';
document.body.appendChild(loading);
function phase(kind){
 if(!starting||!labels[kind])return;
 stage=kind;
 loading.textContent=labels[kind]+'…\nYour saved graphics preset will apply after the city opens.';
}
function releaseGraphics(){
 clearTimeout(releaseTimer);releaseTimer=null;
 window.level29Graphics?.setStarting?.(false);
}
function fail(error){
 clearTimeout(watchdog);watchdog=null;
 starting=false;failed=true;drewWorld=false;releaseGraphics();
 const message=String(error?.message||error);
 window.level29SessionRecovery?.record('first-frame-failed',message);
 mouse.down=false;if(!mpRole)state='pause';
 document.exitPointerLock?.();
 if(window.level29Failure){loading.style.display='none';window.level29Failure.show(message);return;}
 loading.textContent='THE CITY COULD NOT DRAW ITS FIRST FRAME\n'+message.slice(0,250)+'\nSaved progress has not been cleared.\n';
 const retry=document.createElement('button');retry.type='button';retry.textContent='Reload to retry';
 retry.onclick=()=>location.reload();loading.appendChild(retry);
 loading.style.display='block';
 window.level29StartupDiagnostics?.report(message);
}
const begin=startGame;
startGame=function(){
 if(starting)return;
 clearTimeout(releaseTimer);starting=true;failed=false;drewWorld=false;frames=0;
 window.level29Graphics?.setStarting?.(true);
 window.level29SessionRecovery?.record('world-start','Generating playable city; no title city');
 loading.style.display='block';phase('world-renderer-start');
 try{
  if(typeof renderer!=='undefined'&&!renderer&&typeof initGL==='function'){
   window.level29SessionRecovery?.record('world-renderer-start','Initializing renderer on game entry');
   initGL();
   window.level29SessionRecovery?.record('world-renderer-ready','WebGL initialized');
  }
  const result=begin.apply(this,arguments);
  if(stage!=='world-build-ready')phase('world-build-start');
  watchdog=setTimeout(()=>{
   if(starting)fail(Error('No playable frame was presented ('+(labels[stage]||'startup')+').'));
  },60000);
  return result;
 }catch(e){fail(e);throw e;}
};
function worldDrawn(){if(starting)drewWorld=true;}
const renderBase=render;
render=function(){
 try{
  drewWorld=false;
  const result=renderBase.apply(this,arguments);
  if(starting&&renderer&&['play','pause'].includes(state)){
   if(renderer.getContext().isContextLost())throw Error('WebGL graphics device is unavailable');
   if(drewWorld){
    frames=1;starting=false;
    clearTimeout(watchdog);watchdog=null;
    loading.style.display='none';
    window.level29SessionRecovery?.record('first-frame-ready','First playable world and HUD draw completed');
    // A bounded grace period lets the first frame reach the display and gives
    // input a chance to run before shadow maps and cinematic targets warm up.
    releaseTimer=setTimeout(releaseGraphics,1250);
   }
  }
  return result;
 }catch(e){if(starting)fail(e);throw e;}
};
function queue(callback,button){
 if(queued||starting)return false;
 queued=true;failed=false;const previous=button?.textContent;
 if(button){button.disabled=true;button.textContent='PREPARING CITY…';}
 loading.textContent='PREPARING THE UPGRADED CITY…';loading.style.display='block';
 requestAnimationFrame(()=>setTimeout(()=>{
  let succeeded=false;
  try{callback();succeeded=true;}catch(e){if(!failed)fail(e);}
  finally{
   queued=false;if(succeeded&&!starting)loading.style.display='none';
   if(button){button.disabled=false;button.textContent=previous;}
  }
 },100));
 return true;
}
const resume=document.getElementById('resume');
if(resume?.onclick){const continueSaved=resume.onclick;resume.onclick=function(event){queue(()=>continueSaved.call(this,event),this);};}
window.level29FirstFrame={queue,phase,worldDrawn,get starting(){return starting;},get frames(){return frames;},get queued(){return queued;}};
})();

'use strict';
// Official IFrame API. Loaded on explicit Play only, never on menu/world startup.
(function(){
const IDS=new Set(['dyg3Wbx4iSc','vAZoEoBmff0','jy8lyAr8620']);
function errorMessage(code){return ({100:'This video is private or unavailable.',101:'The video owner has disabled embedded playback.',150:'The video owner has disabled embedded playback.',153:'YouTube could not identify this page. Open the video on YouTube or check the site referrer policy.',5:'Your browser could not play this video.'})[code]||'YouTube could not load this video. Check your connection or content blocker.';}
function createAPI(w,doc){let pending=null;return function load(){
 if(w.YT?.Player)return Promise.resolve(w.YT);
 if(pending)return pending;
 pending=new Promise((resolve,reject)=>{
  const previous=w.onYouTubeIframeAPIReady,script=doc.createElement('script');let settled=false;
  const timer=w.setTimeout(()=>finish(Error('YouTube took too long to load.')),15000);
  function finish(error){if(settled)return;settled=true;w.clearTimeout(timer);w.onYouTubeIframeAPIReady=previous;if(error){script.remove();pending=null;reject(error);}else resolve(w.YT);}
  w.onYouTubeIframeAPIReady=()=>{try{previous?.();}finally{if(w.YT?.Player)finish();else finish(Error('YouTube player unavailable.'));}};
  script.src='https://www.youtube.com/iframe_api';script.async=true;script.referrerPolicy='strict-origin-when-cross-origin';script.onerror=()=>finish(Error('YouTube was blocked or could not load.'));doc.head.appendChild(script);
 });return pending;
};}
function createPlayer({window:w,document:doc,load}){return function start({mount,id,title,onEnd,onError,onStatus}){
 if(!IDS.has(id))throw Error('Unknown story video');
 let player=null,disposed=false,ended=false,readyTimer=null;
 function clearReadyTimer(){if(readyTimer!==null){w.clearTimeout(readyTimer);readyTimer=null;}}
 mount.replaceChildren();const frame=doc.createElement('iframe');
 const params=new URLSearchParams({autoplay:'0',playsinline:'1',enablejsapi:'1',rel:'0',origin:w.location.origin});
 frame.src='https://www.youtube-nocookie.com/embed/'+id+'?'+params;
 frame.title=title||'Blood in the Bayou story video';frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';mount.appendChild(frame);
 const handle={dispose(){if(disposed)return;disposed=true;clearReadyTimer();try{player?.destroy();}catch(_){/* A detached provider frame must not prevent restoring the game. */}finally{frame.remove();}}};
 function fail(message){if(disposed)return;handle.dispose();onError?.(message);}
 load().then(YT=>{if(disposed)return;try{
  readyTimer=w.setTimeout(()=>fail('YouTube player took too long to become ready.'),15000);
  player=new YT.Player(frame,{events:{
   onReady:e=>{if(disposed)return;clearReadyTimer();onStatus?.('Ready. Tap Play in the video if playback does not start.');e.target.playVideo();},
   onStateChange:e=>{if(disposed)return;if(e.data===1)clearReadyTimer();if(e.data===0&&!ended){ended=true;onEnd?.();}else if(e.data===1)onStatus?.('Playing story video.');},
   onAutoplayBlocked:()=>{if(!disposed){clearReadyTimer();onStatus?.('Tap Play inside the video to start with sound.');}},
   onError:e=>fail(errorMessage(e.data))
  }});
 }catch(error){fail(error.message);}},error=>fail(error.message));
 return handle;
};}
const api={IDS,errorMessage,createAPI,createPlayer};if(typeof module!=='undefined')module.exports=api;
if(typeof window==='undefined')return;
window.level29YouTubeScenes={start:createPlayer({window,document,load:createAPI(window,document)})};
})();

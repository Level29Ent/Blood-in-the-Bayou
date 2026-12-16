'use strict';
(function(){
function sampler(){
 let n=0,total=0,cpu=0,max=0,slow=0;const bins=new Uint32Array(10001);
 return {
  add(delta,renderMs,targetMs=1000/60){
   if(!Number.isFinite(delta)||delta<=0||delta>10000)return;
   n++;total+=delta;cpu+=Math.max(0,renderMs);max=Math.max(max,delta);
   if(delta>targetMs*1.5)slow++;
   bins[Math.ceil(delta)]++;
  },
  take(){
   let count=0,p95=0;
   for(let i=0;n&&i<bins.length;i++){count+=bins[i];if(count>=Math.ceil(n*.95)){p95=i;break;}}
   const r={frames:n,fps:total?Math.round(1000*n/total):0,frameMs:n?+(total/n).toFixed(1):0,renderCpuMs:n?+(cpu/n).toFixed(1):0,worstFrameMs:+max.toFixed(1),p95FrameMs:p95,slowFrames:slow};
   n=total=cpu=max=slow=0;bins.fill(0);return r;
  }
 };
}
if(typeof module!=='undefined')module.exports={sampler};if(typeof window==='undefined')return;
const history=[];
const sample=sampler();let previous=0,reported=0,latest=null,context='',contextKey='',panel=null;
function positionPanel(){
 if(!panel)return;
 const settings=state==='menu'?document.getElementById?.('main-view-3'):null,target=settings||document.body;
 if(target&&panel.parentElement!==target)target.appendChild(panel);
 panel.style.position=settings?'static':'fixed';panel.style.top='auto';panel.style.bottom='12px';
 panel.className=settings?'performance-inline':'';
}
function setVisible(on){
 if(!panel&&on){panel=document.createElement('pre');panel.id='performanceAudit';panel.style.cssText='position:fixed;left:8px;top:160px;z-index:80;pointer-events:none;background:#08141be0;color:#e4dcad;font:11px monospace;padding:8px;max-width:280px;white-space:pre-wrap';document.body.appendChild(panel);}
 if(panel){positionPanel();panel.hidden=!on;panel.textContent=latest?JSON.stringify(latest,null,2):'Measuring active gameplay · results every 10 seconds';}
}
setVisible(new URLSearchParams(location.search).get('performance')==='1');
function activity(){return (typeof player!=='undefined'&&player?.car?'driving':typeof player!=='undefined'&&Math.hypot(player?.vx||0,player?.vy||0)>.25?'walking':'standing')+' / '+(window.level29OpenWorld?.interior||window.level29Streamed?.active||window.level29Riverboat?.active?'interior':'outdoors')+' / '+(typeof lightMode!=='undefined'?lightMode:'unknown');}
const draw=render;
render=function(){
 positionPanel();const t=performance.now();
 try{return draw.apply(this,arguments);}finally{
  const end=performance.now();
  if(state!=='play'||document.hidden||window.bayouAdActive||window.level29UX?.modalOpen||window.level29FirstFrame?.starting){if(previous)sample.take();previous=reported=0;}
  else{
   const nextContext=activity(),key=nextContext+' / '+window.level29Graphics?.quality+' / '+window.level29RuntimePolicy?.budget.fps;
   if(key!==contextKey){context=nextContext;contextKey=key;previous=reported=0;sample.take();}
   if(previous)sample.add(end-previous,end-t,1000/(window.level29RuntimePolicy?.budget.fps||60));
   if(!reported)reported=end;
   previous=end;
   if(end-reported>=10000){
    reported=end;const measured=sample.take();
    if(measured.frames){
     latest={...measured,activity:context,quality:window.level29Graphics?.quality||'low',textures:renderer?.info?.memory?.textures||0,geometries:renderer?.info?.memory?.geometries||0,pixelRatio:renderer?.getPixelRatio?.(),drawCalls:renderer?.info?.render?.calls||0,profile:'playability-audit-3',staticChunks:window.level29MobileChunks?.stats.chunks||0,chunkedBatches:window.level29MobileChunks?.stats.sources||0,hiddenIslands:window.level29MobileVisibility?.hidden||0,distantZombies:window.level29MobileHordeSelection?.size||0};
     history.push(latest);if(history.length>30)history.shift();
     window.level29SessionRecovery?.record('performance',JSON.stringify(latest));
     if(panel&&!panel.hidden)panel.textContent=JSON.stringify(latest,null,2);
    }
   }
  }
 }
};
function report(){return {version:1,viewport:{width:typeof innerWidth==='number'?innerWidth:null,height:typeof innerHeight==='number'?innerHeight:null},samples:history.map(s=>({...s})),buildingIssues:window.level29ImportedAssets?.audit?.()||[]};}
function download(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'})),link=document.createElement('a');
 link.href=url;link.download='blood-in-the-bayou-performance.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
window.level29PerformanceAudit={setVisible,report,download,get visible(){return !!panel&&!panel.hidden;},get latest(){return latest;}};
})();

'use strict';
(function(){
let modal=null,detail=null;
function show(error){
 if(!modal){
  modal=document.createElement('section');modal.id='gameFailure';modal.setAttribute('role','alertdialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Game cannot continue');
  modal.style.cssText='position:fixed;inset:0;z-index:200000;background:#08131c;color:#f2e5c3;display:grid;align-content:center;padding:clamp(20px,6vw,80px);box-sizing:border-box;overflow:auto;font:16px/1.6 system-ui';
  const title=document.createElement('h2');title.textContent='Unable to run Blood in the Bayou';modal.appendChild(title);
  const tip=document.createElement('p');tip.textContent='Your saved progress has not been cleared. Enable hardware acceleration in your browser, close other graphics-heavy tabs, then reload. Try another WebGL-capable browser if the problem continues.';modal.appendChild(tip);
  detail=document.createElement('pre');detail.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:25vh;overflow:auto';modal.appendChild(detail);
  const reload=document.createElement('button');reload.type='button';reload.textContent='Reload';reload.style.cssText='min-height:48px;padding:12px 24px;background:#d1b45f;color:#142027;border:0;font:700 16px system-ui';reload.onclick=()=>location.reload();modal.appendChild(reload);
  document.body.appendChild(modal);reload.focus?.();
  for(const e of ['click','pointerdown','pointerup','touchstart','touchend','wheel','keydown','keyup'])modal.addEventListener(e,e=>e.stopPropagation());
 }
 detail.textContent=String(error?.message||error).slice(0,700);modal.hidden=false;
 for(const id of ['startupError','firstFrameStatus','runtimeCrashNotice']){const node=document.getElementById(id);if(node)node.style.display='none';}
 window.level29Bindings?.release?.();if(typeof releaseTouchGesture==='function')releaseTouchGesture();if(typeof mouse!=='undefined')mouse.down=false;
 try{if(typeof state!=='undefined'&&typeof mpRole!=='undefined'&&!mpRole)state='pause';}catch(_){}
}
window.level29Failure={show};
})();

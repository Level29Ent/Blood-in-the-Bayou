'use strict';
(function(){
const names={low:'Performance',medium:'Balanced',high:'Cinematic High'};
function describe(graphics={},policy={},ratio){
 const q=graphics.quality||'low',preferred=graphics.preferred||q;
 const fallback=q!==preferred?(graphics.adaptive?' · AUTOMATIC REDUCTION':' · DEVICE / STARTUP LIMIT'):'';
 return 'ACTIVE: '+(names[q]||q)+fallback+' · SAVED: '+(names[preferred]||preferred)+
  (policy.fps?' · TARGET '+policy.fps+' FPS':'')+
  (Number.isFinite(ratio)?' · RESOLUTION '+Math.round(ratio*100)+'%':'');
}
if(typeof module!=='undefined')module.exports={names,describe};
if(typeof window!=='undefined')window.level29GraphicsStatus={names,describe};
})();

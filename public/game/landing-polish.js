'use strict';
(function(){
function chapters(districts,per=30,total=districts.length*per){return districts.map((d,i)=>({name:d.name,first:i*per+1,last:Math.min(total,(i+1)*per)})).filter(c=>c.first<=total);}
const api={chapters};if(typeof module!=='undefined')module.exports=api;if(typeof window==='undefined')return;
const play=document.getElementById('main-view-0'),controls=document.getElementById('landingControls');
if(play&&controls)play.appendChild(controls);
// Keep the always-visible core hint truthful after controls are rebound.
const hint=document.querySelector('#menu .keys');function refresh(){if(!hint)return;const label=a=>window.level29Bindings?.label(a)||({forward:'W',back:'S',left:'A',right:'D',interact:'E',vehicle:'G'}[a]||a);hint.textContent=[['forward','back','left','right'].map(label).join('/')+' move','Mouse / right-side drag aim','Click / FIRE shoot',label('interact')+' / USE interact'].join(' · ');const body=document.getElementById('landingControlsBody');if(body){const note=document.getElementById('liveControlBindings')||document.createElement('p');note.id='liveControlBindings';note.textContent='Current bindings: use '+label('interact')+' · vehicle '+label('vehicle')+' · movement '+['forward','back','left','right'].map(label).join('/');if(!note.parentNode)body.appendChild(note);}}
controls?.addEventListener('toggle',refresh);refresh();window.level29Landing={...api,refresh};
})();

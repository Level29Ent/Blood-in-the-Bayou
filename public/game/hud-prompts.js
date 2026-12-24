'use strict';
(function(){
// One layout owner for the independently rendered nearby Natchez hints.
// Keep real action buttons (and their listeners) rather than cloning them.
function select(rows,storyAction){
 const nearby=storyAction?null:rows.get('downtown')||rows.get('boat');
 return [nearby].filter(Boolean);
}
if(typeof module!=='undefined')module.exports={select};
if(typeof window==='undefined')return;
const dock=document.createElement('div');dock.id='hudPromptStack';
dock.setAttribute('role','group');dock.setAttribute('aria-label','Nearby actions');
document.body.appendChild(dock);
for(const type of ['pointerdown','pointerup','mousedown','mouseup','click','touchstart','touchend','wheel'])dock.addEventListener(type,e=>e.stopPropagation());
for(const id of ['prologueAction','riverboatControls']){const el=document.getElementById(id);if(el)dock.appendChild(el);}
const nearby=document.createElement('div');
nearby.className='hud-prompt-row';nearby.hidden=true;dock.appendChild(nearby);
// A mobile tutorial is another prompt row, not a fixed card over the joystick.
const tutorial=document.getElementById('interactionTutorial');
if(tutorial){
 const parent=tutorial.parentElement,media=window.matchMedia?.('(max-width:760px),(pointer:coarse)');
 const relocate=()=>{const target=media?.matches?dock:parent;if(target&&tutorial.parentElement!==target)target.appendChild(tutorial);};
 relocate();media?.addEventListener?.('change',relocate);
}
const rows=new Map();
window.level29HudPrompts={set(id,text){if(text)rows.set(id,{id,text});}};
const draw=render;
render=function(){
 rows.clear();const result=draw.apply(this,arguments);
 dock.hidden=window.level29HudState?!window.level29HudState.playable({state,player,map:!!showMap,modal:!!window.level29UX?.modalOpen,hidden:document.hidden,ad:!!window.bayouAdActive}):state!=='play'||!!showMap||!!player?.dead||!!window.level29UX?.modalOpen;
 const action=document.getElementById('prologueAction');
 const storyAction=!!action&&!action.hidden&&getComputedStyle(action).display!=='none';
 const row=select(rows,storyAction)[0];
 nearby.hidden=!row;if(row&&nearby.textContent!==row.text)nearby.textContent=row.text;
 return result;
};
})();

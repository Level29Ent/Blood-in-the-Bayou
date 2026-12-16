'use strict';
(function(){
function playable({state,player,hidden=false,map=false,modal=false,ad=false}={}){
 return state==='play'&&!!player&&!player.dead&&!hidden&&!map&&!modal&&!ad;
}
const api={playable};if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')window.level29HudState=api;
})();

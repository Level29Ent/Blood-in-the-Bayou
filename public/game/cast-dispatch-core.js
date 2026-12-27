'use strict';
(function(){
const CAST=[
 ['sam','Sam Butcher','dispatch','hostile'],['ahmad','Ahmad Ervins','crew','survivor'],['ronnie','Ronniebaby','dispatch','survivor'],
 ['jojo','Chief Jojo','crew','trader'],['alex','Alex','dispatch','trader'],['dayshawn','Dayshawn','dispatch','survivor'],['felicia','Felicia','crew','trader'],['sheldon','Sheldon','crew','trader'],['damion','Damion','dispatch','survivor'],['bonnie','Colette Fontenot','dispatch','trader'],['anthony','Anthony','crew','survivor']
].map(([id,name,reward,post],i)=>({id,name,reward,post,lead:['Check a discarded campaign notice','Verify an evacuation route','Scout a quiet supply approach','Inspect a food-delivery checkpoint','Check a lost equipment marker','Inspect a neighborhood relief drop','Verify a clean-water stop','Check a clothing supply pickup','Find a missing broadcast notice','Inspect a stalled delivery route','Verify a neighborhood reunion point'][i]}));
function fresh(){return {v:1,arcs:{},active:null,radio:false};}
function restore(raw){const s=fresh();if(raw?.v!==1)return s;for(const c of CAST){const n=raw.arcs?.[c.id];if(Number.isInteger(n)&&n>=0&&n<=3)s.arcs[c.id]=n;}s.active=CAST.some(c=>c.id===raw.active)&&s.arcs[raw.active]>0&&s.arcs[raw.active]<3?raw.active:null;s.radio=raw.radio===true;return s;}
function accept(s,id,available){if(!available||s.active||!CAST.some(c=>c.id===id)||(s.arcs[id]||0)>0)return false;s.active=id;s.arcs[id]=1;return true;}
function advance(s,id,{near=false,onFoot=false,available=false}={}){if(s.active!==id||!near||!onFoot||!available)return false;const n=s.arcs[id]||0;if(n!==1&&n!==2)return false;s.arcs[id]=n+1;if(n===2)s.active=null;return true;}
function unlocked(s,id){return s.arcs[id]===3;}
function noisePolicy({pre=false,kind='shot',suppressed=false}={}){if(kind==='shot'&&suppressed)return {radius:pre?70:90,security:pre?.1:0};const radius={shot:550,nitro:380,alarm:650,reckless:240}[kind]||100;return {radius,security:pre?(kind==='reckless'?.5:1):0};}
function phase(pre,c){return pre?'neighbor':c.post;}
const api={CAST,fresh,restore,accept,advance,unlocked,noisePolicy,phase};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.level29CastCore=api;
})();

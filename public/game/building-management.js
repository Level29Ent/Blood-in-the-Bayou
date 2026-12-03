'use strict';
// Retired construction feature: historical pure helpers only, no browser runtime.
// Legacy save records are preserved but never loaded or rendered by this file.
(function(){
// ---------------- Catalog ----------------
// w/h in tiles, cost in fictional in-game cash, buildSec of construction time,
// cashPerHr yield rate once complete. requiresRoad: needs road frontage.
const BLUEPRINTS={
  shack:{name:'TRAPPER SHACK',short:'SHACK',letter:'S',col:'#7a8b6f',w:2,h:2,cost:4500,buildSec:30,cashPerHr:900,requiresRoad:false,desc:'Modest bayou camp. Small steady income.'},
  greenhouse:{name:'GATOR GREENHOUSE',short:'GREENHOUSE',letter:'G',col:'#6f9c78',w:3,h:2,cost:12000,buildSec:75,cashPerHr:3200,requiresRoad:false,desc:'Grow swamp herbs and sell the surplus.'},
  smokehouse:{name:'SMOKEHOUSE',short:'SMOKEHOUSE',letter:'M',col:'#8f7358',w:3,h:2,cost:18000,buildSec:90,cashPerHr:5200,requiresRoad:true,desc:'Cured meats command city prices.'},
  watchtower:{name:'WATCHTOWER',short:'TOWER',letter:'W',col:'#66594a',w:2,h:2,cost:15000,buildSec:60,cashPerHr:0,requiresRoad:false,radar:2000,desc:'Radar sweep: alerts zombies within 2000m.'},
  distillery:{name:'BAYOU DISTILLERY',short:'DISTILLERY',letter:'D',col:'#9c8a5c',w:4,h:3,cost:45000,buildSec:150,cashPerHr:13500,requiresRoad:true,desc:'Backroad spirits. High yield, needs frontage.'},
  trapdock:{name:'CRAWFISH DOCK',short:'DOCK',letter:'K',col:'#6d7f8a',w:3,h:3,cost:30000,buildSec:120,cashPerHr:9500,requiresRoad:false,water:true,desc:'Build on open water. Traps harvest crawfish.'},
  depot:{name:'SUPPLY DEPOT',short:'DEPOT',letter:'T',col:'#75705f',w:4,h:4,cost:60000,buildSec:210,cashPerHr:19000,requiresRoad:true,desc:'Regional distribution hub. Top income.'}
};
const T=32,MAX_PER_CITY=12,OFFLINE_CAP_HR=8,MARGIN=2;
const GRID_OK=[0,5]; // T_GRASS, T_PARK
function now(){return typeof performance!=='undefined'?performance.now():Date.now();}
// ---------------- Pure logic (unit tested) ----------------
function costFor(bp,count){return Math.round(bp.cost*Math.pow(1.18,count||0)/50)*50;}
function yieldRateFor(bp,count){return Math.round(bp.cashPerHr*(1-0.04*Math.min(count||0,10)));} // diminishing returns per same type
function finishedAt(s){return s.startedAt+BLUEPRINTS[s.bp].buildSec*1000;}
function overlapRect(a,b,pad){pad=pad||0;return a.x<b.x+b.w+pad&&a.x+a.w>b.x-pad&&a.y<b.y+b.h+pad&&a.y+a.h>b.y-pad;}
function structureRect(s){const bp=BLUEPRINTS[s.bp];return {x:s.x,y:s.y,w:bp.w*T,h:bp.h*T};}
// City ctx: {get(tx,ty), mw, mh, buildings, venues, features, owned, count, roadNear(r)}
function validatePlacement(ctx,s){
  const bp=BLUEPRINTS[s.bp],r={x:s.x,y:s.y,w:bp.w*T,h:bp.h*T};
  if(!bp)return {ok:false,reason:'UNKNOWN BLUEPRINT'};
  const tx0=Math.floor(r.x/T),ty0=Math.floor(r.y/T),tx1=Math.ceil((r.x+r.w)/T),ty1=Math.ceil((r.y+r.h)/T);
  if(tx0<MARGIN||ty0<MARGIN||tx1>ctx.mw-MARGIN||ty1>ctx.mh-MARGIN)return {ok:false,reason:'TOO CLOSE TO THE MAP EDGE'};
  for(let ty=ty0;ty<ty1;ty++)for(let tx=tx0;tx<tx1;tx++){
    const t=ctx.get(tx,ty);
    if(bp.water){if(t!==4)return {ok:false,reason:'WATER STRUCTURE NEEDS OPEN WATER'};}
    else if(!GRID_OK.includes(t))return {ok:false,reason:'BLOCKED TERRAIN'};
  }
  if(!bp.water&&ctx.buildings&&ctx.buildings.some(b=>overlapRect(r,b)))return {ok:false,reason:'OCCUPIED BY A BUILDING'};
  if(!bp.water&&ctx.venues&&ctx.venues.some(v=>overlapRect(r,{x:v.b.x,y:v.b.y,w:v.b.w,h:v.b.h})))return {ok:false,reason:'OCCUPIED BY A VENUE'};
  if(!bp.water&&ctx.features&&ctx.features.some(f=>overlapRect(r,f,24)))return {ok:false,reason:'OCCUPIED LANDMARK'};
  if(ctx.owned&&ctx.owned.some(o=>overlapRect(r,structureRect(o),16)))return {ok:false,reason:'TOO CLOSE TO YOUR OTHER STRUCTURES'};
  if(!bp.water&&bp.requiresRoad&&!ctx.roadNear(r))return {ok:false,reason:'NEEDS ROAD FRONTAGE'};
  if(ctx.count>=MAX_PER_CITY)return {ok:false,reason:'CITY LIMIT REACHED ('+MAX_PER_CITY+')'};
  return {ok:true,reason:'CLEAR'};
}
function accrue(structs,cash,atMs){
  let gained=0;
  for(const s of structs){
    if(s.completedAt==null)continue;
    const end=Math.min(atMs,s.completedAt+OFFLINE_CAP_HR*3600e3);
    const last=Math.max(s.collectedAt||s.completedAt,s.completedAt);
    if(end<=last)continue;
    const rate=yieldRateFor(BLUEPRINTS[s.bp],s.countAtBuild||0)/3600e3;
    gained+=rate*(end-last);
    s.collectedAt=end;
  }
  return {cash:Math.floor(cash+gained),gained:Math.floor(gained)};
}
if(typeof module!=='undefined')module.exports={BLUEPRINTS,costFor,yieldRateFor,validatePlacement,accrue,finishedAt,overlapRect,structureRect};
// Retired browser feature: keep legacy pure helpers for old-save tooling/tests only.
// Do not register hooks, UI, input, persistence or cloud sync, even if a stale
// launcher still requests this script. Saved construction records are untouched.
})();

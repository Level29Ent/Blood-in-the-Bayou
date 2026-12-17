'use strict';
(function(){
const EVENTS={delivery:{name:'Neighborhood delivery',post:false,rep:2,supplies:1},breakdown:{name:'Help a stranded driver',post:false,rep:2,supplies:0},dispute:{name:'Calm a neighborhood dispute',post:false,rep:1,supplies:0},rescue:{name:'Guide a stranded survivor home',post:true,rep:3,supplies:1},scavenge:{name:'Recover a relief crate',post:true,rep:2,supplies:2}};
function fresh(){return {v:1,reputation:0,supplies:0,helped:[],ambience:false};}
function restore(raw){const s=fresh();if(raw?.v!==1)return s;s.reputation=Number.isInteger(raw.reputation)?Math.max(0,Math.min(100,raw.reputation)):0;s.supplies=Number.isInteger(raw.supplies)?Math.max(0,Math.min(20,raw.supplies)):0;s.helped=[...new Set((Array.isArray(raw.helped)?raw.helped:[]).filter(x=>typeof x==='string'&&/^[a-z0-9:_-]{1,100}$/.test(x)))].slice(0,128);s.ambience=raw.ambience===true;return s;}
function reward(s,id,key){const e=EVENTS[id];if(!e||typeof key!=='string'||s.helped.includes(key)||s.helped.length>=128)return false;s.helped.push(key);s.reputation=Math.min(100,s.reputation+e.rep);s.supplies=Math.min(20,s.supplies+e.supplies);return true;}
function discount(s,price){return Math.ceil(price*(s.reputation>=10?.9:1));}
function selectHome(c){const safe=c?.mansion||(c?.safes||[]).find(s=>s.fort)||c?.safe;if(!safe)return null;const v=(c.venues||[]).find(v=>v.b===safe.B);return {safe,v,point:safe.front?{...safe.front}:{x:safe.x,y:safe.y+30}};}
function overlap(a,b,p=0){return a.x<b.x+b.w+p&&a.x+a.w>b.x-p&&a.y<b.y+b.h+p&&a.y+a.h>b.y-p;}
function district(v){return v.southern||v.millRoad?'BAYOU / INDUSTRIAL':/garage|spray/.test(v.id)?'MOTOR SERVICES':/nightclub|casino|studio/.test(v.id)?'ENTERTAINMENT':v.privateResidence||['safe','shelter'].includes(v.id)?'RESIDENTIAL':'NEIGHBORHOOD SHOPS';}
function approach(v){const f=v.frontage||{dx:0,dy:1};return {x:v.doorX+f.dx*36,y:v.doorY+f.dy*36};}
// Spatial buckets keep the final all-building audit linear for normally spaced lots.
function audit(c,T=32){const buckets=new Map(),conflicts=[],badTiles=[],entries=[];let checks=0;for(const [i,b]of (c.buildings||[]).entries()){
 const seen=new Set();for(let y=Math.floor(b.y/256);y<=Math.floor((b.y+b.h)/256);y++)for(let x=Math.floor(b.x/256);x<=Math.floor((b.x+b.w)/256);x++){const key=x+','+y,list=buckets.get(key)||[];for(const j of list)if(!seen.has(j)){seen.add(j);checks++;if(overlap(b,c.buildings[j]))conflicts.push({a:j,b:i});}list.push(i);buckets.set(key,list);}
 let road=0,water=0;for(let y=Math.floor((b.y+3)/T);y<Math.ceil((b.y+b.h-3)/T);y++)for(let x=Math.floor((b.x+3)/T);x<Math.ceil((b.x+b.w-3)/T);x++){const t=c.get(x,y);if(t===1||t===9)road++;if(t===4)water++;}if(road||water)badTiles.push({i,road,water});
 }
 let street=null;if(Number.isInteger(c.width)&&Number.isInteger(c.height)){const W=c.width,H=c.height,n=W*H,mask=new Uint8Array(n),queue=new Uint32Array(n);street=new Uint8Array(n);let size=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if([1,2,6,9].includes(c.get(x,y)))mask[y*W+x]=1;
  for(const b of c.buildings||[])for(let y=Math.max(0,Math.floor(b.y/T));y<Math.min(H,Math.ceil((b.y+b.h)/T));y++)for(let x=Math.max(0,Math.floor(b.x/T));x<Math.min(W,Math.ceil((b.x+b.w)/T));x++){const px=(x+.5)*T,py=(y+.5)*T;if(px>b.x&&px<b.x+b.w&&py>b.y&&py<b.y+b.h)mask[y*W+x]=0;}
  for(let k=0;k<n;k++)if(mask[k]&&[1,9].includes(c.get(k%W,Math.floor(k/W)))){street[k]=1;queue[size++]=k;}
  for(let i=0;i<size;i++){const k=queue[i],x=k%W,y=Math.floor(k/W);for(const [xx,yy]of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){const a=yy*W+xx;if(xx<0||yy<0||xx>=W||yy>=H||!mask[a]||street[a])continue;street[a]=1;queue[size++]=a;}}
 }
 for(const v of c.venues||[]){if(v.privateResidence)continue;const p=approach(v),blocked=(c.buildings||[]).some(b=>b!==v.b&&overlap({x:p.x-10,y:p.y-10,w:20,h:20},b));entries.push({key:v.key||v.name,name:v.name,district:district(v),point:p,blocked,streetConnected:street?!!street[Math.floor(p.y/T)*c.width+Math.floor(p.x/T)]:null});}
 return {buildings:(c.buildings||[]).length,checks,conflicts,badTiles,entries};}
function stages(pre,elapsed){return pre?['commute','queue','service','leave'][Math.floor(elapsed/12)%4]:['scavenge','shelter','trade'][Math.floor(elapsed/18)%3];}
function yieldFor(car,actors){if(!car?.spec||car.boat||car.dead||car.gone||Math.abs(car.v)<.1)return false;const co=Math.cos(car.a||0),si=Math.sin(car.a||0),sign=car.v<0?-1:1;return actors.some(a=>{const x=a.x-car.x,y=a.y-car.y,u=(x*co+y*si)*sign,v=-x*si+y*co;return u>0&&u<car.spec.len/2+Math.max(30,Math.abs(car.v)*15)&&Math.abs(v)<car.spec.wid/2+12;});}
const api={EVENTS,fresh,restore,reward,discount,selectHome,overlap,district,approach,audit,stages,yieldFor};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.level29LivingCore=api;
})();

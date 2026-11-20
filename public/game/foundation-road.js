'use strict';
(function(){
function deckHeight(B,x,y){
 const top=Math.abs(y-B.top),right=Math.abs(x-B.right),bottom=Math.abs(y-B.bottom),left=Math.abs(x-B.left);
 const distance=Math.min(top,right,bottom,left);
 if(distance>80)return null;
 // Keep the original stable nearest-edge order at exact ties.
 const horizontal=distance===top||(distance!==right&&distance===bottom);
 return horizontal?(x>=B.left-78&&x<=B.right+78?0:null):(y>=B.top-78&&y<=B.bottom+78?0:null);
}
function roadBasis(THREE,dx,rise,dz){const forward=new THREE.Vector3(dx,rise,dz).normalize(),right=new THREE.Vector3(dz,0,-dx).normalize(),up=new THREE.Vector3().crossVectors(forward,right).normalize();return new THREE.Matrix4().makeBasis(right,up,forward);}
const pathIndexes=new WeakMap(), ROUTE_CELL=128, ROUTE_RADIUS=48;
function routeIndex(path){
 let total=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 const cells=new Map();
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  const x0=Math.min(a.x,b.x)-ROUTE_RADIUS,x1=Math.max(a.x,b.x)+ROUTE_RADIUS;
  const y0=Math.min(a.y,b.y)-ROUTE_RADIUS,y1=Math.max(a.y,b.y)+ROUTE_RADIUS;
  minX=Math.min(minX,x0);maxX=Math.max(maxX,x1);minY=Math.min(minY,y0);maxY=Math.max(maxY,y1);
  const segment={x:a.x,y:a.y,dx,dy,len,len2:len*len,traveled:total};
  total+=len;
  for(let y=Math.floor(y0/ROUTE_CELL);y<=Math.floor(y1/ROUTE_CELL);y++){
   let row=cells.get(y);if(!row)cells.set(y,row=new Map());
   for(let x=Math.floor(x0/ROUTE_CELL);x<=Math.floor(x1/ROUTE_CELL);x++){
    let list=row.get(x);if(!list)row.set(x,list=[]);
    list.push(segment);
   }
  }
 }
 return {total,minX,maxX,minY,maxY,cells};
}
function routeHeight(path,x,y,startHeight,startDistance=96){
 let index=pathIndexes.get(path);if(!index){index=routeIndex(path);pathIndexes.set(path,index);}
 if(x<index.minX||x>index.maxX||y<index.minY||y>index.maxY)return null;
 const candidates=index.cells.get(Math.floor(y/ROUTE_CELL))?.get(Math.floor(x/ROUTE_CELL));
 if(!candidates)return null;
 let nearest=Infinity,along=null;
 for(const s of candidates){
  const px=x-s.x,py=y-s.y,t=s.len?((px*s.dx+py*s.dy)/s.len2):0;
  if(t<0||t>1)continue;
  const d=Math.hypot(px-s.dx*t,py-s.dy*t);
  if(d<=ROUTE_RADIUS&&d<nearest){nearest=d;along=s.traveled+t*s.len;}
 }
 if(along===null)return null;
 const descent=Math.max(1,Math.min(240,index.total-startDistance));
 return startHeight*Math.max(0,1-Math.max(0,along-startDistance)/descent);
}
function leaderControl(car,others,targetSpeed){let gap=Infinity,leadSpeed=targetSpeed;const a=car.a||0,co=Math.cos(a),si=Math.sin(a);for(const o of others){if(o===car||o.dead)continue;const dx=o.x-car.x,dy=o.y-car.y,along=dx*co+dy*si,lateral=Math.abs(-dx*si+dy*co);if(along>0&&along<gap&&lateral<(car.spec.wid+o.spec.wid)/2+7){gap=along;leadSpeed=Math.max(0,o.v||0);}}const desiredGap=car.spec.len+Math.max(35,Math.abs(car.v||0)*24),speed=gap<desiredGap?Math.min(targetSpeed,leadSpeed*Math.max(0,(gap-car.spec.len)/Math.max(1,desiredGap-car.spec.len))):targetSpeed;return {speed,gap,brake:gap<car.spec.len+18};}
function mergeSafe(car,others,p){return !others.some(o=>o!==car&&!o.dead&&Math.hypot(o.x-p.x,o.y-p.y)<Math.max(100,Math.abs(o.v||0)*35));}
if(typeof module!=='undefined')module.exports={deckHeight,routeHeight,leaderControl,mergeSafe,roadBasis};if(typeof window==='undefined')return;if(window.level29RoadReview){window.level29RoadReview={deckHeight,routeHeight,roadBasis};return;}
const gen=genCity;genCity=function(){const c=gen.apply(this,arguments);if(!c.highway)return c;const B=c.highway.bounds;c.foundationRamps=c.highway.links.map(l=>{let distance=0,lastHeight=deckHeight(B,l.path[0].x,l.path[0].y)||0;for(let i=1;i<l.path.length;i++){const a=l.path[i-1],p=l.path[i],h=deckHeight(B,p.x,p.y);distance+=Math.hypot(p.x-a.x,p.y-a.y);if(h===null)return {path:l.path,startDistance:distance,height:lastHeight};lastHeight=h;}return {path:l.path,startDistance:96,height:lastHeight};});c.interstateBridges=[];c.stage1Road=true;c.surfaceRoads=true;const base=c.heightAt;c.interstateSurface=(x,y)=>{const h=deckHeight(B,x,y);if(h!==null)return h;for(const l of c.foundationRamps){const v=routeHeight(l.path,x,y,l.height,l.startDistance);if(v!==null)return v;}return null;};
 // The prior civic provider reads the current surface function dynamically;
 // outside all decks it still falls through to the unchanged core terrain.
 const original=c.foundationBaseHeight||base;c.heightAt=(x,y)=>{const h=c.interstateSurface(x,y);return h!==null?h:original(x,y);};return c;};
let roadRoot=null;function build(){if(!city?.stage1Road)return;const B=city.highway.bounds,g=new THREE.Group();g.name='Connected surface boulevards';cityGroup.add(g);roadRoot=g;const D=level29InteriorModels,q=level29World.batch(g),asphalt=new THREE.MeshStandardMaterial({color:'#343e43',roughness:.92,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),white=D.material('#e2d9b6'),yellow=D.material('#d2ae55');
 city.interstatePierSolids=[];city.interstateRailSegments=[];
 function span(a,b,width=156){const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),x=(a.x+b.x)/2,z=(a.y+b.y)/2;const ha=city.interstateSurface(a.x,a.y)||0,hb=city.interstateSurface(b.x,b.y)||0,deck=new THREE.Mesh(new THREE.BoxGeometry(width,3,Math.hypot(len,hb-ha)),asphalt);deck.position.set(x,(ha+hb)/2-1.42,z);deck.quaternion.setFromRotationMatrix(roadBasis(THREE,dx,hb-ha,dy));g.add(deck);
 const basis=roadBasis(THREE,dx,hb-ha,dy);function paint(off,w,length,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,.15,length),mat);m.quaternion.setFromRotationMatrix(basis);m.position.set(x+dy/len*off,(ha+hb)/2+.2,z-dx/len*off);g.add(m);}for(const off of [-width/2+10,width/2-10]){const edge=Math.abs(off)>width/3;paint(off,edge?1.2:.8,Math.hypot(len,hb-ha)*(edge?1:.55),off<0&&edge?yellow:white);}paint(0,1.4,Math.hypot(len,hb-ha),yellow);}
 for(const [a,b]of [[{x:B.left,y:B.top},{x:B.right,y:B.top}],[{x:B.right,y:B.top},{x:B.right,y:B.bottom}],[{x:B.right,y:B.bottom},{x:B.left,y:B.bottom}],[{x:B.left,y:B.bottom},{x:B.left,y:B.top}]]){const length=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(length/32);for(let i=0;i<n;i++)span({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n},{x:a.x+(b.x-a.x)*(i+1)/n,y:a.y+(b.y-a.y)*(i+1)/n});}

 for(const x of [B.left,B.right])for(const z of [B.top,B.bottom]){const h=deckHeight(B,x,z)||0;q.box(156,3,156,x,h-1.42,z,asphalt);}
 for(const l of city.highway.links)for(let i=1;i<l.path.length;i++){const a=l.path[i-1],b=l.path[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/24));for(let k=0;k<n;k++)span({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n},{x:a.x+(b.x-a.x)*(k+1)/n,y:a.y+(b.y-a.y)*(k+1)/n},92);}for(const l of city.highway.links){const p=l.path[0];q.box(2,20,2,p.x+65,10,p.y,D.material('#596b6c','metal',.55));addSign(g,(l.name||l.id||'CITY ROAD').toUpperCase(),90,8,p.x+65,24,p.y+2,'#d8e7bf');}q.finish();if(window.level29BatchStatic)level29BatchStatic(g,[]);}
const buildCityBase=buildCity;buildCity=function(){buildCityBase.apply(this,arguments);build();};
const blocked=blockedCircle;blockedCircle=function(x,y,r){if(city?.interstatePierSolids){const h=city.heightAt(x,y);for(const p of city.interstatePierSolids)if(h<p.top-12&&hitRect(x,y,r,p))return true;}if(city?.interstateRailSegments){const h=city.interstateSurface(x,y);if(h!==null)for(const s of city.interstateRailSegments){if(Math.abs(h-s.height)>10)continue;const dx=s.bx-s.ax,dy=s.by-s.ay,t=Math.max(0,Math.min(1,((x-s.ax)*dx+(y-s.ay)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-s.ax-dx*t,y-s.ay-dy*t)<r+2)return true;}}return blocked.apply(this,arguments);};
const traffic=updateTraffic;updateTraffic=function(){traffic.apply(this,arguments);for(const c of cars){const a=c.ai;if(!a?.highway)continue;const p=a.path[a.index],error=angDiff(c.a,Math.atan2(p.y-c.y,p.x-c.x)),target=Math.abs(error)>.3?1.2:2.2,control=leaderControl(c,cars,target),unsafe=!mergeSafe(c,cars,{x:c.x+Math.cos(c.a)*55,y:c.y+Math.sin(c.a)*55})&&control.gap<100;
 a.smoothSteer=(a.smoothSteer??a.input.steer)+(a.input.steer-(a.smoothSteer??a.input.steer))*.18;a.input.steer=a.smoothSteer;if(control.brake||unsafe)a.input.brake=true;a.input.thr=a.input.brake?0:Math.max(0,Math.min(1,(control.speed-Math.abs(c.v))*.6));}}
window.level29FoundationRoad={deckHeight,routeHeight,leaderControl,mergeSafe,roadBasis};
})();

'use strict';
(function(){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const EPS=.001;

// Visual watercraft extend beyond the nominal vehicle specifications.
const visualRatios={
  boat:[-.586,.533,.573],skiff:[-.595,.536,.636],yacht:[-.55,.521,.605],
  cabinboat:[-.560,.524,.676],pontoon:[-.560,.524,.558],sportboat:[-.569,.528,.571],
  nolaFerry:[-.555,.522,.558],steamboat:[-.662,.650,.514]
};
function hull(c){
  if(c.boatHull)return c.boatHull;
  const L=c.spec.len,W=c.spec.wid,r=visualRatios[c.type]||[-.5,.5,.5];
  return makeHull(Math.min(-L/2,r[0]*L),Math.max(L/2,r[1]*L),-Math.max(W/2,r[2]*W),Math.max(W/2,r[2]*W));
}
function makeHull(x0,x1,z0,z1){
  return {ox:(x0+x1)/2,oz:(z0+z1)/2,hl:(x1-x0)/2+.5,hw:(z1-z0)/2+.5};
}
function body(c,x=c.x,y=c.y,a=c.a||0){
  const h=hull(c),co=Math.cos(a),si=Math.sin(a);
  return {x:x+co*h.ox-si*h.oz,y:y+si*h.ox+co*h.oz,a,co,si,hl:h.hl,hw:h.hw};
}
function rectBody(q){
  return {x:q.x+q.w/2,y:q.y+q.h/2,a:0,co:1,si:0,hl:q.w/2,hw:q.h/2};
}
function radius(b,nx,ny){
  return b.hl*Math.abs(b.co*nx+b.si*ny)+b.hw*Math.abs(-b.si*nx+b.co*ny);
}
// Separating-axis test. The normal always points out of the obstacle toward the boat.
function overlap(b,o,previous){
  let best=null,bestPrevious=null;
  const axes=[[1,0],[0,1],[b.co,b.si],[-b.si,b.co],[o.co,o.si],[-o.si,o.co]];
  for(const [ax,ay] of axes){
    const d=(b.x-o.x)*ax+(b.y-o.y)*ay;
    const sum=radius(b,ax,ay)+radius(o,ax,ay);
    const depth=sum-Math.abs(d);
    if(depth<=EPS)return null;
    let sign=d<0?-1:1;
    if(previous){
      const pd=(previous.x-o.x)*ax+(previous.y-o.y)*ay;
      if(Math.abs(pd)>=sum-.05){
        const ps=pd<0?-1:1;
        const candidate={nx:ax*ps,ny:ay*ps,depth:sum-d*ps};
        if(!bestPrevious||candidate.depth<bestPrevious.depth)bestPrevious=candidate;
      }
      if(Math.abs(d)<EPS)sign=pd<0?-1:1;
    }
    if(!best||depth<best.depth)best={nx:ax*sign,ny:ay*sign,depth};
  }
  return bestPrevious||best;
}
function validRect(q){return q&&[q.x,q.y,q.w,q.h].every(Number.isFinite)&&q.w>0&&q.h>0;}
function structures(map,T=32){
  const out=[];
  const add=(q,pad=0)=>{if(validRect(q))out.push({x:q.x-pad,y:q.y-pad,w:q.w+pad*2,h:q.h+pad*2});};
  const p=map.pier;
  if(p){
    add({x:p.x0,y:p.y+16-p.width/2,w:p.x1-p.x0,h:p.width},2);
    add({x:p.x0-64,y:p.y+16-144,w:96,h:288},2);
    for(const dz of [-110,110])add({x:p.x1-85,y:p.y+70+dz-3,w:6,h:6});
  }
  const n=map.natchezParcel;
  if(validRect(n))add({x:n.x+8,y:n.y+8,w:n.w-16,h:n.h-16},3);
  const e=map.riverboatHub?.entry;
  if(e){
    // The moored Natchez faces west; its decks and gangway sit over water tiles.
    const cx=e.x+190,cy=e.y;
    add({x:cx-141,y:cy-56,w:283,h:112});
    add({x:cx-191,y:cy-12,w:66,h:24});
  }
  for(const q of map.creoleDistrict?.decks||[])add(q);
  for(const q of map.creoleDistrict?.solids||[])add(q);
  for(const q of map.interstatePierSolids||[])add(q);
  for(const q of map.boatDockColliders||[])add(q);
  return out;
}
function createWorld(getMap,options={}){
  const T=options.tile||32;
  let cachedMap=null,cachedKey='',cached=[];
  function statics(map){
    const d=map.creoleDistrict;
    const key=[map.pier?.x0,map.pier?.y,map.natchezParcel?.x,map.natchezParcel?.y,
      map.riverboatHub?.entry?.x,map.riverboatHub?.entry?.y,d?.decks?.length,d?.solids?.length,
      map.interstatePierSolids?.length,map.boatDockColliders?.length].join(',');
    if(map!==cachedMap||key!==cachedKey){cachedMap=map;cachedKey=key;cached=structures(map,T);}
    return cached;
  }
  function contacts(c,pose,previous,all=false){
    const map=getMap();
    if(!map)return [];
    const b=body(c,pose.x,pose.y,pose.a);
    const prev=previous?body(c,previous.x,previous.y,previous.a):null;
    const ex=radius(b,1,0),ey=radius(b,0,1);
    const hits=[];
    const test=(o,kind)=>{
      const h=overlap(b,o,prev);
      if(h){h.kind=kind;hits.push(h);}
      return h&&!all;
    };
    const width=(map.width||options.width||0)*T,height=(map.height||options.height||0)*T;
    const min=options.margin??70;
    const maxX=Math.min(width,options.world||width)-min,maxY=Math.min(height,options.world||height)-min;
    if(b.x-ex<min-EPS)hits.push({nx:1,ny:0,depth:min-(b.x-ex),kind:'boundary'});
    if(b.y-ey<min-EPS)hits.push({nx:0,ny:1,depth:min-(b.y-ey),kind:'boundary'});
    if(width&&b.x+ex>maxX+EPS)hits.push({nx:-1,ny:0,depth:b.x+ex-maxX,kind:'boundary'});
    if(height&&b.y+ey>maxY+EPS)hits.push({nx:0,ny:-1,depth:b.y+ey-maxY,kind:'boundary'});
    if(hits.length&&!all)return hits;

    const near=o=>Math.abs(o.x-b.x)<ex+radius(o,1,0)&&Math.abs(o.y-b.y)<ey+radius(o,0,1);
    for(const q of statics(map)){
      if(q.x>b.x+ex||q.x+q.w<b.x-ex||q.y>b.y+ey||q.y+q.h<b.y-ey)continue;
      if(test(rectBody(q),'dock'))return hits;
    }
    const water=options.water??4;
    const x0=Math.floor((b.x-ex)/T),x1=Math.floor((b.x+ex)/T);
    const y0=Math.floor((b.y-ey)/T),y1=Math.floor((b.y+ey)/T);
    for(let ty=y0;ty<=y1;ty++){
      // Merge consecutive solid tiles so internal tile seams do not create false normals.
      let start=null;
      for(let tx=x0;tx<=x1+1;tx++){
        const solid=tx<=x1&&map.get(tx,ty)!==water;
        if(solid&&start===null)start=tx;
        if(!solid&&start!==null){
          const q={x:start*T,y:ty*T,w:(tx-start)*T,h:T};
          const kind=typeof options.bridge!=='undefined'&&map.get(start,ty)===options.bridge?'dock':'shore';
          start=null;
          if(test(rectBody(q),kind))return hits;
        }
      }
    }
    if(options.trees){
      for(const t of options.trees(map,b.x,b.y,Math.hypot(ex,ey)+8)){
        const r=t.r&&t.rock?t.r*.8:5;
        if(test({x:t.x,y:t.y,a:0,co:1,si:0,hl:r,hw:r},'tree'))return hits;
      }
    }
    if(options.vehicles){
      for(const o of options.vehicles()){
        if(o===c||o.dead||o.gone||!o.spec||(o.z||0)>6)continue;
        if(Math.abs(o.x-c.x)>400&&Math.abs(o.x-pose.x)>400)continue;
        const ob=o.boat?body(o):{x:o.x,y:o.y,a:o.a||0,co:Math.cos(o.a||0),si:Math.sin(o.a||0),hl:o.spec.len/2,hw:o.spec.wid/2};
        if(near(ob)&&test(ob,'vehicle'))return hits;
      }
    }
    return hits;
  }
  const clear=(c,pose)=>Number.isFinite(pose.x)&&Number.isFinite(pose.y)&&Number.isFinite(pose.a)&&contacts(c,pose,null,false).length===0;

  const failedRecovery=new WeakMap();
  function recover(c){
    const start={x:c.x,y:c.y,a:Number.isFinite(c.a)?c.a:0};
    if(clear(c,start))return true;
    const failed=failedRecovery.get(c);
    if(failed&&failed.map===getMap()&&failed.x===start.x&&failed.y===start.y&&failed.a===start.a&&failed.skip>0){
      failed.skip--;return false;
    }
    // Separate iteratively before searching, preserving the current heading.
    let p={...start};
    for(let i=0;i<12;i++){
      const hits=contacts(c,p,null,true);
      if(!hits.length)break;
      hits.sort((a,b)=>b.depth-a.depth);
      const h=hits[0];
      p.x+=h.nx*(h.depth+.02);p.y+=h.ny*(h.depth+.02);
      if(clear(c,p)){Object.assign(c,p);return true;}
    }
    const angles=[start.a,0,Math.PI/2,Math.PI,-Math.PI/2];
    for(let ring=0;ring<=40;ring++){
      const r=ring*8,count=ring===0?1:Math.max(12,Math.ceil(2*Math.PI*r/12));
      for(let k=0;k<angles.length;k++){
        if(ring>0&&k>0&&ring%2)continue;
        for(let j=0;j<count;j++){
          const t=j/count*Math.PI*2;
          p={x:start.x+Math.cos(t)*r,y:start.y+Math.sin(t)*r,a:angles[k]};
          if(clear(c,p)){Object.assign(c,p);return true;}
        }
      }
    }
    failedRecovery.set(c,{map:getMap(),...start,skip:120});
    return false;
  }

  function normalAt(c,pose,previous,dx,dy){
    const hits=contacts(c,pose,previous,true);
    let nx=0,ny=0;
    const len=Math.hypot(dx,dy)||1;
    for(const h of hits){
      const inward=-(dx*h.nx+dy*h.ny)/len;
      const weight=Math.max(.05,h.depth)*(inward>0?1:.1);
      nx+=h.nx*weight;ny+=h.ny*weight;
    }
    const n=Math.hypot(nx,ny);
    if(n>EPS)return {nx:nx/n,ny:ny/n,hits};
    return {nx:-dx/len,ny:-dy/len,hits};
  }

  function move(c,dx,dy,da=0){
    if(!clear(c,{x:c.x,y:c.y,a:c.a||0})){
      if(!recover(c)){c.v=0;c.vs=0;return {hit:true,blocked:true};}
    }
    if(!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(da)){c.v=0;c.vs=0;return {hit:true};}
    const h=hull(c),reach=Math.hypot(h.hl,h.hw)+Math.hypot(h.ox,h.oz);
    const steps=Math.max(1,Math.ceil((Math.hypot(dx,dy)+Math.abs(da)*reach)/4));
    let hit=false,nx=0,ny=0;
    const sx=dx/steps,sy=dy/steps,sa=da/steps;
    for(let i=0;i<steps;i++){
      const from={x:c.x,y:c.y,a:c.a||0};
      let vx=sx,vy=sy;
      // Preserve tangential motion during the remaining substeps.
      if(hit){
        const into=vx*nx+vy*ny;
        if(into<0){vx-=nx*into;vy-=ny*into;}
      }
      const target={x:from.x+vx,y:from.y+vy,a:from.a+sa};
      if(clear(c,target)){Object.assign(c,target);continue;}

      // Allow steering away from a dock even when translation is blocked.
      let base={...from};
      const rotated={...from,a:from.a+sa};
      if(clear(c,rotated))base=rotated;
      const attempt={x:base.x+vx,y:base.y+vy,a:base.a};
      if(clear(c,attempt)){Object.assign(c,attempt);continue;}

      let lo=0,hi=1;
      for(let k=0;k<8;k++){
        const mid=(lo+hi)/2;
        if(clear(c,{x:base.x+vx*mid,y:base.y+vy*mid,a:base.a}))lo=mid;else hi=mid;
      }
      const at={x:base.x+vx*lo,y:base.y+vy*lo,a:base.a};
      const blocked={x:base.x+vx*hi,y:base.y+vy*hi,a:base.a};
      const n=normalAt(c,blocked,at,vx,vy);
      let normal={nx:n.nx,ny:n.ny};
      if(vx*normal.nx+vy*normal.ny>0){
        // Rotation-only contact: keep the previous heading and try translating.
        const translated={x:from.x+vx,y:from.y+vy,a:from.a};
        if(clear(c,translated)){Object.assign(c,translated);continue;}
      }
      Object.assign(c,at);
      const rem=1-lo;
      let rx=vx*rem,ry=vy*rem;
      const into=rx*normal.nx+ry*normal.ny;
      if(into<0){rx-=normal.nx*into;ry-=normal.ny*into;}
      const candidates=[
        {x:at.x+rx,y:at.y+ry,a:at.a},
        {x:at.x+rx,y:at.y+ry,a:from.a}
      ];
      // At corners, try the axis-aligned components as a secondary slide.
      if(Math.abs(vx)>EPS)candidates.push({x:at.x+vx*rem,y:at.y,a:at.a});
      if(Math.abs(vy)>EPS)candidates.push({x:at.x,y:at.y+vy*rem,a:at.a});
      let chosen=null,best=0;
      for(const q of candidates){
        if(!clear(c,q))continue;
        const mx=q.x-at.x,my=q.y-at.y;
        const progress=mx*vx+my*vy;
        if(progress>best+EPS){best=progress;chosen=q;}
      }
      if(chosen){
        Object.assign(c,chosen);
        // If an axis slide was used, derive a consistent normal for velocity.
        const mx=chosen.x-at.x,my=chosen.y-at.y;
        if(Math.abs(mx*normal.nx+my*normal.ny)>.05){
          if(Math.abs(mx)<EPS&&Math.abs(vy)>EPS)normal={nx:-Math.sign(vx),ny:0};
          else if(Math.abs(my)<EPS&&Math.abs(vx)>EPS)normal={nx:0,ny:-Math.sign(vy)};
        }
      }
      if(!hit){nx=normal.nx;ny=normal.ny;}
      else{
        // Keep the most recent contact normal.
        nx=normal.nx;ny=normal.ny;
      }
      hit=true;
    }
    if(hit){
      const co=Math.cos(c.a),si=Math.sin(c.a);
      let vx=co*(c.v||0)-si*(c.vs||0),vy=si*(c.v||0)+co*(c.vs||0);
      const vn=vx*nx+vy*ny;
      if(vn<0){
        const bounce=-vn>2?.12:0;
        vx-=nx*vn*(1+bounce);vy-=ny*vn*(1+bounce);
        // Light friction along the dock; retain most tangential momentum.
        const after=vx*nx+vy*ny;
        const tx=vx-nx*after,ty=vy-ny*after;
        vx=nx*after+tx*.96;vy=ny*after+ty*.96;
        c.v=vx*co+vy*si;
        c.vs=-vx*si+vy*co;
      }
      c.boatContact={nx,ny};
    }else if(c.boatContact)delete c.boatContact;
    // Glancing contact gently turns the bow parallel to the dock, helping the
    // boat glide along and eventually around the edge without forcing a turn.
    if(hit&&Math.abs(c.v||0)>.2){
      const co=Math.cos(c.a),si=Math.sin(c.a);
      const vx=co*c.v-si*(c.vs||0),vy=si*c.v+co*(c.vs||0);
      const speed=Math.hypot(vx,vy);
      if(speed>.35){
        const direction=c.v<0?Math.PI:0;
        const desired=Math.atan2(vy,vx)-direction;
        let delta=Math.atan2(Math.sin(desired-c.a),Math.cos(desired-c.a));
        const turn=clamp(delta,-.025,.025);
        const a=c.a+turn;
        if(Math.abs(delta)<1.25&&clear(c,{x:c.x,y:c.y,a})){
          c.a=a;
          c.v=vx*Math.cos(a)+vy*Math.sin(a);
          c.vs=-vx*Math.sin(a)+vy*Math.cos(a);
        }
      }
    }
    if(clear(c,{x:c.x,y:c.y,a:c.a||0}))c.z=0;
    return {hit,nx,ny};
  }
  return {contacts,clear,recover,move,structures:()=>statics(getMap())};
}
const api={createWorld,structures,hull,makeHull,body,overlap};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window==='undefined')return;
if(typeof city==='undefined'||typeof updateCar!=='function')return;

function trees(map,x,y,r){
  const out=[];
  if(map.treeGrid){
    for(let gy=Math.floor((y-r)/64);gy<=Math.floor((y+r)/64);gy++)
      for(let gx=Math.floor((x-r)/64);gx<=Math.floor((x+r)/64);gx++)
        for(const t of map.treeGrid.get(gx+','+gy)||[])out.push(t);
  }else for(const t of map.trees||[])if(Math.abs(t.x-x)<r+5&&Math.abs(t.y-y)<r+5)out.push(t);
  for(const t of map.rocks||[])if(Math.abs(t.x-x)<r+t.r&&Math.abs(t.y-y)<r+t.r)out.push({x:t.x,y:t.y,r:t.r,rock:true});
  return out;
}
const world=createWorld(()=>city,{
  tile:TILE,water:T_WATER,bridge:typeof T_BRIDGE!=='undefined'?T_BRIDGE:9,
  trees,vehicles:()=>cars
});
const handles=c=>!!(c&&c.boat&&!c.dead&&!c.gone&&city&&city.world&&c.spec);

const measured=new WeakMap();
function measure(c){
  if(typeof carMeshes==='undefined'||typeof THREE==='undefined')return;
  const m=carMeshes.get(c);if(!m)return;
  const child=m.children[0];
  const key=(m.userData.assetReady?'asset:':'base:')+m.children.length;
  const old=measured.get(m);
  if(old&&old.key===key&&old.child===child){c.boatHull=old.hull;return;}
  m.updateMatrixWorld(true);
  const inv=m.matrixWorld.clone().invert(),box=new THREE.Box3();
  m.traverse(o=>{
    if(!o.isMesh||!o.geometry||o===m.userData.driver)return;
    let parent=o;
    while(parent&&parent!==m){if(parent===m.userData.driver)return;parent=parent.parent;}
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    const b=o.geometry.boundingBox.clone();
    b.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));
    box.union(b);
  });
  if(box.isEmpty())return;
  const h=makeHull(Math.min(-c.spec.len/2,box.min.x),Math.max(c.spec.len/2,box.max.x),
    Math.min(-c.spec.wid/2,box.min.z),Math.max(c.spec.wid/2,box.max.z));
  measured.set(m,{key,child,hull:h});c.boatHull=h;
}

function integrate(c,start,mx,my){
  const targetAngle=c.a;
  c.a=start.a;
  const result=world.move(c,mx,my,targetAngle-start.a);
  if(player?.car===c){player.x=c.x;player.y=c.y;}
  return result;
}
function begin(c){
  measure(c);
  const pose={x:c.x,y:c.y,a:c.a||0};
  if(!world.clear(c,pose)){
    if(world.recover(c)){c.v*=.5;c.vs=0;}
  }
  return {x:c.x,y:c.y,a:c.a||0};
}

const collisions=carCollisions;
carCollisions=function(){
  const before=new Map();
  for(const c of cars)if(handles(c)){
    const p={x:c.x,y:c.y,a:c.a||0};
    if(world.clear(c,p))before.set(c,p);
  }
  const result=collisions.apply(this,arguments);
  for(const c of cars)if(handles(c)){
    const p={x:c.x,y:c.y,a:c.a||0};
    if(!world.clear(c,p)){
      const prev=before.get(c);
      if(prev&&world.clear(c,prev))Object.assign(c,prev);
      else world.recover(c);
      c.v*=.5;c.vs*=.5;
    }
  }
  if(player?.car&&handles(player.car)){player.x=player.car.x;player.y=player.car.y;}
  return result;
};

const sync=syncCars;
syncCars=function(){
  if(city?.world)for(const c of cars)if(handles(c)){
    measure(c);
    const p={x:c.x,y:c.y,a:c.a||0};
    // Correct restored or displaced boats before drawing them.
    const last=c.boatChecked;
    if(!last||last.map!==city||last.x!==p.x||last.y!==p.y||last.a!==p.a||last.hull!==c.boatHull){
      if(!world.clear(c,p))world.recover(c);
      c.boatChecked={map:city,x:c.x,y:c.y,a:c.a,hull:c.boatHull};
    }
  }
  const result=sync.apply(this,arguments);
  if(city?.world)for(const [c,m] of carMeshes)if(handles(c)){
    m.position.x=c.x;m.position.z=c.y;m.position.y=.2;
    m.rotation.y=-c.a;
  }
  if(player?.car&&handles(player.car)){player.x=player.car.x;player.y=player.car.y;}
  return result;
};
window.level29BoatCollision={...api,...world,handles,begin,integrate};
})();

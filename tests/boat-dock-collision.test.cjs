'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

function setup(){
  const width=80,height=80,T=32;
  const tiles=new Array(width*height).fill(4);
  const city={
    world:true,width,height,g:tiles,trees:[],rocks:[],
    get(x,y){return x<0||y<0||x>=width||y>=height?0:tiles[y*width+x];},
    heightAt(){return 0;},
    creoleDistrict:{decks:[{x:800,y:800,w:400,h:24,height:3}],solids:[]}
  };
  const cars=[],events=[];
  const ctx={
    console,Math,Map,WeakMap,Set,window:{},city,cars,carMeshes:new Map(),
    TILE:T,T_WATER:4,T_BRIDGE:9,player:null,frame:1,parts:[],shake:0,
    up:{nitro:false},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
    rnd:()=>0,decal(){},damageCar(c,n){c.hp-=n;events.push('damage');},
    sfx(name){events.push(name);},explodeCar(){},
    moveCircle(c,dx,dy){c.x+=dx;c.y+=dy;return false;},
    tileAt(x,y){return city.get(Math.floor(x/T),Math.floor(y/T));},
    carCollisions(){},syncCars(){},buildCity(){},update(){}
  };
  vm.createContext(ctx);
  const game=read('public/game/game.js');
  const start=game.indexOf('function updateCar(c, input){');
  const end=game.indexOf('function carCollisions(){',start);
  assert.ok(start>=0&&end>start);
  vm.runInContext(game.slice(start,end),ctx);
  vm.runInContext(read('public/game/road-support.js'),ctx);
  vm.runInContext(read('public/game/boat-dock-collision.js'),ctx);
  function boat(x,y,a=0,type='boat'){
    const c={x,y,a,v:0,vs:0,z:0,type,boat:true,hp:140,maxHp:140,r:27,
      spec:{len:64,wid:26,max:8.8,acc:.2,grip:.55}};
    cars.push(c);return c;
  }
  return {ctx,city,cars,events,boat,physics:ctx.window.level29BoatCollision};
}

// Independent separating-axis check against the rendered hull bounds.
function corners(c){
  const h=require('../public/game/boat-dock-collision.js').hull(c);
  const co=Math.cos(c.a),si=Math.sin(c.a);
  return [[-1,-1],[-1,1],[1,-1],[1,1]].map(([u,v])=>{
    const x=h.ox+u*(h.hl-.5),y=h.oz+v*(h.hw-.5);
    return [c.x+co*x-si*y,c.y+si*x+co*y];
  });
}
function intersects(c,q){
  const a=corners(c),b=[[q.x,q.y],[q.x+q.w,q.y],[q.x+q.w,q.y+q.h],[q.x,q.y+q.h]];
  const axes=[[1,0],[0,1],[Math.cos(c.a),Math.sin(c.a)],[-Math.sin(c.a),Math.cos(c.a)]];
  return axes.every(([x,y])=>{
    const pa=a.map(p=>p[0]*x+p[1]*y),pb=b.map(p=>p[0]*x+p[1]*y);
    return Math.min(...pa)<Math.max(...pb)-.01&&Math.min(...pb)<Math.max(...pa)-.01;
  });
}
function drive(s,c,frames,input={thr:1,steer:0,brake:false},check=()=>{}){
  for(let i=0;i<frames;i++){s.ctx.frame++;s.ctx.updateCar(c,input);check(i);}
}

test('boats travel freely through open water',()=>{
  const s=setup(),c=s.boat(300,400);
  drive(s,c,60);
  assert.ok(c.x>450);
  assert.equal(c.y,400);
  assert.equal(c.hp,140);
});

test('full hull stops at a decorative dock built over water from every side',()=>{
  for(const [x,y,a] of [
    [1000,700,Math.PI/2],[1000,930,-Math.PI/2],
    [700,812,0],[1300,812,Math.PI]
  ]){
    const s=setup(),c=s.boat(x,y,a),dock=s.city.creoleDistrict.decks[0];
    drive(s,c,180,undefined,()=>assert.equal(intersects(c,dock),false));
    assert.ok(Math.hypot(c.x-x,c.y-y)>20,'boat should reach the dock');
    assert.equal(c.hp,140);
    assert.equal(s.events.includes('crash'),false);
    assert.equal(s.ctx.shake,0);
  }
});

test('head-on contact gives a gentle bounce and the boat can reverse away',()=>{
  const s=setup(),c=s.boat(1000,700,Math.PI/2);
  let bounced=false;
  drive(s,c,100,undefined,()=>{if(c.boatContact&&c.v<0)bounced=true;});
  assert.ok(bounced);
  const y=c.y;
  drive(s,c,90,{thr:-1,steer:0,brake:false});
  assert.ok(c.y<y-20);
});

test('angled approach slides along the dock and continues around its end',()=>{
  const s=setup(),c=s.boat(850,720,Math.PI/4),dock=s.city.creoleDistrict.decks[0];
  let contact=false;
  drive(s,c,260,undefined,()=>{
    assert.equal(intersects(c,dock),false);
    if(c.boatContact)contact=true;
  });
  assert.ok(contact);
  assert.ok(c.x>1200,'boat should glide past the end of the dock, got '+c.x);
  assert.equal(c.hp,140);
});

test('shoreline, bridge tiles and world boundaries contain the entire hull',()=>{
  const s=setup();
  for(let y=0;y<80;y++){
    s.city.g[y*80+40]=0;
    s.city.g[y*80+15]=9;
  }
  const a=s.boat(1150,400,0),b=s.boat(650,600,Math.PI);
  drive(s,a,160,undefined,()=>assert.equal(intersects(a,{x:1280,y:0,w:32,h:2560}),false));
  drive(s,b,160,undefined,()=>assert.equal(intersects(b,{x:480,y:0,w:32,h:2560}),false));
  const edge=setup(),c=edge.boat(200,300,Math.PI);
  drive(edge,c,160,undefined,()=>{for(const [x,y] of corners(c)){assert.ok(x>=69.99&&y>=69.99);}});
  const far=setup(),d=far.boat(2350,2400,Math.PI/2);
  drive(far,d,160,undefined,()=>{for(const [x,y] of corners(d)){assert.ok(x<=2490.01&&y<=2490.01);}});
});

test('large movements cannot tunnel through a narrow dock',()=>{
  const s=setup(),c=s.boat(1000,650,Math.PI/2);
  c.v=300;
  s.physics.move(c,0,300,0);
  assert.ok(c.y<800);
  assert.equal(intersects(c,s.city.creoleDistrict.decks[0]),false);
});

test('turning beside a dock does not swing the hull into it',()=>{
  const s=setup(),c=s.boat(1000,780,0),dock=s.city.creoleDistrict.decks[0];
  assert.ok(s.physics.clear(c,{x:c.x,y:c.y,a:c.a}));
  c.v=5;
  drive(s,c,100,{thr:1,steer:1,brake:false},()=>assert.equal(intersects(c,dock),false));
});

test('boats restored inside a dock are separated without being destroyed',()=>{
  const s=setup(),c=s.boat(1000,810,0);
  s.ctx.player={x:c.x,y:c.y,car:c};
  s.ctx.window.level29RoadSupport.validateBoats();
  assert.equal(intersects(c,s.city.creoleDistrict.decks[0]),false);
  assert.equal(!!c.dead,false);
  assert.equal(s.ctx.player.car,c);
  c.x=1000;c.y=810;c.z=8;
  s.ctx.syncCars();
  assert.equal(intersects(c,s.city.creoleDistrict.decks[0]),false);
});

test('marina piers and the moored Natchez riverboat are solid to boats',()=>{
  const s=setup();
  s.city.pier={x0:300,x1:700,y:400,width:96};
  s.city.natchezParcel={x:1400,y:1400,w:128,h:128};
  s.city.riverboatHub={entry:{x:1500,y:1900}};
  const structures=s.physics.structures();
  for(const q of structures){
    const c={x:q.x+q.w/2,y:q.y+q.h/2,a:0,boat:true,type:'boat',spec:{len:64,wid:26}};
    assert.equal(s.physics.clear(c,c),false);
  }
  const c=s.boat(1690,1800,Math.PI/2);
  drive(s,c,180,undefined,()=>assert.equal(intersects(c,{x:1549,y:1844,w:283,h:112}),false));
});

test('nearby boats remain separated and vehicle pushes cannot enter a dock',()=>{
  const s=setup(),a=s.boat(1000,650,Math.PI/2),b=s.boat(1000,740,0);
  drive(s,a,120,undefined,()=>{
    assert.equal(!!s.physics.overlap(s.physics.body(a),s.physics.body(b)),false);
  });
  const t=setup(),c=t.boat(1000,770,0);
  // Reinstall the wrapper around a simulated external vehicle push.
  const source=read('public/game/boat-dock-collision.js');
  t.ctx.carCollisions=function(){c.y=810;};
  vm.runInContext(source,t.ctx);
  t.ctx.carCollisions();
  assert.equal(c.y,770);
  assert.equal(intersects(c,t.city.creoleDistrict.decks[0]),false);
});

test('pedestrians and land vehicles retain their existing movement',()=>{
  const s=setup();
  const car=s.boat(1000,700,Math.PI/2);
  car.boat=false;car.type='sedan';
  s.city.g.fill(0);
  drive(s,car,30);
  assert.ok(car.y>700);
});

test('browser and bundled game load the boat collision fix',()=>{
  const index=read('public/game/index.html');
  assert.equal((index.match(/src="boat-dock-collision\.js/g)||[]).length,1);
  assert.ok(index.indexOf('boat-dock-collision.js')>index.indexOf('road-support.js'));
  const play=read('public/game/play.html');
  const scripts=[...play.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
  const bundled=scripts.filter(f=>!f.includes('..')&&fs.existsSync(path.join(root,'public/game',f)))
    .some(f=>f==='boat-dock-collision.js'||read('public/game/'+f).includes('=== boat-dock-collision.js ==='));
  assert.ok(bundled);
});

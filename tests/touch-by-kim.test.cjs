const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('three');
const M=require('../public/game/touch-by-kim-model.js'),S=require('../public/game/southern-venues.js'),D=require('../public/game/city-directory.js');
const b={x:320,y:384,w:160,h:192},hit=(x,y,r,s)=>{const a=Math.max(s.x,Math.min(x,s.x+s.w)),c=Math.max(s.y,Math.min(y,s.y+s.h));return (x-a)**2+(y-c)**2<r*r;};
test('salon has six chairs and radius-ten paths from entry to Kim, wash area and both station rows',()=>{
 const p=M.plan(b),start=[p.entry.x,p.entry.y-12],seen=new Set([start.join(',')]),q=[start];assert.equal(p.chairs.length,6);
 for(const s of p.solids){assert.ok(s.x>b.x&&s.x+s.w<b.x+b.w);assert.ok(s.y>b.y&&s.y+s.h<b.y+b.h);}
 for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy]of [[2,0],[-2,0],[0,2],[0,-2]]){const xx=x+dx,yy=y+dy,k=xx+','+yy;if(seen.has(k)||xx<b.x+13||xx>b.x+b.w-13||yy<b.y+13||yy>b.y+b.h-12||p.solids.some(s=>hit(xx,yy,10,s)))continue;seen.add(k);q.push([xx,yy]);}}
 for(const t of [p.service,{x:b.x+80,y:b.y+58},{x:b.x+46,y:b.y+108},{x:b.x+114,y:b.y+108}])assert.ok(q.some(([x,y])=>Math.hypot(x-t.x,y-t.y)<3),'unreachable '+JSON.stringify(t));
 assert.ok(!p.walls.some(s=>hit(p.entry.x,p.entry.y,10,s)));
});
test('reference-inspired fixtures use bounded instances, static mirrors and a separate removable roof',()=>{
 const m=M.build(T,b);assert.equal(m.root.position.x,b.x);assert.equal(m.root.position.z,b.y);assert.equal(m.roof.parent,m.root);assert.equal(m.door.parent,m.root);let calls=0,bottles=0;
 m.root.traverse(o=>{assert.ok(!o.isLight);if(!o.isMesh)return;calls++;assert.ok(o.userData.noBatch);if(o.isInstancedMesh){const matrix=new T.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);assert.ok(matrix.elements.every(Number.isFinite));}if(o.name==='Kim salon · products')bottles+=o.count;}});
 assert.equal(bottles,90);assert.ok(calls<=20,'draw-call budget '+calls);m.roof.visible=false;assert.equal(m.door.visible,true);assert.ok(m.root.children.some(o=>o.isInstancedMesh&&o.name==='Kim salon · mirror'));assert.doesNotMatch(fs.readFileSync('public/game/touch-by-kim-model.js','utf8'),/WebGLRenderTarget|Reflector|GLTFLoader|fetch\(/);
});
function runtime(){
 const width=80,height=80,g=new Uint8Array(width*height);for(let x=0;x<width;x++)g[32*width+x]=1;
 const city={world:true,width,height,g,buildings:[],features:[],venues:[],trees:[],rocks:[],pineTrees:[],parked:[],get:(x,y)=>g[y*width+x],heightAt:()=>0};let now=100,uses=0,builders=0,indexes=0;const toasts=[];
 const c={window:null,document:{hidden:false},THREE:T,city,cityGroup:new T.Group(),player:{x:0,y:0,car:null,dead:false},state:'play',TILE:32,T_LOT:6,T_WALK:2,T_ROAD:1,T_BRIDGE:9,performance:{now:()=>now},level29Southern:S,level29KimSalonModel:M,genCity:()=>city,buildVenue(){builders++;},update(){},serviceVenue(){uses++;},indexTrees(){indexes++;},terrainHeight:()=>2,insideVenue:(v,p)=>p.x>v.b.x+3&&p.x<v.b.x+v.b.w-3&&p.y>v.b.y+3&&p.y<v.b.y+v.b.h-3,
 createVenue(b,id,key){b.venue=id;return {b,id,key,doorX:b.x+b.w/2,doorY:b.y+b.h,furniture:[]};},addSign(g,text,w,h,x,y,z){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial());m.position.set(x,y,z);m.name=text;g.add(m);return m;},makeFigure(){const a=new T.Group(),body=new T.Group();a.add(body);a.userData={body,armL:new T.Object3D(),armR:new T.Object3D()};return a;},setFigureColors(){},poseFigure(m,x,y){m.position.set(x,0,y);},toast(t){toasts.push(t);}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/touch-by-kim.js','utf8'),c);return {c,city,toasts,tick(){now+=50;c.update();},get uses(){return uses;},get builders(){return builders;},get indexes(){return indexes;}};
}
test('road parcel registers exactly one enterable salon, preserves roads and exposes directory destination',()=>{
 const h=runtime(),{c,city}=h,road=city.g.slice();c.genCity();c.genCity();const v=city.touchByKim;assert.equal(city.venues.length,1);assert.equal(city.buildings.length,1);assert.equal(v.name,'Touch by Kim');assert.equal(v.open,true);assert.equal(v.doorW,48);assert.equal(h.indexes,1);assert.equal(v.colliderWalls.length,5);assert.equal(v.colliderDoor,null);
 for(let k=0;k<road.length;k++)if(road[k]===1)assert.equal(city.g[k],1);
 for(let y=v.doorY/32;y<32;y++)assert.equal(city.get(Math.floor(v.doorX/32),y),2);
 const found=D.search(D.entries(city),'Touch by Kim');assert.equal(found.length,1);assert.equal(found[0].name,v.name);
});
test('custom shell and animated Kim build once; talk works only alive, on foot, inside, in play and near reception',()=>{
 const h=runtime(),{c}=h;c.genCity();const v=c.city.touchByKim;c.buildVenue(v);c.buildVenue(v);assert.equal(h.builders,0);assert.equal(c.cityGroup.children.length,1);assert.equal(v.mesh.position.y,2);assert.equal(v.kim.userData.npcName,'Kim');assert.ok(v.mesh.getObjectByName('Touch by Kim'));assert.equal(v.roof.parent,v.mesh);
 const other={};c.buildVenue(other);assert.equal(h.builders,1);c.serviceVenue();assert.equal(h.uses,1);
 Object.assign(c.player,{x:v.stationX,y:v.stationY});assert.equal(c.serviceVenue(),true);assert.match(h.toasts.at(-1),/KIM.*TOUCH BY KIM/);assert.equal(h.uses,1);
 for(const [key,value]of [['car',{}],['dead',true]]){c.player[key]=value;c.serviceVenue();c.player[key]=key==='car'?null:false;}c.state='pause';c.serviceVenue();assert.equal(h.uses,4);
 c.state='play';h.tick();h.tick();const y=v.kim.userData.body.position.y;assert.notEqual(y,0);c.state='pause';h.tick();assert.equal(v.kim.userData.body.position.y,y);c.state='play';c.document.hidden=true;h.tick();assert.equal(v.kim.userData.body.position.y,y);
});
test('non-city maps are unchanged and authored salon assets load once after generic builders',()=>{
 const h=runtime();h.city.world=false;h.c.genCity();assert.equal(h.city.touchByKim,undefined);
 const html=fs.readFileSync('public/game/index.html','utf8');for(const file of ['touch-by-kim-model','touch-by-kim'])assert.equal((html.match(new RegExp('src="'+file+'\\.js','g'))||[]).length,1);assert.ok(html.indexOf('src="touch-by-kim-model.js')<html.indexOf('src="touch-by-kim.js'));assert.ok(html.indexOf('src="touch-by-kim.js')>html.indexOf('src="cast-dispatch.js'));
});
test('Kim builds and idles with the actual production character rig',()=>{
 const h=runtime(),{c}=h,raw=fs.readFileSync('public/game/fp.js','utf8');c.MAT={eye:new T.MeshBasicMaterial()};c.lam=color=>new T.MeshLambertMaterial({color});c.level29NPCAppearance=require('../public/game/npc-appearance.js');
 vm.runInContext(raw.slice(raw.indexOf('let FIG = null;'),raw.indexOf('function makeBoss(')),c);vm.runInContext(raw.slice(raw.indexOf('function poseFigure('),raw.indexOf('// ---------- Cars ----------')),c);
 c.genCity();const v=c.city.touchByKim;c.buildVenue(v);Object.assign(c.player,{x:v.stationX,y:v.stationY});h.tick();h.tick();v.mesh.updateMatrixWorld(true);v.kim.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));assert.equal(v.kim.userData.npcName,'Kim');assert.equal(c.serviceVenue(),true);
});
test('authored salon is excluded from delayed generic stock/finish and destructible furniture recovery',()=>{
 const h=runtime();h.c.genCity();const v=h.city.touchByKim;assert.deepEqual(require('../public/game/business-richness.js').plan(v),[]);
 for(const [file,pattern]of [['interior-runtime.js',/v\.mesh&&!v\.authoredSalon/],['interior-finish-runtime.js',/function register[^\n]+v\.authoredSalon/],['business-richness.js',/for\(const v of city\.venues\)\{if\(v\.authoredSalon\)continue/]])assert.match(fs.readFileSync('public/game/'+file,'utf8'),pattern);
});
test('salon graphics use deterministic bounded material maps and no new per-frame lights or reflection passes',()=>{
 const a=M.build(T,b),d=M.build(T,b),textures=new Set();let triangles=0;
 a.root.traverse(o=>{if(!o.isMesh)return;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.count||1);for(const k of ['map','bumpMap'])if(o.material[k])textures.add(o.material[k]);});
 assert.equal(textures.size,4);assert.ok(triangles<36000,'salon triangle budget: '+triangles);
 for(const t of textures){assert.equal(t.image.width,128);assert.equal(t.image.height,128);assert.equal(t.generateMipmaps,true);assert.ok(t.image.data.every(Number.isFinite));}
 const marble=a.root.getObjectByName('Kim salon · marble').material,other=d.root.getObjectByName('Kim salon · marble').material;
 assert.deepEqual(marble.map.image.data,other.map.image.data);assert.ok(marble.roughness<.4);assert.ok(a.root.getObjectByName('Kim salon · black').material.bumpMap);assert.equal(a.root.userData.salonFinish.textures,4);
});
test('arched mirrors, chandelier tiers and storefront relief stay independent of roof, doorway and walking aisle',()=>{
 const m=M.build(T,b),arches=m.root.children.filter(o=>o.isInstancedMesh&&o.geometry.type==='ExtrudeGeometry');assert.equal(arches.length,2);for(const o of arches)assert.equal(o.count,6);
 m.roof.visible=false;const gold=arches.find(o=>o.material.color.getHexString()==='bd9651');assert.ok(gold?.visible);assert.ok(m.root.children.some(o=>o.isInstancedMesh&&o.material.isMeshBasicMaterial&&o.count>=48));
 const glass=m.root.children.find(o=>o.name==='Kim salon · mirror'&&o.geometry.type==='BoxGeometry');assert.equal(glass.count,2);
 const matrix=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();for(let i=0;i<glass.count;i++){glass.getMatrixAt(i,matrix);matrix.decompose(p,q,scale);assert.ok(Math.abs(p.x-b.w/2)>30);assert.ok(p.y<39);}
 // Low front panels stop below the display window; no second full-height wall behind it.
 const black=m.root.children.find(o=>o.name==='Kim salon · black'&&o.geometry.type==='BoxGeometry');for(let i=0;i<black.count;i++){black.getMatrixAt(i,matrix);matrix.decompose(p,q,scale);if(p.z>b.h-3&&p.y<40)assert.ok(scale.y<20);}
});

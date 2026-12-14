const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('three');
const {limits}=require('../public/game/imported-assets');
const source=fs.readFileSync('public/game/imported-assets.js','utf8');
function cube(){return new T.Mesh(new T.BoxGeometry(2,2,2),new T.MeshStandardMaterial());}
function runtime(venues=[],configure=null){
 const events={},requests=[],scene=new T.Scene(),world=new T.Group();scene.add(world);
 const city={world:true,buildings:[],neighborhood:{homes:[]},venues,depthVenues:[],southernVenues:[],heightAt:()=>0};
 const c={window:null,THREE:T,BayouAssets:{GLTFLoader:class{loadAsync(url){return new Promise((resolve,reject)=>requests.push({url,resolve,reject}));}}},scene,cityGroup:world,city,vmScene:new T.Scene(),camera:new T.PerspectiveCamera(),player:{x:-200,y:0},state:'play',frame:0,level29Graphics:{quality:'low'},genCity:()=>city,buildingBox(b,h){const m=cube();m.position.set(b.x+b.w/2,h/2,b.y+b.h/2);return m;},buildVenue(v){v.mesh=new T.Group();v.mesh.add(cube());world.add(v.mesh);v.roof=cube();world.add(v.roof);const extra=cube();extra.name='places exterior';world.add(extra);v.extra=extra;},buildCity(){for(const v of venues)c.buildVenue(v);c.buildExtras?.();},makeCarMesh:()=>new T.Group(),syncViewModel(){},update(){c.frame++;},blockedCircle:()=>false,hitRect:()=>false,addEventListener(name,fn){events[name]=fn;},console:{warn(){}},renderer:{render(){}},render(){c.renderer.render(scene,c.camera);}};
 if(configure)configure(c);
 c.window=c;vm.createContext(c);vm.runInContext(source,c);c.genCity();c.buildCity();
 return {c,city,world,requests,events,api:c.level29ImportedAssets,tick(){c.frame+=10;c.update();},async resolveAll(){for(const req of requests.splice(0)){const t=new T.Group();t.add(cube());req.resolve({scene:t});}await new Promise(r=>setImmediate(r));}};
}
function venue(x=0){return {id:'bank',b:{x,y:0,w:100,h:100},doorX:x+50,doorY:100};}
test('visible imported venue replaces every separately owned procedural root, and entering restores intact interiors',async()=>{
 const v=venue(),h=runtime([v]);h.tick();await h.resolveAll();h.tick();const e=h.api.entries.find(e=>e.venue===v),interior=v.mesh,child=interior.children[0];
 assert.equal(e.asset.visible,true);for(const m of [v.mesh,v.roof,v.extra])assert.equal(m.visible,false,m.name);
 h.c.player={x:50,y:90};h.tick();assert.equal(e.asset.visible,false);assert.equal(e.lod?.visible||false,false);assert.equal(v.mesh.visible,true);assert.equal(v.mesh,interior);assert.equal(interior.children[0],child);
 h.c.player={x:-200,y:0};h.tick();assert.equal(v.mesh.visible,false);assert.equal(v.extra.visible,false);
});
test('LOD-only venue swaps immediately and late roof controllers cannot leak it into the world draw',async()=>{
 const v=venue(),h=runtime([v]);h.tick();const e=h.api.entries.find(e=>e.venue===v);e.lod=cube();e.g.add(e.lod);h.tick();
 assert.equal(e.lod.visible,true);assert.equal(v.roof.visible,false);
 h.c.renderer.render(h.c.scene,h.c.camera);v.roof.visible=true;h.c.render();assert.equal(v.roof.visible,false);
 h.c.player={x:50,y:80};h.c.render();assert.equal(e.lod.visible,false);assert.equal(v.mesh.visible,true);
});
test('procedural roots are owned before static merger runs, and untagged scenery still batches',()=>{
 const v=venue(),h=runtime([v]);const s=fs.readFileSync('public/game/gulf.js','utf8'),a=s.indexOf('function matSig('),b=s.indexOf('const prevBuild=buildCity;',a);vm.runInContext(s.slice(a,b),h.c);
 const street=cube();h.world.add(street);const roof=v.roof,wall=v.mesh.children[0];h.c.level29BatchStatic(h.world,[]);
 assert.equal(roof.parent,h.world);assert.equal(wall.parent,v.mesh);assert.equal(v.extra.parent,h.world);assert.equal(street.parent,null);
});
test('weapons and vehicles cannot consume building detail slots or trigger duplicate in-flight GLB requests',()=>{
 const h=runtime(),n=limits('low').resident;
 for(let i=0;i<n;i++){const host=h.api.placeholder(i%2?'pickup':'box-truck',{w:30,h:20,d:20});h.world.add(host);}
 h.world.add(h.api.placeholder('rifle',{w:4,h:7,d:23}));
 for(let i=0;i<n;i++){const host=h.api.placeholder('apartment',{w:100,h:288,d:100},{noFallback:true});host.position.x=200+i;h.world.add(host);}
 h.tick();assert.ok(h.requests.some(r=>r.url.endsWith('/apartment.glb')),'building detail must be queued despite nearer props');
 h.tick();const urls=h.requests.map(r=>r.url);assert.equal(new Set(urls).size,urls.length);
});
test('buildingBox procedural fallback never remains visible alongside full detail or LOD',()=>{
 const h=runtime(),b={x:10,y:20,w:100,h:80,uploadAsset:'apartment'},g=h.c.buildingBox(b,100);h.world.add(g);h.tick();const e=h.api.entries.find(e=>e.g===g);
 e.lod=cube();e.g.add(e.lod);h.tick();assert.equal(e.lod.visible,true);assert.equal(e.fallback.visible,false);
});
test('a streamed interior only hides the matching apartment, not every streamed building',async()=>{
 const h=runtime();for(const x of [0,300]){const b={x,y:0,w:100,h:100},g=h.api.placeholder('apartment',{w:100,h:100,d:100},{enterableRect:b,isStreamed:true,noFallback:true});g.position.x=x;h.world.add(g);const e=h.api.entries.at(-1);e.lod=cube();g.add(e.lod);}
 h.c.level29Streamed={active:{site:{b:h.api.entries[0].enterableRect}}};h.tick();assert.equal(h.api.entries[0].lod.visible,false);assert.equal(h.api.entries[1].lod.visible,true);
});

test('neighborhood apartments retain authored exteriors as failure fallback, with no gray placeholder box',()=>{
 const home={x:300,y:300,w:160,h:224,H:126,apartment:true};
 const text=fs.readFileSync('public/game/city-extension.js','utf8'),a=text.indexOf(' for(const h of c.neighborhood.homes){',text.indexOf('function build(){')),b=text.indexOf(' const B=c.highway.bounds',a);
 const h=runtime([],c=>{c.city.neighborhood.homes=[home];c.level29ResidentialExteriors=require('../public/game/residential-exteriors');c.buildExtras=()=>{c.c=c.city;c.root=new T.Group();c.cityGroup.add(c.root);vm.runInContext(text.slice(a,b),c);};});
 const e=h.api.entries.find(e=>e.enterableRect===home);
 assert.ok(e);assert.equal(e.fallback,null);const root=h.c.root.children[0];assert.ok(root.userData.residentialReference);assert.equal(root.visible,true);assert.equal(root.userData.importedLot,true);
 e.lod=cube();e.g.add(e.lod);h.tick();assert.equal(root.visible,false);assert.equal(e.lod.visible,true);
 h.c.player={x:home.x+30,y:home.y+30};h.tick();assert.equal(root.visible,true);assert.equal(e.lod.visible,false);
});
test('no shared world cornices or window depth are emitted for an imported block',()=>{
 const v={x:0,y:0,w:128,h:128,H:30,kind:'normal',uploadAsset:'warehouse'},text=fs.readFileSync('public/game/world.js','utf8');
 let boxes=0;const c={THREE:T,city:{buildings:[v]},batch:()=>({box(){boxes++;},finish(){}}),material:()=>new T.MeshStandardMaterial(),D:{id:'nola'},BH:2.4};vm.createContext(c);
 const a=text.indexOf('function architecturalDetails(group){'),b=text.indexOf('function ',a+10);vm.runInContext(text.slice(a,b),c);c.architecturalDetails(new T.Group());assert.equal(boxes,0);
 const detail=require('../public/game/world-visual-polish').buildDetail(T,[v],{stone:new T.MeshStandardMaterial(),metal:new T.MeshStandardMaterial()});assert.equal(detail.userData.buildings,0);assert.equal(detail.children.length,0);
});
test('raw cityGroup batches created by a venue stay in its owned root',()=>{
 const v=venue(),h=runtime([v]),text=fs.readFileSync('public/game/world.js','utf8'),a=text.indexOf('let sharedBatchCube=null;'),b=text.indexOf('function plane(',a);vm.runInContext(text.slice(a,b),h.c);
 // Simulate an underlying builder adding a direct world batch while the outer venue wrapper owns the lot.
 h.c.buildExtras=()=>{};
 const c={THREE:T,window:{level29ImportedAssets:{buildingLot:v.b,protectLot:h.api.protectLot}},cityGroup:h.world};vm.createContext(c);vm.runInContext(text.slice(a,b),c);
 const q=c.batch(h.world);q.box(10,30,10,50,15,50,new T.MeshStandardMaterial());q.finish();
 const own=h.world.children.find(o=>o.name==='Imported lot procedural batch');assert.ok(own?.userData.importedLot);assert.equal(own.children[0].isInstancedMesh,true);
});
test('load failure/eviction retain procedural fallback and page exit restores original root visibility',async()=>{
 const v=venue(),h=runtime([v]);h.tick();for(const req of h.requests.splice(0))req.reject(Error('offline'));await new Promise(r=>setImmediate(r));h.tick();assert.equal(v.mesh.visible,true);assert.equal(v.roof.visible,true);assert.equal(v.extra.visible,true);
 const m=runtime([venue()]);m.tick();await m.resolveAll();m.tick();assert.equal(m.city.venues[0].mesh.visible,false);
 m.c.camera.position.set(5000,0,5000);m.tick();assert.equal(m.api.resident.length,0); // available LOD still owns the exterior
 assert.equal(m.city.venues[0].mesh.visible,false);
 m.events.pagehide();assert.equal(m.city.venues[0].mesh.visible,true);assert.equal(m.city.venues[0].roof.visible,true);assert.equal(m.city.venues[0].extra.visible,true);
});
test('prop models and every selected building get independent bounded cache slots',async()=>{
 const h=runtime(),ids=['apartment','warehouse','abandoned','trust-bank','fresh-market','iron-gym','bayou-cafe','fire-station','police-station','safe-house'];
 for(const [i,id]of ids.entries()){const g=h.api.placeholder(id,{w:50,h:60,d:50});g.position.x=200+i*20;h.world.add(g);}
 for(const id of ['rifle','pickup','box-truck','wreck'])h.world.add(h.api.placeholder(id,{w:20,h:20,d:20}));
 for(let i=0;i<12;i++){h.tick();await h.resolveAll();}h.tick();
 for(const id of ids)assert.ok(h.api.resident.includes(id),id);for(const id of ['rifle','pickup','box-truck','wreck'])assert.ok(h.api.resident.includes(id),id);
 for(const e of h.api.entries){assert.ok(e.asset?.visible,e.id);assert.equal(e.fallback.visible,false);}
 assert.ok(h.api.resident.length<=limits('low').resident+4);
});

test('late building-kit city pass cannot add a sibling envelope over an upgraded venue',()=>{
 const text=fs.readFileSync('public/game/building-kit.js','utf8'),a=text.indexOf('function kitCity(){'),b=text.indexOf('window.level29BuildingKit=',a);let rays=0;
 const c={THREE:T,city:{buildings:[{x:0,y:0,w:128,h:128,H:30,kind:'normal',importedReplacement:true}]},cityGroup:new T.Group(),registry:[],KINDS:new Set(['normal']),BH:2.4,hash:()=>0,decorate(){throw Error('upgraded lot should not be decorated');},window:{level29BuildingKit:{}}};
 c.THREE={...T,Raycaster:class{set(){}intersectObject(){rays++;return [{point:{y:72}}];}}};vm.createContext(c);vm.runInContext(text.slice(a,b),c);c.kitCity();assert.equal(rays,0);assert.equal(c.cityGroup.children.length,0);
});

test('rebuilding restores old roots, registers fresh lot roots and rejects old GLB completions',async()=>{
 const v=venue(),h=runtime([v]);h.tick();const old=v.mesh,oldRequests=h.requests.splice(0);h.c.buildCity();assert.equal(old.visible,true);assert.notEqual(v.mesh,old);
 for(const req of oldRequests){const root=new T.Group();root.add(cube());req.resolve({scene:root});}await new Promise(r=>setImmediate(r));assert.equal(h.api.resident.length,0);
 h.tick();await h.resolveAll();h.tick();const e=h.api.entries.find(e=>e.venue===v);assert.equal(e.asset.visible,true);assert.equal(v.mesh.visible,false);
});
test('door proximity swaps before the next ten-tick stream pass and preserves unrelated props and entry data',async()=>{
 const v=venue(),h=runtime([v]),door={x:v.doorX,y:v.doorY};h.tick();await h.resolveAll();h.tick();const e=h.api.entries.find(e=>e.venue===v);
 h.c.player={x:50,y:140};h.c.render();assert.equal(e.asset.visible,false);assert.equal(e.lod.visible,false);assert.equal(v.mesh.visible,true);assert.deepEqual({x:v.doorX,y:v.doorY},door);
 h.c.player={x:-200,y:0};h.c.render();assert.equal(e.asset.visible,true);assert.equal(v.mesh.visible,false);
});

const {test}=require('node:test'),assert=require('node:assert/strict'),T=require('three'),fs=require('node:fs'),P=require('../public/game/anthony-presence');
function actor(){const m=new T.Group();m.userData={body:new T.Group(),head:new T.Group(),armL:new T.Group(),armR:new T.Group(),legL:new T.Group(),legR:new T.Group()};m.position.set(100,7,200);return m;}
test('Anthony breathes, shifts weight and turns toward nearby player without moving his feet or contact position',()=>{
 const m=actor(),p=P.create(),pos=m.position.clone();p.update(m,.05,{player:{x:140,y:200},home:{x:100,y:200},talking:true});const first=m.userData.head.rotation.y;
 for(let i=0;i<100;i++)p.update(m,.05,{player:{x:140,y:200},home:{x:100,y:200},talking:true});
 assert.ok(m.position.equals(pos));assert.equal(m.userData.body.position.y,0);assert.notEqual(m.userData.head.rotation.y,first);assert.ok(Math.abs(m.rotation.y)<.01);assert.ok(Math.abs(m.userData.armR.rotation.z)>=.07);assert.equal(m.userData.legL.rotation.z,0);
});
test('static uploaded Anthony uses bounded transforms without changing shared geometry, material or mesh count',()=>{
 const m=actor(),ref=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(3,23,3).translate(0,11.5,0),new T.MeshStandardMaterial());ref.add(mesh);m.add(ref);m.userData.referenceModel=ref;ref.rotation.y=Math.PI/2;ref.scale.set(1.1,1.2,1.1);const geometry=mesh.geometry,material=mesh.material,pos=m.position.clone(),p=P.create();let changed=false;
 for(let i=0;i<1000;i++){p.update(m,.05,{player:{x:100,y:240},home:{x:100,y:200}});assert.ok(ref.scale.y>=1.2*.994&&ref.scale.y<=1.2*1.006);assert.ok(Math.abs(ref.rotation.z)<=.009);changed ||= ref.scale.y!==1.2;}
 assert.ok(changed);assert.ok(m.position.equals(pos));assert.equal(ref.position.y,0);assert.equal(mesh.geometry,geometry);assert.equal(mesh.material,material);assert.equal(ref.children.length,1);
});
test('pause freezes presence, combat keeps ownership of the counterattack pose, and replacement models do not compound',()=>{
 const m=actor(),p=P.create();m.userData.referenceModel=new T.Group();p.update(m,.05,{});const model=m.userData.referenceModel,scale=model.scale.clone(),rotation=model.rotation.clone();p.update(m,0,{});assert.ok(model.scale.equals(scale));assert.ok(model.rotation.equals(rotation));
 m.rotation.y=2;m.userData.armR.rotation.z=-1.2;p.update(m,.05,{combat:true});assert.equal(m.rotation.y,2);assert.equal(m.userData.armR.rotation.z,-1.2);
 const replacement=new T.Group();replacement.scale.setScalar(2);m.userData.referenceModel=replacement;p.update(m,.05,{});assert.ok(replacement.scale.y>1.98&&replacement.scale.y<2.02);
});
test('angle interpolation takes the shortest arc and clamps elapsed time; gesture amplitudes remain restrained',()=>{
 const start=Math.PI-.01,target=-Math.PI+.01;assert.ok(P.turn(start,target,.05)>start);assert.equal(P.turn(1,2,0),1);assert.equal(P.turn(1,2,10),P.turn(1,2,.05));
 for(let t=0;t<100;t+=.1){const m=P.motion(t,true);assert.ok(Math.abs(m.breath)<=.006);assert.ok(Math.abs(m.sway)<=.009);assert.ok(m.gesture>=0&&m.gesture<=.22);}
});
test('production loads presence before Anthony story and only advances visible active gameplay',()=>{
 const html=fs.readFileSync('public/game/index.html','utf8'),s=fs.readFileSync('public/game/anthony-story.js','utf8');assert.ok(html.indexOf('src="anthony-presence.js')<html.indexOf('src="anthony-story.js'));assert.ok(s.indexOf("if(state!=='play')return")<s.indexOf('presence?.update'));assert.ok(s.includes('ant.visible&&!document.hidden&&!window.bayouAdActive'));assert.ok(s.includes('combat:progress.step===9&&!failed'));
});

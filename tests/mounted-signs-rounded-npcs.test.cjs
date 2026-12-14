const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const T=require('three');
const R=require('../public/game/riverboat-reference');

function sign(g,text,w,h,x,y,z){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial());m.name=text;m.position.set(x,y,z);g.add(m);return m;}
test('Natchez company signs sit within both cabin walls and rotate with the boat',()=>{
 const boat=R.buildExterior(T,{x:1000,y:2000},{label:sign});
 const names=boat.children.filter(o=>o.name==='NATCHEZ SHRIMP CO.');assert.equal(names.length,2);
 for(const m of names){const box=new T.Box3().setFromObject(m);assert.ok(box.min.y>=11.5&&box.max.y<=36.5);assert.ok(m.geometry.parameters.width<=204);assert.ok(Math.abs(Math.abs(m.position.z)-40.5)<=.31);assert.equal(m.rotation.y,m.position.z<0?Math.PI:0);}
 boat.updateMatrixWorld(true);const p=new T.Vector3();names[0].getWorldPosition(p);assert.ok(p.distanceTo(boat.position)<100);
});
test('the dock no longer draws an overhead company billboard',()=>{
 const source=fs.readFileSync('public/game/boomcity.js','utf8');
 const c={THREE:T,T:32,PIER:{x0:118,x1:120,y0:80,y1:82},CAPTAIN:{x:3808,y:2608},lam:color=>new T.MeshBasicMaterial({color}),geoBox:(w,h,d)=>new T.BoxGeometry(w,h,d),put(g,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;},signPlane:sign,makeFigure:()=>new T.Group(),setFigureColors(){},poseFigure(){}};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function buildDock(){'),source.indexOf('const prevBuild=buildCity;')),c);
 const g=c.buildDock();assert.equal(g.children.some(o=>o.name==='NATCHEZ SHRIMP CO.'),false);assert.ok(g.getObjectByName('Natchez captain'));
});
test('keeper and medic placards fit the solid kiosk faces instead of hovering above them',()=>{
 const source=fs.readFileSync('public/game/zoo-base-activities.js','utf8'),z={x:100,y:200,solids:[],referenceLandscape:true},b={x:1000,y:2000,w:800,h:800,command:{x:1400,y:2300}},scene=new T.Group();
 const c={THREE:T,city:{zoo:z,militaryBase:b,militarySolids:[]},cityGroup:scene,level29InteriorModels:{material:color=>new T.MeshBasicMaterial({color}),box(g,w,h,d,x,y,z,m){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);g.add(mesh);}},addSign:sign,window:{},activity:null,range:[],root:null};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('function build(){'),source.indexOf('function action(){')),c);c.build();
 const signs=[];scene.traverse(o=>{if(o.geometry?.type==='PlaneGeometry')signs.push(o);});
 const keeper=signs.filter(o=>/KEEPER FIELD|WILDLIFE CONSERVATION/.test(o.name));assert.equal(keeper.length,2);
 for(const m of keeper){assert.ok(m.geometry.parameters.width<=40);assert.ok(m.position.y+m.geometry.parameters.height/2<=16);assert.ok(m.position.y-m.geometry.parameters.height/2>=0);assert.equal(m.position.z,z.y+(m.name.startsWith('KEEPER')?590:320)+5.2);}
 const medic=signs.find(o=>o.name.startsWith('FIELD MEDIC'));assert.ok(medic.geometry.parameters.width<=90);assert.ok(medic.position.y+medic.geometry.parameters.height/2<=26);
});
test('business HUD no longer projects or raycasts company names, but keeps nearby service instructions',()=>{
 const source=fs.readFileSync('public/game/expansion.js','utf8');let base=0,instructions=0;
 const c={fpHUD(){base++;},player:{},city:{venues:[{short:'SHOP'}]},state:'play',nearStation:()=>({id:'safe',col:'#fff'}),nearDoor:()=>null,venueSave:{owned:[]},SW:1280,SH:800,cx:{fillRect(){}},hudText(){instructions++;},project(){throw Error('floating company projection');},venueLabelVisible(){throw Error('city raycast');}};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('const _expFpHUD=fpHUD;'),source.indexOf('// -------- Missing HTML')),c);c.fpHUD(false);assert.equal(base,1);assert.equal(instructions,1);
});
test('rounded body profiles are shared, smooth, bounded and add no character meshes',()=>{
 const source=fs.readFileSync('public/game/fp.js','utf8');const c={THREE:T,window:{},MAT:{eye:new T.MeshBasicMaterial()},lam:color=>new T.MeshLambertMaterial({color})};
 vm.createContext(c);vm.runInContext(source.slice(source.indexOf('let FIG = null;'),source.indexOf('function makeBoss(')),c);
 const a=c.makeFigure(false),b=c.makeFigure(false),u=a.userData,v=b.userData;
 assert.equal(u.torso.geometry.type,'LatheGeometry');assert.equal(u.torso.geometry,v.torso.geometry);
 for(const [part,other]of [[u.torso,v.torso],[u.legL.children[0],v.legL.children[0]],[u.armL.children[0],v.armL.children[0]]]){assert.equal(part.geometry,other.geometry);assert.ok(part.geometry.index.count/3<=200);assert.ok(part.geometry.attributes.normal.array.every(Number.isFinite));}
 assert.equal(u.legL.children[2].geometry.type,'SphereGeometry');
 const bounds=new T.Box3().setFromObject(a);assert.ok(bounds.min.y>=-.1&&bounds.max.y<23);
 let meshes=0;a.traverse(o=>{if(o.isMesh)meshes++;});assert.equal(meshes,46);
 // Profile radius varies between waist/chest and rolls into the neck opening.
 const radii=u.torso.geometry.parameters.points.map(p=>p.x);assert.ok(new Set(radii).size>4);
});

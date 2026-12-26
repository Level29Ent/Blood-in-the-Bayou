const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),T=require('three');
const F=require('../public/game/realistic-firearms');
const root=path.join(__dirname,'../public/game');

test('every firearm has detailed geometry, PBR materials and valid grip and muzzle sockets',()=>{
 for(const id of ['pistol','revolver29','shotgun','tactical12','smg','carbine','marksman','m240','rpg','nolaFlame','anti50'])assert.ok(F.IDS.includes(id),id);
 assert.ok(!F.IDS.includes('molotov')&&!F.IDS.includes('bat'));
 for(const id of F.IDS){
  const held=F.create(T,id),first=F.create(T,id,{firstPerson:true}),s=held.userData.weaponSockets;
  assert.equal(held.userData.firearm,id);
  assert.ok(s.grip&&s.support&&s.muzzle,id);
  assert.ok(s.muzzle[2]<s.grip[2],id+' points forward');
  const box=new T.Box3().setFromObject(held);
  assert.ok(Math.abs(box.min.z-s.muzzle[2])<.2,id+' muzzle is at the front tip: '+box.min.z+' vs '+s.muzzle[2]);
  let triangles=0;
  held.traverse(o=>{
   if(!o.isMesh)return;
   assert.ok(o.material.isMeshStandardMaterial,id);
   const p=o.geometry.attributes.position,n=o.geometry.attributes.normal;
   for(let i=0;i<p.array.length;i++)assert.ok(Number.isFinite(p.array[i])&&Number.isFinite(n.array[i]),id);
   triangles+=p.count/3;
   assert.ok(!o.userData.firstPersonOnly,id);
  });
  assert.ok(triangles>500&&triangles<15000,id+' triangles '+triangles);
  assert.ok(first.getObjectByName('first-person gripping hands'),id);
  assert.ok(!held.getObjectByName('first-person gripping hands'),id);
 }
});

test('legacy firearm wrappers preserve socket positions and forward direction',()=>{
 for(const id of F.IDS){
  const w=F.wrapped(T,id,{firstPerson:true});w.updateMatrixWorld(true);
  const inner=w.children[0];
  for(const key of ['grip','support','muzzle']){
   const a=inner.localToWorld(new T.Vector3(...inner.userData.weaponSockets[key]));
   const b=w.localToWorld(new T.Vector3(...w.userData.weaponSockets[key]));
   assert.ok(a.distanceTo(b)<1e-6,id+' '+key);
  }
  const forward=new T.Vector3(0,0,-1).applyQuaternion(inner.getWorldQuaternion(new T.Quaternion()));
  assert.ok(forward.distanceTo(new T.Vector3(1,0,0))<1e-6,id);
 }
});

test('game loads realistic firearms before the arsenal and alignment after the character modules',()=>{
 const h=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const at=n=>{const i=h.indexOf('src="'+n);assert.ok(i>=0,n);return i;};
 assert.ok(at('realistic-firearms.js')<at('arsenal-visuals.js'));
 for(const n of ['animated-player.js','third-person.js','weapon-tracers.js','nola-equipment.js','progression-systems.js'])assert.ok(at(n)<at('weapon-alignment.js'),n);
});

'use strict';
// Showroom signature preview: a scale-model turntable in the Bonnie De Vette showroom that cycles through
// the garage vehicles and the fleet types that carry signature coachwork. Display only: it adds no driveable
// car, no inventory and no lights, and builds one model at a time while the player is near the showroom.
(function(){
if(typeof window==='undefined'||typeof makeCar!=='function')return;
const SCALE=.46,CYCLE=420,NEAR=520;
const S={group:null,model:null,label:null,spin:0,index:0,timer:0,venue:null,ids:null,tex:null};
function ids(){
  if(S.ids)return S.ids;const all=window.level29Cars?.signatureIds?.()||[];
  S.ids=all.filter(id=>typeof CAR_SPECS!=='undefined'&&CAR_SPECS[id]);return S.ids;
}
function labelTexture(text){
  const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');
  g.fillStyle='#163449';g.fillRect(0,0,512,96);g.fillStyle='#ebc17a';g.fillRect(0,0,512,6);
  g.fillStyle='#e9e9df';g.textAlign='center';g.font='bold 44px sans-serif';g.fillText(text,256,62,490);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;
}
function dispose(o){o.traverse(x=>{if(x.geometry&&!x.geometry.userData?.shared)x.geometry.dispose?.();});}
function setup(v){
  const p=level29BonnieShowroom.plan(v.b).preview;if(!p||!v.mesh)return false;
  const cx=p.x+p.w/2,cz=p.y+p.h/2,g=new THREE.Group();g.name='Showroom signature preview';g.position.set(cx,0,cz);g.userData.noBatch=true;
  const stone=new THREE.MeshStandardMaterial({color:'#d9d6cb',roughness:.5}),dark=new THREE.MeshStandardMaterial({color:'#1b2a33',roughness:.4,metalness:.3}),gold=new THREE.MeshStandardMaterial({color:'#ebc17a',metalness:.7,roughness:.3});
  const base=new THREE.Mesh(new THREE.CylinderGeometry(14,15,2.4,32),stone);base.position.y=1.5;g.add(base);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(14.2,.35,6,40).rotateX(Math.PI/2),gold);ring.position.y=2.7;g.add(ring);
  const top=new THREE.Mesh(new THREE.CylinderGeometry(13.4,13.4,.3,32),dark);top.position.y=2.8;g.add(top);
  const turn=new THREE.Group();turn.position.y=3;g.add(turn);S.turn=turn;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(26,5),new THREE.MeshBasicMaterial({map:labelTexture('SIGNATURE GARAGE'),toneMapped:false}));board.position.set(0,19,-p.h/2+1.5);g.add(board);S.board=board;
  v.mesh.add(g);S.group=g;S.venue=v;return true;
}
function show(index){
  const list=ids();if(!list.length)return;const id=list[index%list.length],spec=CAR_SPECS[id];
  if(S.model){S.turn.remove(S.model);dispose(S.model);S.model=null;}
  const car=makeCar(0,0,0,id);car.col=(spec.cols&&spec.cols[0])||car.col;
  const mesh=makeCarMesh(car);mesh.scale.setScalar(SCALE);mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);
  S.turn.add(mesh);S.model=mesh;
  if(S.board.material.map)S.board.material.map.dispose();
  S.board.material.map=labelTexture((spec.name||id).toUpperCase());S.board.material.needsUpdate=true;
}
function tick(){
  if(typeof city==='undefined'||!city?.venues||typeof player==='undefined'||!['play','pause'].includes(state))return;
  const v=city.venues.find(x=>x.id==='showroom'&&x.referenceBonnie&&x.mesh);
  if(!v){S.group=null;S.venue=null;return;}
  if(S.venue!==v||!S.group||S.group.parent!==v.mesh){S.group=null;S.model=null;if(!setup(v))return;S.timer=CYCLE;}
  const b=v.b,near=player.x>b.x-NEAR&&player.x<b.x+b.w+NEAR&&player.y>b.y-NEAR&&player.y<b.y+b.h+NEAR;
  S.group.visible=near;if(!near)return;
  if(++S.timer>=CYCLE||!S.model){S.timer=0;show(S.index++);}
  S.spin+=.012;S.turn.rotation.y=S.spin;
}
window.level29ShowroomPreview={state:S,tick};
if(typeof syncDynamic==='function'){const base=syncDynamic;syncDynamic=function(){const r=base.apply(this,arguments);try{tick();}catch(e){if(!tick.warned){tick.warned=true;console.warn('Showroom preview skipped',e);}}return r;};}
})();

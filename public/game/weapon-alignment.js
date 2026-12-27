'use strict';
// Align firearm sockets, both hands, aiming direction and muzzle effects.
(function(){
if(typeof window==='undefined')return;
const T=THREE,V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
const saved=new Map();
let lastShot=null,debug=null;
const smoke=[];
const world=o=>o.getWorldPosition(V());
function bone(inst,n){return inst.root.getObjectByName('mixamorig'+n)||inst.root.getObjectByName('mixamorig:'+n);}
function remember(o){if(o&&!saved.has(o))saved.set(o,o.quaternion.clone());}
function restore(){for(const [o,q] of saved)o.quaternion.copy(q);saved.clear();}
function setWorldQ(o,q){
 o.parent.updateWorldMatrix(true,false);
 const p=o.parent.getWorldQuaternion(Q());
 o.quaternion.copy(p.invert().multiply(q));o.updateMatrixWorld(true);
}
function point(o,child,target){
 remember(o);o.updateWorldMatrix(true,true);
 const a=world(o),from=world(child).sub(a),to=target.clone().sub(a);
 if(from.lengthSq()<1e-10||to.lengthSq()<1e-10)return;
 const d=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());
 setWorldQ(o,d.multiply(o.getWorldQuaternion(Q())));
}
function palm(inst,side){
 const h=bone(inst,side+'Hand'),m=bone(inst,side+'HandMiddle1');
 const p=world(h);if(m)p.lerp(world(m),.55);return p;
}
function solve(inst,side,target,pole,poseHand=null){
 const upper=bone(inst,side+'Arm'),fore=bone(inst,side+'ForeArm'),hand=bone(inst,side+'Hand');
 if(!upper||!fore||!hand)return;
 remember(upper);remember(fore);remember(hand);
 for(let iteration=0;iteration<3;iteration++){
  inst.model.updateMatrixWorld(true);
  const S=world(upper),E=world(fore),H=world(hand);
  const offset=palm(inst,side).sub(H);
  const wrist=target.clone().sub(offset);
  const l1=S.distanceTo(E),l2=E.distanceTo(H);
  const dir=wrist.clone().sub(S);let d=dir.length();
  if(d<1e-6)return;
  dir.normalize();d=Math.max(Math.abs(l1-l2)+.001,Math.min(d,l1+l2-.001));
  const along=(l1*l1-l2*l2+d*d)/(2*d);
  const height=Math.sqrt(Math.max(0,l1*l1-along*along));
  const bend=pole.clone().addScaledVector(dir,-pole.dot(dir));
  if(bend.lengthSq()<1e-8)bend.set(0,-1,0);
  bend.normalize();
  const elbow=S.clone().addScaledVector(dir,along).addScaledVector(bend,height);
  point(upper,fore,elbow);
  point(fore,hand,S.clone().addScaledVector(dir,d));
  // Orient the palm around the grip, or keep an unrigged wrist in line with the forearm.
  const mid=bone(inst,side+'HandMiddle1');
  if(poseHand){poseHand();}
  else if(mid){
   const h=world(hand),f=h.clone().sub(world(fore)).normalize();
   point(hand,mid,h.add(f));
  }
 }
}
function canonicalQuaternion(w){
 const q=w.getWorldQuaternion(Q());
 if(w.userData.legacyForwardX)q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2));
 return q;
}
function basis(primary,secondary){
 const y=primary.clone().normalize();
 const x=secondary.clone().addScaledVector(y,-secondary.dot(y));
 if(x.lengthSq()<1e-8)x.set(1,0,0).addScaledVector(y,-y.x);
 x.normalize();
 const z=new T.Vector3().crossVectors(x,y).normalize();
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
}
function orientHand(inst,side,cq,one){
 const h=bone(inst,side+'Hand'),m=bone(inst,side+'HandMiddle1');
 const idx=bone(inst,side+'HandIndex1'),pk=bone(inst,side+'HandPinky1');
 if(!h||!m||!idx||!pk)return;
 remember(h);h.updateWorldMatrix(true,true);
 const current=basis(world(m).sub(world(h)),world(idx).sub(world(pk)));
 let primary,secondary;
 if(side==='Right'){primary=new T.Vector3(-.3,.12,-1);secondary=new T.Vector3(0,1,-.1);}
 else if(one){primary=new T.Vector3(.35,.1,-1);secondary=new T.Vector3(0,1,0);}
 else{primary=new T.Vector3(1,.08,-.4);secondary=new T.Vector3(0,0,-1);}
 const desired=cq.clone().multiply(basis(primary,secondary));
 setWorldQ(h,desired.multiply(current.invert()).multiply(h.getWorldQuaternion(Q())));
}
function curlFingers(inst,side,cq,one){
 let dirs;
 if(side==='Right')dirs=[[-.65,0,-.76],[-.98,0,.2],[-.25,0,.97]];
 else if(one)dirs=[[.65,0,-.76],[.98,0,.2],[.25,0,.97]];
 else dirs=[[.92,.35,-.18],[.35,.93,-.08],[-.65,.75,0]];
 for(const finger of ['Index','Middle','Ring','Pinky']){
  for(let j=1;j<=3;j++){
   const b=bone(inst,side+'Hand'+finger+j),next=bone(inst,side+'Hand'+finger+(j+1));
   if(!b||!next)continue;
   let d=new T.Vector3(...dirs[j-1]);
   if(side==='Right'&&finger==='Index')d=new T.Vector3(-.15,0,-1);
   point(b,next,world(b).add(d.applyQuaternion(cq)));
  }
 }
 for(let j=1;j<=3;j++){
  const b=bone(inst,side+'HandThumb'+j),next=bone(inst,side+'HandThumb'+(j+1));
  if(!b||!next)continue;
  const d=side==='Right'?new T.Vector3(-.25,.15,-1):one?new T.Vector3(.25,.15,-1):new T.Vector3(-.1,.65,-.75);
  point(b,next,world(b).add(d.applyQuaternion(cq)));
 }
}
function forwardLocal(w){return w.userData.legacyForwardX?new T.Vector3(1,0,0):new T.Vector3(0,0,-1);}
function orientation(w,dir){
 const m=new T.Matrix4();
 // Matrix4.lookAt creates a camera orientation whose local -Z points toward target.
 m.lookAt(V(),dir,new T.Vector3(0,1,0));
 const q=new T.Quaternion().setFromRotationMatrix(m);
 if(w.userData.legacyForwardX)q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2));
 return q;
}
function muzzleLocal(w){
 const s=w.userData.weaponSockets,p=new T.Vector3(...s.muzzle);
 if(w.userData.muzzleExtension)p.addScaledVector(forwardLocal(w),w.userData.muzzleExtension);
 return p;
}
function held(){
 const inst=window.level29AnimatedPlayer?.instance;
 if(inst?.model.visible)return window.level29AnimatedPlayer.heldWeapon||null;
 if(window.level29ThirdPerson?.active)return window.level29ThirdPerson.heldWeapon||null;
 return null;
}
function viewModel(){
 if(!vmScene)return null;
 return vmScene.children.find(o=>o.visible&&o.userData.firearm===curW&&o.userData.weaponSockets)||null;
}
function aimDirection(){
 const firing=!!(mouse.down||keys.f||keys.j||touch.shoot||player.flash>0);
 const yaw=firing&&Number.isFinite(player.aim)?player.aim:view.yaw;
 const pitch=Math.max(-1.1,Math.min(1.1,view.pitch||0));
 return new T.Vector3(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch));
}
function setWorldTransform(w,p,q,scale){
 const parent=w.parent;parent.updateWorldMatrix(true,false);
 const m=new T.Matrix4().compose(p,q,new T.Vector3(scale,scale,scale));
 m.premultiply(parent.matrixWorld.clone().invert());
 m.decompose(w.position,w.quaternion,w.scale);w.updateMatrixWorld(true);
}
function thirdPerson(){
 debug=null;
 if(!player||player.dead||player.car||!window.level29ThirdPerson?.active)return;
 const w=held();if(!w||!w.userData.weaponSockets||w.userData.firearm!==curW)return;
 const s=w.userData.weaponSockets,dir=aimDirection();
 const flat=new T.Vector3(dir.x,0,dir.z).normalize(),right=new T.Vector3(-flat.z,0,flat.x);
 const inst=window.level29AnimatedPlayer?.instance;
 const scale=s.oneHanded?.66:curW==='rpg'?.36:curW==='anti50'||curW==='sniper29'||curW==='marksman'?.38:.44;
 const q=orientation(w,dir);
 const grip=new T.Vector3(...s.grip);
 if(inst?.model.visible){
  const ru=bone(inst,'RightArm'),lu=bone(inst,'LeftArm'),rh=bone(inst,'RightHand');
  if(!ru||!lu||!rh)return;
  inst.model.updateMatrixWorld(true);
  // Turn the upper torso with the aim while retaining the lower-body animation.
  const spine=bone(inst,'Spine2');
  if(spine){
   remember(spine);
   const across=world(ru).sub(world(lu));across.y=0;
   if(across.lengthSq()>1e-6){
    across.normalize();
    const angle=Math.atan2(across.clone().cross(right).y,across.dot(right));
    // Vector cross product y = z1*x2 - x1*z2; rotation about +Y has opposite sign.
    const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-angle);
    // Determine the signed rotation from the actual vectors.
    const desired=right.clone();
    const signed=Math.atan2(new T.Vector3().crossVectors(across,desired).y,across.dot(desired));
    turn.setFromAxisAngle(new T.Vector3(0,1,0),signed);
    setWorldQ(spine,turn.multiply(spine.getWorldQuaternion(Q())));
   }
  }
  const R=world(ru),L=world(lu),center=R.clone().add(L).multiplyScalar(.5);
  const recoil=Math.min(.35,Math.max(0,view.kick||0)*.12);
  let target;
  if(s.oneHanded){
   target=center.clone().addScaledVector(right,.65).addScaledVector(flat,4.5-recoil);
   target.y-=.65;
  }else{
   target=center.clone().addScaledVector(right,1.05).addScaledVector(flat,2.25-recoil);
   target.y-=curW==='rpg'?.25:1.35;
  }
  if(curW==='rpg')target.y+=.25;
  // Converge on the same distant aim point, accounting for the shoulder offset.
  const aimPoint=center.clone().addScaledVector(dir,160);
  const weaponDir=aimPoint.sub(target).normalize();
  q.copy(orientation(w,weaponDir));

  const rightPole=right.clone().multiplyScalar(.8).add(new T.Vector3(0,-1,0)).addScaledVector(flat,-.25);
  const cq=q.clone();
  if(w.userData.legacyForwardX)cq.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2));
  const rightPose=()=>orientHand(inst,'Right',cq,s.oneHanded);
  const leftPose=()=>orientHand(inst,'Left',cq,s.oneHanded);
  const rightOffset=(curW==='revolver29'?new T.Vector3(.48,.05,.08):new T.Vector3(.72,0,.12)).multiplyScalar(scale).applyQuaternion(cq);
  const leftOffset=(s.oneHanded?new T.Vector3(curW==='revolver29'?-.5:-.72,0,.05):new T.Vector3(-.12,-.38,.05)).multiplyScalar(scale).applyQuaternion(cq);
  rightPose();
  solve(inst,'Right',target.clone().add(rightOffset),rightPole,rightPose);
  const actualPalm=palm(inst,'Right');
  const pos=actualPalm.clone().sub(rightOffset).sub(grip.clone().multiplyScalar(scale).applyQuaternion(q));
  if(w.parent!==rh)rh.add(w);
  setWorldTransform(w,pos,q,scale);

  // Keep the support hand on the handguard, sliding back only as far as the arm requires.
  const supportLocal=new T.Vector3(...s.support);
  let support=w.localToWorld(supportLocal.clone());
  const leftShoulder=world(lu),leftFore=bone(inst,'LeftForeArm'),leftHand=bone(inst,'LeftHand');
  if(leftFore&&leftHand&&!s.oneHanded){
   const reach=leftShoulder.distanceTo(world(leftFore))+world(leftFore).distanceTo(world(leftHand))
      +world(leftHand).distanceTo(palm(inst,'Left'))*.8;
   for(let i=0;i<12&&leftShoulder.distanceTo(support.clone().add(leftOffset))>reach;i++){
    supportLocal.lerp(grip,.12);
    support=w.localToWorld(supportLocal.clone());
   }
  }
  const leftPole=right.clone().multiplyScalar(-.8).add(new T.Vector3(0,-1,0));
  leftPose();
  solve(inst,'Left',support.clone().add(leftOffset),leftPole,leftPose);
  curlFingers(inst,'Right',cq,s.oneHanded);
  curlFingers(inst,'Left',cq,s.oneHanded);
  w.updateMatrixWorld(true);
  w.visible=true;
  debug={id:curW,rightError:palm(inst,'Right').sub(rightOffset).distanceTo(w.localToWorld(grip.clone())),
   leftError:palm(inst,'Left').sub(leftOffset).distanceTo(support),
   direction:forwardLocal(w).applyQuaternion(w.getWorldQuaternion(Q())).toArray(),aim:weaponDir.toArray()};
 }else{
  const rig=window.level29Wardrobe?.localAvatar;if(!rig)return;
  const body=rig.userData.body;body.updateMatrixWorld(true);
  for(const [arm,side] of [[rig.userData.armR,1],[rig.userData.armL,-1]]){
   if(!arm)continue;
   arm.rotation.set(0,0,-Math.PI/2+(view.pitch||0));
   arm.updateMatrixWorld(true);
  }
  const arm=rig.userData.armR;if(!arm)return;
  const target=arm.localToWorld(new T.Vector3(0,-7.7,0));
  const pos=target.sub(grip.clone().multiplyScalar(scale).applyQuaternion(q));
  setWorldTransform(w,pos,q,scale);
 }
}
function firstPerson(){
 if(!player||player.dead||!vmScene)return;
 const w=viewModel();if(!w)return;
 const s=w.userData.weaponSockets;
 const moving=!player.car&&Math.hypot(player.vx||0,player.vy||0)>.4;
 const bobX=moving?Math.sin(player.anim*.5)*.12:0,bobY=moving?-Math.abs(Math.cos(player.anim*.5))*.1:0;
 const kick=Math.max(0,Math.min(3,view.kick||0));
 let scale=s.oneHanded?.62:.43;
 if(curW==='rpg')scale=.34;
 if(['anti50','sniper29','marksman'].includes(curW))scale=.36;
 if(typeof SW!=='undefined'&&SW<700)scale*=.9;
 const gripTarget=new T.Vector3((s.oneHanded?1.8:2.65)+bobX,(s.oneHanded?-1.8:-2.75)+bobY,(s.oneHanded?-7.2:-8.6)+kick*.22);
 const reload=window.level29Progression?.reloadState?.();
 if(reload)gripTarget.y-=1.2;
 const target=new T.Vector3(0,0,-120);
 // Put the barrel, rather than the grip, on a line converging toward the reticle.
 const barrelOffset=new T.Vector3(...s.muzzle).sub(new T.Vector3(...s.grip));
 const approx=gripTarget.clone().add(new T.Vector3(0,barrelOffset.y*scale,barrelOffset.z*scale));
 const dir=target.sub(approx).normalize();
 const q=orientation(w,dir);
 if(reload)q.multiply(new T.Quaternion().setFromAxisAngle(forwardLocal(w),Math.sin(reload.remaining/60*5)*.2));
 w.scale.setScalar(scale);w.quaternion.copy(q);
 w.position.copy(gripTarget).sub(new T.Vector3(...s.grip).multiplyScalar(scale).applyQuaternion(q));
 w.updateMatrixWorld(true);
}
function currentMuzzle(){
 if(!player)return null;
 if(window.level29ThirdPerson?.active){
  const w=held();if(!w?.userData.weaponSockets)return null;
  w.updateWorldMatrix(true,false);return w.localToWorld(muzzleLocal(w));
 }
 const w=viewModel();if(!w)return null;
 const a=new T.Object3D();a.position.copy(muzzleLocal(w));w.add(a);
 const p=window.level29WeaponTracers.projectMuzzle(T,a,vmCam,camera,22);
 w.remove(a);return p;
}

let vmFlash=null,worldFlash=null,smokeTexture=null;
function effectsInit(){
 if(vmFlash)return;
 vmFlash=new T.Sprite(new T.SpriteMaterial({map:starTex,color:'#ffd38a',transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending}));
 worldFlash=new T.Sprite(new T.SpriteMaterial({map:starTex,color:'#ffd38a',transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 vmFlash.name='aligned first-person muzzle flash';worldFlash.name='aligned third-person muzzle flash';
 vmFlash.frustumCulled=worldFlash.frustumCulled=false;
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
 const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(190,190,185,.55)');g.addColorStop(.45,'rgba(150,150,145,.25)');g.addColorStop(1,'rgba(120,120,120,0)');
 x.fillStyle=g;x.fillRect(0,0,64,64);smokeTexture=new T.CanvasTexture(c);
}
let flameTexture=null,casingPool=null;
const flames=[],casings=[];
function weaponStreams(w,third,active){
 if(!flameTexture){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,245,190,1)');g.addColorStop(.25,'rgba(255,177,55,.85)');g.addColorStop(.6,'rgba(240,85,15,.4)');g.addColorStop(1,'rgba(180,40,5,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);flameTexture=new T.CanvasTexture(c);
  casingPool=new T.InstancedMesh(new T.CylinderGeometry(.07,.07,.3,8),new T.MeshStandardMaterial({color:'#b99a50',metalness:.7,roughness:.35}),24);
  casingPool.name='ejected third-person casings';casingPool.frustumCulled=false;casingPool.count=0;scene.add(casingPool);
 }
 if(active&&w?.userData.weaponSockets&&curW==='nolaFlame'&&lastShot?.id==='nolaFlame'&&frame-lastShot.frame<8&&flames.every(f=>f.born!==frame)){
  const root=third?scene:vmScene;
  const origin=w.localToWorld(muzzleLocal(w));
  const dir=forwardLocal(w).applyQuaternion(w.getWorldQuaternion(Q())).normalize();
  const sprite=new T.Sprite(new T.SpriteMaterial({map:flameTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.9}));
  sprite.name='aligned flamethrower stream';sprite.frustumCulled=false;root.add(sprite);
  flames.push({sprite,origin,dir,third,born:frame,last:frame,age:0,seed:Math.random()*6.28});
 }
 for(let i=flames.length-1;i>=0;i--){
  const f=flames[i];
  if(f.last!==frame){f.age+=Math.max(0,frame-f.last);f.last=frame;}
  const t=f.age/16;
  if(t>=1||!active){f.sprite.parent?.remove(f.sprite);f.sprite.material.dispose();flames.splice(i,1);continue;}
  let origin=f.origin,dir=f.dir;
  if(w?.userData.weaponSockets&&curW==='nolaFlame'&&f.third===third){
   origin=w.localToWorld(muzzleLocal(w));dir=forwardLocal(w).applyQuaternion(w.getWorldQuaternion(Q())).normalize();
  }
  const distance=t*(f.third?65:22);
  f.sprite.position.copy(origin).addScaledVector(dir,distance);
  const spread=t*(f.third?2.2:1.1);
  f.sprite.position.y+=Math.sin(f.seed+t*5)*spread*.5+t*t*spread;
  f.sprite.position.x+=Math.cos(f.seed)*spread*.4;
  f.sprite.scale.setScalar((f.third?.35:.12)+t*(f.third?8:4));
  f.sprite.material.opacity=.85*(1-t);
  f.sprite.visible=f.third===third;
 }
 const dummy=new T.Object3D();let n=0;
 for(let i=casings.length-1;i>=0;i--){
  const c=casings[i];
  if(!c.origin){
   if(!w?.userData.weaponSockets){casings.splice(i,1);continue;}
   const cq=canonicalQuaternion(w),scale=w.getWorldScale(V()).x;
   c.origin=w.localToWorld(new T.Vector3(...w.userData.weaponSockets.grip));
   c.origin.y+=1.5*scale;
   c.origin.addScaledVector(new T.Vector3(1,0,0).applyQuaternion(cq),scale);
   c.velocity=new T.Vector3(1,0,0).applyQuaternion(cq).multiplyScalar(.16);c.velocity.y=.16;
   c.position=c.origin.clone();c.last=frame;
  }
  const dt=Math.max(0,frame-c.last);c.last=frame;c.age+=dt;
  c.position.addScaledVector(c.velocity,dt);c.velocity.y-=.025*dt;
  const ground=terrainHeight(c.position.x,c.position.z)+.08;
  if(c.position.y<ground){c.position.y=ground;c.velocity.set(0,0,0);}
  if(c.age>35||!active){casings.splice(i,1);continue;}
 }
 for(const c of casings){
  dummy.position.copy(c.position);dummy.rotation.set(c.age*.4,0,c.age*.3);dummy.updateMatrix();casingPool.setMatrixAt(n++,dummy.matrix);
 }
 casingPool.count=n;casingPool.visible=!!third&&!!active;casingPool.instanceMatrix.needsUpdate=true;
}
function effects(){
 effectsInit();
 // The base renderer enables the M240 flash before the aligned effects run.
 if(typeof gun!=='undefined'&&gun?.userData.weaponSockets&&gun.userData.flash)gun.userData.flash.visible=false;
 const active=player&&!player.dead&&state==='play';
 const third=!!window.level29ThirdPerson?.active;
 const w=third?held():viewModel();
 const firing=active&&w?.userData.weaponSockets&&lastShot&&lastShot.id===curW&&frame-lastShot.frame>=0&&frame-lastShot.frame<3;
 vmFlash.visible=false;worldFlash.visible=false;
 if(w?.userData.weaponSockets){
  if(third){
   if(worldFlash.parent!==scene)scene.add(worldFlash);
   worldFlash.position.copy(w.localToWorld(muzzleLocal(w)));
   worldFlash.scale.setScalar(curW==='shotgun'||curW==='anti50'?2.1:1.5);
   worldFlash.visible=!!firing&&curW!=='nolaFlame';
  }else{
   if(vmFlash.parent!==vmScene)vmScene.add(vmFlash);
   vmFlash.position.copy(w.localToWorld(muzzleLocal(w)));
   vmFlash.scale.setScalar(curW==='shotgun'||curW==='anti50'?1.65:1.15);
   vmFlash.visible=!!firing&&curW!=='nolaFlame';
  }
  if(firing)muzzleLight.position.copy(currentMuzzle());
 }
 for(const p of smoke){
  if(!p.origin){
   const origin=currentMuzzle();
   if(!origin){p.age=99;continue;}
   p.origin=origin.clone();p.third=third;
   if(third){p.sprite=new T.Sprite(new T.SpriteMaterial({map:smokeTexture,transparent:true,depthWrite:false,opacity:.35}));scene.add(p.sprite);}
   else{
    p.sprite=new T.Sprite(new T.SpriteMaterial({map:smokeTexture,transparent:true,depthWrite:false,opacity:.3}));
    vmScene.add(p.sprite);p.origin.copy(w?w.localToWorld(muzzleLocal(w)):origin);
   }
  }
  if(p.last!==frame){p.age+=Math.max(0,frame-p.last);p.last=frame;}
  const t=p.age/18;
  p.sprite.position.copy(p.origin);p.sprite.position.y+=t*(p.third?1.4:.65);
  p.sprite.scale.setScalar((p.third?.65:.35)+t*(p.third?1.8:.8));
  p.sprite.material.opacity=Math.max(0,.32*(1-t));
  p.sprite.visible=!!active&&p.third===third;
 }
 for(let i=smoke.length-1;i>=0;i--)if(smoke[i].age>=18||!active){
  const p=smoke[i];p.sprite?.parent?.remove(p.sprite);p.sprite?.material.dispose();smoke.splice(i,1);
 }
 weaponStreams(w,third,active);
 if(third&&active&&w?.userData.weaponSockets){
  const origin=w.localToWorld(muzzleLocal(w));
  for(const b of bullets)if(b.visualShot&&b.visualShot.pendingThird){
   b.visualShot.muzzle={x:origin.x,y:origin.y,z:origin.z};delete b.visualShot.pendingThird;
  }
 }
 if(bulletLines){
  const attr=bulletLines.geometry.attributes.position;let i=0;
  for(const b of bullets){
   if(i>=600)break;
   if(b.visualShot?.aligned){
    const line=window.level29WeaponTracers.segment(b.visualShot,b);
    attr.setXYZ(i*2,line.head.x,line.head.y,line.head.z);
    attr.setXYZ(i*2+1,line.tail.x,line.tail.y,line.tail.z);
   }
   i++;
  }
  attr.needsUpdate=true;
 }
 // Rockets begin visually at the launcher and join their simulation path.
 if(typeof rocketPool!=='undefined'){
  for(let i=0;i<rockets.length&&i<rocketPool.length;i++){
   const r=rockets[i],m=rocketPool[i];
   if(!r.alignedMuzzle){
    if(r.needsAlignedMuzzle){const p=currentMuzzle();if(p)r.alignedMuzzle=p.clone();delete r.needsAlignedMuzzle;}
   }
   if(r.alignedMuzzle){
    const d=Math.hypot(r.x-r.alignedStart.x,r.y-r.alignedStart.y),t=Math.min(1,d/100);
    m.position.set(r.alignedMuzzle.x+(r.x-r.alignedMuzzle.x)*t+(r.x-r.alignedStart.x)*(1-t),
     r.alignedMuzzle.y+(r.h-r.alignedMuzzle.y)*t,
     r.alignedMuzzle.z+(r.y-r.alignedMuzzle.z)*t+(r.y-r.alignedStart.y)*(1-t));
   }
  }
 }
}
const fireBase=fireWeapon;
fireWeapon=function(){
 const id=curW,nb=bullets.length,nr=rockets.length;
 const before=new Set(bullets),beforeR=new Set(rockets);
 const ammo=typeof arsenal!=='undefined'?arsenal[id]:undefined;
 const result=fireBase.apply(this,arguments);
 if(!player||player.dead||!window.level29RealisticFirearms?.IDS.includes(id))return result;
 const shots=bullets.filter(b=>!before.has(b)&&!b.owner&&!b.snowball);
 const launched=rockets.filter(r=>!beforeR.has(r));
 const fired=shots.length||launched.length||(typeof arsenal!=='undefined'&&arsenal[id]<ammo);
 if(!fired)return result;
 lastShot={id,frame};
 const third=!!window.level29ThirdPerson?.active;
 for(const b of shots){
  const x=player.car?.x??player.x,z=player.car?.y??player.y;
  if(!b.visualShot)b.visualShot={id,x,z,height:terrainHeight(x,z)+(player.car?12:13),muzzle:null};
  b.visualShot.aligned=true;
  if(third){b.visualShot.pendingThird=true;b.visualShot.muzzle=null;}
 }
 for(const r of launched){r.needsAlignedMuzzle=true;r.alignedStart={x:r.x,y:r.y};}
 if(third&&!['nolaFlame','rpg','revolver29','coachgun'].includes(id)){
  casings.push({age:0,last:frame,origin:null});if(casings.length>24)casings.shift();
 }
 if(id!=='nolaFlame'){
  smoke.push({age:0,last:frame,origin:null});
  if(smoke.length>12){const p=smoke.shift();p.sprite?.parent?.remove(p.sprite);p.sprite?.material.dispose();}
 }
 return result;
};
const dynamicBase=syncDynamic;
syncDynamic=function(){
 restore();
 const result=dynamicBase.apply(this,arguments);
 thirdPerson();return result;
};
const viewBase=syncViewModel;
syncViewModel=function(){
 const result=viewBase.apply(this,arguments);
 firstPerson();effects();return result;
};
window.level29WeaponAlignment={currentMuzzle,muzzleLocal,held,viewModel,get debug(){return debug;}};
})();

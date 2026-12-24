'use strict';
// Building detail kit: adds architectural archetypes (gabled Creole townhouses with galleries,
// shuttered facades, cornices, chimneys and stepped Art Deco crowns) to ordinary city blocks.
// Everything is merged into one vertex-coloured mesh per building so draw-call cost stays low.
(function(){
if(typeof window==='undefined')return;
const SHUTTERS=['#2f5d50','#7a2f2a','#27445f','#3b3b3f','#5a4a2a'];
const WALL_TRIM=['#e9e2d0','#d8cdb3','#cfd6d4'];
const ROOFS=['#5b3a32','#3d4448','#6b4a3a','#2f3a40'];
function hash(a,b){let h=2166136261;for(const n of [a,b]){h=Math.imul(h^(Math.floor(n)&0xffff),16777619);h=Math.imul(h^(Math.floor(n)>>16&0xffff),16777619);}return (h>>>0);}
class Parts{
  constructor(){this.pos=[];this.nor=[];this.col=[];this.cull=null;}
  push(p,n,c){this.pos.push(p[0],p[1],p[2]);this.nor.push(n[0],n[1],n[2]);this.col.push(c.r,c.g,c.b);}
  box(w,h,d,x,y,z,color,tilt=0){
    const c=new THREE.Color(color),hw=w/2,hh=h/2,hd=d/2;
    const v=[[-hw,-hh,-hd],[hw,-hh,-hd],[hw,hh,-hd],[-hw,hh,-hd],[-hw,-hh,hd],[hw,-hh,hd],[hw,hh,hd],[-hw,hh,hd]];
    const faces=[[1,0,3,2,[0,0,-1]],[4,5,6,7,[0,0,1]],[0,4,7,3,[-1,0,0]],[5,1,2,6,[1,0,0]],[3,7,6,2,[0,1,0]],[0,1,5,4,[0,-1,0]]];
    const cs=Math.cos(tilt),sn=Math.sin(tilt);
    const T=p=>[p[0]*cs-p[1]*sn+x,p[0]*sn+p[1]*cs+y,p[2]+z],N=n=>[n[0]*cs-n[1]*sn,n[0]*sn+n[1]*cs,n[2]];
    for(const [a,b,c2,d,n] of faces){if(this.cull&&(n[1]<0||n[0]*this.cull[0]+n[2]*this.cull[1]<-.5))continue;const nn=N(n);for(const i of [a,b,c2,a,c2,d])this.push(T(v[i]),nn,c);}
  }
  tri(a,b,c,color){const col=new THREE.Color(color),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)||1;n=n.map(k=>k/l);for(const p of [a,b,c])this.push(p,n,col);}
  quad(a,b,c,d,color){this.tri(a,b,c,color);this.tri(a,c,d,color);}
  mesh(material){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.col,3));const m=new THREE.Mesh(g,material);m.castShadow=m.receiveShadow=true;m.userData.noBatch=true;m.name='building-kit';return m;}
}
let detailMat=null,roofMat=null;
function materials(){
  detailMat??=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.04,name:'buildingKitDetail'});
  roofMat??=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.02,name:'buildingKitRoof'});
  return [detailMat,roofMat];
}
// Gabled roof: ridge along the longer horizontal axis, with eaves overhang.
function gable(parts,w,d,top,color,overhang=2.4){
  const alongX=w>=d,len=(alongX?w:d)+overhang*2,span=(alongX?d:w)+overhang*2,rise=Math.min(span*.3,16),y0=top,y1=top+rise,hs=span/2,hl=len/2;
  const P=(l,s,y)=>alongX?[l,y,s]:[s,y,l];
  parts.quad(P(-hl,-hs,y0),P(hl,-hs,y0),P(hl,0,y1),P(-hl,0,y1),color);
  parts.quad(P(hl,hs,y0),P(-hl,hs,y0),P(-hl,0,y1),P(hl,0,y1),color);
  const gableCol=new THREE.Color(color).multiplyScalar(.82);
  parts.tri(P(-hl,hs,y0),P(-hl,-hs,y0),P(-hl,0,y1),gableCol);
  parts.tri(P(hl,-hs,y0),P(hl,hs,y0),P(hl,0,y1),gableCol);
  return {rise,alongX,hl,hs};
}
function facadeDetail(parts,b,h,seed,front,withDoor=true){
  const w=b.w,d=b.h,floorH=14,floors=Math.min(7,Math.max(1,Math.floor((h-6)/floorH))),shutter=SHUTTERS[seed%SHUTTERS.length],trim=WALL_TRIM[(seed>>3)%WALL_TRIM.length],dark='#1d242b';
  const faces=[{axis:'z',sign:1,len:w},{axis:'z',sign:-1,len:w},{axis:'x',sign:1,len:d},{axis:'x',sign:-1,len:d}];
  for(const f of faces){
    const cols=Math.max(1,Math.min(16,Math.floor(f.len/17))),step=f.len/cols;
    for(let fl=withDoor?0:1;fl<floors;fl++){
      const y=-h/2+8+fl*floorH;if(y>h/2-6)break;
      for(let c=0;c<cols;c++){
        const t=-f.len/2+step*(c+.5);
        if(withDoor&&f.axis==='z'&&f.sign===front&&fl===0&&Math.abs(t)<step*.55&&cols%2===1)continue; // doorway
        const fx=f.axis==='z',off=(fx?d:w)/2+.35,px=fx?t:f.sign*off,pz=fx?f.sign*off:t;
        parts.cull=fx?[0,f.sign]:[f.sign,0];
        parts.box(fx?7.2:.5,9,fx?.5:7.2,px,y,pz,trim);                       // frame
        parts.box(fx?5.4:.7,7.4,fx?.7:5.4,px+(fx?0:f.sign*.15),y,pz+(fx?f.sign*.15:0),'#26343f'); // pane
        if(f.sign===front||fx){for(const s of [-1,1]){const o=s*3.9;parts.box(fx?1.6:.6,7.2,fx?.6:1.6,px+(fx?o:f.sign*.3),y,pz+(fx?f.sign*.3:o),shutter);}}
      }
    }
    parts.cull=null;
  }
  // Door with transom on the front face.
  const doorZ=(front*(d/2+.45));
  if(withDoor){parts.cull=[0,front];parts.box(5.6,9.6,.8,0,-h/2+4.8,doorZ,'#3a2518');parts.box(7.2,1,1.1,0,-h/2+10.2,doorZ,trim);parts.cull=null;}
}
function cornice(parts,b,h,trim){
  const w=b.w,d=b.h,y=h/2-.8;
  parts.box(w+2.4,1.6,2.4,0,y,d/2+.6,trim);parts.box(w+2.4,1.6,2.4,0,y,-d/2-.6,trim);
  parts.box(2.4,1.6,d+2.4,w/2+.6,y,0,trim);parts.box(2.4,1.6,d+2.4,-w/2-.6,y,0,trim);
  parts.box(w+.6,.8,d+.6,0,-h/2+2.2,0,trim); // plinth band
}
function gallery(parts,b,h,front,iron){
  const w=b.w*.86,off=b.h/2,proj=6.5,y=-h/2+14.5,z=front*(off+proj/2);
  parts.box(w,.9,proj,0,y,z,'#4b4036');
  const n=Math.max(3,Math.floor(w/11));
  for(let i=0;i<=n;i++){const x=-w/2+w*i/n;parts.box(1.1,y+h/2,1.1,x,(y-h/2)/2-.2,front*(off+proj-.7),iron);}
  parts.box(w,.5,.5,0,y+3.8,front*(off+proj-.3),iron);
  const bal=Math.floor(w/1.8);for(let i=0;i<=bal;i++){parts.box(.3,3.4,.3,-w/2+w*i/bal,y+2,front*(off+proj-.3),iron);}
  parts.box(w,.5,.5,0,y+.6,front*(off+proj-.3),iron);
  // lace-work fascia under the gallery floor
  parts.box(w,.8,.5,0,y-.9,front*(off+proj-.2),iron);
}
function chimney(parts,b,h,rise,color){parts.box(3.6,rise+7,3.6,b.w*.28,h/2+rise*.55,-b.h*.12,color);parts.box(4.6,.8,4.6,b.w*.28,h/2+rise*.55+(rise+7)/2,-b.h*.12,'#2a2a2a');}
function deco(parts,b,h,trim){
  const tiers=[[.82,.12],[.62,.1],[.4,.08]];let y=h/2;
  for(const [k,r] of tiers){const th=Math.max(6,h*r);parts.box(b.w*k,th,b.h*k,0,y+th/2,0,trim);for(const sx of [-1,1])for(const sz of [-1,1])parts.box(1.4,th*1.15,1.4,sx*b.w*k*.5,y+th/2,sz*b.h*k*.5,'#bfc7c6');y+=th;}
  parts.box(1.2,18,1.2,0,y+9,0,'#8a9396');
  const hh=h;for(const sx of [-1,1])for(const sz of [-1,1]){parts.box(2,hh*.96,2,sx*(b.w/2+.2),0,sz*(b.h/2+.2),'#c9cfcd');} // corner pilasters
}
const KINDS=new Set(['normal','original-infill','roadside-renewal']);
const registry=[];let lodTimer=0;
function decorate(b,m,h,opts={}){
  if(!b||b.uploadAsset||b.importedReplacement||b.privateResidence||b.kind&&!KINDS.has(b.kind))return;
  if(b.w<34||b.h<34||b.w>640||b.h>640||h<20||h>260)return;
  const seed=hash(b.x,b.y);if(seed%100>=50)return; // roughly one in two blocks receives kit architecture
  if(m.userData.buildingKit)return;m.userData.buildingKit=true;
  const [dm,rm]=materials(),near=new Parts(),always=new Parts(),roof=new Parts();
  const front=(seed>>5)%2?1:-1,trim=WALL_TRIM[(seed>>3)%WALL_TRIM.length],iron='#1b1f22',roofColor=ROOFS[(seed>>7)%ROOFS.length];
  const windows=opts.windows!==false;
  if(windows)facadeDetail(near,b,h,seed,front,!b.venue);cornice(always,b,h,trim);
  if(h<=120){
    if(!b.venue&&windows&&h>=28&&b.w>=40&&(seed>>9)%3!==0)gallery(near,b,h,front,iron);
    if(b.w<=160&&b.h<=160){const g=gable(roof,b.w,b.h,h/2,roofColor);chimney(always,b,h,g.rise,'#6a4a3e');}
  }else deco(always,b,h,trim);
  const rec={mesh:m,near:windows?near.mesh(dm):new THREE.Object3D(),orig:m.material,plain:null,on:null,far:opts.far};
  if(windows&&Array.isArray(m.material)){const side=m.material[0];rec.plain=new THREE.MeshStandardMaterial({color:side.color?side.color.clone():new THREE.Color('#b9ad98'),roughness:.92,metalness:0,name:'buildingKitWall'});m.userData.ownedKitWall=rec.plain;}
  m.add(rec.near);m.add(always.mesh(dm));if(roof.pos.length)m.add(roof.mesh(rm));
  setLod(rec,false);registry.push(rec);
  if(!lodTimer)lodTimer=setInterval(updateLod,350);
}
// Modelled windows only exist near the camera; far away the original printed facade is used, so
// the full city keeps a low triangle count.
function setLod(rec,on){
  if(rec.on===on)return;rec.on=on;rec.near.visible=on;
  if(rec.plain){const o=rec.orig;rec.mesh.material=on?[rec.plain,rec.plain,o[2],o[3],rec.plain,rec.plain]:o;}
}
function updateLod(){
  if(typeof camera==='undefined'||!camera||document.hidden)return;
  const cx=camera.position.x,cz=camera.position.z;
  for(let i=registry.length-1;i>=0;i--){
    const r=registry[i];{let t=r.mesh;while(t.parent)t=t.parent;if(typeof scene!=='undefined'&&t!==scene){registry.splice(i,1);continue;}}
    const dx=r.mesh.position.x-cx,dz=r.mesh.position.z-cz,d2=dx*dx+dz*dz;
    // hysteresis: switch on inside 360 units, off beyond 440
    if(r.far){r.mesh.visible=d2<r.far*r.far;continue;}
    setLod(r,r.on?d2<440*440:d2<360*360);
  }
}
// The visible city bodies come from batched world systems, so the kit also decorates the city from data:
// each eligible building whose measured roof height matches gets cornice, roof and crown details only
// (no extra windows, the printed facade already has them). Details hide beyond 1100 units.
function kitCity(){
  if(typeof city==='undefined'||!city||!city.buildings||typeof cityGroup==='undefined'||!cityGroup)return;
  const rc=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),from=new THREE.Vector3();
  for(let i=registry.length-1;i>=0;i--)if(registry[i].far){const a=registry[i].mesh;a.parent?.remove(a);a.traverse(o=>o.geometry?.dispose());registry.splice(i,1);}
  let made=0;
  for(const b of city.buildings){
    if(!b||b.uploadAsset||b.importedReplacement||b.privateResidence||!KINDS.has(b.kind)||made>=90)continue;
    const h=Math.max(30,b.H*BH);if(!(h>=30&&h<=260)||b.w<34||b.h<34||b.w>640||b.h>640)continue;
    if(hash(b.x,b.y)%100>=50)continue;
    let ok=0;for(const [u,v] of [[.3,.3],[.7,.35],[.45,.7]]){from.set(b.x+b.w*u,h+400,b.y+b.h*v);rc.set(from,down);const hit=rc.intersectObject(cityGroup,true)[0];if(hit&&Math.abs(hit.point.y-h)<4)ok++;}
    if(ok<2)continue;
    const anchor=new THREE.Group();anchor.name='buildingKitLayer';anchor.position.set(b.x+b.w/2,h/2,b.y+b.h/2);anchor.userData.noBatch=true;cityGroup.add(anchor);
    decorate(b,anchor,h,{windows:false,far:1100});made++;
  }
  window.level29BuildingKit.layered=made;
}
window.level29BuildingKit={kitCity,decorate,Parts,hash,registry,updateLod};
const previous=buildingBox;
const prevCity=buildCity;buildCity=function(){const r=prevCity.apply(this,arguments);try{kitCity();}catch(e){console.warn('Building kit layer skipped',e);}return r;};
const stats={calls:0,meshes:0,err:0,last:''};window.level29BuildingKit.stats=stats;
buildingBox=function(b,h){const m=previous.apply(this,arguments);stats.calls++;try{if(m?.isMesh){stats.meshes++;decorate(b,m,h);}else stats.last=String(m&&m.type);}catch(e){stats.err++;stats.last=String(e&&e.stack).slice(0,300);console.warn('Building kit skipped',e);}return m;};
})();

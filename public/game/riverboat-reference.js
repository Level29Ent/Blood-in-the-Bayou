'use strict';
(function(){
function plan(b,f){const cx=b.x+b.w/2,tables=[];if(f===1){for(const side of[-1,1])for(const z of[35,78,121,163])tables.push({x:cx+side*97,z:b.y+z,round:false});}else for(const side of[-1,1])for(const z of[83,145])tables.push({x:cx+side*99,z:b.y+z,round:true});const solids=tables.map(t=>({x:t.x-26,y:t.z-19,w:52,h:38,kind:'table and chairs'}));if(f===2)solids.push({x:cx-49,y:b.y+9,w:98,h:39,kind:'guarded decorative stairwell'});if(f===1)solids.push({x:b.x+8,y:b.y+6,w:31,h:12,kind:'service cabinet'});return {tables,solids,entry:{x:cx,y:b.y+b.h-28},aisle:{x:cx-34,y:b.y+4,w:68,h:b.h-8}};}
function kit(T,root,origin={x:0,y:0,z:0}){const buckets=new Map(),cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,14),sphere=new T.SphereGeometry(1,10,6),torus=new T.TorusGeometry(1,.08,5,20),dummy=new T.Object3D();
const mat=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.75,...extra});m.color.convertSRGBToLinear();return m;};
function emit(geo,m,w,h,d,x,y,z,rx=0,ry=0,rz=0){if(!buckets.has(m))buckets.set(m,new Map());const by=buckets.get(m);if(!by.has(geo))by.set(geo,[]);dummy.position.set(origin.x+x,origin.y+y,origin.z+z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();by.get(geo).push(dummy.matrix.clone());}
const box=(m,w,h,d,x,y,z)=>emit(cube,m,w,h,d,x,y,z),rod=(m,a,b,r=.3)=>{const v=new T.Vector3(...b).sub(new T.Vector3(...a)),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize())),c=new T.Vector3(...a).addScaledVector(v,.5);emit(cylinder,m,r,v.length(),r,...c.toArray(),e.x,e.y,e.z);};
return {mat,emit,box,rod,cube,cylinder,sphere,torus,plane:new T.PlaneGeometry(),finish(){for(const[m,by]of buckets)for(const[geo,list]of by){const mesh=new T.InstancedMesh(geo,m,list.length);list.forEach((a,i)=>mesh.setMatrixAt(i,a));mesh.userData.noBatch=true;mesh.frustumCulled=false;root.add(mesh);}}};}
function buildDeck(T,b,f){const root=new T.Group();root.name=f===1?'Natchez · panoramic dining salon':'Natchez · ornate banquet / grand stair lounge';const p=plan(b,f),K=kit(T,root,{x:b.x,y:f*48+1,z:b.y}),{mat,emit,box:B,rod}=K,cx=b.w/2,cream=mat('#e8e4d8'),wood=mat('#5d4938'),gold=mat('#b89b57',{metalness:.6,roughness:.35}),blue=mat('#304c78'),cloth=mat('#f2eee2',{roughness:1}),grey=mat('#aaa99c'),dark=mat('#353938'),green=mat('#597450'),glass=new T.MeshBasicMaterial({color:'#afc7c8',transparent:true,opacity:.15,depthWrite:false}),glow=new T.MeshBasicMaterial({color:'#fff0cd'});
const pixels=new Uint8Array(128*128*4);for(let y=0;y<128;y++)for(let x=0;x<128;x++){let c=f===1?[207,202,186]:[27,44,76];if(f===1){if((x%32<2&&(y%64<33))||(y%32<2&&x%64>30))c=[73,75,70];}else{const a=Math.hypot(x%32-16,y%32-16);if(a>7&&a<9||Math.abs(Math.sin(x*.2)*9-(y%32-16))<1)c=[166,137,78];}pixels.set([...c,255],(y*128+x)*4);}const texture=new T.DataTexture(pixels,128,128);texture.encoding=T.sRGBEncoding;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(4,3);texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.needsUpdate=true;const carpet=mat('#ffffff',{map:texture,roughness:f===1?.6:1});B(carpet,b.w-7,.2,b.h-7,cx,1.3,b.h/2);B(cream,b.w-7,.4,b.h-7,cx,44,b.h/2);for(const x of[7,b.w-7]){B(wood,4,9,b.h-7,x,5,b.h/2);B(gold,4.3,.5,b.h-7,x,10,b.h/2);for(let z=14;z<b.h-28;z+=28){B(cream,3,33,2,x,27,z);B(gold,3.3,.5,3,x,37,z);B(cream,3,2,27,x,42,z+12);B(glass,.4,28,24,x,26,z+13);}B(cream,6,1.5,b.h-7,x,40,b.h/2);B(gold,7,.6,b.h-7,x,41,b.h/2);}
if(f===1)for(const z of[30,73,116,159]){emit(K.torus,gold,7,11,1,8.6,25,z,0,Math.PI/2);emit(K.sphere,mat('#9caaa5',{metalness:.85,roughness:.18}),.2,10,6,8.9,25,z);}
for(const z of[8,b.h-7])B(wood,b.w-16,10,1,cx,6,z);
function chair(x,z,dir,banquet){B(gold,.7,9,.7,x-4,5,z-3);B(gold,.7,9,.7,x+4,5,z-3);B(gold,.7,9,.7,x-4,5,z+3);B(gold,.7,9,.7,x+4,5,z+3);B(banquet?blue:grey,10,2,9,x,10,z);B(banquet?blue:grey,10,12,2,x,17,z+dir*4);B(banquet?gold:wood,11,.6,2.5,x,23,z+dir*4);for(const s of[-1,1])B(wood,.7,.7,8,x+s*5,15,z);}
function setting(x,z){emit(K.cylinder,cream,3.3,.25,3.3,x,14,z);emit(K.cylinder,gold,2.8,.1,2.8,x,14.2,z);B(cloth,3,.3,2,x,14.5,z);for(const dx of[-4.5,4.5])B(gold,.3,.2,4,x+dx,14,z);emit(K.cylinder,glass,1,3,1,x+4,16,z-4);rod(gold,[x+4,14,z-4],[x+4,17,z-4],.12);}
for(const t of p.tables){const x=t.x-b.x,z=t.z-b.y;if(t.round){emit(K.cylinder,cloth,17,1,17,x,13,z);emit(K.cylinder,cloth,16,10,16,x,7.5,z);for(const dx of[-11,11])for(const dz of[-12,12]){chair(x+dx,z+dz,Math.sign(dz),true);setting(x+dx*.65,z+dz*.65);}}else{B(wood,29,.9,17,x,13,z);B(cloth,30,.4,18,x,13.6,z);for(const dx of[-11,11])for(const dz of[-6,6])B(wood,1,11,1,x+dx,7,z+dz);for(const dz of[-13,13]){chair(x,z+dz,Math.sign(dz),false);setting(x,z+Math.sign(dz)*5);}}emit(K.cylinder,gold,2,2,2,x,15,z);for(const s of[-1,0,1]){rod(green,[x,15,z],[x+s*2,20,z+s],.13);emit(K.sphere,cream,1.6,1.2,1.6,x+s*2,20,z+s);}}
// Chandeliers: emissive bulbs, not additional real lights or shadow passes.
for(const z of[34,91,152]){rod(gold,[cx,44,z],[cx,36,z],.3);emit(K.torus,gold,10,10,10,cx,34,z,Math.PI/2);for(let i=0;i<8;i++){const a=i*Math.PI/4,x=cx+Math.cos(a)*10,zz=z+Math.sin(a)*10;rod(gold,[x,34,zz],[x,37,zz],.16);emit(K.sphere,glow,.8,1.5,.8,x,38,zz);emit(K.sphere,glass,.6,1.5,.6,x,31,zz);}B(cream,28,.3,21,cx,43.6,z);}
if(f===1){B(wood,30,17,12,23,9,12);B(gold,31,1,13,23,18,12);for(let i=0;i<4;i++){B(glass,2,6,2,13+i*6,22,12);B(cream,3,.4,3,13+i*6,19,15);}}
if(f===2){
// Guarded stairwell vignette: level changes continue to use existing UP / DOWN controls.
B(wood,94,2,36,cx,2,28);B(dark,70,.3,28,cx,3.2,28);for(let i=0;i<9;i++)B(cream,48,1.5,3,cx,4+i*1.4,39-i*3);for(const s of[-1,1]){for(let i=0;i<15;i++){const z=11+i*2.5;B(gold,.5,17,.5,cx+s*46,12,z);}B(cream,2,1,38,cx+s*46,21,28);for(let i=0;i<34;i++)B(gold,.5,18,.5,cx-46+i*2.8,12,47);B(cream,94,1.3,2,cx,22,47);}
for(const x of[28,b.w-28]){rod(cream,[x,1,17],[x,42,17],1.5);for(let r=3;r<10;r+=2)emit(K.torus,cream,r,r,r,x,36,17,Math.PI/2);B(wood,26,19,7,x,11,7);B(gold,27,1,8,x,21,7);}
for(let x=28;x<b.w-10;x+=32){emit(K.torus,cream,10,14,1,x,27,3.5);emit(K.torus,gold,8,12,1,x,27,3.6);}
}
K.finish();root.userData.riverboatReference={floor:f,tables:p.tables.length,chairs:p.tables.length*(f===1?2:4),textures:1,decorativeStairs:f===2};return {root,solids:p.solids};}
function buildExterior(T,entry,options={}){const boat=new T.Group();boat.name='NATCHEZ · white galleries / red sternwheel';boat.position.set(entry.x+190,0,entry.y);boat.rotation.y=Math.PI;const K=kit(T,boat),{mat,emit,box:B,rod}=K;const pbr=typeof window!=='undefined'?window.level29InteriorPBR:null,P=pbr?.getCastMaterials?.(T,'riverboat');
let white=mat('#eee8d6'),red=mat('#a13b32'),black=mat('#20282c'),wood=mat('#8f6b44'),gold=mat('#b99b58',{metalness:.45}),glass=mat('#3f5b60',{metalness:.3});const floors=[];
if(P){white=P.white;red=P.red;black=P.black;wood=P.wood;gold=P.gold;glass=P.glass;}
const shape=new T.Shape();shape.moveTo(-125,-48);shape.lineTo(80,-56);shape.quadraticCurveTo(123,-45,141,0);shape.quadraticCurveTo(123,45,80,56);shape.lineTo(-125,48);shape.closePath();const hg=new T.ExtrudeGeometry(shape,{depth:15,bevelEnabled:false,curveSegments:12});hg.rotateX(-Math.PI/2);const hull=new T.Mesh(hg,black);hull.position.y=-8;boat.add(hull);B(red,215,4,97,-10,5,0);
for(let f=0;f<3;f++){const y=10+f*30,w=244-f*16,d=112-f*8,deck=new T.Group();deck.name='Natchez exterior deck '+(f+1);boat.add(deck);floors.push(deck);B(white,w,2,d,0,y,0);B(red,w+1,.9,d+1,0,y+1.5,0);B(white,w-40,25,d-31,-4,y+14,0);B(white,w+3,2,d+3,0,y+28,0);
for(const side of[-1,1]){for(let i=0;i<16;i++){const x=-(w-48)/2+i*(w-48)/15;B(glass,6,13,.6,x,y+15,side*(d/2-15.8));B(white,7,1,1,x,y+22,side*(d/2-15.3));}for(let i=0;i<38;i++){const x=-w/2+3+i*(w-6)/37;B(white,.55,11,.65,x,y+7.5,side*(d/2-1));}B(white,w-4,1,1.2,0,y+13,side*(d/2-1));for(let x=-w/2+10;x<w/2;x+=22){B(white,1.2,27,1.2,x,y+15,side*(d/2-4));for(const s of[-1,1])rod(white,[x,y+25,side*(d/2-4)],[x+s*6,y+28,side*(d/2-4)],.35);}}
for(const x of[-w/2+3,w/2-3]){for(let z=-d/2+4;z<d/2;z+=3)B(white,.7,11,.5,x,y+7,z);B(white,1.2,1,d-4,x,y+13,0);}}
// Cylindrical twin stacks with ornamental crowns and red collars.
for(const z of[-21,21]){emit(K.cylinder,black,4.7,46,4.7,-44,111,z);emit(K.cylinder,red,5,2,5,-44,91,z);emit(K.cylinder,white,5.8,2,5.8,-44,134,z);for(let i=0;i<12;i++){const a=i*Math.PI/6;rod(black,[-44+Math.cos(a)*4.8,134,z+Math.sin(a)*4.8],[-44+Math.cos(a)*6.8,141,z+Math.sin(a)*6.8],.3);}}
B(white,37,16,32,52,105,0);B(wood,43,2,37,52,114,0);for(const side of[-1,1])for(let i=0;i<4;i++)B(glass,5,7,1,40+i*8,107,side*16.5);B(glass,1,8,25,71,107,0);B(white,1.2,34,1.2,80,127,0);emit(K.plane||new T.PlaneGeometry(),red,17,9,1,72,137,0);
// Open-spoked wheel retains the existing isolated animation root.
for(const x of[-92,102]){B(white,.7,23,.7,x,103,0);for(let i=0;i<7;i++)B(i%2?white:red,15,1.1,.15,x-7.5,111-i*1.1,0);B(mat('#344c72'),6,4,.25,x-11,109.5,.15);for(let i=0;i<6;i++)B(white,.5,.5,.3,x-13+i%3*1.5,110.5-Math.floor(i/3)*1.5,.3);}
const wheel=new T.Group();wheel.name='Natchez stern paddlewheel';wheel.position.set(-140,14,0);boat.add(wheel);const W=kit(T,wheel);for(const z of[-39,39]){W.emit(W.torus,red,22,22,22,0,0,z);for(let i=0;i<12;i++){const a=i*Math.PI/6;W.rod(red,[0,0,z],[Math.cos(a)*22,Math.sin(a)*22,z],.55);}}for(let i=0;i<16;i++){const a=i*Math.PI/8;W.emit(W.cube,red,3,5,82,Math.cos(a)*22,Math.sin(a)*22,0,0,0,a);}W.finish();
const gangway=new T.Mesh(new T.BoxGeometry(66,2,24),wood);gangway.name='Natchez boarding gangway';gangway.position.set(158,2,0);boat.add(gangway);for(const z of[-11,11]){B(white,66,.8,.8,158,12,z);for(let x=128;x<190;x+=7)B(white,.6,10,.6,x,7,z);}
// Fixed cabin fascia: the first cabin wall is at ±40.5, the second at ±36.5.
for(const side of[-1,1]){
 const name=options.label?.(boat,'NATCHEZ',138,6,0,62,side*36.8,'#a7352b');
 const company=options.label?.(boat,'NATCHEZ SHRIMP CO.',96,5,0,33,side*40.8,'#e4cf9b');
 for(const label of [name,company])if(label&&side<0)label.rotation.y=Math.PI;
}
if(P){
 for(let f=0;f<3;f++){const y=10+f*30,w=244-f*16,d=112-f*8;
  B(P.dock,w-2,.12,d-2,0,y+1.06,0);
  for(const side of[-1,1]){
   B(gold,w+1,.22,.25,0,y+2.05,side*(d/2+.55));
   B(wood,w-4,.45,1.5,0,y+13.7,side*(d/2-1));
   B(white,w-4,.4,.45,0,y+3,side*(d/2-1));
   for(let i=0;i<16;i++){const x=-(w-48)/2+i*(w-48)/15,z=side*(d/2-15.35);
    for(const dx of[-3.2,3.2])B(wood,.4,13.5,.5,x+dx,y+15,z);
    B(wood,6.8,.45,.6,x,y+8.3,z);B(wood,.22,13,.3,x,y+15,z);
   }
   for(let x=-w/2+21;x<w/2-10;x+=44){
    B(black,1.2,2.2,1.2,x,y+25.5,side*(d/2-5));
    B(P.glow,.9,1.5,1.35,x,y+25.5,side*(d/2-5));
   }
  }
 }
 for(const z of[-11,11])B(gold,66,.2,1,158,12.5,z);
 for(let x=128;x<190;x+=4)B(P.black,.18,.06,22,x,3.03,x*0);
 }
K.finish();boat.userData={floors,wheel,natchezReference:true};if(P)pbr.finishCastScene(T,boat);return boat;}
const api={plan,buildDeck,buildExterior};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.level29RiverboatReference=api;
})();

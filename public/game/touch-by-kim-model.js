'use strict';
(function(){
// A clear center aisle connects the automatic door, Kim and every styling station.
function plan(b){
 const rect=(x,y,w,h,kind)=>({x:b.x+x-w/2,y:b.y+y-h/2,w,h,kind});
 const chairs=[70,108,146].flatMap(y=>[24,b.w-24].map(x=>({x:b.x+x,y:b.y+y})));
 const solids=[rect(b.w/2,7,b.w-12,10,'products'),...chairs.map(p=>({x:p.x-10,y:p.y-11,w:20,h:22,kind:'styling-chair'})),...[40,80,120].map(x=>rect(x,30,24,30,'wash-station')),rect(25,b.h-22,30,14,'reception'),rect(47,b.h-27,10,10,'owner')];
 const doorW=48,side=(b.w-doorW)/2;
 return {chairs,solids,kim:{x:b.x+47,y:b.y+b.h-27},service:{x:b.x+64,y:b.y+b.h-25},entry:{x:b.x+b.w/2,y:b.y+b.h},doorW,walls:[{x:b.x,y:b.y,w:b.w,h:3},{x:b.x,y:b.y,w:3,h:b.h},{x:b.x+b.w-3,y:b.y,w:3,h:b.h},{x:b.x,y:b.y+b.h-3,w:side,h:3},{x:b.x+side+doorW,y:b.y+b.h-3,w:side,h:3}]};
}
function build(T,b){
 const root=new T.Group(),roof=new T.Group(),p=plan(b),batches=new Map(),geo={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(1,12,8),rod:new T.CylinderGeometry(1,1,1,12)},dummy=new T.Object3D(),color=new T.Color();
 root.name='Touch by Kim · salon';root.position.set(b.x,0,b.y);roof.name='Touch by Kim · removable ceiling';root.add(roof);
 const mat=(c,extra={})=>new T.MeshStandardMaterial({color:c,roughness:.72,...extra});
 const M={ivory:mat('#eee8da',{emissive:'#3b362f'}),black:mat('#191b1d',{roughness:.42}),gold:mat('#bd9651',{metalness:.65,roughness:.3}),mirror:mat('#a6bec0',{metalness:.7,roughness:.18}),white:mat('#faf7ee'),green:mat('#3f6b4f'),products:mat('#ffffff'),glow:new T.MeshBasicMaterial({color:'#ffedbe'})};
 function emit(target,g,m,w,h,d,x,y,z,tint){let a=batches.get(target);if(!a)batches.set(target,a=new Map());const key=g+'|'+m;if(!a.has(key))a.set(key,[]);a.get(key).push({g,m,w,h,d,x,y,z,tint});}
 const box=(m,w,h,d,x,y,z,target=root)=>emit(target,'box',m,w,h,d,x,y,z);
 const ball=(m,w,h,d,x,y,z,target=root)=>emit(target,'ball',m,w,h,d,x,y,z);
 const rod=(m,r,h,x,y,z,target=root)=>emit(target,'rod',m,r,h,r,x,y,z);
 box('ivory',b.w,1,b.h,b.w/2,0,b.h/2);
 // Fine warm marble veining, no reflection passes or downloaded textures.
 for(let z=12;z<b.h;z+=24)box('gold',b.w-7,.025,.14,b.w/2,.52,z);
 box('black',b.w,52,3,b.w/2,26,1.5);for(const x of [1.5,b.w-1.5])box('ivory',3,52,b.h,x,26,b.h/2);
 const side=(b.w-p.doorW)/2;for(const x of [side/2,b.w-side/2])box('black',side,52,3,x,26,b.h-1.5);
 box('black',p.doorW,11,3,b.w/2,46.5,b.h-1.5);box('gold',b.w-8,9,1,b.w/2,46,b.h+.25);
 box('ivory',b.w+2,2,b.h+2,b.w/2,53,b.h/2,roof);
 // White retail shelves and individually tinted bottle instances along the rear wall.
 for(const y of [17,26,35]){box('white',b.w-12,1,9,b.w/2,y,7);for(let i=0;i<30;i++){const x=9+i*(b.w-18)/29;emit(root,'rod','products',.9,3+i%3,.9,x,y+2.5,7,['#f1ece2','#204e55','#9e6e42','#384152','#c1a064'][i%5]);box('black',1,.6,1,x,y+4.4+(i%3)*.5,7);}}
 // Rear shampoo area: black recliners, porcelain bowl rims and inset dark basins.
 for(const x of [40,80,120]){box('black',20,7,20,x,5,35);ball('black',10,3,9,x,10,34);ball('black',10,8,2,x,15,43);ball('white',11,3.5,8,x,14,22);ball('black',8,1,5.4,x,16.7,22);rod('gold',.5,5,x+8,18,22);box('gold',3,.6,.8,x+7,20,22);}
 // Six stations facing opposing wall mirrors, not expensive real-time reflections.
 for(const s of p.chairs){const x=s.x-b.x,z=s.y-b.y,left=x<b.w/2,wallX=left?3.5:b.w-3.5,seatBack=left?x+7:x-7;
  box('gold',1,29,24,wallX,29,z);box('mirror',1.1,26,21,wallX+(left?.6:-.6),29,z);box('white',9,2,28,left?8:b.w-8,14,z);rod('gold',8,1,x,2,z);rod('gold',1.2,6,x,5,z);ball('black',8,2,8,x,10,z);ball('black',2,7,8,seatBack,15,z);for(const dz of [-8,8])box('gold',14,1,1,x,13,z+dz);
 }
 // Reception, mounted owner board and indoor greenery.
 box('ivory',30,13,14,25,7,b.h-22);box('black',32,1,16,25,14,b.h-22);box('gold',27,.6,.6,25,11,b.h-14.7);
 for(const x of [13,b.w-13]){rod('black',5,8,x,4,51);for(let i=0;i<4;i++)ball('green',4,7,2,x+Math.sin(i*2)*3,13+i*2,51+Math.cos(i*2)*3);}
 for(const z of [82,133]){rod('gold',.6,8,b.w/2,48,z);for(const dx of [-9,0,9]){ball('glow',2,3,2,b.w/2+dx,41,z);rod('gold',.35,5,b.w/2+dx,44,z);}box('gold',21,.6,1,b.w/2,43,z);}
 for(const [target,groups]of batches)for(const list of groups.values()){const {g,m}=list[0],mesh=new T.InstancedMesh(geo[g],M[m],list.length);mesh.name='Kim salon · '+m;mesh.userData.noBatch=true;mesh.frustumCulled=false;list.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.w,v.h,v.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(m==='products')mesh.setColorAt(i,color.set(v.tint));});target.add(mesh);}
 const door=new T.Mesh(new T.BoxGeometry(p.doorW-1,41,1),M.mirror);door.position.set(b.w/2,20.5,b.h-1);door.name='Touch by Kim · automatic door';door.userData.noBatch=true;root.add(door);
 root.userData.authoredSalon=true;return {root,roof,door,plan:p};
}
const api={plan,build};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.level29KimSalonModel=api;
})();

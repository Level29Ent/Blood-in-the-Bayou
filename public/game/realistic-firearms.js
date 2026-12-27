'use strict';
// Cosmetic game art only. Canonical axes: -Z forward, +Y up, +X right.
(function(){
const IDS=['m240','shotgun','rpg','molotov','smg','carbine','pistol','marksman','anti50','drum45','bayou9','revolver29','machinepistol','tactical12','coachgun','battle762','pdw29','sniper29','lmg29','burst29','nolaFlare','nolaFlame'].filter(id=>id!=='molotov');
const caches=new WeakMap();

function materials(T){
 const P={};
 function mat(key,name,color,roughness,metalness){
  const m=new T.MeshStandardMaterial({color,roughness,metalness});
  m.name=name;m.userData.realisticFirearm=true;m.envMapIntensity=metalness>.4?1.25:.8;
  P[key]=m;return m;
 }
 mat('steel','Parkerized gunmetal','#4d565c',.38,.68);
 mat('blue','Blued steel','#354554',.27,.72);
 mat('edge','Machined steel edges','#858c8d',.3,.85);
 mat('poly','Matte black polymer','#2b2e30',.86,.02);
 mat('rubber','Rubber','#151617',.96,0);
 mat('dark','Recessed bore','#090b0c',.9,.1);
 mat('wood','Walnut furniture','#ffffff',.52,0);
 mat('olive','Olive drab enamel','#566047',.62,.18);
 mat('tan','Desert polymer','#8b7656',.78,.02);
 mat('brass','Brass','#b99a50',.32,.8);
 mat('copper','Copper','#9d6240',.38,.75);
 mat('lens','Coated optic glass','#234f5c',.12,.55);
 mat('red','Shell casing','#8c3026',.65,0);
 mat('glove','Tactical glove','#454139',.9,0);
 mat('sleeve','survivorSleeve','#29312c',.95,0);
 mat('skin','Glove stitching','#6b6252',.92,0);
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  x.fillStyle='#70472c';x.fillRect(0,0,256,128);
  let seed=29;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
  for(let i=0;i<150;i++){
   const y=rnd()*128;x.strokeStyle=i%3?'rgba(39,20,10,.22)':'rgba(190,133,83,.25)';x.lineWidth=.5+rnd()*1.3;
   x.beginPath();x.moveTo(0,y);x.bezierCurveTo(80,y+rnd()*8-4,170,y+rnd()*8-4,256,y);x.stroke();
  }
  const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.wrapS=tex.wrapT=T.RepeatWrapping;P.wood.map=tex;P.wood.bumpMap=tex;P.wood.bumpScale=.018;
  const n=document.createElement('canvas');n.width=n.height=64;const q=n.getContext('2d');
  const im=q.createImageData(64,64);
  for(let i=0;i<64*64;i++){const v=100+Math.floor(rnd()*55);im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v;im.data[i*4+3]=255;}
  q.putImageData(im,0,0);
  const bump=new T.CanvasTexture(n);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(4,4);
  for(const k of ['steel','poly','glove','sleeve']){P[k].bumpMap=bump;P[k].bumpScale=k==='steel'?.012:.025;}
 }else P.wood.color.set('#70472c');
 return P;
}

function merge(T,g){
 g.updateMatrixWorld(true);
 const buckets=new Map(),old=[];
 g.traverse(o=>{if(o.isMesh)old.push(o);});
 for(const o of old){
  const a=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  a.applyMatrix4(o.matrixWorld);
  if(!a.attributes.uv)a.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(a.attributes.position.count*2),2));
  if(!buckets.has(o.material))buckets.set(o.material,[]);
  buckets.get(o.material).push(a);
 }
 for(const o of old){o.parent.remove(o);o.geometry.dispose();}
 for(const [m,list] of buckets){
  const out=new T.BufferGeometry();
  for(const name of ['position','normal','uv']){
   const size=list[0].attributes[name].itemSize;
   const data=new Float32Array(list.reduce((n,a)=>n+a.attributes[name].array.length,0));
   let off=0;for(const a of list){data.set(a.attributes[name].array,off);off+=a.attributes[name].array.length;}
   out.setAttribute(name,new T.BufferAttribute(data,size));
  }
  out.computeBoundingBox();out.computeBoundingSphere();
  const mesh=new T.Mesh(out,m);mesh.name=m.name;mesh.userData.noBatch=true;g.add(mesh);
  for(const a of list)a.dispose();
 }
 return g;
}

function tools(T,g,P){
 const details=[];
 function add(name,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.name=name;o.position.set(x,y,z);g.add(o);if(!details.includes(name))details.push(name);return o;}
 // Side profile points are [z,y].
 function profile(name,pts,w,m,x=0,bevel=.08){
  const s=new T.Shape();
  pts.forEach(([z,y],i)=>i?s.lineTo(-z,y):s.moveTo(-z,y));s.closePath();
  const b=Math.min(bevel,w*.2);
  const geo=new T.ExtrudeGeometry(s,{depth:Math.max(.005,w-2*b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1,steps:1,curveSegments:3});
  geo.translate(0,0,-(w-2*b)/2);geo.rotateY(Math.PI/2);
  return add(name,geo,m,x,0,0);
 }
 function box(name,w,h,d,x,y,z,m=P.steel,rx=0){
  const o=add(name,new T.BoxGeometry(w,h,d),m,x,y,z);o.rotation.x=rx;return o;
 }
 function tube(name,r1,r2,len,x,y,z,m=P.steel,axis='z',seg=16){
  // Cylinder top is +Y. After +90deg X, +Y maps to +Z.
  const o=add(name,new T.CylinderGeometry(r1,r2,len,seg),m,x,y,z);
  if(axis==='z')o.rotation.x=Math.PI/2;
  if(axis==='x')o.rotation.z=Math.PI/2;
  return o;
 }
 function between(name,a,b,r1,r2,m=P.steel,seg=12){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);
  const o=add(name,new T.CylinderGeometry(r2,r1,v.length(),seg),m);
  o.position.copy(A).add(B).multiplyScalar(.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
 }
 function sphere(name,x,y,z,sx,sy,sz,m){
  const o=add(name,new T.SphereGeometry(1,12,8),m,x,y,z);o.scale.set(sx,sy,sz);return o;
 }
 function ring(name,r,t,x,y,z,m=P.edge,axis='z'){
  const o=add(name,new T.TorusGeometry(r,t,6,18),m,x,y,z);
  if(axis==='x')o.rotation.y=Math.PI/2;if(axis==='y')o.rotation.x=Math.PI/2;return o;
 }
 function curve(name,pts,r,m,closed=false,seg=16){
  const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed);
  return add(name,new T.TubeGeometry(c,seg,r,6,closed),m);
 }
 function muzzle(x,y,z,r,brake=false){
  if(brake){
   tube('muzzle brake',r*1.35,r*1.35,1.25,x,y,z+.625,P.steel);
   for(let i=0;i<3;i++)for(const s of [-1,1])box('muzzle brake ports',.06,r*.85,.2,x+s*r*1.34,y,z+.25+i*.36,P.dark);
  }
  ring('muzzle crown',r*.83,r*.17,x,y,z+.02,P.edge);
  const bore=add('recessed muzzle',new T.CircleGeometry(r*.7,16),P.dark,x,y,z-.005);bore.rotation.y=Math.PI;
 }
 function grip(z,y,m=P.poly,len=2.65){
  profile('ergonomic pistol grip',[[z-.65,y+.2],[z+.65,y+.2],[z+.85,y-.5],[z+1.25,y-len],[z+.95,y-len-.18],[z-.15,y-len-.12],[z-.35,y-len+.35],[z-.18,y-len+.65],[z-.48,y-len+.95],[z-.32,y-len+1.3],[z-.65,y-len+1.65],[z-.55,y-.35]],1.02,m);
  for(const s of [-1,1])for(let i=0;i<5;i++){
   const yy=y-.55-i*.36,zz=z+.12+i*.1;
   box('grip checkering',.035,.08,.82,s*.515,yy,zz,m===P.wood?P.rubber:P.rubber,-.18);
  }
  return [0,y-len*.52,z+.28];
 }
 function guard(z,y,m=P.steel){
  curve('open trigger guard',[[0,y+.15,z+.85],[0,y-.65,z+.8],[0,y-.95,z+.35],[0,y-.95,z-.55],[0,y-.55,z-.95],[0,y+.15,z-1]],.105,m,false,18);
  curve('curved trigger',[[0,y+.1,z+.05],[0,y-.25,z+.12],[0,y-.55,z-.08]],.085,P.edge,false,6);
 }
 function rail(z0,z1,y,w=1.05){
  const len=z1-z0;
  profile('Picatinny rail',[[z0,y-.11],[z1,y-.11],[z1,y+.11],[z0,y+.11]],w*.72,P.steel,0,.04);
  const n=Math.max(2,Math.floor(len/.48));
  for(let i=0;i<=n;i++)box('Picatinny rail slots',w,.14,.2,0,y+.16,z0+i*len/n,P.steel);
 }
 function frontSight(z,y,h=.85){
  tube('front sight collar',.34,.34,.42,0,y,z,P.steel);
  box('front sight post',.13,h,.16,0,y+h/2+.12,z,P.dark);
  for(const s of [-1,1])profile('front sight ears',[[z-.25,y],[z+.25,y],[z+.18,y+h+.1],[z-.12,y+h+.1]],.12,P.steel,s*.34,.02);
 }
 function rearSight(z,y){
  profile('rear sight base',[[z-.32,y-.11],[z+.32,y-.11],[z+.25,y+.11],[z-.25,y+.11]],1.05,P.steel,0,.04);
  for(const s of [-1,1])profile('rear sight notch',[[z-.15,y+.08],[z+.15,y+.08],[z+.12,y+.38],[z,y+.46],[z-.12,y+.38]],.26,P.dark,s*.34,.04);
 }
 function scope(z,y,len=5.2,red=false){
  if(red){
   box('red dot mount',1.05,.4,1.65,0,y-.55,z,P.steel);
   profile('red dot housing',[[z-.8,y-.4],[z+.8,y-.4],[z+.65,y+.65],[z+.25,y+.95],[z-.45,y+.95],[z-.8,y+.55]],1.35,P.poly);
   const f=add('optic glass',new T.CircleGeometry(.48,16),P.lens,0,y+.22,z-.83);f.rotation.y=Math.PI;
   const b=add('optic glass',new T.CircleGeometry(.48,16),P.lens,0,y+.22,z+.83);
   tube('optic adjustment',.22,.22,.3,.78,y+.1,z,P.edge,'x',12);
   return;
  }
  for(const d of [-len*.25,len*.25]){
   box('scope mount',.85,.65,.48,0,y-.65,z+d,P.steel);
   ring('scope ring',.43,.1,0,y,z+d,P.steel);
  }
  tube('scope tube',.38,.38,len*.62,0,y,z,P.poly);
  tube('objective bell',.4,.7,len*.25,0,y,z-len*.4,P.steel);
  tube('scope eyepiece',.55,.43,len*.22,0,y,z+len*.39,P.rubber);
  const f=add('scope lenses',new T.CircleGeometry(.62,18),P.lens,0,y,z-len*.525-.01);f.rotation.y=Math.PI;
  add('scope lenses',new T.CircleGeometry(.47,18),P.lens,0,y,z+len*.5+.01);
  tube('elevation turret',.3,.3,.45,0,y+.55,z,P.steel,'y',12);
  tube('windage turret',.28,.28,.45,.55,y,z,P.steel,'x',12);
 }
 function stock(z,m,len=5.2,fold=false){
  if(fold){
   for(const s of [-1,1])between('folding stock strut',[s*.45,.55,z],[s*.45,.05,z+len],.13,.13,P.steel);
   profile('folding stock butt',[[z+len-.2,.9],[z+len+.35,.9],[z+len+.35,-1.65],[z+len-.2,-1.65]],1.35,P.rubber);
   return;
  }
  profile('contoured shoulder stock',[[z,.8],[z+.35,.95],[z+1.2,.88],[z+len-.6,.85],[z+len-.2,.8],[z+len,.6],[z+len,-1.55],[z+len-.15,-1.78],[z+len-.65,-1.85],[z+len*.55,-1.25],[z+2,-.85],[z+.7,-.45],[z,-.3]],1.25,m,.0,.22);
  profile('rubber butt pad',[[z+len,.72],[z+len+.35,.72],[z+len+.35,-1.85],[z+len,-1.85]],1.45,P.rubber);
  ring('sling swivel',.25,.06,0,-1.05,z+len-1.1,P.edge,'x');
 }
 function receiver(len,w,h,y,z,m=P.steel){
  profile('sculpted receiver',[[z-len/2,y-h*.3],[z-len/2+.35,y+h*.5],[z+len/2-.4,y+h*.5],[z+len/2,y+h*.15],[z+len/2,y-h*.5],[z-len/2+.5,y-h*.5]],w,m,0,.12);
  box('ejection port',.045,h*.43,len*.3,w/2+.015,y+.1,z-.35,P.dark);
  box('bolt carrier',.055,h*.16,len*.23,w/2+.04,y,z-.3,P.edge);
  for(const s of [-1,1])for(let i=0;i<3;i++)tube('receiver pins',.11,.11,.07,s*(w/2+.02),y-h*.22,z-len*.3+i*len*.3,P.edge,'x',10);
  tube('selector switch',.2,.2,.12,-w/2-.04,y-.25,z+len*.25,P.edge,'x',10);
 }
 function handguard(z0,z1,y,m,w=1.45){
  const len=z1-z0,c=(z0+z1)/2;
  profile('ventilated handguard',[[z0,y-.3],[z0,y+.35],[z0+.25,y+.62],[z0+.55,y+.75],[z1-.3,y+.75],[z1,y+.5],[z1,y-.4],[z1-.3,y-.65],[z0+.55,y-.65],[z0+.2,y-.52]],w,m,0,.2);
  const n=Math.max(2,Math.floor((len-.6)/.85));
  for(let i=0;i<n;i++)for(const s of [-1,1])box('handguard vents',.04,.28,.48,s*(w/2+.015),y+.12,z0+.55+i*(len-1)/Math.max(1,n-1),P.dark);
  for(const z of [z0+.12,z1-.12])box('handguard retaining band',w+.08,1.45,.18,0,y+.05,z,P.steel);
 }
 function magazine(z,y,len,curved,m=P.poly,w=.95){
  const c=curved?.85:0;
  profile('detachable magazine',[[z-.6,y],[z+.6,y],[z+.58-c*.12,y-len*.3],[z+.52-c*.4,y-len*.65],[z+.6-c,y-len+.08],[z+.48-c,y-len],[z-.62-c,y-len+.08],[z-.7-c*.8,y-len+.25],[z-.72-c*.35,y-len*.5],[z-.68,y-.2]],w,m,0,.12);
  for(const s of [-1,1])for(let i=0;i<3;i++){
   const yy=y-.65-i*(len-1)/3,zz=z-c*(i/3)*.65;
   box('magazine ribs',.035,.1,1.05,s*(w/2+.01),yy,zz,P.steel,.12);
  }
  box('magazine floorplate',w+.12,.22,1.5,0,y-len,z-c,P.steel);
 }
 function bipod(z,y){
  tube('bipod hinge',.25,.25,1.3,0,y,z,P.steel,'x');
  for(const s of [-1,1]){
   between('folded bipod',[s*.5,y,z],[s*.85,y-.35,z+4.5],.13,.1,P.steel);
   sphere('bipod foot',s*.85,y-.35,z+4.55,.18,.18,.3,P.rubber);
  }
 }
 return {details,add,profile,box,tube,between,sphere,ring,curve,muzzle,grip,guard,rail,frontSight,rearSight,scope,stock,receiver,handguard,magazine,bipod};
}

function build(T,id,P){
 const g=new T.Group(),k=tools(T,g,P);
 let grip=[0,-1.8,2.1],support=[0,-.85,-6],muzzle=[0,.45,-13.7],one=false;
 if(['pistol','bayou9','machinepistol','nolaFlare'].includes(id)){
  one=true;
  const flare=id==='nolaFlare',machine=id==='machinepistol';
  const len=machine?6.2:id==='bayou9'?5.8:5.3;
  const front=-len+.9,rear=.9;
  if(flare){
   k.tube('flare barrel',.72,.72,4.5,0,.65,-1.45,P.red,'z',20);
   k.tube('flare barrel band',.78,.78,.4,0,.65,-3.3,P.steel);
   k.receiver(1.8,1.35,1.5,.35,1.1,P.steel);
   k.muzzle(0,.65,-3.72,.65);
   muzzle=[0,.65,-3.73];
  }else{
   k.profile('rounded pistol slide',[[front,.15],[front,.95],[front+.15,1.18],[front+.45,1.3],[rear-.35,1.3],[rear-.1,1.18],[rear,.95],[rear,.15]],1.12,id==='bayou9'?P.blue:P.steel,0,.16);
   k.box('ejection port',.045,.48,1.35,.625,.85,-.65,P.dark);
   k.box('barrel hood',.055,.25,.85,.65,.78,-.6,P.edge);
   for(const s of [-1,1])for(let i=0;i<7;i++)k.box('slide serrations',.035,.78,.065,s*.62,.72,.05+i*.12,P.dark,-.12);
   k.tube('pistol barrel',.29,.29,.65,0,.76,front-.12,P.blue);
   k.muzzle(0,.76,front-.46,.29,machine);
   muzzle=[0,.76,front-.47];
   k.box('front sight post',.15,.22,.25,0,1.4,front+.4,P.dark);
   k.rearSight(rear-.35,1.3);
  }
  k.profile('pistol frame',[[front+.6,.18],[1.45,.18],[1.65,-.15],[.9,-.55],[-1.4,-.48],[front+.6,-.25]],1.12,flare?P.wood:P.poly);
  grip=k.grip(.65,-.25,flare?P.wood:id==='bayou9'?P.wood:P.poly,2.65);
  k.guard(-.65,-.48,P.poly);
  k.box('magazine base',1.15,.22,1.45,0,-3.05,1.2,P.steel);
  k.profile('hammer',[[.85,.5],[1.35,.55],[1.55,1.15],[1.25,1.2]],.35,P.blue);
  k.box('slide stop',.12,.16,.85,-.65,.05,-.15,P.edge);
  if(machine)k.box('extended magazine',.85,1.8,1.05,0,-3.8,1.35,P.steel,-.18);
  support=[-.65,grip[1],grip[2]-.15];
 }else if(id==='revolver29'){
  one=true;
  k.profile('revolver frame',[[-1.65,-.25],[-1.65,1.05],[-1.4,1.25],[1.15,1.25],[1.65,.65],[1.55,-.25],[1.25,-.55],[-.3,-.55]],.88,P.blue,0,.12);
  k.tube('revolver cylinder',.84,.84,1.65,0,.48,-.25,P.steel,'z',32);
  for(const z of [-1.08,.58])k.tube('cylinder end bevel',.73,.73,.12,0,.48,z,P.blue,'z',32);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   k.between('cylinder flute',[Math.cos(a)*.81,.48+Math.sin(a)*.81,-.82],[Math.cos(a)*.81,.48+Math.sin(a)*.81,.32],.105,.105,P.blue,12);
   const c=k.add('cylinder chamber',new T.CircleGeometry(.22,10),P.dark,Math.cos(a)*.52,.48+Math.sin(a)*.52,-1.19);c.rotation.y=Math.PI;
  }
  k.tube('revolver barrel',.31,.37,4.8,0,.85,-3.95,P.blue,'z',32);
  k.tube('ejector shroud',.25,.25,3.5,0,.35,-3.3,P.blue);
  k.tube('rounded barrel rib',.14,.14,4.7,0,1.2,-3.95,P.blue,'z',20);
  k.tube('cylinder release',.16,.16,.12,-.49,.65,.95,P.edge,'x',16);
  k.muzzle(0,.85,-6.37,.34);
  k.profile('front sight',[[-6.1,1.2],[-5.3,1.2],[-5.7,1.7],[-6.1,1.7]],.14,P.edge);
  k.profile('hammer',[[1.1,.55],[1.65,.8],[1.95,1.55],[1.55,1.6],[1.05,1.05]],.38,P.steel);
  // Curved walnut grip, with the hand seated high beneath the hammer.
  k.profile('contoured revolver grip',[[.3,-.25],[1.35,-.3],[1.7,-.65],[1.85,-1.15],[1.8,-1.7],[1.65,-2.25],[1.3,-2.65],[.65,-2.72],[.25,-2.45],[.35,-2.05],[.15,-1.65],[.28,-1.25],[.05,-.85]],.96,P.wood,0,.2);
  for(const s of [-1,1])k.tube('grip panel screw',.12,.12,.06,s*.49,-1.55,1.05,P.edge,'x',16);
  grip=[0,-1.48,1.0];k.guard(-.45,-.5,P.blue);
  support=[-.65,grip[1],grip[2]-.15];muzzle=[0,.85,-6.38];
 }else if(id==='rpg'){
  const y=1.4;
  k.tube('launcher tube',.72,.72,18.5,0,y,-3.5,P.steel,'z',20);
  k.tube('wooden heat shield',1.08,1.08,6.2,0,y,-1.8,P.wood,'z',20);
  for(const z of [-4.9,-1.8,1.3])k.ring('heat shield band',1.08,.1,0,y,z,P.steel);
  k.tube('rear venturi',1.45,.72,3.2,0,y,7.1,P.steel,'z',20);
  k.ring('venturi rim',1.4,.12,0,y,8.7,P.edge);
  k.add('venturi opening',new T.CircleGeometry(1.28,20),P.dark,0,y,8.72);
  k.tube('rocket body',.65,.65,2.5,0,y,-13.4,P.steel);
  k.tube('warhead rear',1.48,.65,1.8,0,y,-15.1,P.olive,'z',20);
  // Lathe gives the warhead a curved ogive.
  const pts=[[0,0],[1.48,0],[1.5,.65],[1.3,1.5],[.9,2.4],[.4,3.2],[.12,3.7],[0,3.7]].map(p=>new T.Vector2(...p));
  const og=k.add('ogive warhead',new T.LatheGeometry(pts,24),P.olive,0,y,-16);og.rotation.x=-Math.PI/2;
  k.tube('warhead fuze',.16,.2,.8,0,y,-20.05,P.edge);
  k.ring('warhead seam',1.48,.07,0,y,-16,P.steel);
  grip=k.grip(1.1,.55,P.wood,2.8);k.guard(-.2,.35);
  k.grip(-5.2,.55,P.wood,2.3);support=[0,-.65,-5];
  k.box('launcher sight mount',.65,.55,1.8,-1.05,2.05,-2.5,P.steel);
  k.tube('launcher optic',.48,.48,3.1,-1.55,2.65,-3,P.olive);
  k.tube('launcher optic bell',.48,.65,.9,-1.55,2.65,-4.9,P.steel);
  k.add('launcher optic lens',new T.CircleGeometry(.4,16),P.lens,-1.55,2.65,-1.43);
  k.frontSight(-10.5,2.05,.8);k.rearSight(2.1,2.1);
  muzzle=[0,y,-20.46];
 }else if(id==='nolaFlame'){
  k.tube('flamethrower lance',.36,.42,13.5,0,.55,-6.1,P.steel);
  k.tube('nozzle shroud',.72,.62,3.1,0,.55,-11.7,P.blue,'z',20);
  for(let i=0;i<5;i++)k.ring('nozzle cooling ring',.72,.09,0,.55,-10.5-i*.55,P.edge);
  k.tube('nozzle tip',.4,.55,.8,0,.55,-13.6,P.steel);
  k.muzzle(0,.55,-14.02,.4);
  k.tube('pilot light tube',.12,.12,3.6,0,-.05,-12,P.brass);
  k.receiver(4.2,1.35,1.5,.4,1,P.olive);
  for(const s of [-1,1]){
   k.tube('fuel cylinder',.85,.85,5.2,s*.88,.35,4.5,P.olive,'z',20);
   k.sphere('fuel cylinder end',s*.88,.35,7.1,.85,.85,.65,P.olive);
   k.sphere('fuel cylinder end',s*.88,.35,1.9,.85,.85,.45,P.olive);
   for(const z of [3,6])k.ring('fuel cylinder strap',.87,.1,s*.88,.35,z,P.steel);
  }
  k.curve('braided fuel hose',[[1.1,-.2,3],[1.5,-1.3,1],[1.1,-1.4,-2],[.5,-.3,-5]],.18,P.rubber,false,20);
  k.tube('pressure valve',.3,.3,.7,0,1.4,1.5,P.brass,'y');
  k.ring('pressure gauge',.38,.08,-.78,.65,.8,P.brass,'x');
  grip=k.grip(1.7,-.35,P.poly,2.6);k.guard(.35,-.4);
  k.grip(-5.5,.2,P.wood,2.2);support=[0,-.9,-5.3];
  k.frontSight(-10.2,1.1,.5);
  muzzle=[0,.55,-14.03];
 }else{
  const shotgun=id==='shotgun'||id==='tactical12'||id==='coachgun';
  const smg=['smg','drum45','pdw29'].includes(id);
  const lmg=id==='m240'||id==='lmg29';
  const sniper=id==='marksman'||id==='sniper29'||id==='anti50';
  const wooden=['shotgun','coachgun','marksman','battle762','drum45'].includes(id);
  const furniture=wooden?P.wood:id==='lmg29'||id==='m240'?P.olive:id==='anti50'?P.tan:P.poly;
  let front=smg?-8.3:id==='anti50'?-21:sniper?-18.5:lmg?-16.5:shotgun?-14.8:-13.7;
  if(id==='coachgun')front=-11.8;
  if(id==='pdw29')front=-7.2;
  const y=shotgun?.6:.45;
  const w=lmg?1.85:id==='anti50'?1.8:1.45;
  k.receiver(smg?4.8:5.8,w,lmg?1.9:1.55,y-.05,.2,wooden?P.blue:P.steel);
  k.profile('lower receiver',[[-2.1,-.25],[2.7,-.25],[2.8,-.85],[1.6,-1.15],[-.1,-1.15],[-.4,-1.65],[-2.1,-1.65]],w*.88,wooden?P.wood:P.poly);
  grip=k.grip(2.05,-.8,wooden?P.wood:P.poly,2.65);
  k.guard(.65,-1.05,wooden?P.blue:P.poly);
  const handEnd=smg?-5.8:id==='coachgun'?-7.5:-9.5;
  k.handguard(handEnd,-2.55,y-.3,furniture,w);
  support=[0,y-1.05,(handEnd-2.55)/2];
  if(id==='coachgun'){
   for(const s of [-1,1]){
    k.tube('double shotgun barrel',.36,.36,front*-1-2.5,s*.38,y,(front-2.5)/2,P.blue);
    k.muzzle(s*.38,y,front,.36);
   }
   k.box('barrel rib',.3,.15,-front-2.5,0,y+.35,(front-2.5)/2,P.steel);
  }else{
   const br=id==='anti50'?.43:shotgun?.36:lmg?.34:smg?.23:.25;
   const brake=!shotgun&&!smg||id==='smg';
   const end=front+(brake?1.25:.05);
   k.tube('cylindrical barrel',br,br*1.12,-2.5-end,0,y,(-2.5+end)/2,P.blue,'z',18);
   k.muzzle(0,y,front,br,brake);
  }
  muzzle=[0,y,front-.01];
  if(shotgun){
   if(id!=='coachgun'){
    k.tube('tubular magazine',.27,.27,-handEnd+1,0,y-.78,(handEnd-2.5)/2-.5,P.steel);
    k.tube('magazine cap',.34,.34,.45,0,y-.78,handEnd-1.2,P.edge);
   }
   for(let i=0;i<5;i++){
    k.tube('side saddle shell',.2,.2,.85,-w/2-.22,y-.05,-1.7+i*.65,P.red,'y',10);
    k.tube('shell brass',.21,.21,.22,-w/2-.22,y-.48,-1.7+i*.65,P.brass,'y',10);
   }
   if(id==='tactical12'){
    k.rail(-8.5,2.5,1.25);
    k.scope(-.2,2.35,3,true);
    k.box('ghost ring rear sight',.8,.3,.4,0,1.55,2.2,P.steel);
   }else k.sphere('shotgun bead',0,y+.48,front+.65,.12,.12,.12,P.brass);
  }else if(lmg){
   k.profile('machine gun feed cover',[[-2.7,1.25],[-2.5,1.65],[2.4,1.65],[2.8,1.25]],1.9,P.steel);
   k.profile('ammunition box',[[-2.1,-.7],[1.5,-.7],[1.5,-3.8],[-2.1,-3.8]],2.5,P.olive,-1.65,.12);
   for(const z of [-1.6,1])k.box('ammunition box latch',2.58,.25,.3,-1.65,-1.1,z,P.steel);
   for(let i=0;i<9;i++){
    const t=i/8,x=-2.5+t*2.5,yy=-.55+Math.sin(t*Math.PI*.8)*1.65;
    k.tube('ammunition belt cartridge',.17,.17,1.25,x,yy,-.8,P.brass,'z',10);
    k.tube('ammunition belt bullet',.17,.03,.55,x,yy,-1.7,P.copper,'z',10);
   }
   for(let i=0;i<5;i++)k.ring('barrel cooling collar',.4,.09,0,y,-10.2-i*.65,P.steel);
   k.tube('gas cylinder',.18,.18,6,0,y-.65,-11.5,P.steel);
   k.curve('carrying handle',[[0,1.1,-8],[0,2.1,-7.6],[0,2.1,-4.8],[0,1.1,-4.4]],.16,P.poly);
   k.bipod(-12.5,y-.35);
   k.rail(-1.8,2,1.7);k.rearSight(1.8,2.05);k.frontSight(front+2,y,1.1);
  }else{
   if(id==='drum45'){
    k.box('drum magazine neck',.85,1.5,1.2,0,-1.8,-1.2,P.steel);
    k.tube('drum magazine',1.65,1.65,1.45,0,-3.35,-1.2,P.steel,'x',24);
    for(const s of [-1,1]){k.ring('drum rim',1.35,.1,s*.74,-3.35,-1.2,P.edge,'x');k.tube('drum hub',.4,.4,.15,s*.8,-3.35,-1.2,P.edge,'x');}
   }else if(id==='pdw29'){
    k.profile('horizontal PDW magazine',[[-3.2,1.25],[2.5,1.25],[2.5,1.85],[-3.2,1.85]],1.3,P.poly);
   }else{
    k.magazine(-1.2,-1.1,sniper?2.1:smg?3.5:id==='battle762'?3.2:3.8,!sniper&&!smg,wooden?P.steel:P.poly);
   }
   k.rail(smg?-5.5:-8.8,2.6,1.2);
   if(sniper){
    k.scope(-.4,2.55,id==='anti50'?6.5:5.5);
    if(id==='anti50'||id==='sniper29')k.bipod(-10,y-.35);
   }else if(id==='carbine'||id==='burst29'||id==='pdw29'){
    k.scope(.1,2.35,3,true);k.frontSight(handEnd-.25,y,.95);
   }else{
    k.rearSight(1.9,1.5);k.frontSight(handEnd-.25,y,1.05);
   }
   if(!smg)k.tube('gas tube',.13,.13,3.2,0,y+.48,handEnd-1.1,P.steel);
  }
  k.tube('charging handle',.16,.16,.85,-w/2-.35,y+.35,-1.3,P.edge,'x');
  k.stock(2.9,furniture,smg?3.8:5.4,id==='smg');
  if(id==='anti50'||id==='sniper29')k.profile('raised cheek rest',[[4.2,.85],[7.7,.85],[7.7,1.4],[4.5,1.35]],1.15,P.rubber);
 }
 g.userData.firearm=id;
 g.userData.details=k.details;
 g.userData.weaponSockets={grip,support,muzzle,oneHanded:one};
 if(id==='revolver29')g.userData.weaponSockets.revolver=true;
 return merge(T,g);
}

function buildHands(T,P,sockets){
 const g=new T.Group(),k=tools(T,g,P);
 const [gx,gy,gz]=sockets.grip;
 // Right palm on the outside of the grip; fingers curl around its front and left side.
 k.sphere('right palm',gx+.72,gy,gz+.12,.48,1.02,.82,P.glove);
 for(let i=0;i<4;i++){
  const y=gy+.65-i*.43,z=gz-.1+i*.07;
  k.curve('right fingers',[[gx+.85,y,z+.35],[gx+.72,y,z-.65],[gx,y,z-.85],[gx-.62,y,z-.45]],.21,P.glove,false,10);
 }
 k.curve('right thumb',[[gx+.65,gy+.65,gz+.65],[gx+.15,gy+.95,gz+.05],[gx-.55,gy+.75,gz-.35]],.24,P.glove,false,8);
  if(sockets.revolver){
   // A continuous palm and thumb web close around the back of the revolver grip.
   const palmBack=k.sphere('right hand backstrap',gx-.02,gy-.05,gz+.82,.72,1.02,.4,P.glove);
   palmBack.rotation.z=-.18;
   k.between('right palm to wrist',[gx+.25,gy-.65,gz+.65],[gx+1.05,gy-1.3,gz+1.2],.48,.52,P.glove,16);
  }

 k.between('right wrist',[gx+.75,gy-.65,gz+.45],[gx+1.05,gy-1.35,gz+1.25],.52,.58,P.glove);
 k.between('right sleeve',[gx+1.05,gy-1.25,gz+1.15],[gx+3.5,gy-13,gz+7],.65,1.15,P.sleeve,14);
 const [sx,sy,sz]=sockets.support;
 if(sockets.oneHanded){
  k.sphere('support palm',gx-.78,gy-.15,gz+.05,.43,.9,.75,P.glove);
  for(let i=0;i<3;i++)k.curve('support fingers',[[gx-.85,gy+.35-i*.48,gz+.2],[gx-.65,gy+.3-i*.48,gz-.8],[gx+.15,gy+.3-i*.48,gz-.95]],.19,P.glove,false,8);
  k.between('left sleeve',[gx-.85,gy-.8,gz+.5],[-3.2,gy-15,gz+7],.6,1.15,P.sleeve,14);
 }else{
  k.sphere('left palm',sx-.12,sy-.25,sz,.85,.43,1.05,P.glove);
  for(let i=0;i<4;i++){
   const z=sz-.72+i*.46;
   k.curve('left fingers',[[sx-.65,sy-.25,z],[sx-.98,sy+.3,z],[sx-.85,sy+.85,z]],.2,P.glove,false,8);
  }
  k.curve('left thumb',[[sx+.45,sy-.15,sz+.5],[sx+.95,sy+.3,sz+.1],[sx+.9,sy+.65,sz-.45]],.23,P.glove,false,8);
  k.between('left wrist',[sx-.2,sy-.5,sz+.65],[sx-.65,sy-1.25,sz+1.65],.5,.57,P.glove);
  k.between('left sleeve',[sx-.6,sy-1.15,sz+1.5],[-3.6,sy-15,sz+7],.62,1.15,P.sleeve,14);
 }
 merge(T,g);
 g.name='first-person gripping hands';
 g.traverse(o=>{o.userData.firstPersonOnly=true;o.userData.noBatch=true;});
 return g;
}

function create(T,id,options={}){
 if(!IDS.includes(id))return null;
 let c=caches.get(T);if(!c){c={P:materials(T),models:new Map(),hands:new Map()};caches.set(T,c);}
 if(!c.models.has(id)){const m=build(T,id,c.P);m.name='Realistic firearm · '+id;c.models.set(id,m);}
 const m=c.models.get(id).clone(true);
 if(options.firstPerson){
  if(!c.hands.has(id))c.hands.set(id,buildHands(T,c.P,m.userData.weaponSockets));
  m.add(c.hands.get(id).clone(true));
 }
 return m;
}
// Preserve the legacy +X orientation used by progression and special-equipment displays.
function wrapped(T,id,options={}){
 const inner=create(T,id,options);if(!inner)return null;
 const g=new T.Group();inner.rotation.y=-Math.PI/2;g.add(inner);
 const tr=p=>[-p[2],p[1],p[0]];
 const s=inner.userData.weaponSockets;
 g.name='Realistic firearm · '+id;
 g.userData.firearm=id;g.userData.details=inner.userData.details;
 g.userData.weaponSockets={grip:tr(s.grip),support:tr(s.support),muzzle:tr(s.muzzle),oneHanded:s.oneHanded};
 if(s.revolver)g.userData.weaponSockets.revolver=true;
 g.userData.legacyForwardX=true;
 return g;
}
const api={IDS,create,wrapped};
if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')window.level29RealisticFirearms=api;
})();

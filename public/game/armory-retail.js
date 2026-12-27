'use strict';
(function(){
// Cosmetic stock silhouettes only; inventory, unlocks and purchasing stay in the game.
function palette(T){
 const pbr = typeof window !== 'undefined' && window.level29InteriorPBR ? window.level29InteriorPBR.getMaterials(T) : null;
 if (pbr){
  return {
   wood: pbr.oak,
   walnut: pbr.walnut,
   pale: pbr.slatwall,
   floor: pbr.tileFloor,
   black: pbr.darkIron,
   steel: pbr.brushedSteel,
   gunmetal: pbr.gunmetal,
   brass: pbr.brass,
   velvet: pbr.velvet,
   cream: pbr.ammoCream,
   red: pbr.ammoRed,
   green: pbr.ammoOlive,
   glass: pbr.glass,
   glow: pbr.warmGlow
  };
 }
 return {
  wood:new T.MeshStandardMaterial({color:'#8d5f36',roughness:.56,metalness:.02}),
  walnut:new T.MeshStandardMaterial({color:'#5a351b',roughness:.42,metalness:.04}),
  pale:new T.MeshStandardMaterial({color:'#a27a4f',roughness:.58,metalness:.04}),
  floor:new T.MeshStandardMaterial({color:'#c8bba4',roughness:.45,metalness:.04}),
  black:new T.MeshStandardMaterial({color:'#222629',roughness:.42,metalness:.72}),
  steel:new T.MeshStandardMaterial({color:'#9ca6ae',roughness:.22,metalness:.90}),
  gunmetal:new T.MeshStandardMaterial({color:'#252e37',roughness:.24,metalness:.88}),
  brass:new T.MeshStandardMaterial({color:'#c5993e',roughness:.24,metalness:.90}),
  velvet:new T.MeshStandardMaterial({color:'#2c181a',roughness:.94}),
  cream:new T.MeshStandardMaterial({color:'#e6dcc2',roughness:.68}),
  red:new T.MeshStandardMaterial({color:'#9c2c24',roughness:.48}),
  green:new T.MeshStandardMaterial({color:'#415038',roughness:.52,metalness:.32}),
  glass:new T.MeshStandardMaterial({color:'#d8f0f0',transparent:true,opacity:.14,depthWrite:false,roughness:.06,metalness:.08}),
  glow:new T.MeshBasicMaterial({color:'#ffefc8'})
 };
}
function silhouette(T,id){
 const factory=typeof window!=='undefined'?window.level29FirearmModels:require('./firearm-models.js');
 const g=factory.create(T,id);if(!g)throw Error('Unsupported retail firearm: '+id);
 // Gameplay points down -Z. The retail fixture contract points the barrel along +X.
 g.rotation.y=-Math.PI/2;g.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(g),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),s=(id==='pistol'?9:30)/size.x;
 const root=new T.Group();root.name='Detailed retail stock · '+id;g.scale.setScalar(s);g.position.copy(center).multiplyScalar(-s);root.add(g);return root;
}
function addFramedHeaderSign(T, parent, title, subtitle, w, h, x, y, z, P){
 const g = new T.Group(); g.name = 'Framed interior sign · ' + title; g.position.set(x, y, z);
 // Walnut wood plaque backing + mitered brass frame
 const back = new T.Mesh(new T.BoxGeometry(w + 2.2, h + 2.0, 1.1), P.walnut || P.wood);
 g.add(back);
 const bMat = P.brass || P.steel;
 const topBar = new T.Mesh(new T.BoxGeometry(w + 2.6, 0.7, 1.45), bMat); topBar.position.y = h / 2 + 0.9; g.add(topBar);
 const botBar = new T.Mesh(new T.BoxGeometry(w + 2.6, 0.7, 1.45), bMat); botBar.position.y = -h / 2 - 0.9; g.add(botBar);
 const lBar = new T.Mesh(new T.BoxGeometry(0.7, h + 2.4, 1.45), bMat); lBar.position.x = -w / 2 - 1.0; g.add(lBar);
 const rBar = new T.Mesh(new T.BoxGeometry(0.7, h + 2.4, 1.45), bMat); rBar.position.x = w / 2 + 1.0; g.add(rBar);
 const pbrApi = typeof window !== 'undefined' ? window.level29InteriorPBR : null;
 const tex = pbrApi ? pbrApi.framedSignTexture(T, title, subtitle, { bg: '#271b12', border: '#cfa355', fg: '#f8eed8', sub: '#d7bc86' }) : null;
 if (tex){
  const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.12 }));
  face.position.z = 0.62;
  g.add(face);
 }
 parent.add(g);
 return g;
}
function build(T,v,parent,world,sign,P=palette(T)){
 const b=v.b,g=new T.Group();g.name='Reference gun-store retail';parent.add(g);
 const q=world.batch(g),part=(w,h,d,x,y,z,m)=>q.box(w,h,d,x,y,z,m),mid=b.x+b.w/2;
 const walnut=P.walnut||P.wood, brass=P.brass||P.steel, velvet=P.velvet||P.black, floorMat=P.floor||P.pale;
 const stats={handgunCabinets:0,displayPistols:0,priceCards:0};
 const solid=(x,z,w,d)=>v.furniture.push({x:x-w/2,y:z-d/2,w,h:d});

 // Realistic grouted travertine/ceramic tile floor + walnut baseboard trim
 part(b.w-8,.28,b.h-8,mid,.85,b.y+b.h/2,floorMat);
 // Warm architectural timber ceiling beams & industrial brass/steel light canopies (emissive only, zero dynamic lights)
 for(let z=b.y+24;z<b.y+b.h-10;z+=36){
  part(b.w-10,1.4,1.8,mid,49.8,z,walnut);
 }
 for(let x=b.x+28;x<b.x+b.w-15;x+=46)for(let z=b.y+30;z<b.y+b.h-15;z+=46){
  part(22,.8,10,x,49.2,z,P.black);
  part(21,.3,9.2,x,48.6,z,brass);
  part(19.5,.35,7.8,x,48.35,z,P.glow);
 }

 // Back-wall aged-oak slatboard gallery: rich wood grain, brushed steel T-channels, walnut crown molding & long guns
 const board=new T.Group();board.name='Slatwall long-gun gallery';board.position.set(mid,0,b.y+5);g.add(board);
 const qb=world.batch(board),bp=(w,h,d,x,y,z,m)=>qb.box(w,h,d,x,y,z,m);
 bp(b.w-12,42,1.1,0,24,0,P.pale);
 // Lower walnut wainscot plinth + crown molding + recessed warm cove strip
 bp(b.w-11,6.5,1.6,0,4.2,0.35,walnut);
 bp(b.w-10,2.2,2.6,0,45.2,0.85,walnut);
 bp(b.w-14,0.45,0.6,0,43.8,1.5,P.glow);
 // Brushed steel horizontal slat tracks
 for(let y=9;y<39;y+=3.2)bp(b.w-12.5,.24,.45,0,y,.65,P.steel);
 // Walnut vertical frame pilasters
 for(const x of [-(b.w-12)/2,(b.w-12)/2])bp(1.8,43,2.2,x,24,.5,walnut);
 const columns=Math.max(2,Math.floor((b.w-20)/36)),spacing=(b.w-20)/columns;
 for(let row=0;row<2;row++)for(let col=0;col<columns;col++){
  const x=-(b.w-20)/2+spacing*(col+.5),y=18.5+row*10.5,id=['carbine','marksman','shotgun'][(col+row)%3];
  const gun=silhouette(T,id,P);gun.scale.setScalar(Math.min(.88,(spacing-4)/30));gun.position.set(x,y,2.3);board.add(gun);
  // Brushed steel dual-prong display hooks + walnut backing block + brass-edged spec tag
  for(const dx of [-6.5,5.5]){
   bp(.55,2.4,2.4,x+dx,y-1.2,1.3,P.steel);
   bp(.45,.45,1.4,x+dx,y-2.1,2.2,brass);
  }
  bp(2.8,2.2,.2,x-7.2,y-3.4,1.2,walnut);
  bp(2.3,1.7,.22,x-7.2,y-3.4,1.35,P.cream);
 }
 // Upper decorative rifle row flanking the BAYOU ARSENAL sign
 for(let col=0;col<columns;col++){
  const x=-(b.w-20)/2+spacing*(col+.5);
  if(Math.abs(x) < 22) continue;
  const gun=silhouette(T,col%2?'marksman':'shotgun',P);gun.scale.setScalar(Math.min(.84,(spacing-5)/30));gun.position.set(x,38.5,2.3);board.add(gun);
  for(const dx of [-6,5])bp(.5,2.2,2.2,x+dx,37.4,1.3,P.steel);
 }
 qb.finish();

 // Crisp framed wood-and-brass BAYOU ARSENAL interior sign (ZERO actor real names!)
 addFramedHeaderSign(T, g, 'BAYOU ARSENAL', 'FIREARMS · AMMUNITION · EST. NOLA', Math.min(44, b.w - 30), 8.2, mid, 38.8, b.y + 6.4, P);

 // Side-wall walnut/oak racks with upright long guns above textured ammo cubbies
 const count=Math.max(5,Math.min(14,Math.floor((b.h-32)/13)));
 for(const side of [-1,1]){
  const rack=new T.Group();rack.name='Upright oak rifle rack';rack.position.set(side<0?b.x+5:b.x+b.w-5,0,b.y+14+(b.h-42-Math.min(34,b.h*.25))/2);rack.rotation.y=side<0?Math.PI/2:-Math.PI/2;g.add(rack);
  const qr=world.batch(rack),length=b.h-42-Math.min(34,b.h*.25);
  qr.box(length,40,1.1,0,23.5,0,walnut);
  for(const y of [5,13,28,42])qr.box(length,1.4,4.2,0,y,1.8,P.wood);
  qr.box(length,0.4,0.4,0,28.5,3.8,brass);
  for(let i=0;i<count;i++){
   const x=-length/2+(i+.5)*length/count;
   // Butt-down presentation: local +X barrel rotates toward the ceiling.
   const gun=silhouette(T,i%3===0?'shotgun':'marksman',P);gun.rotation.z=Math.PI/2;gun.scale.setScalar(.84);gun.position.set(x,25,3.1);rack.add(gun);
   qr.box(2.0,2.8,.2,x+2,20.5,4.2,P.cream);
   qr.box(length/count-1.2,4.0,4.2,x,8,3,i%2?P.red:P.green);
   qr.box(length/count-2.2,1.0,.2,x,8,5.2,P.cream);
   qr.box(1.1,0.5,0.5,x,10.2,4.8,brass);
  }
  qr.finish();
 }

 // Oak-framed tall handgun vitrines hug the side walls, behind existing low counters.
 for(const side of [-1,1]){
  const run=Math.min(34,b.h*.25),z=b.y+b.h-25-run/2,x=side<0?b.x+6:b.x+b.w-6,front=x-side*3.8;
  part(7.4,3.2,run,x,3,z,walnut);part(.6,33,run,x+side*2.7,20.5,z,P.pale);
  for(const zz of [z-run/2,z+run/2])part(7.6,38,1.1,x,20.5,zz,walnut);
  part(7.6,1.6,run+1.2,x,39.5,z,walnut);
  for(let row=0;row<4;row++){
   const y=7+row*7.5;
   part(6.8,.25,run-1,x,y,z,P.glass);
   part(5.6,.18,run-2,x,y+.22,z,velvet);
   part(.3,.25,run-2,x+side*2,y+5.7,z,P.glow);
   for(let j=0;j<4;j++){
    const zz=z-run/2+4+j*(run-8)/3,gun=silhouette(T,'pistol',P);gun.scale.setScalar(.50);gun.rotation.y=side<0?0:Math.PI;gun.position.set(x,y+2.1,zz);g.add(gun);stats.displayPistols++;
    part(.12,1.7,2.3,front,y+.9,zz,P.cream);part(.15,.2,1.7,front-side*.08,y+1.1,zz,P.black);stats.priceCards++;
   }
  }
  part(.12,34,run,front,21,z,P.glass);part(.6,36,.6,front,21,z,brass);stats.handgunCabinets++;
  solid(x,z,8,run+1);
 }

 // Center rear reflective glass display counter: aged-oak base with shaker panels, brass kickplate, velvet pistol trays & brass shotgun shells
 const counterZ=b.y+13.5,counterW=Math.min(58,b.w-70);
 // Oak cabinet base + dark brass kickplate + walnut counter lip
 part(counterW,7.2,12,mid,4.6,counterZ,P.wood);
 part(counterW+.4,1.1,12.4,mid,1.5,counterZ,brass);
 // Recessed dark walnut shaker panels on front of counter
 for(let i=-1;i<=1;i++){
  part(counterW/3 - 2.6, 4.4, 0.35, mid + i*(counterW/3 - 0.4), 5.0, counterZ + 6.05, walnut);
  part(counterW/3 - 3.6, 3.6, 0.42, mid + i*(counterW/3 - 0.4), 5.0, counterZ + 6.1, P.wood);
 }
 // Velvet-lined display deck + brushed steel/brass edge rail
 part(counterW, .7, 13, mid, 8.5, counterZ, walnut);
 part(counterW-1.6, .35, 11.4, mid, 9.0, counterZ, velvet);
 // Transparent clearcoat glass vitrine enclosure (top, front, back, sides) with slim dark-iron & brass corner frames
 part(counterW-1.2, 6.2, .25, mid, 12.2, counterZ+6.1, P.glass);
 part(counterW-1.2, 6.2, .25, mid, 12.2, counterZ-6.1, P.glass);
 part(counterW, .35, 12.8, mid, 15.5, counterZ, P.glass);
 for(const side of [-1,1]){
  part(.25, 6.2, 12.2, mid+side*(counterW/2-.3), 12.2, counterZ, P.glass);
  for(const dz of [-6.1, 6.1]) part(.55, 6.8, .55, mid+side*(counterW/2-.2), 12.2, counterZ+dz, P.black);
 }
 part(counterW+.3, .45, .45, mid, 15.5, counterZ+6.2, brass);
 part(counterW+.3, .3, .3, mid, 15.0, counterZ-5.6, P.glow);

 // Velvet pistol presentation trays + angled handguns + brass/red shotgun shells inside the reflective glass counter
 for(const x of [-counterW*.30, 0, counterW*.30]){
  part(10.5, .45, 7.6, mid+x, 9.35, counterZ, walnut);
  part(9.5, .5, 6.6, mid+x, 9.45, counterZ, velvet);
  const gun=silhouette(T,'pistol',P);gun.scale.setScalar(.66);gun.rotation.x=-Math.PI/2.4;gun.rotation.z=.15;gun.position.set(mid+x,10.6,counterZ);g.add(gun);
  // Crisp price card beside each display pistol
  part(2.6, .18, 1.5, mid+x+3.5, 9.6, counterZ+2.6, P.cream);
 }
 // Brass-base & red-hull shotgun shell rows + compact ammo boxes inside the case
 for(const sx of [-counterW*.15, counterW*.15]){
  for(let k=-2;k<=2;k++){
   part(.55, 1.5, .55, mid+sx+k*.85, 10.1, counterZ+2.4, P.red);
   part(.58, .5, .58, mid+sx+k*.85, 9.5, counterZ+2.4, brass);
  }
  part(4.2, 2.2, 3.0, mid+sx, 10.3, counterZ-2.2, sx<0?P.green:P.red);
  part(3.2, .9, .15, mid+sx, 10.4, counterZ-.65, P.cream);
 }
 solid(mid,counterZ,counterW,13);

 // Flanking oak ammunition shelves with olive steel ammo cans & red/cream ammo boxes
 for(const side of [-1,1]){
  const w=Math.max(14,(b.w-counterW-28)/2),x=mid+side*(counterW/2+5+w/2);
  for(const y of [2.2,8.4]){
   part(w,1.1,9.5,x,y,b.y+10.5,walnut);
   for(let i=0;i<4;i++){
    const xx=x-w*.36+i*w*.24;
    part(w*.19,4.2,6.2,xx,y+2.7,b.y+10.5,i%2?P.green:P.red);
    part(w*.15,1.1,.2,xx,y+2.8,b.y+13.7,P.cream);
    if(i%2) part(w*.16, .45, .8, xx, y+5.0, b.y+10.5, brass);
   }
  }
  solid(x,b.y+10.5,w,10.5);
 }

 // Sleek low-profile brass-trimmed register placed at far right corner of counter (never obscuring center wall rifles)
 const regX = mid + counterW * 0.43;
 part(4.8, 1.1, 4.2, regX, 16.3, counterZ - 1.5, P.black);
 part(4.0, 2.4, .5, regX, 17.8, counterZ - 2.6, P.black);
 part(3.3, 1.6, .15, regX, 17.8, counterZ - 2.3, P.green);
 part(5.2, .25, 3.4, mid - counterW * 0.36, 15.85, counterZ - 1.2, P.cream);

 const label=sign(g,'AMMUNITION · SPORTING GOODS',Math.min(96,b.w-18),3.6,mid,45.2,b.y+6.8,'#f4e7c9');
 if(label)label.name='Retail department sign';
 q.finish();g.userData.retailRefresh=stats;v.armoryRetail=g;return {root:g,palette:P};
}
const api={palette,silhouette,build};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.level29ArmoryRetail=api;
})();

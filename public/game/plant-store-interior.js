'use strict';
(function(){
function plan(b,dir=1){
 const depth=Math.min(12,Math.max(3,(b.w-28)/2)),rear=Math.min(10,b.h-35);
 const flip=r=>dir===-1?{...r,x:2*b.x+b.w-r.x-r.w,y:2*b.y+b.h-r.y-r.h}:r;
 return {
  depth,rear,
  solids:[
   {x:b.x+3,y:b.y+rear+7,w:depth,h:b.h-rear-21,kind:'plant-table'},
   {x:b.x+b.w-depth-3,y:b.y+rear+7,w:depth,h:b.h-rear-21,kind:'nursery-shelves'},
   {x:b.x+3,y:b.y+3,w:b.w-6,h:rear,kind:'greenhouse-cabinet'}
  ].map(flip),
  entry:{x:b.x+b.w/2,y:dir===1?b.y+b.h:b.y},
  service:{x:b.x+b.w/2,y:dir===1?b.y+b.h-20:b.y+20}
 };
}

function mergeGeos(T, geos){
 let totalVerts = 0;
 for (const g of geos) totalVerts += g.attributes.position.count;
 const pos = new Float32Array(totalVerts * 3);
 const norm = new Float32Array(totalVerts * 3);
 const uv = new Float32Array(totalVerts * 2);
 let off = 0;
 for (const g of geos){
  const ng = g.index ? g.toNonIndexed() : g;
  if (!ng.attributes.normal) ng.computeVertexNormals();
  const p = ng.attributes.position, n = ng.attributes.normal, u = ng.attributes.uv;
  pos.set(p.array, off * 3);
  norm.set(n.array, off * 3);
  if (u) uv.set(u.array, off * 2);
  off += p.count;
 }
 const out = new T.BufferGeometry();
 out.setAttribute('position', new T.BufferAttribute(pos, 3));
 out.setAttribute('normal', new T.BufferAttribute(norm, 3));
 out.setAttribute('uv', new T.BufferAttribute(uv, 2));
 return out;
}

// Curved, cupped multi-segment botanical broad leaf (ZERO flat diamonds or triangles!)
function makeBroadLeafGeo(T){
 const segY = 5, segX = 4;
 const positions = [], uvs = [], indices = [];
 for (let iy = 0; iy <= segY; iy++){
  const v = iy / segY;
  // Natural ovate/heart botanical leaf width silhouette
  const halfW = v < 0.12 ? 0.08 + v * 1.6 : Math.sin(Math.pow(v, 0.72) * Math.PI) * 0.56;
  // Graceful natural outward arch along leaf length
  const archZ = Math.sin(v * Math.PI * 0.85) * 0.24 - v * v * 0.18;
  const y = v;
  for (let ix = 0; ix <= segX; ix++){
   const u = ix / segX;
   const sx = (u - 0.5) * 2; // -1..1
   const x = sx * halfW;
   // Subtle central midrib V-cup curvature
   const cupZ = Math.abs(sx) * 0.09 * Math.sin(v * Math.PI);
   positions.push(x, y, archZ + cupZ);
   uvs.push(u, v);
  }
 }
 const row = segX + 1;
 for (let iy = 0; iy < segY; iy++){
  for (let ix = 0; ix < segX; ix++){
   const a = iy * row + ix, b = a + 1, c = a + row, d = c + 1;
   indices.push(a, b, d, a, d, c);
  }
 }
 const g = new T.BufferGeometry();
 g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
 g.setIndex(indices);
 g.computeVertexNormals();
 return g;
}

// Arching tapered fern / palm frond blade
function makeFrondGeo(T){
 const segY = 6, segX = 2;
 const positions = [], uvs = [], indices = [];
 for (let iy = 0; iy <= segY; iy++){
  const v = iy / segY;
  const halfW = Math.sin(Math.pow(v, 0.6) * Math.PI) * 0.26 * (1 - 0.25 * v);
  // Graceful parabolic fountain arch
  const y = Math.sin(v * Math.PI * 0.62) * 0.88;
  const z = v * 0.68 + v * v * 0.22;
  for (let ix = 0; ix <= segX; ix++){
   const u = ix / segX;
   const sx = (u - 0.5) * 2;
   const cup = Math.abs(sx) * 0.05;
   positions.push(sx * halfW, y - cup, z);
   uvs.push(u, v);
  }
 }
 const row = segX + 1;
 for (let iy = 0; iy < segY; iy++){
  for (let ix = 0; ix < segX; ix++){
   const a = iy * row + ix, b = a + 1, c = a + row, d = c + 1;
   indices.push(a, b, d, a, d, c);
  }
 }
 const g = new T.BufferGeometry();
 g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
 g.setIndex(indices);
 g.computeVertexNormals();
 return g;
}

// Single curved cupped flower petal helper for building lush 3D roses, sunflowers, magnolias, hydrangeas
function makePetal(T, { len = 1, width = 0.55, cup = 0.16, reflex = 0.15 } = {}){
 const segY = 3, segX = 2;
 const pos = [], uvs = [], idx = [];
 for (let iy = 0; iy <= segY; iy++){
  const v = iy / segY;
  const hw = Math.sin(Math.pow(v, 0.65) * Math.PI) * width * 0.5 + (v > 0.7 ? (1 - v) * 0.08 : 0);
  const y = v * len;
  const z = Math.sin(v * Math.PI) * cup - v * v * reflex;
  for (let ix = 0; ix <= segX; ix++){
   const u = ix / segX, sx = (u - 0.5) * 2;
   pos.push(sx * hw, y, z + (1 - sx * sx) * cup * 0.4);
   uvs.push(u, v);
  }
 }
 const row = segX + 1;
 for (let iy = 0; iy < segY; iy++) for (let ix = 0; ix < segX; ix++){
  const a = iy * row + ix, b = a + 1, c = a + row, d = c + 1;
  idx.push(a, b, d, a, d, c);
 }
 const g = new T.BufferGeometry();
 g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
 g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
 g.setIndex(idx);
 g.computeVertexNormals();
 return g;
}

function makeRoseBloomGeo(T){
 const parts = [];
 // 3 concentric spiral tiers of cupped petals (12 petals total)
 const tiers = [
  { count: 3, radius: 0.14, tilt: 0.28, len: 0.62, width: 0.48, y: 0.05 },
  { count: 4, radius: 0.26, tilt: 0.62, len: 0.78, width: 0.62, y: 0.02 },
  { count: 5, radius: 0.36, tilt: 0.98, len: 0.88, width: 0.72, y: 0.0 }
 ];
 tiers.forEach((tier, ti) => {
  for (let i = 0; i < tier.count; i++){
   const a = (i / tier.count) * Math.PI * 2 + ti * 0.7;
   const g = makePetal(T, { len: tier.len, width: tier.width, cup: 0.18, reflex: ti * 0.12 }).toNonIndexed();
   const m = new T.Matrix4()
    .makeRotationY(a)
    .multiply(new T.Matrix4().makeTranslation(0, tier.y, tier.radius))
    .multiply(new T.Matrix4().makeRotationX(tier.tilt));
   g.applyMatrix4(m);
   parts.push(g);
  }
 });
 return mergeGeos(T, parts);
}

function makeSunflowerPetalsGeo(T){
 const parts = [];
 for (let ring = 0; ring < 2; ring++){
  const count = 10;
  for (let i = 0; i < count; i++){
   const a = (i / count) * Math.PI * 2 + ring * 0.31;
   const g = makePetal(T, { len: 0.75 - ring * 0.08, width: 0.32, cup: 0.06, reflex: 0.18 }).toNonIndexed();
   const m = new T.Matrix4()
    .makeRotationY(a)
    .multiply(new T.Matrix4().makeTranslation(0, ring * 0.04, 0.38))
    .multiply(new T.Matrix4().makeRotationX(1.32 - ring * 0.16));
   g.applyMatrix4(m);
   parts.push(g);
  }
 }
 return mergeGeos(T, parts);
}

function makeHydrangeaGeo(T){
 const parts = [];
 // Lush dome cluster of small 4-petal florets
 const golden = Math.PI * (3 - Math.sqrt(5));
 for (let i = 0; i < 14; i++){
  const t = (i + 0.5) / 14;
  const phi = Math.acos(1 - t * 0.85);
  const theta = golden * i;
  const r = 0.58;
  const px = Math.sin(phi) * Math.cos(theta) * r;
  const py = Math.cos(phi) * r * 0.75 + 0.12;
  const pz = Math.sin(phi) * Math.sin(theta) * r;
  const rawFl = new T.IcosahedronGeometry(0.24, 0), fl = rawFl.index ? rawFl.toNonIndexed() : rawFl;
  fl.scale(1.15, 0.72, 1.15);
  fl.translate(px, py, pz);
  parts.push(fl);
 }
 return mergeGeos(T, parts);
}

function makeLathePotGeo(T, kind){
 const pts = kind === 'ceramic'
  ? [new T.Vector2(0.01, 0), new T.Vector2(0.68, 0), new T.Vector2(0.95, 0.38), new T.Vector2(1.0, 0.72), new T.Vector2(0.92, 0.94), new T.Vector2(0.97, 1.0), new T.Vector2(0.84, 1.0)]
  : kind === 'bucket'
  ? [new T.Vector2(0.01, 0), new T.Vector2(0.66, 0), new T.Vector2(0.82, 0.45), new T.Vector2(0.86, 0.48), new T.Vector2(0.83, 0.52), new T.Vector2(0.96, 0.95), new T.Vector2(1.04, 1.0), new T.Vector2(0.90, 1.0)]
  : kind === 'jar'
  ? [new T.Vector2(0.01, 0), new T.Vector2(0.75, 0), new T.Vector2(0.88, 0.15), new T.Vector2(0.88, 0.72), new T.Vector2(0.56, 0.86), new T.Vector2(0.58, 1.0), new T.Vector2(0.48, 1.0)]
  : [new T.Vector2(0.01, 0), new T.Vector2(0.66, 0), new T.Vector2(0.88, 0.78), new T.Vector2(1.02, 0.82), new T.Vector2(1.02, 0.98), new T.Vector2(0.90, 1.0)];
 return new T.LatheGeometry(pts, 14);
}

function build(T,b,{base=0,dir=1}={}){
 const root=new T.Group();
 root.name='Greentown Plant Store · lush indoor nursery';
 root.position.y=base;
 root.userData.noBatch=true;
 const p=plan(b),batches=new Map(),dummy=new T.Object3D(),stats={plants:0,leaves:0,hanging:0,emptyPots:0},textures=[];dummy.rotation.order='YXZ';

 const pbr = typeof window !== 'undefined' && window.level29InteriorPBR ? window.level29InteriorPBR.getMaterials(T) : null;
 const fallback = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, ...extra });

 const wood       = pbr ? pbr.oak             : fallback('#9c7044', { roughness: 0.56 });
 const black      = pbr ? pbr.darkIron        : fallback('#23292a', { roughness: 0.42, metalness: 0.7 });
 const brass      = pbr ? pbr.brass           : fallback('#c5993e', { roughness: 0.25, metalness: 0.88 });
 const terra      = pbr ? pbr.terracotta      : fallback('#b65b38', { roughness: 0.82 });
 const cCream     = pbr ? pbr.ceramicCream    : fallback('#ece6d8', { roughness: 0.22 });
 const cSage      = pbr ? pbr.ceramicSage     : fallback('#84a699', { roughness: 0.20 });
 const cCharcoal  = pbr ? pbr.ceramicCharcoal : fallback('#2b3335', { roughness: 0.24 });
 const galv       = pbr ? pbr.galvanized      : fallback('#8e989e', { roughness: 0.34, metalness: 0.78 });
 const soil       = pbr ? pbr.soil            : fallback('#2c2017', { roughness: 0.96 });
 const plaster    = pbr ? pbr.plasterWall     : fallback('#e5decb', { roughness: 0.76 });
 const wainscot   = pbr ? pbr.wainscot        : fallback('#3d5a49', { roughness: 0.56 });
 const floorMat   = pbr ? pbr.plankFloor      : fallback('#a57f54', { roughness: 0.55 });
 const glass      = new T.MeshStandardMaterial({ color: '#d8f0f0', transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.08, metalness: 0.08, side: T.DoubleSide });
 const glow       = pbr ? pbr.warmGlow        : new T.MeshBasicMaterial({ color: '#ffefc8' });
 const greens     = pbr ? pbr.leaves          : ['#275c34','#3d7335','#1e4838','#587c44'].map(c => fallback(c, { roughness: 0.46, side: T.DoubleSide }));
 const stemMat    = greens[2];
 const petals     = pbr ? pbr.petals : {
  roseCrimson: fallback('#c42337', { roughness: 0.48, side: T.DoubleSide }),
  roseBlush:   fallback('#ec92a5', { roughness: 0.50, side: T.DoubleSide }),
  sunflower:   fallback('#f3ba1e', { roughness: 0.52, side: T.DoubleSide }),
  seedCenter:  fallback('#3b2110', { roughness: 0.92 }),
  magnolia:    fallback('#f8f3e6', { roughness: 0.42, side: T.DoubleSide }),
  hydrangea:   fallback('#7d92da', { roughness: 0.54, side: T.DoubleSide }),
  lavender:    fallback('#7c56b0', { roughness: 0.56, side: T.DoubleSide })
 };

 // Reusable sculpted 3D geometries (zero flat triangles/diamonds!)
 const cube = new T.BoxGeometry();
 const cyl = new T.CylinderGeometry(1, 1, 1, 8);
 const terraPotGeo = makeLathePotGeo(T, 'terra');
 const ceramicPotGeo = makeLathePotGeo(T, 'ceramic');
 const bucketGeo = makeLathePotGeo(T, 'bucket');
 const jarGeo = makeLathePotGeo(T, 'jar');
 const broadLeafGeo = makeBroadLeafGeo(T);
 const frondGeo = makeFrondGeo(T);
 const roseGeo = makeRoseBloomGeo(T);
 const sunflowerGeo = makeSunflowerPetalsGeo(T);
 const seedDiscGeo = new T.SphereGeometry(0.42, 8, 6);
 seedDiscGeo.scale(1, 0.36, 1);
 const hydrangeaGeo = makeHydrangeaGeo(T);

 function emit(geo,m,w,h,d,x,y,z,rx=0,ry=0,rz=0){
  if(!batches.has(m))batches.set(m,new Map());
  const g=batches.get(m);
  if(!g.has(geo))g.set(geo,[]);
  g.get(geo).push({w,h,d,x:b.x+x,y,z:b.y+z,rx,ry,rz});
 }
 const box=(m,w,h,d,x,y,z)=>emit(cube,m,w,h,d,x,y,z);
 function beam(x,y,z,xx,yy,zz,width,m){
  const len=Math.hypot(xx-x,yy-y,zz-z),o=new T.Object3D();
  o.position.set((x+xx)/2,(y+yy)/2,(z+zz)/2);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(xx-x,yy-y,zz-z).normalize());
  emit(cube,m,width,len,width,o.position.x,o.position.y,o.position.z,o.rotation.x,o.rotation.y,o.rotation.z);
 }
 function pot(x,y,z,r,h,kind=0,empty=false){
  const potGeos = [terraPotGeo, ceramicPotGeo, ceramicPotGeo, bucketGeo];
  const potMats = [terra, cCream, cSage, galv];
  const idx = kind % 4;
  emit(potGeos[idx], potMats[idx], r, h, r, x, y, z);
  emit(cyl, soil, r * 0.84, 0.18, r * 0.84, x, y + h - 0.18, z);
  if(empty) stats.emptyPots++;
 }

 // Rich varied 3D botanical arrangements: rose bouquets, sunflower buckets, tropical monsteras/ferns, magnolia & hydrangea ceramics!
 function plant(x,y,z,r=1.8,h=9,kind=0){
  const ph = r * 1.65;
  pot(x, y, z, r, ph, kind);
  const stemY = y + ph - 0.1;
  stats.plants++;
  const style = kind % 5;

  if (style === 0){
   // Lush arching fern / palm fountain + subtle lavender sprigs
   for (let i = 0; i < 11; i++){
    const a = i * 2.39996;
    const tilt = 0.25 + (i % 3) * 0.22;
    const sc = h * (0.58 + (i % 3) * 0.14);
    emit(frondGeo, greens[i % 2 ? 1 : 3], r * 1.45, sc, r * 1.45, x + Math.cos(a) * r * 0.22, stemY, z + Math.sin(a) * r * 0.22, tilt, a, 0);
    stats.leaves++;
   }
   for (let f = 0; f < 3; f++){
    const a = f * 2.1 + 0.5;
    emit(hydrangeaGeo, petals.lavender, r * 0.42, r * 0.85, r * 0.42, x + Math.cos(a) * r * 0.42, stemY + h * 0.55, z + Math.sin(a) * r * 0.42, 0.2, a, 0);
   }
  } else if (style === 1){
   // Crimson & blush 3D Rose Bouquet in galvanized bucket / ceramic vase with curved glossy foliage
   for (let i = 0; i < 10; i++){
    const a = i * 2.39996;
    const reach = r * (0.35 + (i % 3) * 0.16);
    emit(broadLeafGeo, greens[i % 3], r * 1.15, h * 0.50, r * 1.15, x + Math.cos(a) * reach * 0.6, stemY + h * 0.06, z + Math.sin(a) * reach * 0.6, 0.88, a, 0);
    stats.leaves++;
   }
   for (let bIdx = 0; bIdx < 5; bIdx++){
    const a = bIdx * 1.25 + 0.3;
    const rr = bIdx === 0 ? 0 : r * 0.55;
    const bh = stemY + h * (bIdx === 0 ? 0.72 : 0.54 + (bIdx % 2) * 0.10);
    const bx = x + Math.cos(a) * rr, bz = z + Math.sin(a) * rr;
    emit(cyl, stemMat, 0.08, bh - stemY, 0.08, bx, (stemY + bh) * 0.5, bz);
    const rMat = bIdx % 2 === 0 ? petals.roseCrimson : petals.roseBlush;
    emit(roseGeo, rMat, r * 0.72, r * 0.72, r * 0.72, bx, bh, bz, 0.18, a, 0);
   }
  } else if (style === 2){
   // Radiant 3D Sunflower bouquet with dark seed centers & broad green leaves
   for (let i = 0; i < 9; i++){
    const a = i * 2.4;
    emit(broadLeafGeo, greens[1], r * 1.25, h * 0.52, r * 1.25, x + Math.cos(a) * r * 0.3, stemY + h * 0.06, z + Math.sin(a) * r * 0.3, 0.92, a, 0);
    stats.leaves++;
   }
   for (let sIdx = 0; sIdx < 4; sIdx++){
    const a = sIdx * 1.57 + 0.4;
    const rr = sIdx === 0 ? 0.1 : r * 0.52;
    const sh = stemY + h * (sIdx === 0 ? 0.80 : 0.60 + (sIdx % 2) * 0.08);
    const sx = x + Math.cos(a) * rr, sz = z + Math.sin(a) * rr;
    emit(cyl, stemMat, 0.10, sh - stemY, 0.10, sx, (stemY + sh) * 0.5, sz);
    emit(sunflowerGeo, petals.sunflower, r * 0.82, r * 0.82, r * 0.82, sx, sh, sz, 0.45, a, 0);
    emit(seedDiscGeo, petals.seedCenter, r * 0.82, r * 0.82, r * 0.82, sx, sh + 0.06, sz, 0.45, a, 0);
   }
  } else if (style === 3){
   // Creamy Southern Magnolia & Hydrangea ceramic arrangement
   for (let i = 0; i < 10; i++){
    const a = i * 2.39996;
    emit(broadLeafGeo, greens[2], r * 1.30, h * 0.56, r * 1.30, x + Math.cos(a) * r * 0.28, stemY + h * 0.08, z + Math.sin(a) * r * 0.28, 0.82, a, 0);
    stats.leaves++;
   }
   for (let mIdx = 0; mIdx < 4; mIdx++){
    const a = mIdx * 1.57 + 0.2;
    const rr = mIdx === 0 ? 0 : r * 0.48;
    const mh = stemY + h * (mIdx === 0 ? 0.68 : 0.50);
    emit(mIdx % 2 === 0 ? hydrangeaGeo : roseGeo, mIdx % 2 === 0 ? petals.hydrangea : petals.magnolia, r * 0.88, r * 0.82, r * 0.88, x + Math.cos(a) * rr, mh, z + Math.sin(a) * rr, 0.22, a, 0);
   }
  } else {
   // Lush broad-leaf tropical monstera / philodendron with layered arched canopy
   emit(cyl, stemMat, 0.14, h * 0.65, 0.14, x, stemY + h * 0.32, z);
   for (let i = 0; i < 12; i++){
    const a = i * 2.39996;
    const level = stemY + h * (0.15 + (i % 4) * 0.17);
    const reach = r * (0.35 + (i % 2) * 0.30);
    const lx = x + Math.cos(a) * reach, lz = z + Math.sin(a) * reach;
    emit(broadLeafGeo, greens[i % 3], r * 1.40, h * 0.50, r * 1.40, x + Math.cos(a) * reach * 0.5, level - 0.5, z + Math.sin(a) * reach * 0.5, 0.78 + (i % 3) * 0.16, a, 0);
    stats.leaves++;
   }
  }
 }

 function hanging(x,y,z,i){
  pot(x, y, z, 1.85, 2.5, 1);
  for(const side of [-1,1]) beam(x+side*1.65, y+2.4, z, x, y+8.5, z, 0.11, wood);
  for(let k=0;k<4;k++){
   const a = k * 1.57 + i * 0.4;
   for(let j=0;j<6;j++){
    const xx = x + Math.cos(a) * (1.5 + Math.sin(j * 0.6) * 0.35);
    const zz = z + Math.sin(a) * (1.5 + Math.cos(j * 0.6) * 0.35);
    const yy = y + 1.4 - j * 1.25;
    emit(broadLeafGeo, greens[(j+i)%3], 1.35, 1.65, 1.35, xx, yy, zz, 2.35, a, 0);
    stats.leaves++;
   }
  }
  // Small trailing cream/blush blooms at crown of hanging basket
  for(let f=0;f<3;f++){
   const a = f * 2.1 + i;
   emit(roseGeo, f%2 ? petals.magnolia : petals.roseBlush, 0.9, 0.9, 0.9, x + Math.cos(a)*1.2, y+2.5, z + Math.sin(a)*1.2, 0.4, a, 0);
  }
  stats.plants++;
  stats.hanging++;
 }

 function label(text, subtitle, x, y, z, w, h, rotation = 0, framed = false){
  if(typeof document === 'undefined') return;
  const pbrApi = typeof window !== 'undefined' ? window.level29InteriorPBR : null;
  let t = null;
  if (framed && pbrApi){
   t = pbrApi.framedSignTexture(T, text, subtitle, { bg: '#204535', border: '#cfa45a', fg: '#f8f0dc', sub: '#d8c390' });
  }
  if (!t){
   const c=document.createElement('canvas');c.width=1024;c.height=180;const ctx=c.getContext('2d');
   ctx.fillStyle='#214737';ctx.fillRect(0,0,1024,180);
   ctx.strokeStyle='#cba25c';ctx.lineWidth=7;ctx.strokeRect(8,8,1008,164);
   ctx.fillStyle='#f6ebd1';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='bold 78px Georgia, serif';ctx.fillText(text,512,92,940);
   t=new T.CanvasTexture(c);if(T.sRGBEncoding!==undefined)t.encoding=T.sRGBEncoding;
  }
  textures.push(t);
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:0.42,metalness:0.06}));
  m.position.set(b.x+x,y,b.y+z);m.rotation.y=rotation;m.userData.noBatch=true;root.add(m);
 }

 // Warm weathered oak plank shop floor + sunlit plaster upper wall + botanical sage wood wainscot lower wall
 box(floorMat, b.w - 4, 0.3, b.h - 4, b.w / 2, 1.8, b.h / 2);
 // Back wall: sunlit plaster upper + sage wainscot lower + warm oak chair rail & crown molding
 box(plaster, b.w - 4, 28, 0.4, b.w / 2, 29, 2.2);
 box(wainscot, b.w - 4, 14, 0.45, b.w / 2, 8.8, 2.35);
 box(wood, b.w - 4, 0.9, 0.9, b.w / 2, 15.9, 2.55);
 box(wood, b.w - 4, 1.2, 1.1, b.w / 2, 43.2, 2.6);
 // Side walls: sunlit plaster + wainscot
 for (const x of [2.2, b.w - 2.2]){
  box(plaster, 0.4, 28, b.h - 4.4, x, 29, b.h / 2);
  box(wainscot, 0.45, 14, b.h - 4.4, x, 8.8, b.h / 2);
 }

 // Side aged-oak florist benches & tiered shelving with curved botanicals, flowers, and glass herbal salve apothecary jars
 for (const [side, r] of p.solids.slice(0, 2).entries()){
  const x = r.x - b.x + r.w / 2, z = r.y - b.y + r.h / 2, levels = side ? 3 : 2;
  for (let row = 0; row < levels; row++){
   const y = 4 + row * 11;
   box(wood, r.w, 0.85, r.h, x, y, z);
   for (const end of [-1, 1]) for (const xx of [-1, 1]) box(black, 0.48, levels * 11, 0.48, x + xx * (r.w / 2 - 0.4), levels * 5.5 + 2, z + end * (r.h / 2 - 0.3));
   const cells = Math.max(2, Math.floor(r.h / 8));
   for (let i = 0; i < cells; i++){
    const zz = r.y - b.y + (i + 0.5) * r.h / cells;
    plant(x, y + 0.42, zz, Math.min(1.35, r.w / 6.0), 6.2 + (i % 3) * 0.8, i + row * 2 + side);
    // Small glass apothecary / herbal salve jar tucked beside alternate plants
    if ((i + row) % 2 === 0){
     emit(jarGeo, glass, 0.65, 1.7, 0.65, x + (side ? -1.4 : 1.4), y + 0.42, zz + 1.8);
     emit(cyl, brass, 0.42, 0.25, 0.42, x + (side ? -1.4 : 1.4), y + 2.12, zz + 1.8);
    }
   }
  }
  label(side ? 'BOUQUETS & CERAMICS' : 'TROPICALS & FERNS', '', side ? r.x - b.x - 0.4 : r.x - b.x + r.w + 0.4, 38.5, z, r.h - 2, 3.6, side ? -Math.PI / 2 : Math.PI / 2, false);
 }

 // Rear wrought-iron & aged-oak florist greenhouse display cabinet with open front & pitched glass roof
 const cz = 3 + p.rear / 2, cw = b.w - 8, depth = p.rear - 1;
 box(wood, cw, 0.85, depth, b.w / 2, 4, cz);
 for (const x of [4, b.w - 4]) for (const z of [3.5, 3 + p.rear - 0.5]) box(black, 0.55, 29, 0.55, x, 18.5, z);
 for (const y of [4, 16, 31]){
  box(black, cw, 0.48, 0.48, b.w / 2, y, 3.5);
  box(black, cw, 0.48, 0.48, b.w / 2, y, 3 + p.rear - 0.5);
 }
 for (const x of [4, b.w - 4]){
  box(glass, 0.12, 26, depth, x, 18, cz);
  beam(x, 31, 3.5, x, 36, cz, 0.48, black);
  beam(x, 36, cz, x, 31, 3 + p.rear - 0.5, 0.48, black);
 }
 box(black, cw, 0.48, 0.48, b.w / 2, 36, cz);
 for (const end of [-1, 1]){
  const z = cz + end * depth / 4, angle = end * Math.atan2(5, depth / 2);
  emit(cube, glass, cw, 0.1, Math.hypot(5, depth / 2), b.w / 2, 33.5, z, angle);
 }
 // Two rich rear display tiers filled with roses, sunflowers, hydrangeas, ferns, and apothecary jars
 const cols = Math.max(2, Math.floor((b.w - 14) / 7));
 for (let row = 0; row < 2; row++){
  const y = 4 + row * 12;
  box(wood, cw, 0.72, depth, b.w / 2, y, cz);
  for (let i = 0; i < cols; i++){
   const px = 8 + (i + 0.5) * (b.w - 16) / cols;
   plant(px, y + 0.36, cz, 1.48, 7.6 + (i % 2) * 1.1, (i + row * 2) % 5);
  }
 }

 // 4 lush hanging trailing botanical baskets (positioned high to frame the shop gracefully)
 const hangXs = [7.5, 16.5, b.w - 16.5, b.w - 7.5];
 for (let i = 0; i < 4; i++){
  const x = hangXs[i];
  hanging(x, 38.2, Math.min(b.h - 8, 19), i);
  box(black, 0.18, 4.0, 0.18, x, 46.2, Math.min(b.h - 8, 19));
 }

 // Tall sculptural corner tropicals inside side display bounds
 for (const side of [0, 1]){
  const x = side ? b.w - 4.5 - p.depth / 2 : 4.5 + p.depth / 2;
  plant(x, 2.0, b.h - 19, Math.min(1.6, p.depth / 5.2), 14, side ? 4 : 0);
 }

 // 5 nested artisanal terracotta & glazed ceramic planters on floor under rear cabinet
 for (let i = 0; i < 5; i++){
  pot(9 + i * (b.w - 18) / 4, 1.96, cz + depth * 0.5 + 1.8, 1.7, 1.85, i % 3, true);
 }

 // Crisp framed BAYOU BLOOMS interior sign (ZERO "Stacy's" or actor real names!)
 const signW = Math.min(38, b.w - 22), signH = 6.8, signZ = 3 + p.rear + 0.15, signY = 33.2;
 box(wood, signW + 1.8, signH + 1.6, 0.9, b.w / 2, signY, signZ - 0.35);
 box(brass, signW + 2.1, 0.45, 1.1, b.w / 2, signY + signH / 2 + 0.7, signZ - 0.25);
 box(brass, signW + 2.1, 0.45, 1.1, b.w / 2, signY - signH / 2 - 0.7, signZ - 0.25);
 label('BAYOU BLOOMS', 'FRESH FLOWERS · HERBAL SALVES · NOLA', b.w / 2, signY, signZ + 0.22, signW, signH, 0, true);

 // Warm Edison ceiling pendant rails (emissive only, zero dynamic lights)
 for (const x of [b.w * 0.3, b.w * 0.7]){
  box(black, 1.4, 0.5, b.h - 12, x, 46.8, b.h / 2);
  for (let pz = 14; pz < b.h - 12; pz += 18){
   box(brass, 0.35, 3.2, 0.35, x, 45.0, pz);
   emit(cyl, glow, 0.85, 1.1, 0.85, x, 43.1, pz);
  }
 }

 for (const [m, geos] of batches){
  for (const [geo, items] of geos){
   const mesh = new T.InstancedMesh(geo, m, items.length);
   mesh.userData.noBatch = true;
   items.forEach((a, i) => {
    dummy.position.set(a.x, a.y, a.z);
    dummy.rotation.set(a.rx, a.ry, a.rz);
    dummy.scale.set(a.w, a.h, a.d);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
   });
   root.add(mesh);
  }
 }

 if (dir === -1){
  root.rotation.y = Math.PI;
  root.position.x = 2 * b.x + b.w;
  root.position.z = 2 * b.y + b.h;
 }
 root.userData.plantStore = { ...stats, textures: textures.length };
 return { root, solids: plan(b, dir).solids };
}
const api={plan,build};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.level29PlantStore=api;
})();

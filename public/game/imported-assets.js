'use strict';
(function(){
const HI3D_BUILDINGS={
  'trust-bank':{height:56},
  'fresh-market':{height:46},
  'iron-gym':{height:44},
  'general-hospital':{height:96},
  'police-station':{height:54},
  'gas-station':{height:36},
  'fire-station':{height:56},
  'velvet-jester':{height:56},
  'bayou-cafe':{height:46},
  'bonnie-showroom':{height:64},
  'safe-house':{height:34},
  'bayou-university':{height:68},
  'creole-apothecary':{height:46}
};
const PLACEMENTS={
  ...HI3D_BUILDINGS,
  apartment:{height:126},abandoned:{height:64},warehouse:{height:70},
  'modern-house':{height:35},'wooden-house':{height:35},
  wreck:{height:15,turn:Math.PI/2},pickup:{height:22,turn:Math.PI/2},
  rifle:{height:8,turn:Math.PI/2},tank:{height:28},king:{height:22},
  armor:{height:22},table:{height:8},'box-truck':{height:30,turn:0,rotateZ:-Math.PI/2},
  'upload-2cd':{height:224},'upload-bf86':{height:256},'road-segment':{height:2}
};
const VENUE_MODEL_MAP={
  bank:'trust-bank',
  grocery:'fresh-market',retail:'fresh-market',mall:'fresh-market','corner-store':'fresh-market',
  bakery:'bayou-cafe','book-store':'fresh-market','homewares':'fresh-market',
  furniture:'fresh-market',fashion:'fresh-market',cosmetics:'fresh-market',
  jewelry:'creole-apothecary','toy-store':'fresh-market','sporting-goods':'fresh-market',
  'tech-gifts':'fresh-market','plant-store':'creole-apothecary','record-store':'fresh-market',
  'camera-shop':'fresh-market','bike-shop':'iron-gym','art-craft':'creole-apothecary',
  aquarium:'fresh-market','fish-market':'fresh-market',liquor:'creole-apothecary',
  'smoke-shop':'creole-apothecary','shoe-store':'fresh-market','game-store':'fresh-market',
  'tire-shop':'iron-gym',
  gym:'iron-gym','boxing-gym':'iron-gym',garage:'iron-gym',spray:'iron-gym',
  'repair-garage':'iron-gym',carwash:'iron-gym',laundry:'iron-gym',
  'freight-depot':'iron-gym',sawmill:'iron-gym',scrap:'iron-gym',
  hospital:'general-hospital','quarantine-hospital':'general-hospital',
  'vet-clinic':'general-hospital',pharmacy:'general-hospital',
  police:'police-station',outpost:'police-station','tactical-surplus':'police-station',
  gas:'gas-station',
  fire:'fire-station',
  nightclub:'velvet-jester',casino:'velvet-jester','juke-joint':'velvet-jester',theater:'velvet-jester',
  cafe:'bayou-cafe',diner:'bayou-cafe','donut-shop':'bayou-cafe',cuisine:'bayou-cafe',snowball:'bayou-cafe',
  showroom:'bonnie-showroom',studio:'bonnie-showroom',business:'bonnie-showroom',
  office:'bonnie-showroom','harbor-condo':'bonnie-showroom',penthouse:'bonnie-showroom',
  safe:'safe-house',shelter:'safe-house','moss-manor':'safe-house',
  classroom:'bayou-university',terminal:'bayou-university',library:'bayou-university',
  armory:'creole-apothecary',botanica:'creole-apothecary',apothecary:'creole-apothecary',
  antiques:'creole-apothecary',pawn:'creole-apothecary'
};
function modelForVenue(v){
  const keys=[v.id,v.depth,v.southern,v.lotId].filter(Boolean);
  for(const k of keys){
    const norm=String(k).toLowerCase();
    if(VENUE_MODEL_MAP[norm])return VENUE_MODEL_MAP[norm];
    for(const [mk,mv] of Object.entries(VENUE_MODEL_MAP))if(norm.includes(mk))return mv;
  }
  return 'creole-apothecary';
}
// Material-only variants share geometry and image maps. Never recolor the cached source.
const BUILDING_SCHEMES=[
 {name:'original',tint:0xffffff},
 {name:'warm-sandstone',tint:0xffdfba,roughness:.88},
 {name:'cool-slate',tint:0xb2c8df,roughness:.82},
 {name:'sage-courtyard',tint:0xc5dfba,roughness:.9}
];
const VEHICLE_SCHEMES=[
 {name:'original',tint:0xffffff},
 {name:'burgundy-street',tint:0xad394c,roughness:.34},
 {name:'blue-fleet',tint:0x3b83ce,roughness:.42},
 {name:'olive-utility',tint:0x879758,roughness:.78}
];
const BUILDINGS=new Set([...Object.keys(HI3D_BUILDINGS),'apartment','abandoned','warehouse','modern-house','wooden-house','upload-2cd','upload-bf86']);
const VARIANT_BUILDINGS=BUILDINGS;
const VARIANT_VEHICLES=new Set(['pickup','box-truck','wreck']);
function schemes(id){return VARIANT_BUILDINGS.has(id)?BUILDING_SCHEMES:VARIANT_VEHICLES.has(id)?VEHICLE_SCHEMES:[];}
function variantIndex(seed,count=4){let h=2166136261;for(const ch of String(seed)){h=Math.imul(h^ch.charCodeAt(0),16777619);}return (h>>>0)%count;}
function applyVariant(T,root,id,index){const list=schemes(id),scheme=list[((index%list.length)+list.length)%list.length];if(!scheme)return root;root.userData.variantName=scheme.name;root.userData.variantIndex=index;root.userData.variantMaterials=[];if(scheme.name==='original')return root;const owned=new Map();root.traverse(o=>{if(!o.isMesh||!o.material)return;const clone=m=>{if(owned.has(m))return owned.get(m);const v=m.clone();if(v.color&&!v.transparent&&!/glass|window|tire|wheel|lamp|light/i.test(v.name)){v.color.multiply(new T.Color(scheme.tint));if(scheme.roughness!==undefined&&'roughness'in v)v.roughness=scheme.roughness;}owned.set(m,v);return v;};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);});root.userData.variantMaterials=[...owned.values()];return root;}
function disposeVariant(root){for(const m of root?.userData.variantMaterials||[])m.dispose();if(root)root.userData.variantMaterials=[];}
function fixMaterials(root){
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.userData.noBatch=true;
    o.castShadow=false;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m)continue;
      if('metalness'in m)m.metalness=Math.min(m.metalness??0,0.15);
      if('roughness'in m)m.roughness=Math.max(m.roughness??0.75,0.55);
      if(m.map&&m.color)m.color.setHex(0xffffff);
    }
  });
}
function fit(T,template,box,turn=0,variant=null){
  const outer=new T.Group(),m=template.clone(true);
  m.rotation.order='YXZ';m.rotation.y=turn;
  if(box.rotateX)m.rotation.x=box.rotateX;
  if(box.rotateZ)m.rotation.z=box.rotateZ;
  m.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(m),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),
  scale=Math.min(box.w/Math.max(s.x,.001),box.d/Math.max(s.z,.001),box.h/Math.max(s.y,.001));
  m.position.set(-c.x,-b.min.y,-c.z);
  if(box.fill){outer.scale.set(box.w/Math.max(s.x,.001),box.h/Math.max(s.y,.001),box.d/Math.max(s.z,.001));}
  else{outer.scale.setScalar(scale);if(box.building)outer.scale.y=box.h/Math.max(s.y,.001);}
  outer.add(m);
  outer.userData.modelScale=scale;
  outer.userData.importedPBR=true;
  fixMaterials(outer);
  if(variant)applyVariant(T,outer,variant.id,variant.index);
  return outer;
}
function attachedTo(root,scene,vm){for(let p=root;p;p=p.parent)if(p===scene||p===vm)return true;return false;}
function limits(q){return q==='high'?{near:1200,resident:18}:q==='medium'?{near:950,resident:14}:{near:750,resident:10};}
if(typeof module!=='undefined')module.exports={fit,limits,PLACEMENTS,attachedTo,schemes,variantIndex,applyVariant,disposeVariant,modelForVenue};if(typeof window==='undefined')return;if(window.level29ImportedReview){window.level29ImportedReview={fit,limits,PLACEMENTS,attachedTo,schemes,variantIndex,applyVariant,disposeVariant,modelForVenue};return;}

// The live game uses authored procedural architecture; prop/vehicle imports remain independent.
const importBuildings=window.level29ImportedBuildings!==false;
// Keep ownership outside city/save data: geometry must never be serialized into checkpoints.
const lotRoots=new WeakMap();let buildingLot=null;
function protectLot(root,lot){
  if(!importBuildings||!root||!lot||root===cityGroup)return;
  root.userData.importedLot=true;
  if(!lotRoots.has(lot))lotRoots.set(lot,new Set());
  lotRoots.get(lot).add(root);
}
const entries=[],cache=new Map(),lodCache=new Map(),failed=new Set(),pending=new Set();let active=0,owner=null,last=-1,epoch=0;
const loader=new BayouAssets.GLTFLoader(THREE.DefaultLoadingManager);

function release(template){const geos=new Set(),mats=new Set(),textures=new Set();template.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const x of geos)x.dispose();for(const x of mats)x.dispose();for(const x of textures)x.dispose();}
function restoreProcedural(e){for(const [node,visible]of e.hiddenProcedural){node.visible=visible;}e.hiddenProcedural.clear();}
function retire(id){const item=cache.get(id);if(!item)return;for(const e of entries)if(e.id===id&&e.asset){e.asset.parent?.remove(e.asset);disposeVariant(e.asset);e.asset=null;syncEntry(e);}release(item.template);cache.delete(id);}
function clear(preserveWeapon=false){
  epoch++;
  for(const e of entries)restoreProcedural(e);
  for(const id of [...cache.keys()])retire(id);
  for(const e of entries){if(e.lod){e.lod.parent?.remove(e.lod);disposeVariant(e.lod);e.lod=null;}restoreProcedural(e);}
  for(const t of lodCache.values())release(t);lodCache.clear();
  const kept=preserveWeapon?entries.filter(e=>e.id==='rifle'&&typeof vmScene!=='undefined'&&attachedTo(e.g,vmScene,null)):[];
  for(const e of entries)if(!kept.includes(e)&&e.fallback)e.fallback.traverse(o=>{if(o.userData.importOwned){o.geometry?.dispose();o.material?.dispose();}});
  entries.length=0;entries.push(...kept);owner=city;
}

function placeholder(id,box,options={}){
  const g=new THREE.Group();
  g.name='Imported placement: '+id;
  g.userData.noBatch=true;
  let fallback=options.fallback||null;
  if(!fallback&&!options.noFallback){
    fallback=new THREE.Mesh(new THREE.BoxGeometry(box.w,box.h,box.d),new THREE.MeshStandardMaterial({color:'#67716c',roughness:.9}));
    fallback.position.y=box.h/2;
    fallback.userData.importOwned=true;
  }
  if(fallback){
    fallback.traverse(o=>{if(o.isMesh)o.userData.noBatch=true;});
    if(!options.fallback&&BUILDINGS.has(id)){
      fallback.material.color.set(id==='apartment'?'#b7a296':'#8a897a');
      const windows=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:'#4f6878'});
      for(let floor=16;floor<box.h-10;floor+=32)for(let x=-box.w/2+18;x<box.w/2-10;x+=32){
        const pane=new THREE.Mesh(new THREE.PlaneGeometry(12,13),mat);
        pane.position.set(x,floor,box.d/2+.1);
        pane.userData.importOwned=true;
        windows.add(pane);
      }
      fallback.add(windows);
      windows.position.y=-box.h/2;
    }
    g.add(fallback);
  }
  entries.push({
    id,g,
    box:{...box,...(id==='box-truck'?{rotateZ:-Math.PI/2}:{})},
    fallback,
    asset:null,lod:null,
    variant:options.variant??null,
    turn:options.turn??PLACEMENTS[id]?.turn??0,
    enterableRect:options.enterableRect||null,
    door:options.door||null,
    isStreamed:!!options.isStreamed,
    venue:options.venue||null,
    lot:options.lot||options.enterableRect||options.venue?.b||null,
    detailed:false,hiddenProcedural:new Map()
  });
  return g;
}

function replaceHost(id,host,box,turn,variant=null){if(host.userData.importedAdapter)return;host.userData.importedAdapter=true;const fallback=new THREE.Group(),keep=host.userData.muzzle;for(const child of [...host.children])if(child!==keep)fallback.add(child);host.add(placeholder(id,box,{fallback,turn,variant}));}

const CITY_BLOCK_MODELS=['abandoned','warehouse','bayou-cafe','trust-bank','fresh-market','bonnie-showroom','creole-apothecary','iron-gym','police-station','fire-station','bayou-university'];
const HOME_MODELS=['modern-house','wooden-house','safe-house'];

function assignBuildings(c){
  if(!importBuildings){
    // Strip transient replacement tags if a generator reuses lot objects.
    for(const b of [...(c.buildings||[]),...(c.neighborhood?.homes||[]),...[...(c.venues||[]),...(c.depthVenues||[]),...(c.southernVenues||[])].map(v=>v.b)])if(b){delete b.uploadAsset;delete b.importedReplacement;}
    return;
  }
  let n=0;
  const reserved=[c.zoo,c.farm,c.themePark?.rect,c.airportParcel,c.militaryBase].filter(Boolean);
  for(const b of c.buildings){
    if(b.venue||b.kind!=='normal'||b.w<48||b.h<48||reserved.some(r=>b.x<r.x+r.w&&b.x+b.w>r.x&&b.y<r.y+r.h&&b.y+b.h>r.y))continue;
    b.uploadAsset=b.H>=60?'apartment':CITY_BLOCK_MODELS[n%CITY_BLOCK_MODELS.length];
    n++;
  }
  for(const v of [...(c.venues||[]),...(c.depthVenues||[]),...(c.southernVenues||[])])if(v?.b)v.b.importedReplacement=true;
  const homes=c.neighborhood?.homes||[];
  let small=0,apartment=0;
  for(const h of homes){
    if(h.apartment){h.H=288;h.uploadFloors=9;}
    if(c.treme?.homes.includes(h)&&!h.apartment){h.uploadAsset=null;continue;}
    h.uploadAsset=h.apartment?(apartment++%2?'upload-2cd':'apartment'):HOME_MODELS[small++%HOME_MODELS.length];
  }
}

const gen=genCity;genCity=function(){const c=gen.apply(this,arguments);if(c.world)assignBuildings(c);return c;};
const building=buildingBox;buildingBox=function(b,h){
  if(!importBuildings||!b.uploadAsset)return building.apply(this,arguments);
  const before=new Set(typeof cityGroup==='undefined'?[]:cityGroup?.children),old=building.apply(this,arguments);
  const g=placeholder(b.uploadAsset,{w:b.w,h,d:b.h,building:true,fill:true},{fallback:old,lot:b,variant:variantIndex(b.x+':'+b.y)});
  // Retain the authored facade (including Natchez/building-kit children) as the fallback.
  // Keep its original relative transform, including ground elevation.
  g.position.set(b.x+b.w/2,b.baseY||0,b.y+b.h/2);
  old.position.sub(g.position);
  if(typeof cityGroup!=='undefined')for(const node of cityGroup?.children||[])if(!before.has(node))protectLot(node,b);
  return g;
};
// Mark venue roots before outer buildCity wrappers can bake them into cityGroup.
// Capture sibling roofs, frontage walls and standalone signs as well as the interior root.
if(typeof buildVenue==='function'){
  const venueBuilder=buildVenue;
  buildVenue=function(v){
    if(!importBuildings||!city?.world||!v?.b)return venueBuilder.apply(this,arguments);
    v.b.importedReplacement=true;
    const before=new Set(cityGroup?.children||[]),previous=buildingLot;buildingLot=v.b;
    try{return venueBuilder.apply(this,arguments);}
    finally{
      buildingLot=previous;
      for(const node of cityGroup?.children||[])if(!before.has(node))protectLot(node,v.b);
      protectLot(v.mesh,v.b);protectLot(v.roof,v.b);
    }
  };
}

const build=buildCity;buildCity=function(){
  clear(true);
  for(const b of [...(city?.buildings||[]),...(city?.neighborhood?.homes||[]),...[...(city?.venues||[]),...(city?.depthVenues||[]),...(city?.southernVenues||[])].map(v=>v.b)])if(b)lotRoots.delete(b);
  if(city)city.uploadPropSolids=[];
  const r=build.apply(this,arguments);
  if(!city.world)return r;
  const root=new THREE.Group();
  root.name=importBuildings?'Imported Hi3D buildings and venues':'Imported props';
  cityGroup.add(root);

  if(importBuildings)for(const h of (city.neighborhood?.homes||[]).filter(h=>h.uploadAsset&&!(city.treme?.homes.includes(h)&&!h.apartment))){
    const g=placeholder(h.uploadAsset,{w:h.w,h:h.H,d:h.h,building:true,fill:true},{noFallback:true,variant:variantIndex(h.x+':'+h.y),isStreamed:!!h.apartment,enterableRect:h});
    g.position.set(h.x+h.w/2,h.baseY||0,h.y+h.h/2);
    g.userData.apartment=h.apartment;
    root.add(g);
  }

  // Upgrade ALL enterable venues, businesses, and safehouses with Hi3D .glb exteriors
  const seenVenues=new Set();
  const allVenues=[...(city.venues||[]),...(city.depthVenues||[]),...(city.southernVenues||[])];
  if(importBuildings)for(const v of allVenues){
    if(!v||!v.b||seenVenues.has(v.b))continue;
    seenVenues.add(v.b);
    const modelId=modelForVenue(v);
    const b=v.b;
    const h=Math.max(PLACEMENTS[modelId]?.height||48,v.extended&&v.id==='hospital'?180:v.id==='mall'?110:b.H||48);
    const baseY=b.baseY||city.heightAt?.(b.x+b.w/2,b.y+b.h/2)||0;
    const g=placeholder(modelId,{w:b.w+6,h,d:b.h+6,building:true,fill:true},{
      noFallback:true,
      variant:variantIndex((v.id||'v')+':'+b.x+':'+b.y),
      enterableRect:b,
      door:Number.isFinite(v.doorX)?{x:v.doorX,y:v.doorY}:null,
      isStreamed:v.depth==='studio'||v.id==='hospital',
      venue:v
    });
    g.position.set(b.x+b.w/2,baseY,b.y+b.h/2);
    root.add(g);
  }

  for(const v of city.venues||[])for(const d of v.weaponDisplays||[])if(d.id==='m240'){const p=placeholder('rifle',{w:d.cell.w-4,h:7,d:d.cell.d-4},{fallback:d.model});p.position.y=d.cell.top+1.5;d.model.position.y-=p.position.y;d.stand.add(p);}
  const extra=[];
  const base=city.militaryBase;if(base){extra.push({id:'tank',x:base.x+base.w-120,y:base.y+base.h*.46,w:72,d:42,h:28,rect:base});}
  const studio=city.depthVenues?.find(v=>v.depth==='studio');if(studio){for(const [i,id]of ['king','armor'].entries())extra.push({id,x:studio.b.x+30+i*35,y:studio.b.y+studio.b.h-45,w:15,d:15,h:22,rect:studio.b});}
  const cafe=city.depthVenues?.find(v=>v.depth==='diner');if(cafe)extra.push({id:'table',x:cafe.b.x+40,y:cafe.b.y+cafe.b.h-40,w:18,d:14,h:8,rect:cafe.b});
  for(const spec of extra){const clear=(x,y)=>{const b=spec.rect,r=Math.max(spec.w,spec.d)/2+3;return x-r>b.x&&x+r<b.x+b.w&&y-r>b.y&&y+r<b.y+b.h&&!blockedCircle(x,y,r)&&!['1','4','9'].includes(String(tileAt(x,y)));};let found=clear(spec.x,spec.y)?{x:spec.x,y:spec.y}:null;if(!found)for(let y=spec.rect.y+40;y<spec.rect.y+spec.rect.h-30&&!found;y+=20)for(let x=spec.rect.x+40;x<spec.rect.x+spec.rect.w-30;x+=20)if(clear(x,y)){found={x,y};break;}if(!found)continue;spec.x=found.x;spec.y=found.y;const m=placeholder(spec.id,{w:spec.w,d:spec.d,h:spec.h});m.position.set(spec.x,city.heightAt(spec.x,spec.y)||0,spec.y);root.add(m);city.uploadPropSolids??=[];city.uploadPropSolids.push({x:spec.x-spec.w/2,y:spec.y-spec.d/2,w:spec.w,h:spec.d});}
  return r;
};

function isPlayerEnteringOrInside(e){
  const streamed=window.level29Streamed?.active;
  if(e.isStreamed&&streamed?.site?.b===e.enterableRect)return true;
  if(!e.enterableRect||!player)return false;
  const b=e.enterableRect,p=player.car||player;
  if(p.x>b.x-10&&p.x<b.x+b.w+10&&p.y>b.y-10&&p.y<b.y+b.h+10)return true;
  if(e.door&&Math.hypot(p.x-e.door.x,p.y-e.door.y)<46)return true;
  return false;
}
function syncEntry(e){
  const inside=isPlayerEnteringOrInside(e);
  const full=!!e.asset&&e.detailed&&!inside,lod=!!e.lod&&!full&&!inside;
  if(e.asset)e.asset.visible=full;
  if(e.lod)e.lod.visible=lod;
  if(e.fallback)e.fallback.visible=!full&&!lod&&!inside;
  const hide=full||lod;
  // A roof may be assigned or reparented after construction; retain explicit references too.
  if(e.venue){protectLot(e.venue.mesh,e.lot);protectLot(e.venue.roof,e.lot);}
  if(hide){
    for(const node of lotRoots.get(e.lot)||[]){
      if(!e.hiddenProcedural.has(node))e.hiddenProcedural.set(node,node.visible);
      node.visible=false;
    }
  }else{
    restoreProcedural(e);
    if(inside&&e.venue?.mesh)e.venue.mesh.visible=true;
  }
}
function syncVisibility(){for(const e of entries)syncEntry(e);}
// Run at the actual world draw, after roof/LOD controllers have updated their own flags.
// This also makes doorway swaps immediate rather than waiting ten simulation ticks.
let rendererOwner=null;
function hookRenderer(){
  if(typeof renderer==='undefined'||!renderer||rendererOwner===renderer)return;
  rendererOwner=renderer;const draw=renderer.render.bind(renderer);
  renderer.render=function(world){if(world===scene)syncVisibility();return draw.apply(this,arguments);};
}
if(typeof render==='function'){const draw=render;render=function(){hookRenderer();return draw.apply(this,arguments);};}

function process(){
  if(!scene||!player||!city?.world||state!=='play')return;
  if(owner!==city){clear(true);return;}
  for(let i=entries.length-1;i>=0;i--){
    const e=entries[i];
    if(attachedTo(e.g,scene,vmScene))continue;
    restoreProcedural(e);disposeVariant(e.asset);disposeVariant(e.lod);
    for(const m of [e.asset,e.lod])m?.parent?.remove(m);
    if(e.fallback)e.fallback.traverse(o=>{if(o.userData.importOwned){o.geometry?.dispose();o.material?.dispose();}});
    entries.splice(i,1);
  }
  const q=limits(level29Graphics.quality),position=new THREE.Vector3(),distances=new Map();
  const attached=entries.filter(e=>attachedTo(e.g,scene,vmScene));
  for(const e of attached){e.g.getWorldPosition(position);distances.set(e,e.id==='rifle'&&weaponSource?.visible?0:Math.max(0,position.distanceTo(camera.position)-Math.max(e.box.w,e.box.d)/2));}
  const distance=e=>distances.get(e),near=attached.filter(e=>(importBuildings||!BUILDINGS.has(e.id))&&distance(e)<q.near).sort((a,b)=>distance(a)-distance(b));
  // Props have their own slots/cache budget. A held rifle or fleet must not evict apartments.
  const propLimit=4,selected=near.filter(e=>BUILDINGS.has(e.id)).slice(0,q.resident).concat(near.filter(e=>!BUILDINGS.has(e.id)).slice(0,propLimit));
  const selectedSet=new Set(selected),wanted=new Set(selected.map(e=>e.id));
  const categorySize=id=>[...cache.keys()].filter(k=>BUILDINGS.has(k)===BUILDINGS.has(id)).length;
  const capacity=id=>BUILDINGS.has(id)?q.resident:propLimit;
  for(const id of [...cache.keys()])if(!wanted.has(id)&&!attached.some(e=>e.id===id&&distance(e)<q.near*1.25))retire(id);
  for(const e of selected)if(!cache.has(e.id)&&categorySize(e.id)>=capacity(e.id)){
    const stale=[...cache.keys()].find(id=>BUILDINGS.has(id)===BUILDINGS.has(e.id)&&!wanted.has(id));if(stale)retire(stale);
  }
  for(const e of attached){
    e.detailed=selectedSet.has(e);
    if(!e.lod&&lodCache.has(e.id)){
      e.lod=fit(THREE,lodCache.get(e.id),e.box,e.turn,e.variant===null?null:{id:e.id,index:e.variant});e.g.add(e.lod);
    }
  }
  for(const e of selected){
    if(cache.has(e.id)){
      if(!e.asset){e.asset=fit(THREE,cache.get(e.id).template,e.box,e.turn,e.variant===null?null:{id:e.id,index:e.variant});e.g.add(e.asset);}
      continue;
    }
    if(active>=4||pending.has(e.id)||failed.has(e.id))continue;
    active++;const sourceCity=city,token=epoch,id=e.id,key=id;pending.add(key);
    loader.loadAsync('models/optimized/'+id+'.glb').then(d=>{
      if(token!==epoch||city!==sourceCity||categorySize(id)>=capacity(id)){release(d.scene);return;}
      cache.set(id,{template:d.scene});
    }).catch(err=>{if(token===epoch){failed.add(id);console.warn('Imported asset fallback: '+id,err.message);}}).finally(()=>{pending.delete(key);active--;});
  }
  if(importBuildings&&active<4)for(const e of attached.filter(e=>BUILDINGS.has(e.id)&&distance(e)<1600).sort((a,b)=>distance(a)-distance(b))){
    const key=e.id+'-lod';if(lodCache.has(e.id)||pending.has(key)||failed.has(key))continue;
    active++;const token=epoch,id=e.id;pending.add(key);
    loader.loadAsync('models/optimized/'+key+'.glb').then(d=>{if(token!==epoch){release(d.scene);return;}lodCache.set(id,d.scene);}).catch(()=>{if(token===epoch)failed.add(key);}).finally(()=>{pending.delete(key);active--;});
    if(active>=4)break;
  }
  syncVisibility();
}

let weaponSource=null;const sync=syncViewModel;syncViewModel=function(){sync.apply(this,arguments);const host=typeof gun!=='undefined'?gun:null;if(host&&host!==weaponSource){weaponSource=host;if(!host.userData.weaponSockets)replaceHost('rifle',host,{w:4,h:7,d:23},-Math.PI/2);}};
const make=makeCarMesh;makeCarMesh=function(c){const m=make.apply(this,arguments);if(c.type==='truck'){replaceHost('box-truck',m,{w:c.spec.len,h:30,d:c.spec.wid},0,variantIndex(c.id??(String(c.x)+':'+c.y+':'+c.color)));}if(c.type==='pickup'){replaceHost('pickup',m,{w:c.spec.len,h:22,d:c.spec.wid},Math.PI/2,variantIndex(c.id??(String(c.x)+':'+c.y+':'+c.color)));}return m;};
const blocked=blockedCircle;blockedCircle=function(x,y,r){if((city?.uploadPropSolids||[]).some(b=>hitRect(x,y,r,b)))return true;return blocked.apply(this,arguments);};
const tick=update;update=function(){tick.apply(this,arguments);if(frame-last>=10){last=frame;process();}};
function audit(){
 const issues=[],worldVisible=node=>{for(let p=node;p;p=p.parent)if(!p.visible)return false;return !!node;};
 for(const e of entries){
  const full=worldVisible(e.asset),lod=worldVisible(e.lod),inside=isPlayerEnteringOrInside(e);
  const report=type=>issues.push({type,model:e.id,lot:e.lot?{x:e.lot.x,y:e.lot.y,w:e.lot.w,h:e.lot.h}:null});
  if(full&&lod)report('both-detail-levels');
  if((full||lod)&&worldVisible(e.fallback))report('fallback-overlap');
  if((full||lod)&&inside)report('import-blocks-entry');
  if(full||lod)for(const node of lotRoots.get(e.lot)||[])if(worldVisible(node)){report('procedural-overlap');break;}
  if(inside&&e.venue?.mesh&&!worldVisible(e.venue.mesh))report('interior-hidden');
  if(e.door&&![e.door.x,e.door.y].every(Number.isFinite))report('invalid-door');
 }
 return issues;
}
window.level29ImportedAssets={audit,protectLot,get buildingLot(){return buildingLot;},placeholder,fit,limits,PLACEMENTS,VENUE_MODEL_MAP,modelForVenue,get entries(){return entries;},get resident(){return [...cache.keys()];},get failures(){return [...failed];},get distant(){return [...lodCache.keys()];}};
addEventListener('pagehide',()=>clear());
})();

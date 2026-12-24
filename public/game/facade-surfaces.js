'use strict';
// Shared with the playable city's façade builder. No new lights, passes or geometry.
(function(){
const caches=new WeakMap();
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function layout(type){return [58,304].map(x=>({x,y:type==='glass'?12:74,w:type==='glass'?191:150,h:type==='glass'?338:214}));}
function weather(g,w,h,type,rng){
 if(type==='glass')return;
 // Rain streaking, plaster discoloration and moss collect below each sill.
 for(const win of layout(type))for(let i=0;i<24;i++){
  const x=win.x-10+rng()*(win.w+20),y=win.y+win.h+21,len=10+rng()*55;
  const grad=g.createLinearGradient(x,y,x,y+len);
  grad.addColorStop(0,'rgba(28,39,26,.18)');grad.addColorStop(1,'rgba(28,39,26,0)');
  g.fillStyle=grad;g.fillRect(x,y,1+rng()*5,len);
 }
 for(let i=0;i<36;i++){
  const x=rng()*w,y=rng()*h,r=4+rng()*20,grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,'rgba(35,35,23,.09)');grad.addColorStop(1,'rgba(35,35,23,0)');
  g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);
 }
}
function data(type,size=256){
 const heights=new Float32Array(size*size),normal=new Uint8Array(size*size*4),roughness=new Uint8Array(size*size*4);
 const rand=seeded(type==='brick'?871:341),windows=layout(type);
 // Source coordinates match the color/emissive atlas, NOT the old 2x generic brick map.
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size*512,v=(y+.5)/size*384,n=rand();
  let h=.53+(n-.5)*.025,r=.94;
  if(type==='brick'){
   const row=Math.floor(v/16),xx=(u+(row%2?32:0))%64;
   h=xx<2||v%16>14?.40:.55+(n-.5)*.025;r=xx<2||v%16>14?.99:.88+n*.1;
  }
  if(type==='glass'){h=.5;r=.25;}
  for(const q of windows){
   const inside=(pad)=>u>=q.x-pad&&u<q.x+q.w+pad&&v>=q.y-pad&&v<q.y+q.h+pad;
   if(inside(9)){h=.35;r=.93;}
   if(inside(7)){h=.66;r=.7;}
   if(inside(0)){
    h=.39;r=.16+n*.025;
    if(Math.abs(u-(q.x+q.w/2))<3||Math.abs(v-(q.y+q.h*.48+2.5))<2.5){h=.65;r=.67;}
   }
   if(type!=='glass'&&u>=q.x-15&&u<q.x+q.w+15&&v>=q.y+q.h+6&&v<q.y+q.h+15){h=.8;r=.85;}
  }
  const i=y*size+x;heights[i]=h;const b=Math.round(r*255);roughness.set([b,b,b,255],i*4);
 }
 // Canvas color maps are top-down; store DataTextures bottom-up to match their UVs.
 const flippedRough=new Uint8Array(roughness.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const sample=(xx,yy)=>heights[((yy+size)%size)*size+(xx+size)%size];
  const dx=(sample(x-1,y)-sample(x+1,y))*1.8,dy=(sample(x,y+1)-sample(x,y-1))*1.8;
  const len=Math.hypot(dx,dy,1),k=((size-1-y)*size+x)*4;
  normal.set([Math.round((dx/len*.5+.5)*255),Math.round((dy/len*.5+.5)*255),Math.round((1/len*.5+.5)*255),255],k);
  flippedRough.set(roughness.subarray((y*size+x)*4,(y*size+x)*4+4),k);
 }
 return {size,normal,roughness:flippedRough};
}
function maps(T,type){
 let cache=caches.get(T);if(!cache){cache=new Map();caches.set(T,cache);}if(cache.has(type))return cache.get(type);
 const pixels=data(type),make=bytes=>{const t=new T.DataTexture(bytes,pixels.size,pixels.size);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.encoding=T.LinearEncoding;t.needsUpdate=true;return t;};
 const result={normalMap:make(pixels.normal),roughnessMap:make(pixels.roughness)};cache.set(type,result);return result;
}
function apply(T,m,type){
 const detail=maps(T,type);m.normalMap=detail.normalMap;m.normalScale.set(.65,.65);m.roughnessMap=detail.roughnessMap;
 // Masonry, painted frames and glass are dielectrics. No white metalness texture.
 m.metalness=0;m.metalnessMap=null;m.roughness=1;m.map.encoding=T.sRGBEncoding;m.emissiveMap.encoding=T.sRGBEncoding;
 m.userData={...m.userData,pbrDetail:true,surfaceKind:'facade',facadeSurface:type};return m;
}
function material(THREE,col,type,canvasTex){
 const map=canvasTex(512,384,(g,w,h)=>{
  g.fillStyle=type==='glass'?'#324958':col;g.fillRect(0,0,w,h);
  const rng=seeded(type==='brick'?871:341);
  if(type==='brick'){
   for(let row=0;row<24;row++)for(let x=-32;x<w;x+=64){const off=row%2?32:0;g.fillStyle='rgba(30,20,15,'+(.07+rng()*.09)+')';g.fillRect(x+off,row*16,62,14);g.fillStyle='rgba(245,234,210,.17)';g.fillRect(x+off,row*16,62,1);}
  }else if(type!=='glass')for(let i=0;i<5500;i++){g.fillStyle=rng()>.5?'rgba(45,40,30,.05)':'rgba(255,255,245,.12)';g.fillRect(rng()*w,rng()*h,1+rng()*3,1+rng()*3);}
  weather(g,w,h,type,rng);
  // Two window bays per texture repeat; frame, inset shade, reflection, sash and projecting sill.
  for(const x of [58,304]){
   const ww=type==='glass'?191:150,yy=type==='glass'?12:74,hh=type==='glass'?338:214;
   g.fillStyle='rgba(12,18,21,.28)';g.fillRect(x-13,yy-9,ww+32,hh+35);
   g.fillStyle=type==='glass'?'#111e26':'#ddccb0';g.fillRect(x-7,yy-7,ww+14,hh+14);
   const grad=g.createLinearGradient(x,yy,x+ww,yy+hh);grad.addColorStop(0,'#78929e');grad.addColorStop(.3,'#405d6a');grad.addColorStop(.53,'#1b313e');grad.addColorStop(1,'#38525f');g.fillStyle=grad;g.fillRect(x,yy,ww,hh);
   g.fillStyle='rgba(207,226,232,.14)';g.beginPath();g.moveTo(x,yy);g.lineTo(x+ww*.45,yy);g.lineTo(x+ww,yy+hh*.8);g.lineTo(x+ww,yy+hh);g.fill();
   g.fillStyle=type==='glass'?'#182c36':'#d1c4af';g.fillRect(x+ww/2-3,yy,6,hh);g.fillRect(x,yy+hh*.48,ww,5);
   if(type!=='glass'){g.fillStyle='#e8dac5';g.fillRect(x-15,yy+hh+6,ww+30,9);g.fillStyle='rgba(12,18,20,.23)';g.fillRect(x-10,yy+hh+15,ww+20,6);}
  }
  if(type!=='glass'){g.fillStyle='rgba(246,229,202,.27)';g.fillRect(0,h-27,w,7);g.fillStyle='rgba(40,34,27,.2)';g.fillRect(0,h-20,w,4);}
 },true);
 const emission=canvasTex(512,384,(g)=>{g.fillStyle='#000';g.fillRect(0,0,512,384);for(const x of [58,304]){g.fillStyle=x===58?'#ffe0a5':'#514738';g.fillRect(x,type==='glass'?12:74,type==='glass'?191:150,type==='glass'?338:214);}},true);
 const m=new THREE.MeshStandardMaterial({color:'#fff',map,emissiveMap:emission,emissive:'#000',roughness:type==='glass'?.3:.94,metalness:type==='glass'?.4:0});apply(THREE,m,type);return m;
}
const api={layout,data,maps,apply,material};
if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')window.level29FacadeSurfaces=api;
})();

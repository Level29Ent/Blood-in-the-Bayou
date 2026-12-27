'use strict';
(function(){
const cache=new WeakMap();
function texture(T){if(cache.has(T))return cache.get(T);const n=128,p=new Uint8Array(n*n*4);let seed=3741;for(let y=0;y<n;y++)for(let x=0;x<n;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const grain=seed%24,patch=Math.sin(x*.065)*Math.cos(y*.065)*3;const v=175+grain+patch;p.set([v,v+2,v+2,255],(y*n+x)*4);}const t=new T.DataTexture(p,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.encoding=T.sRGBEncoding;t.needsUpdate=true;cache.set(T,t);return t;}
// One packed linear texture: R aggregate height, G dry roughness, B puddle mask.
const surfaceCache=new WeakMap();
function surface(T){
 if(surfaceCache.has(T))return surfaceCache.get(T);
 const n=256,bytes=new Uint8Array(n*n*4),tau=Math.PI*2;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n*tau,v=y/n*tau;
  const grain=Math.sin(x*127.1+y*311.7)*43758.5453,noise=grain-Math.floor(grain);
  const pool=Math.sin(u+Math.sin(v)*.6)*Math.cos(v*2+Math.sin(u)*.5)*.5+.5;
  const mask=Math.max(0,Math.min(1,(pool-.36)/.35));
  bytes.set([Math.round(105+noise*55),Math.round(230+noise*25),Math.round(mask*255),255],(y*n+x)*4);
 }
 const t=new T.DataTexture(bytes,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.encoding=T.LinearEncoding;t.needsUpdate=true;surfaceCache.set(T,t);return t;
}
function wetFinish(T,m){
 const packed=surface(T),wet={value:0};m.bumpMap=packed;m.bumpScale=.1;m.roughnessMap=packed;
 m.userData={...m.userData,pbrDetail:true,streetWetness:wet};
 // The shared mask varies wetness spatially without a reflection camera or new render pass.
 m.onBeforeCompile=shader=>{
  shader.uniforms.streetWetness=wet;
  shader.fragmentShader='uniform float streetWetness;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   float streetPool=texture2D(roughnessMap,vUv).b;
   roughnessFactor=mix(roughnessFactor,mix(.78,.16,smoothstep(.12,.88,streetPool)),streetWetness);
   diffuseColor.rgb*=mix(1.,mix(.83,.60,streetPool),streetWetness);`);
 };
 m.customProgramCacheKey=()=> 'level29-pooled-asphalt-v1';return m;
}
function updateWeather(m,weather){const rain=weather==='storm'||weather==='rain';m.roughness=rain?.24:.97;m.userData.streetWetness.value=rain?1:0;}
function cells(c){const out=[],W=c.width,H=c.height,blocked=new Set();for(const b of c.buildings)for(let y=Math.max(0,Math.floor(b.y/32));y<Math.min(H,Math.ceil((b.y+b.h)/32));y++)for(let x=Math.max(0,Math.floor(b.x/32));x<Math.min(W,Math.ceil((b.x+b.w)/32));x++)blocked.add(y*W+x);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(c.get(x,y)!==1||blocked.has(y*W+x))continue;const r={x:x*32,y:y*32,w:32,h:32};const hs=[[0,0],[32,0],[0,32],[32,32]].map(([dx,dy])=>c.heightAt(r.x+dx,r.y+dy));if(hs.every(Number.isFinite)&&Math.max(...hs)-Math.min(...hs)<=16)out.push(y*W+x);}return out;}
function geometry(T,c,ids,offset=.105){const p=[],uv=[];for(const k of ids){const x=k%c.width*32,z=Math.floor(k/c.width)*32;const hs=[[0,0],[32,0],[0,32],[32,32],[16,16]].map(([dx,dz])=>c.heightAt(x+dx,z+dz)),step=Math.max(...hs)-Math.min(...hs)>2?8:32;for(let zz=0;zz<32;zz+=step)for(let xx=0;xx<32;xx+=step)for(const[dx,dz]of[[0,0],[0,step],[step,0],[step,0],[0,step],[step,step]]){p.push(x+xx+dx,c.heightAt(x+xx+dx,z+zz+dz)+offset,z+zz+dz);uv.push((x+xx+dx)/32,(z+zz+dz)/32);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;}
function build(T,c){const root=new T.Group();root.name='Reference streets · fine aggregate asphalt';const ids=cells(c);if(ids.length){const m=wetFinish(T,new T.MeshStandardMaterial({name:'weatheredAsphalt',color:'#62696a',map:texture(T),roughness:.97,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})),chunks=new Map();for(const k of ids){const key=Math.floor((k%c.width)/16)+','+Math.floor(Math.floor(k/c.width)/16);if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(k);}for(const list of chunks.values()){const mesh=new T.Mesh(geometry(T,c,list,.14),m);mesh.name='Terrain-following asphalt · 512-unit culling chunk';mesh.renderOrder=1;mesh.userData.noBatch=true;mesh.frustumCulled=true;mesh.onBeforeRender=()=>{const weather=typeof window!=='undefined'?window.level29Weather?.kind:'clear';updateWeather(m,weather);};root.add(mesh);}}root.userData.roadSurfaceCells=ids.length;return root;}
const api={texture,surface,wetFinish,updateWeather,cells,geometry,build};if(typeof module!=='undefined')module.exports=api;if(typeof window==='undefined')return;window.level29StreetSurfaces=api;if(window.level29StreetReview)return;
const base=buildCity;buildCity=function(){const r=base.apply(this,arguments);if(city?.world)cityGroup.add(build(THREE,city));return r;};
})();

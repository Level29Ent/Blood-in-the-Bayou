const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('../public/game/three.min.js');
const F=require('../public/game/facade-surfaces.js'),S=require('../public/game/street-surfaces.js');
function sample(d,x,y,channel=0){return d.roughness[((d.size-1-Math.floor(y/384*d.size))*d.size+Math.floor(x/512*d.size))*4+channel];}
test('facade atlas windows, frames, plaster and sills have aligned material response',()=>{
 const d=F.data('stucco');assert.equal(d.size,256);
 assert.ok(sample(d,80,100)<60);assert.ok(sample(d,210,150)>150);assert.ok(sample(d,20,40)>230);assert.ok(sample(d,80,300)>190);
 // Brick/plaster relief is absent inside the same glass pixels as the color atlas.
 const k=((255-Math.floor(110/384*256))*256+Math.floor(82/512*256))*4;
 assert.ok(Math.abs(d.normal[k]-128)<=1);assert.ok(Math.abs(d.normal[k+1]-128)<=1);assert.equal(d.normal[k+2],255);
 assert.deepEqual(F.data('brick').normal,F.data('brick').normal);
});
test('facades share two power-of-two linear maps per surface, at native 1x atlas UVs',()=>{
 const a=F.maps(T,'brick'),b=F.maps(T,'brick');assert.equal(a,b);assert.notEqual(a,F.maps(T,'stucco'));
 for(const t of Object.values(a)){assert.equal(t.image.width,256);assert.equal(t.image.height,256);assert.equal(t.encoding,T.LinearEncoding);assert.equal(t.flipY,false);assert.equal(t.generateMipmaps,true);assert.deepEqual(t.repeat.toArray(),[1,1]);}
 const m=new T.MeshStandardMaterial({map:new T.Texture(),emissiveMap:new T.Texture(),metalness:.4,metalnessMap:new T.Texture()});F.apply(T,m,'brick');
 assert.equal(m.metalness,0);assert.equal(m.metalnessMap,null);assert.equal(m.map.encoding,T.sRGBEncoding);assert.equal(m.emissiveMap.encoding,T.sRGBEncoding);assert.equal(m.userData.pbrDetail,true);
});
function canvasTex(w,h,fn){const g=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});fn(g,w,h);return new T.Texture();}
test('production material builder keeps color, window emission, and per-type atlas detail',()=>{
 for(const type of ['stucco','brick','glass']){const m=F.material(T,'#ad9980',type,canvasTex);assert.ok(m.isMeshStandardMaterial);assert.ok(m.map&&m.emissiveMap);assert.equal(m.normalMap,F.maps(T,type).normalMap);assert.equal(m.roughnessMap,F.maps(T,type).roughnessMap);assert.equal(m.userData.facadeSurface,type);assert.equal(m.emissive.getHex(),0);}
});
test('asphalt uses a single shared packed linear height/roughness/pooling map',()=>{
 const t=S.surface(T);assert.equal(t,S.surface(T));assert.equal(t.encoding,T.LinearEncoding);assert.equal(S.texture(T).encoding,T.sRGBEncoding);
 const m=S.wetFinish(T,new T.MeshStandardMaterial());assert.equal(m.bumpMap,m.roughnessMap);assert.equal(m.roughnessMap,t);
 const pixels=t.image.data;let lo=255,hi=0;for(let i=2;i<pixels.length;i+=4){lo=Math.min(lo,pixels[i]);hi=Math.max(hi,pixels[i]);}assert.equal(lo,0);assert.equal(hi,255);
 const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(shader);assert.match(shader.fragmentShader,/texture2D\(roughnessMap,vUv\).b/);assert.match(shader.fragmentShader,/roughnessFactor=mix/);assert.ok(!shader.fragmentShader.includes('vNormalMapUv'));
 assert.equal(shader.uniforms.streetWetness,m.userData.streetWetness);
 for(const weather of ['rain','storm']){S.updateWeather(m,weather);assert.equal(shader.uniforms.streetWetness.value,1);assert.equal(m.roughness,.24);}
 for(const weather of ['clear','fog','snow',undefined]){S.updateWeather(m,weather);assert.equal(shader.uniforms.streetWetness.value,0);assert.equal(m.roughness,.97);}
});
test('actual city builder supplies surface module before world initialization',()=>{
 const h=fs.readFileSync('public/game/index.html','utf8');assert.equal((h.match(/src="facade-surfaces.js/g)||[]).length,1);assert.ok(h.indexOf('src="facade-surfaces.js')<h.indexOf('src="world.js'));
 const world=fs.readFileSync('public/game/world.js','utf8');assert.match(world,/level29FacadeSurfaces.material\(THREE,col,type,canvasTex\)/);
 const section=world.slice(world.indexOf('function facade('),world.indexOf('function roofMaterial('));
 const ctx={THREE:T,col:'#ad9980',facades:new Map(),facadeMats:new Map(),canvasTex,level29FacadeSurfaces:F};vm.createContext(ctx);vm.runInContext(section,ctx);
 const m=ctx.facade('#ad9980','brick');assert.equal(m,ctx.facade('#ad9980','brick'));assert.equal(ctx.facadeMats.get('l29:#ad9980:brick'),m);
});

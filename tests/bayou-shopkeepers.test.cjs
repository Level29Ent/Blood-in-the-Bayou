'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const game=path.join(root,'public/game');
const S=require('../public/game/bayou-shopkeepers.js');

test('Bayou Arsenal cashier and flower shop owner have mobile rigged models with intact Mixamo idle animations',()=>{
 for(const id of ['philip-federico','stacy-stachovic']){
  const b=fs.readFileSync(path.join(game,'models/characters',id+'-rigged-idle-mobile.glb'));
  assert.equal(b.toString('ascii',0,4),'glTF');
  assert.equal(b.readUInt32LE(8),b.length);
  assert.ok(b.length<3000000);
  const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
  const tris=g.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+g.accessors[p.indices].count/3,0);
  assert.ok(tris>=10000&&tris<=15000);
  assert.equal(g.skins[0].joints.length,65);
  assert.ok(g.skins[0].joints.every(i=>g.nodes[i].name.startsWith('mixamorig:')));
  assert.deepEqual(g.animations.map(a=>a.name),['idle']);
  const m=g.materials[0];
  assert.ok(m.normalTexture&&m.pbrMetallicRoughness.baseColorTexture&&m.pbrMetallicRoughness.metallicRoughnessTexture);
  assert.ok(g.buffers.every(x=>!x.uri));
  assert.ok(g.images.every(x=>x.bufferView!==undefined));
 }
});

test('shopkeepers expose eight recorded-human voice slots each and appear in the cast',()=>{
 assert.deepEqual(Object.keys(S.slotsFor('philip-federico')),['greet','pitch_shotgun','pitch_heavy','idle','purchase','no_cash','survival_tip','parting']);
 assert.deepEqual(Object.keys(S.slotsFor('stacy-stachovic')),['first_greet','repeat_greet','shop_pitch','local_intel','purchase','no_cash','idle','parting']);
 const core=require('../public/game/bayou-phase3-core.js');
 const animator=require('../public/game/bayou-glb-animator.js');
 for(const [id,n] of Object.entries(S.SHOPKEEPERS)){
  assert.equal(core.CAST_DOSSIERS.find(c=>c.id===id).name,n.name);
  assert.equal(animator.GLB_CHARACTER_ROSTER.find(c=>c.id===id).name,n.name);
  for(const [slot,v] of Object.entries(S.slotsFor(id))){
   assert.ok(v.text.length>10);
   assert.equal(v.mp3,'business-vo/'+n.prefix+'_'+slot+'.mp3');
   assert.equal(v.wav,'business-vo/'+n.prefix+'_'+slot+'.wav');
  }
 }

});

test('shopkeeper catalogs use existing weapons, upgrades, armor and health',()=>{
 const source=fs.readFileSync(path.join(game,'bayou-shopkeepers.js'),'utf8');
 const arsenal={m240:Infinity};
 const ctx={
  module:{exports:{}},
  WEAPONS:{shotgun:{ammoPrice:150,price:900,pack:24},molotov:{ammoPrice:200,price:600,pack:5},rpg:{ammoPrice:600,price:3500,pack:4}},
  hasW:w=>arsenal[w]!==undefined,
  giveW:(w,n)=>{arsenal[w]=(arsenal[w]||0)+(n||1);},
  selectW(){},
  up:{ap:0,armor:0},
  player:{x:1,y:2,hp:20,maxHp:100,armor:0},
  pickups:[],
  rbPrice:u=>u.base*(u.lvl()+1)
 };
 ctx.RB_UPG=[{id:'ap',desc:'Penetration',max:3,base:2500,lvl:()=>ctx.up.ap,buy:()=>ctx.up.ap++}];
 vm.createContext(ctx);vm.runInContext(source,ctx);
 const c=ctx.module.exports;
 const p=c.catalog('philip-federico');
 assert.deepEqual(Array.from(p,i=>i.id),['shotgun','ap','molotov','rpg','armor']);
 for(const i of p)i.apply();
 assert.equal(ctx.up.ap,1);assert.equal(ctx.player.armor,50);
 assert.ok(arsenal.shotgun&&arsenal.molotov&&arsenal.rpg);
 assert.equal(c.catalog('philip-federico')[0].price,150);
 const s=c.catalog('stacy-stachovic');
 s[0].apply();assert.equal(ctx.player.hp,60);
 s[2].apply();assert.equal(ctx.pickups[0].kind,'health');
 s[3].apply();assert.equal(ctx.player.hp,100);
 assert.equal(c.catalog('stacy-stachovic')[0].unavailable,'Health full');
});

test('web entry and bundled game both load the shopkeeper integration',()=>{
 const index=fs.readFileSync(path.join(game,'index.html'),'utf8');
 assert.ok(index.indexOf('bayou-shopkeepers.js')>=0);
 assert.ok(index.indexOf('bayou-shopkeepers.js')<index.indexOf('bayou-cast-npcs.js'));
 const play=fs.readFileSync(path.join(game,'play.html'),'utf8');
 const scripts=[...play.matchAll(/<script[^>]+src="([^"?]+)[^"]*"/g)].map(m=>m[1]);
 const bundled=scripts.filter(s=>fs.existsSync(path.join(game,s))).map(s=>fs.readFileSync(path.join(game,s),'utf8')).join('\n');
 assert.ok(bundled.includes('window.level29Shopkeepers'));
 assert.ok(bundled.includes('philip-federico-rigged-idle-mobile.glb'));
 assert.ok(bundled.includes('stacy-stachovic-rigged-idle-mobile.glb'));
});

test('shopkeepers use fictional in-game names and keep actor names for credits only',()=>{
 const core=require('../public/game/bayou-phase3-core.js');
 const expected={'philip-federico':['Vince Moretti','Philip Federico','Bayou Arsenal'],'stacy-stachovic':['Clara Beaumont','Stacy Stachovic','Bayou Blooms']};
 for(const [id,[name,actor,landmark]] of Object.entries(expected)){
  const n=S.SHOPKEEPERS[id];
  assert.equal(n.name,name);assert.equal(n.actor,actor);assert.equal(n.landmark,landmark);
  const d=core.CAST_DOSSIERS.find(c=>c.id===id);
  assert.equal(d.name,name);assert.equal(d.actor,actor);assert.equal(d.landmark,landmark);
  for(const v of Object.values(n.voice)) assert.doesNotMatch(v,/\b(Philip|Stacy|Federico|Stachovic)\b/);
 }
 const source=fs.readFileSync(path.join(game,'bayou-shopkeepers.js'),'utf8');
 assert.ok(source.includes("'BAYOU BLOOMS'"));
 assert.ok(!/STACY.S FLOWER SHOP/i.test(source));
 assert.ok(source.includes("'TALK TO VINCE MORETTI'"));
 assert.equal((source.match(/c\.actor\.toUpperCase\(\) \+ ' AS ' \+ c\.name\.toUpperCase\(\)/g)||[]).length,2);
 assert.ok(!source.includes('Voiced / Likeness by '));
});

test('voice slots keep documented actor-slug filenames and add character-slug fallbacks',()=>{
 const p=S.slotsFor('philip-federico').greet;
 assert.equal(p.mp3,'business-vo/philip_federico_greet.mp3');
 assert.equal(p.altMp3,'business-vo/vince_moretti_greet.mp3');
 assert.equal(p.altWav,'business-vo/vince_moretti_greet.wav');
 const c=S.slotsFor('stacy-stachovic').first_greet;
 assert.equal(c.wav,'business-vo/stacy_stachovic_first_greet.wav');
 assert.equal(c.altMp3,'business-vo/clara_beaumont_first_greet.mp3');
 const doc=fs.readFileSync(path.join(root,'docs/bayou-shopkeepers.md'),'utf8');
 for(const f of ['philip_federico_greet.mp3','stacy_stachovic_first_greet.mp3','vince_moretti_greet.mp3','clara_beaumont_first_greet.mp3']) assert.ok(doc.includes(f),f);
 const subtitles=doc.split('\n').filter(l=>l.startsWith('| ')&&l.includes('.mp3')).map(l=>l.split('|')[4]||'');
 assert.equal(subtitles.length,16);
 for(const line of subtitles) assert.doesNotMatch(line,/\b(Philip|Stacy)\b/);
});

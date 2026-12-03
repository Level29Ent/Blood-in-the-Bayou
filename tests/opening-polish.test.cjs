const {test}=require('node:test'),assert=require('node:assert/strict'),T=require('../public/game/three.min.js'),fs=require('node:fs'),vm=require('node:vm');
const P=require('../public/game/opening-polish.js'),E=require('../public/game/nola-equipment.js');
const city={buildings:[],features:[],get:()=>0,heightAt:()=>0};
test('opening detail is deterministic, bounded and excludes roads, buildings, protected features and uneven terrain',()=>{
 const anchors={start:{x:800,y:800},festival:{x:1100,y:900}},a=P.plan(city,anchors,()=>false);assert.ok(a.length>10&&a.length<=160);assert.deepEqual(a,P.plan(city,anchors,()=>false));assert.equal(new Set(a.map(p=>p.x+','+p.y)).size,a.length);
 assert.equal(P.plan({...city,get:()=>1},anchors,()=>false).length,0);assert.equal(P.plan(city,anchors,()=>true).length,0);
 assert.equal(P.plan({...city,buildings:[{x:0,y:0,w:3000,h:3000}]},anchors,()=>false).length,0);
 assert.equal(P.plan({...city,features:[{x:0,y:0,w:3000,h:3000}]},anchors,()=>false).length,0);
 assert.equal(P.plan({...city,heightAt:x=>x},anchors,()=>false).length,0);
 assert.equal(P.plan({...city,heightAt:()=>NaN},anchors,()=>false).length,0);
});
test('ground dressing uses at most two instanced draws, no lights/colliders and releases all resources',()=>{
 const g=P.build(T,P.plan(city,{start:{x:800,y:800}},()=>false));assert.equal(g.children.length,2);assert.ok(g.children.every(m=>m.isInstancedMesh&&!m.castShadow&&m.frustumCulled));const box=new T.Box3().setFromObject(g);assert.ok(box.max.y<3);assert.ok(!g.userData.solids);let released=0;for(const mesh of g.children){mesh.geometry.addEventListener('dispose',()=>released++);mesh.material.addEventListener('dispose',()=>released++);}g.userData.release();assert.equal(released,4);
});
test('idle gestures are bounded, independent from locomotion and activity-specific',()=>{assert.deepEqual(P.idlePose('talk',5,false),{breath:0,head:0,gesture:0});for(let t=0;t<100;t++){const p=P.idlePose('talk',t,true);assert.ok(Math.abs(p.breath)<=.08&&Math.abs(p.head)<=.04&&p.gesture<=.28);assert.equal(P.idlePose('rest',t,true).gesture,0);}});
test('context HUD excludes unusable equipment but keeps usable owned items',()=>{const c={play:true,inventory:{firework:2,flare:0}};assert.deepEqual(E.availableActions(c),['firework']);for(const k of ['dead','minimal','modal','prologue','multiplayer','match'])assert.deepEqual(E.availableActions({...c,[k]:true}),[]);assert.deepEqual(E.availableActions({...c,play:false}),[]);assert.deepEqual(E.availableActions({play:true}),[]);});
test('ambient cues respect day/night/water and own a bounded disposable audio graph',()=>{
 assert.equal(P.soundCue(12,false,0).type,'birds');assert.equal(P.soundCue(18,false,0).type,'insects');assert.equal(P.soundCue(12,true,0).type,'water');
 let starts=0,stops=0,disconnected=0;const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
 const ctx={state:'running',currentTime:0,createOscillator:()=>({frequency:param,connect(){},disconnect(){disconnected++;},start(){starts++;},stop(){stops++;}}),createGain:()=>({gain:param,connect(){},disconnect(){disconnected++;}})},a=P.ambientPlayer(ctx,{});
 for(let i=0;i<6;i++)a.play(P.soundCue(12,false,i));assert.equal(a.count,2);assert.equal(starts,2);a.stop();assert.equal(a.count,0);assert.equal(disconnected,4);ctx.state='suspended';a.play(P.soundCue(12,false,0));assert.equal(starts,2);
});
test('opening runtime is lazy, hides outside story and does not start audio in pause or mute',()=>{
 const c={window:null,THREE:T,performance:{now:()=>0},update(){},buildCity(){},addEventListener(){},city:null,cityGroup:null,player:{},state:'menu',soundMode:0,document:{hidden:false},blockedCircle:()=>false};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/opening-polish.js','utf8'),c);assert.doesNotThrow(()=>c.update());c.city=city;c.cityGroup=new T.Group();c.level29Prologue={active:true,points:{start:{x:800,y:800}},timeHour:12};c.state='play';c.update();assert.equal(c.cityGroup.children.length,1);c.update();assert.equal(c.cityGroup.children.length,1);c.level29Prologue.active=false;c.update();assert.equal(c.cityGroup.children[0].visible,false);c.buildCity();assert.equal(c.cityGroup.children.length,0);
});
test('active launcher preserves original videos and loads polish once',()=>{const h=fs.readFileSync('public/game/index.html','utf8');assert.equal((h.match(/src="opening-polish.js/g)||[]).length,1);assert.ok(h.includes('youtube-scenes.js'));const s=fs.readFileSync('public/game/prologue-director.js','utf8');assert.match(s,/id:st.video/);assert.match(s,/walking=!!anim&&moved>\.015/);});
test('story pose advances gait with displacement, stops legs while waiting and turns by the shortest arc',()=>{
 const src=fs.readFileSync('public/game/prologue-director.js','utf8'),actor=new T.Group(),poses=[];
 actor.userData={body:new T.Group(),armL:new T.Group(),armR:new T.Group()};
 const c={city:{heightAt:()=>4},actors:{seated:null},time:2,poseFigure(m,x,y,a,phase,mode){poses.push({x,y,a,phase,mode});}};vm.createContext(c);vm.runInContext(src.slice(src.indexOf('function posePerson('),src.indexOf('function followPath(')),c);
 c.posePerson(actor,{x:0,y:0},Math.PI-.01,6);c.posePerson(actor,{x:1,y:0},-Math.PI+.01,1000);
 assert.equal(poses.at(-1).mode,'walk');assert.equal(poses.at(-1).phase,.15);assert.ok(Math.abs(poses[1].a-poses[0].a)<.01);
 c.posePerson(actor,{x:1,y:0},0,1001);assert.equal(poses.at(-1).mode,'stand');assert.equal(poses.at(-1).phase,0);assert.equal(actor.position.y,4);
});
test('live ambient owner stops immediately for pause, mute, hidden tab and modal, without unlocking audio itself',()=>{
 let now=0,starts=0,stops=0;const p={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},ctx={state:'running',currentTime:0,createOscillator:()=>({frequency:p,connect(){},disconnect(){},start(){starts++;},stop(){stops++;}}),createGain:()=>({gain:p,connect(){},disconnect(){}})};
 const c={window:null,THREE:T,performance:{now:()=>now},update(){},buildCity(){},addEventListener(){},city,cityGroup:new T.Group(),player:{x:500,y:500},state:'play',soundMode:0,document:{hidden:false},blockedCircle:()=>false,actx:ctx,sfxBus:{},level29Prologue:{active:true,points:{start:{x:800,y:800}},timeHour:12}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/opening-polish.js','utf8'),c);
 c.update();assert.equal(starts,1);c.state='shop';c.update();assert.ok(stops>=2);const count=starts;c.state='play';c.soundMode=2;for(let i=0;i<100;i++){now+=100;c.update();}assert.equal(starts,count);c.soundMode=0;c.document.hidden=true;c.update();assert.equal(starts,count);c.document.hidden=false;c.level29UX={modalOpen:true};c.update();assert.equal(starts,count);c.level29UX={};c.level29OpenWorld={interior:'library'};c.update();assert.equal(starts,count);
});

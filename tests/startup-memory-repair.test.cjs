const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{createQueue}=require('../public/game/nearby-asset-queue.js');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('idle pre-game loop schedules itself but never generates, simulates or renders a title world',()=>{const source=fs.readFileSync('public/game/game.js','utf8'),start=source.indexOf('function loop(now){'),end=source.indexOf('  // Avoid a catch-up',start),code=source.slice(start,end)+'}';let frames=0;const ctx={window:{},requestAnimationFrame(){frames++;},document:{hidden:false},state:'menu',city:null,last:0,accT:40};vm.createContext(ctx);vm.runInContext(code,ctx);for(let i=0;i<100;i++)ctx.loop(i*16);assert.equal(ctx.accT,0);assert.equal(ctx.last,1584);assert.equal(frames,100);});
test('optional character queue waits for sustained proximity and serializes loads while retaining fallback',async()=>{let time=0,loads=[],installs=[],resolve;const one={parent:{},near:false},two={parent:{},near:false};const q=createQueue({now:()=>time,load:name=>{loads.push(name);return new Promise(r=>resolve=r);},install:(owner,t)=>installs.push([owner,t])});q.add(one,'Anthony');q.add(two,'Drako');for(let i=0;i<10;i++){time+=1000;q.tick(o=>o.near);}assert.equal(loads.length,0);one.near=two.near=true;q.tick(o=>o.near);time+=1199;q.tick(o=>o.near);await flush();assert.equal(loads.length,0);time++;q.tick(o=>o.near);await flush();assert.deepEqual(loads,['Anthony']);q.tick(o=>o.near);assert.equal(loads.length,1);resolve('ant');await flush();q.tick(o=>o.near);await flush();assert.deepEqual(loads,['Anthony','Drako']);resolve('draco');await flush();assert.equal(installs.length,2);});
test('leaving range resets grace, rebuild ignores stale assets, failures back off before retry',async()=>{let time=0,resolve,attempts=0,installed=0;const owner={parent:{},near:true},q=createQueue({now:()=>time,load(){attempts++;return new Promise(r=>resolve=r);},install(){installed++;}});q.add(owner,'Ant');q.tick(o=>o.near);time=1000;owner.near=false;q.tick(o=>o.near);owner.near=true;time=2000;q.tick(o=>o.near);time=3199;q.tick(o=>o.near);await flush();assert.equal(attempts,0);time=3200;q.tick(o=>o.near);await flush();q.clear();resolve({});await flush();assert.equal(installed,0);let errors=0;const failed=createQueue({now:()=>time,load:()=>Promise.reject(Error('offline')),install(){},onError(){errors++;}});failed.add(owner,'Drako');failed.tick(()=>true);time+=1200;failed.tick(()=>true);await flush();assert.equal(errors,1);time+=1000;failed.tick(()=>true);await flush();assert.equal(errors,1);time+=30000;failed.tick(()=>true);await flush();assert.equal(errors,2);});
function node(){return {style:{},appendChild(){},addEventListener(){},setAttribute(){}};}
test('fresh diagnostics keep old samples only under previous, persist world phases before first frame, and flag interrupted startup',()=>{let saved=null;const prior={at:Date.now(),active:false,booting:true,reason:'world-build-start',events:[{kind:'performance',at:1,message:'old'}]},ctx={window:null,performance:{getEntriesByType:()=>[{type:'reload'}]},document:{wasDiscarded:false,hidden:false,createElement:node,querySelector:()=>node(),addEventListener(){}},localStorage:{getItem:()=>JSON.stringify(prior),setItem(k,v){saved=JSON.parse(v);}},addEventListener(){},state:'menu',missionIdx:0,update(){},player:null,mpRole:null};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('public/game/session-recovery.js','utf8'),ctx);const api=ctx.level29SessionRecovery;assert.equal(api.previous.events.length,1);assert.equal(api.events.length,0);api.record('world-start','begin');assert.equal(saved.booting,true);api.record('world-generation-start','begin');assert.equal(saved.phase,'world-generation-start');api.record('world-generation-ready','{"elapsedMs":45}');assert.equal(saved.booting,true);api.record('first-frame-ready','drawn twice');assert.equal(saved.booting,false);assert.equal(saved.events.some(e=>e.at===1),false);assert.equal(require('../public/game/session-recovery.js').interrupted(prior,Date.now()),true);});
test('mobile safety startup uses no MSAA and phase timing does not swallow generation failures',()=>{const fp=fs.readFileSync('public/game/fp.js','utf8');assert.ok(fp.includes('antialias: false'));const events=[],ctx={window:{level29SessionRecovery:{record:(...args)=>events.push(args)}},performance:{now:()=>10},genCity(){throw Error('generation failed');},renderGround(){return 42;},buildCity(){return 84;}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('public/game/startup-phase-timing.js','utf8'),ctx);assert.throws(()=>ctx.genCity(),/generation failed/);assert.equal(events[0][0],'world-generation-start');assert.equal(events[1][0],'world-generation-failed');assert.equal(ctx.renderGround(),42);assert.equal(ctx.buildCity(),84);});
function firstFrameHarness(){
 const events=[],timers=new Map(),loading=node(),graphics=[];let seq=0;
 const ctx={window:null,document:{createElement:node,body:{appendChild(o){Object.assign(loading,o);ctx.overlay=o;}},getElementById:()=>null},
  setTimeout(fn,delay){timers.set(++seq,{fn,delay});return seq;},clearTimeout:id=>timers.delete(id),
  renderer:null,initGL(){events.push('renderer');ctx.renderer={getContext:()=>({isContextLost:()=>ctx.lost})};},
  startGame(){events.push('game');assert.ok(ctx.renderer);ctx.state='play';},
  render(){events.push('draw');if(ctx.validDraw)ctx.level29FirstFrame.worldDrawn();},
  level29Graphics:{setStarting:value=>graphics.push(value)},state:'menu',mouse:{},mpRole:null,
  level29SessionRecovery:{record:(name)=>events.push(name)},
 };
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('public/game/first-frame-guard.js','utf8'),ctx);return {ctx,events,timers,graphics};
}
test('first Play initializes WebGL once, ignores an empty draw, then releases on one playable frame',()=>{
 const {ctx,events,timers,graphics}=firstFrameHarness();
 ctx.startGame();assert.ok(events.indexOf('renderer')<events.indexOf('game'));
 ctx.startGame();assert.equal(events.filter(x=>x==='renderer').length,1);
 ctx.render();assert.equal(ctx.level29FirstFrame.starting,true);assert.equal(ctx.overlay.style.display,'block');
 ctx.validDraw=true;ctx.render();assert.equal(ctx.level29FirstFrame.frames,1);
 assert.equal(ctx.level29FirstFrame.starting,false);assert.equal(ctx.overlay.style.display,'none');
 assert.deepEqual(graphics,[true]);assert.equal(timers.size,1);
 const [release]=timers.values();assert.equal(release.delay,1250);release.fn();
 assert.deepEqual(graphics,[true,false]);
});
test('startup watchdog stops an overlay that cannot receive a playable frame',()=>{
 const {ctx,events,timers,graphics}=firstFrameHarness();ctx.startGame();
 const [timeout]=timers.values();timeout.fn();assert.equal(timeout.delay,60000);
 assert.match(ctx.overlay.textContent,/No playable frame was presented/);
 assert.equal(ctx.state,'pause');assert.equal(ctx.level29FirstFrame.starting,false);
 assert.deepEqual(graphics,[true,false]);assert.ok(events.includes('first-frame-failed'));
});
test('a lost context cannot unlock startup even when the draw marker is reached',()=>{
 const {ctx,events,timers,graphics}=firstFrameHarness();ctx.startGame();ctx.validDraw=true;ctx.lost=true;
 assert.throws(()=>ctx.render(),/WebGL graphics device is unavailable/);
 assert.equal(ctx.level29FirstFrame.frames,0);assert.equal(timers.size,0);
 assert.match(ctx.overlay.textContent,/Saved progress has not been cleared/);
 assert.deepEqual(graphics,[true,false]);assert.ok(events.includes('first-frame-failed'));
});
test('water effects can update before city geometry exists, skip all Low allocations, and rebuild safely on quality changes',()=>{const T=require('three'),ctx={window:{level29Graphics:{quality:'high'},level29TimeOfDay:{seconds:0,hour:6}},THREE:T,scene:new T.Scene(),city:{},cityGroup:null,builtCity:null,player:{x:0,y:0},update(){},isNight:()=>false,GULF_X:50,TILE:32,T_WATER:4,state:'play',tileAt:()=>4,dist:Math.hypot,document:{getElementById:()=>null}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('public/game/detailed-materials.js','utf8'),ctx);ctx.level29SurfaceDetail=ctx.window.level29SurfaceDetail;vm.runInContext(fs.readFileSync('public/game/bayou-volumetrics.js','utf8'),ctx);assert.doesNotThrow(()=>ctx.update());assert.equal(ctx.window.level29BayouEffects.root,null);ctx.cityGroup=new T.Group();ctx.scene.add(ctx.cityGroup);ctx.builtCity=ctx.city;ctx.window.level29Graphics.quality='low';for(let i=0;i<5;i++)assert.doesNotThrow(()=>ctx.update());assert.equal(ctx.window.level29BayouEffects.root,null);assert.equal(ctx.window.level29BayouEffects.disturb(10,10),false);ctx.window.level29Graphics.quality='high';assert.doesNotThrow(()=>ctx.update());assert.ok(ctx.window.level29BayouEffects.root);assert.equal(ctx.window.level29BayouEffects.disturb(10,10),true);ctx.window.level29Graphics.quality='low';ctx.update();assert.equal(ctx.window.level29BayouEffects.root,null);ctx.window.level29Graphics.quality='high';ctx.update();assert.ok(ctx.window.level29BayouEffects.root);});

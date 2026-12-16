const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('three');
const S=require('../public/game/prologue-story.js'),C=require('../public/game/prologue-crowd.js');
function node(tag='div'){return {tagName:tag.toUpperCase(),style:{},children:[],hidden:false,textContent:'',setAttribute(){},addEventListener(){},appendChild(n){this.children.push(n);n.parentNode=this;return n;},replaceChildren(){this.children=[];},remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(n=>n!==this);},querySelectorAll(selector){return this.children.flatMap(n=>[...(selector==='iframe'&&n.tagName==='IFRAME'?[n]:[]),...n.querySelectorAll(selector)]);},querySelector(selector){return this.querySelectorAll(selector)[0]||null;},getContext(){return {fillRect(){},fillText(){}};},contentWindow:{postMessage(){}}};}
function harness({boat=false,screenplay=false}={}){
 const elements={},events={},saved=[];let now=0,boarded=false,spawnCalls=0,handoffs=0;
 const venue=(id,x,y,other={})=>({id,b:{x,y,w:128,h:128},doorX:x+64,doorY:y+128,stationX:x+64,stationY:y+70,...other});
 const casino=venue('casino',128,128),garage=venue('garage',640,320),university=venue('classroom',320,128,{lotId:'university'}),jojo=venue('cafe',640,640,{storyRole:'jojo'}),mall=venue('mall',128,640);
 const city={world:true,width:40,height:40,venues:[casino,garage,university,jojo,mall],casinoVenue:casino,mall,greenmart:{checkout:{x:900,y:700}},civicLocations:{library:{x:320,y:640,w:280,h:220}},treme:{homes:[{x:200,y:400,w:64,h:80}]},neighborhood:{homes:[{x:300,y:800,w:80,h:120,apartment:true}],blocks:[{x:100,y:800,w:128,h:160},{x:500,y:800,w:128,h:160}]},heightAt:()=>0};if(boat)city.riverboatHub={entry:{x:180,y:200}};
 const nav={mask:new Uint8Array(1600).fill(1),point:k=>({x:(k%40+.5)*32,y:(Math.floor(k/40)+.5)*32}),nearest:(x,y)=>Math.floor(y/32)*40+Math.floor(x/32),walkable:()=>true,goal:(a,x,y)=>({x,y})};
 const scene=new T.Scene(),group=new T.Group();scene.add(group);
 const c={cars:[],level29PedestrianVehicles:require('../public/game/pedestrian-vehicles.js'),THREE:T,URL,window:null,innerWidth:390,innerHeight:760,location:{origin:'https://fixture.test'},performance:{now:()=>now},document:{head:node(),body:node(),createElement(tag){const n=node(tag);Object.defineProperty(n,'id',{set(v){elements[v]=n;},get(){return Object.keys(elements).find(k=>elements[k]===n);}});return n;},querySelectorAll:()=>[],exitPointerLock(){}},addEventListener:(type,fn)=>{(events[type]||=[]).push(fn);},mouse:{down:true},keys:{w:true},touch:{shoot:true},stick:{x:1,y:1},gp:{fire:true},soundMode:0,setSoundMode(v){c.soundMode=v;},rbStopVoice(){},state:'menu',mpRole:null,city,builtCity:city,scene,cityGroup:group,camera:new T.PerspectiveCamera(74,390/760,1,1500),player:{x:0,y:0,maxHp:100,hp:100},view:{},zombies:[],parts:[],heat:3,ronnie:{active:true},rbMesh:null,mission:null,banner:null,missionIdx:0,objective:'',cash:321,up:{rapid:2},console,actx:null,musicBus:null,addSign(){},tileAt:()=>2,blockedCircle:()=>false,snapCamera(){},toast(){},CAMO:['#4b5320'],MAT:{eye:new T.MeshBasicMaterial()},lam:color=>new T.MeshLambertMaterial({color}),level29MobileViewport:require('../public/game/mobile-viewport.js'),level29PrologueStory:S,level29PrologueCrowd:C,level29Navigation:{graph:nav},level29People:{nameplateScale:()=>1},level29TimeOfDay:{setHour(v){c.finalHour=v;}},level29Save:{save(){saved.push(c.level29Prologue?.snapshot);return true;}},level29Riverboat:{get active(){return boarded;},enter(){boarded=true;return true;},leave(){boarded=false;}},level29RonnieReference:{load:()=>Promise.resolve(new T.Group()),install(T,actor,template){actor.userData.referenceModel=template;return true;}},startGame(){c.state='play';c.player={x:0,y:0,maxHp:100,hp:100};c.spawnZombieAt(0,0);c.placeMissionStart();},placeMissionStart(){c.mission={info:{i:0,title:'Original campaign'},phase:'start'};},extraBlips:()=>[],missionTarget(){return c.mission?.start||null;},updateMission(){c.originalMissionTicks=(c.originalMissionTicks||0)+1;},beginMission(){},serviceVenue(){},killPlayer(){c.originalDeath=true;},fireWeapon(){c.fired=true;},spawnZombieAt(x,y){spawnCalls++;const z={x,y,alive:true};c.zombies.push(z);return z;},ambientSpawn(){c.spawnZombieAt(1,1);},render(){c.worldDraws=(c.worldDraws||0)+1;},syncViewModel(){},vmScene:new T.Scene(),syncRonnie(){c.originalRonnie=true;},zombieGoal:(z,x,y)=>({x,y}),update(){c.updateMission();c.ambientSpawn();},buildCity(){},travelTo(){handoffs++;c.zombies=[{alive:true}];c.placeMissionStart();}};
 if(screenplay)c.level29ScreenplayStory=require('../public/game/screenplay-story');
 c.window=c;vm.createContext(c);const fp=fs.readFileSync('public/game/fp.js','utf8');vm.runInContext(fp.slice(fp.indexOf('let FIG = null;'),fp.indexOf('function makeBoss(')),c);vm.runInContext(fp.slice(fp.indexOf('function poseFigure('),fp.indexOf('// ---------- Cars ----------')),c);c.makeRonnie=()=>c.makeFigure(false);
 vm.runInContext(fs.readFileSync('public/game/prologue-director.js','utf8'),c);
 function update(count=1){for(let i=0;i<count;i++){now+=50;c.update();}}
 function moveToTarget(){const p=c.missionTarget();if(!p)return;c.player.x=p.x;c.player.y=p.y;}
 function click(text){const b=elements.prologueModal.children[0].children.find(n=>n.tagName==='BUTTON'&&n.textContent===text);assert.ok(b,'missing '+text);b.onclick();}
 return {c,elements,events,saved,update,moveToTarget,click,get spawnCalls(){return spawnCalls;},get handoffs(){return handoffs;},get boarded(){return boarded;}};
}
test('new solo games gate original missions and zombies; existing saves and multiplayer bypass safely',()=>{
 const h=harness();h.c.startGame(0);h.update();assert.equal(h.c.level29Prologue.active,true);assert.equal(h.c.zombies.length,0);assert.equal(h.spawnCalls,0);h.c.fireWeapon();assert.equal(h.c.fired,undefined);h.c.syncRonnie();assert.equal(h.c.originalRonnie,undefined);assert.equal(h.c.mission.info.type,'prologue');assert.ok(h.c.level29Prologue.population.length>100);
 h.c.startGame(0,{resume:true});assert.equal(h.c.level29Prologue.active,false);h.c.mpRole='host';h.c.startGame(0);assert.equal(h.c.level29Prologue.active,false);h.c.mpRole=null;h.c.startGame(10);assert.equal(h.c.level29Prologue.active,false);
});
test('casino boarding is a real prerequisite and story cannot advance at the landing',()=>{
 const h=harness({boat:true});h.c.startGame(0);h.update();h.moveToTarget();h.c.level29Prologue.interact();assert.equal(h.boarded,true);assert.equal(h.c.level29Prologue.snapshot.stage,0);h.moveToTarget();h.c.level29Prologue.interact();assert.equal(h.c.state,'shop');h.click('CONTINUE');assert.equal(h.c.level29Prologue.snapshot.stage,1);assert.equal(h.boarded,false);
});
test('original YouTube scenes start only on Play, pause input/audio, and restore on completion',()=>{
 const h=harness();let config,disposed=0;h.c.level29YouTubeScenes={start(options){config=options;return {dispose(){disposed++;}};}};
 h.c.startGame(0,{resume:true,prologue:{v:1,stage:14}});h.update();h.moveToTarget();h.c.level29Prologue.interact();assert.equal(h.c.state,'shop');assert.equal(h.c.soundMode,2);assert.equal(h.c.keys.w,false);assert.equal(config,undefined);h.click('PLAY SCENE');assert.equal(config.id,'dyg3Wbx4iSc');h.c.render();assert.equal(h.c.worldDraws,undefined);assert.equal(h.elements.prologueModal.querySelector('iframe'),null);config.onEnd();assert.equal(h.c.level29Prologue.snapshot.stage,15);assert.equal(h.c.state,'play');assert.equal(h.c.soundMode,0);assert.equal(disposed,1);h.c.render();assert.equal(h.c.worldDraws,1);
});
test('leaving a scene disposes playback but keeps checkpoint pending; scene failure allows retry or skip',()=>{
 const h=harness();let disposed=0;h.c.level29YouTubeScenes={start(){return {dispose(){disposed++;}};}};h.c.startGame(0,{resume:true,prologue:{v:1,stage:16}});h.update();h.moveToTarget();h.c.level29Prologue.interact();h.click('PLAY SCENE');h.click('RETURN TO GAME · WATCH LATER');assert.equal(disposed,1);assert.equal(h.c.level29Prologue.snapshot.stage,16);assert.equal(h.c.soundMode,0);h.c.level29Prologue.interact();h.c.level29YouTubeScenes.start=()=>{throw Error('Video player unavailable');};h.click('PLAY SCENE');assert.equal(h.c.level29Prologue.snapshot.stage,16);h.click('SKIP SCENE / CONTINUE STORY');assert.equal(h.c.level29Prologue.snapshot.stage,17);
});
test('supplies checkpoint equips lab outfit at dusk and mall checkpoint switches to black shirt and glasses',()=>{
 const h=harness();h.c.startGame(0,{resume:true,prologue:{v:1,stage:13}});h.update();assert.equal(h.c.level29Prologue.timeHour,18);assert.equal(h.c.level29Prologue.actors.coat.visible,true);assert.equal(h.c.level29Prologue.actors.goggles.visible,true);h.c.startGame(0,{resume:true,prologue:{v:1,stage:15}});h.update();assert.equal(h.c.level29Prologue.actors.coat.visible,false);assert.equal(h.c.level29Prologue.actors.glasses.visible,true);assert.equal(h.c.level29Prologue.actors.ahmad.userData.shirt.color.getHexString(),'111317');assert.equal(h.c.level29Prologue.actors.seated.visible,true);
});
test('outbreak chases civilians and Ronnie GLB triggers only within six feet; final film hands off once',async()=>{
 const h=harness();h.c.startGame(0,{resume:true,prologue:{v:1,stage:17}});h.update();await new Promise(r=>setImmediate(r));h.update();assert.ok(h.c.level29Prologue.actors.ronnie.userData.referenceModel);const target=h.c.level29Prologue.points.ronnie;h.c.player.x=target.x+30;h.c.player.y=target.y;h.update();assert.equal(h.c.level29Prologue.snapshot.stage,17);h.c.player.x=target.x+18;h.update();assert.equal(h.c.level29Prologue.snapshot.stage,18);assert.equal(h.c.state,'shop');h.click('SKIP SCENE / CONTINUE STORY');assert.equal(h.handoffs,1);assert.equal(h.c.level29Prologue.active,false);assert.equal(h.c.mission.info.title,'Original campaign');assert.equal(h.c.cash,321);assert.equal(h.c.up.rapid,2);assert.equal(h.c.finalHour,18);assert.equal(h.c.level29Prologue.snapshot.stage,19);
});
test('all errands, moving festival, escort, lab walk and three scenes complete in order without starting campaign early',async()=>{
 const h=harness();h.c.startGame(0);h.update();let safety=0;
 while(h.c.level29Prologue.active&&safety++<45){
  const stage=h.c.level29Prologue.snapshot.stage;
  if(stage===8){
   h.moveToTarget();assert.equal(h.c.level29Prologue.interact(),false,'cannot finish without Ahmad');
   const destination=h.c.level29Prologue.points.samGarage;
   for(let i=0;i<450;i++){const m=h.c.level29Prologue.actors.ahmad,dx=destination.x-m.position.x,dy=destination.y-m.position.z,d=Math.hypot(dx,dy);h.c.player.x=m.position.x+(d?dx/d*Math.min(70,d):0);h.c.player.y=m.position.z+(d?dy/d*Math.min(70,d):0);h.update();}
  }
  if(stage===13)h.update(250);
  if(stage===17){h.update();await new Promise(r=>setImmediate(r));h.update();}
  h.moveToTarget();
  if(!h.elements.prologueModal.hidden){h.click(h.c.level29Prologue.stage.video?'SKIP SCENE / CONTINUE STORY':'CONTINUE');}
  else{assert.equal(h.c.level29Prologue.interact(),true,'stage '+stage);if(!h.elements.prologueModal.hidden)h.click(h.c.level29Prologue.stage.video?'SKIP SCENE / CONTINUE STORY':'CONTINUE');}
  if(h.c.level29Prologue.snapshot.stage<17)assert.equal(h.c.zombies.length,0);h.update();
 }
 assert.ok(safety<45);assert.equal(h.handoffs,1);assert.equal(h.c.level29Prologue.snapshot.stage,19);assert.deepEqual([...new Set(h.saved.map(s=>s?.stage).filter(Number.isInteger))],Array.from({length:20},(_,i)=>i));
});
test('prologue death keeps collected supplies and does not start original safehouse/death timers',()=>{
 const h=harness();h.c.startGame(0,{resume:true,prologue:{v:1,stage:12}});h.update();h.c.player.hp=0;h.c.killPlayer();assert.equal(h.c.originalDeath,undefined);assert.equal(h.c.player.hp,100);assert.equal(h.c.level29Prologue.snapshot.stage,12);assert.deepEqual([...h.c.level29Prologue.inventory],['coat','goggles','kit','honey']);assert.equal(h.c.mission.info.type,'prologue');
});

test('pagehide closes video playback without advancing and restores replay access',()=>{const h=harness();let disposed=0;h.c.level29YouTubeScenes={start(){return {dispose(){disposed++;}};}};h.c.startGame(0,{resume:true,prologue:{v:1,stage:14}});h.update();h.moveToTarget();h.c.level29Prologue.interact();h.click('PLAY SCENE');for(const fn of h.events.pagehide)fn();assert.equal(disposed,1);assert.equal(h.c.state,'play');assert.equal(h.c.soundMode,0);assert.equal(h.c.level29Prologue.snapshot.stage,14);h.c.level29Prologue.interact();h.click('PLAY SCENE');assert.equal(h.c.state,'shop');});
test('three-block loop is used by actual prologue runtime, celebration persists through errands and stops at outbreak',()=>{const h=harness(),c=h.c;c.ROADS=[2,8,14,20,26,32];c.level29MardiCity=require('../public/game/mardi-gras-city.js');c.tileAt=(x,y)=>c.ROADS.some(r=>Math.floor(x/32)>=r&&Math.floor(x/32)<=r+2||Math.floor(y/32)>=r&&Math.floor(y/32)<=r+2)?1:2;c.city.buildings=[{x:160,y:160,w:80,h:80,H:30,kind:'normal'}];c.startGame(0,{resume:true,prologue:{v:1,stage:7}});h.update();assert.equal(c.level29Prologue.festivalRoute.closedLoop,true);assert.equal(c.level29Prologue.festivalRoute.blocks,3);const r=c.level29Prologue.route;assert.equal(new Set(r.map(p=>p.x+','+p.y)).size,r.length);const decor=c.scene.getObjectByName('Citywide Mardi Gras balcony banners');assert.ok(decor?.visible);assert.ok(c.level29Prologue.spectators.length<=640);c.startGame(0,{resume:true,prologue:{v:1,stage:17}});h.update();assert.equal(c.scene.getObjectByName('Citywide Mardi Gras balcony banners').visible,false);assert.equal(decor.parent?.parent,null,'old prologue root is detached from scene');});

test('Sam radio briefing removes casino return while pickups and deliveries still require proximity',()=>{
 const h=harness({boat:true});h.c.startGame(0,{resume:true,prologue:{v:1,stage:4}});h.update();h.c.player.x=1100;h.c.player.y=1100;
 assert.equal(h.c.missionTarget(),null);h.c.player.car={};assert.equal(h.c.level29Prologue.interact(),false);h.c.player.car=null;assert.equal(h.c.level29Prologue.interact(),true);assert.ok(h.elements.prologueModal.children[0].children.some(n=>n.textContent==='NEXT · '+S.STAGES[5].action));assert.equal(h.boarded,false);assert.equal(h.c.level29Prologue.snapshot.stage,4);h.click('CONTINUE');assert.equal(h.c.level29Prologue.snapshot.stage,5);
 assert.equal(h.c.level29Prologue.interact(),false);h.moveToTarget();assert.equal(h.c.level29Prologue.interact(),true);assert.equal(h.c.level29Prologue.snapshot.stage,6);
});
test('opening guidance shows chapter and supplies without replacing checkpoints or granting cash',()=>{
 const h=harness();h.c.startGame(0,{resume:true,prologue:{v:1,stage:10}});h.update();assert.match(h.c.objective,/OPENING 3\/5/);assert.match(h.c.objective,/Supplies:/);assert.match(h.c.objective,/✓ coat/);assert.match(h.c.objective,/○ honey/);assert.equal(h.c.cash,321);assert.deepEqual(JSON.parse(JSON.stringify(h.c.level29Prologue.snapshot)),{v:1,stage:10});
 h.c.state='pause';h.update(1600);assert.ok(!h.c.objective.includes(' HELP · '));h.c.state='play';h.update(1600);assert.match(h.c.objective,/HELP · The Science Kit/);
});

test('repeated Continue activation cannot skip the next saved story checkpoint',()=>{
 const h=harness();h.c.startGame(0);h.update();h.moveToTarget();h.c.level29Prologue.interact();
 const button=h.elements.prologueModal.children[0].children.find(n=>n.textContent==='CONTINUE');button.onclick();assert.equal(h.c.level29Prologue.snapshot.stage,1);button.onclick();assert.equal(h.c.level29Prologue.snapshot.stage,1);
});
test('old video callbacks cannot advance or overwrite a reopened scene',()=>{
 const h=harness(),sessions=[];h.c.level29YouTubeScenes={start(options){sessions.push(options);return {dispose(){}};}};
 h.c.startGame(0,{resume:true,prologue:{v:1,stage:14}});h.update();h.moveToTarget();h.c.level29Prologue.interact();h.click('PLAY SCENE');h.click('RETURN TO GAME · WATCH LATER');
 h.c.level29Prologue.interact();h.click('PLAY SCENE');sessions[0].onEnd();assert.equal(h.c.level29Prologue.snapshot.stage,14);assert.equal(h.c.state,'shop');sessions[0].onError('stale failure');h.c.render();assert.equal(h.c.worldDraws,undefined);sessions[1].onEnd();assert.equal(h.c.level29Prologue.snapshot.stage,15);
});
test('video disposal failure does not trap the game in a muted shop state',()=>{
 const h=harness();h.c.console={...console,warn(){}};h.c.level29YouTubeScenes={start(){return {dispose(){throw Error('detached iframe');}};}};
 h.c.startGame(0,{resume:true,prologue:{v:1,stage:14}});h.update();h.moveToTarget();h.c.level29Prologue.interact();h.click('PLAY SCENE');assert.doesNotThrow(()=>h.click('RETURN TO GAME · WATCH LATER'));assert.equal(h.c.state,'play');assert.equal(h.c.soundMode,0);assert.equal(h.c.level29Prologue.snapshot.stage,14);assert.equal(h.elements.prologueModal.hidden,true);
});

test('retry isolates the latest player from stale failure/status/completion events',()=>{
 const h=harness(),sessions=[];h.c.level29YouTubeScenes={start(o){sessions.push(o);return {dispose(){}};}};
 h.c.startGame(0,{resume:true,prologue:{v:1,stage:16}});h.update();h.moveToTarget();h.c.level29Prologue.interact();h.click('PLAY SCENE');sessions[0].onError('blocked');h.click('RETRY SCENE');
 sessions[1].onStatus('Current player ready');sessions[0].onStatus('obsolete status');sessions[0].onError('obsolete error');sessions[0].onEnd();
 const text=h.elements.prologueModal.children[0].children.filter(n=>n.tagName==='P').map(n=>n.textContent);assert.ok(text.includes('Current player ready'));assert.equal(h.c.level29Prologue.snapshot.stage,16);h.c.render();assert.equal(h.c.worldDraws,undefined);sessions[1].onEnd();assert.equal(h.c.level29Prologue.snapshot.stage,17);
});
test('synchronous startup failure leaves retry available without retaining a failed handle',()=>{
 const h=harness();let disposed=0;h.c.level29YouTubeScenes={start(o){o.onError('startup unavailable');return {dispose(){disposed++;}};}};
 h.c.startGame(0,{resume:true,prologue:{v:1,stage:14}});h.update();h.moveToTarget();h.c.level29Prologue.interact();h.click('PLAY SCENE');assert.equal(disposed,1);h.c.render();assert.equal(h.c.worldDraws,1);h.click('RETRY SCENE');assert.equal(disposed,2);h.click('SKIP SCENE / CONTINUE STORY');assert.equal(h.c.level29Prologue.snapshot.stage,15);assert.equal(h.c.soundMode,0);
});
test('buttons retained from a previous game cannot alter a new opening',()=>{
 const h=harness();h.c.startGame(0);h.update();h.moveToTarget();h.c.level29Prologue.interact();const previous=h.elements.prologueModal.children[0].children.find(n=>n.textContent==='CONTINUE');
 h.c.startGame(0);h.update();h.moveToTarget();h.c.level29Prologue.interact();previous.onclick();assert.equal(h.c.level29Prologue.snapshot.stage,0);h.click('CONTINUE');assert.equal(h.c.level29Prologue.snapshot.stage,1);
});

test('screenplay campaign keeps Ronniebaby playable, retains the moving parade and confirms all movie beats in order',()=>{
 const h=harness({screenplay:true}),c=h.c;let videos=0;c.level29YouTubeScenes={start(){videos++;throw Error('unrelated video');}};
 c.startGame(0);h.update();assert.equal(c.level29Prologue.snapshot.v,2);const originalPlayer=c.player;
 const ids=[],source=require('../public/game/screenplay-story');
 for(let i=0;i<source.STAGES.length;i++){
  h.update();assert.equal(c.level29Prologue.snapshot.stage,i);ids.push(c.level29Prologue.stage.id);
  assert.equal(c.player,originalPlayer);assert.match(c.objective,/YOU ARE RONNIEBABY/);
  if(i<17){assert.equal(c.level29Prologue.peaceful,true);assert.equal(c.zombies.length,0);}
  if(i===1){assert.ok(c.level29Prologue.route.length>4);assert.ok(c.level29Prologue.spectators.length>0);assert.equal(c.level29Prologue.actors.ahmad.visible,true);}
  if(i===16)assert.equal(c.level29Prologue.actors.seated.visible,true);
  if(i>=17){assert.ok(c.zombies.some(z=>z.storyOperation==='screenplay-first-turn'));assert.equal(c.level29Prologue.peaceful,false);assert.ok(c.zombies.length>0);assert.equal(c.level29Prologue.actors.ronnie,undefined);}
  c.player.x=-1000;c.player.y=-1000;assert.equal(c.level29Prologue.interact(),false,'remote scene '+i);
  h.moveToTarget();assert.equal(c.level29Prologue.interact(),true,'scene '+i);assert.equal(c.state,'shop');
  const old=c.level29Prologue.snapshot.stage;
  const button=h.elements.prologueModal.children[0].children.find(n=>n.textContent==='CONTINUE');assert.ok(button);button.onclick();button.onclick();assert.equal(c.level29Prologue.snapshot.stage,old+1);
 }
 assert.deepEqual(ids,source.STAGES.map(s=>s.id));assert.equal(videos,0);assert.equal(h.handoffs,1);assert.equal(c.level29Prologue.active,false);assert.equal(c.level29Prologue.snapshot.v,2);assert.equal(c.cash,321);assert.equal(c.up.rapid,2);assert.match(c.banner.small,/SURVIVAL CONTINUATION/);
});
test('screenplay Continue restores its exact versioned objective while legacy saves retain original errands/videos',()=>{
 const h=harness({screenplay:true}),c=h.c;
 for(const n of [0,4,8,13,16,17,19]){c.startGame(0,{resume:true,prologue:{v:2,stage:n}});h.update();assert.equal(c.level29Prologue.snapshot.v,2);assert.equal(c.level29Prologue.snapshot.stage,n);if(n<19)assert.equal(c.level29Prologue.stage.id,require('../public/game/screenplay-story').STAGES[n].id);}
 c.startGame(0,{resume:true,prologue:{v:1,stage:5}});h.update();assert.equal(c.level29Prologue.stage.id,'book');assert.deepEqual(JSON.parse(JSON.stringify(c.level29Prologue.snapshot)),{v:1,stage:5});
 c.startGame(0,{resume:true});assert.equal(c.level29Prologue.active,false);c.mpRole='host';c.startGame(0);assert.equal(c.level29Prologue.active,false);
});
test('screenplay death recovery retains the screenplay checkpoint without granting legacy errand supplies',()=>{
 const h=harness({screenplay:true}),c=h.c;c.startGame(0,{resume:true,prologue:{v:2,stage:12}});h.update();c.player.hp=0;c.killPlayer();assert.equal(c.player.hp,100);assert.equal(c.originalDeath,undefined);assert.deepEqual(JSON.parse(JSON.stringify(c.level29Prologue.snapshot)),{v:2,stage:12});assert.deepEqual([...c.level29Prologue.inventory],[]);assert.match(c.objective,/No Leash/);
});

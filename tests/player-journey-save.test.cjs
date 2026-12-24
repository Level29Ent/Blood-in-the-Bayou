const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Core=require('../public/game/bayou-polish-core.js');
const source=fs.readFileSync('public/game/savegame.js','utf8');
function game(storage=new Map()){
 const buttons={},messages=[],events={};let starts=0;
 const element=()=>({style:{},dataset:{},textContent:'',addEventListener(n,fn){this[n]=fn;},appendChild(){}});
 buttons.start=element();buttons.resume=element();
 const c={window:null,BayouPolishCore:Core,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},Date,JSON,Set,Infinity,
  state:'play',mpRole:null,missionIdx:0,cash:500,completed:new Set(),up:{armor:0,vital:1},arsenal:{m240:Infinity,pistol:30},curW:'pistol',packagesFound:new Set(['p1']),jumpsDone:new Set(),rampagesDone:new Set(),player:{hp:125,maxHp:125,armor:0},view:{},city:{safes:[]},mission:{phase:'start',info:{i:0,type:'clear'}},DISTRICTS:[{name:'City'}],MISSIONS_PER:30,CAMPAIGN_TOTAL:210,
  level29Prologue:{active:true,snapshot:{v:1,stage:0}},
  document:{getElementById:id=>buttons[id],querySelector:()=>element(),createElement:element},
  startGame(i,options){starts++;c.state='play';c.missionIdx=i;c.startOptions=options;c.player={maxHp:100,hp:100,armor:0};c.level29Prologue={active:options?.prologue?.stage<19,snapshot:options?.prologue};},
  placeMissionStart(){},serviceVenue(){},nearStation:()=>null,killPlayer(){},beginMission(){},updateMission(){},toast:s=>messages.push(s),snapCamera(){},hasW:()=>true,setTimeout(){},clearSpawn(){},zombies:[],dist:Math.hypot,
  level29Boot:{enter:()=>true}};
 c.window=c;vm.createContext(c);
 vm.runInContext(source.slice(0,source.indexOf('// Save code:'))+'refresh();})();',c);
 return {c,buttons,storage,messages,get starts(){return starts;}};
}
test('new game checkpoints survive browser reload and real Continue restores story, cash and equipment',()=>{
 for(const stage of [0,8,14,16,19]){
  const first=game();first.c.level29Prologue.snapshot={v:1,stage};first.c.level29Prologue.active=stage<19;
  assert.equal(first.c.level29Save.save(),true);
  const second=game(first.storage);second.c.cash=0;second.c.state='menu';second.buttons.resume.onclick();
  assert.equal(second.starts,1);assert.equal(second.c.startOptions.resume,true);assert.equal(second.c.startOptions.prologue.stage,stage);
  assert.equal(second.c.cash,500);assert.equal(second.c.arsenal.m240,Infinity);assert.equal(second.c.arsenal.pistol,30);assert.equal(second.c.player.maxHp,125);assert.deepEqual([...second.c.packagesFound],['p1']);
  assert.equal(JSON.parse(first.storage.get(Core.KEY)).prologue.stage,stage);
 }
});
test('mission-stage save restores kill progress without duplicate completion or cash payout',()=>{
 const first=game();first.c.level29Prologue={active:false,snapshot:{v:1,stage:19}};first.c.level29Save.partial({idx:0,kind:'clear',kills:3});
 const second=game(first.storage);second.buttons.resume.onclick();second.c.mission={info:{i:0,type:'clear'},phase:'active',kills:0,need:8};second.c.beginMission();
 assert.equal(second.c.mission.kills,3);assert.equal(second.c.cash,500);assert.equal(second.c.completed.size,0);
});
test('unavailable storage fails explicitly and corrupt checkpoints never start a replacement game',()=>{
 const h=game();h.c.localStorage.setItem=()=>{throw Error('quota');};assert.equal(h.c.level29Save.save(),false);assert.match(h.messages.at(-1),/CANNOT BE SAVED/);
 const bad=game(new Map([[Core.KEY,'{"v":2,"cash":-1,"missionIdx":0}']]));bad.buttons.resume.onclick();assert.equal(bad.starts,0);
});

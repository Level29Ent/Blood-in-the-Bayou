const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),M=require('../public/game/screenplay-story'),S=require('../public/game/prologue-story');
test('screenplay order covers the supplied script and labels parade bridge and post-script continuation',()=>{
 assert.deepEqual(M.STAGES.map(s=>s.id),['bayouReport','paradeWitnesses','expulsion','briCall','dormCrisis','election','arthur','surveillance','recruitment','address','garageArrival','fear','failsafe','experiment','powder','sandwich','firstTurn','ronnieEscape','survivalContinuation']);
 assert.equal(M.STAGES[1].adaptation,true);assert.equal(M.STAGES[16].pages,'20');assert.ok(M.STAGES.slice(17).every(s=>s.continuation));
 assert.ok(M.STAGES.every(s=>s.line&&s.action&&s.site));assert.ok(!M.STAGES.some(s=>s.video));assert.match(M.STAGES[15].line,/Sam.*secretly contaminates/);assert.match(M.STAGES[16].line,/screenplay ends here/);
});
test('version two progresses only confirmed scenes and leaves legacy version one snapshots intact',()=>{
 let s=S.fresh(2);for(let n=0;n<19;n++){assert.equal(S.stage(s).id,M.STAGES[n].id);assert.equal(S.step(s,'videoDone'),s);assert.equal(S.step(s,'unrelated'),s);assert.deepEqual(S.restore(s),s);assert.deepEqual(S.inventory(s),[]);assert.equal(S.peaceful(s),n<17);const g=S.guidance(s);assert.ok(g.source);s=S.step(s,'interact');}
 assert.equal(s.v,2);assert.equal(s.stage,19);assert.equal(S.active(s),false);assert.equal(S.guidance(s),null);
 assert.equal(S.stage({v:1,stage:5}).id,'book');assert.deepEqual(S.restore({v:1,stage:14}),{v:1,stage:14});assert.equal(S.restore({v:3,stage:0}),null);
});
test('screenplay remains walk-up Ronniebaby investigation rather than remote progress or lab crafting',()=>{
 for(let stage=0;stage<19;stage++){const s={v:2,stage};assert.equal(S.canInteract(s,{x:0,y:0},{x:300,y:0}),false);assert.equal(S.canInteract(s,{x:0,y:0},{x:0,y:0}),true);assert.equal(S.canInteract(s,{x:0,y:0,car:{}},{x:0,y:0}),false);}
 const h=fs.readFileSync('public/game/index.html','utf8');assert.ok(h.indexOf('src="screenplay-story.js')<h.indexOf('src="prologue-story.js'));
});
test('title Continue identifies screenplay versus legacy checkpoints without mislabeling completed openings',()=>{
 const vm=require('node:vm'),text=fs.readFileSync('public/game/savegame.js','utf8'),a=text.indexOf('function refresh(){'),b=text.indexOf('cont.onclick=',a);
 for(const [v,stage,label]of [[2,4,'SCREENPLAY CHECKPOINT 5'],[1,4,'PROLOGUE CHECKPOINT 5'],[2,19,'MISSION 1']]){
  const c={cont:{style:{}},read:()=>({prologue:{v,stage},cash:123,missionIdx:0}),DISTRICTS:[{name:'BAYOU'}],MISSIONS_PER:5,CAMPAIGN_TOTAL:30,old:null};vm.createContext(c);vm.runInContext(text.slice(a,b),c);c.refresh();assert.ok(c.cont.textContent.includes(label));
 }
});
test('browser stage data selects the same screenplay sequence as Node, not the legacy errand table',()=>{
 const vm=require('node:vm'),c={window:{}};vm.createContext(c);for(const f of ['screenplay-story','prologue-story'])vm.runInContext(fs.readFileSync('public/game/'+f+'.js','utf8'),c);
 const api=c.window.level29PrologueStory;assert.equal(api.stage(api.fresh(2)).id,'bayouReport');assert.equal(api.stage({v:1,stage:0}).id,'sam');assert.equal(api.guidance({v:2,stage:16}).source,'Screenplay pages 20');
});

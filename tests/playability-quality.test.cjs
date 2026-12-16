const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('three');
const H=require('../public/game/hud-state'),A=require('../public/game/animated-player'),U=require('../public/game/interaction-tutorial');
test('one HUD policy suppresses gameplay overlays during hidden/map/modal/ad/death and allows opening gameplay',()=>{
 const base={state:'play',player:{dead:false}};assert.equal(H.playable(base),true);
 for(const key of ['hidden','map','modal','ad'])assert.equal(H.playable({...base,[key]:true}),false,key);
 for(const state of ['pause','shop','menu','dead'])assert.equal(H.playable({...base,state}),false,state);
 assert.equal(H.playable({...base,player:{dead:true}}),false);assert.equal(H.playable({state:'play'}),false);
});
test('authored idle animation is retained instead of replaced with a frozen walk',()=>{
 const root=new T.Group();const mesh=new T.Mesh(new T.BoxGeometry(1,2,1),new T.MeshBasicMaterial());mesh.position.y=1;root.add(mesh);
 const track=new T.VectorKeyframeTrack('.position',[0,1],[0,0,0,0,.1,0]);
 const idle=new T.AnimationClip('idle',1,[track]),walk=new T.AnimationClip('walk',1,[track.clone()]);
 const a=new A.AnimatedPlayer(T,{scene:root,animations:[idle,walk]});assert.equal(a.actions.idle.getClip().tracks[0].values[4],Math.fround(.1));a.dispose();
});
test('walking playback follows speed within bounds, not render FPS, while idle rate stays neutral',()=>{
 assert.equal(A.animationRate({vx:2.3},{sprint:false}),1);assert.equal(A.animationRate({vx:3.3},{sprint:true}),1);
 assert.equal(A.animationRate({vx:100},{}),1.5);assert.equal(A.animationRate({vx:.3},{}),.65);assert.equal(A.animationRate({},{}),1);
});
test('procedural idle is bounded and resets on locomotion without moving foot pivots',()=>{
 const s=fs.readFileSync('public/game/character-acting.js','utf8');
 const actor=new T.Group(),body=new T.Group(),torso=new T.Mesh(new T.SphereGeometry(),new T.MeshBasicMaterial()),head=torso.clone(),face=new T.Group();actor.add(body);body.add(torso,head,face);actor.userData={body,torso,head,face};
 const c={window:{},poseFigure(){},snd(){},frame:50};vm.createContext(c);vm.runInContext(s,c);
 const p=actor.position.clone();for(let i=0;i<500;i++){c.frame=i;c.poseFigure(actor,0,0,0,0,'stand');assert.ok(torso.scale.y>=.992&&torso.scale.y<=1.008);assert.ok(Math.abs(head.rotation.z)<=.018);}
 assert.ok(actor.position.equals(p));assert.equal(body.position.y,0);c.poseFigure(actor,0,0,0,0,'walk');assert.equal(torso.scale.y,1);assert.equal(head.rotation.z,0);
});
test('opening offers one story objective first; optional tutorial remains available afterward',()=>{
 const base={dismissed:false,shown:false,state:'play'};assert.equal(U.offerWelcome({...base,story:true}),false);assert.equal(U.offerWelcome({...base,modal:true}),false);assert.equal(U.offerWelcome(base),true);assert.equal(U.offerWelcome({...base,dismissed:true}),false);assert.equal(U.offerWelcome({...base,shown:true}),false);
});
test('measured reports retain bounded context history and ignore ad/pause gaps without leaking account data',()=>{
 let now=0;const c={window:null,document:{hidden:false},URLSearchParams,location:{search:''},performance:{now:()=>now},renderer:{info:{memory:{},render:{}},getPixelRatio:()=>1},state:'play',player:{x:0,y:0,vx:0},render(){now+=2;},level29Graphics:{quality:'low'},level29SessionRecovery:{record(){}}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/performance-audit.js','utf8'),c);
 for(let i=0;i<40;i++){now+=10001;c.render();now+=17;c.render();}let report=c.level29PerformanceAudit.report();assert.equal(report.samples.length,30);assert.match(report.samples[0].activity,/standing \/ outdoors/);
 c.level29Streamed={active:true};c.render();now+=17;c.render();now+=9990;c.render();assert.match(c.level29PerformanceAudit.latest.activity,/interior/);
 const before=c.level29PerformanceAudit.report().samples.length;c.bayouAdActive=true;now+=100000;c.render();c.bayouAdActive=false;c.render();assert.equal(c.level29PerformanceAudit.report().samples.length,before);
 report.samples.length=0;assert.equal(c.level29PerformanceAudit.report().samples.length,30);assert.ok(!JSON.stringify(report).includes('token'));
});
test('on-demand building audit detects actual full/LOD/fallback/procedural conflicts without mutating the scene',()=>{
 const scene=new T.Scene(),city={world:true,venues:[],neighborhood:{homes:[]}},c={window:null,THREE:T,BayouAssets:{GLTFLoader:class{}},city,scene,cityGroup:scene,vmScene:new T.Scene(),player:{x:-500,y:-500},genCity:()=>city,buildingBox:()=>new T.Group(),buildCity(){},makeCarMesh:()=>new T.Group(),syncViewModel(){},blockedCircle:()=>false,update(){},addEventListener(){}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/imported-assets.js','utf8'),c);
 const lot={x:0,y:0,w:50,h:50},g=c.level29ImportedAssets.placeholder('apartment',{w:50,h:80,d:50},{lot,enterableRect:lot});scene.add(g);const e=c.level29ImportedAssets.entries[0];e.asset=new T.Group();e.lod=new T.Group();g.add(e.asset,e.lod);const wall=new T.Group();scene.add(wall);c.level29ImportedAssets.protectLot(wall,lot);
 const issues=c.level29ImportedAssets.audit();assert.deepEqual(Array.from(issues,i=>i.type),['both-detail-levels','fallback-overlap','procedural-overlap']);assert.equal(wall.visible,true);e.asset.visible=e.lod.visible=false;assert.equal(c.level29ImportedAssets.audit().length,0);
});
test('every imported placement has a local optimized model and every building has a LOD',()=>{
 const {PLACEMENTS}=require('../public/game/imported-assets');const props=new Set(['wreck','pickup','rifle','tank','king','armor','table','box-truck','road-segment']);
 for(const id of Object.keys(PLACEMENTS)){assert.ok(fs.existsSync('public/game/models/optimized/'+id+'.glb'),id);if(!props.has(id))assert.ok(fs.existsSync('public/game/models/optimized/'+id+'-lod.glb'),id+' LOD');}
});

test('HUD policy is used by the real navigation and prompt owners and precedes their scripts',()=>{
 const html=fs.readFileSync('public/game/index.html','utf8');
 for(const f of ['nola-navigation-audio','hud-prompts']){assert.ok(fs.readFileSync('public/game/'+f+'.js','utf8').includes('level29HudState.playable'));assert.ok(html.indexOf('src="hud-state.js')<html.indexOf('src="'+f+'.js'));}
});
test('tutorial moves between original desktop parent and mobile prompt flow after input-mode changes',()=>{
 const nodes={},listeners={};function node(){return {children:[],style:{},hidden:false,setAttribute(){},addEventListener(){},appendChild(child){if(child.parentElement)child.parentElement.children=child.parentElement.children.filter(n=>n!==child);child.parentElement=this;this.children.push(child);}};}
 const body=node(),tutorial=node();body.appendChild(tutorial);nodes.interactionTutorial=tutorial;
 const media={matches:false,addEventListener(type,fn){listeners[type]=fn;}};
 const c={window:null,document:{createElement:node,getElementById:id=>nodes[id],body:{appendChild(n){nodes[n.id]=n;body.appendChild(n);}}},matchMedia:()=>media,render(){},state:'play',player:{},showMap:false};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/hud-prompts.js','utf8'),c);
 assert.equal(tutorial.parentElement,body);media.matches=true;listeners.change();assert.equal(tutorial.parentElement,nodes.hudPromptStack);media.matches=false;listeners.change();assert.equal(tutorial.parentElement,body);
});
test('performance report downloads locally and releases temporary resources',()=>{
 let click=0,removed=0,revoked=0;const c={window:null,document:{body:{appendChild(){}},createElement:()=>({click(){click++;},remove(){removed++;}})},URLSearchParams,URL:{createObjectURL:()=> 'blob:local-report',revokeObjectURL(){revoked++;}},Blob,setTimeout(fn){fn();},location:{search:''},render(){},performance:{now:()=>1}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/performance-audit.js','utf8'),c);c.level29PerformanceAudit.download();assert.equal(click,1);assert.equal(removed,1);assert.equal(revoked,1);
});

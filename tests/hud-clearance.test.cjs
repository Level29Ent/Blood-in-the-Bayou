const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function navigation(){
 const elements=[],properties={};
 const ctx={drawImage(){},clearRect(){},fillRect(){},beginPath(){},arc(){},fill(){},fillText(){},moveTo(){},lineTo(){},stroke(){}};
 const c={window:null,document:{addEventListener(){},createElement:()=>({style:{},setAttribute(){},addEventListener(){},getContext:()=>ctx}),body:{appendChild(n){elements.push(n);}},documentElement:{style:{setProperty(k,v){properties[k]=v;}}}},performance:{now:()=>0},addEventListener(){},render(){},update(){},updateMusic(){},player:{x:48,y:48,dead:false},state:'play',city:{width:4,height:4,get:()=>1},missionTarget:()=>null,level29Nola:{sites:[],waypoint:null},level29UX:{trackers:true,minimal:false},level29NolaActivityCore:{route:()=>null},survivors:[]};
 c.window=c;vm.createContext(c);
 vm.runInContext(fs.readFileSync('public/game/nola-navigation-audio.js','utf8'),c);
 return {c,map:elements[0],properties};
}
test('navigation map stays visible without secondary trackers and honors minimal/dialog state below mission text',()=>{
 const {c,map,properties}=navigation();
 assert.ok(map.style.cssText.includes('var(--hud-mission-bottom,128px) + 12px'));
 c.level29UX.trackers=false;c.level29Prologue={active:true};
 c.render();assert.equal(map.style.display,'block');assert.equal(c.level29NolaNavigation.ownsMap,true);assert.equal(properties['--hud-navigation-height'],'var(--hud-map-space,159px)');
 for(const mode of ['minimal','pause','dead','pit']){
  c.level29UX={trackers:mode!=='trackers',minimal:mode==='minimal'};
  c.state=mode==='pause'?'pause':'play';c.player.dead=mode==='dead';c.level29Prologue={active:mode==='prologue'};c.level29NolaActivities={match:mode==='pit'?{}:null};
  c.render();assert.equal(map.style.display,'none',mode);assert.equal(c.level29NolaNavigation.ownsMap,false,mode);assert.equal(properties['--hud-navigation-height'],'0px',mode);
 }
});

test('legacy minimap yields only when the live navigation map owns the slot',()=>{
 const s=fs.readFileSync('public/game/game.js','utf8');
 const statement=s.slice(s.indexOf('if(trackers&&!minimal'),s.indexOf('if(trackers&&!minimal')+s.slice(s.indexOf('if(trackers&&!minimal')).indexOf(';')+1);
 let draws=0;const c={trackers:true,minimal:false,small:false,window:{level29NolaNavigation:{ownsMap:true}},drawMinimap(){draws++;}};vm.createContext(c);
 vm.runInContext(statement,c);assert.equal(draws,0);
 c.window.level29NolaNavigation.ownsMap=false;vm.runInContext(statement,c);assert.equal(draws,1);
 delete c.window.level29NolaNavigation;vm.runInContext(statement,c);assert.equal(draws,2);
 c.minimal=true;vm.runInContext(statement,c);assert.equal(draws,2);
});

test('keyboard/mouse gameplay hides the joystick while touch play retains it and menus release held input',()=>{
 const s=fs.readFileSync('public/game/joy.js','utf8');
 for(const coarse of [false,true]){
  let released=0,updates=0;
  const c={coarse,state:'play',player:{dead:false},showMap:false,pollPad(){},padActive:false,joyEl:{style:{}},zone:{classList:{toggle(){}}},releaseStick(){released++;},runHeld:false,document:{getElementById:()=>null},gp:{},joyPtr:null,stick:{},update(){updates++;}};
  vm.createContext(c);vm.runInContext(s.slice(s.indexOf('const _updJoy = update;')),c);
  c.update();assert.equal(c.joyEl.style.display,coarse?'block':'none');
  c.state='pause';c.update();assert.equal(c.joyEl.style.display,'none');assert.equal(released,1);assert.equal(updates,2);
 }
});

test('secondary actions reserve map height and short landscape mission text has a readable floor',()=>{
 const hud=fs.readFileSync('public/game/hud-layout.js','utf8'),mobile=fs.readFileSync('public/game/mobile-layout-fix.js','utf8');
 for(const s of [hud,mobile])assert.ok(s.includes('var(--hud-navigation-height,0px)'));
 const layout=require('../public/game/mobile-viewport').hudLayout(844,390);
 assert.ok(layout.missionFont>=12);assert.ok(layout.lineHeight>=16);
});


test('HUD map tap and keyboard activation open the interactive map without firing or leaking touch look',()=>{
 const {c,map}=navigation();let opened=0,released=0,stopped=0,prevented=0;
 c.level29Nola.openMap=()=>opened++;c.mouse={down:true};c.releaseTouchGesture=()=>released++;
 c.level29Bindings={release(){released++;}};
 const event={stopPropagation(){stopped++;},preventDefault(){prevented++;},key:'Enter'};
 map.onclick(event);assert.equal(opened,1);assert.equal(c.mouse.down,false);assert.equal(released,2);
 map.onkeydown(event);event.key=' ';map.onkeydown(event);assert.equal(opened,3);assert.equal(prevented,2);assert.equal(stopped,3);
 c.state='pause';map.onclick(event);assert.equal(opened,3);
});
test('HUD map hides for full map, app dialogs, ads, death and shops and releases reserved HUD space',()=>{
 for(const mode of ['showMap','modal','ad','dead','shop']){
  const {c,map,properties}=navigation();c.render();assert.equal(map.style.display,'block');
  if(mode==='showMap')c.showMap=true;
  if(mode==='modal')c.level29UX.modalOpen=true;
  if(mode==='ad')c.bayouAdActive=true;
  if(mode==='dead')c.player.dead=true;
  if(mode==='shop')c.state='shop';
  c.render();assert.equal(map.style.display,'none',mode);assert.equal(properties['--hud-navigation-height'],'0px',mode);
 }
});
test('left map clears landscape missions, notches, joystick and touch buttons',()=>{
 const css=fs.readFileSync('public/game/mobile-hud.css','utf8'),html=fs.readFileSync('public/game/index.html','utf8');
 assert.ok(html.indexOf('mobile-hud.css')>html.indexOf('hud-prompts.css'));
 assert.ok(css.includes('--hud-map-space: 0px'));assert.ok(!css.includes('50% - 44px'));
 assert.ok(css.includes('left: max(10px, env(safe-area-inset-left)) !important'));
 assert.ok(css.includes('var(--hud-mission-bottom, 128px) + 128px'));
 assert.ok(css.includes('calc(100vw - 400px)'));assert.ok(css.includes('body:has(#interactionTutorial:not([hidden])) #contextTip'));
 const {hudLayout}=require('../public/game/mobile-viewport');
 for(const [w,h]of [[568,320],[667,375],[844,390],[932,430],[1024,480]])for(const inset of [0,44,59]){
  const map={left:Math.max(10,inset),right:Math.max(10,inset)+88,top:12,bottom:100},layout=hudLayout(w,h,inset);
  assert.ok(layout.missionLeft>=map.right+16);
  assert.ok(layout.missionLeft+layout.missionWidth<w-18-layout.statusWidth);
  assert.ok(map.bottom<h-132,'map above landscape joystick');
  assert.ok(map.bottom+8+44<h-132,'menu below map clears joystick');
  assert.ok(map.right<w-190,'map left of action grid');
 }
});
test('mobile action menu closes and resumes before opening the interactive city map',()=>{
 const nodes=[];function node(){const n={children:[],style:{},hidden:false,setAttribute(){},addEventListener(){},appendChild(child){this.children.push(child);},replaceChildren(){this.children=[];},querySelectorAll:()=>[]};nodes.push(n);return n;}
 let opened=0;const c={window:null,document:{createElement:node,head:node(),body:node(),querySelector:()=>null,getElementById:()=>null,exitPointerLock(){}},MutationObserver:class{observe(){}},matchMedia:()=>({matches:true}),addEventListener(){},update(){},state:'play',mouse:{down:true},keys:{w:true},mpRole:null,showMap:false,level29Nola:{openMap(){assert.equal(c.state,'play');opened++;c.state='shop';}}};
 c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/mobile-layout-fix.js','utf8'),c);
 c.level29MobileLayout.open();assert.equal(c.state,'pause');
 nodes.find(n=>n.textContent==='MAP').onclick({stopPropagation(){}});
 assert.equal(opened,1);assert.equal(c.state,'shop');assert.equal(c.showMap,false);assert.equal(c.mouse.down,false);assert.equal(c.keys.w,false);
});

test('mobile menu switches on-foot view both ways using the saved camera preference',()=>{
 const nodes=[];function node(){const n={children:[],style:{},hidden:false,setAttribute(){},addEventListener(){},appendChild(child){this.children.push(child);},replaceChildren(){this.children=[];},querySelectorAll:()=>[]};nodes.push(n);return n;}
 const c={window:null,document:{createElement:node,head:node(),body:node(),querySelector:()=>null,getElementById:()=>null,exitPointerLock(){}},MutationObserver:class{observe(){}},matchMedia:()=>({matches:true}),addEventListener(){},update(){},state:'play',mouse:{down:true},keys:{w:true},mpRole:null};
 c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/mobile-layout-fix.js','utf8'),c);
 // Camera loads after the mobile layout module: discover it when the menu opens.
 let toggles=0;c.level29ThirdPerson={enabled:false,toggle(){assert.equal(c.state,'play');this.enabled=!this.enabled;toggles++;}};
 const section=nodes.find(n=>n.children.some(child=>child.id==='mobileActionsPanel')).children.find(n=>n.id==='mobileActionsPanel').children[0];
 for(const target of ['THIRD','FIRST']){
  c.level29MobileLayout.open();assert.equal(c.state,'pause');
  const buttons=section.children.filter(n=>n.textContent?.startsWith('ON-FOOT VIEW'));
  assert.equal(buttons.length,1);assert.equal(buttons[0].textContent,'ON-FOOT VIEW · SWITCH TO '+target+' PERSON');
  buttons[0].onclick({stopPropagation(){}});assert.equal(c.state,'play');assert.equal(c.level29ThirdPerson.enabled,target==='THIRD');
  assert.equal(c.mouse.down,false);assert.equal(c.keys.w,false);
 }
 assert.equal(toggles,2);
 // Multiplayer menus do not pause or change their state when switching.
 c.mpRole='host';c.level29MobileLayout.open();assert.equal(c.state,'play');
 section.children.find(n=>n.textContent?.startsWith('ON-FOOT VIEW')).onclick({stopPropagation(){}});
 assert.equal(c.state,'play');assert.equal(c.level29ThirdPerson.enabled,true);
 c.level29ThirdPerson=null;c.level29MobileLayout.open();
 assert.equal(section.children.some(n=>n.textContent?.startsWith('ON-FOOT VIEW')),false);
});

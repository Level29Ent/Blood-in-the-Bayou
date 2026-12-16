const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {describe,names}=require('../public/game/graphics-status.js'),{sampler}=require('../public/game/performance-audit.js');
test('performance label keeps the low save key and distinguishes automatic reduction from device limits',()=>{
 assert.equal(names.low,'Performance');assert.match(describe({quality:'low',preferred:'high',adaptive:true},{fps:30},.5),/Performance · AUTOMATIC REDUCTION · SAVED: Cinematic High · TARGET 30 FPS · RESOLUTION 50%/);
 assert.match(describe({quality:'low',preferred:'high',adaptive:false}),/DEVICE \/ STARTUP LIMIT/);assert.ok(!describe({quality:'low',preferred:'low'}).includes('REDUCTION'));
});
test('frame audit exposes p95 and slow frames without confusing intentional 30fps with stalls',()=>{
 const s=sampler();for(let i=0;i<95;i++)s.add(1000/30,3,1000/30);for(let i=0;i<5;i++)s.add(100,20,1000/30);
 const r=s.take();assert.equal(r.p95FrameMs,34);assert.equal(r.slowFrames,5);assert.equal(r.worstFrameMs,100);assert.equal(s.take().p95FrameMs,0);
});
test('both settings surfaces offer named presets, quality status and performance overlay',()=>{
 for(const f of ['foundation-menu','player-experience']){const s=fs.readFileSync('public/game/'+f+'.js','utf8');assert.match(s,/level29GraphicsStatus/);assert.match(s,/SHOW \/ HIDE PERFORMANCE STATS/);assert.match(s,/setQuality/);}
 const h=fs.readFileSync('public/game/index.html','utf8');assert.ok(h.indexOf('src="graphics-status.js')<h.indexOf('src="foundation-menu.js'));
});
test('real title settings select Performance, show automatic fallback and toggle measured stats',()=>{
 const vm=require('node:vm'),nodes={};
 function node(){return {children:[],attrs:{},hidden:false,textContent:'',style:{},classList:{toggle(){},remove(){}},appendChild(n){n.parentElement=this;this.children.push(n);return n;},setAttribute(k,v){this.attrs[k]=v;},addEventListener(){}};}
 const menu=node(),copy=node(),row=node(),keys=node();menu.querySelector=s=>s==='.copy'?copy:s==='.row'?row:keys;nodes.menu=menu;
 const c={window:null,document:{getElementById:id=>nodes[id]||null,createElement(){const n=node();Object.defineProperty(n,'id',{set(v){nodes[v]=n;}});return n;},body:node()},THREE:{DefaultLoadingManager:{itemStart(){},itemEnd(){},itemError(){}}},localStorage:{getItem:()=>null,setItem(){}},update(){},state:'menu',renderer:null,
 level29GraphicsStatus:{names,describe},level29Graphics:{quality:'high',preferred:'high',setQuality(q){this.quality=this.preferred=q;this.adaptive=false;}},level29RuntimePolicy:{budget:{fps:30}},level29PerformanceAudit:{visible:false,setVisible(v){this.visible=v;}}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/foundation-menu.js','utf8'),c);
 nodes['main-tab-3'].onclick();const settings=nodes['main-view-3'];settings.children.find(n=>n.textContent==='Performance').onclick();assert.equal(c.level29Graphics.preferred,'low');
 c.level29Graphics.preferred='high';c.level29Graphics.quality='low';c.level29Graphics.adaptive=true;c.update();assert.ok(settings.children.some(n=>n.attrs.role==='status'&&n.textContent.includes('AUTOMATIC REDUCTION')));assert.equal(settings.children.find(n=>n.textContent==='Performance').attrs['aria-pressed'],'true');assert.equal(settings.children.find(n=>n.textContent==='Cinematic High').attrs['aria-pressed'],'false');
 settings.children.find(n=>n.textContent==='SHOW / HIDE PERFORMANCE STATS').onclick();assert.equal(c.level29PerformanceAudit.visible,true);
});

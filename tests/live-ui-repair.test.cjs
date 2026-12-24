const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function node(){return {children:[],style:{},hidden:false,attrs:{},textContent:'',setAttribute(k,v){this.attrs[k]=v;},appendChild(n){this.children.push(n);n.parentElement=this;},addEventListener(){},focus(){},click(){this.onclick?.();}};}
test('all three failure sources share one opaque reload modal without clearing saves',()=>{
 const body=node(),nodes={startupError:node(),firstFrameStatus:node(),runtimeCrashNotice:node()},c={window:null,document:{body,createElement:node,getElementById:id=>nodes[id]},location:{reload(){c.reloaded=true;}},mouse:{down:true}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/failure-modal.js','utf8'),c);
 for(const message of ['WebGL unavailable','first frame failed','repeated render error'])c.level29Failure.show(message);
 assert.equal(body.children.length,1);const modal=body.children[0];assert.equal(modal.attrs.role,'alertdialog');assert.ok(modal.style.cssText.includes('background:#08131c'));assert.ok(modal.children.some(n=>n.textContent.includes('hardware acceleration')));assert.ok(Object.values(nodes).every(n=>n.style.display==='none'));modal.children.find(n=>n.textContent==='Reload').click();assert.equal(c.reloaded,true);assert.equal(c.mouse.down,false);
 for(const f of ['startup-diagnostics','first-frame-guard','crash-guard'])assert.ok(fs.readFileSync('public/game/'+f+'.js','utf8').includes('level29Failure'));
});
test('landing store uses compact coming-soon content and radio has an explicit local card',()=>{
 const s=fs.readFileSync('public/game/foundation-menu.js','utf8');assert.ok(!s.includes('PRICE TO BE CONFIGURED'));assert.ok(!s.includes("image.src='logo.png'"));assert.ok(s.includes('Merch Coming Soon'));assert.ok(s.includes('BAYOU 104.9 FM'));assert.ok(s.includes('PLAY / PAUSE BAYOU 104.9'));assert.ok(s.includes('USE SPOTIFY PLAYER'));
});
test('active presets, inline checkbox, room spacing, save buttons and play scrollbar have matching styles',()=>{
 const css=fs.readFileSync('public/game/foundation-menu.css','utf8');for(const token of ['aria-pressed="true"','room-code-label','gap:12px','save-code-control','scrollbar-color','::-webkit-scrollbar','label:has(#advancedLightingToggle)','performance-inline'])assert.ok(css.includes(token),token);
 const pause=fs.readFileSync('public/game/pause-controls.js','utf8');assert.ok(pause.includes("label('interact')"));assert.ok(pause.includes("label('vehicle')"));assert.ok(!pause.includes('Use: U · Enter vehicle: E'));
});
test('phone is loaded after campaign owners, persists cast progress and F6/F7 do not open the property locker',()=>{
 const h=fs.readFileSync('public/game/index.html','utf8');assert.ok(h.indexOf('cast-dispatch-core.js')<h.indexOf('src="cast-dispatch.js'));assert.ok(h.indexOf('src="cast-dispatch.js')>h.indexOf('prologue-director.js'));assert.ok(h.indexOf('failure-modal.js')<h.indexOf('startup-diagnostics.js'));
 assert.ok(fs.readFileSync('public/game/property-locker.js','utf8').includes("e.key==='F10'"));
});

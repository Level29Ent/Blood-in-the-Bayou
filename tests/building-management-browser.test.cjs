const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('public/game/building-management.js','utf8');
test('stale launcher loading retired construction causes no browser side effects or save changes',()=>{
 const saved=JSON.stringify({v:2,cities:{world:{list:[{uid:'old-shack',bp:'shack',x:100,y:100}]}}});
 const storage=new Map([['level29.buildings.v2',saved]]);
 const fail=()=>assert.fail('Retired construction must not touch browser, storage, network or input');
 const hooks={buildCity(){},update(){},drawHUD(){},renderGround(){},extraBlips(){}};
 const c={window:{},...hooks,document:new Proxy({},{get:fail}),localStorage:{getItem:key=>{fail();return storage.get(key);},setItem:(key,value)=>{fail();storage.set(key,value);},removeItem:key=>{fail();storage.delete(key);}},fetch:fail,addEventListener:fail,cash:1500};
 vm.createContext(c);vm.runInContext(src,c);
 assert.equal(c.window.level29Buildings,undefined);assert.equal(c.cash,1500);
 for(const [name,fn]of Object.entries(hooks))assert.equal(c[name],fn,name);
 assert.equal(storage.get('level29.buildings.v2'),saved);
});
test('playable launcher and hub controls do not load or advertise construction',()=>{
 const html=fs.readFileSync('public/game/index.html','utf8');
 assert.ok(!html.includes('building-management.js'));assert.ok(!/Y: construction|X: place preview|grid snapping/i.test(html));
 assert.ok(html.includes('T: cheat console.'));
 for(const file of ['gta','player-experience'])assert.ok(!fs.readFileSync('public/game/'+file+'.js','utf8').includes('level29Buildings'));
});

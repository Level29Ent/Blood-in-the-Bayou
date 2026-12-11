const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const {pixelRatio}=require('../public/game/mobile-budget.js');
test('desktop displays cap GPU pixels instead of forcing full Retina/window resolution',()=>{
 for(const [w,h] of [[1280,800],[1920,1080],[2560,1440],[3840,2160]]){
  const r=pixelRatio(w,h,2,false);assert.ok(r<=1);assert.ok(w*h*r*r<=1500001);assert.equal(r,pixelRatio(h,w,2,false));
 }
});
function setup(){
 let time=0,ratio=1,renders=0;const changes=[];
 const c={window:{level29MobileBudget:{mobile:false,pixelRatio:()=>1}},document:{hidden:false,documentElement:{style:{}},head:{appendChild(){}},createElement:()=>({}),addEventListener(){}},navigator:{maxTouchPoints:0},matchMedia:()=>({matches:false}),addEventListener(){},turnView(){},cv:{},performance:{now:()=>time},innerWidth:1920,innerHeight:1080,devicePixelRatio:2,mpRole:null,state:'play',renderer:{getPixelRatio:()=>ratio,setPixelRatio:r=>{ratio=r;changes.push(r)}},render(){renders++;}};
 vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/smooth.js','utf8'),c);
 return {c,changes,frame(dt){time+=dt;c.render();},get ratio(){return ratio},get renders(){return renders}};
}
test('slow desktop rendering now scales below 1x rather than remaining locked at 1x',()=>{
 const s=setup();for(let i=0;i<180;i++)s.frame(45);assert.ok(s.ratio<1);assert.ok(s.ratio>=.5);assert.equal(s.renders,180);
});
test('very slow desktop frames still trigger downscaling',()=>{
 const s=setup();for(let i=0;i<40;i++)s.frame(220);assert.ok(s.ratio<1);assert.ok(s.ratio>=.5);
});
test('fast frames recover resolution gradually without exceeding the cap',()=>{
 const s=setup();for(let i=0;i<180;i++)s.frame(45);const low=s.ratio;
 for(let i=0;i<1100;i++)s.frame(16);assert.ok(s.ratio>low);assert.ok(s.ratio<=1);
});
test('menus and hidden tabs clear stale slow-frame history before gameplay resumes',()=>{const s=setup();for(let i=0;i<25;i++)s.frame(45);const before=s.ratio;s.c.state='pause';for(let i=0;i<200;i++)s.frame(200);assert.equal(s.ratio,before);s.c.state='play';for(let i=0;i<30;i++)s.frame(16);assert.equal(s.ratio,before);s.c.document.hidden=true;for(let i=0;i<20;i++)s.frame(1000);s.c.document.hidden=false;for(let i=0;i<40;i++)s.frame(16);assert.equal(s.ratio,before);});

test('sustained desktop lag at the resolution floor reduces effects one tier at a time',()=>{
 const s=setup(),changes=[];let q='high';
 s.c.window.level29Graphics={get quality(){return q;},setAdaptiveQuality(v){q=v;changes.push(v);}};
 for(let i=0;i<240;i++)s.frame(100);
 assert.deepEqual(changes,['medium','low']);assert.ok(s.ratio>=.5);
});
test('intentional 30fps pacing and a single long frame do not lower effects',()=>{
 const s=setup(),changes=[];
 s.c.window.level29RuntimePolicy={budget:{fps:30}};
 s.c.window.level29Graphics={quality:'high',setAdaptiveQuality:v=>changes.push(v)};
 s.frame(200);for(let i=0;i<600;i++)s.frame(1000/30);
 assert.deepEqual(changes,[]);
});

test('4K and fractional desktop pixel caps retain downscaling headroom and reach effects fallback',()=>{
 for(const cap of [pixelRatio(3840,2160,2,false),2/3,.664]){
  const s=setup(),changes=[];let q='high';
  s.c.window.level29MobileBudget.pixelRatio=()=>cap;
  s.c.window.level29Graphics={get quality(){return q;},setAdaptiveQuality(v){q=v;changes.push(v);}};
  for(let i=0;i<300;i++)s.frame(100);
  assert.equal(s.ratio,cap*.5);assert.deepEqual(changes,['medium','low']);
  for(let i=0;i<1500;i++)s.frame(16);
  assert.equal(s.ratio,cap);
 }
});

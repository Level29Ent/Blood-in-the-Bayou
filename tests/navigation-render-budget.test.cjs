const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function harness(route=null){
 const stats={reads:0,tiles:0,images:[],heights:0,projects:0,paths:0,labels:[],arrows:[]};
 const canvases=[];
 function canvas(){
  const paints=[];
  const ctx={fillRect(...rect){stats.tiles++;if(paints.length<12)paints.push({color:this.fillStyle,rect});},drawImage(...args){stats.images.push(args);},clearRect(){},beginPath(){},moveTo(x,y){stats.arrows.push([x,y]);},lineTo(){},stroke(){},arc(){},fill(){},fillText(text){stats.labels.push({text,color:this.fillStyle,font:this.font});}};
  const node={style:{},paints,ctx,setAttribute(){},addEventListener(){},getContext:()=>ctx};canvases.push(node);return node;
 }
 const c={window:null,document:{addEventListener(){},createElement:canvas,body:{appendChild(){}},documentElement:{style:{setProperty(){}}}},performance:{now:()=>0},addEventListener(){},render(){},update(){},updateMusic(){},player:{x:3200,y:3200},state:'play',city:{width:240,height:208,get(){stats.reads++;return 1;}},missionTarget:()=>null,level29Nola:{sites:[],waypoint:route?{x:6000,y:3200}:null},level29UX:{trackers:true},level29NolaActivityCore:{route(){stats.paths++;return route;}},survivors:[],terrainHeight(){stats.heights++;return 0;},project(){stats.projects++;return {x:1,y:1};},cx:{save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}}};
 c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('public/game/nola-navigation-audio.js','utf8'),c);
 return {c,stats,canvases};
}
test('60 gameplay frames rasterize city tiles once, not 132,540 times',()=>{
 const {c,stats}=harness();c.render();const reads=stats.reads;
 assert.equal(reads,240*208);
 for(let i=0;i<59;i++)c.render();
 assert.equal(stats.reads,reads);assert.equal(stats.images.length,60);
 assert.equal(stats.images[0][0],stats.images[59][0]);
});
test('cached terrain scrolls at the original scale while the player or car moves',()=>{
 const {c,stats}=harness();c.render();const first=stats.images.at(-1);
 assert.ok(first,'terrain drawn from the cached layer');
 assert.equal(first[1],90-3200*.14);assert.equal(first[3],240*32*.14);
 c.player.car={x:3300,y:3400};c.render();const next=stats.images.at(-1);
 assert.equal(next[0],first[0]);assert.equal(next[1],90-3300*.14);assert.equal(next[2],90-3400*.14);
});
test('new city invalidates the terrain cache and inactive maps do no work',()=>{
 const {c,stats}=harness();c.state='pause';c.render();assert.equal(stats.reads,0);
 c.state='play';c.render();const old=stats.images.at(-1)?.[0];
 c.city={width:4,height:3,get(){stats.reads++;return 4;}};c.render();
 assert.equal(stats.reads,240*208+12);assert.notEqual(stats.images.at(-1)[0],old);
 c.level29UX.minimal=true;c.render();assert.equal(stats.images.length,2);
});
test('distant GPS segments never query terrain or project into the 3D HUD',()=>{
 const route=Array.from({length:1000},(_,i)=>({x:3200+i*32,y:3200}));
 const {c,stats}=harness(route);c.render();
 assert.equal(stats.paths,1);assert.equal(stats.heights,16);assert.equal(stats.projects,16);
 c.render();assert.equal(stats.paths,1);
});

test('cached terrain preserves road, bridge, water and land colors at tile coordinates',()=>{
 const {c,stats}=harness();const tiles=[1,9,4,0,2,6];
 c.city={width:3,height:2,get:(x,y)=>tiles[y*3+x]};c.render();
 const layer=stats.images[0][0];assert.equal(layer.width,3);assert.equal(layer.height,2);
 assert.deepEqual(layer.paints.map(p=>p.color),['#6c7c7b','#6c7c7b','#235870','#294c3d','#294c3d','#294c3d']);
 assert.deepEqual(layer.paints.map(p=>p.rect),[[0,0,1,1],[1,0,1,1],[2,0,1,1],[0,1,1,1],[1,1,1,1],[2,1,1,1]]);
});

test('north-up map shows walking and vehicle headings with readable compact labels',()=>{
 const {c,stats}=harness();c.view={yaw:0};c.render();assert.deepEqual(stats.arrows.at(-1),[99,90]);
 assert.ok(stats.labels.some(l=>l.text==='N'&&l.font==='bold 16px sans-serif'));
 assert.ok(stats.labels.some(l=>l.text==='MAP · TAP TO OPEN'&&l.font==='bold 13px sans-serif'));
 c.view.yaw=Math.PI/2;c.render();assert.ok(Math.abs(stats.arrows.at(-1)[0]-90)<1e-8);assert.equal(stats.arrows.at(-1)[1],99);
 c.player.car={x:3300,y:3400,a:Math.PI};c.render();assert.deepEqual(stats.arrows.at(-1),[81,90]);
 c.player.car.a=NaN;c.render();assert.ok(stats.arrows.at(-1).every(Number.isFinite));
});

const {test}=require('node:test'),assert=require('node:assert/strict');
const {deckHeight,routeHeight}=require('../public/game/foundation-road.js');

function linearRoute(path,x,y,height,start=96){
 let total=0;
 const lengths=path.slice(1).map((b,i)=>Math.hypot(b.x-path[i].x,b.y-path[i].y));
 for(const len of lengths)total+=len;
 let traveled=0,best=null;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,len=lengths[i-1];
  const t=len?((x-a.x)*dx+(y-a.y)*dy)/(len*len):0;
  if(t>=0&&t<=1){
   const d=Math.hypot(x-a.x-dx*t,y-a.y-dy*t);
   if(d<=48&&(!best||d<best.d))
    best={d,h:height*Math.max(0,1-Math.max(0,traveled+t*len-start)/Math.max(1,Math.min(240,total-start)))};
  }
  traveled+=len;
 }
 return best?.h??null;
}

test('indexed routes exactly match linear sampling across tile seams, self-intersections and wide misses',()=>{
 const paths=[
  [{x:-300,y:-128},{x:0,y:-128},{x:160,y:0},{x:0,y:128},{x:0,y:-128},{x:0,y:-128},{x:450,y:100}],
  [{x:14,y:15},{x:32,y:20}], [],
 ];
 for(const path of paths)for(const start of [0,24,96,230])
  for(let y=-256;y<=300;y+=8)for(let x=-405;x<=600;x+=9)
   assert.equal(routeHeight(path,x,y,64,start),linearRoute(path,x,y,64,start));
});

test('deck checks retain corner ties and exact shoulder cutoffs',()=>{
 const bounds={left:256,right:1250,top:320,bottom:1700};
 for(let y=230;y<=1810;y+=7)for(let x=160;x<=1360;x+=9){
  const {left,right,top,bottom}=bounds;
  const [{d,s,len}]=[
   {d:Math.abs(y-top),s:x-left,len:right-left},{d:Math.abs(x-right),s:y-top,len:bottom-top},
   {d:Math.abs(y-bottom),s:right-x,len:right-left},{d:Math.abs(x-left),s:bottom-y,len:bottom-top}
  ].sort((a,b)=>a.d-b.d);
  assert.equal(deckHeight(bounds,x,y),d>80||s< -78||s>len+78?null:0);
 }
});

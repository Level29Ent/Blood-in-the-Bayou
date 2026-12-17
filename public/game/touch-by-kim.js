'use strict';
(function(){
if(typeof window==='undefined')return;
let elapsed=0,last=0;
const generate=genCity;genCity=function(){const c=generate.apply(this,arguments);if(!c.world||c.touchByKim)return c;
 const r=level29Southern.parcel(c,{w:160,h:192},TILE);if(!r)throw Error('No clear road-accessible Touch by Kim parcel');
 const b={x:r.x,y:r.y,w:r.w,h:r.h,H:23,kind:'salon',baseY:0,col:'#ede4d2',authoredSalon:true},p=level29KimSalonModel.plan(b),v=createVenue(b,'retail','touch-by-kim');
 Object.assign(v,{name:'Touch by Kim',short:'Touch by Kim',kind:'salon',authoredSalon:true,letter:'K',col:'#d9ba78',open:true,slide:1,doorW:p.doorW,stationX:p.service.x,stationY:p.service.y,serviceLabel:'E · TALK TO KIM · SALON OWNER',colliderWalls:p.walls,colliderDoor:null,furniture:p.solids.slice()});
 c.buildings.push(b);c.venues.push(v);c.touchByKim=v;
 for(let y=b.y/TILE;y<(b.y+b.h)/TILE;y++)for(let x=b.x/TILE;x<(b.x+b.w)/TILE;x++)c.g[y*c.width+x]=T_LOT;
 // Keep the path inside the parcel allocator’s validated corridor and preserve the street.
 for(let y=Math.floor(v.doorY/TILE);y<=Math.floor(r.road.y/TILE);y++){const x=Math.floor(v.doorX/TILE),k=y*c.width+x;if(![T_ROAD,T_BRIDGE].includes(c.g[k]))c.g[k]=T_WALK;}
 for(const key of ['trees','pineTrees','rocks','parked'])if(c[key])c[key]=c[key].filter(p=>!(p.x>b.x-24&&p.x<b.x+b.w+24&&p.y>b.y-24&&p.y<r.road.y+24));
 indexTrees(c);return c;
};
// Own the full shell: no generic counters, retail clutter or second exterior underneath it.
const builder=buildVenue;buildVenue=function(v){if(!v.authoredSalon)return builder.apply(this,arguments);if(v.mesh?.parent===cityGroup)return;
 const model=level29KimSalonModel.build(THREE,v.b),root=model.root;root.position.y=terrainHeight(v.b.x+v.b.w/2,v.b.y+v.b.h/2);cityGroup.add(root);v.mesh=root;v.roof=model.roof;v.door=model.door;v.furniture=model.plan.solids.slice();v.labelH=52;
 addSign(root,'Touch by Kim',136,7,80,46,192.85,'#e9cf92');
 addSign(root,'KIM · OWNER · TALK AT RECEPTION',62,5,38,22,190.1,'#e9cf92').rotation.y=Math.PI;
 const kim=makeFigure(false);setFigureColors(kim,'#986747','#24282c','#24282c','#231c1a');kim.name='Kim · Touch by Kim owner';kim.userData.npcName='Kim';
 const hair=new THREE.Mesh(new THREE.SphereGeometry(2.8,12,8),new THREE.MeshStandardMaterial({color:'#201a18',roughness:.9}));hair.scale.set(1,1.4,1);hair.position.set(-1,18.5,0);kim.userData.body.add(hair);
 poseFigure(kim,model.plan.kim.x-v.b.x,model.plan.kim.y-v.b.y,Math.PI/2,0,'stand');root.add(kim);v.kim=kim;
 root.traverse(o=>{if(o.isMesh)o.userData.noBatch=true;});
};
function near(){const v=city?.touchByKim;return state==='play'&&player&&!player.dead&&!player.car&&v&&insideVenue(v,player)&&Math.hypot(player.x-v.stationX,player.y-v.stationY)<38?v:null;}
const use=serviceVenue;serviceVenue=function(){if(near()){toast('KIM · WELCOME TO TOUCH BY KIM! MAKE YOURSELF AT HOME.');return true;}return use.apply(this,arguments);};
const tick=update;update=function(){const result=tick.apply(this,arguments),now=performance.now(),dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):0;last=now;const v=city?.touchByKim;if(state!=='play'||!v?.kim||!player||player.dead||document.hidden||window.bayouAdActive)return result;elapsed+=dt;
 if(Math.hypot(player.x-v.stationX,player.y-v.stationY)<240){const u=v.kim.userData;u.body.position.y=Math.sin(elapsed*1.7)*.12;u.armL.rotation.z=Math.sin(elapsed*.8)*.035;u.armR.rotation.z=-Math.sin(elapsed*.9)*.035;if(insideVenue(v,player))v.kim.rotation.y=-Math.atan2(player.y-(v.b.y+165),player.x-(v.b.x+47));}
 return result;
};
window.level29TouchByKim={get venue(){return city?.touchByKim;},near};
})();

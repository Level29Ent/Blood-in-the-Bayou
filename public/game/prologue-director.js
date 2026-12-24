'use strict';
(function(){
const S=window.level29PrologueStory,C=window.level29PrologueCrowd;
let progress=null,layout=null,owner=null,root=null,crowd=null,confetti=null,decor=null,routeLength=0,residents=[],marchers=[],spectators=[],floats=[],route=[],formation=null,actors={},props={},time=0,last=performance.now(),escort=null,ahmadWalk=null,glbPending=false,glbError=false,modal=null,pendingAdvance=false,audioSnapshot=null,beat=-1,chaos=false,storyDoor=null,visibleResidents=[],cutscene=null;
let modalGeneration=0,playbackGeneration=0;
const active=()=>S.active(progress),peaceful=()=>S.peaceful(progress),movie=()=>S.isScreenplay(progress),stage=()=>active()?S.stage(progress):null;
const style=document.createElement('style');style.textContent=`
#prologueAction{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 210px);z-index:60;max-width:88vw;min-height:44px;padding:10px 14px;border:1px solid #d8bb69;background:#152b32ee;color:#f6e8ba;font:700 13px monospace}
#prologueAction[hidden],#prologueModal[hidden]{display:none!important}
#prologueModal{position:fixed;inset:0;z-index:13000;display:flex;align-items:center;justify-content:center;overflow:auto;padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));box-sizing:border-box;background:#071016f7;color:#f0e5c7;font:15px/1.6 monospace}
#prologueModal section{width:min(820px,100%);max-height:100%;overflow:auto}#prologueModal h2{font-size:22px;color:#e4c778;margin:0 0 12px}#prologueModal button,#prologueModal a{display:inline-block;min-height:44px;padding:10px;margin:6px 6px 6px 0;box-sizing:border-box;background:#223c44;color:#f5e4b6;border:1px solid #aa945e;font:14px monospace}#prologueModal iframe{display:block;width:100%;aspect-ratio:16/9;max-height:55dvh;border:0;background:#000}
@media(max-height:500px){#prologueAction{bottom:110px;max-width:50vw}#prologueModal{align-items:flex-start}}
`;document.head.appendChild(style);
const action=document.createElement('button');action.id='prologueAction';action.type='button';action.hidden=true;document.body.appendChild(action);
const panel=document.createElement('div');panel.id='prologueModal';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Prologue story');const section=document.createElement('section');panel.appendChild(section);document.body.appendChild(panel);
for(const node of [panel,action])for(const event of ['click','pointerdown','pointerup','touchstart','touchend','wheel','keydown','keyup'])node.addEventListener(event,e=>e.stopPropagation());
function release(){mouse.down=false;for(const k in keys)keys[k]=false;for(const k in touch)touch[k]=false;stick.x=stick.y=0;gp.fire=gp.sprint=gp.brake=false;document.exitPointerLock?.();}
function mute(){if(audioSnapshot)return;rbStopVoice();window.level29FeliciaVoice?.stop();const media=[...document.querySelectorAll('audio,video')];audioSnapshot={mode:soundMode,media:media.map(m=>[m,m.muted])};setSoundMode(2);for(const m of media)m.muted=true;}
function unmute(){if(!audioSnapshot)return;const prior=audioSnapshot;audioSnapshot=null;setSoundMode(prior.mode);for(const [m,muted]of prior.media)m.muted=muted;}
function save(){window.level29Save?.save();}
function openModal(kind,title,text){modalGeneration++;modal=kind;release();state='shop';panel.hidden=false;section.replaceChildren();const h=document.createElement('h2');h.textContent=title;section.appendChild(h);if(text){const p=document.createElement('p');p.textContent=text;section.appendChild(p);}action.hidden=true;}
function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;const generation=modalGeneration;b.onclick=()=>{if(modal&&generation===modalGeneration&&!b.disabled)fn();};section.appendChild(b);return b;}
function closeModal(){modalGeneration++;playbackGeneration++;const current=cutscene;cutscene=null;try{current?.dispose();}catch(error){console.warn('Story video cleanup failed; restoring gameplay',error);}section.querySelectorAll('iframe').forEach(f=>f.remove());panel.hidden=true;modal=null;pendingAdvance=false;unmute();release();if(state==='shop')state='play';}
function advance(event){const next=S.step(progress,event);if(next===progress)return;const previous=stage(),previousBeat=S.guidance(progress)?.beat;progress=next;closeModal();if(active()&&S.guidance(progress)?.beat!==previousBeat)toast('OPENING '+previousBeat+'/'+S.BEATS.length+' COMPLETE · '+S.guidance(progress).title);if(previous?.site==='samCasino'&&stage()?.site!=='samCasino')window.level29Riverboat?.leave();if(!active())return handoff();if(!movie()&&progress.stage===8)escort={...layout.points.university,a:0};if(!movie()&&progress.stage===13)ahmadWalk={...layout.points.samGarage,a:0};if(progress.stage===17)beginChaos();refreshMission();save();}
function dialog(){const st=stage();if(!st||pendingAdvance)return;pendingAdvance=true;openModal('dialog',(!movie()&&progress.stage===4?'RADIO · ':'')+(st.speaker||st.title),st.line||('Collected '+(S.inventory(S.step(progress,'interact')).join(', ')||st.action)+'.'));if(movie()){const source=document.createElement('p');source.textContent=S.guidance(progress).source+' · PLAYABLE CHARACTER: RONNIEBABY';section.appendChild(source);}
 button('CONTINUE',()=>advance('interact'));const next=S.stages(progress)[progress.stage+1];if(next){const preview=document.createElement('p');preview.textContent='NEXT · '+next.action;section.appendChild(preview);}}
function openVideo(){const st=stage();if(!st?.video||modal)return;openModal('video',st.title,'Your original story video · YouTube loads only after Play.');mute();
 const generation=modalGeneration;
 const mount=document.createElement('div');section.appendChild(mount);
 const status=document.createElement('p');status.setAttribute('role','status');section.appendChild(status);
 const play=button('PLAY SCENE',()=>{if(cutscene)return;const attempt=++playbackGeneration;const current=()=>modal==='video'&&modalGeneration===generation&&playbackGeneration===attempt&&stage()===st;play.disabled=true;status.textContent='Loading YouTube…';
  function failed(message){if(!current())return;playbackGeneration++;cutscene=null;play.disabled=false;play.textContent='RETRY SCENE';status.textContent=message+' Retry, open on YouTube, skip, or return later. Your checkpoint is kept.';}
  try{if(!window.level29YouTubeScenes)throw Error('Video player unavailable.');
   const handle=window.level29YouTubeScenes.start({mount,id:st.video,title:st.title,onEnd:()=>{if(current())advance('videoDone');},onError:failed,onStatus:text=>{if(current())status.textContent=text;}});if(current())cutscene=handle;else handle?.dispose();
  }catch(error){failed(error.message);}
 });
 const link=document.createElement('a');link.href='https://www.youtube.com/watch?v='+st.video;link.target='_blank';link.rel='noopener';link.textContent='OPEN ON YOUTUBE';section.appendChild(link);
 button('SKIP SCENE / CONTINUE STORY',()=>advance('videoDone'));button('RETURN TO GAME · WATCH LATER',()=>closeModal());save();}
addEventListener('keydown',e=>{if(!active())return;if(e.key==='Escape'&&modal){e.preventDefault();e.stopImmediatePropagation();if(modal==='video')closeModal();return;}if(!modal&&e.key.toLowerCase()==='u'&&!e.repeat&&!e.target?.matches?.('input,textarea')){e.preventDefault();e.stopImmediatePropagation();interact();}},true);
function missionPoint(){if(!layout||!active())return null;const st=stage();if(!movie()&&progress.stage===4)return null;if(st.site==='samCasino'&&city.riverboatHub&&!window.level29Riverboat?.active)return layout.points.casinoEntry;if(st.site==='festival'&&actors.ahmad&&(movie()?progress.stage===1:progress.stage<4))return {x:actors.ahmad.position.x,y:actors.ahmad.position.z};return layout.points[st.site];}
let lastGuidanceStage=-1,stageSeconds=0,bestDistance=Infinity,stalledHint=false;
function refreshMission(){if(!active()||!layout)return;const st=stage(),point=missionPoint(),g=S.guidance(progress);
 if(lastGuidanceStage!==progress.stage){lastGuidanceStage=progress.stage;stageSeconds=0;bestDistance=Infinity;stalledHint=false;}
 if(!mission?.info?.prologue||mission.info.title!==st.title)mission={info:{i:0,di:0,type:'prologue',title:st.title,prologue:true},phase:'active',targets:[],escort:null,timer:0,kills:0,need:0};
 mission.targets=point?[point]:[];mission.escort=!movie()&&progress.stage===8&&escort?{x:escort.x,y:escort.y}:null;
 const task=progress.stage!==4&&st.site==='samCasino'&&city.riverboatHub&&!window.level29Riverboat?.active?'Board the casino riverboat, then meet Sam at the back of its gaming deck':st.action;
 objective='OPENING '+g.beat+'/'+g.total+' · '+g.title+' — '+task+'. '+(g.radio?'Call from here using the story action.':'Follow the gold marker.')+' '+(!movie()&&progress.stage===8?'Walk with Ahmad; stay within 30 m. ':'')+(g.supplies.length?'Supplies: '+g.supplies.map(p=>(p.owned?'✓ ':'○ ')+p.id).join(' · '):S.inventory(progress).length?'Carrying: '+S.inventory(progress).join(', ')+'.':'');
 if(movie())objective+=' SCENE · '+st.title+'. '+g.source+' · YOU ARE RONNIEBABY.';
 if(stalledHint)objective+=' HELP · '+g.hint;
 ronnie.active=false;
}
function updatePacing(dt){if(!active()||state!=='play'||modal||!player||player.dead)return;
 const target=missionPoint(),distance=target?Math.hypot(target.x-player.x,target.y-player.y):0;
 if(distance<bestDistance-16){bestDistance=distance;stageSeconds=0;stalledHint=false;}else stageSeconds+=dt;
 if(stageSeconds>=75)stalledHint=true;
}

function near(){if(!movie()&&progress?.stage===4)return !!player&&!player.dead&&!player.car;return S.canInteract(progress,player,missionPoint(),escort);}
function interact(){if(!active()||state!=='play'||modal||!layout||!near())return false;const st=stage();
 if(progress.stage!==4&&st.site==='samCasino'&&city.riverboatHub&&!window.level29Riverboat?.active){window.level29Riverboat?.enter();refreshMission();return true;}
 if(st.video){openVideo();return true;}
 if(!movie()&&progress.stage===13&&(!ahmadWalk?.entered||ahmadWalk.insidePath?.length)){toast('WAIT FOR AHMAD TO REACH THE GARAGE DOOR');return true;}
 if(!movie()&&progress.stage===17){if(!actors.ronnie?.userData.referenceModel){requestRonnie(true);toast(glbError?'RONNIEBABY MODEL UNAVAILABLE · TAP RETRY':'LOADING RONNIEBABY');return true;}advance('interact');openVideo();return true;}
 if(st.line)dialog();else {advance('interact');if(stage()?.video)openVideo();else toast('PROLOGUE CHECKPOINT SAVED');}return true;
}
action.onclick=()=>{if(!movie()&&glbError&&progress?.stage===17)requestRonnie(true);else interact();};
function ownedMesh(g,geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.userData.prologueOwned=true;g.add(m);return m;}
function label(m,name){const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#10252aee';g.fillRect(0,0,512,96);g.fillStyle='#efd395';g.textAlign='center';g.font='bold 34px sans-serif';g.fillText(name,256,62);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));tag.position.y=29;tag.scale.set(28,5.25,1);m.add(tag);m.userData.prologueTag=tag;}
function person(key,name,shirt,pants){const m=makeFigure(false);setFigureColors(m,'#966849',shirt,pants,'#211b18');m.name=name;label(m,name);m.userData.noBatch=true;root.add(m);actors[key]=m;return m;}
function glasses(m){const g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:'#202b31'});for(const z of [-.9,.9]){const rim=ownedMesh(g,new THREE.TorusGeometry(.72,.14,6,12),mat,2.25,18.7,z);rim.rotation.y=Math.PI/2;}ownedMesh(g,new THREE.BoxGeometry(.2,.18,1),mat,2.25,18.7,0);m.userData.body.add(g);return g;}
function build(){if(!active()||!scene||!city?.world||!cityGroup)return;if(owner===city&&root?.parent===scene)return;clear();layout=S.plan(city,level29Navigation.graph,(x,y,r)=>blockedCircle(x,y,r));owner=city;root=new THREE.Group();root.name='Before the Bayou · prologue';root.userData.noBatch=true;scene.add(root);
 const nav=level29Navigation.graph;residents=C.population(nav,city.width,420);route=window.level29MardiCity?.threeBlockRoute(nav,layout.points.festival,city.width,typeof ROADS==='undefined'?[]:ROADS,tileAt)||S.paradeRoute(nav,layout.points.festival,city.width,26,2);routeLength=window.level29MardiCity?.length(route)||route.length*32;if(route.length<4)throw Error('Tremé parade route is unavailable');
 formation=C.formation(route,S.routePoint,tileAt,(x,y,r)=>blockedCircle(x,y,r));marchers=C.procession();spectators=C.spectators(route,tileAt,(x,y,r)=>blockedCircle(x,y,r),640,!!route.closedLoop);crowd=C.create(THREE,768);root.add(crowd);if(window.level29FestivalSpectacle){confetti=level29FestivalSpectacle.confetti(THREE,96);root.add(confetti);}
 if(window.level29MardiCity){decor=level29MardiCity.build(THREE,city.buildings||[],route,(x,y)=>city.heightAt(x,y));root.add(decor);}
 for(let i=0;i<5;i++){const f=C.floatModel(THREE,i);root.add(f);f.scale.z=1.45;floats.push(f);}
 person('sam','Sam Butcher','#653b4b','#252f3c');const ahmad=person('ahmad','Ahmad Ervins','#515f6a','#315475');actors.glasses=glasses(ahmad);
 const coat=new THREE.Group(),white=new THREE.MeshStandardMaterial({name:'cotton lab coat',color:'#eee9dc',roughness:.9});ownedMesh(coat,new THREE.BoxGeometry(4.9,10,8.2),white,-.35,10.6,0);actors.coatSleeves=[ahmad.userData.armL,ahmad.userData.armR].map(arm=>ownedMesh(arm,new THREE.CylinderGeometry(1.35,1.2,6,10),white,0,-3,0));ahmad.userData.body.add(coat);actors.coat=coat;window.level29CharacterMaterials?.apply(THREE,ahmad);
 const goggles=new THREE.Group(),glass=new THREE.MeshStandardMaterial({color:'#a6d6df',transparent:true,opacity:.7,roughness:.2});ownedMesh(goggles,new THREE.BoxGeometry(.5,1.9,4.4),glass,2.35,18.7,0);ahmad.userData.body.add(goggles);actors.goggles=goggles;
 const seated=person('seated',movie()?'Hungry man':'Mall resident','#8b744c','#3c4549');seated.userData.prologueTag.visible=false;
 const prop=(key,point,w,h,d,color,dx=0,height=8)=>{const mat=new THREE.MeshStandardMaterial({color,roughness:.75}),m=ownedMesh(root,new THREE.BoxGeometry(w,h,d),mat,point.x+dx,(city.heightAt(point.x,point.y)||0)+height,point.y);m.name=key;props[key]=m;};
 prop('phone',layout.points.phone,1,3.5,2,'#243946',0,3);prop('book',layout.points.book,4,6,1.2,'#6c8857',-16,16);prop('coat',layout.points.gear,5,8,1,'#e9e8db',12,14);prop('goggles',layout.points.gear,.8,2,4,'#89b7c6',8,12);prop('kit',layout.points.kit,9,5,6,'#536f87',44,15);prop('honey',layout.points.jojo,3,4,3,'#cfa04e',8,13);
 // The phone is physically on the apartment porch; the book sits on the existing library shelf.
 if(!movie()){addSign(root,"AHMAD'S APARTMENT · PHONE",66,6,layout.points.phone.x,26,layout.points.phone.y-3,'#f1d494');addSign(root,'SECOND STREET · RONNIEBABY',100,8,layout.points.ronnie.x,32,layout.points.ronnie.y-14,'#f1d494');}
 if(progress.stage===17&&!chaos)beginChaos();if(!movie()&&progress.stage===8&&!escort)escort={...layout.points.university,a:0};if(!movie()&&progress.stage===13&&!ahmadWalk)ahmadWalk={...layout.points.samGarage,a:0};refreshMission();
}
function clear(){if(storyDoor){Object.assign(storyDoor.v,{open:storyDoor.open,autoOpened:storyDoor.autoOpened});storyDoor=null;}if(root){root.parent?.remove(root);const geometries=new Set(),materials=new Set(),textures=new Set();for(const key of ['sam','ahmad','seated']){const u=actors[key]?.userData;if(!u)continue;for(const m of [u.skin,u.shirt,u.pants,u.hair.material,u.helmet.material])materials.add(m);geometries.add(u.helmet.geometry);}root.traverse(o=>{if(o.userData.prologueOwned||o.isInstancedMesh||floats.some(f=>{for(let p=o;p;p=p.parent)if(p===f)return true;return false;})){if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)materials.add(m);}if(o.isSprite&&o!==actors.ronnie?.userData.nameplate){materials.add(o.material);if(o.material.map)textures.add(o.material.map);}});for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();}root=crowd=confetti=decor=null;routeLength=0;owner=null;actors={};props={};residents=[];marchers=[];spectators=[];floats=[];route=[];formation=null;visibleResidents=[];}
function requestRonnie(retry=false){if(glbError&&!retry)return;if(!root||glbPending||actors.ronnie?.userData.referenceModel)return;if(!actors.ronnie){const m=makeRonnie();root.add(m);actors.ronnie=m;}glbPending=true;glbError=false;const actor=actors.ronnie;level29RonnieReference.load(true).then(t=>{if(root&&actors.ronnie===actor)level29RonnieReference.install(THREE,actor,t);}).catch(()=>{glbError=true;}).finally(()=>glbPending=false);}
function posePerson(m,p,a=0,anim=0){if(!m||!p)return;
 const prior=m.userData.openingMotion,moved=prior?Math.min(4,Math.hypot(p.x-prior.x,p.y-prior.y)):0,walking=!!anim&&moved>.015;
 const phase=(prior?.phase||0)+moved*.15,angle=prior?prior.angle+Math.atan2(Math.sin(a-prior.angle),Math.cos(a-prior.angle))*.14:a;
 m.userData.openingMotion={x:p.x,y:p.y,phase,angle};poseFigure(m,p.x,p.y,angle,walking?phase:0,walking?'walk':'stand');m.position.y=city.heightAt(p.x,p.y)||0;
 if(!walking&&m!==actors.seated){m.userData.body.position.y=.1+Math.sin(time*1.4)*.07;m.userData.armL.rotation.z=.04*Math.sin(time*.7);m.userData.armR.rotation.z=-.04*Math.sin(time*.7);}
}
function followPath(p,path,dt){if(!path?.length)return false;const q=path[0],d=Math.hypot(q.x-p.x,q.y-p.y),amount=Math.min(d,dt*34);if(level29PedestrianVehicles.step(p,q,amount,cars,(x,y,r)=>blockedCircle(x,y,r),city.heightAt(p.x,p.y)||0))path.shift();return true;}
function walkNpc(p,target,dt){
 if(!p||!target)return;const nav=level29Navigation.graph;
 if(!nav.walkable(p.x,p.y,6)){
  if(!p.exitPath){const v=layout.university,b=v.b,door={x:v.doorX+(v.frontage?.dx??0)*40,y:v.doorY+(v.frontage?.dy??1)*40},k=nav.nearest(door.x,door.y,6),exit=k>=0?nav.point(k):door;p.exitPath=S.localPath(p,exit,(x,y,r)=>blockedCircle(x,y,r),{x:b.x-128,y:b.y-128,w:b.w+256,h:b.h+256});}
  if(followPath(p,p.exitPath,dt))return;
 }
 const q=nav.goal(p,target.x,target.y);if(!q)return;level29PedestrianVehicles.step(p,q,dt*34,cars,(x,y,r)=>blockedCircle(x,y,r),city.heightAt(p.x,p.y)||0);
}

function festivalBeat(){if(!actx||!musicBus||soundMode||modal||!peaceful()||!route.some(p=>Math.hypot(player.x-p.x,player.y-p.y)<400))return;const n=Math.floor(time*3.2);if(n===beat)return;beat=n;const osc=actx.createOscillator(),gain=actx.createGain();osc.type=n%4?'triangle':'sine';osc.frequency.value=[196,246.94,293.66,329.63,293.66,246.94,220,196][n%8];gain.gain.setValueAtTime(0,actx.currentTime);gain.gain.linearRampToValueAtTime(.035,actx.currentTime+.01);gain.gain.exponentialRampToValueAtTime(.001,actx.currentTime+.16);osc.connect(gain);gain.connect(musicBus);osc.start();osc.stop(actx.currentTime+.18);osc.onended=()=>{osc.disconnect();gain.disconnect();};if(typeof voice==='function'&&n%2===0)voice(musicBus,actx.currentTime,[196,246.94,293.66,329.63,293.66,246.94,220,196][n%8]*1.5,.13,{wave:'triangle',vol:.012,attack:.01});if(typeof noiseV==='function'&&n%4===2)noiseV(musicBus,actx.currentTime,.045,.016,{f:1300,fTo:500});if(typeof voice==='function'&&n%4===0)voice(musicBus,actx.currentTime,75,.1,{wave:'sine',to:40,vol:.025});}
function animate(dt){if(!root||!active())return;root.visible=state!=='menu';if(state!=='play')return;time+=dt;const s=progress.stage,nav=level29Navigation.graph,p=player.car||player;
 if((movie()?s>=10&&s<=16:s>=8&&s<=14)){if(!storyDoor)storyDoor={v:layout.garage,open:layout.garage.open,autoOpened:layout.garage.autoOpened};layout.garage.open=true;layout.garage.autoOpened=false;}
 const traffic=cars.filter(c=>!c.gone&&!c.boat&&Math.hypot(c.x-p.x,c.y-p.y)<1300);
 const nearResidents=residents.filter(a=>Math.hypot(a.x-p.x,a.y-p.y)<1200),occupied=level29PedestrianVehicles.neighbors(nearResidents);
 for(const a of nearResidents)if(Math.hypot(a.x-p.x,a.y-p.y)<1200){a.idleTime=(a.idleTime||0)+dt;const height=city.heightAt(a.x,a.y)||0;level29PedestrianVehicles.resolve(a,traffic,(x,y,r)=>blockedCircle(x,y,r),height);C.advance(a,nav,city.width,dt,!peaceful(),zombies,(actor,target,step)=>level29PedestrianVehicles.step(actor,target,step,traffic,(x,y,r)=>blockedCircle(x,y,r)||occupied(actor,x,y,r),height));}
 const festival=peaceful();if(decor)decor.visible=festival;if(confetti){confetti.visible=festival;if(festival)level29FestivalSpectacle.animateConfetti(THREE,confetti,route,S.routePoint,time,p);}
 for(const a of marchers){const q=C.formationPoint(formation,time*14+a.unit*(routeLength/5)+140+a.row*14,a.column,a.columns);Object.assign(a,q,{anim:time*6+a.id});}
 for(let i=0;i<floats.length;i++){const f=floats[i],q=C.formationPoint(formation,time*14+i*(routeLength/5)+70,0,1);f.visible=festival&&q.floatClear&&Math.hypot(q.x-p.x,q.y-p.y)<650;f.position.set(q.x,(city.heightAt(q.x,q.y)||0)+.3,q.y);f.rotation.y=-q.a;}
 const nearby=list=>list.filter(a=>Math.hypot(a.x-p.x,a.y-p.y)<650).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
 if(festival)for(const a of spectators)a.anim=time*3+a.id;
 const parade=festival?nearby(spectators).slice(0,384).concat(nearby(marchers.filter(a=>a.visible)).slice(0,330)):[];
 const candidates=parade.concat(nearby(residents).slice(0,Math.min(festival?54:384,768-parade.length)).map(a=>festival&&a.wait>0&&a.activity==='stroll'?{...a,cheer:true,reaction:['wave','clap','dance'][a.id%3],anim:time*3+a.id}:a));visibleResidents=candidates;C.pose(THREE,crowd,candidates,(x,y)=>city.heightAt(x,y)||0);
 if(movie()){
  // Ronniebaby is always the player, never a second contact to meet.
  actors.sam.visible=s>=10&&s<=15;
  posePerson(actors.sam,layout.points.samGarage,Math.atan2(player.y-layout.points.samGarage.y,player.x-layout.points.samGarage.x));
  actors.ahmad.visible=s>=1&&s<=4||s>=7&&s<=16;
  const ahmadPoint=s===1?S.routePoint(route,time*14+24):s===2||s===7||s===9?layout.points.university:s===3||s===4?layout.points.phone:layout.points.samGarage;
  posePerson(actors.ahmad,ahmadPoint,ahmadPoint.a??Math.atan2(player.y-ahmadPoint.y,player.x-ahmadPoint.x),s===1?time*5:0);
  actors.coat.visible=s>=12&&s<=14;for(const sleeve of actors.coatSleeves)sleeve.visible=actors.coat.visible;
  actors.goggles.visible=actors.coat.visible;actors.glasses.visible=false;
  actors.seated.visible=s===15||s===16;
  posePerson(actors.seated,{x:layout.points.samGarage.x+28,y:layout.points.samGarage.y+12},Math.PI/2);
  if(s===16){actors.seated.userData.body.rotation.z=Math.sin(time*18)*.055;actors.seated.userData.skin.color.set('#b4bd9e');}
  else actors.seated.userData.skin.color.set('#966849');
  if(actors.ronnie)actors.ronnie.visible=false;
  for(const m of Object.values(props))m.visible=false;
 }else{
 actors.sam.visible=s===0||s===4||s===6||s>=8&&s<=14;const samPoint=s>=8?layout.points.samGarage:layout.points.samCasino;posePerson(actors.sam,samPoint,Math.atan2(player.y-samPoint.y,player.x-samPoint.x));
 actors.ahmad.visible=s>=1&&s<=16;let ahmadPoint=layout.points.festival;
 if(s<4){const q=S.routePoint(route,time*14+24);ahmadPoint=q;}else if(s===7)ahmadPoint=layout.points.university;else if(s===8){if(!escort)escort={...layout.points.university,a:0};if(Math.hypot(player.x-escort.x,player.y-escort.y)<300&&Math.hypot(player.x-escort.x,player.y-escort.y)>30)walkNpc(escort,player,dt);ahmadPoint=escort;}else if(s>=9&&s<=12)ahmadPoint=layout.points.samGarage;else if(s===13){if(!ahmadWalk)ahmadWalk={...layout.points.samGarage,a:0};if(!ahmadWalk.entered){walkNpc(ahmadWalk,layout.points.garageDoor,dt);if(Math.hypot(ahmadWalk.x-layout.points.garageDoor.x,ahmadWalk.y-layout.points.garageDoor.y)<48){const v=layout.garage,b=v.b,inside={x:v.doorX-(v.frontage?.dx??0)*14,y:v.doorY-(v.frontage?.dy??1)*14};ahmadWalk.insidePath=S.localPath(ahmadWalk,inside,(x,y,r)=>blockedCircle(x,y,r),{x:b.x-80,y:b.y-80,w:b.w+160,h:b.h+160});if(ahmadWalk.insidePath)ahmadWalk.entered=true;}}else followPath(ahmadWalk,ahmadWalk.insidePath,dt);ahmadPoint=ahmadWalk;}else if(s===14)ahmadPoint=layout.points.garageDoor;else if(s>=15)ahmadPoint=layout.points.mall;
 posePerson(actors.ahmad,ahmadPoint,ahmadPoint.a??Math.atan2(player.y-ahmadPoint.y,player.x-ahmadPoint.x),s===8||s===13?time*6:s<4?time*5:0);
 actors.coat.visible=s===13||s===14;for(const sleeve of actors.coatSleeves)sleeve.visible=actors.coat.visible;actors.goggles.visible=actors.coat.visible;actors.glasses.visible=s>=15;actors.ahmad.userData.shirt.color.set(s>=15?'#111317':'#515f6a');
 actors.seated.visible=s===15||s===16;posePerson(actors.seated,{x:layout.points.mall.x+18,y:layout.points.mall.y+12});actors.seated.userData.legL.rotation.z=-Math.PI/2;actors.seated.userData.legR.rotation.z=-Math.PI/2;actors.seated.userData.body.position.y=-5;
 const visibleProps={phone:s===2,book:s===5,coat:s===9,goggles:s===9,kit:s===10,honey:s===11};for(const [key,m]of Object.entries(props))m.visible=!!visibleProps[key];
 if(s===17){requestRonnie();posePerson(actors.ronnie,layout.points.ronnie,Math.atan2(player.y-layout.points.ronnie.y,player.x-layout.points.ronnie.x));}else if(actors.ronnie)actors.ronnie.visible=false;
 }
 for(const m of [actors.sam,actors.ahmad]){const tag=m.userData.prologueTag;if(tag&&camera){const v=m.getWorldPosition(new THREE.Vector3()).applyMatrix4(camera.matrixWorldInverse),scale=level29People.nameplateScale(camera.projectionMatrix.elements[5],-v.z,innerWidth,innerHeight);tag.scale.set(28*scale,5.25*scale,1);const labelPos=tag.getWorldPosition(new THREE.Vector3()).project(camera),x=(labelPos.x+1)*innerWidth/2,y=(1-labelPos.y)*innerHeight/2;tag.visible=m.visible&&scale>0&&labelPos.z>-1&&labelPos.z<1&&level29MobileViewport.labelClear(x,y,innerWidth,innerHeight,parseFloat(document.documentElement?.style.getPropertyValue('--hud-mission-bottom'))||160);}}
 festivalBeat();refreshMission();if(!movie()&&near()&&s===17&&actors.ronnie?.userData.referenceModel)interact();
}
function beginChaos(){if(!layout||chaos)return;chaos=true;
 if(movie()){
  const p=S.nearestOpen({x:layout.points.samGarage.x+28,y:layout.points.samGarage.y+12},(x,y,r)=>blockedCircle(x,y,r),64);
  if(p){const z=spawnZombieAt(p.x,p.y,'walker');if(z){z.alert=true;z.storyOperation='screenplay-first-turn';}}
 }
for(let i=0;i<14;i++){const p=residents[(i*7)%Math.max(1,residents.length)];if(p){const z=spawnZombieAt(p.x,p.y,i%4?'walker':'runner');if(z)z.alert=true;}}banner={big:'THE CITY IS IN CHAOS',small:movie()?'YOU ARE RONNIEBABY · REACH THE MARKED STREET':'FIND RONNIEBABY · SECOND NEIGHBORHOOD STREET',t:240};}
function recover(){
 closeModal();window.level29Riverboat?.leave();release();if(player.car){player.car.driven=false;player.car=null;}
 const goal=stage()?.site==='samCasino'?layout.points.casinoEntry:missionPoint(),point=S.nearestOpen({x:goal.x+48,y:goal.y},(x,y,r)=>blockedCircle(x,y,r));
 player.dead=false;player.hp=player.maxHp;player.inv=180;player.vx=player.vy=0;if(point){player.x=point.x;player.y=point.y;}state='play';zombies=zombies.filter(z=>Math.hypot(z.x-player.x,z.y-player.y)>160);snapCamera();refreshMission();save();toast('PROLOGUE CHECKPOINT RESTORED · ITEMS KEPT');
}
const die=killPlayer;killPlayer=function(){if(active()&&layout)return recover();return die.apply(this,arguments);};
const collision=blockedCircle;blockedCircle=function(x,y,r){if(active()&&typeof moverCtx!=='undefined'&&moverCtx===player&&!player.car){for(const a of visibleResidents){const next=Math.hypot(x-a.x,y-a.y),before=Math.hypot(player.x-a.x,player.y-a.y);if(next<8&&next<before-.01)return true;}}return collision.apply(this,arguments);};
function handoff(){const screenplayComplete=movie();closeModal();clear();layout=null;window.level29TimeOfDay?.setHour(18);missionIdx=0;player.carrying=false;ronnie.greeted=false;rbStopVoice();travelTo(0);placeMissionStart();window.level29Save?.save('PROLOGUE COMPLETE · ORIGINAL CAMPAIGN UNLOCKED');banner={big:'BLOOD IN THE BAYOU',small:screenplayComplete?'SCREENPLAY COMPLETE · RONNIEBABY SURVIVAL CONTINUATION':'OPENING COMPLETE · MAIN CAMPAIGN · MEET RONNIEBABY IN THE PENTHOUSE',t:260};}
const start=startGame;startGame=function(i,options={}){closeModal();clear();layout=null;time=0;lastGuidanceStage=-1;stageSeconds=0;bestDistance=Infinity;stalledHint=false;escort=ahmadWalk=null;glbPending=glbError=false;chaos=false;progress=!mpRole&&i===0?(options.resume?S.restore(options.prologue):S.fresh(window.level29ScreenplayStory?2:1)):null;const result=start.call(this,i);if(active()){zombies=[];parts=[];heat=0;rbStopVoice();layout=S.plan(city,level29Navigation.graph,(x,y,r)=>blockedCircle(x,y,r));const checkpoint=options.resume&&stage().site!=='samCasino'?(layout.points[stage().site]||layout.points.casinoEntry):layout.points.casinoEntry;player.x=checkpoint.x+(options.resume?24:50);player.y=checkpoint.y;const safe=S.nearestOpen(player,(x,y,r)=>blockedCircle(x,y,r));if(safe){player.x=safe.x;player.y=safe.y;}view.yaw=Math.atan2(checkpoint.y-player.y,checkpoint.x-player.x);view.pitch=0;snapCamera();refreshMission();save();}return result;};
const place=placeMissionStart;placeMissionStart=function(){if(active()){if(layout)refreshMission();return;}return place.apply(this,arguments);};
const target=missionTarget;missionTarget=function(){const p=active()?missionPoint():null;return p?{...p,col:'#f4c355',label:progress.stage===17?(movie()?'GO':'RB'):'P',zone:0}:active()?null:target.apply(this,arguments);};
const missionTick=updateMission;updateMission=function(){if(active())return;return missionTick.apply(this,arguments);};
const begin=beginMission;beginMission=function(){if(active())return;return begin.apply(this,arguments);};
const service=serviceVenue;serviceVenue=function(){if(active())return interact();return service.apply(this,arguments);};
const fire=fireWeapon;fireWeapon=function(){if(peaceful())return;return fire.apply(this,arguments);};
const weaponView=syncViewModel;syncViewModel=function(){const result=weaponView.apply(this,arguments);if(vmScene)vmScene.visible=!peaceful();return result;};
const spawn=spawnZombieAt;spawnZombieAt=function(){if(peaceful())return null;return spawn.apply(this,arguments);};
const ambient=ambientSpawn;ambientSpawn=function(){if(peaceful())return;return ambient.apply(this,arguments);};
const rb=syncRonnie;syncRonnie=function(){if(active()){if(rbMesh)rbMesh.visible=false;return;}return rb.apply(this,arguments);};
const goal=zombieGoal;zombieGoal=function(z,x,y){if(active()&&!peaceful()){const near=residents.filter(a=>Math.hypot(a.x-z.x,a.y-z.y)<150).sort((a,b)=>Math.hypot(a.x-z.x,a.y-z.y)-Math.hypot(b.x-z.x,b.y-z.y))[0];if(near)return goal.call(this,z,near.x,near.y);}return goal.apply(this,arguments);};
const blips=extraBlips;extraBlips=function(){const out=blips.apply(this,arguments);if(active()&&!movie()&&progress.stage===8&&escort)out.push({x:escort.x,y:escort.y,label:'AH',col:'#9bd3d4'});return out;};
const tick=update;update=function(){if(peaceful()){zombies=[];parts=parts.filter(p=>p.k!=='corpse');heat=0;}tick.apply(this,arguments);const now=performance.now(),dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;if(!active()){action.hidden=true;return;}if(peaceful()){zombies=[];heat=0;}if(scene&&cityGroup&&builtCity===city)build();updatePacing(dt);animate(dt);action.hidden=!!modal||state!=='play'||!near();if(!action.hidden){action.textContent=!movie()&&glbError&&progress.stage===17?'RETRY RONNIEBABY MODEL':'U · '+(stage().video?'PLAY STORY SCENE':stage().action);if(!movie()&&progress.stage===8&&escort&&Math.hypot(escort.x-layout.points.samGarage.x,escort.y-layout.points.samGarage.y)>55){action.textContent='WAIT FOR AHMAD';action.disabled=true;}else action.disabled=false;}if(player?.dead&&active())recover();};
// The paused city must not compete with the bounded story renderer for GPU work.
const storyDraw=render;render=function(){if(cutscene)return;return storyDraw.apply(this,arguments);};
// The city is built lazily by the renderer; attach the prologue only after all venue geometry exists.
const buildCityBase=buildCity;buildCity=function(){clear();const result=buildCityBase.apply(this,arguments);if(active()){build();if(player&&blockedCircle(player.x,player.y,player.r||10)){const p=S.nearestOpen(player,(x,y,r)=>blockedCircle(x,y,r),96);if(p){player.x=p.x;player.y=p.y;snapCamera();}}}return result;};
addEventListener('pagehide',()=>{if(active())save();if(cutscene)closeModal();});
window.level29Prologue={get active(){return active();},get peaceful(){return peaceful();},get timeHour(){return active()?(movie()?(progress.stage===0||progress.stage>=10?22:12):(progress.stage>=13?18:12)):null;},get stage(){return stage();},get snapshot(){return progress?{v:progress.v,stage:progress.stage}:null;},get points(){return layout?.points||null;},get inventory(){return S.inventory(progress);},interact,get crowd(){return crowd;},get actors(){return actors;},get route(){return route;},get festivalRoute(){return {closedLoop:!!route.closedLoop,blocks:route.blocks||null,length:routeLength};},get spectators(){return spectators;},get population(){return residents;},openVideo};
})();

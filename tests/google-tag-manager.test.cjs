const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('public/google-consent.js','utf8');
const grant={ad_storage:'granted',analytics_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'};
function fixture(){const nodes=[];let reloads=0,saves=0;const w={location:{protocol:'https:',reload(){reloads++;}},level29Save:{save(){saves++;}}},d={head:{appendChild:n=>nodes.push(n)},createElement:()=>({})};w.top=w;return {w,d,nodes,get reloads(){return reloads;},get saves(){return saves;},run(){vm.runInNewContext(source,{window:w,document:d});}};}
test('Google tags make no requests before verified consent, including partial and malformed grants',()=>{
 const f=fixture();f.run();assert.equal(f.nodes.length,0);
 for(const consent of [null,{},true,{...grant,ad_storage:'denied'},{...grant,ad_user_data:true}]){f.w.level29Consent.apply(consent);assert.equal(f.nodes.length,0);}
 assert.equal(f.w.dataLayer[0][0],'consent');assert.equal(f.w.dataLayer[0][2].ad_storage,'denied');
});
test('explicit four-purpose grant loads one GTM and AdSense tag; re-execution never duplicates them',()=>{
 const f=fixture(),prior=[];f.w.dataLayer=prior;f.run();f.w.level29Consent.apply(grant);f.run();f.w.level29Consent.apply(grant);
 assert.equal(f.nodes.length,2);assert.equal(f.nodes[0].src,'https://www.googletagmanager.com/gtm.js?id=GTM-MTKR4ZCD');assert.ok(f.nodes[1].src.includes('adsbygoogle.js?client=ca-pub-9730543201329278'));assert.ok(f.nodes.every(n=>n.async));assert.equal(f.w.dataLayer,prior);assert.equal(prior[1][0],'consent');assert.equal(prior[1][1],'update');
});
test('same-origin iframe shares parent decision; standalone/cross-origin page defaults denied; native does not load',()=>{
 const f=fixture();f.w.top={level29Consent:{allowed:false}};f.run();assert.equal(f.w.level29Consent,f.w.top.level29Consent);assert.equal(f.nodes.length,0);
 const cross=fixture();Object.defineProperty(cross.w,'top',{get(){throw Error('Cross origin');}});cross.run();assert.equal(cross.w.level29Consent.allowed,false);
 for(const native of ['protocol','capacitor']){const n=fixture();if(native==='protocol')n.w.location.protocol='capacitor:';else n.w.Capacitor={isNativePlatform:()=>true};n.run();assert.equal(n.w.level29Consent,undefined);assert.equal(n.nodes.length,0);}
});
test('withdrawal denies immediately, saves and reloads to unload previously granted third-party tags',()=>{
 const f=fixture();f.run();f.w.level29Consent.apply(grant);f.w.level29Consent.apply({});assert.equal(f.w.level29Consent.allowed,false);assert.equal(f.reloads,1);assert.equal(f.saves,1);assert.equal(f.w.dataLayer.at(-1)[2].analytics_storage,'denied');
});

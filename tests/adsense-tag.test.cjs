const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('all web entry points use the shared default-denied gate instead of direct Google tags',()=>{
 for(const file of ['app/layout.tsx','public/index.html','public/game/index.html']){
  const s=fs.readFileSync(file,'utf8');assert.equal((s.match(/src="\/google-consent.js/g)||[]).length,1,file);assert.ok(!s.includes('adsbygoogle.js?client='),file);assert.ok(!s.includes('googletagmanager.com/gtm.js'),file);
 }
 const game=fs.readFileSync('public/game/ads.js','utf8');assert.match(game,/enabled: false/);assert.match(game,/consentGranted: false/);assert.match(game,/!window.level29Consent\?\.allowed/);
});
test('web seller declaration matches the owner publisher',()=>{assert.equal(fs.readFileSync('public/ads.txt','utf8'),'google.com, pub-9730543201329278, DIRECT, f08c47fec0942fa0\n');});

const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const suites=['startup-ui-audio','felicia-voice','ads','adsense-tag','startup-gates','startup-memory-repair','landing-polish','daily-spin','pause-save-safety','casino-exit','gameplay','living-city','touch-by-kim','live-ui-repair','cast-dispatch','ambient-audio-lifecycle','procedural-building-mode','screenplay-story','prologue-story','prologue-runtime','anthony-presence','anthony-story','playability-quality','animated-player','natural-residents','people','performance-settings','mobile-visible-world','hud-clearance','hud-prompts','mobile-viewport','mobile-casino-controls','mobile-cashier-road','mobile-runtime-budget','mobile-performance','desktop-render-budget','simulation-pacing','navigation-render-budget','navigation-budget','natchez-tutorial','opening-pacing','opening-polish','imported-exterior-swap','import-appearance-variants','import-lod-scale','upload-placement','original-city','storefronts','source-integrity','indexed-world-batches','mobile-static-chunks','gameplay-streaming-regressions'];
for(const args of [['--test',...suites.map(s=>'tests/'+s+'.test.cjs')],['scripts/build-character-review.cjs','--check']]){
 const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});if(r.error)throw r.error;if(r.status!==0)process.exit(r.status||1);
}

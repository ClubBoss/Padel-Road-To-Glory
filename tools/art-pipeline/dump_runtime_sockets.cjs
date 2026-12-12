const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('http://127.0.0.1:4179/practice/live');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{
 const m=await import('/src/experimental/integratedMatch/spriteAtlas.ts');
 const pack=await m.loadPadelSpritePack();
 const bank=pack.alexByJersey.starter.navy||Object.values(pack.alexByJersey.starter)[0];
 const out={};
 for(const [act,seq] of Object.entries(bank)){ out[act]=seq.frames.map(f=>({w:f.width,h:f.height,hx:+(f.handX/f.width).toFixed(3),hy:+(f.handY/f.height).toFixed(3),hxpx:+f.handX.toFixed(1),hypx:+f.handY.toFixed(1),ang:f.racketAngle}));}
 return out;});
require('fs').writeFileSync('/tmp/runtime_hands.json',JSON.stringify(r,null,1));console.log(Object.keys(r).length,'actions');await b.close()})();

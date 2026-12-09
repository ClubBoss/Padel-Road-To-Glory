import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {PNG}=createRequire(import.meta.url)('pngjs') as {PNG:{sync:{read:(data:Buffer)=>{width:number;height:number;data:Buffer}}}};
import {MasterclassAthlete} from '../src/experimental/w19/visual/MasterclassAthlete';
import {artKit} from '../src/experimental/bplus/ArtSlice';
import type {ArchiveLoadout} from '../src/experimental/bplus/archive';
const {chromium}=createRequire(resolve(process.env.PADEL_BROWSER_ROOT??'.','package.json'))('playwright');
const blender=process.env.MOTION_BLENDER==='1';
const out=resolve(process.env.MOTION_GEAR_OUT??'docs/evidence/bplus-motion-rig/gear');mkdirSync(out,{recursive:true});
const kitA:ArchiveLoadout={jersey:'1:jersey:common',racket:'2:racket:rare'};
const kitB:ArchiveLoadout={jersey:'2:jersey:rare',racket:'3:racket:epic'};
const frames=[0,4,6,10,16,24];
const html=renderToStaticMarkup(<html><head><style>{'body{margin:0;background:#456473;color:white;font:12px system-ui}.row{display:flex;gap:8px;align-items:center;padding:5px}.sprite{background:#456473;display:block}.tag{width:40px}.columns{display:flex;gap:8px}'}</style></head><body><p>Actual renderer / catalog preview only / identical frames</p>{[1.14,.96].map(scale=><section key={scale}><p>{scale===1.14?'Near':'Far'} - kit A / kit B</p>{frames.map(frame=><div className="row" key={frame}><span className="tag">{frame}</span>{[kitA,kitB].map((kit,i)=><svg id={'gear-'+scale+'-'+frame+'-'+i} className="sprite" key={i} width={Math.round(64*scale)} height={Math.round(64*scale)} viewBox="-32 -59 64 64"><MasterclassAthlete athlete="hero" pose="overhead" artDirection="raster" motionRig motionFrame={frame} motionSource={blender?"blender":undefined} {...artKit(kit)}/></svg>)}</div>)}</section>)}</body></html>);
const server=createServer((q,r)=>{
 if(q.url==='/assets/motion-rig/smash-atlas.png'||q.url==='/assets/motion-rig/blender-smash-atlas.png'){r.setHeader('content-type','image/png');r.end(readFileSync('public'+q.url));}
 else{r.setHeader('content-type','text/html; charset=utf-8');r.end('<!doctype html>'+html);}
});await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.PADEL_CHROMIUM,headless:true});
const rows=[];
try{
const p=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:1});
await p.goto('http://127.0.0.1:'+(server.address() as {port:number}).port,{waitUntil:'networkidle'});
for(const scale of [1.14,.96])for(const frame of frames){
 const loc=(i:number)=>p.locator('[id="gear-'+scale+'-'+frame+'-'+i+'"]');
 for(const i of [0,1]){
  const l=loc(i);assert.equal(await l.locator('[data-rig-frame]').getAttribute('data-rig-frame'),String(frame));
  assert.deepEqual(JSON.parse(await l.locator('[data-art-loadout]').getAttribute('data-art-loadout')??''),i?kitB:kitA);
  const views=await l.locator('[data-rig-row]').evaluateAll((els:Element[])=>els.map((e:Element)=>e.getAttribute('viewBox')));
  assert.ok(views.every((v:string|null)=>v?.startsWith(String(frame*128)+' ')));
 }
 const a=PNG.sync.read(await loc(0).screenshot()),b=PNG.sync.read(await loc(1).screenshot());assert.equal(a.width,b.width);assert.equal(a.height,b.height);
 let diff=0;for(let i=0;i<a.data.length;i+=4){if(Math.max(...[0,1,2].map(j=>Math.abs(a.data[i+j]-b.data[i+j])))>12)diff++;}
 assert.ok(diff>8,'no rendered gear substitution '+scale+'/'+frame);
 rows.push({scale,frame,changedPixels:diff,width:a.width,height:a.height});
}
await p.screenshot({path:out+'/catalog-kit-comparison.png',fullPage:true});
writeFileSync(out+'/result.json',JSON.stringify({scope:'renderer preview with actual catalog IDs; no acquisition, equip or save mutation',kitA,kitB,rows},null,2));
console.log(JSON.stringify({kitA,kitB,rows}));
}finally{await browser.close();server.close();}

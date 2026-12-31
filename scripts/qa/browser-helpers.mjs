// Shared helpers for Padel quality scenarios. Pure browser: no game imports.
// Env: PADEL_BROWSER_ROOT (folder with playwright in node_modules), DIST (built dist folder), OUT (evidence folder).
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {headersForAll} from '../release-headers.mjs';
export const browsers = createRequire(resolve(process.env.PADEL_BROWSER_ROOT ?? '.', 'package.json'))('playwright');
export const { chromium } = browsers;
export const OUT=process.env.OUT ? resolve(process.env.OUT) : undefined;
if (OUT) mkdirSync(OUT, { recursive: true });
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.md':'text/markdown','.webmanifest':'application/manifest+json'};
// Static host like a production SPA host: hashed /assets/ are immutable-cacheable when CACHE=immutable.
// A release build's security headers (`_headers`, the `/*` block) are served as a host would serve them.
export async function serve(dist,{cache='none'}={}){
  const root=resolve(dist ?? 'dist');
  if (!existsSync(resolve(root, 'index.html'))) throw new Error('Build dist before browser QA');
  const security=existsSync(resolve(root,'_headers'))?headersForAll(readFileSync(resolve(root,'_headers'),'utf8')):[];
  const server=createServer((q,r)=>{for(const [name,value] of security)r.setHeader(name,value);
    let f=resolve(root,'.'+decodeURIComponent(new URL(q.url,'http://x').pathname));
    if(!f.startsWith(root+'/')||!existsSync(f)||!statSync(f).isFile())f=resolve(root,'index.html');
    r.setHeader('content-type',TYPES[extname(f)]??'application/octet-stream');
    if(cache==='immutable'&&f.includes('/assets/'))r.setHeader('cache-control','public, max-age=31536000, immutable');
    else r.setHeader('cache-control','no-cache');
    r.end(readFileSync(f));});
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  return {server,url:'http://127.0.0.1:'+server.address().port};
}
// Phone-like presets. 'phone4g' is a modelled condition, not a device measurement.
export const NET={phone4g:{offline:false,latency:150,downloadThroughput:9e6/8,uploadThroughput:3e6/8}}; // 9/3 Mbit/s, 150 ms RTT
export async function newPage(browser,{width=393,height=852,dpr=3,locale='en-US',reducedMotion='no-preference',storageState,recordVideo}={}){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:browser.browserType().name() !== 'firefox',hasTouch:browser.browserType().name() !== 'firefox',locale,reducedMotion,storageState,recordVideo});
  await ctx.addInitScript(()=>{ // count canvas backing memory created by the page
    const c0=document.createElement.bind(document);window.__canvas=[];
    document.createElement=function(t,o){const el=c0(t,o);if(String(t).toLowerCase()==='canvas')window.__canvas.push(new WeakRef(el));return el;};
    window.__long=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__long.push([Math.round(e.startTime),Math.round(e.duration)]);}).observe({type:'longtask',buffered:true});}catch{}
    const I0=window.Image;window.__images=[];window.Image=function(...a){const i=new I0(...a);window.__images.push(i);return i;};window.Image.prototype=I0.prototype;window.__errors=[];addEventListener('error',e=>window.__errors.push(String(e.message)));addEventListener('unhandledrejection',e=>window.__errors.push('rejection: '+String(e.reason)));
  });
  const page=await ctx.newPage();const log={requests:[],console:[]};
  page.on('console',m=>{if(['error','warning'].includes(m.type()))log.console.push(m.type()+': '+m.text().slice(0,300));});
  page.on('pageerror',e=>log.console.push('pageerror: '+String(e).slice(0,300)));
  page.on('requestfinished',async rq=>{try{const s=await rq.sizes();const rs=await rq.response();log.requests.push({t:Date.now(),url:new URL(rq.url()).pathname,type:rq.resourceType(),status:rs?.status(),fromCache:rs?await rs.fromServiceWorker()||(s.responseBodySize===0&&rs.status()===200):false,body:s.responseBodySize,headers:s.responseHeadersSize});}catch{}});
  return {ctx,page,log};
}
export async function cdp(page,{cpu=1,net=null}={}){
  const s=await page.context().newCDPSession(page);await s.send('Performance.enable');
  if(cpu>1)await s.send('Emulation.setCPUThrottlingRate',{rate:cpu});
  if(net){await s.send('Network.enable');await s.send('Network.emulateNetworkConditions',net);}
  return s;
}
export async function metrics(s){const {metrics}=await s.send('Performance.getMetrics');return Object.fromEntries(metrics.map(m=>[m.name,m.value]));}
// Canvas backing store still alive after a forced GC (each canvas = w*h*4 bytes). Pass the CDP session to force GC.
export async function canvasBytes(page,s){if(s)await s.send('HeapProfiler.collectGarbage').catch(()=>{});
  return page.evaluate(()=>{let live=0,n=0,created=window.__canvas.length;for(const r of window.__canvas){const c=r.deref();if(c&&c.width&&c.height){live+=c.width*c.height*4;n++;}}return {created,live:n,bytes:live};});}
export async function longTasks(page,since=0){return page.evaluate(t=>{const l=window.__long.filter(e=>e[0]>=t);return {count:l.length,totalMs:l.reduce((a,e)=>a+e[1],0),maxMs:Math.max(0,...l.map(e=>e[1]))};},since);}
// Exact transfer accounting from CDP network events (encodedDataLength = bytes on the wire incl. headers; cached = served from disk/memory cache).
export async function netLog(page,s){await s.send('Network.enable');const m=new Map();
  s.on('Network.requestWillBeSent',e=>m.set(e.requestId,{url:new URL(e.request.url).pathname,t:Date.now()}));
  s.on('Network.requestServedFromCache',e=>{const r=m.get(e.requestId);if(r)r.cached=true;});
  s.on('Network.responseReceived',e=>{const r=m.get(e.requestId);if(r){r.status=e.response.status;r.cached=r.cached||e.response.fromDiskCache||e.response.fromPrefetchCache;r.mime=e.response.mimeType;}});
  s.on('Network.loadingFinished',e=>{const r=m.get(e.requestId);if(r){r.wire=e.encodedDataLength;r.done=Date.now();}});
  return {since(t){return [...m.values()].filter(r=>r.t>=t);}};}
export const summarize=rs=>{const g=k=>rs.filter(k);const w=a=>a.reduce((x,r)=>x+(r.wire||0),0);
  return {requests:rs.length,cachedRequests:g(r=>r.cached).length,wireKB:Math.round(w(rs)/1024),jpgKB:Math.round(w(g(r=>r.url.endsWith('.jpg')))/1024),jsKB:Math.round(w(g(r=>r.url.endsWith('.js')))/1024),
    jpgCount:g(r=>r.url.endsWith('.jpg')).length,js:g(r=>r.url.endsWith('.js')).map(r=>r.url.replace('/assets/','')+(r.cached?' (cache)':' '+Math.round((r.wire||0)/1024)+'KB'))};};
export async function imageBytes(page){return page.evaluate(()=>{let b=0,n=0;for(const i of window.__images){if(i.naturalWidth){b+=i.naturalWidth*i.naturalHeight*4;n++;}}return {count:n,bytes:b};});}
export const save = (name, data) => {
  if (!OUT) throw new Error('Set OUT to a fresh evidence directory');
  writeFileSync(resolve(OUT, name), JSON.stringify(data, null, 2));
};
export const sum=(rs,f=()=>true)=>rs.filter(f).reduce((a,r)=>a+(r.body||0),0);

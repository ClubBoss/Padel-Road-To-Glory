/* Explicit local completion preview only. Preview builds generate the manifest. */
const flag = 'localoffline';
const own = new URL(self.location.href);
const rev = own.searchParams.get('rev');
const prefix = 'padel-completion-local:';
const revision = /^[a-f0-9]{16}$/;
const marker = '/__padel_completion_ready__';
const manifestPath = '/completion-offline-manifest.json';
const scopeFlags = ['finish','beta','living','integrity','legacies','convergence','closure','experience','quickwins','premium2','complete'];
const launch = u => /^\/(playtest\/?|convergence\/cup)$/.test(u.pathname) &&
  scopeFlags.every(k => u.searchParams.get(k)==='1') && revision.test(u.searchParams.get(flag) ?? '');
const cacheOf = id => prefix+id;
const filePath = s => typeof s==='string' && !s.includes('..') && !s.includes('//') &&
  (/^\/(?:assets|fonts|src\/assets)\/[\w./-]+\.(?:js|css|woff2?|ttf|png|jpe?g|webp|avif|svg|mp3|ogg|wav|json)$/i.test(s) || s==='/index.html');
const sha = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');

self.addEventListener('install', event => event.waitUntil((async () => {
  if(!revision.test(rev ?? '') || !['127.0.0.1','localhost'].includes(own.hostname)) throw Error('Local opt-in only');
  const manifest = await fetch(manifestPath,{ cache:'no-store', redirect:'error' });
  if(!manifest.ok) throw Error('Offline manifest unavailable');
  const { rows } = await manifest.json();
  if(!Array.isArray(rows)||rows.length<2||rows.length>420||
      !rows.every(x=>filePath(x.url)&&Number.isInteger(x.bytes)&&x.bytes>0&&/^[a-f0-9]{64}$/.test(x.sha256))||
      new Set(rows.map(x=>x.url)).size!==rows.length||
      !rows.some(x=>x.url==='/index.html')||rows.reduce((n,x)=>n+x.bytes,0)>50_000_000||
      (await sha(new TextEncoder().encode(JSON.stringify(rows)))).slice(0,16)!==rev) throw Error('Offline manifest mismatch');
  const name=cacheOf(rev);
  if(await caches.has(name) && await (await caches.open(name)).match(marker)) { await self.skipWaiting(); return; }
  const cache=await caches.open(name);
  try {
    for(let i=0;i<rows.length;i+=6){
      const data=await Promise.all(rows.slice(i,i+6).map(async row=>{
        const res=await fetch(row.url,{cache:'no-store',redirect:'error'});
        if(!res.ok)throw Error('Offline asset unavailable');
        const bytes=await res.arrayBuffer();
        if(bytes.byteLength!==row.bytes||await sha(bytes)!==row.sha256)throw Error('Offline asset mismatch');
        return [row.url,new Response(bytes,{headers:{'content-type':res.headers.get('content-type') || 'application/octet-stream'}})];
      }));
      await Promise.all(data.map(([url,res])=>cache.put(url,res)));
    }
    await cache.put(marker,new Response(rev));
    await self.skipWaiting();
  }catch(err){ await caches.delete(name); throw err; }
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function readyCache(id){
  if(!revision.test(id) || !await caches.has(cacheOf(id)))return undefined;
  const cache=await caches.open(cacheOf(id));
  if(!await cache.match(marker))return undefined;
  return cache;
}
// An older active worker still sees the first navigation to a newly staged
// revision. Only network-bootstrap the exact advertised revision; never serve
// bytes from the old pin as if they belonged to the new one.
async function publishedResponse(id,path,request,cache,onPublishedOther) {
  // A partially reachable preview must not strand the player on a blank
  // navigation. This deadline only governs the repair fallback, not playback
  // from a valid cache or the explicit background cache installation.
  const repair=new AbortController();
  const deadline=setTimeout(()=>repair.abort(),5000);
  try {
    const result=await fetch(manifestPath,{cache:'no-store',redirect:'error',signal:repair.signal});
    if (!result.ok) return undefined;
    const {revision:published,rows}=await result.json();
    if (published!==id && !onPublishedOther) return undefined;
    if (!revision.test(published ?? '') || !Array.isArray(rows) || rows.length>420 ||
        (await sha(new TextEncoder().encode(JSON.stringify(rows)))).slice(0,16)!==published) return undefined;
    if (published!==id) { onPublishedOther?.(); return undefined; }
    const row=rows.find(r=>r.url===path);
    if(!row) return undefined;
    const response=await fetch(request,{cache:'no-store',redirect:'error',signal:repair.signal});
    if(!response.ok) return undefined;
    const data=await response.clone().arrayBuffer();
    if(data.byteLength!==row.bytes || await sha(data)!==row.sha256) return undefined;
    // Heal omissions only in the already-ready cache that was read. A stale,
    // missing or uninstalled revision is never promoted by a partial response.
    if(cache) {
      try {
        await cache.put(path,new Response(data,{headers:{'content-type':response.headers.get('content-type')||'application/octet-stream'}}));
      } catch { /* Storage denial must not take away verified online availability. */ }
    }
    return response;
  } catch { return undefined; } finally { clearTimeout(deadline); }
}
function unavailable(url,publishedOther){
  const ru=url.searchParams.get('lang')==='ru';
  const title=publishedOther ? (ru?'Эта версия недоступна здесь':'This version is not available here') : (ru?'Офлайн-копия недоступна':'Offline copy unavailable');
  const text=publishedOther
    ? (ru?'Здесь доступна другая версия. Попробуйте снова, когда нужная версия станет доступна. Этот экран не удаляет сохранение.'
      :'This host has a different version. Try again when the requested version is available. This screen does not clear your save.')
    : (ru?'Подключитесь к сети и попробуйте снова. Этот экран не удаляет сохранение.':'Reconnect and try again. This screen does not clear your save.');
  const retry=ru?'Попробовать снова':'Try again';
  // Keep the same allowlisted route and release flags on a native, focusable
  // link. Escape the query when embedding it into static HTML.
  const href=(url.pathname+url.search).replace(/[&"<>'\u0060]/g,c=>({'&':'&amp;','"':'&quot;','<':'&lt;','>':'&gt;',"'":'&#39;','`':'&#96;'}[c]));
  const body='<!doctype html><html lang="'+(ru?'ru':'en')+'"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Padel · '+title+'</title><style>html{font-family:system-ui;color:#f9f5ed;background:#1f2927}main{box-sizing:border-box;max-width:36rem;margin:10vh auto;padding:1.25rem}h1{line-height:1.15}p{line-height:1.5}a{display:inline-flex;align-items:center;box-sizing:border-box;min-height:44px;padding:.5rem 1rem;border-radius:.5rem;background:#f8d68c;color:#1f2927;font-weight:700}a:focus-visible{outline:3px solid white;outline-offset:4px}</style><main><h1>'+title+'</h1><p>'+text+'</p><a href="'+href+'">'+retry+'</a></main></html>';
  return new Response(body,{status:503,headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store'}});
}
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==own.origin)return;
  if(event.request.mode==='navigate'&&launch(url)){
    event.respondWith((async()=>{
      const id=url.searchParams.get(flag);
      const cache=await readyCache(id);
      const stored=await cache?.match('/index.html');
      if(stored)return stored;
      let publishedOther=false;
      const response=await publishedResponse(id,'/index.html',event.request,cache,
        url.searchParams.get('wave1')==='1'&&url.searchParams.get('continuous')==='1' ? ()=>{publishedOther=true;} : undefined);
      return response ?? unavailable(url,publishedOther);
    })());
    return;
  }
  if(filePath(url.pathname)&&event.clientId){
    event.respondWith((async()=>{
      const client=await self.clients.get(event.clientId);
      if(!client || !launch(new URL(client.url)))return await fetch(event.request);
      const id=new URL(client.url).searchParams.get(flag);
      const cache=await readyCache(id);
      const stored=await cache?.match(url.pathname);
      if(stored)return stored;
      return (await publishedResponse(id,url.pathname,event.request,cache)) ?? new Response('Offline asset unavailable',{status:503});
    })());
  }
});

import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { resolve, join, posix } from 'node:path';
const root=resolve(process.argv[2]??'dist');
const sha=b=>createHash('sha256').update(b).digest('hex');
async function paths(dir,prefix=''){
 const found=[];
 for(const item of await readdir(dir,{withFileTypes:true})){
  const name=posix.join(prefix,item.name);
  if(item.isDirectory()) found.push(...await paths(join(dir,item.name),name));
  else if(item.isFile())found.push(name);
 }
 return found;
}
const scoped=/^(?:assets|fonts|src\/assets)\/[\w./-]+\.(?:js|css|woff2?|ttf|png|jpe?g|webp|avif|svg|mp3|ogg|wav|json)$/i;
const assets=(await paths(root)).filter(name=>name==='index.html'||scoped.test(name)&&!name.includes('..')).sort();
const rows=await Promise.all(assets.map(async name=>{const data=await readFile(join(root,name));return {url:'/'+name,bytes:data.length,sha256:sha(data)};}));
const bytes=rows.reduce((n,x)=>n+x.bytes,0);
if(!assets.includes('index.html')||rows.length>420||bytes>50_000_000)throw Error('Local offline payload out of bounds');
const revision=sha(JSON.stringify(rows)).slice(0,16);
await copyFile(new URL('./worker.js',import.meta.url),join(root,'completion-local-cache.js'));
await writeFile(join(root,'completion-offline-manifest.json'),JSON.stringify({revision,rows}));
console.log(JSON.stringify({revision,files:rows.length,bytes,scope:'explicit completion-preview loopback only'}));

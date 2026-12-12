const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:600,height:660}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('http://localhost:8765/lab/art-animation/index.html?manual=1');
await p.evaluate(()=>window.__lab.ready());
const cfgs=JSON.parse(process.argv[2]);
for(const c of cfgs){fs.mkdirSync(c.dir,{recursive:true});
 for(let i=0;i<c.n;i++){const t=(c.t0||0)+i/c.fps;
  await p.evaluate(([s,t,o])=>{window.__lab.render(document.getElementById('c'),s,t,o)},[c.s,t,c.o||{}]);
  await p.locator('#c').screenshot({path:`${c.dir}/f${String(i).padStart(4,'0')}.png`});}}
console.log('errors',errs);await b.close()})();

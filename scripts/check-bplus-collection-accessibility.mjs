import { readFileSync, writeFileSync } from 'node:fs';

// Read-only acquisition projection. No native sporting outcomes changed.
function screen(data){
const n=t=>t<3?3:4,idx=(t,s,g)=>(t-1)*24+s*4+g,price=t=>12*t,base=1796700000800,step=7919;
function rng(key){let h=2166136261>>>0;for(let i=0;i<key.length;i++){h^=key.charCodeAt(i);h=Math.imul(h,16777619)}let state=(h>>>0)||0x9e3779b9;return m=>{let t=state+=0x6d2b79f5;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return Math.floor(((t^(t>>>14))>>>0)/4294967296*m)}}
function coverage(a,t){let b=0;for(let s=0;s<6;s++){let has=false;for(let g=0;g<n(t);g++)has||=!!a.o[idx(t,s,g)];b+=Number(has)}return b}
function exact(a,t,g){let c=0;for(let s=0;s<6;s++)c+=a.o[idx(t,s,g)];return c}
function fresh(seed){return {seed,o:new Uint8Array(96),d:[0,0,0,0,0],best:Array(6).fill(0),k:0,pp:0,earned:0,renew:0,spent:0,oldSpent:0,owned:0,up:0,firstA:null,firstB:null,doneA:[],doneB:[]}}
function draw(a,t,source,seq,chapter){let r=rng(`${a.seed}:archive-v1:${t}:${source||"purchase:"+(a.k+1)}`),roll=r(100),c=t<3?80:79,g=roll<c?0:roll<c+19?1:roll<c+20?2:3,s=r(6);r(100);let pp=r(100),id=idx(t,s,g);if(g!==3&&a.o[id]){let slots=[];for(let j=0;j<6;j++){let has=false;for(let tt=1;tt<=4;tt++)for(let gg=0;gg<n(tt);gg++)if(a.o[idx(tt,j,gg)])has=true;if(!has)slots.push(j)}if(slots.length){s=slots[r(slots.length)];g=0;id=idx(t,s,g)}else if(a.d[t]>=2){let missing=[];for(let j=0;j<6;j++)for(let gg=0;gg<3;gg++)if(!a.o[idx(t,j,gg)])missing.push([j,gg]);if(missing.length){[s,g]=missing[r(missing.length)];id=idx(t,s,g)}}}
let dup=!!a.o[id],before=coverage(a,t);if(!dup){a.o[id]=1;a.owned++;let scale=10+3*g+6*(t-1);if(scale>a.best[s]){a.best[s]=scale;a.up++}}
a.d[t]=dup?Math.min(2,a.d[t]+1):0;a.k++;if(source){let e=t*(pp<75?3:7);a.earned+=e;a.pp+=e}else{a.spent+=price(t);a.pp-=price(t);if(t<Math.min(chapter+1,4))a.oldSpent+=price(t)}
if(!dup){const event={seq,chapter,t,earned:!!source,spent:a.spent,oldSpent:a.oldSpent,pp:a.pp};if(exact(a,t,g)===6){a.doneA.push({...event,g});a.firstA??={...event,g}}if(before<6&&coverage(a,t)===6){a.doneB.push(event);a.firstB??=event}}
}
function replay(row,collector=false){let a=fresh(base+row.n*step),prev={cleared:0,earned:0,renewable:0},qual=[0,0,0,0],cup=0,errors=0,checks=0,checkpoints=[];for(let x of row.trace){let t=Math.min(prev.cleared+1,4),cur=Math.min(x.cleared+1,4);let renew=x.renewable-prev.renewable;a.pp+=renew;a.renew+=renew;if(x.earned!==prev.earned){let m=x.cleared>prev.cleared?`milestone:title:${x.cleared}`:prev.cleared===4?`milestone:cup:${["glass","overhead","precision"][cup++]}`:t===1&&qual[0]===0?(qual[0]++,"milestone:first-win"):`win:${t-1}:${++qual[t-1]}`;draw(a,t,m,x.seq,prev.cleared)}
let buy=collector?(x.cleared===4?[1,2,3,4].find(tt=>[0,1,2].some(g=>exact(a,tt,g)<6))||0:0):x.bought?cur:0;if(buy&&a.pp>=price(buy))draw(a,buy,null,x.seq,x.cleared);
if(!collector){checks++;if(a.earned!==x.earned||a.pp!==x.pp||a.owned!==x.owned||a.up!==x.up)errors++}
if(a.pp!==a.earned+a.renew-a.spent)throw Error("ledger");
if(x.cleared!==prev.cleared||x.seq===48)checkpoints.push({seq:x.seq,cleared:x.cleared,coverage:[1,2,3,4].map(tt=>coverage(a,tt)),maxExact:Math.max(...[1,2,3,4].flatMap(tt=>Array.from({length:n(tt)},(_,g)=>exact(a,tt,g)))),a:a.doneA.length,b:a.doneB.length,pp:a.pp,spent:a.spent,oldSpent:a.oldSpent});
prev=x}return {seed:a.seed,policy:collector?"collector":row.policy,checks,errors,firstA:a.firstA,firstB:a.firstB,doneA:a.doneA,doneB:a.doneB,checkpoints,owned:a.owned,pp:a.pp,spent:a.spent,oldSpent:a.oldSpent,up:a.up}}
const q=(xs,p)=>xs.length?[...xs].sort((a,b)=>a-b)[Math.max(0,Math.ceil(xs.length*p)-1)]:null;
let rows=data.rows.filter(r=>["spend","selective","hoard","no-buy"].includes(r.policy)).map(r=>replay(r));rows.push(...data.rows.filter(r=>r.policy==="no-buy").map(r=>replay(r,true)));
let summary=["spend","selective","hoard","no-buy","collector"].map(policy=>{let rr=rows.filter(r=>r.policy===policy);return {policy,n:rr.length,checks:rr.reduce((v,r)=>v+r.checks,0),errors:rr.reduce((v,r)=>v+r.errors,0),A:metrics("A"),B:metrics("B"),checkpoints:[1,2,3,4,5].map(ch=>{let cs=rr.map(r=>ch===5?r.checkpoints.at(-1):r.checkpoints.find(c=>c.cleared===ch)).filter(Boolean);return {stage:ch,n:cs.length,A:cs.filter(c=>c.a>0).length,B:cs.filter(c=>c.b>0).length,coverageMedian:[0,1,2,3].map(i=>q(cs.map(c=>c.coverage[i]),.5)),maxExactMedian:q(cs.map(c=>c.maxExact),.5)}}),totalSpent:rr.reduce((v,r)=>v+r.spent,0),totalOldSpent:rr.reduce((v,r)=>v+r.oldSpent,0),totalUp:rr.reduce((v,r)=>v+r.up,0)};function metrics(type){let ev=rr.map(r=>r["first"+type]).filter(Boolean);return {any:ev.length,events:rr.reduce((v,r)=>v+r["done"+type].length,0),p50:q(ev.map(e=>e.seq),.5),p95:q(ev.map(e=>e.seq),.95),chapterCounts:[0,1,2,3,4].map(c=>ev.filter(e=>e.chapter===c).length),originalTier:[1,2,3,4].map(t=>ev.filter(e=>e.t===t).length),earnedTrigger:ev.filter(e=>e.earned).length,spentP50:q(ev.map(e=>e.spent),.5),oldSpentP50:q(ev.map(e=>e.oldSpent),.5)}}});
return {base,step,seeds:24,horizon:48,method:"Source-equivalent deterministic acquisition reconstruction; historical match outcomes and purchase decisions fixed, collector uses no-buy trajectory and purchases oldest incomplete non-Legendary tier after Crown. Same ownership in A/B; no new rewards.",summary,rows};
}
const data=JSON.parse(readFileSync('docs/evidence/bplus-stabilization/spending.json','utf8'));
const result=screen(data);
if(result.summary.some(row=>row.errors)) throw Error('Historical reconciliation failed');
const json=JSON.stringify(result,null,2)+'\n';
if(process.argv[2]) writeFileSync(process.argv[2],json); else console.log(json);

// Probe: which Patient Defense parameter decides the Net Pressure matchup? bun scripts/style-position-probe.ts
import { LiveSet } from '../src/experimental/livePractice/liveSet';
import { PracticePoint, STYLE_PROFILES, type Style } from '../src/experimental/livePractice/simulation';
const SETS=40; const base=JSON.parse(JSON.stringify(STYLE_PROFILES));
function run(near: Style, far: Style) { let w=0,pts=0,np=0;
  for (let n=0;n<SETS;n++){ const set=new LiveSet(n%2?'far':'near'); let i=0;
    while(!set.winner&&i<300){ const s=set.next(); const p=new PracticePoint('serve',(1+n)*1009+i*31+s.attempt,{near,far},{}, 'near',{server:s.server,attempt:s.attempt,deuce:s.deuce});
      for(let t=0;t<5400&&!p.result;t++)p.step(null); i++;
      const r=p.result??{winner:s.team==='near'?'far' as const:'near' as const,reason:'out' as const}; if(set.record(r,p.hits)){pts++; if(r.winner==='near')np++;} }
    if(set.winner==='near')w++; }
  return `NP set ${(100*w/SETS).toFixed(0)}% pts ${(100*np/pts).toFixed(0)}%`; }
const V:[string,any][]=[['shipped',{}],['PD adapt 1.0',{adapt:1.0}],['PD adapt 1.5',{adapt:1.5}],['PD adapt 1.5 risk .8',{adapt:1.5,risk:.8}]];
for (const [n,o] of V){ Object.assign(STYLE_PROFILES.defensive,base.defensive,o); console.log(n.padEnd(28), 'NP vs PD', run('attacking','defensive'), '| Bal vs PD', run('balanced','defensive')); }

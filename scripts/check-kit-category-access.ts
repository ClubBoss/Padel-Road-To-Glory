import {readFileSync} from 'node:fs';
import {Mulberry32Rng} from '../src/adapters/rng/prng';
import {SLOTS} from '../src/experimental/v10h/athleteKit';
const source=JSON.parse(readFileSync('docs/evidence/permanent-rewards/final-candidate.json','utf8'));
const rows=[];
for(const row of source.rows.filter((r:{arm:string})=>r.arm==='P')){
 const schedule=row.entitlements.map((c:{seq:number})=>c.seq);
 for(let seed=0;seed<32;seed++)for(const policy of ['uniform','targeted'] as const){
  const rng=new Mulberry32Rng(row.now+':category:'+seed);
  const first:Record<string,number>={},indices:Record<string,number>={};
  for(const [i,seq] of schedule.entries()){
   const missing=SLOTS.filter(s=>!first[s]);
   const eligible=policy==='targeted'&&missing.length?missing:SLOTS;
   const slot=eligible[rng.nextInt(0,eligible.length)]!;
   if(!first[slot]){first[slot]=seq;indices[slot]=i+1;}
  }
  rows.push({engagement:row.engagement,build:row.build,seed:row.seed,replicate:seed,policy,first,indices,eligible:schedule.length});
 }
}
console.log(JSON.stringify({scope:'equal one category per existing earned case, category access only, not actual item or match outcome',rows},null,2));

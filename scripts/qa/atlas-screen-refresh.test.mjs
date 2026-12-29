import { it } from 'vitest';
import assert from 'node:assert/strict';
import { recipes,changeImpact,reuseEligible,missingReason } from './atlas-screen-recipes.mjs';
it('Match-only scoped CSS does not make unrelated screen recipes stale',()=>{
 const impact=changeImpact([{status:'M',path:'src/experimental/careerWorld/courtNoirMatch.css'}]);
 const prior={authenticated:true,image:{sha256:'x',path:'x.jpg'},route:'ordinary',viewport:'390x664',fixtureSha:'a',recipeSha:'b'};
 const args={prior,route:'ordinary',viewport:'390x664',fixtureSha:'a',recipeSha:'b',impact};
 assert.equal(reuseEligible({...args,family:'match'}),false);
 assert.equal(reuseEligible({...args,family:'home'}),true);
 assert.equal(reuseEligible({...args,family:'home',fixtureSha:'other'}),false);
 assert.equal(reuseEligible({...args,family:'home',recipeSha:'other'}),false);
 assert.equal(reuseEligible({...args,family:'home',viewport:'320x568'}),false);
 assert.equal(reuseEligible({...args,family:'home',prior:{...prior,authenticated:false}}),false);
});
it('shared, unknown or removed runtime files force refresh of every mapped route',()=>{
 for(const c of [{status:'M',path:'src/experimental/waveX2/WaveX2CareerView.tsx'},{status:'M',path:'public/assets/court.png'},{status:'D',path:'src/experimental/careerWorld/courtNoirMatch.css'},{status:'A',path:'src/new.ts'}])assert.equal(changeImpact([c]).all,true);
 assert.equal(changeImpact([{status:'M',path:'docs/career-world-handoff.md'}]).all,false);
 assert.equal(Object.keys(recipes).length,47);
 assert.equal(recipes['UX-S16'].variants.length,2);
 assert(recipes['UX-S16'].variants.every(v=>v.scope==='PARTIAL'));
});

it('protects missing physical and transactional scope; receipt views stay partial and separate',()=>{
 assert.match(missingReason('UX-U09'),/physical iPhone/);
 assert.match(missingReason('UX-S65'),/actual item reveal/);
 for(const id of ['UX-S23','UX-S25'])assert(recipes[id].variants.every(v=>v.mode==='receipt-readback'&&v.scope==='PARTIAL'));
 assert.equal(recipes['UX-AG02'].variants[0].sample,'fresh');
});

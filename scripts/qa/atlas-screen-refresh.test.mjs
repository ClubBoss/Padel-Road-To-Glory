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
 assert.equal(Object.keys(recipes).length,74);
 assert.equal(recipes['UX-S16'].variants.length,2);
 assert(recipes['UX-S16'].variants.every(v=>v.scope==='PARTIAL'));
});

it('protects missing physical and transactional scope; receipt views stay partial and separate',()=>{
 assert.match(missingReason('UX-U09'),/physical iPhone/);
 assert.equal(recipes['UX-S51'].variants[0].anchor,'cw-quests');
 for(const id of ['UX-S23','UX-S25'])assert(recipes[id].variants.every(v=>v.mode==='receipt-readback'&&v.scope==='PARTIAL'));
 assert.equal(recipes['UX-AG02'].variants[0].sample,'fresh');
 const [postCrown] = recipes['UX-S60'].variants;
 assert.equal(postCrown.sample,'world55');
 assert.equal(postCrown.anchor,'cn-circuit-crown');
 assert.equal(postCrown.scope,'PARTIAL');
});

it('requires actual case flow and interrupted replay modes, never generic substitutes',()=>{
 assert.equal(recipes['UX-S24'].variants[0].mode,'receipt-case-readback');
 for(const id of ['UX-S64','UX-S65','UX-S66','UX-S67','UX-U13'])assert(recipes[id].variants.every(v=>v.mode==='case-flow'&&v.scope==='PARTIAL'));
 assert.equal(recipes['UX-U11'].variants[0].sample,'interrupted8');
 assert.equal(recipes['UX-S19'].variants[0].mode,'court-readback');
 assert.match(missingReason('UX-AG01'),/Crown/);
});

it('uses real isolated Living flow with selector/clock/stop/wake and actual Practice completion',()=>{
 for(const id of ['UX-S06','UX-S07','UX-S38','UX-U05','UX-AG05','UX-S68'])assert(recipes[id].variants.every(v=>v.sample==='livingFresh'&&v.livingStage));
 assert.match(missingReason('UX-AG06'),/Living Home 30-set/);
 for(const id of ['UX-U15','UX-S69'])assert(recipes[id].variants.every(v=>v.mode==='practice-return'&&v.scope==='PARTIAL'));
});

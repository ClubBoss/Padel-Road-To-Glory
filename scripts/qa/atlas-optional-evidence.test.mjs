import { expect, it } from 'vitest';
import { reuseMatches } from './atlas-optional-evidence.mjs';

const pin={candidate:{commit:'a',tree:'b'},packageHash:'package',entryHash:'entry',fixtureSha:'fixture',recipeSha:'recipe',viewport:'320x568',family:'shots'};
it('reuses only a complete exact-source family and viewport witness',()=>{
 const prior={...pin,status:'PARTIAL',verified:true,images:[{stage:'hub',sha256:'image',path:'hub.jpg'}]};
 expect(reuseMatches(prior,pin,['hub'])).toBe(true);
 for(const k of ['packageHash','entryHash','fixtureSha','recipeSha','viewport','family'])expect(reuseMatches(prior,{...pin,[k]:'different'},['hub'])).toBe(false);
 expect(reuseMatches(prior,{...pin,candidate:{...pin.candidate,commit:'other'}},['hub'])).toBe(false);
 expect(reuseMatches({...prior,verified:false},pin,['hub'])).toBe(false);
 expect(reuseMatches(prior,pin,['hub','active'])).toBe(false);
});

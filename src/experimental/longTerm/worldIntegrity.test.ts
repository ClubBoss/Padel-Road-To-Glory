import { describe, it, expect } from 'vitest';
import { recordWorld, type WorldEvidence, simulateWorld } from './worldAscent';
import { authoredClubRivals } from '../livePractice/npcSportingIdentity';
import { npcPopulation, npcRating } from './npcWorld';

const identity='save-A', crownSeq=4;
const evidence=(wins:string):WorldEvidence=>({identity,crownSeq,matchSeq:wins.length,wins});
describe('isolated simulated-world sidecar integrity',()=>{
  it('starts only at observed Crown settlement; never silently restarts or backfills a lost journal',()=>{
    expect(recordWorld(null,evidence('11110'),90)).toBeUndefined();
    expect(recordWorld({v:1},evidence('1111'),90)).toBeUndefined();
    expect(recordWorld(null,evidence('1111'),90)?.seenSeq).toBe(4);
  });
  it('freezes each week’s rating and records only its exact real settlement bits',()=>{
    let j=recordWorld(null,evidence('1111'),90)!;
    const w='10110';
    for(let i=1;i<=5;i++) j=recordWorld(j,evidence('1111'+w.slice(0,i)),90+i)!;
    expect(j.weeks).toEqual([{r:900,w:3}]);
    expect(j.openRating).toBe(950);
    const world=simulateWorld(j);
    expect(world.simulated).toBe(true);
    expect(world.results).toHaveLength(1);
  });
  it('rejects gaps, rollback, mismatched identity, malformed entries and tampered historical wins',()=>{
    const j=recordWorld(null,evidence('1111'),90)!;
    expect(recordWorld(j,evidence('111100'),99)).toBeUndefined();
    expect(recordWorld(j,{...evidence('1111'),identity:'other'},90)).toBeUndefined();
    expect(recordWorld(j,evidence('1110'),90)).toBeUndefined();
    expect(recordWorld({...j,openRating:NaN},evidence('1111'),90)).toBeUndefined();
    let k=j;
    for(const bits of ['1','10','101','1011','10110']) k=recordWorld(k,evidence('1111'+bits),99)!;
    expect(recordWorld({...k,weeks:[{r:990,w:0}]},evidence('111110110'),99)).toBeUndefined();
    expect(recordWorld(k,evidence('11111011'),99)).toBeUndefined();
  });
  it('ties authored club identities to the existing adapter; ratings remain independent and bounded after peak',()=>{
    const pairs=npcPopulation('save-A');
    const authored=authoredClubRivals().filter(r=>r.seat==='rival_a');
    expect(pairs.map(p=>p.id)).toEqual(expect.arrayContaining(authored.map(r=>r.pairId)));
    expect(new Set(pairs.map(p=>p.id)).size).toBe(pairs.length);
    expect(pairs.map(p=>p.name)).toEqual(expect.arrayContaining(authored.map(r=>r.pairName)));
    expect(npcRating(pairs[0]!,100000)).toBeGreaterThan(0);
    expect(pairs).toEqual(npcPopulation('save-A'));
  });
});

import { expect,it } from 'vitest';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_RIVALS } from '../w19/deltaEngine';
import { selectRankedCupRoster,selectRankedRegionalRoster } from '../longTerm/rankedCup';
import { generatedWorldRoster } from '../longTerm/worldCourtProfile';
import { cupStrength,leagueStrength } from './ratedRoad';
import { foeStrength, freshAlphaRating, recordRatedMatch,worldRatingGate } from './ratingLedger';
import { ratingStep,ratingStakes,worldFoeRating,WORLD_RATING_GATE } from './ratingLaws';
it('equal/weak/strong and zero farm stakes, newcomer protection, one rule per settlement',()=>{
  expect(ratingStakes('world-ladder',0,15,'ladder')).toEqual({win:8,loss:0});
  const values=[42,49,57,67,82].map(f=>({reference:worldFoeRating(f),...ratingStakes('world-ladder',550,f,'ladder',true)}));
  expect(values[0]).toMatchObject({reference:420,win:0,loss:6});
  expect(values[1]!.win).toBeLessThan(values[2]!.win);
  expect(values[4]!.win).toBeGreaterThan(values[3]!.win);
  expect(values[4]!.loss).toBeLessThan(values[1]!.loss);
  expect(ratingStep('world-ladder',550,'forfeit',82,'ladder',true).change).toBe(-2);
  console.info('post-Arena stakes at rating 550',JSON.stringify(values));
});
it('actual catalog admission reference bands do not mathematically close next gate',()=>{
  const pool=FRONTIERS.slice(0,3).flatMap((f,club)=>f.ordinaryRivals.map(p=>({club,rival:p.name})));
  const open=selectRankedCupRoster(pool)!, regional=selectRankedRegionalRoster(pool)!;
  const arena=Object.values(DELTA_ARENA_RIVALS).map(p=>worldFoeRating(foeStrength(p.axes)));
  const openRefs=open.map(p=>worldFoeRating(cupStrength(p,'open')!));
  const regionalRefs=regional.map(p=>worldFoeRating(cupStrength(p,'regional')!));
  expect(Math.min(...arena)+119).toBeGreaterThanOrEqual(WORLD_RATING_GATE.open);
  expect(Math.min(...openRefs)+119).toBeGreaterThanOrEqual(WORLD_RATING_GATE.regional);
  expect(Math.min(...regionalRefs)+119).toBeGreaterThanOrEqual(WORLD_RATING_GATE.national);
  const bands=[];
  for(const id of ['1796800400000','1796800400001','1796800400002','1796800400003','1796800400004','1796800400005']) {
    const national=generatedWorldRoster(id,22,'national',3)!,world=generatedWorldRoster(id,23,'world',3);
    const refs=national.map(p=>worldFoeRating(cupStrength({role:'world',club:3,id:p.pairId,name:p.name,worldProfile:p},'national')!));
    expect(Math.min(...refs)+119).toBeGreaterThanOrEqual(WORLD_RATING_GATE.world);
    bands.push({id,national:refs,world:world?.map(p=>worldFoeRating(cupStrength({role:'world',club:3,id:p.pairId,name:p.name,worldProfile:p},'world')!))});
  }
  expect(worldFoeRating(leagueStrength(1))).toBeGreaterThan(worldFoeRating(leagueStrength(3)));
  expect(bands.some(b=>b.world)).toBe(true);
  console.info('catalog reference bands',JSON.stringify({arena,open:openRefs,regional:regionalRefs,bands}));
});
it('qualification uses peak only after the fourth final, with no loss revocation (model only)',()=>{
  let l=freshAlphaRating('1','world-ladder','ladder');
  for(let i=1;i<=4;i++)l=recordRatedMatch(l,{seq:i,matchId:String(i),kind:'title',rival:'fixture',won:true,foe:60,road:null});
  let seq=5;while(l.rating<WORLD_RATING_GATE.open)l=recordRatedMatch(l,{seq:seq++,matchId:String(seq),kind:'tour',rival:'fixture',won:true,foe:49,road:null});
  const gate=worldRatingGate(l,'open')!;
  l=recordRatedMatch(l,{seq:seq++,matchId:String(seq),kind:'tour',rival:'fixture',won:false,foe:49,road:null});
  expect(worldRatingGate(l,'open')).toEqual({...gate,current:l.rating});
});

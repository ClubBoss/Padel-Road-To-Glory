import { expect, it } from 'vitest';
import { availableSp, creditSet, freshRpg } from '../../lib/legacies/progression';
import { archiveModel, type ArchiveLoadout } from '../bplus/archive';
import { incExtension } from '../incrementalV02/extension';
import { CROWN_SERIES_RIVALS } from '../livingWorld7/postCrownSeries';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import type { MatchRecipe } from '../waveX2/careerBuild';
import { MemoryAuthority } from './authority';
import { CandidateCareer, type CandidateSnapshot, type LiveMatchRecipeAction } from './candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, wrapCandidate, type CandidateSave } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';

const ext = incExtension('phase2-200', 2);
const [bruno, santi] = CROWN_SERIES_RIVALS as [string, string];
const fresh = ext.prepareInitial!({...wrapCandidate(createArchiveCareer(1796800400000,'sport-stable')),rpg:freshRpg()});
function fourTitles(): CandidateSave {
  // Engine-earned disposable route. High preparatory axes are fixed fixture data only.
  let delta = { ...fresh.delta, athlete: { ...fresh.delta.athlete, axes: { power:30, agility:30, control:30 } } };
  let rpg = fresh.rpg!;
  for (let i=0; i<24 && delta.cleared<4; i++) {
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,canPlayChampion(delta),'balanced'),'balanced'),'balanced');
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>delta.wins});
    delta=next;
  }
  expect(delta.cleared).toBe(4);
  return ext.reconcile({...wrapCandidate(delta),rpg});
}
const base = fourTitles();

async function open(save: CandidateSave, crownMastery = true, allowSide = true) {
  const authority = new MemoryAuthority();
  await authority.adopt(CANDIDATE_SLOT, encodeCandidate(save));
  const game=new CandidateCareer(authority,true,true,ext,allowSide,false,{
    integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery,crownSeries:true,
  });
  return {game,authority};
}

async function wearComparableSlot(game: CandidateCareer) {
  const snap=await game.open();
  const owned=snap.save.delta.archive!.owned;
  const model=owned.find(id => owned.some(other => other!==id && archiveModel(other).slot===archiveModel(id).slot));
  if (!model) throw new Error('fixture needs two legally earned items in one slot');
  if (snap.save.delta.archive!.equipped[archiveModel(model).slot]!==model)
    expect(await game.write(snap,{type:'equip',model})).toBe('applied');
}

/** No fixture equipment mint: choose a lawfully earned alternative in a slot already worn. */
function alternativeKit(s: CandidateSave): ArchiveLoadout {
  const a=s.delta.archive!;
  const alternative = a.owned.find(id => a.equipped[archiveModel(id).slot] && a.equipped[archiveModel(id).slot]!==id);
  if (!alternative) throw new Error('fixture needs a legal owned alternative');
  return {...a.equipped,[archiveModel(alternative).slot]:alternative};
}

const action = (snap: CandidateSnapshot, recipe: MatchRecipe, rival=bruno): LiveMatchRecipeAction => ({
  type:'apply-live-match-recipe', recipe, rival, career:snap.save.identity,
  seq:snap.save.delta.matchSeq, archiveRevision:snap.save.delta.archive!.revision,
});

it('writes owned equipment and technique in one revision without clock, reward, draft, or allocation changes', async () => {
  const {game,authority}=await open(base);
  await wearComparableSlot(game);
  for (const cmd of [{type:'allocate',axis:'agility'}, {type:'learn-net-rush'}, {type:'toggle-net-rush'}] as const)
    expect(await game.write(await game.open(),cmd)).toBe('applied');
  const before=await game.open();
  expect(before.save.rpg?.activeNetRush).toBe(true);
  const kit=alternativeKit(before.save);
  const recipe:MatchRecipe={kit,plan:'patient_defense',side:'left',technique:'none'};
  const applied=await game.writeSnapshot(before,action(before,recipe),before.save.delta.clockMs+3600_000);
  expect(applied.status).toBe('applied');
  const after=await game.open();
  expect(after.row.rev).toBe(before.row.rev+1);
  expect(after.save.delta.archive?.equipped).toEqual(kit);
  expect(after.save.rpg).toMatchObject({learnedNetRush:true});
  expect(after.save.rpg?.activeNetRush).toBeUndefined();
  expect(availableSp(after.save.rpg!)).toBe(availableSp(before.save.rpg!)+1);
  const withoutKit=({archive,...rest}:CandidateSave['delta'])=>rest;
  expect(withoutKit(after.save.delta)).toEqual(withoutKit(before.save.delta));
  const withoutEquipment=({equipped,revision,...rest}:NonNullable<CandidateSave['delta']['archive']>)=>rest;
  expect(withoutEquipment(after.save.delta.archive!)).toEqual(withoutEquipment(before.save.delta.archive!));
  expect(after.save.result).toEqual(before.save.result);
  expect(after.save.reservation).toBeNull();
  expect(after.save.rpg?.earnedSets).toEqual(before.save.rpg?.earnedSets);
  expect(after.save.rpg?.ranks).toEqual(before.save.rpg?.ranks);
  expect(await authority.claim(after.save.identity+':delta:'+(after.save.delta.matchSeq+1))).toBeUndefined();
  expect(await game.write(before,action(before,recipe))).toBe('stale');
  // An already-worn, otherwise valid recipe succeeds without a second durable write.
  expect(await game.write(after,action(after,recipe))).toBe('applied');
  expect((await game.open()).row).toEqual(after.row);
  expect(await game.write(after,{type:'prepare',postCrownLive:true,courtSideV1:'left',
    args:[false,'patient_defense',undefined,false,bruno]})).toBe('applied');
  const prepared=await game.open();
  expect(preparedLiveSetup(prepared.save.delta,prepared.save.rpg)).toMatchObject({rivalName:bruno,staminaCareerV1:1,courtSideV1:'left'});
  const frozen=await game.open();
  expect(await game.write(frozen,action(frozen,recipe))).toBe('rejected');
  expect((await game.open()).row).toEqual(frozen.row);
});

it('rejects out-of-scope, stale review, and unearned technique recipes without partial equipment changes', async () => {
  const {game}=await open(base);
  await wearComparableSlot(game);
  const before=await game.open();
  const kit=alternativeKit(before.save);
  const recipe:MatchRecipe={kit,plan:'net_pressure',side:'right',technique:'none'};
  const malformed={...recipe,kit:{...recipe.kit,racket:'99:racket:common'}} as unknown as MatchRecipe;
  for (const denied of [
    action(before,recipe,'Arena'),
    action(before,malformed,santi),
    action(before,{...recipe,technique:'rush'},santi),
    action(before,{...recipe,technique:'angle'},santi),
    {...action(before,recipe),career:'previous-save'},
    {...action(before,recipe),seq:before.save.delta.matchSeq-1},
    {...action(before,recipe),archiveRevision:before.save.delta.archive!.revision+1},
  ]) expect(await game.write(before,denied)).toBe('rejected');
  expect((await game.open()).row).toEqual(before.row);

  expect(await game.write(before,{type:'crown-series-start',first:bruno})).toBe('applied');
  const series=await game.open();
  expect(series.save.crownSeries?.active).toBeTruthy();
  expect(await game.write(series,action(series,recipe))).toBe('rejected');
  expect((await game.open()).row).toEqual(series.row);

  const controls = [
    await open(base,false),
    await open(base,true,false),
    await open(fresh),
  ];
  for (const {game:control} of controls) {
    const snap=await control.open();
    expect(await control.write(snap,action(snap,recipe))).toBe('rejected');
    expect((await control.open()).row).toEqual(snap.row);
  }
});

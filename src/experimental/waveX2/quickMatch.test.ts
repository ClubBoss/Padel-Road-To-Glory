import { expect, it } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { clubExhibitionRally } from '../livePractice/clubExhibitionRally';
import { firstServer, matchFormat } from '../livePractice/courtLaw';
import { LiveSet } from '../livePractice/liveSet';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { quickMatchPairs, quickMatchSetup } from './quickMatch';

const opts = { integratedRpgV1: true, integratedDepthPilot: true, staminaCareer: true, crownMastery: true, equipmentMastery: true,
  outfitStyles: true, outfitPacing: true, techniqueMastery: true, athleteDevelopment: 3, clubRevisit: true, economyPilot: true, incremental3: true,
  a633Career: 2, premiumJourney: 3, controlJourney: true, visionLongTerm: 7, rankedRosterPolicy: 2, partnerGrowthV1: 1, upgradeTarget: 2, regionalRotationV1: 1,
  unifiedPremiumTestV1: 1, racketRolesV1: 1, rarityOverlapV1: 1, worldDrawV1: 1, manualServiceCareer: 6, club4ChangeoverV1: 1, unifiedCareerWorldV1: 1 } as const;
const open = async (living: boolean) => {
  const db = new MemoryAuthority(), game = new CandidateCareer(db, true, true, incExtension('phase2-200', 2, 'rpg3', true, true, true, living), true, false, opts);
  return { game, fresh: await game.open(1796800400000) };
};

it.each([[false], [true]])('plays a whole friendly set with a pair of every club already reached and leaves the save alone (living home: %s)', async living => {
  const { game, fresh } = await open(living), { delta, rpg } = fresh.save;
  expect(quickMatchPairs(delta).map(p => p.rival)).toEqual(['Nora & Sam', 'Mia & Leo']);
  expect(quickMatchPairs({ ...delta, cleared: 4 })).toHaveLength(FRONTIERS.flatMap(f => f.ordinaryRivals).length);
  expect(quickMatchPairs({ ...delta, sportResearch: 'durable-arena' })).toEqual([]);
  expect(quickMatchSetup(delta, rpg!, { club: 1, rival: 'Lina & Hugo' }, 'balanced', 'right', 'a')).toBeUndefined();
  for (const cleared of [0, 1, 2, 3, 4]) for (const pair of quickMatchPairs({ ...delta, cleared }).filter(p => cleared === 4 || p.club === cleared)) {
    const loaded = quickMatchSetup({ ...delta, cleared }, rpg!, pair, 'balanced', 'right', 'a');
    expect(loaded, `${cleared} ${pair.rival}`).toBeDefined();
    if (cleared !== 0 && cleared !== 4) continue;
    const set = new LiveSet(firstServer(loaded!.setup), matchFormat(loaded!.setup));
    let last: ReturnType<typeof clubExhibitionRally> | undefined;
    for (let i = 0; i < 200 && !set.winner; i++) { const p = clubExhibitionRally(loaded!, set, i, false, last); for (let t = 0; t < 4000 && !p.result; t++) p.step(null); set.record(p.result!, p.hits); last = p; }
    expect(set.winner).toBeDefined();
  }
  expect((await game.open()).row.payload).toBe(fresh.row.payload);
}, 60_000);

import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { incExtension } from '../incrementalV02/extension';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { ClubhouseTalk } from './ClubhouseTalk';
import { verifiedSetExperience } from './setExperience';
import { clubhouseTalk } from './talkModel';

/** One genuine settled ordinary Live set on a disposable unified career, the same path the rematch scouting test uses. */
async function settledLiveSet() {
  const game = new CandidateCareer(new MemoryAuthority(), true, true, incExtension('phase2-200', 2), true, false, { integratedRpgV1: true,
    integratedDepthPilot: true, staminaCareer: true, crownMastery: true, equipmentMastery: true, outfitStyles: true, outfitPacing: true,
    techniqueMastery: true, athleteDevelopment: 3 });
  const fresh = await game.open(1796800400000);
  expect(await game.write(fresh, { type: 'prepare', args: [false, 'net_pressure', undefined, false, 'Nora & Sam'] })).toBe('applied');
  const prep = await game.open();
  const rec = new LiveMatchRecorder(preparedLiveSetup(prep.save.delta, prep.save.rpg!)!, CONVERGENCE_SCALE);
  while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); }
  const record = rec.build();
  expect(await game.write(prep, { type: 'checkpoint', checkpoint: rec.checkpoint(), finished: record })).toBe('applied');
  expect(await game.settle(record, prep.save.reservation!)).toMatchObject({ status: 'applied' });
  const saved = await game.open();
  return { state: saved.save.delta, record, credit: saved.save.rpg!.earnedSets.at(-1)! };
}

it('turns the verified latest Live set into rival, partner and mentor reactions with a legal counter route', async () => {
  const { state, record, credit } = await settledLiveSet();
  const before = JSON.stringify(state);
  const exp = verifiedSetExperience(state, record, credit)!;
  expect(exp.rival).toBe('Nora & Sam');
  expect(exp.partnerId).toBe(record.setup.partnerId);
  expect(exp.mate.contacts).toBeGreaterThan(0);
  expect(exp.hero.contacts).toBeGreaterThan(0);
  expect(exp.readout.far.lobs).toBeGreaterThan(3);
  expect(exp.counter).toBe('patient_defense');

  const talk = clubhouseTalk(state, false, { live: record, nextRival: 'Nora & Sam', experience: exp });
  const rival = talk.find(m => m.kind === 'rival')!;
  expect(rival.recorded).toContain(`Verified set ${exp.score}: Nora & Sam`);
  expect(rival.recorded).toContain(`${exp.readout.far.lobs} lobs`);
  expect(rival.replies[0].action).toEqual({ kind: 'counter', rival: 'Nora & Sam', plan: 'patient_defense' });
  expect(rival.replies[0].label).toBe('Answer with Defend');

  const mate = talk.find(m => m.kind === 'teammate');
  if (mate) {
    expect(mate.recorded).toContain(`${exp.mate.contacts} contacts`);
    expect(mate.line).not.toBe('“Good set. My arm wants another one.”');
  }
  const mentor = talk.find(m => m.kind === 'mentor')!;
  expect(mentor.replies[0].answer).toContain(`Lobs: ${exp.readout.far.lobs}`);

  // Same rule as rematch scouting: a different credit or a later set is not this career's latest set.
  expect(verifiedSetExperience(state, record, 'unearned')).toBeUndefined();
  expect(verifiedSetExperience({ ...state, matchSeq: state.matchSeq + 1 }, record, credit)).toBeUndefined();
  expect(clubhouseTalk(state, false, { live: record }).find(m => m.kind === 'rival')!.recorded).toBeUndefined();
  expect(JSON.stringify(state)).toBe(before);

  const html = renderToStaticMarkup(<ClubhouseTalk state={state} ru={false} t={en => en}
    routes={{ namespace: 'ns', live: record, credit, nextRival: 'Nora & Sam' }} />);
  expect(html).toContain('data-testid="ct-recorded"');
  expect(clubhouseTalk(state, true, { live: record, experience: exp }).find(m => m.kind === 'rival')!.recorded).toContain('Проверенный сет');
}, 60000);

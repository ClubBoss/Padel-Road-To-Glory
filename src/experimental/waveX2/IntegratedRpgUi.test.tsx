import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CONTROL_RACKET_V1, POWER_RACKET_V1, type RacketChoiceV1 } from '../bplus/racketChoiceV1';
import { freshRpg, type RpgState } from '../../lib/legacies/progression';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { incExtension } from '../incrementalV02/extension';
import { IntegratedLiveBuild, integratedLiveBuildLines } from './IntegratedLiveBuild';
import { LegacyAthlete } from './LegacyAthlete';
import { RacketChoicePanel } from './RacketChoicePanel';

// DISPOSABLE UI FIXTURES: hand-written RPG states that exercise each display branch.
// They are not saves and do not represent earned progression.
const en = (a: string) => a, ru = (_: string, b: string) => b;
const noOp = () => {};
async function delta() {
  const career = new CandidateCareer(new MemoryAuthority(), true, true, incExtension('phase2-200', 2), true);
  return (await career.open(1797000000000)).save.delta;
}
const locked: RpgState = { ...freshRpg(), sets: 1, xp: 12, ranks: { power: 0, agility: 0, control: 0, endurance: 0 } };
const ready: RpgState = { ...locked, ranks: { ...locked.ranks, agility: 1 } };
const equipped: RpgState = { ...ready, sets: 3, xp: 30, learnedNetRush: true, activeNetRush: true };
const athlete = async (rpg: RpgState, integratedRpg: boolean, ruLang = false) => renderToStaticMarkup(
  <LegacyAthlete rpg={rpg} delta={await delta()} disabled={false} ru={ruLang} act={noOp} integratedRpg={integratedRpg} />);
const offer: RacketChoiceV1 = { version: 1, caseIndex: 0, seq: 1, matchId: 'disposable-ui-fixture' } as RacketChoiceV1;

describe('Integrated Sporting RPG candidate UI', () => {
  it('offers Net Rush only in the integrated candidate, with locked, ready and equipped states', async () => {
    expect(await athlete(ready, false)).not.toContain('convergence-net-rush-block');
    expect(await athlete(locked, true)).toContain('Locked · finish a set and raise permanent Agility');
    const r = await athlete(ready, true);
    expect(r).toContain('Ready to learn · free');
    expect(r).toContain('Learn Net Rush · free');
    expect(r).toContain('Manual shots are never changed');
    const e = await athlete(equipped, true);
    expect(e).toContain('Equipped · 1 point in use');
    expect(e).toContain('Unequip · return 1 point');
    expect(await athlete(equipped, true, true)).toContain('Оснащена · занято 1 очко');
  });

  it('shows the mirrored Power model only in the integrated racket choice', () => {
    const integrated = renderToStaticMarkup(<RacketChoicePanel offer={offer} disabled={false} choose={noOp} t={en} integrated />);
    expect(integrated).toContain('Backyard Power racket');
    expect(integrated).toContain('Power the reverse');
    const pilot = renderToStaticMarkup(<RacketChoicePanel offer={offer} disabled={false} choose={noOp} t={en} />);
    expect(pilot).toContain('Backyard Control racket');
    expect(pilot).not.toContain('Backyard Power racket');
  });

  it('lists exactly what the next ordinary Live set executes', () => {
    expect(integratedLiveBuildLines(freshRpg(), undefined, en)).toEqual([]);
    expect(renderToStaticMarkup(<IntegratedLiveBuild rpg={freshRpg()} t={en} />)).toContain('Ordinary shots only');
    const lines = integratedLiveBuildLines({ ...equipped, ranks: { ...equipped.ranks, endurance: 2 } }, POWER_RACKET_V1, en);
    expect(lines[0]).toContain('Backyard Power (+0.20 Power, −0.20 Control)');
    expect(lines.some(l => l.startsWith('Air · Net Rush'))).toBe(true);
    expect(lines.some(l => l.startsWith('Earth · Endurance 2'))).toBe(true);
    expect(lines.some(l => l.startsWith('Water'))).toBe(false);
    expect(integratedLiveBuildLines(freshRpg(), CONTROL_RACKET_V1, ru)[0]).toContain('Backyard Control');
    // An equipped flag without access never claims execution.
    expect(integratedLiveBuildLines({ ...equipped, sets: 0 }, undefined, en)).toEqual([]);
  });
});

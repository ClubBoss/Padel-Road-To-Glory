import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CONTROL_RACKET_V1, CONTROL_RACKET_V2, POWER_RACKET_V1, POWER_RACKET_V2, type RacketChoiceV1 } from '../bplus/racketChoiceV1';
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
    expect(await athlete(locked, true)).toContain('Locked · finish 1 set and reach permanent Agility rank 1');
    const r = await athlete(ready, true);
    expect(r).toContain('Ready to learn · free');
    expect(r).toContain('Learn Net Rush · free');
    expect(r).toContain('Technique mastery never overrides your Manual shot choice');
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

  it('explains what the actual V2 offer trades before the player commits, in EN and RU', () => {
    const now = {...offer,version:2,issuedUnder:'integrated-rpg-v5'} as const;
    const english = renderToStaticMarkup(<RacketChoicePanel offer={now} disabled={false} choose={noOp} t={en} integrated />);
    expect(english).toContain('Backyard Drive');
    expect(english).toContain('Backyard Precision');
    expect(english).toContain('pace on prepared overheads');
    expect(english).toContain('placement after the glass');
    expect(english).toContain('same total stats');
    expect(english).not.toContain('Power the reverse');
    const russian = renderToStaticMarkup(<RacketChoicePanel offer={{...now,selected:CONTROL_RACKET_V2}}
      disabled={false} choose={noOp} t={ru} integrated />);
    expect(russian).toContain('−0,60 силы');
    expect(russian).toContain('+0,60 контроля');
    expect(russian).toContain('после стекла');
    const live = renderToStaticMarkup(<IntegratedLiveBuild rpg={freshRpg()} t={en} racket={POWER_RACKET_V2}/>);
    expect(live).toContain('Backyard Drive (+0.60 Power, −0.60 Control)');
    expect(live).toContain('Quick and title sets use their usual rules.');
    expect(live).not.toContain('Manual shots are never changed');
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

describe('Integrated RPG v3 technique mastery UI', () => {
  const tier3Air: RpgState = { ...equipped, xp: 95, ranks: { ...equipped.ranks, agility: 5 } };
  it('names the current tier, the next permanent rank and its reach, EN and RU', async () => {
    const t1 = await athlete(equipped, true);
    expect(t1).toContain('data-tier="1"');
    expect(t1).toContain('Mastery 1/3 (Air rank 1): unhurried volleys at the net. Next at Air rank 3: also a drop off the back glass');
    const t3 = await athlete(tier3Air, true);
    expect(t3).toContain('Mastery 3/3 (Air rank 5)');
    expect(t3).toContain('Highest tier.');
    expect(await athlete(tier3Air, true, true)).toContain('Мастерство 3/3 (ранг Воздуха 5)');
    // Training effort ranks count as permanent rank (30 and 90 effort).
    const trained: RpgState = { ...equipped, effort: { ...equipped.effort, agility: 90 } };
    expect(await athlete(trained, true)).toContain('Mastery 2/3 (Air rank 3)');
    expect(await athlete(equipped, false)).not.toContain('technique-mastery');
    expect(await athlete(locked, true)).toContain('Mastery 0/3: starts at Air rank 1, rises at 3 and 5.');
  });
  it('labels only the existing provisional Earth reserve in Matchday', async () => {
    expect(await athlete(equipped, true)).not.toContain('technique-earth-rush');
    const earth: RpgState = { ...equipped, ranks: { ...equipped.ranks, endurance: 2 } };
    expect(await athlete(earth, true)).not.toContain('technique-earth-rush');
    const lines = integratedLiveBuildLines(earth, undefined, en);
    expect(lines.find(l => l.startsWith('Air'))).toContain('mastery 1/3');
    expect(lines.find(l => l.startsWith('Earth'))).toContain('under evaluation');
    expect(integratedLiveBuildLines(tier3Air, undefined, en).find(l => l.startsWith('Air'))).toContain('mastery 3/3: also stretched volleys');
  });
});

describe('Live build read against the named pair', () => {
  it('follows the kernel preconditions for the equipped techniques, never a result', async () => {
    const { techniqueRivalLine } = await import('./IntegratedLiveBuild');
    expect(techniqueRivalLine(freshRpg(), 'Lina & Hugo', en)).toBeUndefined(); // nothing equipped
    expect(techniqueRivalLine(equipped, 'Lina & Hugo', en)).toContain('they come forward');
    expect(techniqueRivalLine(equipped, 'Lina & Hugo', en)).toContain('not guaranteed');
    expect(techniqueRivalLine(equipped, 'Nora & Sam', en)).toContain('expect fewer volleys at the net');
    const tier2: RpgState = { ...equipped, xp: 50, ranks: { ...equipped.ranks, agility: 3 } };
    expect(techniqueRivalLine(tier2, 'Nora & Sam', en)).toContain('drop off the back glass');
    expect(techniqueRivalLine(equipped, 'Mia & Leo', ru)).toContain('смешанная пара');
    expect(techniqueRivalLine(equipped, 'Unknown pair', en)).toBeUndefined();
    expect(integratedLiveBuildLines(equipped, undefined, en, 'Lina & Hugo').at(-1)).toContain('Against Lina & Hugo');
  });
});

describe('local ordinary Live stamina explanations', () => {
  it('shows the current effect even at rank zero and does not imply overriding Manual choice', () => {
    const pilot = renderToStaticMarkup(<IntegratedLiveBuild rpg={freshRpg()} t={en} staminaCareer />);
    expect(pilot).toContain('fatigue reduces shot power, movement speed and reach, and shot accuracy');
    expect(pilot).toContain('Manual still follows your shot choice');
    expect(pilot).not.toContain('Manual shots are never changed');
    const russian = renderToStaticMarkup(<IntegratedLiveBuild rpg={freshRpg()} t={ru} staminaCareer />);
    expect(russian).toContain('Высокая выносливость замедляет расход запаса');
    const legacy = renderToStaticMarkup(<IntegratedLiveBuild rpg={freshRpg()} t={en} />);
    expect(legacy).not.toContain('Higher Endurance spends less stamina');
  });
});

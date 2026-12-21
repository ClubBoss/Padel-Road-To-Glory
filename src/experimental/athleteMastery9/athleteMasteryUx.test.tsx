import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { freshRpg, learnTechniqueV1, toggleTechniqueV1, type RpgState } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { LegacyAthlete } from '../waveX2/LegacyAthlete';
import { AthleteSpecializationCard, MatchdayTechniqueStrip, deriveAthleteArchetype } from './AthleteSpecializationCard';
import { InteractiveTalentTree } from './InteractiveTalentTree';
import { TECHNIQUE_ADMITTED_IDS_V1, TECHNIQUE_PROFILE_V1 } from './techniqueRegistryV1';

const t = (en: string) => en;
const noop = () => {};

const baseRpg: RpgState = {
  ...freshRpg(),
  techniqueProfileV1: TECHNIQUE_PROFILE_V1,
  xp: 160,
  sets: 4,
  earnedSets: ['ordinary-1', 'ordinary-2', 'ordinary-3', 'ordinary-4'],
  techniqueOrdinaryMatch: 'ordinary-1',
  ranks: { power: 2, agility: 2, control: 1, endurance: 0 },
};

describe('Athlete Mastery, Interactive Talent Tree & Sporting Feedback UX', () => {
  it('Priority 1: renders visual constellation tree with 4 roots, 5 evidenced nodes, 2 planned-only nodes, and 3-slot loadout dock', () => {
    const learned = learnTechniqueV1(baseRpg, 'flat_drive');
    const equipped = toggleTechniqueV1(learned, 'flat_drive');
    const html = renderToStaticMarkup(
      <InteractiveTalentTree rpg={equipped} ru={false} locked={false} act={noop} />,
    );
    expect(html).toContain('data-testid="ordinary-technique-tree-v1"');
    expect(html).toContain('data-testid="am9-talent-constellation"');
    expect(html).toContain('data-testid="am9-loadout-dock"');
    for (const ax of ['power', 'agility', 'control', 'endurance']) {
      expect(html).toContain(`data-testid="am9-root-${ax}"`);
    }
    for (const id of TECHNIQUE_ADMITTED_IDS_V1) {
      expect(html).toContain(`data-testid="am9-map-node-${id}"`);
      expect(html).toContain(`data-testid="ordinary-technique-${id}"`);
    }
    // Future planned-only nodes are shown clearly without action buttons
    expect(html).toContain('data-testid="ordinary-technique-reset_lob"');
    expect(html).toContain('data-testid="ordinary-technique-patient_bandeja"');
    expect(html).not.toContain('ordinary-technique-reset_lob-action');
    expect(html).not.toContain('ordinary-technique-patient_bandeja-action');
    expect(html).toContain('1/3');
    expect(html).toContain('Unequip · return 1 point');
  });

  it('Priority 2: distinguishes permanent ranks from gear bonuses and derives truthful specialization archetype', () => {
    const delta = createArchiveCareer(1797000000000, 'sport-stable');
    const fireOnly: RpgState = { ...baseRpg, ranks: { power: 3, agility: 0, control: 0, endurance: 0 } };
    expect(deriveAthleteArchetype(fireOnly, false).family).toBe('power');
    expect(deriveAthleteArchetype(baseRpg, false).family).toBe('hybrid');

    const html = renderToStaticMarkup(
      <AthleteSpecializationCard rpg={fireOnly} delta={delta} ru={false} t={t} />,
    );
    expect(html).toContain('data-testid="am9-specialization-card"');
    expect(html).toContain('data-testid="am9-permanent-vs-gear"');
    expect(html).toContain('data-testid="am9-rank-gear-legend"');
    expect(html).toContain('Permanent rank (unlocks techniques)');
    expect(html).toContain('Worn item bonuses (do not unlock techniques)');
    expect(html).toContain('data-testid="am9-compare-path-fire"');
    expect(html).toContain('data-testid="am9-compare-path-air"');
  });

  it('Priority 4 & 5: shows next technique unlock hint on LegacyAthlete axis and renders MatchdayTechniqueStrip', () => {
    const delta = createArchiveCareer(1797000000000, 'sport-stable');
    const oneShortPower: RpgState = {
      ...baseRpg,
      ranks: { power: 1, agility: 0, control: 0, endurance: 0 },
    };
    const athleteHtml = renderToStaticMarkup(
      <LegacyAthlete rpg={oneShortPower} delta={delta} disabled={false} ru={false} act={noop} />,
    );
    expect(athleteHtml).toContain('data-testid="am9-axis-unlock-power"');
    expect(athleteHtml).toContain('Flat Drive');
    for (const unavailable of [
      renderToStaticMarkup(<LegacyAthlete rpg={{...oneShortPower,techniqueOrdinaryMatch:'missing'}} delta={delta} disabled={false} ru={false} act={noop} />),
      renderToStaticMarkup(<LegacyAthlete rpg={oneShortPower} delta={delta} disabled ru={false} act={noop} />),
    ]) expect(unavailable).not.toContain('am9-axis-unlock-power');

    const active = toggleTechniqueV1(learnTechniqueV1(baseRpg, 'flat_drive'), 'flat_drive');
    const matchdayHtml = renderToStaticMarkup(
      <MatchdayTechniqueStrip rpg={active} ru={false} t={t} />,
    );
    expect(matchdayHtml).toContain('data-testid="am9-matchday-techniques"');
    expect(matchdayHtml).toContain('Flat Drive');
    expect(matchdayHtml).toContain('1/3');
  });
});

it('continues a Flat-Drive-only athlete to the same named ordinary Live preparation without a second CTA', async () => {
  const { CandidateCareer } = await import('../liveSettlement/candidateCareer');
  const { MemoryAuthority } = await import('../liveSettlement/authority');
  const { incExtension } = await import('../incrementalV02/extension');
  const { WaveX2Matchday } = await import('../waveX2/WaveX2Matchday');
  const { matchIntent } = await import('../waveX2/waveX2Model');
  const { ordinaryTechniquePreparation } = await import('../waveX2/ordinaryTechniqueReview');
  const authority = new MemoryAuthority();
  const career = new CandidateCareer(authority,true,true,incExtension('phase2-200',2),true);
  const opened = await career.open(1797000000000);
  const delta = {...opened.save.delta, matchSeq:4};
  const intent = matchIntent(delta,{kind:'ordinary',name:'Nora & Sam'})!;
  const flat = toggleTechniqueV1(learnTechniqueV1(baseRpg, 'flat_drive'), 'flat_drive');
  const target = ordinaryTechniquePreparation(delta,flat,intent,'net_pressure','right');
  expect(target).toMatchObject({rival:'Nora & Sam',plan:'net_pressure',side:'right'});
  expect(ordinaryTechniquePreparation(delta,{...flat,techniqueOrdinaryMatch:'missing'},intent,'net_pressure','right')).toBeUndefined();
  const render = (change: Partial<Parameters<typeof WaveX2Matchday>[0]>={}) =>
    renderToStaticMarkup(<WaveX2Matchday playtest living liveOnly clubhouse integratedSporting premiumProgram
      state={delta} plan="net_pressure" disabled={false} pending={false} canPlayLive={false}
      intent={intent} formation={{side:'right',select:noop}} onReviewTechniques={noop} livePairRpg={flat} ru={false} t={t}
      onSelectPlan={noop} onPlay={noop} onQuick={noop} onStartLive={noop} onCanonical={noop}
      onDiscard={noop} onRecover={noop} onStartTour={noop} onCancelTour={noop} {...change}/>);
  const markup = render();
  expect(markup).toContain('am9-matchday-techniques');
  expect(markup).toContain('Flat Drive');
  expect(markup.match(/wx-matchday-review-techniques/g)).toHaveLength(1);
  expect(markup).not.toContain('am9-matchday-edit-tree');
  for (const blocked of [
    {disabled:true}, {pending:true}, {integratedSporting:false}, {intent:{...intent,live:false}},
    {livePairRpg:{...flat,sets:1}}, {intent:{...intent,champion:true}}, {livePairRpg:freshRpg()},
  ]) expect(render(blocked)).not.toContain('am9-matchday-techniques');
  expect(await authority.read(opened.row.careerId)).toEqual(opened.row);
});

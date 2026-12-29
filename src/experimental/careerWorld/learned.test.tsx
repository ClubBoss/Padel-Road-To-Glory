import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { availableSp, freshRpg, learnTechniqueV1, type RpgState } from '../../lib/legacies/progression';
import { OrdinaryTechniqueTree } from '../talentV03/OrdinaryTechniqueTree';
import { createArchiveCareer } from '../v10g/sportFirst';
import { PointAllocationReview, pointAllocationPreview } from '../waveX2/PointAllocationReview';
import { aimAgain } from './courtWords';

vi.mock('./flag', async original => ({ ...await original<typeof import('./flag')>(), careerWorldPage: () => true }));
vi.mock('../premiumVisualPilot/flag', async original => ({ ...await original<typeof import('../premiumVisualPilot/flag')>(), usePremiumVisualPilot: () => true }));
const ready: RpgState = { ...freshRpg(), techniqueProfileV1: 'ordinary-techniques-v1', xp: 160, sets: 1, earnedSets: ['ordinary-one'], techniqueOrdinaryMatch: 'ordinary-one', ranks: { power: 2, agility: 1, control: 1, endurance: 0 } };

it('says that a technique is learned even when no point is free to equip it', () => {
  const broke = { ...(['flat_drive', 'net_rush', 'soft_angle'] as const).reduce(learnTechniqueV1, ready), xp: 25 };
  const html = renderToStaticMarkup(<OrdinaryTechniqueTree rpg={broke} ru={false} locked={false} act={() => {}} />);
  expect(html).toContain('Learned · needs a point');
  expect(html).toContain('Your next point puts it on court'); expect(html).toMatch(/<progress[^>]*max="\d+"/);
  expect(renderToStaticMarkup(<OrdinaryTechniqueTree rpg={{ ...ready, xp: 25 }} ru={false} locked={false} act={() => {}} />)).not.toContain('Learned · needs a point');
});
it('says under a technique where it stands, not a code', () => {
  const html = renderToStaticMarkup(<OrdinaryTechniqueTree rpg={ready} ru={false} locked={false} act={() => {}} />);
  expect(html).toContain('Learn free'); expect(html).toContain('Agility rank 2'); expect(html).not.toMatch(/am9-map-meta x2-num">(T\d\/3|\d\/\d|2\+2)</);
});
it('warns before the last point a technique could use', () => {
  const learned = learnTechniqueV1(ready, 'flat_drive'), last = { ...learned, xp: [...Array(400).keys()].find(xp => availableSp({ ...learned, xp }) === 1)! };
  const review = (rpg: RpgState) => renderToStaticMarkup(<PointAllocationReview choice={pointAllocationPreview(rpg, createArchiveCareer(1, 'sport-stable'), 'power')!} t={(en: string) => en} onInvest={() => {}} onKeep={() => {}} />);
  expect(review(last)).toContain('Keep it to put Flat Drive on court.');
  expect(review({ ...last, techniqueOrdinaryMatch: undefined } as RpgState)).not.toContain('allocate-technique-waiting');
});
it('names the thumb that aims', () => { expect([aimAgain(false), aimAgain(true)]).toEqual(['Hold right to aim again', 'Hold left to aim again']); });

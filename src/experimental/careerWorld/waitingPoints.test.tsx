import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { creditSet, freshRpg, availableSp } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { FundedTrainers } from '../incrementalV02/IncHomePanel';
import { LivingResult } from '../waveX2/LivingResult';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';

const flag = vi.hoisted(() => ({ world: true }));
vi.mock('./flag', async load => ({ ...await load<typeof import('./flag')>(), careerWorldPage: () => flag.world }));
vi.mock('../visualWorld/visualWorldAssets', async load => ({ ...await load<typeof import('../visualWorld/visualWorldAssets')>(), unifiedAlphaVisualWorldEnabled: () => true }));
beforeEach(() => { flag.world = true; });
afterEach(() => vi.restoreAllMocks());

const noOp = () => {};
const actions = { t: (en: string) => en, ru: false, busy: false, equipFailed: false, nextLive: true, onEquip: noOp, onViewGear: noOp, onRematch: noOp, onTrain: noOp, onNext: noOp, onHome: noOp };
const title: WaveXRewardInfo = { source: 'live', scoreLabel: '0–2', rival: 'Inez & Dani', won: false, champion: true, cashCents: 672, xp: 10 };
let rpg = freshRpg();
for (let i = 0; i < 6; i++) rpg = creditSet(rpg, { id: `set-${i}`, won: i % 2 === 0 });
const view = (over: object = {}) => renderToStaticMarkup(<LivingResult {...actions} clubhouse preserveLossTraining state={createArchiveCareer(1000, 'sport-stable')}
  reward={title} athleteRpg={rpg} canSpendDevelopmentPoint onDevelopment={noOp} {...over} />);

it('a lost title set says how many earned points are still waiting, with one button to use them', () => {
  const free = availableSp(rpg), html = view();
  expect(free).toBeGreaterThan(1);
  expect(html).toContain(`${free} development points to use`);
  expect(html.match(/data-testid="result-development"/g)).toHaveLength(1);
});

it('stays silent after a win, with nothing to use, and outside Career World', () => {
  expect(view({ reward: { ...title, won: true } })).not.toContain('to use');
  expect(view({ athleteRpg: freshRpg(), canSpendDevelopmentPoint: false })).not.toContain('to use');
  flag.world = false;
  expect(view()).not.toContain('to use');
});

it('names every trainer one tap of funding raised', () => {
  const html = renderToStaticMarkup(<FundedTrainers levels={[['power', 1, 3], ['computer', 1, 2]]} />);
  expect(html).toContain('power trainer, level 1 to 3');
  expect(html).toContain('computer trainer, level 1 to 2');
});

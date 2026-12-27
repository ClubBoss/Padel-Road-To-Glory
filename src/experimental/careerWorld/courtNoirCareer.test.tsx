import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDelta } from '../w19/deltaEngine';
import { freshCareerBlock } from '../careerReputation/model';
import { freshInc } from '../incrementalV02/state';
import { freshWorldBlock } from './model';
import { CareerRoad } from './CareerRoad';
import { CareerGoal } from './CareerWorld';
import { StoryBoard } from './StoryBoard';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';

const t = (en: string, _ru: string) => en;
const tRu = (_en: string, ru: string) => ru;

const makeState = (patch: Partial<ReturnType<typeof createDelta>> = {}) => {
  const state = { ...createDelta(0), ...patch };
  const inc = { ...freshInc(state), career: freshCareerBlock(), world: freshWorldBlock(state) };
  return { state, inc };
};

describe('Court Noir Career World convergence', () => {
  it('renders current club and chapter stage pill on CareerRoad in EN and RU', () => {
    const { state, inc } = makeState();
    const enHtml = renderToStaticMarkup(
      <CareerRoad state={state} inc={inc} seen={0} onScene={() => {}} onRivals={() => {}} ru={false} />,
    );
    const ruHtml = renderToStaticMarkup(
      <CareerRoad state={state} inc={inc} seen={0} onScene={() => {}} onRivals={() => {}} ru={true} />,
    );
    expect(enHtml).toContain('data-testid="cw-road-stage"');
    expect(enHtml).toContain('Municipal Club');
    expect(enHtml).toContain('Ch. 1/12');
    expect(ruHtml).toContain('Глава 1/12');
  });

  it('uses concise sporting CTA labels in English while preserving Russian', () => {
    const { state, inc } = makeState();
    const titleGoal: HorizonGoal = {
      id: 'club-title',
      term: 'season',
      route: 'match',
      title: ['Win the Municipal Club title set', 'Выиграйте титульный сет'],
      have: 2,
      need: 3,
    };
    const enHtml = renderToStaticMarkup(
      <CareerGoal state={state} inc={inc} next={titleGoal} onNext={() => {}} t={t} ru={false} />,
    );
    const ruHtml = renderToStaticMarkup(
      <CareerGoal state={state} inc={inc} next={titleGoal} onNext={() => {}} t={tRu} ru={true} />,
    );
    expect(enHtml).toContain('Play title set');
    expect(ruHtml).toContain('Вперёд');
  });

  it('keeps all 16 achievement shelves accessible while separating unstarted shelves once progress exists', () => {
    const { state, inc } = makeState({ matchSeq: 3, wins: 2, cleared: 1 });
    const html = renderToStaticMarkup(
      <StoryBoard state={state} inc={inc} seen={1} tab="feats" onTab={() => {}} onScene={() => {}} ru={false} />,
    );
    expect(html.match(/data-testid="cw-shelf-/g)?.length).toBe(16);
    expect(html).toContain('data-testid="cw-shelves-unstarted"');
  });
});

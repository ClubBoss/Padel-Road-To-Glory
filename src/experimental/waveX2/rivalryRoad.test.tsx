import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { createArchiveCareer } from '../v10g/sportFirst';
import { LivingCareerHeader } from './LivingCareerHeader';
import { rivalryRoad } from './rivalryRoad';
import { matchIntent, venueName } from './waveX2Model';

const state = createArchiveCareer(1000, 'sport-stable');
const en = (a: string) => a;
const ru = (_a: string, b: string) => b;

it('puts the next club and genuine earned title around the existing current header, without adding a button', () => {
  expect(rivalryRoad(state, false, en).earned).toBeUndefined();
  const started = { ...state, cleared: 1 };
  const html = renderToStaticMarkup(<LivingCareerHeader clubhouse livingV05 state={started} ru={false} t={en} disabled={false} onGoPlay={() => {}} />);
  const earned = html.indexOf('data-testid="wx-road-earned"');
  const current = html.indexOf('data-testid="wx-stage-requirement"');
  const next = html.indexOf('data-testid="wx-road-payoff"');
  expect(earned).toBeGreaterThan(-1);
  expect(current).toBeGreaterThan(earned);
  expect(next).toBeGreaterThan(current);
  expect(html).toContain(venueName(FRONTIERS[0]!.name, false));
  expect(html).toContain(venueName(FRONTIERS[2]!.name, false));
  expect(html.match(/<button/g)).toHaveLength(1);
  const legacy = renderToStaticMarkup(<LivingCareerHeader state={started} ru={false} t={en} disabled={false} onGoPlay={() => {}} />);
  expect(legacy).not.toContain('wx-road-payoff');
});

it('keeps qualification, earned medals, remaining cups and optional tours distinct in RU', () => {
  const arena = { ...state, cleared: FRONTIERS.length, localWins: 0 };
  expect(rivalryRoad(arena, true, ru).payoff).toEqual({
    label: 'После отбора на Арене', name: 'Кубки арены',
  });
  const qualified = { ...arena, localWins: 2, arenaMedals: ['glass'] as ('glass' | 'overhead' | 'precision')[] };
  expect(rivalryRoad(qualified, true, ru)).toMatchObject({
    earned: { name: 'Кубок стекла' }, payoff: { name: 'Кубок смэша · Кубок точности' },
  });
  const all = { ...qualified, arenaMedals: ['glass', 'overhead', 'precision'] as typeof qualified.arenaMedals };
  expect(rivalryRoad(all, true, ru).payoff?.name).toBe('Тур стилей или мастерства');
  const active = { ...all, tour: { completed: { styles: 0, mastery: 0 }, active: { format: 'mastery' as const, rounds: [] } } };
  const before = structuredClone(active);
  expect(rivalryRoad(active, true, ru).payoff?.label).toBe('Ещё не выигранные раунды тура');
  expect(active).toEqual(before);
});

it('keeps the exact next pair and real club together using the existing Matchday study', () => {
  const before = structuredClone(state);
  const intent = matchIntent(state, {kind: 'ordinary', name: 'Nora & Sam'});
  const render = (opts: Partial<Parameters<typeof LivingCareerHeader>[0]> = {}) => renderToStaticMarkup(
    <LivingCareerHeader clubhouse state={state} intent={intent} ru={false} t={en} disabled={false} onGoPlay={() => {}} {...opts}/>);
  for (const [isRussian, t] of [[false,en],[true,ru]] as const) {
    const markup = render({ru:isRussian,t});
    const scene = markup.indexOf('data-testid="wx-career-venue-window"');
    const title = markup.indexOf('data-testid="wx-living-destination"');
    const rivals = markup.indexOf('data-testid="wx-career-next-art"');
    const progress = markup.indexOf('data-testid="wx-stage-requirement"');
    expect(scene).toBeGreaterThan(0);
    expect(title).toBeGreaterThan(scene);
    expect(rivals).toBeGreaterThan(title);
    expect(progress).toBeGreaterThan(rivals);
    expect(markup).toContain('municipal-club-original-study.svg');
    expect(markup).toContain('Nora &amp; Sam');
    expect(markup.match(/data-testid="wx-career-play"/g)).toHaveLength(1);
  }
  for (const opts of [{clubhouse:false},{intent:null},{state:{...state, cleared:FRONTIERS.length}}])
    expect(render(opts)).not.toContain('data-testid="wx-career-venue-window"');
  expect(state).toEqual(before);
});

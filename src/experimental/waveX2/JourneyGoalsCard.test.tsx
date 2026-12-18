import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { DevelopmentJourney } from './JourneyGoalsCard';

describe('development journey card', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  const render = (ru: boolean) => renderToStaticMarkup(
    <DevelopmentJourney state={state} ru={ru} t={(en, local) => ru ? local : en} />);
  it('is read-only and localized', () => {
    const en = render(false), ru = render(true);
    expect(en).toContain('data-testid="wx-development-journey"');
    expect(en).toContain('Win your first set');
    expect(en).not.toContain('<button');
    expect(ru).toContain('Выиграть первый сет');
  });
  it('offers a one-tap free drill only when the existing Home action can run', () => {
    const t = (en: string) => en;
    const withAction = renderToStaticMarkup(<DevelopmentJourney state={state} ru={false} t={t} onTrain={() => {}} />);
    expect(withAction).toContain('data-testid="wx-journey-train-lift-weakest"');
    expect(renderToStaticMarkup(<DevelopmentJourney state={state} ru={false} t={t} />)).not.toContain('<button');
  });
});

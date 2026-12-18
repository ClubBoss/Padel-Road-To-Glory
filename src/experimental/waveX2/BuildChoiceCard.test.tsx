import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BuildChoiceCard } from './BuildChoiceCard';

const render = (choice?: 'power' | 'agility', ru = false, extra = {}) => renderToStaticMarkup(
  <BuildChoiceCard choice={choice} onChoose={() => {}} ru={ru} t={(en, local) => ru ? local : en} {...extra} />);

describe('build choice card', () => {
  it('asks first, then shows one real situation and one counterexample per build with admitted practice links', () => {
    expect(render()).not.toContain('wx-build-helps');
    const power = render('power');
    expect(power).toContain('data-testid="wx-build-helps"');
    expect(power).toContain('rehearsal=overhead');
    expect(power).toContain('specialize=power');
    expect(power).toContain('rehearsal=glass');
    expect(power).toContain('compare running speed, not who wins');
    const agility = render('agility', true);
    expect(agility).toContain('rehearsal=glass');
    expect(agility).toContain('specialize=agility');
    expect(agility).toContain('более быстрый смэш тоже может уйти в аут');
  });
  it('offers drill and kit actions only when the existing actions are available', () => {
    expect(render('power')).not.toContain('wx-build-drill');
    expect(render('power', false, { onTrain: () => {}, onGear: () => {} })).toContain('wx-build-gear');
    expect(render('power', false, { onTrain: () => {} })).toContain('wx-build-drill');
  });
});

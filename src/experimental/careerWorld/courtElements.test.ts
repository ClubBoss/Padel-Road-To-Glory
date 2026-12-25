import { describe, expect, it } from 'vitest';
import { TECHNIQUE_IDS_V1 } from '../athleteMastery9/techniqueRegistryV1';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import type { PracticeEvent } from '../livePractice/simulation';
import { ELEMENT_LOOK, leadingElement, strokeElement } from './courtElements';
import { CourtSpectacle } from './courtSpectacle';

const stroke = (more: object = {}, speed = 15) => ({ kind: 'stroke', tick: 1, actor: 'alex', action: 'forehand', x: 1, y: 1, z: 3, speed, incoming: 8, ...more } as unknown as Extract<PracticeEvent, { kind: 'stroke' }>);
const at = (x: number, z: number) => ({ mode: 'world-3d' as const, x, y: 1, z });
const frame = { actors: [], ball: { visible: true, position: at(1, 2), trail: [at(1, 2), at(1, 2.2), at(1, 2.4)], trailColor: '#fef08a' } } as unknown as MatchRenderFrame;
const floor = { kind: 'surface', surface: 'floor', x: 2, y: 0, z: -5 } as unknown as PracticeEvent;

describe('elements on court', () => {
  it('gives every learned technique an element and an ordinary stroke none', () => {
    for (const technique of TECHNIQUE_IDS_V1) expect(ELEMENT_LOOK[strokeElement(stroke({ technique }))!]).toBeDefined();
    expect(new Set(TECHNIQUE_IDS_V1.map(technique => strokeElement(stroke({ technique }))))).toEqual(new Set(['fire', 'air', 'water', 'earth']));
    expect(strokeElement(stroke())).toBeUndefined();
  });

  it('speaks of an element of the athlete only when the talents clearly lean', () => {
    expect(leadingElement({ power: 5, agility: 3, control: 0 })).toBe('fire');
    expect(leadingElement({ power: 0, agility: 1, control: 4 })).toBe('water');
    expect(leadingElement({ power: 4, agility: 3, control: 4 })).toBeUndefined();
    expect(leadingElement()).toBeUndefined();
  });

  it('colours the flight of a technique, tints a stroke of a leaning athlete, and lets the next stroke end it', () => {
    const s = new CourtSpectacle(0, 'air');
    s.event(stroke({ technique: 'flat_drive' }), false);
    expect(s.dress(frame, false).ball.trailColor).toBe(ELEMENT_LOOK.fire.trail);
    expect(s.dress(frame, false).ball.position).toEqual(frame.ball.position);
    s.event(stroke(), false);
    expect(s.dress(frame, false).ball.trailColor).toBe(ELEMENT_LOOK.air.trail);
    s.event(stroke({ actor: 'mia' }), false);
    expect(s.dress(frame, false).ball.trailColor).toBe('#fef08a');
  });

  it('fades out by itself, and with reduced motion only the colour of the trail stays', () => {
    const s = new CourtSpectacle(0), calm = new CourtSpectacle(0);
    s.event(stroke({ technique: 'soft_angle' }), false); s.event(floor, false);
    expect(s.moving).toBe(true);
    for (let i = 0; i < 120; i++) { s.advance(16); s.dress(frame, false); }
    expect(s.moving).toBe(false);
    calm.event(stroke({ technique: 'soft_angle' }), true); calm.event(floor, true); calm.advance(100);
    expect(calm.dress(frame, true).ball.trailColor).toBe(ELEMENT_LOOK.water.trail);
    expect(calm.moving).toBe(false);
  });
});

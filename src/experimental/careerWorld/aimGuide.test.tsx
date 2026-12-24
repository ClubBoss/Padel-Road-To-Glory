import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AimDial, cornerLegend, towardCorner } from './aimGuide';
import { planRecord, type WorldBlock } from './model';

const at = (deg: number, r = 1) => ({ x: r * Math.sin(deg * Math.PI / 180), z: -r * Math.cos(deg * Math.PI / 180) });
describe('Career World aim guide', () => {
  it('marks the four diagonals near the edge, not the straight lines, the sides or a short drag', () => {
    for (const deg of [30, 45, 60, 135, -45, -135]) expect(towardCorner(at(deg)), String(deg)).toBe(true);
    for (const deg of [0, 15, 80, 90, 180, -90]) expect(towardCorner(at(deg)), String(deg)).toBe(false);
    expect(towardCorner(at(45, .5))).toBe(false);
  });
  it('never teaches a drag straight up, in either language', () => {
    for (const ru of [false, true]) expect(cornerLegend(ru).short).not.toMatch(/[↑↓]/);
    expect(cornerLegend(true).help).toContain('по диагонали');
    expect(renderToStaticMarkup(<AimDial />).match(/<path/g)).toHaveLength(4);
  });
});
describe('balance by plan', () => {
  const world = (rivals: unknown) => ({ rivals }) as WorldBlock;
  it('adds saved sets over all pairs, keeps an untried plan empty and waits for five sets', () => {
    expect(planRecord(world({ A: { plans: { balanced: [2, 2] } } }))).toBeUndefined();
    expect(planRecord(world({ A: { plans: { balanced: [1, 2] } }, B: { plans: { balanced: [0, 1], net_pressure: [2, 0] } } })))
      .toEqual([{ plan: 'balanced', won: 1, lost: 3 }, { plan: 'net_pressure', won: 2, lost: 0 }, { plan: 'patient_defense', won: 0, lost: 0 }]);
  });
});

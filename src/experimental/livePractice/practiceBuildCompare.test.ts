import { describe, expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { practiceRehearsal, practiceRehearsalHref, PRACTICE_FEEDS, practiceBuildChoice, buildRehearsalSetup, PRACTICE_BUDGET } from './practiceRehearsal';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint } from './simulation';

const url = (href: string) => {
  const [pathname, search] = href.split('?');
  return { pathname: pathname!, search: search!, searchParams: new URLSearchParams(search) };
};
const href = url(practiceRehearsalHref('overhead', 'en', 'power'));

describe('unrewarded matched build practice', () => {
  it('admits only the exact standalone comparison route and rejects career, flags, and duplicate choices', () => {
    expect(practiceRehearsal(href.pathname, href.searchParams, false, 'early')).toBe('overhead');
    expect(practiceBuildChoice(href.pathname, href.searchParams, false, 'early')).toBe('power');
    expect(practiceBuildChoice(href.pathname, href.searchParams, false, 'intermediate')).toBeUndefined();
    expect(practiceBuildChoice(href.pathname, href.searchParams, false, 'career')).toBeUndefined();
    expect(practiceBuildChoice(href.pathname, href.searchParams, true, 'early')).toBeUndefined();
    expect(practiceBuildChoice('/career/live', href.searchParams, false, 'early')).toBeUndefined();
    for (const extra of ['specialize=power','entry=career','savekey=foreign','upgrade=all','softAngleA1=adaptive','mode=set','near=net_pressure','build=power','seed=37','setup=early']) {
      expect(practiceBuildChoice(href.pathname, new URLSearchParams(href.search + '&' + extra), false, 'early')).toBeUndefined();
    }
    expect(practiceBuildChoice(href.pathname, new URLSearchParams(href.search.replace('power','unknown')), false, 'early')).toBeUndefined();
    const ordinary = url(practiceRehearsalHref('overhead', 'ru'));
    expect(practiceRehearsal(ordinary.pathname, ordinary.searchParams, false, 'intermediate')).toBe('overhead');
    expect(practiceBuildChoice(ordinary.pathname, ordinary.searchParams, false, 'intermediate')).toBeUndefined();
  });

  it('spends equal fixture budget on distinct permanent axes, leaving every other athlete and rule unchanged', () => {
    const base = stageSetup('early').setup;
    const power = buildRehearsalSetup(base, 'power');
    const agility = buildRehearsalSetup(base, 'agility');
    for (const [key, setup] of [['power',power],['agility',agility]] as const) {
      expect(setup).toEqual({...base, athletes: [
        {...base.athletes[0],
          permanent: {...base.athletes[0].permanent, [key]: base.athletes[0].permanent[key] + PRACTICE_BUDGET},
          effective: {...base.athletes[0].effective, [key]: base.athletes[0].effective[key] + PRACTICE_BUDGET}},
        ...base.athletes.slice(1),
      ]});
    }
  });

  it('uses real existing motion and contact: Power sends the matched overhead faster; Agility chases the glass feed faster', () => {
    const run = (drill: 'overhead' | 'glass', choice: 'power' | 'agility') => {
      const setup = buildRehearsalSetup(stageSetup('early').setup, choice);
      const p = new PracticePoint(PRACTICE_FEEDS[drill], undefined, setup.styles, physicalBuildsV1(setup),
        'near', undefined, RACKET_COORDINATION_V1);
      let peak = 0;
      while (p.tick < 1800 && !p.result) {
        p.step(null);
        if (!p.events.some(e => e.kind === 'stroke' && e.actor === 'alex')) peak = Math.max(peak, Math.hypot(p.athletes[0].vx,p.athletes[0].vz));
      }
      const shot = p.events.find(e=>e.kind==='stroke' && e.actor==='alex');
      if (!shot || shot.kind !== 'stroke') throw Error('No actual Alex stroke');
      expect(p.result).toBeDefined();
      expect(replayPoint(p.replayData()).events).toEqual(p.events);
      return { shot, peak, seed: p.seed };
    };
    const power = run('overhead','power');
    const agility = run('overhead','agility');
    expect(power.seed).toBe(agility.seed);
    expect([power.shot.tick,power.shot.x,power.shot.z,power.shot.incoming]).toEqual([agility.shot.tick,agility.shot.x,agility.shot.z,agility.shot.incoming]);
    expect(power.shot.action).toBe('smash');
    expect(power.shot.speed).toBeGreaterThan(agility.shot.speed);
    const powerGlass = run('glass','power');
    const agileGlass = run('glass','agility');
    expect(powerGlass.shot.offGlass && agileGlass.shot.offGlass).toBe(true);
    expect(agileGlass.peak).toBeGreaterThan(powerGlass.peak);
  });
});

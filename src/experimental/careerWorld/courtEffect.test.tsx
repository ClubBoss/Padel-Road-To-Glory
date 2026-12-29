import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { TECHNIQUE_IDS_V1 } from '../athleteMastery9/techniqueRegistryV1';
import type { IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { axis, reachOf, speedOf } from '../livePractice/simulation';
import { PLAN_EDGE_SKILL } from '../livePractice/courtLaw';
import { rivalKit } from '../livePractice/kitLaw';
import { CONVERGENCE_SCALE, setupBuilds } from '../livePractice/sportingSetup';
import { lockDeltaTactic, prepareDeltaMatch } from '../w19/deltaEngine';
import { courtDuel, courtForm, formOf, ordinaryAthlete } from './courtNumbers';
import { CourtBars, CourtDuel, courtValue, scoutFormRead, duelBarValues, scoutAxisLeads, DrillEffect, KitEffect, gearGives, TechniqueCourt } from './CourtEffect';

const saves = new Map<number, IncSave>(), t = (en: string) => en;
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 70, 'mixed', (s, n) => { if ([8, 30, 70].includes(n)) saves.set(n, s); }, [8, 30, 70], .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true });
}, 90_000);
const flat = (v: number) => ({ power: v, agility: v, control: v });

describe('Court effect uses the match itself', () => {
  it('shows exactly the athlete the next Live set freezes', async () => {
    for (const [n, crown] of [[8, false], [30, false], [70, true]] as const) {
      const s = saves.get(n)!, authority = new MemoryAuthority();
      await authority.adopt(CANDIDATE_SLOT, encodeCandidate(s));
      const game = newGame(authority, 'rpg3', false, false, 2, true, true, true, true), start = await game.open(BASE_SEED);
      const rival = prepareDeltaMatch(s.delta, false, 'balanced').draft!.rivalName;
      const ready = await game.writeSnapshot(start, { type: 'prepare', args: [false, 'balanced', undefined, undefined, rival], courtSideV1: 'left', ...(crown ? { postCrownLive: true } : {}) } as never);
      if (ready.status !== 'applied') throw Error(`${n}: ${ready.status}`);
      const setup = preparedLiveSetup(ready.snapshot.save.delta, ready.snapshot.save.rpg)!, build = setupBuilds(setup, CONVERGENCE_SCALE), me = ordinaryAthlete(s.delta, s.rpg);
      expect(setup.kitLawV1).toMatchObject({ bare: me.axes, points: me.gear });
      const duel = courtDuel(s.delta, s.rpg, { rival, plan: 'balanced', title: false })!;
      expect(setup.courtLawV1).toBe(1); expect(setup.shotSkillV1).toBe(1);
      const worn = rivalKit(setup.frontierIndex, false); // The match weighs the rivals' kit against ours; the screen gives it to them. Same distance.
      const own = { ...build.alex!, agility: build.alex!.agility + worn - PLAN_EDGE_SKILL[setup.styles.far][setup.styles.near] }; // The plan is the pair's answer, not an attribute.
      expect(duel.me.run).toBeCloseTo(speedOf({ build: own }), 9);
      expect(duel.me.reach).toBeCloseTo(reachOf({ build: own }), 9);
      expect(duel.them.run).toBeCloseTo(speedOf({ build: { ...build.mia!, agility: build.mia!.agility + worn } }), 9);
      expect(duel.them.spread).toBeCloseTo(.4 * (1 - .22 * axis(build.mia!.control + worn)), 9);
    }
  });
  it('counts the whole kit in a title set too', () => {
    const s = saves.get(8)!, locked = lockDeltaTactic(prepareDeltaMatch(s.delta, true, 'balanced'), 'balanced'), setup = preparedLiveSetup({ ...locked, draft: { ...locked.draft!, courtLawV1: 1, partnerMannerV1: 1, shotSkillV1: 1, kitLawV1: 1, depthLawV1: 1 } }, s.rpg)!;
    const duel = courtDuel(s.delta, s.rpg, { rival: locked.draft!.rivalName, plan: 'balanced', title: true })!;
    expect(setup).toBeTruthy();
    const alex = setupBuilds(setup, CONVERGENCE_SCALE).alex!;
    expect(duel.me.run).toBeCloseTo(speedOf({ build: { ...alex, agility: alex.agility + rivalKit(setup.frontierIndex, true) - PLAN_EDGE_SKILL[setup.styles.far][setup.styles.near] } }), 9);
  });
  it('improves with every rank and never the other way', () => {
    for (let v = 1; v < 40; v++) {
      const a = courtForm(flat(v)), b = courtForm(flat(v + 1));
      expect(b.shot).toBeGreaterThan(a.shot); expect(b.run).toBeGreaterThan(a.run); expect(b.reach).toBeGreaterThan(a.reach); expect(b.spread).toBeLessThan(a.spread);
    }
    expect(courtForm(flat(5), 4).saved).toBeCloseTo(.38, 9); expect(courtForm(flat(5)).saved).toBeCloseTo(0, 9);
    expect(formOf({ axes: flat(9), endurance: 0 }, { power: 1 })).toMatchObject({ run: courtForm(flat(9)).run, spread: courtForm(flat(9)).spread });
  });
  it('changes nothing in the career and says nothing while a set is prepared', () => {
    const s = saves.get(30)!, before = JSON.stringify(s), prepared = prepareDeltaMatch(s.delta, false, 'balanced');
    courtDuel(s.delta, s.rpg, { rival: prepared.draft!.rivalName, plan: 'balanced', title: false });
    expect(JSON.stringify(s)).toBe(before);
    expect(courtDuel(prepared, s.rpg, { rival: prepared.draft!.rivalName, plan: 'balanced', title: false })).toBeUndefined();
    expect(courtDuel(s.delta, s.rpg, { rival: 'Nobody & Noone', plan: 'balanced', title: false })).toBeUndefined();
  });
});

describe('Court effect on screen', () => {
  it('names what the kit alone gives, in the units of the row, and nothing when it gives nothing', () => {
    const bare = courtForm(flat(20)), worn = courtForm(flat(40));
    expect(gearGives('shot', bare, worn)).toMatch(/^\+\d/); expect(gearGives('spread', bare, worn)).toMatch(/^−\d/);
    expect(gearGives('run', bare, bare)).toBeUndefined();
  });
  it('never shows a change as two equal numbers', () => {
    expect(courtValue('run', 5.801, false, 5.803)).toBe('5.801'); expect(courtValue('run', 5.8, true, 6)).toBe('5,80'); expect(courtValue('saved', .19, false)).toBe('-19');
    const now = courtForm(flat(20)), html = renderToStaticMarkup(<CourtBars now={now} then={courtForm(flat(21))} ru={false} label="x" />);
    expect(html.match(/data-dir="up"/g)).toHaveLength(3);
  });
  it('draws training, kit and the duel, and offers one drill only where the rivals lead', () => {
    const s = saves.get(30)!, rival = prepareDeltaMatch(s.delta, false, 'balanced').draft!.rivalName, base = { state: s.delta, rpg: s.rpg, ru: false, t };
    expect(renderToStaticMarkup(<DrillEffect {...base} axis="control" />)).toContain('data-row="spread" data-dir="up"');
    expect(renderToStaticMarkup(<KitEffect {...base} />)).toContain('cw-kit-effect');
    expect(renderToStaticMarkup(<KitEffect {...base} kit={{}} />)).toContain('data-dir="down"');
    const duel = courtDuel(s.delta, s.rpg, { rival, plan: 'balanced', title: false })!, idle = { ...s.delta, training: null, development: { ...s.delta.development!, home: undefined, coach: undefined } } as never;
    const html = renderToStaticMarkup(<CourtDuel {...base} state={idle} rival={rival} plan="balanced" title={false} onDrill={() => {}} />);
    expect(html.includes('cw-duel-drill')).toBe(Boolean(duel.gap));
  });
  it('has a court scene for every technique', () => {
    for (const id of TECHNIQUE_IDS_V1) expect(renderToStaticMarkup(<TechniqueCourt id={id} />)).toContain(`data-scene="${id}"`);
  });
  it('explains court-scale saturation on DrillEffect and hides dead drills at rank 30 on CourtDuel', () => {
    const s = saves.get(70)!, rival = prepareDeltaMatch(s.delta, false, 'balanced').draft!.rivalName;
    const maxed = {
      ...s.delta,
      training: null,
      development: { ...s.delta.development!, home: undefined, coach: undefined },
      athlete: { ...s.delta.athlete, axes: { power: 30, agility: 30, control: 30 } },
      archive: { ...s.delta.archive!, rarityOverlapV1: 1 as const, owned: ['4:racket:legendary', '4:shoes:legendary', '4:jersey:legendary', '4:shorts:legendary', '4:overgrip:legendary', '4:wristband:legendary'], equipped: { racket: '4:racket:legendary', shoes: '4:shoes:legendary', jersey: '4:jersey:legendary', shorts: '4:shorts:legendary', overgrip: '4:overgrip:legendary', wristband: '4:wristband:legendary' } },
    } as never;
    const drillHtml = renderToStaticMarkup(<DrillEffect state={maxed} rpg={s.rpg} axis="power" ru={false} t={t} />);
    expect(drillHtml).toContain('data-testid="cw-drill-cap-note"');
    expect(drillHtml).toContain("Training rank at maximum");
    expect(drillHtml).not.toContain("+1 rank");
    const duelHtml = renderToStaticMarkup(<CourtDuel state={maxed} rpg={s.rpg} rival={rival} plan="balanced" title={false} onDrill={() => {}} ru={false} t={t} />);
    expect(duelHtml).not.toContain('data-testid="cw-duel-drill"');
  });
});

it('summarises the three projected qualities, never calling a smaller landing spread worse or predicting the winner', () => {
  const a = { shot: 25, run: 5, spread: .4, reach: 1, saved: 0 };
  expect(scoutFormRead(a, { ...a, shot: 22, run: 4.5, spread: .5 })).toBe('You lead in drive, speed and accuracy');
  expect(scoutFormRead(a, { ...a, spread: .5 })).toBe('Your edge: accuracy');
  expect(scoutFormRead(a, { ...a, shot: 25.01 })).toBe('Similar drive, speed and accuracy');
});

it('plots two reference values from one origin, preserving ratios and inverse accuracy', () => {
  const a = { shot:25.7, run:5.65, spread:.42, saved:0, reach:1 };
  const b = { ...a, shot:22.2, run:4.92, spread:.54 };
  expect(duelBarValues('shot',a,b)).toEqual([1,22.2/25.7]);
  expect(duelBarValues('run',a,b)).toEqual([1,4.92/5.65]);
  expect(duelBarValues('spread',a,b)[1]).toBeCloseTo(.42/.54);
  expect(duelBarValues('saved',a,b)).toEqual([0,0]);
  expect(duelBarValues('shot',b,a)).toEqual([22.2/25.7,1]);
});

it('describes each actual relative quality, with lower landing uncertainty earning the accuracy edge', () => {
  const a = { shot:25.7,run:5.65,spread:.42,saved:0,reach:1 };
  expect(scoutAxisLeads(a,{...a,shot:22.2,run:5.651,spread:.4})).toEqual([
    {label:'Drive',lead:'you'}, {label:'Movement',lead:'close'}, {label:'Accuracy',lead:'them'}
  ]);
});

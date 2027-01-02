import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { allocate, availableSp, permanentRank, type RpgState } from '../../lib/legacies/progression';
import { ordinaryAthlete } from '../careerWorld/courtNumbers';
import { freshInc } from '../incrementalV02/state';
import { TrainingSheet } from '../livingHome/LivingHome';
import { TrainingCourtContext } from '../livingHome/trainingCourt';
import { nextLevelCourt, TrainingReward } from '../livingHome/TrainingGains';
import type { DeltaState } from '../w19/deltaEngine';
import { AthleteStrip } from './AthleteStrip';
import { attributeReadout, courtShift, courtShifts, shiftLine } from './attributeReadout';
import { PointAllocationReview, pointAllocationPreview } from './PointAllocationReview';
import { LegacyAthlete } from './LegacyAthlete';
import { NoirDevelopment } from '../athleteMastery9/noirDevelopmentContext';

/** Signed careers of the audit set: four sets in, and late after the Crown. Read only. */
const signed = (name: string): { state: DeltaState; rpg: RpgState } => {
  const row = JSON.parse(gunzipSync(readFileSync(`scripts/qa/fixtures/v7-signed-careers/${name}.json.gz`)).toString());
  const save = JSON.parse(JSON.parse(row.payload).payload);
  return { state: JSON.parse(JSON.parse(save.delta).payload), rpg: save.rpg };
};
const early = signed('0-4'), late = signed('0-130');
const bare = (s: DeltaState): DeltaState => ({ ...s, archive: { ...s.archive!, equipped: {} } });

describe('attributes, gear and technique requirements stay three different things', () => {
  it.each([['early', early], ['late', late]])('%s career: equipment changes court numbers only', (_name, { state, rpg }) => {
    const worn = attributeReadout(state, rpg), none = attributeReadout(bare(state), rpg);
    for (const axis of ['power', 'agility', 'control', 'endurance'] as const) {
      expect(worn[axis].level).toBe(none[axis].level);
      expect(worn[axis].rank).toBe(permanentRank(rpg, axis));
      expect(none[axis].rank).toBe(worn[axis].rank);
      expect(none[axis].gear).toBeUndefined();
      if (!worn[axis].gear) expect(worn[axis].court).toBe(none[axis].court);
    }
    expect(Object.values(worn).some(a => a.gear)).toBe(true);
    // What a skill point would open for techniques is the same with the kit on or off.
    for (const axis of ['power', 'agility', 'control'] as const) if (availableSp(rpg) > 0)
      expect(pointAllocationPreview(rpg, state, axis, true)!.lessons).toEqual(pointAllocationPreview(rpg, bare(state), axis, true)!.lessons);
  });
  it('shows the trained level beside the ★ rank, and Living Endurance as its own level', () => {
    const read = attributeReadout(late.state, late.rpg);
    expect(read.agility.level).toBe(late.state.athlete.axes.agility);
    expect(read.agility.value).toBe(read.agility.level + read.agility.rank);
    expect(read.endurance.level).toBe(late.state.livingV1!.endurance.level);
    const html = renderToStaticMarkup(<AthleteStrip readout={read} free={1} />);
    expect(html).toContain(`+${read.agility.rank}★`);
    expect(html).toContain(`>${read.endurance.rank}★`);
    expect(html).toContain('+1 point');
    expect(html).toContain('tiring');
  });
});

describe('a point and a level say only what the court shows', () => {
  it('tells the cost of a skill point next to its gain', () => {
    const { state, rpg } = early;
    expect(availableSp(rpg)).toBe(1);
    const preview = pointAllocationPreview(rpg, state, 'agility', true)!;
    expect(preview.shifts[0]).toMatchObject({ axis: 'agility', better: true });
    expect(preview.shifts).toEqual(courtShifts('agility', ordinaryAthlete(state, rpg), ordinaryAthlete(state, allocate(rpg, 'agility'))));
    // Points lean the athlete toward the chosen quality: a visible loss elsewhere is marked as a loss.
    for (const s of preview.shifts.slice(1)) expect(s.better).toBe(false);
  });
  it('puts the choice to keep the point before secondary technique reviews', () => {
    const choice = pointAllocationPreview(early.rpg, early.state, 'agility', true)!;
    const noop = () => undefined;
    const html = renderToStaticMarkup(<PointAllocationReview choice={choice} compact sportingChoice netRush t={en=>en}
      onInvest={noop} onKeep={noop} onReviewNetRush={noop} onReviewTechnique={noop}/>);
    expect(html).toContain('allocate-review-net-rush');
    expect(html).toContain('allocate-review-technique');
    expect(html.indexOf('allocate-confirm')).toBeLessThan(html.indexOf('allocate-keep'));
    expect(html.indexOf('allocate-keep')).toBeLessThan(html.indexOf('allocate-review-net-rush'));
    expect(html.indexOf('allocate-keep')).toBeLessThan(html.indexOf('allocate-review-technique'));
  });
  it('explains how XP, Living Endurance and gear differ without hiding the reference', () => {
    const html = renderToStaticMarkup(<NoirDevelopment.Provider value={true}><LegacyAthlete rpg={late.rpg} delta={late.state}
      ru={false} disabled={false} directEarthTraining act={()=>undefined}/></NoirDevelopment.Provider>);
    expect(html).toContain('data-testid="cn-attr-readout-help">Home drills raise base Power, Agility and Control. Athlete XP earns skill points.');
    expect(html).toContain('Endurance Lv 12 and 18 also grant ★.');
    expect(html).toContain('Gear never adds ★.');
    expect(html).toContain('Court numbers are a reference shot.');
  });
  it('claims no court change where nothing is visible', () => {
    const me = ordinaryAthlete(early.state, early.rpg);
    expect(courtShift('control', me, me)).toBeUndefined();
    expect(courtShifts('control', me, me)).toEqual([]);
  });
  it('gives Endurance levels a court effect only at the two ★ steps', () => {
    const { state, rpg } = early;
    expect(state.livingV1!.endurance.level).toBeLessThan(12);
    expect(nextLevelCourt(state, rpg, 'endurance', 5)).toMatch(/^Lv 12 on court: Tiring /);
    expect(nextLevelCourt(state, rpg, 'endurance', 18)).toBe('No extra match stamina at this step. Endurance still helps qualify for titles.');
    expect(nextLevelCourt(state, rpg, 'endurance', 30)).toBe('Endurance at maximum');
    const flat = renderToStaticMarkup(<TrainingReward state={state} line="Skipping rope, 30 min"
      note={{ drill: 'rope', ms: 1, from: [5], to: [8], end: 'stopped' }} court={{ rpg }} />);
    expect(flat).toContain('Endurance 5 → 8');
    expect(flat).not.toContain('reward-court-endurance');
    const step = renderToStaticMarkup(<TrainingReward state={state} line="Skipping rope, 2 h"
      note={{ drill: 'rope', ms: 1, from: [8], to: [12], end: 'tired' }} court={{ rpg }} />);
    expect(step).toContain('reward-court-endurance');
  });
});

describe('a finished training', () => {
  const inc = freshInc(early.state);
  const state: DeltaState = { ...early.state, livingV1: { ...early.state.livingV1!, now: undefined, tired: true, energyMs: 0,
    last: { drill: 'pushups', ms: 720_000, from: [4], to: [early.state.athlete.axes.power], end: 'tired' } } };
  const sheet = (court?: { rpg: RpgState; match: { rival: string; open: () => void } }) => renderToStaticMarkup(
    <TrainingCourtContext.Provider value={court}><TrainingSheet state={state} inc={inc} courtNoir act={() => undefined} disabled={false} /></TrainingCourtContext.Provider>);
  it('is shown as levels, their exact court worth and the next match', () => {
    const rpg = early.rpg, html = sheet({ rpg, match: { rival: 'Inez & Dani', open: () => undefined } });
    const shift = courtShift('power', ordinaryAthlete({ ...state, athlete: { ...state.athlete, axes: { ...state.athlete.axes, power: 4 } } }, rpg), ordinaryAthlete(state, rpg))!;
    expect(html).toContain(`Power 4 → ${state.athlete.axes.power}`);
    expect(html).toContain('Today’s setup: '+shiftLine(shift));
    expect(html).toContain('Match setup · Inez &amp; Dani');
  });
  it('keeps to levels where the court numbers are not known, as in the Home sheet', () => {
    const html = sheet();
    expect(html).toContain(`Power 4 → ${state.athlete.axes.power}`);
    expect(html).not.toContain('reward-court-power');
    expect(html).not.toContain('reward-match');
  });
});

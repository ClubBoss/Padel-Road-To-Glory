import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ShotDrillResult } from './ShotDrillResult';

it('shows the star only when the caller has it, and a hint before that', () => {
  const lost = renderToStaticMarkup(<ShotDrillResult drill="lob" star={false} contact="contact" made="Alex played a lob" won={false} reason="out" />);
  expect(lost).toContain('Alex played a lob'); expect(lost).toContain('Aim down for a lob.'); expect(lost).toContain('Point lost · Out'); expect(lost).not.toContain('★');
  const star = renderToStaticMarkup(<ShotDrillResult drill="lob" star contact="aimed" made="Alex played a lob" won />);
  expect(star).toContain('★ Lob learned'); expect(star).toContain('Aim applied'); expect(star).not.toContain('Aim down');
});

it('keeps earlier mastery distinct from the current unsuccessful repetition', () => {
  const failed = renderToStaticMarkup(<ShotDrillResult drill="lob" star={false} previouslyLearned contact="no-contact" made="Alex played a lob" won={false} />);
  expect(failed).toContain('Previously learned');
  expect(failed).not.toContain('★ Lob learned');
  expect(failed).toContain('Aim down for a lob.');
  const repeated = renderToStaticMarkup(<ShotDrillResult drill="lob" star previouslyLearned contact="aimed" made="Alex played a lob" won />);
  expect(repeated).toContain('Lob repeated');
  expect(repeated).not.toContain('Aim down');
});

it('teaches the demonstrated gesture rather than leaving glass and volley direction unspecified', async () => {
  const { SHOT_HOW } = await import('./ShotDrillResult');
  expect(SHOT_HOW.glass).toMatch(/down.*hold/i);
  expect(SHOT_HOW.volley).toMatch(/up.right.*hold/i);
  expect(SHOT_HOW.lob).toMatch(/down.*hold/i);
  expect(SHOT_HOW.smash).toMatch(/up.right.*hold/i);
});

it('clearly explains why a correct-looking Auto shot did not earn a star', () => {
  const auto = renderToStaticMarkup(<ShotDrillResult drill="volley" star={false} contact="contact" made="Alex played a volley" won />);
  expect(auto).toContain('Auto earns no star');
  expect(auto).toContain('Point won');
  expect(auto).not.toContain('★');
});

it('distinguishes a legitimate manual star from losing the rest of the point', () => {
  const success = renderToStaticMarkup(<ShotDrillResult drill="glass" star contact="aimed" made="Alex returned off the glass" won={false} reason="second_bounce" />);
  expect(success).toContain('★ Back glass learned');
  expect(success).toContain('Correct first shot');
  expect(success).toContain('Point lost · Second bounce');
});

it.each([true, false])('offers Matchday and Again without a new screen, with one primary action (star=%s)', star => {
  const html = renderToStaticMarkup(<ShotDrillResult drill="lob" star={star} contact={star ? 'aimed' : 'contact'} made="Alex played a lob" won={false}
    onAgain={() => {}} onBack={() => {}} />);
  expect(html).toContain('data-testid="academy-skill-repeat"');
  expect(html).toContain('data-testid="shot-drill-back"');
  expect(html).toContain('aria-label="Back to Matchday"');
  expect(html).toContain(star ? 'data-primary="back"' : 'data-primary="again"');
});

it('shows the actual first shot and clean aim-to-bounce gap even when the drill objective was missed', () => {
  const html = renderToStaticMarkup(<ShotDrillResult drill="smash" star={false} contact="missed" made="Alex played a smash" won={false}
    firstContact={{ shot: 'Bandeja', kph: 68, aimError: .5 }} />);
  expect(html).toContain('Bandeja');
  expect(html).toContain('68 km/h');
  expect(html).toContain('0.5 m from aim');
  expect(html).not.toContain('Alex played a smash');
});

it('maps an aim separately from an observed rival reply and never calls it a bounce', () => {
  const html = renderToStaticMarkup(<ShotDrillResult drill="lob" star contact="aimed" made="Alex played a lob" won={false}
    placement={{ target: { x: 2, z: -7 }, observed: { kind: 'reply', point: { x: 1, z: -4 } } }}
    firstContact={{ shot: 'Lob', kph: 44 }} />);
  expect(html).toContain('data-testid="practice-placement"');
  expect(html).toContain('Rival contact');
  expect(html).not.toContain('First bounce');
  expect(html).toContain('data-testid="practice-aim-mark"');
  expect(html).toContain('data-testid="practice-observed-mark"');
});

it('after a demonstrated shot, offers the same authorized next set as a deliberate primary action; never forced after Auto', () => {
  let starts=0;
  const props={drill:'lob' as const, contact:'aimed' as const, made:'Alex played a lob', won:false,onAgain:()=>{},onBack:()=>{},play:{rival:'Mia & Leo',start:()=>{starts++;}}};
  const manual=renderToStaticMarkup(<ShotDrillResult {...props} star />);
  expect(manual).toContain('data-primary="play"');expect(manual).toContain('data-testid="shot-drill-play"');
  expect(manual).toContain('Play the prepared set against Mia &amp; Leo');
  expect(manual).toContain('data-testid="shot-drill-back"');expect(manual).toContain('data-testid="academy-skill-repeat"');
  expect(manual).toContain('When the rivals crowd the net');
  expect(starts).toBe(0);
  const auto=renderToStaticMarkup(<ShotDrillResult {...props} contact="contact" star={false}/>);
  expect(auto).not.toContain('shot-drill-play');expect(auto).toContain('data-primary="again"');
});

import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { OrdinaryLiveAnnouncement, ordinaryLiveOutcome } from './OrdinaryLiveAnnouncement';
import { pointFeedback } from '../waveX3/playtestFeedback';
import { courtResultStage } from './courtResultContinuity';

it('mounts a silent, atomic text status before the first result', () => {
  const html = renderToStaticMarkup(<OrdinaryLiveAnnouncement score="Games 0–0" />);
  expect(html).toContain('role="status" aria-atomic="true"');
  expect(html).not.toContain('Games');
});
it('announces the existing outcome and current score as real text, including an unscored fault', () => {
  const html = renderToStaticMarkup(<OrdinaryLiveAnnouncement outcome="First fault · Second serve" score="Games 0–0, Points 15–30" />);
  expect(html).toContain('First fault · Second serve. Games 0–0, Points 15–30');
});
it('mounts separately from the transient result and keeps a single outcome live region in ordinary Live', () => {
  const source = readFileSync(new URL('./LivePractice.tsx', import.meta.url), 'utf8');
  expect(source).toContain('{announceOrdinaryScore && <OrdinaryLiveAnnouncement');
  expect(source).toContain('ordinaryLiveOutcome({ feedback: feedbackLine, setWinner: hud.set?.winner, resultStage, format: hud.set?.format }, translated)');
  expect(source).toContain("role={announceOrdinaryScore ? 'group' : 'status'}");
  expect(source).toContain("role={announceOrdinaryScore ? undefined : 'status'}");
});

const en = (value: string) => value;
const ru = (_: string, value: string) => value;
const serveFault = {winner:'near',reason:'service_fault'} as const;

it('derives first/final fault text from the actual authoritative feedback including the next serve', () => {
  const first = pointFeedback(serveFault,undefined,'fault',{},'Bruno & Alba',en);
  const second = pointFeedback(serveFault,undefined,'double',{},'Bruno & Alba',en);
  expect(renderToStaticMarkup(<OrdinaryLiveAnnouncement outcome={ordinaryLiveOutcome({feedback:first},en)} score="Games 0–0, Points 15–0"/>))
    .toContain('First serve fault. Bruno &amp; Alba · Second serve. Games 0–0, Points 15–0');
  expect(renderToStaticMarkup(<OrdinaryLiveAnnouncement outcome={ordinaryLiveOutcome({feedback:second},en)} score="Games 0–0, Points 30–0"/>))
    .toContain('Point · Your pair. Bruno &amp; Alba · Double fault. Games 0–0, Points 30–0');
});

it('distinguishes the same score while saving, when Result is actionable, and in recovery', () => {
  const stage = {eligible:true,winner:true,phase:'ended',recovering:false} as const;
  const outcome = {setWinner:'far'} as const;
  const saving=ordinaryLiveOutcome({...outcome,resultStage:courtResultStage({...stage,rewardReady:false})},en);
  const ready=ordinaryLiveOutcome({...outcome,resultStage:courtResultStage({...stage,rewardReady:true})},en);
  const recovered=ordinaryLiveOutcome({...outcome,resultStage:courtResultStage({...stage,rewardReady:true,recovering:true})},en);
  expect(saving).toBe('Set lost. Saving set result');
  expect(ready).toBe('Set lost. View result is available');
  expect(recovered).toBe('Set lost');
  const render = (text: string | undefined) => renderToStaticMarkup(<OrdinaryLiveAnnouncement outcome={text} score="Games 1–4"/>);
  expect(render(ready)).toContain('Set lost. View result is available. Games 1–4');
  expect(render(ready)).toBe(render(ready));
  expect((render(saving).match(/role="status"/g) ?? []).length).toBe(1);
  expect(ordinaryLiveOutcome({setWinner:'near',resultStage:'ready'},ru)).toBe('Сет выигран. Результат можно открыть');
  expect(ordinaryLiveOutcome({setWinner:'far',format:'games1'},ru)).toBe('Матч проигран');
  expect(ordinaryLiveOutcome({},en)).toBeUndefined();
});

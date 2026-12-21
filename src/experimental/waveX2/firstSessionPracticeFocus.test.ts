import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('does not carry the input modality from the beginner glass lesson opener to Matchday', () => {
  const result = readFileSync(new URL('./LivingResult.tsx',import.meta.url),'utf8');
  const lesson = result.split('function FirstGlassPractice(')[1]?.split('function ResultFinalPointReview(')[0];
  expect(lesson).toContain('next.prepare()');
  expect(lesson).not.toContain('keyboard:event.detail===0');
  expect(lesson).toContain('cancel={cancel}');
  expect(lesson).toContain('opener.current?.focus({preventScroll:true})');
  const career = readFileSync(new URL('./WaveX2CareerView.tsx',import.meta.url),'utf8');
  const handoff = career.split('firstGlassPractice={firstGlassTarget')[1]?.split('firstWinFreeTraining=')[0];
  expect(handoff).toMatch(/sameOrdinaryLivePreparation[\s\S]*rememberPreparation\(target\)[\s\S]*goFromControl\('matchday',true\)/);
});

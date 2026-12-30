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

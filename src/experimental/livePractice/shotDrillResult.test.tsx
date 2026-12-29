import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ShotDrillResult } from './ShotDrillResult';

it('shows the star only when the caller has it, and a hint before that', () => {
  const lost = renderToStaticMarkup(<ShotDrillResult drill="lob" star={false} contact="contact" made="Alex played a lob" won={false} reason="out" />);
  expect(lost).toContain('Alex played a lob'); expect(lost).toContain('Aim down for a lob.'); expect(lost).toContain('Point lost · Out'); expect(lost).not.toContain('★');
  const star = renderToStaticMarkup(<ShotDrillResult drill="lob" star contact="aimed" made="Alex played a lob" won />);
  expect(star).toContain('★ Lob learned'); expect(star).toContain('Aim applied'); expect(star).not.toContain('Aim down');
});

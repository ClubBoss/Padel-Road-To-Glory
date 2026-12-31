import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

const build = '4572c3d0e1e542076ea465342e3fc9d8839f11b1';
const tEn = (en: string) => en;
const tRu = (_: string, ru: string) => ru;
describe('blocked local career support', () => {
  it('shows only the exact build, active profile and coarse failure code with a safe retry', async () => {
    const { CareerRecoverySupport } = await import('./CareerRecoverySupport');
    const html = renderToStaticMarkup(<CareerRecoverySupport t={tEn} problem="unavailable"
      profile="career-mastery" build={build} onReopen={() => {}} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain('Reopen career');
    expect(html.match(/class="career-recovery-reopen padel-control sunny-primary"/g)).toHaveLength(1);
    expect(html).not.toMatch(/progress (is )?(safe|intact)|save is unchanged/i);
    expect(html).toContain('Keep this tab open');
    expect(html).toContain('Do not clear browser data');
    expect(html).toContain(build);
    expect(html).toContain('Career Mastery (Unified Stamina)');
    expect(html).toContain('CAREER-UNREADABLE');
    expect(html).toContain('Do not send your save');
    expect(html).not.toMatch(/<a |<form|<input|<script|save-slot|revision/);
  });

  it('separates mismatch from unreadable and refuses an unpinned build string in Russian', async () => {
    const { CareerRecoverySupport } = await import('./CareerRecoverySupport');
    const html = renderToStaticMarkup(<CareerRecoverySupport t={tRu} problem="stale"
      profile="a633" build="unpinned alias=personal" onReopen={() => {}} />);
    expect(html).toContain('CAREER-MISMATCH');
    expect(html).toContain('Не закреплена');
    expect(html).toContain('A633');
    expect(html).toContain('Не очищайте данные браузера');
    expect(html).not.toContain('personal');
    expect(html).not.toContain('CAREER-UNREADABLE');
  });

  it('is connected to the actual blocked Stamina restore, retaining the existing Reopen action', () => {
    const source = readFileSync(new URL('./UnifiedCareer.tsx', import.meta.url), 'utf8');
    expect(source).toMatch(/if \(!state && staminaCareer && \(problem === 'stale' \|\| problem === 'unavailable'\)\)/);
    expect(source).toMatch(/<CareerRecoverySupport[\s\S]{0,300}onReopen=\{\(\) => void reopen\(\)\}/);
  });
});

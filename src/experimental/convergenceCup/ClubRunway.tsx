import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { venueName, type T } from '../waveX2/waveX2Model';

/** Shows the sporting road, never Cup eligibility or a parallel career action. */
export function ClubRunway({ state, ru, t }: { state: DeltaState; ru: boolean; t: T }) {
  const { cleared, titles } = state;
  if (state.draft || !Number.isSafeInteger(cleared) || cleared <= 0 || cleared > FRONTIERS.length ||
      !Number.isSafeInteger(titles) || titles < cleared) return null;
  const done = cleared === FRONTIERS.length;
  return <details className="x2-card" data-testid="club-runway">
    <summary className="min-h-11 content-center cursor-pointer font-semibold focus-visible:outline">
      {t(`Club titles · ${cleared}/${FRONTIERS.length}`, `Титулы клубов · ${cleared}/${FRONTIERS.length}`)}
    </summary>
    <ol className="grid gap-1 ps-5 text-sm">
      {FRONTIERS.map((club, index) => <li className="list-decimal" key={club.id} aria-current={index === cleared ? 'step' : undefined}>
        {venueName(club.name, ru)}{index < cleared ? t(' · Won', ' · Завоёван') : index === cleared ? t(' · Next', ' · Далее') : ''}
      </li>)}
    </ol>
    <p className="mt-3 text-sm">{done
      ? t('Check Legacies Cup entry in Career. Entry is checked separately.',
        'Проверьте доступ к Кубку наследия в карьере. Допуск проверяется отдельно.')
      : t('After the fourth club title, check Legacies Cup entry in Career.',
        'После четвёртого титула проверьте доступ к Кубку наследия в карьере.')}</p>
  </details>;
}

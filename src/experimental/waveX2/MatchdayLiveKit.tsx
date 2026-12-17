import { archiveModel, type ArchiveLoadout } from '../bplus/archive';
import { archiveModelName } from '../bplus/ArchivePanels';
import { ItemPortrait } from '../bplus/ArtSlice';
import { AXIS, type T } from './waveX2Model';
import type { livePairPlan } from './livePairPlan';
import { gearValue } from './gearCompare';

const matchAxes = ['power', 'agility', 'control'] as const;

export function MatchdayLiveKit({ racket: equippedRacket, angle, build, ru, t }: {
  racket?: ArchiveLoadout['racket'];
  angle: boolean;
  build?: NonNullable<ReturnType<typeof livePairPlan>>['build'];
  ru: boolean;
  t: T;
}) {
  const racket = equippedRacket && archiveModel(equippedRacket)?.slot === 'racket' ? equippedRacket : undefined;
  const labels = AXIS[ru ? 'ru' : 'en'];
  const describe = (values: NonNullable<typeof build>['worn']) =>
    matchAxes.filter(axis => values[axis] > 0).map(axis => `${labels[axis]} +${gearValue(values[axis])}`).join(' · ');
  const worn = build && describe(build.worn);
  const developed = build && describe(build.developed);
  if (!racket && !angle && !worn && !developed && !build?.oneSet) return null;
  return (
    <details className="x2-small" data-testid="wx-live-kit">
      <summary style={{ minHeight: 44, alignContent: 'center', cursor: 'pointer' }}>
        {t('My Live setup', 'Моя подготовка к Live')}{angle && <> · {t('Soft Angle', 'Мягкий угол')}</>}
      </summary>
      {racket && <div data-testid="wx-live-kit-racket" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <ItemPortrait slot="racket" id={racket} />
        <span>{t('Racket equipped:', 'Выбранная ракетка:')} {archiveModelName(t, racket, true)}</span>
      </div>}
      {worn && <p data-testid="wx-live-worn-input"><strong>{t('Worn kit', 'Надетое снаряжение')}:</strong> {worn}</p>}
      {developed && <p data-testid="wx-live-developed-input"><strong>{t('Permanent development', 'Постоянное развитие')}:</strong> {developed}</p>}
      {build?.oneSet && <p data-testid="wx-live-one-set-input"><strong>{t('Next set only', 'Только на следующий сет')}:</strong> {labels[build.oneSet]}</p>}
      {angle && <p data-testid="wx-live-soft-angle">
        {t('With Soft Angle equipped, look for a short cross-court volley near the net. It can shorten that shot.',
          'С приёмом «Мягкий угол» ищите у сетки возможность для короткого диагонального удара с лёта. Приём может укоротить такой удар.')}
      </p>}
    </details>
  );
}

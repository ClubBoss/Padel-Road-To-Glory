import { archiveModel, type ArchiveLoadout } from '../bplus/archive';
import { archiveModelName } from '../bplus/ArchivePanels';
import { ItemPortrait } from '../bplus/ArtSlice';
import type { T } from './waveX2Model';

export function MatchdayLiveKit({ racket: equippedRacket, angle, t }: {
  racket?: ArchiveLoadout['racket'];
  angle: boolean;
  t: T;
}) {
  const racket = equippedRacket && archiveModel(equippedRacket)?.slot === 'racket' ? equippedRacket : undefined;
  if (!racket && !angle) return null;
  return (
    <details className="x2-small" data-testid="wx-live-kit">
      <summary style={{ minHeight: 44, alignContent: 'center', cursor: 'pointer' }}>
        {t('My Live setup', 'Моя подготовка к Live')}{angle && <> · {t('Soft Angle', 'Мягкий угол')}</>}
      </summary>
      {racket && <div data-testid="wx-live-kit-racket" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <ItemPortrait slot="racket" id={racket} />
        <span>{t('Racket equipped:', 'Выбранная ракетка:')} {archiveModelName(t, racket, true)}</span>
      </div>}
      {angle && <p data-testid="wx-live-soft-angle">
        {t('With Soft Angle equipped, look for a short cross-court volley near the net. It can shorten that shot.',
          'С приёмом «Мягкий угол» ищите у сетки возможность для короткого диагонального удара с лёта. Приём может укоротить такой удар.')}
      </p>}
    </details>
  );
}

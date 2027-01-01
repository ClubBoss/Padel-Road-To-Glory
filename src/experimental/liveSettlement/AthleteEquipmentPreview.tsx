import { useEffect, useRef, useState } from 'react';
import { archiveModelName } from '../bplus/archiveLabels';
import { archiveModel, type ArchiveLoadout } from '../bplus/archive';
type ModelId = Parameters<typeof archiveModel>[0];
import {
  buildEquipmentCoverageReport,
  mapNativeArchiveToEquipmentLoadout,
  type EquipmentLoadout,
} from '../integratedMatch/contract';
import {
  loadPadelSpritePack,
  resolveIdentityActionBank,
  resolveRacketSet,
  type PadelSpritePack,
} from '../integratedMatch/spriteAtlas';
import type { DeltaState } from '../w19/deltaEngine';

const VISUAL_SWATCH: Record<string, string> = {
  northglass: '#6eb8d4',
  backyard: '#d9845b',
  graphite_pro: '#4b5563',
  starter: '#2b7a78',
  club_slate: '#475569',
  cream: '#f5ebd6',
  coral: '#e07a5f',
  teal: '#38b2ac',
  navy: '#1e3a5f',
  amber: '#f4c87a',
};

const SLOT_LABELS = {
  en: { racket: 'Racket', jersey: 'Jersey', overgrip: 'Overgrip', wristband: 'Wristband', shoes: 'Shoes', shorts: 'Shorts' },
  ru: { racket: 'Ракетка', jersey: 'Форма', overgrip: 'Обмотка', wristband: 'Напульсник', shoes: 'Обувь', shorts: 'Шорты' },
} as const;

function drawHeroPreview(ctx: CanvasRenderingContext2D, pack: PadelSpritePack, equipment: EquipmentLoadout, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);

  // Subtle indoor-club court backdrop disc so Alex reads in the exact lighting of the match.
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.25, 6, w * 0.5, h * 0.55, w * 0.72);
  bg.addColorStop(0, '#1e4b64');
  bg.addColorStop(0.7, '#112a3d');
  bg.addColorStop(1, '#0b1926');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const footX = w * 0.5;
  const footY = h * 0.87;
  ctx.fillStyle = 'rgba(4, 10, 20, 0.52)';
  ctx.beginPath();
  ctx.ellipse(footX, footY + 2, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 200, 122, 0.78)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(footX, footY + 2, 31, 10, 0, 0, Math.PI * 2);
  ctx.stroke();

  const { bank } = resolveIdentityActionBank(pack, 'alex', 'near', equipment.jersey, equipment.wristband);
  const sprite = bank.ready.frames[0]!;
  const targetH = h * 0.76 * sprite.heightScale;
  const drawScale = targetH / Math.max(1, sprite.height);
  const drawW = sprite.width * drawScale;
  const drawH = sprite.height * drawScale;
  const dx = footX - sprite.anchorX * drawScale;
  const dy = footY - sprite.anchorY * drawScale;

  const racketSet = resolveRacketSet(pack, equipment.racket, equipment.overgrip, equipment.rawNative?.racket);
  const racket = racketSet.upright;
  const racketH = h * 0.31;
  const racketScale = racketH / Math.max(1, racket.height);
  const handX = dx + sprite.handX * drawScale;
  const handY = dy + sprite.handY * drawScale;

  const drawRacket = () => {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(sprite.racketAngle);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      racket.canvas,
      -racket.anchorX * racketScale,
      -racket.anchorY * racketScale,
      racket.width * racketScale,
      racket.height * racketScale,
    );
    ctx.restore();
  };

  const drawBody = () => {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite.canvas, dx, dy, drawW, drawH);
    ctx.restore();
  };

  if (sprite.racketBehind) {
    drawRacket();
    drawBody();
  } else {
    drawBody();
    drawRacket();
  }
}

export function AthleteEquipmentPreview({
  state,
  loadoutSource,
  ru,
  t,
  rivalName,
  planLabel,
}: {
  state: DeltaState;
  loadoutSource?: ArchiveLoadout;
  ru: boolean;
  t: (en: string, ru: string) => string;
  rivalName?: string;
  planLabel?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadedPack, setLoadedPack] = useState<{ key: string; pack: PadelSpritePack } | null>(null);
  const equipment = mapNativeArchiveToEquipmentLoadout(loadoutSource);
  const perm = state.athlete.axes;
  const eff = state.draft?.athleteAxes ?? (() => {
    const total = { ...perm };
    for (const raw of Object.values(loadoutSource ?? {})) {
      if (!raw) continue;
      const model = archiveModel(raw);
      if (model) {
        total.power += model.bonus.power;
        total.agility += model.bonus.agility;
        total.control += model.bonus.control;
      }
    }
    return total;
  })();
  const lang = ru ? 'ru' : 'en';
  const kitKey = `${equipment.racket}|${equipment.jersey}|${equipment.overgrip}|${equipment.wristband}|${equipment.shorts}|${equipment.shoes}|${JSON.stringify(equipment.rawNative)}`;

  const coverage = buildEquipmentCoverageReport(equipment,loadedPack?.key===kitKey?loadedPack.pack.worn??{}:{});

  useEffect(() => {
    let active = true;
    void loadPadelSpritePack(equipment).then(loaded => {
      if (active) setLoadedPack({ key: kitKey, pack: loaded });
    }).catch(() => { /* Keep fallback frame if sprites fail to load. */ });
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kitKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedPack || loadedPack.key !== kitKey || !loadedPack.pack.ready) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = 112;
    const h = 128;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawHeroPreview(ctx, loadedPack.pack, equipment, w, h);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedPack, kitKey]);

  const stats = [
    { id: 'power', label: t('Power', 'Сила'), perm: perm.power, eff: eff.power },
    { id: 'agility', label: t('Agility', 'Ловкость'), perm: perm.agility, eff: eff.agility },
    { id: 'control', label: t('Control', 'Контроль'), perm: perm.control, eff: eff.control },
  ];

  return (
    <section
      className="dc-athlete-card"
      data-testid="premium-athlete-preview"
      data-racket={equipment.racket}
      data-jersey={equipment.jersey}
      data-overgrip={equipment.overgrip}
      data-wristband={equipment.wristband}
      aria-label={t('Alex appearance and equipped gear', 'Внешний вид Алекса и экипировка')}
    >
      <div className="dc-athlete-top">
        <div className="dc-athlete-stage">
          <canvas ref={canvasRef} width={112} height={128} aria-hidden="true" />
          <span className="dc-athlete-tag">Alex · {t('YOU', 'ВЫ')}</span>
        </div>
        <div className="dc-athlete-info">
          {rivalName && (
            <div className="dc-matchup-pill" data-testid="premium-matchup-preview">
              <strong>{t('Prepared set', 'Подготовленный сет')}</strong>
              <span>Alex &amp; Mateo vs {rivalName}{planLabel ? ` · ${planLabel}` : ''}</span>
            </div>
          )}
          <div className="dc-stat-bars">
            {stats.map(st => {
              const gearBonus = Math.max(0, st.eff - st.perm);
              const pct = Math.min(100, Math.round((st.eff / 20) * 100));
              return (
                <div key={st.id} className="dc-stat-row">
                  <span className="dc-stat-name">{st.label}</span>
                  <div className="dc-stat-track" aria-hidden="true">
                    <div className="dc-stat-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="dc-stat-val">
                    {st.eff.toFixed(1)}{gearBonus > 0.05 ? <small> (+{gearBonus.toFixed(1)})</small> : null}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <ul className="dc-gear-grid" aria-label={t('Equipped gear channels', 'Слоты экипировки')}>
        {coverage.map(slot => {
          const rawId = slot.equippedId;
          const isStarter = rawId.startsWith('starter:');
          const label = isStarter
            ? t('Starter', 'Базовый')
            : archiveModelName(t, rawId as ModelId, false);
          const appeared=loadedPack?.key===kitKey?loadedPack.pack.appearance?.[slot.channel]:undefined;
          const visual = rawId.startsWith('r:')?Boolean(appeared):slot.renderMode !== 'unsupported';
          const swatch = appeared?`rgb(${appeared.body.join(',')})`:VISUAL_SWATCH[slot.visualId] ?? '#52657a';
          return (
            <li key={slot.channel} className="dc-gear-chip" data-channel={slot.channel} data-visual-slot={visual}>
              <i className="dc-gear-swatch" style={{ background: visual ? swatch : 'transparent' }} aria-hidden="true" />
              <div>
                <span className="dc-gear-slot">{SLOT_LABELS[lang][slot.channel]}</span>
                <strong>{label}</strong>
                {!visual && <small className="dc-gear-honest">{t('Stats only', 'Только статы')}</small>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

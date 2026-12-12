import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import type { PrimaryAxes } from '../../core/types';

type Axis = 'power' | 'agility' | 'control';
type Props = {
  t: (en: string, ru: string) => string; xp: number; base: Readonly<PrimaryAxes>; gear: Readonly<PrimaryAxes>;
  cost: (a: Axis) => number; canBuy: boolean; onUpgrade: (a: Axis) => void; status: (a: Axis) => ReactNode;
  qualifier?: ReactNode; extra?: ReactNode;
};
const META: Record<Axis, { en: string; ru: string; why: [string, string]; gate: number }> = {
  power: { en: 'Power', ru: 'Сила', why: ['Heavier smashes and volleys that finish points.', 'Мощные смэши и воллеи, которые заканчивают розыгрыш.'], gate: 5 },
  agility: { en: 'Agility', ru: 'Ловкость', why: ['Reach more balls and recover off the glass.', 'Дотягивайтесь до мячей и спасайте их от стекла.'], gate: 5 },
  control: { en: 'Control', ru: 'Контроль', why: ['Cleaner placement and fewer unforced errors.', 'Точные удары и меньше невынужденных ошибок.'], gate: 6 },
};
const CAP = 30;

/** Replaces the attribute spreadsheet with a visual development view. Same data, same purchase action. */
export function GrowthPanel({ t, xp, base, gear, cost, canBuy, onUpgrade, status, qualifier, extra }: Props) {
  // Reflects an observed rise in the permanent attribute only (never on mount or tab change).
  const prev = useRef(base); const [rose, setRose] = useState<Axis | null>(null);
  useEffect(() => {
    const up = (['power', 'agility', 'control'] as const).find(a => base[a] > prev.current[a]); prev.current = base;
    if (!up) return; setRose(up); const id = window.setTimeout(() => setRose(null), 1400); return () => window.clearTimeout(id);
  }, [base]);
  return <div className="pc-growth" data-testid="premium-growth">
    <div className="pc-xp"><Sparkles size={18} aria-hidden="true" /><div><strong>{xp} XP</strong><small>{t('Spend on permanent attributes. They never decay.', 'Тратьте на постоянные характеристики. Они не сгорают.')}</small></div></div>
    {(['power', 'agility', 'control'] as const).map(a => {
      const m = META[a], price = cost(a), affordable = canBuy && xp >= price && base[a] < CAP;
      const eff = Number((base[a] + gear[a]).toFixed(2));
      const talent = base[a] >= m.gate;
      return <article key={a} className={'pc-axis' + (rose === a ? ' is-up' : '')} data-axis={a}>
        <div className="pc-axis-top"><h3>{t(m.en, m.ru)}</h3><p data-testid={'slice-axis-' + a} className="pc-axis-num"><strong>{eff}</strong>{rose === a && <em className="pc-axis-plus" aria-hidden="true">+1</em>}<small>{base[a]} + {Number(gear[a].toFixed(2))} {t('gear', 'экип.')}</small></p></div>
        <div className="pc-axis-track" role="img" aria-label={t(m.en, m.ru) + ' ' + eff + ' / ' + CAP}>
          <i className="pc-axis-base" style={{ width: base[a] / CAP * 100 + '%' }} />
          <i className="pc-axis-gear" style={{ left: base[a] / CAP * 100 + '%', width: Math.min(gear[a], CAP - base[a]) / CAP * 100 + '%' }} />
          <b className={'pc-axis-gate' + (talent ? ' is-open' : '')} style={{ left: m.gate / CAP * 100 + '%' }} />
        </div>
        <p className="pc-axis-why">{t(m.why[0], m.why[1])}</p>
        <div className="pc-axis-foot">
          <span className={'pc-gate-note' + (talent ? ' is-open' : '')}>{talent ? <Sparkles size={13} aria-hidden="true" /> : <Lock size={13} aria-hidden="true" />}{talent ? t('Talents open', 'Таланты открыты') : t(`Talent at ${m.gate}`, `Талант на ${m.gate}`)}</span>
          <button type="button" className={'pc-buy' + (affordable ? ' is-ready' : '')} data-testid={'slice-upgrade-' + a} disabled={!affordable} onClick={() => onUpgrade(a)}>
            {base[a] >= CAP ? t('Maxed', 'Максимум') : affordable ? `+1 · ${price} XP` : t(`${Math.max(0, price - xp)} XP to go`, `Ещё ${Math.max(0, price - xp)} XP`)}
          </button>
        </div>
        {status(a)}
      </article>;
    })}
    <p className="pc-fine">{t('Permanent + gear = match attributes, before contextual modifiers. Gear never unlocks talents.', 'Постоянные + экипировка = характеристики матча, до ситуативных модификаторов. Экипировка не открывает таланты.')}</p>
    {qualifier}{extra}
  </div>;
}

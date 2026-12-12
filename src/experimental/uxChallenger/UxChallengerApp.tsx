import { useEffect, useState } from 'react';
import {
  INITIAL_PROTOTYPE_STATE,
  SAMPLE_CLUBS,
  SAMPLE_GEAR,
  type AxisId,
  type GearSlot,
  type PrototypeCareerState,
  type TacticId,
  type UxLocale,
  type UxVariant,
} from './prototypeData';
import { SportFirstChallenger } from './SportFirstChallenger';
import { WorldFirstChallenger } from './WorldFirstChallenger';
import './uxChallenger.css';

function initialVariant(): UxVariant {
  return new URLSearchParams(location.search).get('uxChallenger') === 'sport-first' ? 'sport-first' : 'world-first';
}
function initialLocale(): UxLocale {
  return new URLSearchParams(location.search).get('lang') === 'ru' ? 'ru' : 'en';
}

export function UxChallengerApp() {
  const [variant, setVariant] = useState<UxVariant>(initialVariant);
  const [locale, setLocale] = useState<UxLocale>(initialLocale);
  const [state, setState] = useState<PrototypeCareerState>(INITIAL_PROTOTYPE_STATE);
  const ru = locale === 'ru';
  const t = (en: string, r: string) => (ru ? r : en);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = `${variant === 'world-first' ? 'Challenger A · World-First' : 'Challenger B · Sport-First'} · Padel UX Prototype`;
  }, [variant, locale]);

  const switchVariant = (next: UxVariant) => {
    setVariant(next);
    const url = new URL(location.href);
    url.searchParams.set('uxChallenger', next);
    history.replaceState(history.state, '', url);
  };

  const onTrain = (axis: AxisId) => {
    setState(s => ({
      ...s,
      axes: { ...s.axes, [axis]: +(s.axes[axis] + 0.2).toFixed(1) },
    }));
  };

  const onEquip = (slot: GearSlot, id: string) => {
    setState(s => ({ ...s, equipped: { ...s.equipped, [slot]: id } }));
  };

  const onBuyCase = () => {
    setState(s => {
      if (s.pp < 6) return s;
      const locked = SAMPLE_GEAR.filter(g => !s.ownedIds.includes(g.id));
      const drawn = locked[0] ?? SAMPLE_GEAR[1]!;
      const ownedIds = s.ownedIds.includes(drawn.id) ? s.ownedIds : [...s.ownedIds, drawn.id];
      return {
        ...s,
        pp: s.pp - 6,
        ownedIds,
        equipped: { ...s.equipped, [drawn.slot]: drawn.id },
        caseNotice: {
          en: `Case opened: ${drawn.name.en} equipped!`,
          ru: `Кейс открыт: ${drawn.name.ru} надето!`,
        },
      };
    });
  };

  const onSelectTactic = (tactic: TacticId) => setState(s => ({ ...s, tactic }));
  const onSelectClub = (clubIndex: number) => setState(s => ({ ...s, clubIndex }));
  const onSimulateMatch = () => {
    setState(s => {
      const club = SAMPLE_CLUBS[s.clubIndex] ?? SAMPLE_CLUBS[0]!;
      return {
        ...s,
        sets: s.sets + 1,
        wins: s.wins + 1,
        cash: s.cash + club.rewardCash,
        xp: s.xp + club.rewardXp,
        pp: s.pp + club.rewardPp,
        lastOutcome: {
          won: true,
          score: '4–2',
          rivalPair: club.rivalPair,
          tactic: s.tactic,
          cashDelta: club.rewardCash,
          xpDelta: club.rewardXp,
          ppDelta: club.rewardPp,
          shots: 48,
          winners: 9,
        },
      };
    });
  };
  const onDismissResult = () => setState(s => ({ ...s, lastOutcome: undefined }));

  const shared = { state, locale, onTrain, onEquip, onBuyCase, onSelectTactic, onSelectClub, onSimulateMatch, onDismissResult };

  return (
    <div className="ux-frame" lang={locale}>
      <div className="ux-proto-bar" role="region" aria-label={t('Prototype switcher', 'Переключатель прототипа')}>
        <span className="ux-proto-badge">{t('UX Prototype · Sample Data', 'UX-прототип · Тест')}</span>
        <div className="ux-proto-controls">
          <button type="button" aria-pressed={variant === 'world-first'} onClick={() => switchVariant('world-first')}>
            {t('A: World', 'A: Мир')}
          </button>
          <button type="button" aria-pressed={variant === 'sport-first'} onClick={() => switchVariant('sport-first')}>
            {t('B: Sport', 'B: Спорт')}
          </button>
          <button type="button" aria-label="Toggle language" onClick={() => setLocale(l => (l === 'en' ? 'ru' : 'en'))}>
            {locale.toUpperCase()}
          </button>
        </div>
      </div>

      {variant === 'world-first' ? <WorldFirstChallenger {...shared} /> : <SportFirstChallenger {...shared} />}
    </div>
  );
}

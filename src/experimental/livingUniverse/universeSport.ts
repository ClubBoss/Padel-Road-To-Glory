import type { NextMatch } from '../waveX2/waveX2Model';

export type UniverseSport = { heading: string; tip: string; supportedChoice: string; courtCue: string };

type Locale = 'en' | 'ru';
type School = 'tide' | 'slipstream' | 'kiln' | 'bedrock' | 'unknown';

// School voice and existing preparation options only. This is not an unlock,
// activation or match-authority table; the destination still owns eligibility.
const copy: Record<School, Record<Locale, UniverseSport>> = {
  tide: {
    en: {
      heading: 'Tide · Place the ball',
      tip: 'When equipped, Soft Angle can shorten some prepared short diagonal volleys near the net in Live.',
      supportedChoice: 'In Athlete → Talents, consider equipping Soft Angle if unlocked and you have a free point.',
      courtCue: 'Watch where a short diagonal volley lands.',
    },
    ru: {
      heading: 'Прилив · Игра на точность',
      tip: 'В Live оснащённый «Мягкий угол» может сделать короткий удар с лёта по диагонали у сетки ещё короче.',
      supportedChoice: 'В разделе «Атлет → Таланты» можно оснастить «Мягкий угол», если он открыт и есть свободное очко.',
      courtCue: 'Заметьте, где мяч отскакивает после удара с лёта по диагонали.',
    },
  },
  slipstream: {
    en: {
      heading: 'Slipstream · Make room for two',
      tip: 'Serve rotation stays the same.',
      supportedChoice: 'Pick a receiving side where available in Live Matchday.',
      courtCue: 'Notice where you and your partner start the return.',
    },
    ru: {
      heading: 'Поток · Место для двоих',
      tip: 'Сторона приёма не меняет порядок подачи.',
      supportedChoice: 'Выберите сторону приёма в подготовке к матчу Live, если она доступна.',
      courtCue: 'Заметьте, где вы и напарник начинаете приём.',
    },
  },
  kiln: {
    en: {
      heading: 'Kiln · Set up the attack',
      tip: 'Your pair tends to play closer to the net. The plan doesn’t force a shot.',
      supportedChoice: 'In Live Matchday, choose Game plan → Net pressure.',
      courtCue: 'Watch how close your pair is to the net before a volley.',
    },
    ru: {
      heading: 'Горн · Подготовка атаки',
      tip: 'С этим планом пара чаще располагается ближе к сетке. Он не задаёт конкретный удар.',
      supportedChoice: 'В подготовке к матчу Live выберите «План на игру → У сетки».',
      courtCue: 'Заметьте, как близко пара подходит к сетке перед ударом с лёта.',
    },
  },
  bedrock: {
    en: {
      heading: 'Bedrock · Recover as a pair',
      tip: 'This is a positioning plan. An Endurance effect on play is not established.',
      supportedChoice: 'In Live Matchday, choose Game plan → Defend.',
      courtCue: 'Watch how your pair covers deep court under pressure.',
    },
    ru: {
      heading: 'Опора · Возвращение в позицию',
      tip: 'Это план расстановки. Игровой эффект выносливости пока не подтверждён.',
      supportedChoice: 'В подготовке к матчу Live выберите «План на игру → Защита».',
      courtCue: 'Заметьте, как пара держит глубину под давлением.',
    },
  },
  unknown: {
    en: {
      heading: 'Match preparation',
      tip: 'Review your pair and game plan before playing.',
      supportedChoice: 'Open Matchday to see the options already available to you.',
      courtCue: '',
    },
    ru: {
      heading: 'Подготовка к матчу',
      tip: 'Перед сетом проверьте состав пары и план на игру.',
      supportedChoice: 'Откройте «Матч», чтобы посмотреть доступные варианты подготовки.',
      courtCue: '',
    },
  },
};

function schoolOf(id: string): School {
  switch (id.trim().toLowerCase()) {
    case 'tide': case 'control': case 'water': return 'tide';
    case 'slipstream': case 'agility': case 'air': return 'slipstream';
    case 'kiln': case 'power': case 'fire': return 'kiln';
    case 'bedrock': case 'endurance': case 'earth': return 'bedrock';
    default: return 'unknown';
  }
}

export function getUniverseSport(schoolId: string, language: string): UniverseSport {
  const locale = /^ru(?:[-_]|$)/i.test(language.trim()) ? 'ru' : 'en';
  return { ...copy[schoolOf(schoolId)][locale] };
}

/** Only pressure/defense and supported receiving-side lessons link to the
 * exact available Live Matchday. Tide's technique inspection is independent. */
export function schoolLivePreparation(school: string, intent: NextMatch | null | undefined, receivingSideEnabled: boolean): boolean {
  if (!intent?.live || intent.arenaEvent || intent.elite) return false;
  return school === 'kiln' || school === 'bedrock' || (school === 'slipstream' && receivingSideEnabled);
}

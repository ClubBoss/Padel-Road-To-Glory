export type UniverseSport = { heading: string; tip: string; supportedChoice: string };

type Locale = 'en' | 'ru';
type School = 'tide' | 'slipstream' | 'kiln' | 'bedrock' | 'unknown';

// School voice and existing preparation options only. This is not an unlock,
// activation or match-authority table; the destination still owns eligibility.
const copy: Record<School, Record<Locale, UniverseSport>> = {
  tide: {
    en: {
      heading: 'Tide · Place the ball',
      tip: 'Choose placement when the diagonal opens. Equipped Soft Angle can shorten some prepared short diagonal volleys near the net in Live.',
      supportedChoice: 'Train Control, or review Soft Angle under Athlete → Talents when available.',
    },
    ru: {
      heading: 'Прилив · Игра на точность',
      tip: 'Когда открывается диагональ, важна точность. В Live оснащённый «Мягкий угол» может укоротить подготовленный короткий удар с лёта по диагонали у сетки.',
      supportedChoice: 'Выберите «Тренировать контроль» или откройте «Мягкий угол» в разделе «Атлет → Таланты», если он доступен.',
    },
  },
  slipstream: {
    en: {
      heading: 'Slipstream · Make room for two',
      tip: 'Get to the ball early and leave your partner room to cover. A chosen receiving side doesn’t change who serves.',
      supportedChoice: 'Train Agility or pick your receiving side in Live Matchday when available.',
    },
    ru: {
      heading: 'Поток · Место для двоих',
      tip: 'Успевайте к мячу, но оставляйте напарнику место для подстраховки. Сторона приёма не меняет порядок подачи.',
      supportedChoice: 'Выберите «Тренировать ловкость» или сторону приёма в разделе «Матч», если она доступна в Live.',
    },
  },
  kiln: {
    en: {
      heading: 'Kiln · Set up the attack',
      tip: 'Get into position before adding pace. Net pressure brings the pair forward more often; it doesn’t force an overhead.',
      supportedChoice: 'Train Power or choose Net pressure under Game plan.',
    },
    ru: {
      heading: 'Горн · Подготовка атаки',
      tip: 'Сначала займите позицию, потом прибавляйте темп. План «У сетки» чаще выводит пару вперёд, но не заставляет бить сверху.',
      supportedChoice: 'Выберите «Тренировать силу» или попробуйте план «У сетки» перед матчем.',
    },
  },
  bedrock: {
    en: {
      heading: 'Bedrock · Recover as a pair',
      tip: 'After a long exchange, recover your positions together. Endurance’s sporting effect is not established.',
      supportedChoice: 'Choose Endurance training when available, or set Balanced in Matchday to mix net play with deeper coverage.',
    },
    ru: {
      heading: 'Опора · Возвращение в позицию',
      tip: 'После длинного розыгрыша возвращайтесь на позиции вместе. Игровой эффект Выносливости пока не подтверждён.',
      supportedChoice: 'Выберите «Развить выносливость», когда тренировка доступна, или план «Баланс», чтобы сочетать игру у сетки и в глубине.',
    },
  },
  unknown: {
    en: {
      heading: 'Match preparation',
      tip: 'Review your pair and game plan before playing.',
      supportedChoice: 'Open Matchday to see the options already available to you.',
    },
    ru: {
      heading: 'Подготовка к матчу',
      tip: 'Перед сетом проверьте состав пары и план на игру.',
      supportedChoice: 'Откройте «Матч», чтобы посмотреть доступные варианты подготовки.',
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

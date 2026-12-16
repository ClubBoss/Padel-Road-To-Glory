type SchoolId = 'tide' | 'slipstream' | 'kiln' | 'bedrock';
type SceneId = 'opening' | 'testimony' | 'final';

export interface UniverseStory {
  title: string;
  subtitle: string;
  schools: Array<{id: SchoolId; name: string; philosophy: string; artDirection: string}>;
  scenes: Array<{id: SceneId; title: string; caption: string; schoolId: SchoolId; previewOnly: boolean}>;
}

/** Optional original companion to The Unfinished Final, not career authority. */
export function getUniverseStory(language: string): UniverseStory {
  const ru = /^ru(?:-|_|$)/i.test(language);
  const t = (en: string, russian: string) => ru ? russian : en;
  return {
    title: t('The Forgotten Champion', 'Забытый чемпион'),
    subtitle: t('Elena’s unfinished final is one story. The four marks hint at an older one.', 'Несостоявшийся финал Елены — одна история. Четыре знака намекают на другую, более давнюю.'),
    schools: [
      {id: 'tide', name: t('Tide', 'Прилив'),
        philosophy: t('Control: use the glass to turn a hard ball into a playable one.', 'Контроль: используй стекло, чтобы вернуть трудный мяч в игру.'),
        artDirection: t('Harbor light, teal reflections, low benches by the glass.', 'Свет гавани, бирюзовые отражения, низкие скамейки у стекла.')},
      {id: 'slipstream', name: t('Slipstream', 'Поток'),
        philosophy: t('Agility: arrive early enough to leave your partner room.', 'Ловкость: успевай к мячу, оставляя напарнику место.'),
        artDirection: t('Pale blue skies, open stands, shadows crossing the floor.', 'Бледно-голубое небо, открытые трибуны, бегущие по корту тени.')},
      {id: 'kiln', name: t('Kiln', 'Горн'),
        philosophy: t('Power: hit hard when the ball invites it, not just because you can.', 'Сила: бей мощно, когда мяч позволяет, а не просто потому, что можешь.'),
        artDirection: t('Terracotta walls, amber lamps, chalk marks by the baseline.', 'Терракотовые стены, янтарные лампы, меловые отметки у задней линии.')},
      {id: 'bedrock', name: t('Bedrock', 'Опора'),
        philosophy: t('Endurance: stay composed long enough to make the next good decision together.', 'Выносливость: сохраняй спокойствие, чтобы и следующий ход выбрать вместе.'),
        artDirection: t('Stone steps, ochre trim, long late-afternoon shadows.', 'Каменные ступени, охристая отделка, длинные вечерние тени.')},
    ],
    scenes: [
      {id: 'opening', title: t('Four marks, no score', 'Четыре знака, счёта нет'),
        caption: t('An old keepsake bears four school marks. Beside it, the final score is blank. Elena leaves both on the board.', 'На старом жетоне четыре знака школ. Рядом пустая клетка финального счёта. Елена оставляет оба на доске.'),
        schoolId: 'tide', previewOnly: false},
      {id: 'testimony', title: t('Same rally, different memories', 'Один розыгрыш, разные воспоминания'),
        caption: t('One school remembers the attack. Another remembers the space it left behind. The old notes give you both versions, but no final score.', 'Одна школа помнит атаку. Другая — открытый после неё корт. В старой тетради есть обе версии, но нет финального счёта.'),
        schoolId: 'kiln', previewOnly: false},
      {id: 'final', title: t('Leave room for the next pair', 'Оставь место для следующей пары'),
        caption: t('Concept: after your own final, two people can sign the invitation they never accepted together. Your result belongs on a fresh line.', 'Концепт: после твоего финала двое могут подписать приглашение, которое так и не приняли вместе. Твой результат займёт новую строку.'),
        schoolId: 'bedrock', previewOnly: true},
    ],
  };
}

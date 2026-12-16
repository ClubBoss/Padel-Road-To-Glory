type SchoolId = 'tide' | 'slipstream' | 'kiln' | 'bedrock';
type SceneId = 'opening' | 'testimony' | 'final';

export interface UniverseStory {
  title: string;
  subtitle: string;
  schools: Array<{id: SchoolId; name: string; philosophy: string; artDirection: string; witness: string}>;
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
        artDirection: t('Harbor light, teal reflections, low benches by the glass.', 'Свет гавани, бирюзовые отражения, низкие скамейки у стекла.'),
        witness: t('I thought the rally was over. Then the ball came off the glass.', 'Я решил, что розыгрыш окончен. Но мяч отскочил от стекла.')},
      {id: 'slipstream', name: t('Slipstream', 'Поток'),
        philosophy: t('Agility: arrive early enough to leave your partner room.', 'Ловкость: успевай к мячу, оставляя напарнику место.'),
        artDirection: t('Pale blue skies, open stands, shadows crossing the floor.', 'Бледно-голубое небо, открытые трибуны, бегущие по корту тени.'),
        witness: t('Everyone watched the racket. I watched the space the partner left open.', 'Все смотрели на ракетку. Я смотрел туда, где напарник оставил свободное место.')},
      {id: 'kiln', name: t('Kiln', 'Горн'),
        philosophy: t('Power: hit hard when the ball invites it, not just because you can.', 'Сила: бей мощно, когда мяч позволяет, а не просто потому, что можешь.'),
        artDirection: t('Terracotta walls, amber lamps, chalk marks by the baseline.', 'Терракотовые стены, янтарные лампы, меловые отметки у задней линии.'),
        witness: t('The ball sat up. From my seat, it looked like the right time to attack.', 'Мяч поднялся высоко. С моего места казалось: пора атаковать.')},
      {id: 'bedrock', name: t('Bedrock', 'Опора'),
        philosophy: t('Endurance: stay composed long enough to make the next good decision together.', 'Выносливость: сохраняй спокойствие, чтобы и следующий ход выбрать вместе.'),
        artDirection: t('Stone steps, ochre trim, long late-afternoon shadows.', 'Каменные ступени, охристая отделка, длинные вечерние тени.'),
        witness: t('I remember the pause. They looked at each other before the next ball.', 'Я помню паузу. Перед следующим мячом они посмотрели друг на друга.')},
    ],
    scenes: [
      {id: 'opening', title: t('Four marks, no score', 'Четыре знака, счёта нет'),
        caption: t('Elena pins your name beside a blank score. A keepsake on the board bears four marks. Why keep a record of a match without a result?', 'Елена прикрепляет твоё имя рядом с пустой клеткой счёта. На доске старый жетон с четырьмя знаками. Зачем хранить запись о матче без результата?'),
        schoolId: 'tide', previewOnly: false},
      {id: 'testimony', title: t('Same rally, different memories', 'Один розыгрыш, разные воспоминания'),
        caption: t('One witness saw a ball to attack. Another saw the uncovered court. Think of your own pair: what might your partner have seen?', 'Один свидетель увидел удобный мяч для атаки. Другой — открытый корт. Вспомни свою пару: а что увидел бы твой напарник?'),
        schoolId: 'kiln', previewOnly: false},
      {id: 'final', title: t('Leave room for the next pair', 'Оставь место для следующей пары'),
        caption: t('Concept: Elena and Marco can sign the local final invitation without filling its score. Your own pair gets a fresh line, whatever the result.', 'Концепт: Елена и Марко могут подписать приглашение на местный финал, оставив счёт пустым. У твоей пары своя строка, каким бы ни был результат.'),
        schoolId: 'bedrock', previewOnly: true},
    ],
  };
}

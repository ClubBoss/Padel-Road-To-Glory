import type { TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';

type Localized = readonly [en: string, ru: string];
type ShotCopy = Readonly<{ name: Localized; family: Localized; contact: Localized }>;
const copy: Record<TechniqueIdV1, ShotCopy> = {
  soft_angle: {
    name: ['Soft Angle', 'Мягкий угол'], family: ['Water', 'Вода'],
    contact: ['A prepared volley near the net may land shorter on the diagonal.',
      'Подготовленный удар с лёта у сетки может лечь короче по диагонали.'],
  },
  net_rush: {
    name: ['Net Rush', 'Атака у сетки'], family: ['Air', 'Воздух'],
    contact: ['A comfortable volley near the net may find a short open corner.',
      'Удобный удар с лёта у сетки может уйти в короткий открытый угол.'],
  },
  flat_drive: {
    name: ['Flat Drive', 'Плоский драйв'], family: ['Fire', 'Огонь'],
    contact: ['A prepared groundstroke from the back of the court may take a flatter route into open space.',
      'Подготовленный удар с задней линии может полететь ниже в свободную зону.'],
  },
  reset_lob: {
    name: ['Reset Lob', 'Свеча для восстановления'], family: ['Earth', 'Земля'],
    contact: ['A difficult deep ball may become a lob over opponents pressing the net, giving you time to recover.',
      'Сложный мяч в глубине можно вернуть свечой через соперников у сетки, чтобы успеть вернуться в позицию.'],
  },
  overhead_finish: {
    name: ['Overhead Finish', 'Добивание сверху'], family: ['Fire × Air', 'Огонь × Воздух'],
    contact: ['A well-prepared overhead may become a smash into open court.',
      'Удобный подготовленный удар сверху может стать смэшем в свободную зону.'],
  },
  patient_bandeja: {
    name: ['Patient Bandeja', 'Терпеливая бандеха'], family: ['Water × Earth', 'Вода × Земля'],
    contact: ['A difficult overhead may become a controlled, deep bandeja instead of a risky smash.',
      'Вместо рискованного смэша сложный мяч сверху можно сыграть контролируемой бандехой в глубину.'],
  },
  glass_counter: {
    name: ['Glass Counter', 'Контратака от стекла'], family: ['Air × Earth', 'Воздух × Земля'],
    contact: ['A rear-glass return may go deep into an open corner when the opponents press forward.',
      'После заднего стекла мяч может уйти в глубокий открытый угол, когда соперники идут к сетке.'],
  },
};

/** This is only copy. Court callers must use the engine's applied event, never equipped/eligible state. */
export function ordinaryTechniqueName(id: TechniqueIdV1, ru: boolean): string {
  return copy[id].name[ru ? 1 : 0];
}

export function ordinaryTechniqueDescription(id: TechniqueIdV1, ru: boolean) {
  const lang = ru ? 1 : 0;
  return { name: copy[id].name[lang], family: copy[id].family[lang], contact: copy[id].contact[lang] };
}

/** Ordinary Sporting Choice court only. Describes how to try the move, not an activation. */
export function sportingChoiceContactHint(id:TechniqueIdV1,ru:boolean):string|undefined {
  const hint:Partial<Record<TechniqueIdV1,Localized>>={
    soft_angle:['Near the net, aim wide across court with the stick slightly up. A clean volley can take pace off the ball without changing your target.',
      'У сетки цельтесь широко по диагонали, чуть отклонив стик вверх. На удобном мяче с лёта можно смягчить удар, не меняя цели.'],
    net_rush:['Auto only: on a comfortable volley, attack the open corner. In Manual you pick the target.',
      'Только Авто: на удобном мяче с лёта атакует свободный угол. Вручную цель выбираете вы.'],
    flat_drive:['Backcourt: aim and hold up on a prepared groundstroke to try a flatter drive.',
      'С задней линии: прицельтесь и держите стик вверх на подготовленном ударе после отскока.'],
    overhead_finish:['Aim and hold up under a high ball to try an overhead finish.',
      'Под высоким мячом прицельтесь и держите стик вверх, чтобы попробовать добивание.'],
    glass_counter:['After the back glass: aim and hold up for a counter; hold down for a lob.',
      'После заднего стекла: прицельтесь и держите вверх для контратаки, вниз для свечи.'],
  };
  return hint[id]?.[ru?1:0];
}

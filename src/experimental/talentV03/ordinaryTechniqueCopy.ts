import { TECHNIQUE_IDS_V1, techniqueTierV1, validTechniqueLoadoutV1, type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { permanentRank, techniqueAccessV1, techniqueEquippedV1, techniqueLearnedV1, type RpgState } from '../../lib/legacies/progression';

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
    contact: ['On a difficult high ball the bandeja lands closer to where it was aimed.',
      'На трудном высоком мяче бандеха ложится ближе к цели.'],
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
    reset_lob:['Deep in court with both opponents at the net: hold down for a lob. On a hard ball it lands closer to your aim.',
      'В глубине, когда соперники у сетки, держите стик вниз для свечи. На трудном мяче она ляжет точнее.'],
    patient_bandeja:['Under a hard high ball, aim without holding up: the bandeja lands closer to your aim.',
      'Под трудным высоким мячом прицельтесь, не держа стик вверх: бандеха ляжет точнее.'],
  };
  return hint[id]?.[ru?1:0];
}


/** Display only techniques the next ordinary setup could actually freeze.
 * The save's learned/active flags are not themselves a sporting entitlement. */
export function eligibleOrdinaryTechniqueNames(rpg:RpgState, ru:boolean) {
  return TECHNIQUE_IDS_V1.flatMap(id=>{
    const tier=techniqueTierV1(id,axis=>permanentRank(rpg,axis));
    return tier&&techniqueAccessV1(rpg,id)&&techniqueEquippedV1(rpg,id)&&techniqueLearnedV1(rpg,id)
      ? [ordinaryTechniqueName(id,ru)+' '+['I','II','III'][tier-1]] : [];
  });
}

/** Compact neutral legend for the actual frozen Manual catalogue; no promise
 * that a ball is eligible and no substitute for the player's chosen target. */
export function manualTechniqueLegend(version:unknown, loadout:unknown, protectedCourt:boolean, ru:boolean) {
  if(protectedCourt || !validTechniqueLoadoutV1(loadout) || (version!==4&&version!==5&&version!==6))return;
  const t=(en:string,local:string)=>ru?local:en;
  const ids=loadout.active.map(entry=>entry.id);
  const glass=ids.includes('glass_counter'), flat=version>=5&&ids.includes('flat_drive');
  const finish=version>=5&&ids.includes('overhead_finish'), angle=version===6&&ids.includes('soft_angle');
  const names=[glass,flat,finish,angle].filter(Boolean).length;
  if(!names)return;
  const short=angle&&names===1?t('↖ ↗ Soft angle · ↓ Lob','↖ ↗ Мягкий угол · ↓ Свеча')
    : angle?t('↖↗ Angle · ↑ Attack · ↓ Lob','↖↗ Угол · ↑ Атака · ↓ Свеча')
    : glass&&names===1?t('Off glass: ↑ counter attempt · ↓ lob','От стекла: ↑ контратака · ↓ свеча')
    : glass?t('↑ Pressure · ↓ Lob','↑ Давление · ↓ Свеча')
    : flat&&finish?t('↑ Drive / finish · ↓ Lob','↑ Драйв / смэш · ↓ Свеча')
    : flat?t('↑ Drive · ↓ Lob','↑ Драйв · ↓ Свеча'):t('↑ Finish · ↓ Lob','↑ Смэш · ↓ Свеча');
  const contexts=[
    angle?t('At the net aim wide across court and slightly up for a short volley.','У сетки цельтесь широко по диагонали и чуть вверх для короткого удара с лёта.'):undefined,
    flat?t('On a prepared groundstroke, aim and hold up for a drive.','На подготовленном ударе с отскока прицельтесь и держите вверх для драйва.'):undefined,
    finish?t('On a prepared overhead, aim and hold up for a finish.','На подготовленном ударе сверху прицельтесь и держите вверх для добивания.'):undefined,
    glass?t('Off glass, aim and hold up for a counter attempt.','После стекла прицельтесь и держите вверх для контратаки.'):undefined,
  ].filter(Boolean);
  return {short,help:contexts.join(' ')+' '+t('Down still requests a lob; the contact decides whether a technique is possible.',
    'Вниз по-прежнему означает свечу; возможность приёма зависит от контакта.')};
}

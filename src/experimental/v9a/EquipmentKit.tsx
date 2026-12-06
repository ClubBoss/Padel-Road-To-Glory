import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import { getRacketTuningLevel, racketTuningMatchModifiers } from '../../core/progression/racketTuning';
import { RacketThumbnail } from '../../ui/components/RacketThumbnail';
import { PrizeBag } from '../v8b/LootPanels';
import { lootState, toggleChampionShirt } from '../v8b/earnedLoot';
import { DELTA_AXES, effectiveAxes, equipDeltaEdition, type DeltaState } from '../w19/deltaEngine';
import { CARBON_REWARD_FRAMES, CLUB_FRAMES, careerAppearance, isClubFrame } from './equipment';
import { earnedFrames, equipClubFrame, framePool, frameValue, nextFrameEvent, revealFrame, type EarnedFrameId, type FramePrize } from './earnedFrames';

type Localize = (en: string, ru: string) => string;
type Action = (modify: (state: DeltaState) => DeltaState) => void;
const control = 'min-h-[44px] rounded-lg padel-control px-3 py-2 text-sm font-bold disabled:opacity-45';
const panel = 'rounded-xl padel-inset border p-3 flex flex-col gap-2';
const axisLabels = {power:['Power','Сила'], agility:['Agility','Ловкость'], control:['Control','Контроль']} as const;
const names = {
  balanced:['Balanced','Баланс'], control:['Control','Контроль'], attack:['Attack','Атака'],
  common:['Common','Обычная'], uncommon:['Uncommon','Необычная'], rare:['Rare','Редкая'],
} as const;
const localized = (text: readonly [string,string], t: Localize) => t(text[0],text[1]);
const name = (id: EarnedFrameId, t: Localize) => localized(isClubFrame(id) ? CLUB_FRAMES[id].name : CARBON_REWARD_FRAMES[id].name,t);
const style = (id: EarnedFrameId) => isClubFrame(id) ? CLUB_FRAMES[id].visualStyle : EQUIPMENT_CATALOG[CARBON_REWARD_FRAMES[id].racketId]?.racketSpecs?.visualStyle;

function racketAxes(s: DeltaState) {
  const axes = effectiveAxes(s);
  const racket = s.athlete.equippedItems.racket;
  const specs = EQUIPMENT_CATALOG[racket]?.racketSpecs;
  const tuning = racketTuningMatchModifiers(racket,getRacketTuningLevel(s.athlete,racket)).axes;
  return {
    power:axes.power + (specs?.powerMod ?? 0) / 10 + tuning.power,
    agility:axes.agility + (specs?.maneuverabilityMod ?? 0) / 10 + tuning.agility,
    control:axes.control + (specs?.controlMod ?? 0) / 10 + tuning.control,
  };
}

export function FrameOpportunity({state,t}: {state:DeltaState;t:Localize}) {
  const event = nextFrameEvent(state);
  if (!event) return null;
  const pool = framePool(event);
  const goal = event === 'first-win' ? t('Win your first club set','Выиграйте первый клубный сет') :
    event === 'title-1' ? t('Win the club title','Завоюйте клубный титул') :
    event === 'title-2' ? t('Win the regional title','Завоюйте региональный титул') :
    event === 'title-3' ? t('Win the Coastal Masters title','Завоюйте титул Прибрежного мастерса') :
    t('Win the Arena title','Завоюйте титул Арены');
  return <details className="rounded-lg padel-inset border px-2" data-testid="v9a-frame-opportunity">
    <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-bold">{goal} · {t('racket prize','ракетка в награду')}</summary>
    <p className="pb-2 text-xs">{pool.map(item=>name(item,t)).join(' / ')} · {t('Equal chance per frame.','Шансы одинаковы для каждой модели.')}</p>
    <p className="pb-2 text-xs">{formatCashCents(frameValue(event))} {t('of this prize is exchanged for a new frame. If you own it, you keep the full cash prize.','из призовых идут на новую ракетку. Если она уже есть, все призовые остаются вам.')}</p>
  </details>;
}

export function EarnedFrameReceipt({prize,t,action,active,onKit}: {prize:FramePrize;t:Localize;action:Action;active:boolean;onKit?:()=>void}) {
  return <section className={panel} data-testid={'v9a-frame-prize-'+prize.event}>
    {prize.opened ? <>
      <div className="flex items-center gap-2">
        <RacketThumbnail style={style(prize.item) ?? 'starter'} size={38}/>
        <div>
          <strong className="text-[#F7D496]">{name(prize.item,t)}</strong>
          <p className="text-xs">{prize.duplicate ? t('Already owned · full cash prize retained','Уже есть · все призовые получены деньгами') :
            t('Added to your kit','Добавлена в экипировку') + (prize.exchangedCents ? ' · ' + formatCashCents(prize.exchangedCents) + ' ' + t('from the purse','из призовых') : '')}</p>
        </div>
      </div>
      {onKit && !prize.duplicate && <button type="button" className={control} onClick={onKit}>{t('View your rackets','Посмотреть ракетки')}</button>}
    </> : <>
      <div className="flex items-center gap-2">
        <PrizeBag/>
        <div><strong className="text-[#F7D496]">{t('Earned racket bag','Заработанная сумка с ракеткой')}</strong>
          <p className="text-xs">{t('Your prize is already saved. Open when you like.','Награда уже сохранена. Откройте в любое время.')}</p></div>
      </div>
      <button type="button" className={control} disabled={!active} onClick={()=>action(s=>revealFrame(s,prize.event))}>{t('Reveal racket prize','Показать награду')}</button>
    </>}
  </section>;
}

export function EquipmentKit({state,t,action,active,kit}: {state:DeltaState;t:Localize;action:Action;active:boolean;kit:number}) {
  const awards = earnedFrames(state);
  if (!awards || !awards.prizes.length) return null;
  const owned = [...new Set([
    ...awards.prizes.map(p=>p.item).filter(isClubFrame),
    ...(['placement','overhead'] as const).filter(id=>state.workshop?.[id] !== undefined),
  ])];
  const championShirt = lootState(state)?.championShirt ?? false;
  const appearance = careerAppearance(state,kit,championShirt);
  const equipped = state.clubFrame ?? (state.workshop?.active === 'original' ? undefined : state.workshop?.active);
  const unlocked = {...state,draft:null};
  const current = racketAxes(unlocked);
  const saved = awards.prizes.filter(prize=>!prize.opened);
  return <section className={panel} data-testid="v9a-equipment" aria-label={t('Your rackets','Ваши ракетки')}>
    <div className="flex items-center gap-2" data-testid="v9a-equipped" data-racket={appearance.racketId} data-outfit={appearance.outfitId}>
      <RacketThumbnail style={appearance.racketStyle ?? 'starter'} size={40}/>
      <div><strong>{equipped ? name(equipped,t) : t('Original frame','Исходная ракетка')}</strong>
        <p className="text-xs">{t('Equipped for your next set','Выбрана для следующего сета')}</p></div>
    </div>
    <details>
      <summary className="min-h-[44px] flex cursor-pointer items-center font-bold">{t('Compare your rackets','Сравнить ракетки')} · {owned.length + 1}</summary>
      {[undefined,...owned].map(id=>{
        const frame = id ? isClubFrame(id) ? CLUB_FRAMES[id] : CARBON_REWARD_FRAMES[id] : undefined;
        const equip = (s:DeltaState) => !id || !isClubFrame(id) ? equipDeltaEdition(s,id ?? 'original') : equipClubFrame(s,id);
        const comparison = racketAxes(equip(unlocked));
        return <div key={id ?? 'original'} className="mb-2 rounded-lg border border-white/15 p-2" data-testid={'v9a-racket-'+(id ?? 'original')}>
          <div className="flex items-center gap-2">
            <RacketThumbnail style={(id ? style(id) : 'starter') ?? 'starter'} size={32}/>
            <div className="min-w-0">
              <strong className="text-sm">{id ? name(id,t) : t('Original frame','Исходная ракетка')}</strong>
              {frame && <p className="text-xs">{localized(names[frame.profile],t)} · {localized(names[frame.rarity],t)} · {id && isClubFrame(id) ? t('Club tier','Клубный класс') : t('Academy tier','Класс академии')}</p>}
            </div>
          </div>
          {id === equipped ? <p className="text-xs text-[#62BF94]">{t('Equipped','Экипирована')}</p> : <>
            <p className="text-xs">{DELTA_AXES.map(axis=>{
              const change = comparison[axis]-current[axis];
              return localized(axisLabels[axis],t) + ' ' + (change >= 0 ? '+' : '−') + Math.abs(change).toFixed(2);
            }).join(' · ')}</p>
            <button type="button" className={control} disabled={!active || Boolean(state.draft)} onClick={()=>action(equip)}>{t('Equip racket','Выбрать ракетку')}</button>
          </>}
        </div>;
      })}
    </details>
    {lootState(state)?.prizes.some(prize=>prize.item==='champion-shirt') &&
      <button type="button" className={control} aria-pressed={championShirt} disabled={!active} onClick={()=>action(toggleChampionShirt)}>
        {championShirt ? t('Wear original jersey','Надеть исходную форму') : t('Wear champion jersey','Надеть форму чемпиона')}
      </button>}
    {saved.map(prize=><EarnedFrameReceipt key={prize.event} {...{prize,t,action,active}}/>)}
    <FrameOpportunity state={state} t={t}/>
  </section>;
}

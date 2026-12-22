import {primeRecoveryPermille} from './primeEndurance';
import type { RpgState } from '../../lib/legacies/progression';
import type { T } from '../waveX2/waveX2Model';
import { nextPrime, primeLevel, primeProjection, PRIME_AXES } from './athletePrime';
import type { PrimaryAxes } from '../../core/types';
import {premiumSport4Enabled} from './flag';
import {primeTitle} from './primeTitles';
import { useLongTerm } from './context';

const SHORT = { power: ['PWR', 'СИЛ'], agility: ['AGI', 'ЛОВ'], control: ['CTL', 'КОН'] } as const;
/** Past Lv 100: prime levels on the same XP, and the bounded prime form they project. */
export function PrimeCadence({ rpg, axes, effort, t, ru }: { rpg: RpgState; axes: PrimaryAxes; effort?: Partial<Record<'power' | 'agility' | 'control', number>>; t: T; ru: boolean }) {
  const mode=Boolean(useLongTerm())&&typeof location!=='undefined'?new URLSearchParams(location.search).get('visionLongTerm1'):null;
  const active=mode==='2'||mode==='3'||mode==='4'||(mode==='5'||mode==='6'||mode==='7'), scale=mode==='3'||mode==='4'||(mode==='5'||mode==='6'||mode==='7')?.5:1;
  const next = nextPrime(rpg), p = primeProjection(rpg, axes, active?undefined:effort), level = primeLevel(rpg);
  const title=mode==='7'&&typeof location!=='undefined'&&premiumSport4Enabled(new URLSearchParams(location.search))?primeTitle(level):undefined;
  return <div className="x2-small" data-testid="prime-cadence">
    <span>{t(`Athlete Lv 100 · Prime ${level}`, `Ур. атлета 100 · Прайм ${level}`)} · {t('XP', 'XP')} {next.into}/{next.need}</span>
    {title?.now&&<strong data-testid="prime-recognition"> · {t(title.now[1],title.now[2])}{title.next&&<small> · {t(`Next recognition: ${title.next[1]} in ${title.toNext} Prime levels`,`Следующая отметка: ${title.next[2]}, через ${title.toNext} ур. Прайм`)}</small>}</strong>}
    <meter min={0} max={next.need} value={next.into} style={{ display: 'block', width: '100%' }} aria-label={t('XP toward next prime level', 'Опыт до следующего уровня Прайм')} />
    <small data-testid="prime-form">{(mode==='3'||mode==='4'||(mode==='5'||mode==='6'||mode==='7'))?t('Prime physical form', 'Физическая форма Прайм'):t('Prime form', 'Форма Прайм')}: {PRIME_AXES.map(a => `${SHORT[a][ru ? 1 : 0]} +${(p.total[a]*scale).toFixed(2)}`).join(' · ')}
      {' · '}{t(`next level +${(p.nextGain*scale).toFixed(3)} ${SHORT[p.lead][0]}; each level adds less`, `след. уровень +${(p.nextGain*scale).toFixed(3)} ${SHORT[p.lead][1]}; каждый уровень даёт меньше`)}
      {' · '}{(mode==='4'||(mode==='5'||mode==='6'||mode==='7'))?t('between-point recovery +'+((primeRecoveryPermille(rpg)-1000)/10).toFixed(1)+'%; P/A/C form in ordinary Live and final-club Classic Quick, no recovery bonus in Quick','восстановление между розыгрышами +'+((primeRecoveryPermille(rpg)-1000)/10).toFixed(1)+'%; форма СИЛ/ЛОВ/КОН в Live и Quick финального клуба, без бонуса к восстановлению в Quick'):mode==='3'?t('earned XP form in ordinary Live and final-club Quick; classic uses its own strength scale; Endurance and protected formats unchanged','форма за заработанный XP в обычном Live и Quick финального клуба; классический режим использует свою шкалу; выносливость и защищённые форматы без изменений'):active?t('earned XP form in ordinary Live; Endurance unchanged; no protected Quick bonus','форма за заработанный XP в обычном Live; выносливость без изменений; без бонуса в защищённом Quick'):t('follows your development points; simulated projection only; not yet on court', 'следует за вашими очками развития; только прогноз симуляции; на корте пока нет')}</small>
  </div>;
}

/** Home gym level tail: Prime progress in the Long-Term TEST at Lv 100, otherwise the usual line. */
export function PrimeOrDone({ rpg, atCap, t }: { rpg: RpgState; atCap: boolean; t: T }) {
  const on = Boolean(useLongTerm());
  if (on && atCap) {
    const next = nextPrime(rpg), level = primeLevel(rpg);
    return <> · {t(`Prime ${level}`, `Прайм ${level}`)} <span className="x2-num">{next.into}/{next.need} XP</span></>;
  }
  return <> · {t('all development points earned', 'все очки развития получены')}</>;
}

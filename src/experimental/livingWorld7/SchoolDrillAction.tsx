import { useRef, useState } from 'react';
import { OwnWarmupDialog } from '../waveX2/OwnWarmupDialog';
import type { T } from '../waveX2/waveX2Model';
import type { SchoolDrillOffer } from './schoolDrill';

export type SchoolDrillBridge = Readonly<{
  offer: (school:SchoolDrillOffer['school'])=>SchoolDrillOffer|undefined;
  returnToMatch: (offer:SchoolDrillOffer,keyboard:boolean)=>boolean;
}>;

/** One optional action in the existing club mentor card, not a second
 * school-navigation or career setup system. */
export function SchoolDrill({offer,ru,t,returnToMatch}:{
  offer:SchoolDrillOffer;ru:boolean;t:T;returnToMatch:SchoolDrillBridge['returnToMatch'];
}) {
  const [active,setActive]=useState<{key:string;keyboard:boolean}>();
  const opener=useRef<HTMLButtonElement>(null);
  const cancel=()=>{setActive(undefined);requestAnimationFrame(()=>opener.current?.focus({preventScroll:true}));};
  return <div className="lw-mentor-discipline" data-testid={`lw-school-drill-${offer.school}`} data-actual-build={offer.actualBuild}>
    <button ref={opener} type="button" className="x2-btn is-small lw-action-btn" style={{minHeight:44}}
      data-testid={`lw-school-practice-${offer.school}`}
      onClick={event=>setActive({key:offer.key,keyboard:event.detail===0})}>
      {offer.label[ru?'ru':'en']}
    </button>
    <small>{offer.actualBuild?t('With your current build · no rewards','С текущей сборкой · без наград'):
      t('Standard practice athlete · no rewards','Стандартный тренировочный атлет · без наград')}</small>
    {active?.key===offer.key && <OwnWarmupDialog loaded={offer.loaded} locale={ru?'ru':'en'} {...offer.mode}
      notice={offer.actualBuild
        ? t(`School practice with your real gear and techniques. Practice plan only. Back to Matchday: ${offer.rival}. No rewards.`,
            `Тренировка школы с вашей экипировкой и приёмами. План только для тренировки. К матчу: ${offer.rival}. Без наград.`)
        : t(`Standard athlete and feed, not your next opponents or your gear. Back to Matchday: ${offer.rival}. No rewards.`,
            `Стандартный атлет и мяч, не ваши соперники или экипировка. К матчу: ${offer.rival}. Без наград.`)}
      cancel={cancel} close={()=>{if(returnToMatch(offer,active.keyboard))setActive(undefined);else cancel();}} />}
  </div>;
}

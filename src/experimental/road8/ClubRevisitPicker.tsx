import { useState } from 'react';
import { Play } from 'lucide-react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { PLAN_LABELS } from '../waveX2/LivingPlans';
import { venueName, type T } from '../waveX2/waveX2Model';
import type { eligibleClubRevisitPairs } from './clubRevisit';
import './clubRevisit.css';

type Pair = ReturnType<typeof eligibleClubRevisitPairs>[number] & {completed?:boolean};

/** Detour from the normal Arena programme, never a persisted club or Quick choice. */
export function ClubRevisitPicker({pairs, plan, side, disabled, onPlay, ru, t}: {
  pairs: readonly Pair[]; plan: MatchPlan; side?: 'left'|'right'; disabled: boolean;
  onPlay:(club:number,rival:string)=>void; ru:boolean; t:T;
}) {
  const [chosen,setChosen]=useState<string>();
  const selected=pairs.find(pair=>`${pair.club}:${pair.rival}`===chosen);
  const clubs=[...new Set(pairs.map(pair=>pair.club))];
  const completed=pairs.filter(pair=>pair.completed).length;
  const next=pairs.find(pair=>!pair.completed);
  if(!pairs.length)return null;
  return <details className="road8-revisit" data-testid="road8-club-revisit">
    <summary>{t('Revisit earlier clubs · Live', 'Вернуться в прежние клубы · Live')}</summary>
    <p className="x2-small">{t('Face familiar rivals at champion strength, using your current athlete, kit and partner. Earn on ordinary Arena terms; these sets do not qualify for Cups or titles.', 'Сыграйте со знакомыми парами уровня чемпионов, со своим атлетом, экипировкой и партнёром. Награды как в обычном сете Арены; в зачёт отбора к кубкам и титулам не идёт.')}</p>
    <p className="x2-small" data-testid="road8-revisit-progress">
      {t(`Veteran rivalries won: ${completed}/${pairs.length}`,`Победы в ветеранских встречах: ${completed}/${pairs.length}`)}
      {next ? <> · {t('Next unclaimed rivalry: ','Следующая встреча без ветеранской победы: ')}{next.rival}</>
        : <> · {t('All earned veteran rivals beaten','Все знакомые пары обыграны в ветеранских встречах')}</>}
    </p>
    {clubs.map(club=><div key={club} className="road8-revisit-club">
      <strong>{venueName(pairs.find(p=>p.club===club)!.venue,ru)}</strong>
      <div className="x2-pick" role="group" aria-label={venueName(pairs.find(p=>p.club===club)!.venue,ru)}>
        {pairs.filter(p=>p.club===club).map(pair=><button key={pair.rival} type="button"
          disabled={disabled} aria-pressed={selected===pair} data-testid={`road8-rival-${pair.rival}`}
          onClick={()=>setChosen(`${club}:${pair.rival}`)}>{pair.rival}
            {pair.completed && <small className="road8-revisit-won">{t('Won','Победа')}</small>}
          </button>)}
      </div>
    </div>)}
    {selected && <><p className="x2-small" data-testid="road8-revisit-preparation">
      {selected.rival} · {venueName(selected.venue,ru)} · {PLAN_LABELS[ru?'ru':'en'][plan]} · {side==='left'?t('Receive left','Приём слева'):side==='right'?t('Receive right','Приём справа'):t('Current court side','Текущая сторона')}
    </p><button type="button" className="x2-btn is-quiet road8-revisit-play" data-testid="road8-club-play-live"
      disabled={disabled} onClick={()=>onPlay(selected.club,selected.rival)}>
      <Play size={16} aria-hidden="true" />{t('Play Live vs '+selected.rival,'Играть Live: '+selected.rival)}
    </button></>}
  </details>;
}

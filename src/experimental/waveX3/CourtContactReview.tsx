import { ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';
import { useState } from 'react';
import { COURT_WORLD } from '../integratedMatch/courtProjection';
import type { AthleteActionKind } from '../integratedMatch/contract';
import type { Gesture } from '../livePractice/simulation';
import type { Surface } from '../livePractice/ball';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { T } from '../waveX2/waveX2Model';
import { complementaryPracticeRole, contactTechnique, type CourtContactClip } from './courtContactClips';
import type { PartnerWarmupRole } from '../livePractice/partnerWarmup';

const shotLabels: Partial<Record<AthleteActionKind, [string,string]>> = {
  serve:['Serve','Подача'],
  forehand:['Forehand','Справа'],
  backhand:['Backhand','Слева'],
  lob:['Lob','Свеча'],
  volley_fh:['Forehand volley','С лёта справа'],
  volley_bh:['Backhand volley','С лёта слева'],
  bandeja:['Bandeja','Бандеха'],
  smash:['Smash','Смэш'],
};
const gestureLabels:Record<Gesture|'auto',[string,string]> = {
  pressure:['Pressure','Давление'], finesse:['Finesse','Мягкий удар'], placed:['Placement','Удар по месту'], auto:['Auto','Авто'],
};
const surfaceLabels:Record<Surface,[string,string]> = {
  floor:['Bounce','Отскок от пола'], net:['Net contact','Касание сетки'],
  glass:['Glass contact','Отскок от стекла'],mesh:['Mesh contact','Касание решётки'],out:['Out','Аут'],
};
const actorIndex={alex:0,mateo:1,mia:2,leo:3} as const;
const { HALF_W, HALF_L, SERVICE_LINE_Z } = COURT_WORLD;

function stepLabel(step:CourtContactClip['steps'][number],setup:LiveMatchRecord['setup'],t:T) {
  if (step.kind==='surface') return t(...surfaceLabels[step.surface]);
  const index=actorIndex[step.actor];
  const farNames=setup.rivalName.split(' & ');
  const actor=(index>=2 && farNames.length===2 ? farNames[index-2]?.trim() : undefined) ||
    setup.athletes[index].name;
  const shot=step.kind==='serve' ? t('Serve','Подача') :
    step.offGlass ? t('Return off glass','Ответ после стекла') :
    t(...(shotLabels[step.action] ?? ['Shot','Удар']));
  return `${actor} · ${shot}`;
}

export function CourtContactReview({clips,setup,t,onPractice,onPairPractice}:{
  clips:readonly CourtContactClip[]; setup:LiveMatchRecord['setup']; t:T;
  onPairPractice?: (role:PartnerWarmupRole,keyboard:boolean) => void;
  onPractice?: (kind: 'glass'|'net', keyboard: boolean) => void;
}) {
  const [selection,setSelection]=useState({kind:clips[0]?.kind, step:clips[0]?.focus ?? 0});
  const clip=clips.find(candidate=>candidate.kind===selection.kind) ?? clips[0];
  if (!clip) return null;
  const index=Math.min(selection.step,clip.steps.length-1);
  const step=clip.steps[index];
  const kindLabel=(kind:CourtContactClip['kind'])=>kind==='glass' ? t('Off the glass','После стекла')
    : kind==='net' ? t('At the net','У сетки') : ordinaryTechniqueName(kind==='rush'?'net_rush':kind==='angle'?'soft_angle':kind==='drive'?'flat_drive':kind==='finish'?'overhead_finish':kind==='reset'?'reset_lob':kind==='patient'?'patient_bandeja':'glass_counter',t('en','ru')==='ru');
  const practiceKind=clip.kind==='glass'||clip.kind==='net'?clip.kind:undefined;
  const label=stepLabel(step,setup,t);
  const positions=clip.pairAt?.get(step.tick);
  const otherRole=positions && onPairPractice ? complementaryPracticeRole(step) : undefined;
  const pair=positions ? (['alex','mateo'] as const).map((actor,i)=>({
    ...positions[actor], actor, name:setup.athletes[i].name, number:i+1,
    color:i===0 ? '#81e3e0' : '#dfa9ff',
  })) : [];
  const manual=step.kind==='stroke' && step.actor==='alex' && step.requested && step.resolved
    ? {requested:t(...gestureLabels[step.requested]),resolved:t(...gestureLabels[step.resolved]),
        shot:t(...(shotLabels[step.action] ?? ['Shot','Удар']))}
    : undefined;
  const technique=index===clip.focus && clip.technique && contactTechnique(step,setup)?.id===clip.technique ? clip.kind : undefined;
  const response=technique ? clip.steps[index+1] : undefined;
  const rivalReply=technique ? clip.steps.slice(index+1).find(e=>e.kind==='stroke'&&(e.actor==='mia'||e.actor==='leo')) : undefined;
  const terminal=technique ? clip.terminal : undefined;
  const meters=(depth:number) => new Intl.NumberFormat(t('en','ru'),{maximumFractionDigits:1}).format(Math.abs(depth));

  return <section className="x2-contact-review" aria-label={t('Recorded court contacts','Контакты записанного розыгрыша')}>
    <strong>{t('See the rally contacts','Контакты на корте')}</strong>
    <div className="x2-contact-review-controls">
      {clips.map(candidate=><button key={candidate.kind} type="button" className="x2-btn is-quiet" data-testid={`court-clip-${candidate.kind}`}
        aria-pressed={candidate.kind===clip.kind}
        onClick={()=>setSelection({kind:candidate.kind,step:candidate.focus})}>
        {kindLabel(candidate.kind)}
      </button>)}
    </div>
    <div className="x2-contact-review-figure">
      <svg className="x2-contact-review-court" role="img" aria-label={t(`${label} · overhead court`,`${label} · корт сверху`)}
        viewBox={`-${HALF_W+1} -${HALF_L+1} ${2*(HALF_W+1)} ${2*(HALF_L+1)}`}>
        <rect x={-HALF_W} y={-HALF_L} width={2*HALF_W} height={2*HALF_L} rx=".08"
          fill="#142b39" stroke="#92afc1" strokeWidth=".13" />
        <path d={`M${-HALF_W} 0H${HALF_W} M${-HALF_W} ${-SERVICE_LINE_Z}H${HALF_W} M${-HALF_W} ${SERVICE_LINE_Z}H${HALF_W} M0 ${-SERVICE_LINE_Z}V${SERVICE_LINE_Z}`}
          fill="none" stroke="#92afc1" strokeWidth=".11" />
        {clip.steps.slice(0,index).map((previous,i)=><circle key={i} cx={previous.x} cy={previous.z} r=".24" fill="#8dd4dd" opacity=".56"/>)}
        {pair.map(player=><g key={player.actor} data-testid={`result-court-position-${player.actor}`}
          transform={`translate(${player.x} ${player.z})`}>
          <circle r=".62" fill="#142b39" stroke={player.color} strokeWidth=".23"/>
          <text textAnchor="middle" dominantBaseline="central" fontSize=".86" fontWeight="bold" fill={player.color}>{player.number}</text>
        </g>)}
        <circle cx={step.x} cy={step.z} r=".46" fill="#ffdb80" stroke="#0f212b" strokeWidth=".15"/>
      </svg>
      <div className="x2-contact-review-caption">
        <p className="x2-contact-review-event"><strong>{label}</strong><br />
          <small>{t(`Point ${clip.point} · contact ${index+1}/${clip.steps.length}`,`Очко ${clip.point} · контакт ${index+1}/${clip.steps.length}`)}</small></p>
        {technique && (response||terminal) && <p className="x2-contact-review-technique" data-testid="result-technique-contact" data-technique={clip.technique}>
          <strong>{kindLabel(technique)}</strong><br/>
          {response?.kind==='stroke' && rivalReply ? t('The rival returned it before the bounce.', 'Соперник ответил до отскока.')
            : response?.kind==='surface' && response.surface==='floor' && response.team==='far' ? t('Landed in play. Step forward to see where.', 'Мяч остался в игре. Следующий шаг покажет отскок.')
            : response ? t('Next recorded contact:','Следующий записанный контакт:')+' '+stepLabel(response,setup,t)+'.' : null}
          {rivalReply && response!==rivalReply && <small>{' '}{t('Reply:','Ответ:')} {stepLabel(rivalReply,setup,t)}.</small>}
          {terminal && !rivalReply && <small>{' '}{terminal.winner==='near'?t('Point won on this outgoing ball.','Очко выиграно на этом ударе.'):t('Point lost on this outgoing ball.','Очко проиграно на этом ударе.')}</small>}
          {step.kind==='stroke' && Number.isFinite(step.speed) && step.speed>0 && <small className="x2-contact-review-speed">{t('Contact speed','Скорость удара')}: {meters(step.speed)} {t('m/s','м/с')}</small>}
          {technique==='angle' && step.kind==='stroke' && step.softAngle && <small>
            {' '}{t(`Target depth ${meters(step.softAngle.fromDepth)} → ${meters(step.softAngle.toDepth)} m.`,
                    `Глубина цели ${meters(step.softAngle.fromDepth)} → ${meters(step.softAngle.toDepth)} м.`)}
          </small>}
        </p>}
        {pair.length>0 && <ul className="x2-contact-review-pair" aria-label={t('Pair positions at contact','Позиции пары при контакте')}>
          {pair.map(player=><li key={player.actor}>
            <span className="x2-contact-review-key" style={{color:player.color}} aria-hidden="true">{player.number}</span>
            <span><strong>{player.name}</strong><br/><small>{t(`${meters(player.z)} m from the net`,`${meters(player.z)} м от сетки`)}</small></span>
          </li>)}
        </ul>}
        {manual && <p data-testid="result-court-manual-gesture">
          <small>{t('Manual request','Запрос вручную')}: {manual.requested}<br/>
          {t('Played','Выполнено')}: {manual.resolved} · {manual.shot}</small>
        </p>}
      </div>
      <small className="x2-contact-review-note">{t('Your side at the bottom. Recorded contacts, not ball flight.',
        'Ваша половина внизу. Показаны контакты, не траектория.')}</small>
    </div>
    <div className="x2-contact-review-controls">
      <button type="button" className="x2-btn is-quiet" disabled={index===0}
        onClick={()=>setSelection({kind:clip.kind,step:index-1})}>{t('Previous contact','Предыдущий')}</button>
      <button type="button" className="x2-btn is-quiet" disabled={index===clip.steps.length-1}
        onClick={()=>setSelection({kind:clip.kind,step:index+1})}>{t('Next contact','Следующий')}</button>
    </div>
    {onPractice && practiceKind && <div className="x2-contact-review-controls">
      <button type="button" className="x2-btn is-quiet" data-testid="result-contact-practice"
        onClick={event=>onPractice(practiceKind,event.detail===0)}>
        {clip.kind==='glass' ? t('Practice a return off glass','Потренировать ответ после стекла')
          : t('Practice a volley','Потренировать удар с лёта')}
      </button>
      {otherRole && onPairPractice && <button type="button" className="x2-btn is-quiet"
        data-testid="result-contact-pair-practice" data-role={otherRole} onClick={event=>onPairPractice(otherRole,event.detail===0)}>
        {otherRole==='cover' ? t('Cover for Mateo on a practice serve','Подстраховать Матео на тренировочной подаче')
          : t('Receive with Mateo covering','Принять подачу со страховкой Матео')}
      </button>}
      <small>{t('Standard drill, no rewards. Return to this matchup when you leave.',
        'Стандартное упражнение без наград. После выхода — подготовка к этой встрече.')}</small>
    </div>}
  </section>;
}

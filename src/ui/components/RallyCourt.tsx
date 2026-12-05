import type { CSSProperties } from 'react';
import type { MatchScoreEvent } from '../../core/match/contracts';
import type { RallyPair, RallyShot, RallyStroke, RallyZone } from '../../core/match/rallyTrace';
import { heroArt, partnerArt, type AthletePose } from '../../game/assets/livingAthleteArt';
import { AthleteFrame } from './AthleteFrame';

function spot(pair: RallyPair, zone: RallyZone) {
  const near = pair === 'player_pair';
  const net = zone.endsWith('net');
  const offset = near ? (net ? 48 : 62) : (net ? 45 : 37);
  return { x: 150 + (zone.startsWith('left') ? -offset : offset), y: near ? (net ? 204 : 264) : (net ? 148 : 109) };
}

const overheads: ReadonlySet<RallyShot> = new Set(['smash', 'vibora', 'bandeja']);
const apexByShot: Partial<Record<RallyShot, number>> = { lob: 70, bandeja: 29, vibora: 14, smash: 5, chiquita: 12 };

function ballPath(stroke: RallyStroke, targetPair: RallyPair) {
  const from = spot(stroke.pair, stroke.from);
  const to = spot(targetPair, stroke.to);
  const startY = from.y - (overheads.has(stroke.shot) ? 36 : 22);
  const endY = to.y - 14;
  const apex = apexByShot[stroke.shot] ?? 18;
  const controlY = Math.max(30, (startY + endY) / 2 - apex);
  return { d: 'M' + from.x + ' ' + startY + ' Q' + ((from.x + to.x) / 2) + ' ' + controlY + ' ' + to.x + ' ' + endY,
    from, startY, to, endY };
}

export function RallyCourt({ stroke, point = 0, step = 0, moving = false, speed = 1, reducedMotion = false,
  leftName, rightName, rivalNames, playerSide, result, formation = false, kitStage = 1 }: {
  stroke?: RallyStroke; point?: number; step?: number; moving?: boolean; speed?: number; reducedMotion?: boolean;
  leftName: string; rightName: string; rivalNames: readonly string[]; playerSide: 'left' | 'right';
  result?: MatchScoreEvent; formation?: boolean; kitStage?: number;
}) {
  const targetPair = stroke?.pair === 'player_pair' ? 'opponent_pair' : 'player_pair';
  const path = stroke && ballPath(stroke, targetPair);
  const animate = Boolean(stroke && moving && !reducedMotion);
  const key = point + ':' + step;
  const visualSpeed = (440 / speed) + 'ms';
  const actors = (['opponent_pair', 'player_pair'] as const).flatMap(pair => (['left', 'right'] as const).map((side, i) => {
    const zone = stroke?.pair === pair ? stroke.from : stroke && targetPair === pair ? stroke.to : undefined;
    const depth = zone?.endsWith('net') ? 'net' : 'back';
    const far = pair === 'opponent_pair';
    const name = far ? (rivalNames[i] ?? 'Rival ' + (i + 1)) : (i === 0 ? leftName : rightName);
    const active = stroke?.pair === pair && Boolean(stroke.from.startsWith(side));
    const receiving = Boolean(stroke && targetPair === pair && stroke.to.startsWith(side));
    const pose: AthletePose = active && stroke ? (overheads.has(stroke.shot) ? 'overhead' : 'swing')
      : result && !stroke ? (result.winningPair === pair ? 'celebrate' : 'reset') : far ? 'ready' : 'rear';
    return { pair, side, far, name, active, receiving, pose,
      art: far ? (i === 0 ? 'rival_a' : 'rival_b') as 'rival_a' | 'rival_b'
        : side === playerSide ? heroArt(kitStage) : partnerArt(name),
      ...spot(pair, (side + '_' + depth) as RallyZone) };
  }));
  actors.sort((a, b) => a.y - b.y);
  return <svg viewBox="0 0 300 330" className="mx-auto block w-full max-w-[340px] bg-[#142027]" role="img"
    aria-label={(formation ? 'Doubles formation' : 'Doubles court rally visualization') + '. Your pair: ' + leftName + ', ' + rightName + '.'}
    data-testid={formation ? 'court-formation' : 'rally-court'}>
    <rect width="300" height="330" fill="#142027"/>
    <image href="/assets/w13/municipal-court.png" width="300" height="330" style={{ imageRendering: 'pixelated' }}/>
    <g aria-hidden="true">
      <rect x="56" y="174" width="188" height="10" fill="#132c36" opacity=".85"/>
      <path d="M56 177h188 M56 180h188" stroke="#618991" strokeWidth=".7"/>
      {Array.from({ length: 47 }, (_, i) => i * 4 + 58).map(x =>
        <path key={x} d={`M${x} 175v9`} stroke="#618991" strokeWidth=".6"/>)}
      <path d="M56 174h188" stroke="#f3e4bb" strokeWidth="1.6"/>
      <path d="M56 172v15 M244 172v15" stroke="#273f4b" strokeWidth="3"/>
    </g>
    {actors.map(a => {
      const scale = a.far ? .85 : 1.05;
      const flip = a.side === 'right';
      const label = a.name.length > 11 ? a.name.slice(0,10) + '…' : a.name;
      return <g key={a.pair + a.side} transform={'translate(' + a.x + ' ' + a.y + ')'}>
        <ellipse cy="2" rx={a.far ? 12 : 15} ry="4" fill="#14242a" opacity=".64" />
        {a.active && <ellipse cy="2" rx="17" ry="5" fill="none" stroke="#ffe59a" strokeWidth="1.4" />}
        <g key={animate && (a.active || a.receiving) ? key : 'still'} data-pose={a.pose}
          className={animate && a.receiving ? 'rally-receiver' : undefined}
          style={{ '--stroke-time': visualSpeed, '--lunge': flip ? '-7px' : '7px' } as CSSProperties}>
          {animate && a.active && <AthleteFrame athlete={a.art} pose="step" scale={scale} flip={flip} className="rally-windup"/>}
          <AthleteFrame athlete={a.art} pose={a.pose} scale={scale} flip={flip} className={animate && a.active ? 'rally-contact' : undefined}/>
        </g>
        <rect data-court-nameplate="" x="-34" y="7" width="68" height="15" rx="3" fill="#13232d" stroke={a.far ? '#e9ab81' : '#a0cabc'} strokeWidth=".55"/>
        <svg x="-32" y="7" width="64" height="15" overflow="hidden">
          <text x="32" y="10.7" fill="#fff1dd" fontSize="9.5" fontWeight="700" textAnchor="middle">{label}</text>
        </svg>
      </g>;
    })}
    {stroke && path && <g data-shot={stroke.shot}>
      <path d={path.d} stroke="#ffe393" strokeWidth={animate ? 1.3 : 1.8} strokeDasharray="4 4" fill="none" opacity={animate ? '.48' : '.83'}/>
      {stroke.shot === 'glass_return' && <path d={'M' + (path.from.x - 5) + ' ' + (path.startY + 8) + ' l5 -5 5 5'}
        stroke="#b5e9e7" strokeWidth="1.5" fill="none" />}
      {animate && <circle key={'impact:' + key} cx={path.from.x} cy={path.startY} r="7" fill="none" stroke="#fff1a9"
        className="rally-impact" style={{ '--stroke-time': visualSpeed } as CSSProperties}/>}
      {animate ? <circle key={key} r="3.6" fill="#ffef82" stroke="#182630" strokeWidth="1"><animateMotion dur={visualSpeed} path={path.d} keyPoints="0;0;1" keyTimes="0;0.14;1" calcMode="linear" fill="freeze"/></circle>
        : <circle cx={path.to.x} cy={path.endY} r="3.6" fill="#ffef82" stroke="#182630" strokeWidth="1"/>}
    </g>}
    {result && !stroke && <g data-testid="point-reaction">
      <rect x="99" y="289" width="102" height="24" rx="5" fill={result.winningPair === 'player_pair' ? '#245b46' : '#773f4b'} stroke="#ffd891"/>
      <text x="150" y="305" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">
        {result.winningPair === 'player_pair' ? 'YOUR POINT' : 'RIVALS’ POINT'}
      </text>
    </g>}
  </svg>;
}

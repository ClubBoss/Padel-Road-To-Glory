import type { MatchScoreEvent } from '../../core/match/contracts';
import type { RallyPair, RallyStroke, RallyZone } from '../../core/match/rallyTrace';

const kits = [
  { light: '#ffb474', base: '#c96b59', dark: '#84444a', skin: '#b77354', hair: '#261e2c' },
  { light: '#f5d481', base: '#bb894e', dark: '#735042', skin: '#ecb186', hair: '#5e3a30' },
  { light: '#91e1c5', base: '#3e9c87', dark: '#276458', skin: '#e6a578', hair: '#3b2732' },
  { light: '#a7cbee', base: '#5b8cc1', dark: '#395580', skin: '#9a5d45', hair: '#241e2d' },
] as const;

function spot(pair: RallyPair, zone: RallyZone) {
  const near = pair === 'player_pair';
  const net = zone.endsWith('net');
  const offset = near ? (net ? 48 : 62) : (net ? 45 : 37);
  return { x: 150 + (zone.startsWith('left') ? -offset : offset),
    y: near ? (net ? 204 : 264) : (net ? 148 : 109) };
}

function CourtAthlete({ kit, far, active, swingSeconds }: {
  kit: typeof kits[number]; far: boolean; active: boolean; swingSeconds: number;
}) {
  return <g transform={far ? 'scale(.83)' : undefined}>
    <ellipse cy="2" rx="16" ry="4" fill="#0c222c" opacity=".58" />
    {active && <ellipse cy="2" rx="17" ry="6" fill="none" stroke="#ffe59a" strokeWidth="1.5" />}
    <g shapeRendering="crispEdges" strokeLinejoin="miter">
      <path d="M-8-17H8V-8H7V-2H1V-10H-1V-2H-7V-8H-8Z" fill="#213140" stroke="#14232d" strokeWidth="2"/>
      <path d="M-8-5H-3V-2H-1V1H-10V-2H-8ZM3-5H7V-2H10V1H2V-2H3Z" fill="#e4dfc9" stroke="#14232d"/>
      <path d="M-6-30H6V-28H10V-22H7V-13H-7V-22H-10V-28H-6Z" fill={kit.base} stroke="#14232d" strokeWidth="2"/>
      <path d="M-9-27H-5V-25H5V-27H9V-23H-9Z" fill={kit.light}/>
      <path d="M4-22H7V-13H-7V-16H4Z" fill={kit.dark}/>
      <path d="M-11-23H-8V-15H-14V-18H-11ZM9-23H12V-20H15V-17H11V-18H9Z" fill={kit.skin} stroke="#14232d"/>
      <path d="M-4-41H4V-39H7V-32H5V-28H-5V-31H-7V-38H-4Z" fill={kit.skin} stroke="#14232d" strokeWidth="2"/>
      <path d={far ? 'M-5-40H5V-38H7V-33H-7V-38H-5Z' : 'M-5-40H5V-38H7V-30H4V-28H-4V-30H-7V-38H-5Z'} fill={kit.hair}/>
      {far && <path d="M-4-33h2m4 0h2" stroke="#252431" strokeWidth="1.5"/>}
    </g>
    <g transform={active ? 'rotate(-27 13 -18)' : undefined}>
      <path d="M13-18L17-26" stroke="#12232c" strokeWidth="4"/>
      <path d="M13-18L17-26" stroke="#e6c59c" strokeWidth="2"/>
      <ellipse cx="19" cy="-29" rx="5" ry="7" transform="rotate(20 19 -29)" fill={kit.dark} stroke="#132833" strokeWidth="2"/>
      <path d="M18-34H22M17-31H22M16-28H22" stroke={kit.light} strokeWidth="1"/>
      {swingSeconds > 0 && <animateTransform attributeName="transform" type="rotate" values="-27 13 -18;32 13 -18;-27 13 -18" dur={swingSeconds+'s'} repeatCount="1"/>}
    </g>
  </g>;
}

export function RallyCourt({ stroke, point = 0, step = 0, moving = false, speed = 1, reducedMotion = false,
  leftName, rightName, rivalNames, playerSide, result, formation = false }: {
  stroke?: RallyStroke; point?: number; step?: number; moving?: boolean; speed?: number; reducedMotion?: boolean;
  leftName: string; rightName: string; rivalNames: readonly string[]; playerSide: 'left' | 'right';
  result?: MatchScoreEvent; formation?: boolean;
}) {
  const targetPair = stroke?.pair === 'player_pair' ? 'opponent_pair' : 'player_pair';
  const from = stroke && spot(stroke.pair, stroke.from);
  const to = stroke && spot(targetPair, stroke.to);
  const path = from && to && stroke
    ? 'M' + from.x + ' ' + (from.y - 20) + (stroke.shot === 'lob' ? ' Q150 30 ' : ' L') + to.x + ' ' + (to.y - 15) : '';
  const animate = moving && !reducedMotion;
  const actors = (['opponent_pair', 'player_pair'] as const).flatMap(pair => (['left', 'right'] as const).map((side, i) => {
    const zone = stroke?.pair === pair ? stroke.from : stroke && targetPair === pair ? stroke.to : undefined;
    const depth = zone?.endsWith('net') ? 'net' : 'back';
    const far = pair === 'opponent_pair';
    return { pair, side, far, kit: kits[far ? i : side === playerSide ? 2 : 3],
      name: far ? (rivalNames[i] ?? 'Rival ' + (i + 1)) : (i === 0 ? leftName : rightName),
      active: Boolean(stroke && stroke.pair === pair && stroke.from.startsWith(side)),
      ...spot(pair, (side + '_' + depth) as RallyZone) };
  }));
  // Paint in depth order so the near player never disappears behind a far player.
  actors.sort((a, b) => a.y - b.y);
  return <svg viewBox="0 0 300 330" className="mx-auto block w-full max-w-[340px] bg-[#142027]" role="img"
    aria-label={(formation ? 'Doubles formation' : 'Doubles court rally visualization') + '. Your pair: ' + leftName + ', ' + rightName + '.'}
    data-testid={formation ? 'court-formation' : 'rally-court'}>
    <rect width="300" height="330" fill="#142027"/>
    <image href="/assets/w07/court.webp" width="300" height="330" preserveAspectRatio="none"/>
    {actors.map(a => <g key={a.pair + a.side} transform={'translate(' + a.x + ' ' + a.y + ')'}>
      <CourtAthlete key={a.active && animate ? point + ':' + step : 'idle'} kit={a.kit} far={a.far} active={a.active}
        swingSeconds={a.active && animate ? 0.44 / speed : 0}/>
      <rect data-court-nameplate="" x="-34" y="7" width="68" height="16" rx="3" fill="#13232d" stroke={a.kit.light} strokeWidth=".6"/>
      <text y="18" fill="#fff1dd" fontSize="10" fontWeight="700" textAnchor="middle">{a.name.length > 11 ? a.name.slice(0,10) + '…' : a.name}</text>
    </g>)}
    {stroke && from && to && <g>
      <path d={path} stroke="#fff0a0" strokeWidth="1.5" strokeDasharray="4 4" fill="none" opacity=".8"/>
      {animate ? <circle key={point + ':' + step} r="3.6" fill="#ffef82" stroke="#182630" strokeWidth="1"><animateMotion dur={(0.44 / speed) + 's'} path={path} fill="freeze"/></circle>
        : <circle cx={to.x} cy={to.y - 15} r="3.6" fill="#ffef82" stroke="#182630" strokeWidth="1"/>}
    </g>}
    {result && !stroke && <g>
      <rect x="112" y="289" width="76" height="24" rx="5" fill={result.winningPair === 'player_pair' ? '#245b46' : '#773f4b'} stroke="#ffd891"/>
      <text x="150" y="305" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">+1 POINT</text>
    </g>}
  </svg>;
}

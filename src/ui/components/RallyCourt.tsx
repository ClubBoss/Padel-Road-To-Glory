import type { MatchScoreEvent } from '../../core/match/contracts';
import type { RallyPair, RallyStroke, RallyZone } from '../../core/match/rallyTrace';

function spot(pair: RallyPair, zone: RallyZone) {
  return { x: zone.startsWith('left') ? 98 : 202,
    y: pair === 'player_pair' ? (zone.endsWith('net') ? 193 : 263) : (zone.endsWith('net') ? 137 : 67) };
}
export function RallyCourt({ stroke, point, step, moving, speed, reducedMotion, leftName, rightName, rivalNames, result }: {
  stroke?: RallyStroke; point: number; step: number; moving: boolean; speed: number; reducedMotion: boolean;
  leftName: string; rightName: string; rivalNames: readonly string[]; result?: MatchScoreEvent;
}) {
  const targetPair = stroke?.pair === 'player_pair' ? 'opponent_pair' : 'player_pair';
  const from = stroke && spot(stroke.pair, stroke.from);
  const to = stroke && spot(targetPair, stroke.to);
  const path = from && to && stroke
    ? 'M' + from.x + ' ' + from.y + (stroke.shot === 'lob' ? ' Q150 4 ' : ' L') + to.x + ' ' + to.y : '';
  const actors = (['opponent_pair', 'player_pair'] as const).flatMap(pair => (['left', 'right'] as const).map((side, i) => {
    const zone = stroke?.pair === pair ? stroke.from : stroke && targetPair === pair ? stroke.to : undefined;
    const depth = zone?.endsWith('net') ? 'net' : 'back';
    return { pair, side, name: pair === 'player_pair' ? (i === 0 ? leftName : rightName) : (rivalNames[i] ?? 'Rival ' + (i + 1)),
      active: Boolean(stroke && stroke.pair === pair && stroke.from.startsWith(side)),
      ...spot(pair, (side + '_' + depth) as RallyZone) };
  }));
  return <svg viewBox="0 0 300 330" className="w-full block max-h-[340px]" role="img" aria-label="Doubles court rally visualization" data-testid="rally-court">
    <defs><pattern id="court-mesh" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0H8V8" stroke="#B7CFD8" strokeWidth=".45" opacity=".23" fill="none"/></pattern></defs>
    <rect width="300" height="330" fill="#202631"/><path d="M0 0H300V10H0ZM0 320H300V330H0Z" fill="#5B4944"/><path d="M5 18V312M295 18V312" stroke="#B68D6C" strokeWidth="3" opacity=".6"/>
    <rect x="18" y="12" width="264" height="306" rx="12" fill="#28384A" stroke="#6E98AA" strokeWidth="2"/>
    <rect x="34" y="26" width="232" height="278" fill="#326A85" stroke="#9AD4EC" strokeWidth="3"/><path d="M35 27H265V92H35ZM35 165H265V238H35Z" fill="#1D5371" opacity=".45"/><path d="M20 25H34V305H20ZM266 25H280V305H266Z" fill="url(#court-mesh)"/><path d="M20 64H34M20 125H34M20 205H34M20 266H34M266 64H280M266 125H280M266 205H280M266 266H280" stroke="#91B5C5" strokeWidth="2"/>
    <rect x="34" y="26" width="232" height="17" fill="url(#court-mesh)"/><rect x="34" y="287" width="232" height="17" fill="url(#court-mesh)"/>
    <path d="M34 92H266M34 238H266M150 92V238" stroke="#DCEAF4" strokeWidth="2" fill="none"/>
    <path d="M28 165H272" stroke="#101C2C" strokeWidth="8"/><path d="M28 162H272" stroke="#E4ECEE" strokeWidth="3"/>
    {actors.map(a => <g key={a.pair + a.side} transform={'translate(' + a.x + ' ' + a.y + ')'}>
      <ellipse cy="13" rx="16" ry="5" fill="#122333" opacity=".6"/>
      {a.active && <ellipse cy="13" rx="20" ry="8" fill="none" stroke="#F7D96A" strokeWidth="2"/>}
      <rect x="-9" y="-3" width="18" height="19" rx="1" fill={a.pair === 'player_pair' ? '#62BF94' : '#E37A74'} stroke="#142231" strokeWidth="2"/>
      <path d="M-5 -17H5V-15H8V-6H5V-3H-5V-6H-8V-15H-5Z" fill="#F2C59F" stroke="#142231" strokeWidth="1.5"/><path d="M-7 -16H7V-12H-7Z" fill="#4C3D40"/><path d="M-4 -9H-2M2 -9H4" stroke="#142231" strokeWidth="1.5"/>
      <path d="M-5 15v5m10-5v5" stroke="#DBE4E7" strokeWidth="3"/>
      <g transform={a.active ? 'rotate(-36 11 6)' : undefined}><path d="M10 7L14 15" stroke="#B68D6C" strokeWidth="3"/><ellipse cx="14" cy="2" rx="5" ry="8" fill="#E8A449" stroke="#142231"/><path d="M12 -2H16M12 1H16M12 4H16" stroke="#70564D" strokeWidth="1"/>{a.active && moving && !reducedMotion && <animateTransform attributeName="transform" type="rotate" values="-36 11 6;40 11 6;-36 11 6" dur={(0.44/speed)+'s'} repeatCount="1"/>}</g>
      <rect x="-43" y="23" width="86" height="16" rx="3" fill="#172433" opacity=".94"/><text y="34" fill="#F5EFE6" fontSize="11" fontWeight="600" textAnchor="middle">{a.name.length > 13 ? a.name.slice(0,12) + "." : a.name}</text>
    </g>)}
    {stroke && from && to && <g><path d={path} stroke="#F7D96A" strokeWidth="1.6" strokeDasharray="4 4" fill="none" opacity=".7"/>
      {moving && !reducedMotion ? <circle key={point + ':' + step} r="4" fill="#F7EC81"><animateMotion dur={(0.44 / speed) + "s"} path={path} fill="freeze"/></circle>
      : <circle cx={to.x} cy={to.y} r="4" fill="#F7EC81"/>}</g>}
    {result && !stroke && <g><rect x="104" y={result.winningPair === 'player_pair' ? 199 : 112} width="92" height="28" rx="12" fill={result.winningPair === 'player_pair' ? '#245B46' : '#773F4B'}/>
      <text x="150" y={result.winningPair === 'player_pair' ? 217 : 130} textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="bold">+1 POINT</text></g>}
  </svg>;
}

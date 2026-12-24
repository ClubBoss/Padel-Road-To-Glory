import { ROLE_FACE, ROLE_PALETTE, type RacketShapeRole } from '../integratedMatch/racketRoleShape';

/** Original perforated padel face; independently fitted grips remain a court overlay. */
export function RacketRoleIcon({role}:{role:RacketShapeRole}) {
  const ink=ROLE_PALETTE[role];
  return <svg width="44" height="44" viewBox="0 0 48 48" aria-hidden="true" focusable="false" data-art="racket-role" data-racket-shape={role==='drive'?'diamond':'round'} style={{maxWidth:'100%',maxHeight:'100%'}}>
    <g transform="rotate(27 24 24)" strokeLinejoin="round">
      <path d="M22 44V32L18 24H30L26 32V44Z" fill={ink.rim} stroke="#16252d" strokeWidth="2"/>
      <path d="M22 43H26M22 40H26M22 37H26" stroke="#f3dbab" strokeWidth="2"/>
      <polygon points={ROLE_FACE[role].map(([u,q])=>[24+u*27,43-q*27].join(',')).join(' ')} fill={ink.face} stroke="#17252b" strokeWidth="4.5"/>
      <polygon points={ROLE_FACE[role].map(([u,q])=>[24+u*27,43-q*27].join(',')).join(' ')} fill="none" stroke={ink.rim} strokeWidth="2.2"/>
      {[-1,0,1].flatMap(x=>[-1,0,1].map(y=><rect key={x+':'+y} x={23+3.4*x} y={14+3.6*y} width="1.8" height="1.8" fill="#0d2027"/>))}
      <path d={role==='drive'?'M18 13L24 19L30 13':'M20 19Q24 23 28 19'} stroke={ink.edge} strokeWidth="1.5" fill="none"/>
    </g></svg>;
}

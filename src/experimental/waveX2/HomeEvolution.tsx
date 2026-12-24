import { HOME_NAMES } from '../incrementalV02/IncHomePanel';
import { HOUSING_TITLES, resolveX2RoomPlate } from './waveX2Assets';

const APPEARANCES = ['borrowed-room','shared-flat','club-studio','court-loft','coach-house','training-villa','academy-wing','champions-estate'] as const;

/** The four authored room plates retain their exact avatar and hotspot coordinates.
 * For the extended incremental ladder the Loft is reused as the common architectural
 * shell, with original furniture and decorative finishes unique to earned homes 5–8.
 * Never infer an earned tier from spending, an upgrade quote, or athlete rank. */
/** Career Reputation TEST: homes 5–8 have their own rendered rooms (scripts/home-interiors), same avatar and hotspot anchors. */
const AUTHORED: Readonly<Record<number,string>> = { 4:'coach-house', 5:'training-villa', 6:'academy-wing', 7:'champions-estate' };
export function homeEvolution(tier:number,tiers:number,ru:boolean,signature=false) {
  if (!Number.isInteger(tier) || tier<0 || tier>=tiers || tier>=APPEARANCES.length) return;
  const room=signature?AUTHORED[tier]:undefined, plate=resolveX2RoomPlate(tier);
  return {authored:Boolean(room),tier,appearance:APPEARANCES[tier]!,name:(HOME_NAMES[ru?'ru':'en'][tier] ?? HOUSING_TITLES.en[0]),plate:room?{...plate,src:`/assets/career-homes/${room}.webp`}:plate};
}

const FINISHES = {
  4:{rug:'#2f7770',edge:'#d6bc87',accent:'#f6e2ae',panel:'#254947',frame:'#d7a975',tint:'saturate(.92)'},
  5:{rug:'#d3b476',edge:'#355c61',accent:'#fff0c9',panel:'#8bbaaf',frame:'#e1ca9a',tint:'brightness(1.07) saturate(.88)'},
  6:{rug:'#3a526d',edge:'#d7b993',accent:'#bdcbd1',panel:'#2e4857',frame:'#a8b9b9',tint:'saturate(.76)'},
  7:{rug:'#324f50',edge:'#e0bf79',accent:'#f2dfae',panel:'#423f38',frame:'#e4c482',tint:'brightness(1.03) saturate(.96)'},
} as const;

export function homePlateFinish(tier:number) { return FINISHES[tier as keyof typeof FINISHES]?.tint; }

/** Original vector furniture drawn in the existing room plate's perspective.
 * Cosmetic interior design only: a coaching board, framed view, storage wall or
 * estate panel is not a new item, championship, trainer entitlement or action.
 * Absolute and pointer-transparent, so the same portrait and touch controls stay usable. */
export function HomeEvolutionDetails({tier,legacyWings,authored=false}:{tier:number;legacyWings?:number;authored?:boolean}) {
  const f=FINISHES[tier as keyof typeof FINISHES];
  if(!f)return null;
  if(authored) {
    if(!legacyWings || !Number.isInteger(legacyWings) || legacyWings>2)return null;
    return <svg viewBox="0 0 500 500" aria-hidden="true" focusable="false" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
      {Array.from({length:legacyWings},(_,i)=><g key={i} data-testid="alpha-home-legacy-wing" data-wing={i+1} transform={`matrix(1 -.45 0 1 ${64+i*34} ${184-i*15})`}>
        <rect width="24" height="34" rx="2" fill="#d9ba79" stroke="#fff1bf" strokeWidth="1.5"/><text x="12" y="22" textAnchor="middle" fill="#423f38" fontSize="13" fontWeight="bold">{i===0?'I':'II'}</text></g>)}
    </svg>;
  }
  return <svg viewBox="0 0 500 500" aria-hidden="true" focusable="false" data-testid="alpha-home-evolution-art" data-home-decor={APPEARANCES[tier]}
    style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',overflow:'hidden'}}>
    {/* Perspective floor runner: below the bed and away from both interaction anchors. */}
    <g strokeLinejoin="round">
      <path d="M126 360 258 327 364 384 239 435Z" fill="#231918" opacity=".72"/>
      <path d="M131 359 258 329 357 384 239 430Z" fill={f.rug} stroke={f.edge} strokeWidth="5"/>
      <path d="M145 360 257 337 340 384 240 420Z" fill="none" stroke={f.accent} strokeWidth="1.8"/>
      {tier===4 ? <g stroke={f.edge} fill="none" strokeWidth="2"><path d="M181 357 277 406M210 350 306 395M238 343 334 383"/><path d="M162 371 270 347M185 384 293 360M208 398 316 374"/></g>
      : tier===5 ? <g fill={f.accent}><path d="M174 369 221 357 269 383 223 395Z"/><path d="M230 355 255 349 301 375 276 381Z"/><path d="M235 401 269 391 300 407 265 416Z"/></g>
      : tier===6 ? <g stroke={f.accent} fill="none" strokeWidth="2.5"><path d="M169 361 266 409M225 349 321 392M195 381 302 355"/><path d="M181 368 219 359 258 380 220 390Z"/><path d="M259 390 298 381 322 395 283 405Z"/></g>
      : <g stroke={f.accent} fill="none" strokeWidth="2.4"><path d="M171 367 250 346 324 384 245 408Z"/><path d="M192 369 249 354 303 384 246 399Z"/><path d="M224 376 249 369 275 384 249 391Z"/></g>}
    </g>
    {/* Existing left-wall alcove: isometric fitted joinery. */}
    <g transform="matrix(1 -.45 0 1 61 167)">
      <rect x="-2" y="-3" width="98" height="75" rx="1" fill="#1c1816" opacity=".74"/>
      <rect x="0" y="0" width="94" height="68" rx="1" fill={f.frame} stroke="#795439" strokeWidth="2"/>
      <rect x="5" y="5" width="84" height="58" fill={f.panel} stroke="#43372a" strokeWidth="1.5"/>
      {tier===4 && <g stroke="#eadfba" fill="none" strokeWidth="1.3"><rect x="14" y="13" width="66" height="40"/><path d="M47 13V53M23 13V53M70 13V53M23 33H70"/><path d="M30 23q13 0 14 8m-4-3 4 3-4 3M65 43q-10 0-14-6m4 1-4-1 1 4" stroke="#efb277"/><circle cx="30" cy="23" r="2" fill="#efb277"/><circle cx="65" cy="43" r="2" fill="#efb277"/></g>}
      {tier===5 && <g><rect x="9" y="9" width="76" height="49" fill="#c5dfd2"/><path d="M9 34 26 19 40 31 54 15 85 37V58H9Z" fill="#668e81"/><path d="M9 40 28 31 46 40 67 32 85 41V58H9Z" fill="#317f85"/><path d="M9 47q17-6 33 0t43 0v11H9Z" fill="#e5d7a9"/><circle cx="66" cy="19" r="6" fill="#f9dc91"/></g>}
      {tier===6 && <g stroke="#abc4c0" fill="none"><path d="M12 16H82M12 46H82" strokeWidth="2"/><path d="M33 16V46M62 16V46" strokeWidth="1.5"/>{[21,47,72].map((x,i)=><g key={x} stroke={['#b4bfc5','#d8ac78','#87b3b3'][i]} strokeWidth="2.5"><circle cx={x} cy="27" r="7"/><path d={`M${x} 34v10`} strokeLinecap="round"/></g>)}<path d="M16 52H78" strokeWidth="4" stroke="#b79d79"/></g>}
      {tier===7 && <g stroke="#d9ba79" fill="none"><rect x="10" y="10" width="74" height="48"/><path d="M15 36 47 15 79 36 47 54Z" strokeWidth="2"/><path d="M24 36 47 21 70 36 47 49Z"/><circle cx="47" cy="36" r="7"/><path d="M47 14V58M10 36H84" opacity=".5"/>
        {/* The existing estate wall panel becomes its permanent wing insignia display.
            Exact committed Wing count only: never show an unpurchased plaque. */}
        {legacyWings!==undefined && Number.isInteger(legacyWings) && legacyWings>=1 && legacyWings<=2 && Array.from({length:legacyWings},(_,i)=>
          <g key={i} data-testid="alpha-home-legacy-wing" data-wing={i+1} transform={`translate(${i===0?14:59} 18)`}>
            <rect width="21" height="33" rx="2" fill="#d9ba79" stroke="#fff1bf" strokeWidth="1.5"/>
            <path d="M3 7 10.5 3 18 7V22L10.5 28 3 22Z" fill="#423f38" stroke="#795a3b"/>
            <text x="10.5" y="18" textAnchor="middle" stroke="none" fill="#fff1bf" fontSize="11" fontWeight="bold">{i===0?'I':'II'}</text>
          </g>)}
      </g>}
      <path d="M0 2H94V66" fill="none" stroke="#fff5d3" opacity=".56"/>
    </g>
    {/* Small fitted light on the upper wall distinguishes the later homes without
        claiming more trophies or equipment. */}
    {tier>=5 && <g><path d="M171 117 197 105 197 116 171 128Z" fill={f.frame} stroke="#74503b" strokeWidth="1.5"/><path d="M171 128 197 116 197 120 171 133Z" fill="#f8e4ac" opacity=".9"/></g>}
    {tier===7 && <g><path d="M224 53 251 41 281 54 281 65 251 53 224 65Z" fill="#d6bb80" stroke="#795a3b" strokeWidth="1.5"/><path d="M224 65 251 53 281 65" fill="none" stroke="#fff1bf" strokeWidth="2.5"/></g>}
  </svg>;
}

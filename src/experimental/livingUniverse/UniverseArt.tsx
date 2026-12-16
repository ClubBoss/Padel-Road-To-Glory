import { useId } from 'react';
import './universeArt.css';

type School = 'tide' | 'slipstream' | 'kiln' | 'bedrock';
type Scene = 'school' | 'opening' | 'testimony' | 'final';
const palettes = {
  tide: { sky: '#294e5d', dusk: '#1a2b3f', rock: '#254756', haze: '#80c8c8', court: '#487987', edge: '#b9e0d7', light: '#f5ca8f' },
  slipstream: { sky: '#5c527c', dusk: '#252e4b', rock: '#424363', haze: '#c9b9ed', court: '#5d6f9a', edge: '#d8d4ec', light: '#ffdaa4' },
  kiln: { sky: '#754d56', dusk: '#372a3b', rock: '#6c4145', haze: '#ed9f71', court: '#996052', edge: '#f7d6a9', light: '#ffcf87' },
  bedrock: { sky: '#5f675e', dusk: '#27333b', rock: '#454f50', haze: '#bdc591', court: '#606956', edge: '#e0d9ac', light: '#ffd997' },
} as const;

/** Original project-native inline geometry. The palette and blank score-slip motif
 * echo LegacyPier/StoryOpening; no traced or external artwork, text, or story facts. */
export function UniverseArt({ schoolId, sceneId }: { schoolId: string; sceneId?: string }) {
  const school: School = schoolId === 'slipstream' || schoolId === 'kiln' || schoolId === 'bedrock' ? schoolId : 'tide';
  const scene: Scene = sceneId === 'opening' || sceneId === 'testimony' || sceneId === 'final' ? sceneId : 'school';
  const p = palettes[school];
  const token = useId();
  const sky = token + '-universe-sky';
  const pool = token + '-universe-pool';
  const grain = token + '-universe-grain';

  return <svg className="universe-art" viewBox="0 0 360 144" aria-hidden="true" focusable="false"
    data-universe-school={school} data-universe-scene={scene}>
    <defs>
      <linearGradient id={sky} x2="0" y2="1"><stop stopColor={p.sky}/><stop offset="1" stopColor={p.dusk}/></linearGradient>
      <radialGradient id={pool}><stop stopColor={p.light} stopOpacity=".34"/><stop offset="1" stopColor={p.light} stopOpacity="0"/></radialGradient>
      <pattern id={grain} width="9" height="9" patternUnits="userSpaceOnUse">
        <path d="M0 0h2v1H0zM6 4h1v1H6z" fill={p.edge} opacity=".13"/>
      </pattern>
    </defs>
    <path d="M0 0H360V144H0Z" fill={'url(#' + sky + ')'}/>
    <circle cx={scene === 'final' ? 180 : 276} cy="32" r={scene === 'final' ? 37 : 21} fill={'url(#' + pool + ')'}/>
    <path d="M0 93H360V144H0Z" fill={p.dusk}/>
    <SchoolLandmark school={school}/>

    {/* Existing padel-world vocabulary: side glass, net and two service-box halves. */}
    <path d="m56 126 50-41h134l65 41-25 11H78Z" fill="#111923" opacity=".58"/>
    <path d="m64 122 46-37h129l60 37-24 9H82Z" fill={p.court} stroke={p.edge} strokeOpacity=".53"/>
    <path d="m110 85-46 37h235l-60-37Zm-21 17h177m-159-16 10 37m128-35-6 34m-67-37 8 37" fill="none" stroke={p.edge} strokeWidth="1" opacity=".78"/>
    <path d="M89 101V85L266 85v16M93 90h170m-170 5h170m-156-9v14m15-14v14m15-14v14m15-14v14m15-14v14m15-14v14m15-14v14m15-14v14m15-14v14m15-14v14" fill="none" stroke={p.edge} strokeWidth=".8" opacity=".41"/>
    <path d="M110 85V69h129v16m-105-14v14m26-14v14m26-14v14m26-14v14M64 122v-19l46-34m129 0 60 34v19" fill="none" stroke={p.edge} strokeWidth="1" opacity=".47"/>
    <path d="M0 0H360V144H0Z" fill={'url(#' + grain + ')'} opacity=".42"/>
    {scene === 'opening' && <Keepsake/>}
    {scene === 'testimony' && <Testimony/>}
    {scene === 'final' && <g fill={p.light} stroke={p.light}>
      <path d="M70 80V23h19m193 57V23h-19M88 25l-4 4h10l-3-4zm176 0-4 4h10l-3-4z" fill="none" strokeWidth="2"/>
      <path d="m87 31-34 68h111L92 31zm177 0-69 68h111l-38-68z" opacity=".15" stroke="none"/>
      <circle cx="89" cy="29" r="5" opacity=".52" stroke="none"/>
      <circle cx="265" cy="29" r="5" opacity=".52" stroke="none"/>
    </g>}
    <path d="M0 143.5h360" stroke={p.edge} opacity=".23"/>
  </svg>;
}

function SchoolLandmark({ school }: { school: School }) {
  const p = palettes[school];
  const sun = <circle cx="276" cy="32" r="10" fill={p.light} opacity=".61"/>;
  switch (school) {
    case 'slipstream': return <g>{sun}
      <path d="m0 80 39-47 20 12 32-21 43 44 28-14 31 24 35-20 23 8 25-20 84 34v24H0Z" fill={p.rock}/>
      <path d="M0 95h60l48-39h126l55 39h71m-264-37v28m149-28v28m-163-7h203" fill="none" stroke={p.haze} strokeWidth="2" opacity=".63"/>
      <path d="M18 21h63m-4 15h42m116-16h43m15 31h48M42 55h39" stroke={p.edge} strokeWidth="1.4" opacity=".58"/>
    </g>;
    case 'kiln': return <g>{sun}
      <path d="M0 92V47l45-17 37 10 34-14 29 11h57l27 15 41-15 48 12 42-11v58Z" fill={p.rock}/>
      <path d="M16 92V64a23 23 0 0 1 46 0v28zm278 0V64a20 20 0 0 1 40 0v28z" fill={p.dusk} stroke={p.haze} strokeOpacity=".66" strokeWidth="2"/>
      <path d="M24 93V79l7-9 4 6 4-11 6 10 6-5 5 10v13zm277 0V80l7-10 6 6 4-9 9 13v13z" fill={p.light} opacity=".82"/>
      <path d="M0 53h360M0 62h17m49 0h226m44 0h24M0 76h17m49 0h226m44 0h24" stroke={p.haze} opacity=".29"/>
    </g>;
    case 'bedrock': return <g>{sun}
      <path d="M0 19h33l18 31 61 5 15 38h105l14-37 29-6 20-17h65v71H0Z" fill={p.rock}/>
      <path d="m0 48 35 8 12 15 41 2 19 17M0 72l43 14 41 1m168-2 32-21 21-1 20-13 35 2M259 96l58-16h43" fill="none" stroke={p.haze} strokeWidth="2" opacity=".46"/>
      <path d="M16 64h16v9H16zm31 28h16v6H47zm256-18h32v8h-32zm-23 15h15v8h-15z" fill={p.dusk} opacity=".77"/>
    </g>;
    default: return <g>{sun}
      <path d="M0 77 40 66l24 10 72-16 48 14 77-12 52 12 47-7v40H0Z" fill={p.rock}/>
      <path d="M0 83h360v23H0z" fill={p.haze} opacity=".14"/>
      <path d="M5 89h36m-7 7h31m-50 5h44m264-12h33m-52 8h40m-28 6h41M251 80h48" stroke={p.haze} opacity=".58" strokeLinecap="round"/>
      <path d="M0 74h49l22 12H19Zm15 2v25m45-20v17m257-20h43m-30 1v20m15-20v19" fill="none" stroke={p.light} strokeWidth="1.5" opacity=".63"/>
    </g>;
  }
}

function Keepsake() {
  return <g transform="translate(24 22) rotate(-8 35 27)">
    <path d="M3 4h71v56H3z" fill="#121b25" opacity=".61"/>
    <path d="M0 0h70v56H0z" fill="#e7c390"/>
    <path d="M0 53h70v3H0zM8 11h45v1H8zm0 6h31v1H8z" fill="#b38c66"/>
    <path d="M8 26h52v19H8zm32 0v19M12 32h14m-14 6h17" stroke="#8b694b" fill="none"/>
    <circle cx="35" cy="4" r="2.9" fill="#9f5342"/><circle cx="34" cy="3" r=".8" fill="#ffd2ad"/>
  </g>;
}

function Testimony() {
  return <g transform="translate(18 45)">
    <path d="M0 37h93v6H0zM8 43h5v34H8zm69 0h5v34h-5z" fill="#3d3030" stroke="#dca575" strokeOpacity=".65"/>
    <path d="M8 27h12v11H8zm2-2h8v3h-8zm64 3h12v10H74zm2-2h8v3h-8z" fill="#d7a577"/>
    <path d="M30 35v-9l15-3 17 4v10l-17-2z" fill="#efd5a9" stroke="#b38c66"/>
    <path d="m45 24 0 11m-11-6 8-1m6 0 10 2" stroke="#937458" fill="none"/>
  </g>;
}

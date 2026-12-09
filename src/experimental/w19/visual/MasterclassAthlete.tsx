import {RasterAthlete,rasterPose,rasterIdentity} from './RasterAthlete';
import type { ArtDirection, KitColors, ArtKit } from '../../bplus/ArtSlice';
import type { AthleteArt, AthletePose } from '../../../game/assets/livingAthleteArt';

import type { RacketSpecs } from '../../../core/types';

const framePalette = { starter: {rim:'#8c94aa', face:'#505969'}, light_control: {rim:'#48b5a3', face:'#247e73'}, balanced_hybrid: {rim:'#e8a449', face:'#a36624'}, heavy_power: {rim:'#d9534f', face:'#8c282b'} } as const;

type Identity = { skin: string; shade: string; hair: string; shirt: string; seam: string; shorts: string; shoes: string; hairStyle: 'short' | 'long' | 'cap'; };
const identities: Record<AthleteArt, Identity> = {
  hero:      {skin:'#e3b08a',shade:'#a76d58',hair:'#382a31',shirt:'#c7bd9c',seam:'#777665',shorts:'#384b59',shoes:'#e5d9bf',hairStyle:'short'},
  hero_club: {skin:'#e3b08a',shade:'#a76d58',hair:'#382a31',shirt:'#4d9e91',seam:'#c3d9b1',shorts:'#233e48',shoes:'#eee1cb',hairStyle:'short'},
  hero_pro:  {skin:'#e3b08a',shade:'#a76d58',hair:'#382a31',shirt:'#d9b16a',seam:'#f5df9e',shorts:'#263c49',shoes:'#f5e1aa',hairStyle:'short'},
  mateo:     {skin:'#bf8966',shade:'#825b4c',hair:'#312d35',shirt:'#6796b0',seam:'#c3d7dd',shorts:'#293e52',shoes:'#d6c8b9',hairStyle:'cap'},
  sofia:     {skin:'#e9b59d',shade:'#a66c65',hair:'#7d463b',shirt:'#d37e69',seam:'#f1bf9e',shorts:'#384154',shoes:'#e9d4ba',hairStyle:'long'},
  lucas:     {skin:'#ebc3a0',shade:'#ae8167',hair:'#d6ab63',shirt:'#8a96b0',seam:'#d6c8dd',shorts:'#38485a',shoes:'#e2d6c0',hairStyle:'short'},
  elena:     {skin:'#dcb39b',shade:'#a87564',hair:'#5a3a3a',shirt:'#af735c',seam:'#f1ce99',shorts:'#3c5152',shoes:'#e5d3b8',hairStyle:'long'},
  rival_a:   {skin:'#b17b61',shade:'#794f4c',hair:'#352e37',shirt:'#b46a59',seam:'#e6b585',shorts:'#413744',shoes:'#e3c4a0',hairStyle:'short'},
  rival_b:   {skin:'#eac19f',shade:'#b17b63',hair:'#6a463b',shirt:'#846f9f',seam:'#dfc2db',shorts:'#3b3b53',shoes:'#e2cdbf',hairStyle:'cap'},
  mara:      {skin:'#b98365',shade:'#875a50',hair:'#302a33',shirt:'#9e8860',seam:'#e2c89a',shorts:'#42434b',shoes:'#e1c9a7',hairStyle:'long'},
  rafi:      {skin:'#c28e70',shade:'#895c52',hair:'#544a47',shirt:'#6b8b8c',seam:'#ccceaa',shorts:'#37444c',shoes:'#e0d2b9',hairStyle:'short'},
};
const ink = '#242c36';
const swingPos: Partial<Record<AthletePose, readonly [number, number]>> = {
  overhead:[15,-40], lob:[15,-37], glass:[15,-16], serve:[15,-14], volley:[15,-27], swing:[15,-30],
  ready:[13,-23], rear:[13,-23], step:[12,-25], celebrate:[14,-42], reset:[13,-15],
};
const offCourt: readonly AthletePose[] = ['barista','lift','run','eat','rest','study','run_stride','work_reach','lift_high','eat_sip','stretch','rest_breathe','wave'];

// Original 48 x 52 sprite-scale geometry. Feet remain at the original renderer origin.
// The portrait, room and match share identity colors and silhouette; poses are visual only.
export function MasterclassAthlete({ athlete, pose, scale = 1, flip = false, className, phase = 'a', racketStyle, championShirt = false, kitColors, artDirection, artLoadout, motionRig=false, motionFrame=0, motionSource }: {
  artDirection?:ArtDirection; artLoadout?:ArtKit['artLoadout']; motionRig?:boolean; motionFrame?:number; motionSource?:'blender';
  athlete: AthleteArt; pose: AthletePose; scale?: number; flip?: boolean; className?: string; phase?: 'a' | 'b'; racketStyle?: RacketSpecs['visualStyle']; championShirt?: boolean; kitColors?:KitColors;
}) {
  const identity = championShirt ? { ...identities[athlete], shirt:'#9e5469', seam:'#f2d08b' } : identities[athlete];
  const raster=artDirection==='raster'&&rasterIdentity(athlete)?rasterPose(pose):undefined;
  if(raster)return <RasterAthlete athlete={athlete} pose={raster} scale={scale} flip={flip} className={className} identity={identity} kitColors={kitColors} artLoadout={artLoadout} motionRig={motionRig} motionFrame={motionFrame} motionSource={motionSource}/>;
  const p=kitColors?{...identity,shirt:kitColors.shirt,shoes:kitColors.shoes,shorts:kitColors.shorts??identity.shorts,seam:kitColors.seam??identity.seam}:identity;
  const frame = kitColors?.rim ? {rim:kitColors.rim,face:kitColors.face??'#344e57'} : racketStyle ? framePalette[racketStyle] : undefined;
  const crouch = pose === 'glass' || pose === 'serve' || pose === 'ready';
  const stride = pose === 'step' || pose === 'run' || pose === 'run_stride' || pose === 'swing' || pose === 'glass' || pose === 'volley';
  const lift = pose === 'lift' || pose === 'lift_high';
  const raised = pose === 'celebrate' || pose === 'wave' || pose === 'stretch' || pose === 'lift_high';
  const back = pose === 'rear';
  const dy = crouch ? 3 : pose === 'rest' || pose === 'rest_breathe' || pose === 'reset' ? 4 : pose === 'run_stride' ? -2 : pose === 'breathe' ? 1 : pose === 'work_reach' ? (phase === 'b' ? 1 : 2) : pose === 'study' && phase === 'b' ? 1 : 0;
  const rx = swingPos[pose]?.[0] ?? 12, ry = swingPos[pose]?.[1] ?? -23;
  const leftFoot = pose === 'run_stride' ? -5 : stride ? -13 : -8;
  const rightFoot = pose === 'run_stride' ? 16 : stride ? 11 : 6;
  const racket = !offCourt.includes(pose);
  const armX = racket ? rx - 6 : raised ? 12 : 10;
  const armY = racket ? ry + 5 : raised ? -39 : lift ? -23 : pose === 'work_reach' ? (phase === 'b' ? -27 : -24) : -19;
  return <g transform={'scale(' + (flip ? -scale : scale) + ' ' + scale + ')'} className={className} aria-hidden="true" data-art-loadout={artLoadout?JSON.stringify(artLoadout):undefined} data-masterclass-athlete={athlete} data-masterclass-pose={pose}>
    <g shapeRendering="crispEdges">
      {/* Rear leg and shoes */}
      <path d={'M-7 -17h8l-2 8L'+(leftFoot+4)+' -4h-6v-5z'} fill={ink}/>
      <path d={'M-6 -15h5l-2 7L'+(leftFoot+4)+' -5h-3v-3z'} fill={p.shade}/>
      <path d={'M'+leftFoot+' -6h8v4h2v3h-12v-4h2z'} fill={ink}/>
      <path d={'M'+(leftFoot-1)+' -3h9v2h-9z'} fill={p.shoes}/>
      {/* Forward leg */}
      <path d={'M0 -17h8l1 7L'+(rightFoot+4)+' -5h-7L1 -9z'} fill={ink}/>
      <path d={'M3 -15h4l1 5L'+(rightFoot+1)+' -6h-3L4 -10z'} fill={p.skin}/>
      <path d={'M'+(rightFoot-2)+' -6h7v3h3v4h-12v-4h2z'} fill={ink}/>
      <path d={'M'+(rightFoot-3)+' -3h11v2h-11z'} fill={p.shoes}/>
      {/* Jersey, back arm and head shift together */}
      <g transform={'translate(0 '+dy+')'}>
        <path d="M-8 -34h-4v4h-2v9h4v4h5v-5h-3v-6h3z" fill={ink}/>
        <path d="M-11 -30h4v4h-3v6h-2v-7z" fill={p.shade}/>
        <path d="M-7 -35h11v2h5v4h3v8H8v6H-9v-5h-2v-11h4z" fill={ink}/>
        <path d="M-7 -33H4v2h4v9H6v5H-7v-4h-2v-9h2z" fill={p.shirt}/>
        <path d="M-7 -33h4v3h-4zM5 -30h3v6H5zM-7 -20h13v2H-7z" fill={p.seam}/>
        <path d="M-6 -29h3v7h-3z" fill={p.shade} opacity=".34"/>
        <path d="M-6 -32h7v1h-7zM4 -26h2v5H4z" fill="#f8ead2" opacity=".28"/>
        <path d="M-7 -21h12v1H-7z" fill={ink} opacity=".25"/>
        {back ? <path d="M-3 -29h7v2H1v6h-2v-6h-2z" fill={p.seam}/> : <path d="M3 -28h3v3H3z" fill={p.seam}/>}
        <path d="M-8 -18H8v5h-1v3H1v-3h-3v3h-6z" fill={ink}/>
        <path d="M-6 -17H6v4H2v-1h-5v1h-3z" fill={p.shorts}/>
        <path d="M-6 -16h2v3h-2zM4 -16h2v3H4z" fill={p.seam} opacity=".75"/>
        {pose === 'celebrate' && <path d="M-10 -30h-4v-6h-3v-8h4v6h4z" fill={p.skin} stroke={ink} strokeWidth="1"/>}
        {artDirection&&<g><path d="M-7 -32h9v1h-9zM-5 -27h1v6h-1z" fill="#fff1d6" opacity=".5"/><path d="M-6 -17h12v1H-6z" fill={p.seam}/></g>}
        {/* Head silhouette, distinctive hair and face */}
        <path d="M-6 -47H5v2h4v5h2v4H7v3H2v2h-5v-3h-5v-4h-2v-6h4z" fill={ink}/>
        <path d="M-5 -44H5v2h2v3h2v3H6v2H2v2h-4v-3h-4v-4h-2v-3h3z" fill={p.skin}/>
        <path d="M-6 -40h3v4h4v2h-3v-1h-4z" fill={p.shade}/>
        <path d="M-3 -43h5v1h-5zM0 -39h2v2H0z" fill="#f7d3ab" opacity=".5"/>
        <path d="M-7 -46H5v2h3v3H3v-2H0v2h-4v5h-3v-3h-2v-5h2z" fill={p.hair}/>
        {back && <path d="M-6 -42H6v6H3v2H-4v-3h-2z" fill={p.hair}/>}
        {!back && <><path d={pose === 'reset' ? 'M3 -39h3v1H3z' : 'M3 -40h3v1H3z'} fill={ink}/><path d="M5 -38h2v1H5z" fill={p.shade}/>{pose === 'celebrate' && <path d="M3 -36h4v1H3z" fill="#f2dfc3"/>}</>}
        {artDirection&&!back&&<g><path d="M-4 -43h5v1h-5z" fill="#f7d6b5" opacity=".65"/><path d="M-6 -45h7v1h-7z" fill="#b08d70" opacity=".38"/><path d="M-2 -34h4v1h-4z" fill="#fff0d2" opacity=".55"/></g>}{p.hairStyle === 'long' && <path d="M-9 -43h3v9h-2v5h-5v-4h2v-8h2z" fill={p.hair}/>}
        {p.hairStyle === 'cap' && <><path d="M-9 -46H4v2h4v3H-9z" fill={p.seam}/><path d="M3 -42h10v2H3z" fill={p.shirt}/></>}
      </g>
      {/* Near arm bends toward the active tool or racket contact point. */}
      <path d={'M6 '+(-31+dy)+'L'+(armX+1)+' '+(armY-2)+'h4v5h-3L7 '+(-25+dy)+'h-3z'} fill={ink}/>
      <path d={'M7 '+(-29+dy)+'L'+(armX+1)+' '+armY+'h3v2h-3L7 '+(-26+dy)+'z'} fill={p.skin}/>
      {kitColors?.wrist&&<path d={'M'+armX+' '+(armY+1)+'h3v2h-3z'} fill={kitColors.wrist}/>}
      {racket && <g transform={'translate('+rx+' '+ry+')'}>
        <path d="M-7 9l5-7 3 2-5 8z" fill={ink}/><path d="M-6 9l4-5 1 1-4 5z" fill={kitColors?.grip??"#d4b897"}/>
        <path d="M-3 -9h7v2h3v4h1v6H5v3h-7V4h-3V-5h2z" fill={ink}/>
        <path d="M-2 -7h5v2h3v6H3v3h-4V2h-2v-7h1z" fill={frame?.rim ?? p.seam}/>
        <path d="M-1 -5h4v2h1v4H2v2H0V1h-2v-4h1z" fill={frame?.face ?? "#344e57"}/>
        <path d="M0 -4h1v1H0zM2 -1h1v1H2zM0 1h1v1H0z" fill="#b7c6b5"/>{artDirection&&<g><path d="M-2 -7h5v1h-5zM5 -4h1v5H5z" fill={kitColors?.rimHighlight??p.seam}/><path d="M-5 8l3-4 1 1-3 4z" fill={kitColors?.gripTrim??"#d7c7aa"}/></g>}
      </g>}
      {lift && <g transform={'translate(12 '+(raised ? -42 : -25)+')'}>
        <path d="M-8 -5h4v4H4v-4h4V6H4V2h-8v4h-4z" fill={ink}/>
        <path d="M-7 -4h2v8h-2zM5 -4h2v8H5zM-4 0h8v1h-8z" fill="#99b1b0"/>
      </g>}
      {pose === 'study' && <g><path d="M6 -24h8l6 3v9l-7-3H6z" fill={ink}/><path d="M7 -23h6l5 3v6l-5-3H7z" fill="#e6c99c"/><path d="M13 -23v7M8 -21h3m-3 2h3m4-1 2 1" stroke="#927450" strokeWidth=".7"/></g>}
      {pose === 'work_reach' && <g transform={phase === 'b' ? 'translate(1 -3)' : undefined}>
        <path d="M11 -25l6-7 3 1-5 8-2 2-3-2z" fill={ink}/>
        <path d="M13 -25l4-5 2 1-5 6z" fill="#c4b6a3"/>
        <path d="M17 -32l3-1 2 2-2 4-3-1 2-3z" fill="#9eaea6"/>
      </g>}
      {pose === 'barista' && <path d="M11 -23h7v8h-7zM18-22h3v5h-3z" stroke={ink} fill="#dbc8a7"/>}
    </g>
  </g>;
}

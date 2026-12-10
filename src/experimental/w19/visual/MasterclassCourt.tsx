import {hybridCourtMode} from './HybridCourtAthlete';
import type { CompetitionTier } from '../../../core/match/competitionLadder';

const themes = {
  local: { sky: '#45434b', wall: '#69594f', beam: '#ad8461', turf: '#34747a', lane: '#2d666c', glass: '#355965', trim: '#c5af89', seat: '#64504a', apron: '#725749', floor: '#57433e', grout: '#342f35', floorLight: '#a07a5d' },
  regional: { sky: '#364f65', wall: '#4c6b75', beam: '#b8a184', turf: '#327a8a', lane: '#2b687b', glass: '#376177', trim: '#c6d4ca', seat: '#4c6370', apron: '#777064', floor: '#625b52', grout: '#41474b', floorLight: '#b2a18a' },
  champion: { sky: '#242b42', wall: '#3d4054', beam: '#8a7057', turf: '#356d82', lane: '#2e6078', glass: '#3c536f', trim: '#e5bd76', seat: '#464053', apron: '#434653', floor: '#343643', grout: '#252b39', floorLight: '#837765' },
} as const;

// Original procedural environment, authored for the existing 300 x 330 rally coordinates.
// The court geometry is decorative: never use it to determine sporting outcomes.
export function MasterclassCourtBackdrop({ tier, productClub, artDirection }: { tier: CompetitionTier; productClub?: number;artDirection?:import('../../bplus/ArtSlice').ArtDirection }) {
  if(artDirection==='raster'&&tier==='local')return <g aria-hidden="true" pointerEvents="none" data-testid="masterclass-court-backdrop" data-art-direction="raster" data-raster-court="w07-registered"><image href={typeof window!=='undefined'&&hybridCourtMode(window.location.search)==='C'?'/assets/hybrid-art/municipal-court.webp':'/assets/art-quality/municipal-court.webp'} width="300" height="330" preserveAspectRatio="none"/></g>;
  const base = tier === 'champion' ? themes.champion : tier === 'regional' ? themes.regional : themes.local;
  const original=productClub===1?{...base,sky:'#7896a8',wall:'#68869a',beam:'#a5c9cf',turf:'#387e93',lane:'#306b81',glass:'#41758c',trim:'#cae2df'}:productClub===2?{...base,sky:'#b9a28b',wall:'#ac8663',beam:'#d0aa78',turf:'#438d8b',lane:'#357a79',glass:'#58919d',trim:'#ebd2a2'}:base;
  const t=artDirection==='cinematic'||artDirection==='raster'?{...original,turf:'#397e88',lane:'#326e7c',glass:'#4d8494',trim:'#dfc7a0',floor:'#8c705a',floorLight:'#d1aa7e',grout:'#655446',apron:'#a07e61'}:artDirection==='sport'?{...original,turf:'#326c99',lane:'#2b608b',glass:'#75b2c6',trim:'#d7e6e8',floor:'#556d77',floorLight:'#9ab2ba',grout:'#3a5059',apron:'#65838b'}:original;
  const arena = tier === 'champion';
  return <g aria-hidden="true" pointerEvents="none" data-testid="masterclass-court-backdrop" data-masterclass-tier={tier} data-product-club={productClub} data-art-direction={artDirection}>
    <rect width="300" height="330" fill="#18252e"/>
    <rect width="300" height="80" fill={t.sky}/>
    <path d="M0 0h300v7H0zM0 32h300v4H0zM0 74h300v5H0z" fill="#252c38"/>
    <path d="M0 8h300v2H0zM0 36h300v2H0z" fill={t.beam}/>
    {Array.from({ length: 8 }, (_, i) => <g key={i} transform={'translate(' + (i * 40 - 8) + ' 0)'}>
      <path d="M0 0h5v77H0zM5 8h2v23H5z" fill="#242a35"/>
      <path d="M5 10h30v20H5z" fill={t.wall}/>
      <path d="M8 12h24v12H8z" fill={tier === 'regional' ? '#7294a0' : '#827367'}/>
      <path d="M8 12h24v2H8zM19 12h2v12h-2z" fill="#303e49"/>
      <path d="M3 38h33v4H3zM3 64h33v3H3z" fill={t.beam}/>
    </g>)}
    {tier === 'local' && <g shapeRendering="crispEdges">
      <rect width="300" height="46" fill={artDirection==="cinematic"?"#aa785b":artDirection==="sport"?"#587583":"#755044"}/>
      {[0,1,2,3,4].map(row=><g key={row}>
        <path d={'M0 '+(row*9+8)+'h300'} stroke="#4b3637" opacity=".72"/>
        <path d={Array.from({length:16},(_,i)=>'M'+(i*20+(row%2)*10)+' '+(row*9)+'v8').join(' ')} stroke="#503a38" opacity=".65"/>
        <path d={Array.from({length:10},(_,i)=>'M'+(i*31+row*7%13)+' '+(row*9+2)+'h9').join(' ')} stroke="#a07156" opacity=".45"/>
      </g>)}
      {[38,112,186].map(x=><g key={x}>
        <rect x={x} y="6" width="65" height="34" fill="#352f36"/>
        <rect x={x+3} y="9" width="59" height="28" fill={artDirection==="cinematic"?"#a8c0b9":artDirection==="sport"?"#b8d7e2":"#bd8c69"}/>
        <rect x={x+3} y="9" width="59" height="5" fill={artDirection?"#edf0d7":"#e2b782"}/>
        <path d={'M'+(x+3)+' 31h59v6h-59z'} fill="#775b54"/>
        <path d={'M'+(x+23)+' 9v28M'+(x+43)+' 9v28M'+(x+3)+' 22h59'} stroke="#604b45" strokeWidth="2"/>
        <path d={'M'+(x-2)+' 40h69v3h-69z'} fill="#bc916c"/>
      </g>)}
      <path d="M0 43h300v3H0z" fill="#c4986b"/>
    </g>}
    {tier === 'regional' && productClub!==1 && <g>
      <rect width="300" height="46" fill="#7597a7"/>
      <path d="M0 22h300v24H0z" fill="#427b8d"/>
      <path d="M0 21h300v2H0zM21 29h29v1H21zM181 36h39v1h-39zM245 28h35v1h-35z" fill="#b6c7bf"/>
      <path d="M0 38h30v-9h10v-5h7v5h12v10h23v7H0zM247 37h12v-12h8v-4h10v4h9v12h14v9h-53z" fill="#a69a80"/>
      <path d="M0 44h300v2H0z" fill="#d4b38a"/>
      <path d="M14 18h3v28h-3zM283 18h3v28h-3zM9 16h15v3H9zM277 16h15v3h-15z" fill="#314e5a"/>
    </g>}
    {productClub===1&&<g shapeRendering="crispEdges"><rect width="300" height="46" fill="#547486"/>{[5,48,91,134,177,220,263].map(x=><g key={x}><rect x={x} y="5" width="36" height="34" fill="#9dbec9"/><path d={'M'+(x+3)+' 8h30v3h-30zM'+(x+17)+' 8v28'} fill="#dfebe5" stroke="#678595"/></g>)}<path d="M0 40h300v6H0z" fill="#344b5d"/></g>}
    {arena && <g shapeRendering="crispEdges">
      <path d="M0 9h300v24H0z" fill="#30384a"/>
      {[27,69,231,273].map(x=><g key={x}><rect x={x-14} y="10" width="28" height="11" fill="#202937"/><rect x={x-11} y="12" width="22" height="5" fill="#f5d69a"/><path d={'M'+(x-14)+' 22h28v2h-28z'} fill="#8e795c"/></g>)}
      <path d="M0 33h300v2H0z" fill="#d1ad72"/>
    </g>}
    <path d="M0 46h300v24H0z" fill={t.seat}/>
    {Array.from({ length: 3 }, (_, row) => <g key={row}>
      <path d={'M0 ' + (46 + row * 8) + 'h300v2H0z'} fill="#26323e"/>
      {Array.from({ length: 28 }, (_, i) => {
        const x = i * 11 + (row % 2) * 4;
        const y = 47 + row * 8;
        const occupied = arena || (i + row * 2) % (tier === 'regional' ? 3 : 5) === 0;
        return occupied ? <g key={i}>
          <rect x={x} y={y + 2} width="7" height="5" fill={['#a56c58','#527e84','#a49674','#67617c'][(i + row) % 4]}/>
          <rect x={x + 2} y={y} width="3" height="3" fill={['#d0a47e','#ac795b','#e0b590'][(i + row) % 3]}/>
        </g> : <rect key={i} x={x} y={y + 3} width="7" height="4" fill="#3a4954"/>;
      })}
    </g>)}
    <path d="M0 72h300v7H0z" fill="#253640"/>
    <path d="M0 75h300v2H0z" fill={t.trim}/>
    <path d="M0 79h300v251H0z" fill={t.floor}/>
    <path d="M12 85h276l12 245H0z" fill={t.apron}/>
    {[94,112,134,160,191,227,268,316].map((y,i)=><g key={y}>
      <path d={'M0 '+y+'h300'} stroke={t.grout} opacity=".72"/>
      <path d={'M0 '+(y+1)+'h300'} stroke={t.floorLight} opacity=".24"/>
      <path d={Array.from({length:10},(_,j)=>'M'+(j*35+(i%2)*17)+' '+y+'v'+(i<3?12:20)).join(' ')} stroke={t.grout} opacity=".40"/>
    </g>)}
    <path d="M82 86L19 296H0V282L73 86zM218 86l63 210h19v-14L227 86z" fill={t.grout} opacity=".6"/>
    <path d="M0 85h300v2H0zM0 320h300v2H0z" fill={t.floorLight} opacity=".52"/>
    <path d="M82 86h136l54 202H28z" fill="#172d3b" stroke="#1d2c36" strokeWidth="8"/>
    <path d="M82 86h136l54 202H28z" fill={t.turf}/>
    <path d="M82 86h136l24 88H58zM58 174h184l30 114H28z" fill={t.lane} opacity=".5"/>
    {Array.from({ length: 23 }, (_, i) => {
      const y = 90 + i * 8.5;
      const edge = 82 - (y - 86) * 54 / 202;
      return <g key={i}>
        <path d={'M' + edge + ' ' + y + 'H' + (300 - edge)} stroke="#9cc7c5" opacity=".10" strokeWidth=".7"/>
        {Array.from({length: 7}, (_, j) => <rect key={j} x={edge + 7 + (300 - edge * 2 - 14) * j / 7} y={y + 3} width="2" height="1" fill="#afc8bc" opacity=".16"/>)}
      </g>;
    })}
    {/* Venue lighting is decorative and remains under linework, actors and the ball. */}
    <g data-testid="v6-court-lighting" shapeRendering="crispEdges">
      <path d="M90 88h42l-25 200H36z" fill={arena ? '#93b7ca' : '#e0c491'} opacity=".10"/>
      <path d="M174 88h36l51 200h-66z" fill={arena ? '#b4cbe0' : '#d3d9b2'} opacity=".09"/>
      <path d="M82 86h136l3 12H79zM28 280h244v8H28z" fill="#182e38" opacity=".18"/>
      {arena && <path d="M16 77h31l-30 174H2zM253 77h31l14 174h-15z" fill="#d5b780" opacity=".13"/>}
    </g>
    <path d="M82 86h136l54 202H28zM71 126h158M41 239h218M150 126v113" fill="none" stroke="#e7e0c7" strokeWidth="1.8"/>
    <path d="M58 174h184" stroke="#152c38" strokeWidth="3" opacity=".8"/>
    {/* Side-wall lamp reflections add depth without obscuring the sporting surface. */}
    <path d="M35 118l9-31h8l-11 40zM251 88h7l9 33-5 6zM16 244l7-23 4 3-6 24zM273 222l4-3 7 24-4 5z" fill={t.trim} opacity=".28"/>
    {/* Glass architecture stays below the live athlete and ball layers. */}
    <path d="M82 86V48h136v38z" fill={t.glass} fillOpacity=".63"/>
    <path d="M82 48h136v38H82zM116 48v38M150 48v38M184 48v38" fill="none" stroke="#20333f" strokeWidth="2"/>
    <path d="M84 50h132M84 84h132M116 51v31M150 51v31M184 51v31" fill="none" stroke="#9bb9bc" strokeWidth=".9" opacity=".7"/>
    <path d="M87 52h12l-9 16h-5zM155 52h13l-13 20h-5zM194 53h11l-9 17h-5z" fill="#b4e0de" opacity=".16"/>
    <path d="M82 48 28 251v37l54-202zM218 48l54 203v37L218 86z" fill={t.glass} fillOpacity=".42"/>
    <path d="M82 48 28 251v37l54-202zM218 48l54 203v37L218 86z" fill="none" stroke="#1d3441" strokeWidth="2"/>
    {[0,1,2,3,4].map(i => {
      const x = 82 - i * 13.5, y = 48 + i * 50.75;
      return <g key={i}><path d={'M'+x+' '+y+'v38M'+(300-x)+' '+y+'v38'} stroke="#1e3440" strokeWidth="2.5"/>
        <path d={'M'+(x+1)+' '+(y+2)+'v33M'+(299-x)+' '+(y+2)+'v33'} stroke="#91b5b9" opacity=".65"/></g>;
    })}
    <path d="M82 49 28 252M218 49l54 203" stroke={t.trim} strokeWidth="2" opacity=".9"/>
    <path d="M28 287h244v5H28z" fill="#172934"/>
    <path d="M28 290h244v2H28z" fill={t.trim} opacity=".8"/>
    <path d="M8 301h48v6H8zM12 307h4v12h-4zM48 307h4v12h-4zM244 301h48v6h-48zM248 307h4v12h-4zM284 307h4v12h-4z" fill="#182932"/>
    <path d="M8 299h48v3H8zM244 299h48v3h-48z" fill={t.beam}/>
    <path d="M10 294h15v5H10zM274 293h12v6h-12z" fill="#a69d81"/>
    {/* Small court-side equipment, outside the playable floor. */}
    <g shapeRendering="crispEdges">
      <path d="M6 199h29v5H6zM8 204h4v17H8zM29 204h4v17h-4z" fill="#262f36"/>
      <path d="M5 196h31v4H5z" fill={t.floorLight}/>
      <path d="M12 189h17v7H12z" fill="#375a5a"/>
      <path d="M15 187h10v3H15z" fill="#b3c9b5"/>
      <path d="M276 215h16l-2 18h-12z" fill="#243640" stroke={t.trim} strokeWidth=".7"/>
      <path d="M279 219h10m-9 4h8m-7 4h6" stroke={t.trim} opacity=".65" strokeWidth=".7"/>
      <circle cx="280" cy="214" r="2.5" fill="#d5e77d"/><circle cx="287" cy="213" r="2.5" fill="#d5e77d"/>
      <path d="M5 257h17v13H5zM10 253h7v4h-2v-2h-3v2h-2z" fill="#273943"/>
      <path d="M7 259h13v8H7z" fill={tier==='champion'?'#ae8f60':'#698c82'}/>
      <path d="M7 263h13" stroke="#b2c8b5" strokeWidth=".7"/>
    </g>
    <path d="M59 326h182v4H59z" fill="#253944"/>
    <g shapeRendering="crispEdges">
      <path d="M6 95h11v31H6zM283 95h11v31h-11z" fill="#20333e"/>
      <path d="M8 97h7v16H8zM285 97h7v16h-7z" fill={t.trim}/>
      <path d="M9 116h5v8H9zM286 116h5v8h-5z" fill="#759f9d"/>
      <path d="M20 18h38v7H20zM242 18h38v7h-38z" fill="#24313c"/>
      <path d="M23 20h32v3H23zM245 20h32v3h-32z" fill={arena ? '#f3d8a0' : '#c1d1bf'}/>
    </g>
  </g>;
}

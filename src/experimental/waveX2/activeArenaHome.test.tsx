import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createArchiveCareer} from '../v10g/sportFirst';
import {freshRpg} from '../../lib/legacies/progression';
import {freshInc,INC_VERSION_V2} from '../incrementalV02/state';
import {HomeLifeSection} from './HomeLifeSection';
import {WaveX2Home} from './WaveX2Home';
const t=(en:string)=>en,noop=()=>{};
it('keeps the active Arena continuation primary and the trophy shelf and personal goals visible and read-only',()=>{
 // Presentation fixture only; these are predicate-matching values, not acquired medals.
 const base=createArchiveCareer(1000,'sport-stable'),state={...base,cleared:4,titles:4,localWins:2,arenaMedals:['glass','overhead','precision'] as const,tour:{completed:{styles:0,mastery:0},active:{format:'styles' as const,rounds:[]}}};
 const d={...state,arenaMedals:[...state.arenaMedals]};
 const inc=freshInc(d,'phase2-200',undefined,INC_VERSION_V2);
 const panel=<HomeLifeSection activeArena state={d} rpg={freshRpg()} inc={inc} routes={{home:noop,match:noop,athlete:noop,gear:noop,career:noop}} t={t} ru={false} disabled={false}/>;
 const html=renderToStaticMarkup(<WaveX2Home state={d} playtest living experience clubhouse ru={false} t={t} disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenActiveTour={noop} onOpenWardrobe={noop} onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} incremental={{tier:inc.tier,tiers:8,panel}}/>);
 expect(html).toContain('Review active Arena tour');expect(html).toContain('trophy-shelf');expect(html).toContain('career-horizon');expect(html).toContain('arena-home-goals-readonly');expect(html).not.toContain('career-horizon-go-');expect(html.indexOf('Review active Arena tour')).toBeLessThan(html.indexOf('data-testid="trophy-shelf"'));
});

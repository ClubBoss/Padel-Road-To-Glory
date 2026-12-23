import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createArchiveCareer} from '../v10g/sportFirst';
import {freshRpg} from '../../lib/legacies/progression';
import {primeThreshold} from '../longTerm/athletePrime';
import {freshInc,INC_VERSION_V2} from '../incrementalV02/state';
import {HomeLifeSection} from './HomeLifeSection';
import {WaveX2Home} from './WaveX2Home';
import {CollectionMasteryProvider,earnedRecord} from '../collectionMastery/context';
const noop=()=>{};
it('keeps the active Arena continuation primary and the trophy shelf and personal goals visible and read-only',()=>{
 // Presentation fixture only; these are predicate-matching values, not acquired medals.
 const base=createArchiveCareer(1000,'sport-stable'),state={...base,cleared:4,titles:4,localWins:2,arenaMedals:['glass','overhead','precision'] as const,tour:{completed:{styles:0,mastery:0},active:{format:'styles' as const,rounds:[]}}};
 const d={...state,arenaMedals:[...state.arenaMedals]};
 const inc=freshInc(d,'phase2-200',undefined,INC_VERSION_V2);
 const localized=(ru:boolean)=>{const tr=(en:string,translated:string)=>ru?translated:en;
 const panel=<HomeLifeSection clubhouse activeArena state={d} rpg={{...freshRpg(),athleteDevelopmentV1:3,xp:primeThreshold(1)}} inc={inc} routes={{home:noop,match:noop,athlete:noop,gear:noop,career:noop}} t={tr} ru={ru} disabled={false}/>;
 return renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}><WaveX2Home state={d} playtest living experience clubhouse ru={ru} t={tr} disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenActiveTour={noop} onOpenWardrobe={noop} onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} incremental={{tier:inc.tier,tiers:8,panel}}/></CollectionMasteryProvider>);};
 const html=localized(false);const russian=localized(true);
 expect(russian).toContain('Открыть текущий тур Арены');expect(russian).toContain('Полка трофеев · Корона собрана');expect(russian).toContain('Прогресс и цели видны во время тура Арены');expect(russian).not.toContain('career-horizon-go-');expect(russian).toContain('Личные цели');expect(russian).toContain('ambition-prime');
 expect(html).toContain('Review active Arena tour');expect(html).toContain('trophy-shelf');expect(html).toContain('cm-home-mantel');expect(html).toContain('cm-mantel-medal-precision');expect(html).not.toContain('trophy-medal-precision');expect(html).toMatch(/data-testid="cm-mantel-next-home"[^>]*disabled/);expect(html).toContain('career-horizon');expect(html).toContain('career-ambitions-goals');expect(html).toContain('Personal ambitions');expect(html).toContain('ambition-prime');expect(html).toContain('arena-home-goals-readonly');expect(html).not.toContain('career-horizon-go-');expect(html.indexOf('Review active Arena tour')).toBeLessThan(html.indexOf('data-testid="trophy-shelf"'));
});

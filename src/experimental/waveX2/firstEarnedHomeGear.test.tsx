import { expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initEquipmentMastery, type ArchiveCase } from '../bplus/archive';
import { lockDeltaTactic,prepareDeltaMatch,settleDeltaMatch } from '../w19/deltaEngine';
import { enableExpandedLedgerOnFreshDelta } from '../incrementalV02/ledgerMigration';
import { deserializeDelta,serializeDelta } from '../w19/deltaStorage';
import { firstEarnedHomeGear, firstJourneyStep } from './firstEarnedHomeGear';
import { WaveX2Home } from './WaveX2Home';

const initial=createArchiveCareer(1000,'sport-stable');
const before=initEquipmentMastery(enableExpandedLedgerOnFreshDelta(initial));
let earned=before;
for(let i=0;i<8&&earned.wins===0;i++)earned=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(earned,false,'balanced'),'balanced'),'balanced');
const gear=earned.archive!.cases.at(-1)!.draws[0]!.id;
const noop=()=>{};
const render=(state=earned)=>renderToStaticMarkup(<WaveX2Home state={state} clubhouse playtest living experience ru={false} t={en=>en} disabled={false} busyPlay={false}
  onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onReviewEarnedGear={noop} onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop}/>);

it('recovers the genuinely awarded first-win item after Result dismissal from settled archive; Play stays first',()=>{
 const bytes=JSON.stringify(earned);
 expect(earned.archive!.cases.at(-1)).toMatchObject({kind:'earned',milestone:'milestone:first-win'});
 expect(firstEarnedHomeGear(earned)).toBe(gear);
 const html=render(earned);
 expect(html).toContain('data-testid="wx-home-earned-gear"');
 expect(html).toContain('data-model="'+gear+'"');
 expect(html.indexOf('wx-home-play')).toBeLessThan(html.indexOf('wx-home-earned-gear'));
 expect(JSON.stringify(earned)).toBe(bytes);
 expect(firstEarnedHomeGear(JSON.parse(bytes))).toBe(gear);
 const restored=deserializeDelta(serializeDelta(earned));
 expect(restored).not.toBeNull();
 expect(firstEarnedHomeGear(restored!)).toBe(gear);
});
it('does not resurface a spent, already-worn or invalid first-win receipt or interrupt a saved set',()=>{
 const archive=earned.archive!,slot=gear.split(':')[1]!;
 expect(firstEarnedHomeGear({...earned,archive:{...archive,equipped:{[slot]:gear}}})).toBeUndefined();
 expect(firstEarnedHomeGear({...earned,archive:{...archive,owned:[]}})).toBeUndefined();
 expect(firstEarnedHomeGear({...earned,archive:{...archive,cases:[]}})).toBeUndefined();
 expect(firstEarnedHomeGear({...earned,archive:{...archive,cases:archive.cases.map(c=>({...c,draws:c.draws.map(d=>({...d,duplicate:true}))}) as ArchiveCase)}})).toBeUndefined();
 expect(firstEarnedHomeGear({...earned,draft:{} as NonNullable<typeof earned.draft>})).toBeUndefined();
 expect(firstEarnedHomeGear({...earned,cleared:1})).toBeUndefined();
 expect(render(before)).not.toContain('wx-home-earned-gear');
});

it('chooses only one actionable early step, and does not reveal an unopened receipt',()=>{
 const archive=earned.archive!,slot=gear.split(':')[1]!;
 expect(firstJourneyStep(earned,1,2)).toBeUndefined();
 expect(firstJourneyStep(earned,0,2)).toEqual({kind:'gear',model:gear});
 expect(firstJourneyStep({...earned,archive:{...archive,equipped:{[slot]:gear}}},0,2)).toEqual({kind:'points',count:2});
 expect(firstJourneyStep({...earned,archive:{...archive,owned:[]}},0,0)).toBeUndefined();
 expect(firstJourneyStep({...earned,matchSeq:13},0,2)).toBeUndefined();
 expect(firstJourneyStep({...earned,draft:{} as NonNullable<typeof earned.draft>},0,2)).toBeUndefined();
});

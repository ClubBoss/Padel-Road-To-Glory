import {readFileSync,writeFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {RallyCourt} from '../src/ui/components/RallyCourt';
import type {PracticeMatch} from '../src/core/match/practiceMatch';
type Replay={point:number;strokeIndex:number;playerName:string;partnerName:string;playerSide:'left'|'right';opponentName:string;event:PracticeMatch['events'][number]};
const report=JSON.parse(readFileSync('docs/evidence/consolidation/diagnostic.json','utf8')) as {replays:Record<string,Replay>};
for(const [kind,r] of Object.entries(report.replays)){
 const strokes=r.event.rally!.strokes,net=r.event.causalExchange!.net!;
 const panels=[r.strokeIndex,r.strokeIndex+1].map(i=>{
  const z=[net.setup,...net.steps].find(z=>z.strokeIndex===i);
  return renderToStaticMarkup(<RallyCourt stroke={strokes[i]} nextStroke={strokes[i+1]} previousStroke={strokes[i-1]} netTransition={z} netPossession={z?.before.net} consolidatedPresentation deltaPresentation reducedMotion playerSide={r.playerSide} leftName={r.playerSide==='left'?r.playerName:r.partnerName} rightName={r.playerSide==='right'?r.playerName:r.partnerName} rivalNames={r.opponentName.split(' & ')} productClub={0}/>);
 });
 writeFileSync('docs/evidence/consolidation/'+kind+'.html','<!doctype html><html><head><style>body{margin:0;background:#111b21;display:flex;gap:8px}svg[role=img]{width:360px;height:396px;display:block}</style><base href="/"></head><body>'+panels.join('')+'</body></html>');
}

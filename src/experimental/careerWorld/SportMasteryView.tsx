import { Medal } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import type { WorldBlock } from './model';
import { masteryTotal, sportMasteryEnrolled, type MasteryKind } from './sportMastery';
import './sportMastery.css';
const NAMES:Record<MasteryKind,string>={glass:'Glass',lob:'Lob',winner:'Winner'};
export function MasteryGain({state,world}:{state:DeltaState;world:WorldBlock}) {
  const m=world.sportMasteryV1;
  if(!sportMasteryEnrolled(state)||!m||world.seq!==state.matchSeq||m.last[0]!==world.seq)return null;
  const kinds=m.last[1];
  return <div className="cw-mastery-gain" data-testid="cw-mastery-gain" role="status">
    <Medal size={17} aria-hidden="true"/><span><strong>Court mastery +{kinds.length}</strong><small>{kinds.map(k=>NAMES[k]).join(' · ')}</small></span>
  </div>;
}
export function MasteryTrack({state,world}:{state:DeltaState;world:WorldBlock}) {
  if(!sportMasteryEnrolled(state))return null;
  const total=world.sportMasteryV1?masteryTotal(world.sportMasteryV1):0;
  const current=total%10, next=total-current+10;
  return <section className="cw-mastery-track" data-testid="cw-mastery-track" aria-label="Court mastery, recognition only">
    <Medal size={24} aria-hidden="true"/><div>
      <header><strong>Court mastery</strong><b>{total} marks</b></header>
      <progress value={current} max={10} aria-label={`${current} of 10 marks to next milestone`}/>
      <small>{current} of 10 · Next milestone {next}</small>
      <p>Win points with your own glass returns, lobs or winners. Every 10 marks is a milestone.</p>
    </div>
  </section>;
}

import { ChevronDown, Medal } from 'lucide-react';
import type { ArchiveProgress } from '../bplus/archive';
import { collectionMilestones, isLocalCollectionMilestonesUrl, type CollectionTrack } from './collectionMilestoneModel';
import { alphaTest } from './alphaTest';
import './collectionMilestones.css';

const roman={2:'II',3:'III',4:'IV'} as const;
const capital=(value:string)=>value[0]!.toUpperCase()+value.slice(1);
function BadgeLine({label,track}:{label:string;track:CollectionTrack}) {
  return <div className="cw-collection-badge-line">
    <div><strong>{label}</strong><small>{track.next===undefined?`${track.count} pieces · All earned`:`${track.count} / ${track.next} pieces`}</small></div>
    <span className="cw-collection-badge-tiers">{track.tiers.map(tier=>{
      const earned=track.earned.includes(tier);
      return <span key={tier} role="img" className={earned?'is-earned':''} aria-label={`${label} ${tier} badge ${earned?'earned':'locked'}`}>{tier}{earned?' ✓':''}</span>;
    })}</span>
  </div>;
}
/** No writes, no new deed IDs, no renown or total-denominator changes. */
export function CollectionMilestones({archive}:{archive?:ArchiveProgress}) {
  if(typeof window==='undefined'||!alphaTest()&&!isLocalCollectionMilestonesUrl(window.location.href))return null;
  const data=collectionMilestones(archive);if(!data)return null;
  return <section className="cw-collection-milestones" data-testid="cw-collection-milestones" aria-label="Collection milestones TEST">
    <header><Medal size={21} aria-hidden="true"/><div><h3>Collection milestones</h3><small>{`${data.discovered} / ${data.total} discovered · ${data.maxed} at V`}</small></div></header>
    <p>Discovered items and claimed upgrades. No bonus rewards.</p>
    <div className="cw-collection-paths">{data.rarities.map(row=><details key={row.rarity} data-rarity={row.rarity} data-testid={`cw-collection-path-${row.rarity}`}>
      <summary><strong>{capital(row.rarity)}</strong><small>{`${row.discovered.count} / ${row.total} found · ${row.maxed.count} at V`}</small><ChevronDown size={16} aria-hidden="true"/></summary>
      <div><BadgeLine label="Discovery" track={row.discovered}/><BadgeLine label="Level V" track={row.maxed}/></div>
    </details>)}</div>
    <details className="cw-collection-upgrades" data-testid="cw-collection-upgrades"><summary><strong>Upgrade milestones</strong><small>Levels II–IV</small><ChevronDown size={16} aria-hidden="true"/></summary>
      <div>{data.upgrades.map(row=><BadgeLine key={row.level} label={`Level ${roman[row.level]} or higher`} track={row.track}/>)}</div>
    </details>
  </section>;
}

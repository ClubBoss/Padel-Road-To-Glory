import './itemPick.css';
import { archiveModel, archiveModelsFor, type ArchiveProgress, type ArchiveTier } from '../bplus/archive';
import { drawShare } from '../collectionMastery/rules';

const GRADE = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' } as const;
/** How many things of one series are already owned. */
export function seriesOwned(archive: ArchiveProgress, tier: ArchiveTier): readonly [have: number, all: number] {
  return [archive.owned.filter(id => archiveModel(id).tier === tier).length, archiveModelsFor(archive).filter(m => m.tier === tier).length];
}
/** What the case of today holds, before it is bought. The odds are the ones the draw itself uses. English only for now. */
export function CaseInside({ archive, tier, series }: { archive: ArchiveProgress; tier: ArchiveTier; series: string }) {
  const [have, all] = seriesOwned(archive, tier);
  return <div className="cw-inside" data-testid="cw-case-inside">
    <ul aria-label="Chance of each rarity">{drawShare(tier).map(([grade, percent]) => <li key={grade} data-grade={grade}><b className="x2-num">{percent}%</b><small>{GRADE[grade]}</small></li>)}</ul>
    <p>One item from the {series} series and some cash. {have < all ? `You have ${have} of ${all}.` : 'You have them all.'} A copy of something you own makes it stronger.</p>
  </div>;
}

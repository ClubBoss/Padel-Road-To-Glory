import './itemPick.css';
import { archiveModel, archiveModelsFor, type ArchiveProgress, type ArchiveTier } from '../bplus/archive';
import { drawShare } from '../collectionMastery/rules';
import { masteryChestCash } from '../bplus/equipmentMastery';
import { formatCashCents } from '../../core/economy/ledger';
import { PackageOpen, Coins } from 'lucide-react';
import { PadelBallIcon } from './PadelBallIcon';

const GRADE = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' } as const;
/** How many things of one series are already owned. */
export function seriesOwned(archive: ArchiveProgress, tier: ArchiveTier): readonly [have: number, all: number] {
  return [archive.owned.filter(id => archiveModel(id).tier === tier).length, archiveModelsFor(archive).filter(m => m.tier === tier).length];
}
/** What the case of today holds, before it is bought. The odds are the ones the draw itself uses. English only for now. */
export function CaseInside({ archive, tier, series, courtNoir = false, casual=false, contentsId }: { archive: ArchiveProgress; tier: ArchiveTier; series: string; courtNoir?: boolean; casual?:boolean; contentsId?:string }) {
  const [have, all] = seriesOwned(archive, tier);
  if (courtNoir) return <section className="cn-case-odds" data-testid="cn-case-odds">
    {casual&&archive.equipmentMastery===1&&<div className="cn-case-contents" data-testid="cn-case-contents" id={contentsId} aria-label="Case contents">
      <span><PackageOpen size={13} aria-hidden="true"/>1 random item</span>
      <span><Coins size={13} aria-hidden="true"/>{formatCashCents(masteryChestCash(tier))} Cash</span>
      <span><PadelBallIcon size={14}/>Bonus PP chance</span>
    </div>}
    <header><strong>Rarity odds</strong><small>{have}/{all} owned</small></header>
    <ul aria-label="Base rarity odds">{drawShare(tier).map(([grade, percent]) => <li key={grade} data-grade={grade}><small>{GRADE[grade]}</small><b className="x2-num">{percent}%</b></li>)}</ul>
    <small className="cn-case-disclaimer">Discovery and guarantee protection can affect the next draw.</small>
  </section>;
  return <div className="cw-inside" data-testid="cw-case-inside">
    <ul aria-label="Chance of each rarity">{drawShare(tier).map(([grade, percent]) => <li key={grade} data-grade={grade}><b className="x2-num">{percent}%</b><small>{GRADE[grade]}</small></li>)}</ul>
    <p>One item from the {series} series and some cash. {have < all ? `You have ${have} of ${all}.` : 'You have them all.'} A copy of something you own makes it stronger.</p>
  </div>;
}

/** Actual series and balance; post-price balance excludes any random bonus. */
export function CaseShopHero({ tier, series, pp, price, casual=false }: {tier: ArchiveTier; series: string; pp: number; price: number; casual?:boolean}) {
  return <div className="cn-shop-hero" data-testid="cn-shop-hero">
    <img src="/assets/career-art/cases/common-closed.webp" alt="" width={128} height={128} decoding="async" draggable={false}/>
    <div><small className="cn-kicker">Sport case · Tier {tier}</small><h3>{series}</h3>
      <span className="cn-shop-balance"><PadelBallIcon size={17} /><b>{casual&&pp<price?`${pp}/${price}`:pp} PP</b></span>
      <progress value={Math.min(pp,price)} max={price} aria-label="Points available toward this case"/>
      {pp < price ? <small>{price-pp} more PP needed</small> : casual&&<small data-testid="cn-case-after-price">{pp-price} PP left before bonus</small>}
    </div>
  </div>;
}

import { partnerMilestone, PARTNER_DRILLS, SOCIAL_RECOVERY } from '../../core/world/pairHistory';
import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { coachAdvice, relationshipLabel } from '../../core/world/npcAdvice';
import { canStartActivity } from '../../core/engine';
import { Check, Package, ShoppingBag, Wrench } from 'lucide-react';
import { useState } from 'react';
import { WorldJourney } from '../components/WorldJourney';
import { TownMap } from '../components/TownMap';
import { useGameStore } from '../../application/store/gameStore';
import {
  COACH_PROFILE,
  EQUIPMENT_CATALOG,
  PARTNERS_CATALOG,
} from '../../content/catalogs/gameCatalog';
import { canOrderEquipment, hasActiveDeliveryForItem } from '../../core/delivery/delivery';
import { formatCashCents, getDiscretionaryCashCents } from '../../core/economy/ledger';
import { previewEquipmentInstall } from '../../core/progression/effects';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import {
  canTuneRacket,
  getRacketClassInfo,
  getRacketTuningLevel,
  hasWorkshopDiscount,
  racketMaxTuningLevel,
} from '../../core/progression/racketTuning';
import { getEquipmentThumbnailUrl } from '../../game/assets/spriteCatalog';
import { ArchetypeBadge } from '../components/ArchetypeBadge';
import { NpcPortrait } from '../components/NpcPortrait';
import { RacketThumbnail } from '../components/RacketThumbnail';

type TownSection = 'map' | 'shop' | 'people';
type ShopFilter = 'all' | 'rackets' | 'home';

export function WorldScreen() {
  const state = useGameStore((s) => s.state);
  const nowMs = useGameStore((s) => s.nowMs);
  const shopFocusItemId = useGameStore((s) => s.shopFocusItemId);
  const cmdOrderEquipment = useGameStore((s) => s.cmdOrderEquipment);
  const cmdCancelDelivery = useGameStore((s) => s.cmdCancelDelivery);
  const cmdEquipOwnedItem = useGameStore((s) => s.cmdEquipOwnedItem);
  const cmdTuneRacket = useGameStore((s) => s.cmdTuneRacket);
  const cmdSelectPartner = useGameStore((s) => s.cmdSelectPartner);
  const startActivity = useGameStore(s => s.cmdStartActivity);
  const navigate = useGameStore(s => s.setActiveTab);
  const [talk, setTalk] = useState(false);
  const advice = coachAdvice(state);

  const [section, setSection] = useState<TownSection>(shopFocusItemId ? 'shop' : 'map');
  const [filter, setFilter] = useState<ShopFilter>('all');

  const spendable = getDiscretionaryCashCents(state.economy);
  const activeDeliveries = state.deliveries.filter(
    (d) => d.status === 'ordered' || d.status === 'in_transit',
  );

  const catalogItems = Object.values(EQUIPMENT_CATALOG)
    .filter((item) => item.tier >= 2)
    .filter((item) => {
      if (filter === 'rackets') return item.slot === 'racket';
      if (filter === 'home') return item.slot !== 'racket';
      return true;
    });

  return (
    <div className="px-3 pt-3 pb-5 flex flex-col gap-3">
      {/* Town Sub-Navigation */}
      <div
        role="tablist"
        aria-label="Town sections"
        className="grid grid-cols-3 gap-1.5 padel-panel p-1 rounded-xl border"
      >
        <button type="button" role="tab" aria-selected={section === 'map'} onClick={() => setSection('map')}
          className={'min-h-[44px] rounded-lg padel-control text-xs font-bold ' + (section === 'map' ? '' : 'hover:brightness-125')}>Town map</button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'shop'}
          onClick={() => setSection('shop')}
          className={`min-h-[44px] rounded-lg padel-control text-xs font-bold transition-colors ${
            section === 'shop'
              ? ''
              : 'hover:brightness-125'
          }`}
        >
          Pro &amp; Room Shop
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'people'}
          onClick={() => setSection('people')}
          className={`min-h-[44px] rounded-lg padel-control text-xs font-bold transition-colors ${
            section === 'people'
              ? ''
              : 'hover:brightness-125'
          }`}
        >
          Club People (4)
        </button>
      </div>

      {section === 'map' ? <><TownMap onShop={() => setSection('shop')}/><WorldJourney/></> : section === 'shop' ? (
        <>
          {/* Available Cash Header & Filter */}
          <div className="flex items-center justify-between gap-2 text-xs px-0.5">
            <span className="text-[#C6BCB0]">
              Available Cash:{' '}
              <strong className="font-mono-nums text-[#E8A449]">
                {formatCashCents(spendable)}
              </strong>{' '}
            </span>
            <div className="flex items-center gap-1">
              {(
                [
                  ['all', 'All'],
                  ['rackets', 'Rackets'],
                  ['home', 'Home'],
                ] as [ShopFilter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                  className={`min-h-[44px] min-w-[44px] px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                    filter === id
                      ? 'padel-control'
                      : 'text-[var(--padel-muted)] hover:text-[var(--padel-paper)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Active Deliveries */}
          {activeDeliveries.length > 0 && (
            <div className="rounded-xl bg-[#141C28] border border-[#5B9BD5]/35 p-3 flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#7AB8EC]">
                <Package className="w-4 h-4" aria-hidden="true" />
                <span>Deliveries On The Way</span>
              </div>
              {activeDeliveries.map((del) => {
                const item = EQUIPMENT_CATALOG[del.itemId];
                const remSec = Math.max(0, Math.ceil((del.arrivalAtMs - nowMs) / 1000));
                const canCancel = del.status === 'ordered' && nowMs < del.dispatchAtMs;
                return (
                  <div
                    key={del.orderId}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#F5EFE6] truncate">
                        {item?.name ?? del.itemId}
                      </div>
                      <div className="text-[11px] font-mono-nums text-[#B5ABA0]">
                        {del.status === 'ordered' ? 'Packing' : 'In Transit'} · {remSec}s
                      </div>
                    </div>
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => cmdCancelDelivery(del.orderId)}
                        className="min-h-[44px] px-2.5 rounded-lg border border-[#E37A74]/35 text-xs text-[#E37A74]"
                      >
                        Refund
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Equipment & Racket Cards (Genuine Trade-Offs + Exact Before/After Diffs) */}
          <div className="flex flex-col gap-2.5">
            {catalogItems.map((item) => {
              const owned = state.ownedItemIds.includes(item.id);
              const equipped = state.equippedItems[item.slot] === item.id;
              const inTransit = hasActiveDeliveryForItem(state, item.id);
              const check = canOrderEquipment(state, item.id);
              const diffLines = previewEquipmentInstall(state, item.id);
              const currentRacket = EQUIPMENT_CATALOG[state.equippedItems.racket];
              const thumbUrl = getEquipmentThumbnailUrl(item.spriteKey);
              const focused = shopFocusItemId === item.id;

              return (
                <article
                  key={item.id}
                  data-testid={`shop-item-${item.id}`}
                  className={`rounded-xl padel-panel p-3 border flex flex-col gap-2.5 ${
                    focused
                      ? 'ring-1 ring-[var(--padel-sand)]'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.racketSpecs ? (
                        <RacketThumbnail style={item.racketSpecs.visualStyle} size={48} />
                      ) : thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl padel-inset border object-contain p-1 shrink-0 [image-rendering:pixelated]"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#F5EFE6] break-words">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[#A89E94]">
                          {item.racketSpecs
                            ? `${item.racketSpecs.shape.toUpperCase()} · ${item.racketSpecs.weightGrams}g · ${item.racketSpecs.balance} balance`
                            : item.slot.replace('_', ' ').toUpperCase()}
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono-nums shrink-0">
                      <div className="text-sm font-bold text-[#E8A449]">
                        {formatCashCents(item.priceCents)}
                      </div>
                      <div className="text-[11px] text-[#9A9086]">
                        {item.deliveryDurationSec}s ship
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#C6BCB0] leading-snug">{item.description}</p>

                  {diffLines.length > 0 && !equipped && (
                    <details className="equipment-compare padel-inset border rounded-lg" data-testid={'compare-' + item.id}>
                      <summary>{item.racketSpecs ? 'Compare with equipped racket' : 'See upgrade effects'}</summary>
                      {item.racketSpecs && currentRacket?.racketSpecs && <div className="equipment-rackets">
                        <div><RacketThumbnail style={currentRacket.racketSpecs.visualStyle} size={46}/><span>Equipped</span>
                          <strong>{currentRacket.name}</strong><span>{currentRacket.racketSpecs.weightGrams} g</span>
                        </div>
                        <div><RacketThumbnail style={item.racketSpecs.visualStyle} size={46}/><span>Candidate</span>
                          <strong>{item.name}</strong><span>{item.racketSpecs.weightGrams} g</span>
                        </div>
                      </div>}
                      <div className="flex flex-col gap-1 px-3 pb-2">
                      {diffLines.map((line) => (
                        <div
                          key={line.label}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="text-[#C6BCB0]">
                            {line.label}:{' '}
                            <span className="font-mono-nums text-[#8E857B]">
                              {line.currentDisplay} → {line.nextDisplay}
                            </span>
                          </span>
                          <span
                            className={`font-mono-nums font-bold shrink-0 ${
                              line.isTradeoffNegative ? 'text-[#E37A74]' : 'text-[#62BF94]'
                            }`}
                          >
                            {line.deltaDisplay}
                          </span>
                        </div>
                      ))}
                      </div>
                    </details>
                  )}

                  {item.racketSpecs && (
                    <p className="text-[11px] text-[#B5ABA0] leading-snug">
                      {item.racketSpecs.tradeoffSummary}
                    </p>
                  )}

                  {item.racketSpecs && owned && (() => {
                    const lv = getRacketTuningLevel(state, item.id);
                    const maxLv = racketMaxTuningLevel(item.id);
                    const cls = getRacketClassInfo(item.id, lv);
                    const tuneCheck = canTuneRacket(state, item.id);
                    const discounted = hasWorkshopDiscount(state, item.id);
                    const pct = Math.round((lv / Math.max(1, maxLv)) * 100);
                    return (
                      <div
                        data-testid={`racket-tuning-${item.id}`}
                        className="rounded-xl padel-inset border border-[var(--padel-sand)]/25 p-2.5 flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#F7D496]">
                            {cls.label} · Lv {lv}/{maxLv}
                          </span>
                          {cls.nextMilestoneLevel ? (
                            <span className="text-[11px] text-[#C6BCB0]">
                              Next: {cls.nextMilestoneLabel} (Lv {cls.nextMilestoneLevel})
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold text-[#62BF94]">Max class</span>
                          )}
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#0E171C] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#E8A449] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[#C6BCB0] leading-snug">{cls.traitSummary}</p>
                        {tuneCheck.costCents !== null && (
                          <button
                            type="button"
                            data-testid={`tune-racket-${item.id}`}
                            disabled={!tuneCheck.allowed}
                            onClick={() => cmdTuneRacket(item.id)}
                            className="min-h-[44px] w-full rounded-xl padel-cta-gold disabled:opacity-45 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                          >
                            <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              Tune to Lv {lv + 1} · {formatCashCents(tuneCheck.costCents)}
                              {discounted ? ' (25% off)' : ''}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex items-center justify-end pt-0.5">
                    {equipped ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#62BF94]">
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Equipped</span>
                      </span>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => cmdEquipOwnedItem(item.id)}
                        className="w-full min-h-[44px] rounded-xl padel-control hover:border-[var(--padel-sand)] text-xs font-bold transition-colors"
                      >
                        Equip {item.name}
                      </button>
                    ) : inTransit ? (
                      <span className="text-xs font-semibold text-[#7AB8EC]">
                        Delivery in transit...
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!check.allowed}
                        onClick={() => cmdOrderEquipment(item.id)}
                        className="w-full min-h-[44px] px-4 rounded-xl padel-cta-gold disabled:opacity-45 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {check.allowed
                            ? `Order ${item.name} (${formatCashCents(item.priceCents)})`
                            : check.reason ?? 'Unavailable'}
                        </span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        /* Municipal Club People: Coach Elena + 3 Candidate Doubles Partners */
        <div className="flex flex-col gap-2.5">
          <article className="rounded-xl padel-panel border p-3.5 flex items-start gap-3">
            <NpcPortrait
              portraitKey={COACH_PROFILE.portraitKey}
              alt={COACH_PROFILE.name}
              size={52}
            />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#F5EFE6]">{COACH_PROFILE.name}</div>
              <div className="text-[11px] font-semibold text-[#E8A449]">{COACH_PROFILE.role}</div>
              {talk && <p className="text-xs text-[#C6BCB0] leading-snug mt-1">&ldquo;{COACH_PROFILE.greeting}&rdquo;</p>}
              <button type="button" data-testid="coach-talk" aria-expanded={talk} onClick={() => setTalk(v => !v)} className="mt-2 min-h-[44px] rounded-lg px-3 padel-control text-xs font-bold">{talk ? 'Close advice' : 'Ask coach'}</button>
              {talk && <div className="mt-2 text-xs text-[var(--padel-paper)]" data-testid="coach-advice"><p>{advice.text}</p><button type="button" disabled={!canStartActivity(state, advice.action).allowed} onClick={() => { startActivity(advice.action); navigate('home'); }} className="mt-2 min-h-[44px] rounded-lg px-3 padel-cta-gold font-bold disabled:opacity-50">{advice.label}</button></div>}
            </div>
          </article>

          {Object.values(PARTNERS_CATALOG).map((partner) => {
            const paired = state.selectedPartnerId === partner.id;
            const chem = state.partnerChemistry[partner.id] ?? partner.baseChemistry;
            const progress=partnerMilestone(state,partner.id);
            const growth = getPartnerGrowth(state, partner.id);
            const drill=PARTNER_DRILLS[partner.id]!;
            return (
              <article
                key={partner.id}
                className="rounded-xl padel-panel border p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <NpcPortrait portraitKey={partner.portraitKey} alt={partner.name} size={46} />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F5EFE6] break-words">
                        {partner.name} · &ldquo;{partner.nickname}&rdquo;
                      </div>
                      <ArchetypeBadge archetype={partner.archetype} compact />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-mono-nums text-[#62BF94]">Chem {chem}/100</div>
                    <div className="text-[10px] font-bold text-[#F7D496]">{growth.rankLabel}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2"><div className="h-2 flex-1 rounded-full bg-[#0e171c] border border-[var(--padel-line)]/35" role="meter" aria-label={partner.name + " chemistry"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={chem}><div className="h-full rounded-full bg-[#62BF94]" style={{width: chem + "%"}}/></div><span className="text-xs text-[#62BF94]">{relationshipLabel(state, partner.id)}</span></div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono-nums text-[#D4C9BC] rounded-lg padel-inset border px-2.5 py-1.5">
                  <span>
                    PWR {growth.effectiveAxes.power} · AGI {growth.effectiveAxes.agility} · CTL {growth.effectiveAxes.control}
                  </span>
                  {growth.rank > 0 ? (
                    <span className="text-[#62BF94] font-bold">
                      +{growth.bonusAxes.power + growth.bonusAxes.agility + growth.bonusAxes.control} earned
                    </span>
                  ) : (
                    <span className="text-[#B5ABA0]">Rank 0/4</span>
                  )}
                </div>
                {growth.nextMilestoneHint && (
                  <p className="text-[11px] text-[#C6BCB0] leading-snug">{growth.nextMilestoneHint}</p>
                )}
                <details><summary className="min-h-[44px] flex items-center cursor-pointer text-xs text-[var(--padel-sand)]">Playing style &amp; availability</summary><p className="text-xs text-[#C6BCB0] leading-snug">{partner.synergyTip}</p><p className="mt-1 text-xs text-[var(--padel-muted)]">{partner.availabilityNote}</p></details>
                {state.league.totalPlayed>0&&<details data-testid={'pair-history-'+partner.id} className="rounded-lg padel-inset border px-2">
                  <summary className="min-h-[44px] flex items-center cursor-pointer text-xs font-semibold">Shared career · {progress.played} matches</summary>
                  <p className="text-xs text-[#C6BCB0]">{progress.wins} wins · {progress.sessions} joint sessions (recorded from this update).</p>
                  <p className="text-xs text-[var(--padel-muted)] mt-1">{partner.bio}</p>
                  <p className="text-xs text-[var(--padel-sand)] mt-1">{progress.drillUnlocked?'Specialized drill unlocked':Math.min(progress.played,2)+'/2 matches · '+Math.min(progress.sessions,2)+'/2 joint sessions · '+Math.min(chem,60)+'/60 chemistry'}</p>
                  {paired&&progress.drillUnlocked&&<button type="button" data-testid="special-partner-drill" disabled={!canStartActivity(state,drill).allowed} onClick={()=>{startActivity(drill);navigate('home');}} className="w-full min-h-[44px] my-1 rounded-lg padel-control text-xs font-bold disabled:opacity-50">{ACTIVITIES_CATALOG[drill]?.shortLabel}</button>}
                  {paired&&progress.socialUnlocked&&<button type="button" data-testid="partner-wind-down" disabled={!canStartActivity(state,SOCIAL_RECOVERY).allowed} onClick={()=>{startActivity(SOCIAL_RECOVERY);navigate('home');}} className="w-full min-h-[44px] my-1 rounded-lg padel-control text-xs font-bold disabled:opacity-50">Club wind-down · morale</button>}
                </details>}
                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--padel-muted)]">
                  <span className="text-xs">{paired ? "Active partner" : "Available to pair"}</span>
                  {paired ? (
                    <button type="button" data-testid="train-with-partner" disabled={!canStartActivity(state, 'train_partner_session').allowed} onClick={() => { startActivity('train_partner_session'); navigate('home'); }} className="min-h-[44px] rounded-lg px-3 padel-control font-bold disabled:opacity-50">Train together</button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => cmdSelectPartner(partner.id)}
                      className="min-h-[44px] px-3 rounded-lg padel-control hover:border-[var(--padel-sand)] text-xs font-bold"
                    >
                      Pair Up
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

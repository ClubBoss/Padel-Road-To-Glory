import { nextProject } from '../careerReputation/model';
import { globalOrdinal, LEGACY_WING_CENTS, movePrice, price, tierCap, TRACKS } from '../incrementalV02/economy';
import { collectable, configOf, passiveCapacity, type IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { homeEvolution } from '../waveX2/HomeEvolution';
import { mobileRoomThumbnail } from '../waveX2/mobileRoomThumbnail';
import { projectArt } from './clubs';
import { openDeck } from './Deck';

/**
 * The one thing the career is saving for, as a small picture in the room: the next home with its trainers, a wing after the last
 * home, or a club project when the player chose to build up the clubs. A view of saved facts with the prices of the Invest card:
 * it holds no money back and changes no price. English only for now.
 */
export type Saving = Readonly<{
  kind: 'home' | 'wing' | 'project'; number?: number; name: string; art?: string;
  /** Cents still to pay and the full price. Trainers already bought here count as paid. */ left: number; full: number;
  /** Missing once Cash and the bank of now are counted. */ short: number;
  /** Cents a collected bank adds until it is full. */ gain: number;
  cash: number; bank: number; /** Funding alone cannot unlock relocation. */ gymLeft?: true;
}>;

export function savingFor(state: DeltaState, inc: IncState, focus?: string): Saving | undefined {
  if (!inc.world) return undefined;
  const c = configOf(inc), cash = state.athlete.economy.cashCents, bank = collectable(inc, state), cap = tierCap(c, inc.tier);
  const make = (kind: Saving['kind'], name: string, left: number, full: number, art?: string, number?: number): Saving =>
    ({ kind, name, left, full, short: Math.max(0, left - cash - bank), gain: passiveCapacity(inc, state), cash, bank, ...(art ? { art } : {}), ...(number ? { number } : {}) });
  const next = nextProject(state, inc.career), project = next?.open ? make('project', next.title[0], next.cents, next.cents, projectArt(next.number), next.number) : undefined;
  if (focus === 'project' && project) return project;
  let paid = 0, levels = 0;
  for (const track of TRACKS) for (let n = 0; n < cap; n++) { const cents = price(c, globalOrdinal(c, inc.tier, n)); if (n < inc.local[track]) paid += cents; else levels += cents; }
  const picture = (tier: number) => { const src = homeEvolution(tier, c.maxTiers, false, true)?.plate.src; return src && (mobileRoomThumbnail(src) ?? src); };
  const move = movePrice(c, inc.tier);
  if (move !== null) return { ...make('home', homeEvolution(inc.tier + 1, c.maxTiers, false, true)?.name ?? 'the next home', levels + move, paid + levels + move, picture(inc.tier + 1)), ...(levels > 0 ? { gymLeft: true } : {}) };
  const built = inc.legacyWings ?? 0, wing = LEGACY_WING_CENTS[built];
  if (c.peakMasteryV1 && wing !== undefined) return make('wing', `Legacy Wing ${built + 1}`, levels + wing, paid + levels + wing, picture(inc.tier), built + 1);
  return project;
}

const share = (cents: number, full: number) => Math.max(0, Math.min(1, cents / full));
/** Paid so far, and what one more full bank adds. A bar that is not full never looks full. */
export const savingBar = (s: Saving) => {
  const have = s.short > 0 ? Math.min(.98, share(s.full - s.short, s.full)) : 1;
  return { have, soon: share(s.full - s.short + s.gain, s.full) - have };
};
/** Rounded up, so it never promises the thing for less. */
export const shortMoney = (cents: number) => { const d = Math.ceil(cents / 100); return d < 10_000 ? `$${d.toLocaleString('en-US')}` : `$${Math.ceil(d / 1000).toLocaleString('en-US')}k`; };
export const savingWord = (s: Saving) => s.short > 0 ? `${shortMoney(s.short)} to go` : s.cash >= s.left ? s.kind === 'home' ? s.gymLeft ? 'Fund gym' : 'Move in!' : 'Ready!' : 'Collect!';

/** Opening a picture previews the home it names. Never click a buy/fund/move control. */
export function openSavedHomePlan(): boolean {
  const panel = typeof document !== 'undefined' && document.getElementById('cw-home-deck-invest-panel');
  if (!panel) return false;
  const preview = panel.querySelector<HTMLButtonElement>('[data-testid="cw-spend-home"] > button');
  if ((!preview || preview.disabled) && !panel.querySelector('[data-testid="cw-next-home"]')) return false;
  if (!openDeck('cw-home-deck', 'invest')) return false;
  preview?.click();
  return true;
}

export function SavingChip({ saving, showGymStep = false, disabled = false, onOpen }: { saving: Saving; showGymStep?: boolean; disabled?: boolean; onOpen?: (keyboard: boolean) => void }) {
  const { have, soon } = savingBar(saving), word = savingWord(showGymStep ? saving : { ...saving, gymLeft: undefined }), pc = (n: number) => `${Math.round(n * 1000) / 10}%`;
  return <button type="button" className="cw-saving" data-testid="cw-saving" data-kind={saving.kind} data-ready={saving.short === 0 || undefined} disabled={disabled || !onOpen}
    aria-label={`Saving for ${saving.name}, ${Math.floor(have * 100)}%. ${word}`} onClick={e => onOpen?.(e.detail === 0)}>
    <span className="cw-saving-art" style={saving.art ? { backgroundImage: `url("${saving.art}")` } : undefined} />
    <span className="cw-saving-bar" aria-hidden="true"><i style={{ width: pc(have) }} /><i style={{ width: pc(soon) }} /></span>
    {saving.kind === 'home' && saving.short > 0 && <small className="cw-saving-what">Next home</small>}
    <b className="x2-num">{word}</b></button>;
}

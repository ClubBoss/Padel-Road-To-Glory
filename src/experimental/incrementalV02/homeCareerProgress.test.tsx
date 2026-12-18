import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createInitialLedger, MAX_TECHNICAL_LEDGER_CENTS } from '../../core/economy/ledger';
import { createArchiveCareer } from '../v10g/sportFirst';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaSportingScore, type DeltaState } from '../w19/deltaEngine';
import { matchIntent } from '../waveX2/waveX2Model';
import * as Home from './IncHomePanel';
import { freshInc, INC_VERSION_V2, moveQuote, type IncState } from './state';

const date = 1_800_000_031_000;
const s0 = () => {
  const state = createArchiveCareer(date, 'sport-stable');
  return { ...state, athlete: { ...state.athlete,
    economy: { ...createInitialLedger(200_000, 2), incAuthority: { spentCents: 0, refundedCents: 0 } },
  } };
};
function win(state: DeltaState, selection: ReturnType<typeof matchIntent>) {
  if (!selection?.live) throw new Error('Live setup not available');
  const draft = lockDeltaTactic(prepareDeltaMatch(state, selection.champion, 'balanced', undefined, false, selection.ordinaryName), 'balanced');
  expect(draft.draft?.rivalName).toEqual(selection.rivalName);
  return settleDeltaSportingScore(draft, { winner: 'player_pair', finalScore: { ...draft.draft!.choices.balanced.finalScore, gamesPlayer: 4, gamesOpponent: 1 } });
}

describe('Home sponsorship and the move budget', () => {
  it('offers the exact admitted setup before the first win, during qualification, and for an unlocked title', () => {
    const state = s0();
    const first = Home.sponsorMatchGoal(state)!;
    expect(first).toMatchObject({ kind: 'first-win', now: 0, next: 600 });
    expect(first.pick).toMatchObject({ kind: 'ordinary', name: first.rival });
    const won = win(state, matchIntent(state, first.pick));
    const qualifier = Home.sponsorMatchGoal(won)!;
    expect(won.wins).toBe(1);
    expect(qualifier).toMatchObject({ kind: 'qualify', remaining: 1, now: 600, next: 1200 });
    expect(qualifier.pick).toMatchObject({ kind: 'ordinary', name: qualifier.rival });
    const qualified = win(won, matchIntent(won, qualifier.pick));
    const title = Home.sponsorMatchGoal(qualified)!;
    expect(title).toMatchObject({ kind: 'title-win', pick: { kind: 'title' }, now: 600, next: 1200 });
    expect(matchIntent(qualified, title.pick)).toMatchObject({ rivalName: title.rival, live: true, champion: true });
    const champion = win(qualified, matchIntent(qualified, title.pick));
    expect(champion.cleared).toBe(1);
    expect(Home.sponsorMatchGoal(champion)).toMatchObject({ kind: 'qualify', remaining: 2, now: 1200, next: 2400 });
  });

  it('does not promise the contract on the next set of an unclinched imported title series', () => {
    const state = s0();
    const qualified = win(win(state, matchIntent(state)), matchIntent(state));
    const series = { ...qualified, world: { ...qualified.world!, finishImportedSeries: true as const, series: { won: 0, lost: 1 } } };
    const next = Home.sponsorMatchGoal(series)!;
    expect(next).toMatchObject({ kind: 'title-series', pick: { kind: 'title' }, now: 600, next: 1200 });
    const intermediate = win(series, matchIntent(series, next.pick));
    expect(intermediate.cleared).toBe(0);
    expect(Home.sponsorMatchGoal(intermediate)).toMatchObject({ kind: 'title-win', now: 600, next: 1200 });
  });

  it('never offers a sponsor detour for a running draft, trial partner, active tour or Arena-only state', () => {
    const state = s0();
    expect(Home.sponsorMatchGoal(prepareDeltaMatch(state, false, 'balanced'))).toBeUndefined();
    expect(Home.sponsorMatchGoal({ ...state, trialPartner: 'partner_sofia' })).toBeUndefined();
    expect(Home.sponsorMatchGoal({ ...state, tour: { active: { format: 'styles' } } } as DeltaState)).toBeUndefined();
    expect(Home.sponsorMatchGoal({ ...state, cleared: 4, localWins: 2, wins: 10 })).toBeUndefined();
    expect(Home.sponsorMatchGoal({ ...state, world: undefined })).toBeUndefined();
  });

  it('uses only collectible Cash toward a move and leaves both existing actions explicit', () => {
    const state = s0();
    const inc = { ...freshInc(state, 'phase2-200', undefined, INC_VERSION_V2), bankCents: 2_500,
      local: { power: 24, agility: 24, control: 24, endurance: 24, computer: 24 } } satisfies IncState;
    const cost = 203_000;
    expect(Home.homeMoveFunding(state, inc, cost)).toEqual({ inWallet: 3_000, collectable: 2_500, afterCollect: 500 });
    expect(Home.homeMoveFunding(state, inc, null)).toBeUndefined();
    expect(Home.homeMoveFunding(state, inc, 199_900)).toBeUndefined();
    const full = { ...state, athlete: { ...state.athlete, economy: createInitialLedger(MAX_TECHNICAL_LEDGER_CENTS - 25, 2) } };
    const fullBank = Home.homeMoveFunding(full, inc, MAX_TECHNICAL_LEDGER_CENTS + 100);
    expect(fullBank).toEqual({ inWallet: 125, collectable: 25, afterCollect: 100 });
  });

  it('renders one actionable sponsor route beside the move shortfall, and never introduces a write', () => {
    const initial = s0();
    const inc = { ...freshInc(initial, 'phase2-200', undefined, INC_VERSION_V2), bankCents: 2_500,
      local: { power: 24, agility: 24, control: 24, endurance: 24, computer: 24 } } satisfies IncState;
    const cashCents = moveQuote(inc)! - 3_000;
    const state = { ...initial, athlete: { ...initial.athlete,
      economy: { ...initial.athlete.economy, cashCents },
    } };
    const goal = Home.sponsorMatchGoal(state)!;
    const act = vi.fn();
    const open = vi.fn();
    const render = (disabled: boolean) => renderToStaticMarkup(<Home.IncHomePanel clubhouse lifestyleB state={state}
      ru={false} t={(en) => en} disabled={disabled} prop={{ inc, cashCents, act }}
      sponsorMatch={{ goal, open }} />);
    const html = render(false);
    const sponsorAt = html.indexOf('data-testid="inc2-sponsor-match"');
    expect(sponsorAt).toBeGreaterThan(html.indexOf('data-testid="inc2-move-row"'));
    expect(sponsorAt).toBeLessThan(html.indexOf('data-testid="clubhouse-home-figures"'));
    expect(html).toContain('Prepare Mia &amp; Leo');
    expect(html).toContain('Short by $30 Cash · $5 still needed after collecting available income');
    expect(html).toContain('data-testid="inc2-move" disabled');
    expect(render(true)).not.toContain('data-testid="inc2-sponsor-match"');
    expect(act).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});

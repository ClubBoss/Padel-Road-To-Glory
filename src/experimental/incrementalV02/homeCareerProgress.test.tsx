import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createInitialLedger, MAX_TECHNICAL_LEDGER_CENTS } from '../../core/economy/ledger';
import { createArchiveCareer } from '../v10g/sportFirst';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, settleDeltaSportingScore, type DeltaState } from '../w19/deltaEngine';
import { matchIntent } from '../waveX2/waveX2Model';
import * as Home from './IncHomePanel';
import { freshInc, INC_VERSION_V2, moveQuote, reconcile, sponsorCentsH, audienceCentsH, type IncState } from './state';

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

  it('renders one actionable sponsor route independently of the move shortfall, and never introduces a write', () => {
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
    expect(sponsorAt).toBeGreaterThan(html.indexOf('data-testid="inc2-reputation"'));
    expect(sponsorAt).toBeLessThan(html.indexOf('data-testid="inc2-move-row"'));
    expect(html).not.toContain('data-testid="clubhouse-home-figures"');
    expect(html).toContain('Prepare Mia &amp; Leo');
    expect(html).toContain('Short by $30 Cash · $5 still needed after collecting available income');
    expect(html).toContain('data-testid="inc2-move" disabled');
    expect(render(true)).not.toContain('data-testid="inc2-sponsor-match"');
    expect(act).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});

describe('earned sponsor change on the existing Home return', () => {
  it('opens and updates a contract only on a newly earned sporting threshold, not another match', () => {
    const s = s0();
    const first = win(s,matchIntent(s));
    expect(Home.earnedSponsorStep(s)).toBeUndefined();
    expect(Home.earnedSponsorStep(first)).toEqual({kind:'first-win',rival:'Mia & Leo',before:0,after:600});
    const qualified = win(first,matchIntent(first));
    expect(Home.earnedSponsorStep(qualified)).toBeUndefined();
    const champion = win(qualified,matchIntent(qualified));
    // Physical Live settlement intentionally retains no practice payload. The actual milestone is still durable.
    expect(champion.last).toBeNull();
    expect(Home.earnedSponsorStep(champion)).toEqual({kind:'club-title',rival:matchIntent(qualified)!.rivalName,before:600,after:1200});
    const unsupported = {...champion,archive:{...champion.archive!,cases:champion.archive!.cases.filter(c => c.seq !== champion.matchSeq)}};
    expect(Home.earnedSponsorStep(unsupported)).toBeUndefined();
    expect(Home.earnedSponsorStep({...champion,matchSeq:champion.matchSeq+1})).toBeUndefined();
    const tuned = {...s,athlete:{...s.athlete,axes:{power:3,agility:24,control:25}}};
    const quick = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(tuned,false,'balanced',undefined,false,'Mia & Leo'),'balanced'),'balanced');
    expect(Home.earnedSponsorStep(quick)?.rival).toBe('Mia & Leo');
  });

  it('uses the existing contract preparation and bank controls alongside one earned step', () => {
    const s=s0();
    const state=win(s,matchIntent(s));
    const inc=freshInc(state,'phase2-200',undefined,INC_VERSION_V2);
    const goal=Home.sponsorMatchGoal(state)!;
    const act=vi.fn(),open=vi.fn();
    const render = (lifestyleB=true,disabled=false) => renderToStaticMarkup(<Home.IncHomePanel clubhouse
      lifestyleB={lifestyleB} disabled={disabled} state={state} ru={false} t={en=>en}
      prop={{inc,cashCents:state.athlete.economy.cashCents,act}} sponsorMatch={{goal,open}}/>);
    const html=render();
    expect(html).toContain('data-testid="inc2-earned-sponsor-step"');
    expect(html).toContain('First win vs Mia &amp; Leo');
    expect(html).toContain('$0 → $6/h');
    expect(html.match(/data-testid="inc2-sponsor-match"/g)).toHaveLength(1);
    expect(html.match(/data-testid="inc2-collect"/g)).toHaveLength(1);
    expect(render(false)).not.toContain('inc2-earned-sponsor-step');
    expect(render(true,true)).not.toContain('inc2-earned-sponsor-step');
    expect(act).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});

it('shows actual fan growth and sponsor contract from a first win without a move quote; preserves lawful next step after later progress',()=>{
  const before=s0();
  const start=freshInc(before,'phase2-200',undefined,INC_VERSION_V2);
  const won=win(before,matchIntent(before));
  const {delta,inc}=reconcile({delta:won,inc:start},'phase2-200',INC_VERSION_V2);
  expect(moveQuote(inc)).toBeNull();
  expect(inc.fansFrom.matches).toBeGreaterThan(0);
  expect(inc.fansFrom.content).toBe(0);
  expect(sponsorCentsH(delta)).toBe(600);
  expect(audienceCentsH(inc)).toBeGreaterThan(0);
  const act=vi.fn(),open=vi.fn(),goal=Home.sponsorMatchGoal(delta)!;
  const view=(state=delta, target=goal, blocked=false)=>renderToStaticMarkup(<Home.IncHomePanel clubhouse lifestyleB state={state}
    ru={false} t={en=>en} disabled={blocked} prop={{inc,cashCents:state.athlete.economy.cashCents,act}} sponsorMatch={{goal:target,open}}/>);
  const snapshot=JSON.stringify({delta,inc}),html=view();
  expect(html).toContain('data-testid="inc2-reputation"');
  expect(html).toContain(`${inc.fansFrom.matches} fans from sporting results`);
  expect(html).toContain('0 from clips');
  expect(html).toContain('$0 → $6/h');
  expect(html).toContain('$6 → $12/h');
  expect(html.match(/data-testid="inc2-sponsor-match"/g)).toHaveLength(1);
  expect(view(delta,{...goal,rival:'obsolete'})).not.toContain('data-testid="inc2-sponsor-match"');
  expect(view(delta,goal,true)).not.toContain('data-testid="inc2-sponsor-match"');
  expect(view(prepareDeltaMatch(delta,false,'balanced'))).not.toContain('data-testid="inc2-sponsor-match"');
  expect(view({...delta,cleared:4,wins:8})).toContain('data-testid="inc2-sponsor-cap"');
  expect(view({...delta,cleared:4,wins:8})).not.toContain('data-testid="inc2-sponsor-match"');
  expect(JSON.stringify({delta,inc})).toBe(snapshot);
  expect(act).not.toHaveBeenCalled();
  expect(open).not.toHaveBeenCalled();
});

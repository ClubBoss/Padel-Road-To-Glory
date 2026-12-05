import { Sponsorship } from '../components/Sponsorship';
import { canStartActivity } from '../../core/engine';
import { canPlayLocalFixture, needsSeasonPreparation, leagueSeason, LOCAL_FIXTURES, nextLocalFixture, type CareerMatchReceipt } from '../../core/match/localLeague';
import { RegionalCup } from '../components/RegionalCup';
import type { CupReceipt } from '../../core/match/regionalCup';
import { MatchPreparation } from '../components/MatchPreparation';
import { SeasonContracts } from '../components/SeasonContracts';
import { CareerJourney } from '../components/CareerJourney';
import { careerVenue } from '../../core/world/worldJourney';
import { competitionProgress, COMPETITION_TIERS } from '../../core/match/competitionLadder';
import { formatCashCents } from '../../core/economy/ledger';
import { type MatchPlan } from '../../core/match/rallyTrace';
import { useState } from 'react';
import { PracticeMatchView } from '../components/PracticeMatchView';
import { simulatePracticeMatch, type PracticeMatch } from '../../core/match/practiceMatch';
import { Check, Info, Shield, Users } from 'lucide-react';
import { useGameStore } from '../../application/store/gameStore';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { createCourtPracticePreviewSnapshot } from '../../core/match/contracts';
import type { AthleteState, CourtSide } from '../../core/types';
import { ArchetypeBadge } from '../components/ArchetypeBadge';
import { NpcPortrait } from '../components/NpcPortrait';
import { athleteVisualProgress } from '../../core/progression/visualProgress';
import { BottomSheet } from '../components/BottomSheet';
import { RallyCourt } from '../components/RallyCourt';
import { RacketThumbnail } from '../components/RacketThumbnail';

/**
 * Court & Doubles Formation Screen (P00 Court Preview + Partner Synergy).
 * Formation preview plus non-rewarding automatic practice sets.
 */
export function CareerScreen() {
  const state = useGameStore((s) => s.state);
  const [match, setMatch] = useState<PracticeMatch | null>(null);
  const [competitiveDecision, setCompetitiveDecision] = useState<ReturnType<typeof nextLocalFixture> | null>(null);
  const [tacticalState, setTacticalState] = useState<AthleteState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [plan, setPlan] = useState<MatchPlan>('balanced');
  const [prepOpen, setPrepOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [cupReceipt,setCupReceipt]=useState<CupReceipt|undefined>();
  const [receipt, setReceipt] = useState<CareerMatchReceipt | undefined>();
  const saving = useGameStore(s => s.careerMatchSaving);
  const cmdPlay = useGameStore(s => s.cmdPlayCareerMatch);
  const beginTactical = useGameStore(s => s.cmdBeginTacticalFixture);
  const startActivity = useGameStore(s => s.cmdStartActivity);
  const navigate = useGameStore(s => s.setActiveTab);
  const locked = useGameStore(s => s.futureSchemaLocked || s.multiTabConflict);
  const fixture = nextLocalFixture(state);
  const unavailable = fixture ? canPlayLocalFixture(state, fixture.id) : undefined;
  const recoveryChoices = [
    ...(state.readiness.energy < 25 ? [{id:'rest_bed_recovery',label:'Rest'}] : []),
    ...(state.readiness.nutrition < 20 ? [{id:'eat_pantry_bowl',label:'Eat'}] : []),
    ...(state.readiness.fatigue > 70 ? [{id:'rest_stretch_walk',label:'Stretch'}] : []),
    ...(needsSeasonPreparation(state) ? [{id:'train_wall_drills',label:'Technique'},{id:'train_strength_circuit',label:'Power'},{id:'train_park_run',label:'Footwork'}] : []),
  ].filter(a => canStartActivity(state,a.id).allowed);
  const plans = [
    { id: 'balanced', title: 'Balanced', detail: 'Mix attack, placement and retrieval.' },
    { id: 'net_pressure', title: 'Net pressure', detail: 'More volleys and overheads; tests power and coverage.' },
    { id: 'patient_defense', title: 'Patient defense', detail: 'More lobs and glass recovery; tests agility and control.' },
  ] as const;
  const season = leagueSeason(state);
  const competition = competitionProgress(state);
  const wins = state.league.totalWins;
  const cmdSetPreferredSide = useGameStore((s) => s.cmdSetPreferredSide);
  const cmdSelectPartner = useGameStore((s) => s.cmdSelectPartner);

  const preview = createCourtPracticePreviewSnapshot(state);
  const partners = Object.values(PARTNERS_CATALOG);

  const kitStage = athleteVisualProgress(state).kitStage;
  if (match) return <PracticeMatchView match={match} kitStage={kitStage} reducedMotion={state.settings.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches} receipt={receipt} cupReceipt={cupReceipt} fixturePreview={competitiveDecision?.name}
    athleteAxes={state.axes}
    rivalAxes={competitiveDecision?.axes ?? fixture?.axes}
    onTactic={competitiveDecision ? async choice => {
      const settled = await cmdPlay(competitiveDecision.id, competitiveDecision.ordinal, match.plan, { tactic: choice, preview: match });
      setCompetitiveDecision(null);
      if (!settled) { setMatch(null); return false; }
      setReceipt(settled);
      setMatch(settled.match);
      return true;
    } : tacticalState ? choice => {
      setMatch(simulatePracticeMatch(tacticalState, match.seed, undefined, match.plan, choice));
      setTacticalState(null);
      return true;
    } : undefined}
    onClose={() => { setMatch(null); setCompetitiveDecision(null); setTacticalState(null); setReceipt(undefined); setCupReceipt(undefined); }} />;

  return (
    <div className="flex flex-col flex-1 pb-4">
      <figure className="padel-chrome border-b bg-[#142027]">
        <div className="mx-auto max-w-[340px]">
          <RallyCourt formation tier={competition.tier.id} kitStage={kitStage} playerSide={preview.playerSide}
            leftName={preview.playerSide === 'left' ? preview.playerName : preview.partnerName}
            rightName={preview.playerSide === 'right' ? preview.playerName : preview.partnerName}
            rivalNames={['Rival A', 'Rival B']} />
        </div>
        <figcaption className="px-3 py-2 text-xs text-[var(--padel-muted)] text-center bg-[#121B22]">
          {careerVenue(competition.tier.id)} · {preview.sideFit === 'natural' ? 'Natural split' : 'Adjusted split'} · Chemistry {preview.chemistry}/100
        </figcaption>
      </figure>

      <div className="px-3 pt-3 flex flex-col gap-3">
        <section className="rounded-2xl bg-[#1C302B] border border-[#62BF94]/30 p-3 flex flex-col gap-2" data-testid="local-league">
          <div className="flex items-center justify-between"><h2 className="text-sm font-bold text-[#F5EFE6]">{competition.tier.name} - Season {season}</h2><span className="text-xs text-[#62BF94]" data-testid="league-rating">Rating {state.league.rating}</span></div>
          <div className="grid grid-cols-3 gap-1" data-testid="competition-ladder">{COMPETITION_TIERS.map(t => <div key={t.id} className={'rounded-lg px-1.5 py-2 text-center text-[10px] ' + (t.id === competition.tier.id ? 'bg-[#E8A449] text-[#14131A] font-bold' : 'bg-[#141826] text-[#B5ABA0]')}>{t.name}</div>)}</div>
          <details className="text-xs"><summary className="min-h-[44px] flex items-center cursor-pointer text-[#E8A449] font-semibold">Promotion progress</summary><CareerJourney state={state}/></details>
          <p className="text-xs text-[#D4C9BC]">{state.league.totalPlayed % 3}/3 fixtures this season · {wins}/{state.league.totalPlayed} career wins</p>
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#141826] px-2.5 py-2">
            <div className="min-w-0"><p className="text-xs font-bold text-[#F5EFE6]">{preview.partnerName} · {preview.racketName}</p><p className="text-[11px] text-[#B5ABA0]">{plans.find(p => p.id === plan)?.title} · {preview.readinessStatus}</p></div>
            <button type="button" data-testid="toggle-court-prep" aria-haspopup="dialog" onClick={() => setPrepOpen(true)} className="min-h-[44px] px-3 rounded-lg bg-[#29243C] text-xs font-bold shrink-0">Change setup</button>
          </div>
          <>
            <div className="text-sm font-semibold">{fixture.name} vs {fixture.rival}</div>
            <p className="text-xs text-[#D4C9BC]">Free entry · win {formatCashCents(fixture.prizeCents)} · either result earns career XP. Energy -18, fuel -12.</p>
            <button type="button" data-testid="start-career-fixture" disabled={saving || locked || Boolean(unavailable)}
              className="min-h-[44px] rounded-xl bg-[#62BF94] text-[#14131A] text-sm font-bold disabled:opacity-50"
              onClick={async () => { const r = await cmdPlay(fixture.id, fixture.ordinal, plan); if (r) { setReceipt(r); setMatch(r.match); } }}>
              {saving ? 'Saving match...' : state.tacticalFixture ? 'Finish automatically' : 'Play league fixture'}
            </button>
            <button type="button" data-testid="start-tactical-fixture" disabled={saving || locked || Boolean(unavailable)}
              className="min-h-[44px] rounded-xl padel-control text-xs font-bold disabled:opacity-50"
              onClick={async () => {
                const draft = await beginTactical(plan);
                if (!draft) return;
                setReceipt(undefined);
                setCompetitiveDecision(fixture);
                setMatch(draft.choices[draft.plan]);
              }}>{state.tacticalFixture ? 'Resume changeover fixture' : 'Play with a changeover decision'}</button>
            {unavailable && <div className="rounded-lg bg-[#141826] p-2" data-testid="match-recovery"><p className="text-xs text-[#E8A449]">{unavailable}</p>{!state.activeActivity && !locked && recoveryChoices.length > 0 && <div className="flex flex-wrap gap-1 mt-2">{recoveryChoices.map(a=><button key={a.id} type="button" onClick={()=>{startActivity(a.id);navigate('home');}} className="min-h-[44px] rounded-lg bg-[#29243C] px-3 text-xs font-bold">{a.label}</button>)}</div>}</div>}
          </>
          <MatchPreparation urgent={Boolean(unavailable)}/>
          {state.league.results.length > 0 && <button type="button" aria-expanded={historyOpen} data-testid="toggle-match-history" onClick={() => setHistoryOpen(v => !v)} className="min-h-[44px] rounded-lg bg-[#141826] text-xs font-semibold">{historyOpen ? 'Hide replays' : 'Match history (' + state.league.results.length + ')'}</button>}
          {historyOpen && [...state.league.results].reverse().map(r => <button type="button" key={r.ordinal} data-testid={'replay-' + r.fixtureId + (r.ordinal >= 3 ? '-' + r.ordinal : '')}
            className="min-h-[44px] rounded-lg px-2 bg-[#141826] text-left text-xs"
            onClick={() => { setReceipt(r); setMatch(r.match); }}>
            S{Math.floor(r.ordinal / 3) + 1} · {r.competitionName ?? LOCAL_FIXTURES.find(f => f.id === r.fixtureId)?.name}: {r.match.finalScore.gamesPlayer}-{r.match.finalScore.gamesOpponent} · Replay
          </button>)}
        </section>
        <SeasonContracts />
        <Sponsorship />
        <RegionalCup plan={plan} onReplay={r=>{setReceipt(undefined);setCupReceipt(r);setMatch(r.match);}} />
        {/* Free practice entry; career settlement is intentionally separate. */}
        <section
          data-testid="p00-court-preview-notice"
          className="rounded-xl bg-[#1A2030] border border-[#7AB8EC]/35 p-3 flex items-start gap-2.5"
        >
          <Info className="w-4 h-4 text-[#7AB8EC] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#F5EFE6]">
              Doubles practice
            </div>
            <p className="text-[11px] text-[#C6BCB0] leading-snug mt-0.5">
              Play a short automatic doubles set with your current athlete, racket and partner. Practice is free and does not record career results.
            </p>
            <button type="button" data-testid="start-practice-match" className="mt-2 min-h-[44px] rounded-xl bg-[#E8A449] text-[#14131A] px-4 py-2 text-xs font-bold"
              onClick={() => { setReceipt(undefined); setMatch(simulatePracticeMatch(state, String(state.createdAtMs) + ':practice:' + attempt, undefined, plan)); setAttempt(n => n + 1); }}>
              Play practice set
            </button>
            <button type="button" data-testid="start-tactical-practice"
              className="mt-2 min-h-[44px] rounded-xl padel-control px-3 text-xs font-bold"
              onClick={() => {
                setReceipt(undefined);
                setTacticalState(state);
                setMatch(simulatePracticeMatch(state, String(state.createdAtMs) + ':tactical-practice:' + attempt, undefined, plan));
                setAttempt(n => n + 1);
              }}>Tactical practice</button>
          </div>
        </section>

        <BottomSheet open={prepOpen} title="Match setup" onClose={() => setPrepOpen(false)}>
        <div data-testid="court-preparation" className="flex flex-col gap-3">
        <section className="rounded-xl bg-[#1C1929] border border-[#FFE8C8]/12 p-3" data-testid="match-plan">
          <h2 className="text-sm font-bold text-[#F5EFE6]">Game plan</h2>
          <p className="text-xs text-[#B5ABA0] mb-2">Choose how both practice and league matches are played. No guaranteed counter.</p>
          {fixture && <p className="text-xs text-[#E8A449] mb-2">Next rivals: PWR {fixture.axes.power} / AGI {fixture.axes.agility} / CTL {fixture.axes.control}</p>}
          <div className="grid grid-cols-1 gap-1.5" role="radiogroup" aria-label="Match plan">
            {plans.map(p => <button type="button" role="radio" aria-checked={plan === p.id} key={p.id}
              className={'rounded-lg border p-2 text-left min-h-[44px] ' + (plan === p.id ? 'border-[#E8A449] bg-[#29243C]' : 'border-[#FFE8C8]/10 bg-[#13111B]')}
              onClick={() => setPlan(p.id)}><span className="text-xs font-bold block">{p.title}</span><span className="text-[11px] text-[#B5ABA0]">{p.detail}</span></button>)}
          </div>
        </section>
        {/* Court Side Selector + Active Pair Summary */}
        <section className="rounded-2xl bg-[#1C1929] border border-[#FFE8C8]/12 p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
                Your Court Side
              </h2>
            </div>
            <span
              className={`text-[11px] font-semibold ${
                preview.sideFit === 'natural' ? 'text-[#62BF94]' : 'text-[#E8A449]'
              }`}
            >
              {preview.sideFit === 'natural' ? 'Natural Pair Split' : 'Adjusted Pair Split'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Preferred court side">
            {(
              [
                ['left', 'Left · Revés', 'Overhead finish & net pressure'],
                ['right', 'Right · Drive', 'Defense, lobs & point control'],
              ] as [CourtSide, string, string][]
            ).map(([side, label, sub]) => {
              const active = state.preferredSide === side;
              return (
                <button
                  key={side}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => cmdSetPreferredSide(side)}
                  className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-[#262138] border-[#E8A449] text-[#F5EFE6]'
                      : 'bg-[#13111B] border-[#FFE8C8]/10 text-[#B5ABA0] hover:text-[#F5EFE6]'
                  }`}
                >
                  <div className="text-xs font-bold">{label}</div>
                  <div className="text-[11px] text-[#9A9086] leading-tight mt-0.5">{sub}</div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#13111B] px-3 py-2.5 flex items-center gap-2.5">
            <RacketThumbnail style={preview.racketStyle} size={38} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#F5EFE6] truncate">
                {preview.racketName}
              </div>
              <p className="text-[11px] text-[#B5ABA0] leading-snug mt-0.5">
                {preview.synergySummary}
              </p>
            </div>
          </div>
        </section>

        {/* 3 Candidate Doubles Partners */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#E8A449]" aria-hidden="true" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#F5EFE6]">
                Doubles Partners (3 Candidates)
              </h2>
            </div>
            <span className="text-[11px] text-[#9A9086]">Tap to pair</span>
          </div>

          {partners.map((partner) => {
            const isSelected = state.selectedPartnerId === partner.id;
            const chem = state.partnerChemistry[partner.id] ?? partner.baseChemistry;
            const naturalMatch = partner.preferredSide !== state.preferredSide;

            return (
              <div
                key={partner.id}
                data-testid={`partner-card-${partner.id}`}
                className={`rounded-2xl p-3 border flex flex-col gap-2 transition-colors ${
                  isSelected
                    ? 'bg-[#221E33] border-[#E8A449]/60'
                    : 'bg-[#181524] border-[#FFE8C8]/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <NpcPortrait portraitKey={partner.portraitKey} alt={partner.name} size={46} />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F5EFE6] truncate">
                        {partner.name}{' '}
                        <span className="text-xs font-normal text-[#B5ABA0]">
                          &ldquo;{partner.nickname}&rdquo;
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                        <ArchetypeBadge archetype={partner.archetype} compact />
                        <span className="text-[11px] text-[#B5ABA0]">
                          Prefers {partner.preferredSide === 'left' ? 'Left (Revés)' : 'Right (Drive)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#62BF94] shrink-0 pt-1">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Paired</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => cmdSelectPartner(partner.id)}
                      className="min-h-[40px] px-3 rounded-xl bg-[#29243C] hover:bg-[#E8A449] hover:text-[#14131A] text-xs font-bold text-[#F5EFE6] shrink-0 transition-colors"
                    >
                      Pair Up
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono-nums bg-[#12101A] rounded-lg px-2.5 py-1.5">
                  <span className="text-[#D4C9BC]">
                    PWR {partner.axes.power} · AGI {partner.axes.agility} · CTL {partner.axes.control}
                  </span>
                  <span className={naturalMatch ? 'text-[#62BF94]' : 'text-[#E8A449]'}>
                    Chem {chem}/100
                  </span>
                </div>

                <p className="text-xs text-[#C6BCB0] leading-snug">{partner.bio}</p>
                <div className="text-[11px] text-[#9A9086] leading-snug">
                  <span className="text-[#62BF94] font-semibold">Strengths:</span>{' '}
                  {partner.strengths.join(', ')} ·{' '}
                  <span className="text-[#E37A74] font-semibold">Watch:</span>{' '}
                  {partner.weaknesses[0]}
                </div>
              </div>
            );
          })}
        </section>
        </div>
        </BottomSheet>
      </div>
    </div>
  );
}

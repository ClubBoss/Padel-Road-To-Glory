import type { MatchPlan } from '../../core/match/rallyTrace';
import { advancePlaybackPoint, highlightPoints, nextPlaybackPoint } from '../../core/match/highlights';
import { Info } from 'lucide-react';
import { RallyCourt } from './RallyCourt';
import { soundFx } from '../../adapters/audio/soundFx';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cupName,cupRoundName,cupRoundCount,type CupReceipt } from '../../core/match/regionalCup';
import type { CareerMatchReceipt } from '../../core/match/localLeague';
import { formatCashCents } from '../../core/economy/ledger';
import { initialPracticeScore, type PracticeMatch } from '../../core/match/practiceMatch';

const buttonStyle = 'min-h-[44px] rounded-xl px-3 py-2 text-xs font-bold padel-control';

export function PracticeMatchView({ match, kitStage, reducedMotion, onClose, receipt, cupReceipt, onTactic, fixturePreview }: {
  match: PracticeMatch; kitStage: number; reducedMotion: boolean; onClose: () => void; receipt?: CareerMatchReceipt; cupReceipt?:CupReceipt; fixturePreview?: string; onTactic?: (plan: MatchPlan) => boolean | Promise<boolean>;
}) {
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [step, setStep] = useState(0);
  const [speed, setSpeed] = useState(2);
  const [highlightMode, setHighlightMode] = useState(false);
  const [holding, setHolding] = useState(false);
  const [savingTactic, setSavingTactic] = useState(false);
  const highlights = highlightMode ? highlightPoints(match.events) : null;
  const done = shown >= match.events.length;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const jumpedToResult = useRef(false);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    titleRef.current?.focus({ preventScroll: true });
  }, []);
  useLayoutEffect(() => {
    if (!done || !jumpedToResult.current) return;
    jumpedToResult.current = false;
    resultRef.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    resultRef.current?.focus({ preventScroll: true });
  }, [done]);
  const tacticalPoint = onTactic ? match.events.findIndex(e => e.scoreAfter.gamesPlayer + e.scoreAfter.gamesOpponent === 2) + 1 : 0;
  const awaitingTactic = Boolean(tacticalPoint && shown === tacticalPoint && !done);
  const upcoming = match.events[shown];
  const stroke = upcoming?.rally?.strokes[step];
  const activeStroke = !done && !awaitingTactic && !holding && (playing || step > 0) ? stroke : undefined;
  useEffect(() => {
    if (!playing || done || awaitingTactic) return;
    const length = upcoming?.rally?.strokes.length ?? 0;
    const timer = window.setTimeout(() => {
      if (holding) { setHolding(false); setShown(n => nextPlaybackPoint(n, match.events.length, highlightMode ? highlightPoints(match.events) : null)); }
      else if (step + 1 < length) setStep(n => n + 1);
      else { setStep(0); setShown(n => Math.min(n + 1, match.events.length)); setHolding(true); }
    }, holding ? 750 / speed : length ? 520 / speed : 700 / speed);
    return () => window.clearTimeout(timer);
  }, [playing, done, shown, step, speed, upcoming, match.events, holding, highlightMode, awaitingTactic]);
  const event = match.events[shown - 1];
  const playedCue = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!playing || speed === 4 || document.hidden) return;
    const cue = holding && event ? 'point:' + shown : activeStroke ? 'stroke:' + shown + ':' + step : undefined;
    if (!cue || cue === playedCue.current) return;
    const timer = window.setTimeout(() => {
      if (document.hidden) return;
      playedCue.current = cue;
      soundFx.playTone(holding ? 'point' : 'racket');
    }, holding ? 0 : 106 / speed);
    return () => window.clearTimeout(timer);
  }, [activeStroke, event, holding, playing, shown, speed, step]);
  const chooseTactic = async (choice: MatchPlan, jump = false) => {
    if (savingTactic) return;
    if (onTactic) {
      setSavingTactic(true);
      try {
        if (!await onTactic(choice)) return;
      } finally {
        setSavingTactic(false);
      }
    }
    if (jump) {
      jumpedToResult.current = true;
      setPlaying(false);
      setHolding(false);
      setStep(0);
      setShown(match.events.length);
    }
  };
  const restart = (keyPoints: boolean) => {
    playedCue.current = undefined;
    setHighlightMode(keyPoints);
    setShown(0);
    setStep(0);
    setHolding(false);
    setPlaying(!reducedMotion);
    if (done) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      titleRef.current?.focus({ preventScroll: true });
    }
  };
  const score = event?.scoreAfter ?? initialPracticeScore();
  const results = match.events.slice(0, shown);
  const won = results.filter(e => e.winningPair === 'player_pair').length;
  const losses = results.filter(e => e.winningPair === 'opponent_pair');
  const errors = losses.filter(e => e.shotType === 'unforced_error').length;
  const leftName = match.playerSide === 'left' ? match.playerName : match.partnerName;
  const rightName = match.playerSide === 'right' ? match.playerName : match.partnerName;
  const rivalPair = match.opponentName.split(' & ');
  const rivalNames = rivalPair.length === 2 ? rivalPair : ['Rival A', 'Rival B'];
  const lostByShot = Object.entries(losses.reduce<Record<string, number>>((counts, e) => {
    counts[e.shotType] = (counts[e.shotType] ?? 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]);
  const leadingLoss = lostByShot[0];
  const winners = results.filter(e => e.winningPair === 'player_pair' && e.shotType !== 'unforced_error');
  const longRallies = results.filter(e => e.rallyLength >= 6);
  const longWon = longRallies.filter(e => e.winningPair === 'player_pair').length;
  const perkCount = results.filter(e => e.perkActivation).length;
  const skillXp = receipt?.skillXp ?? cupReceipt?.skillXp;
  const teamCovers = results.filter(e => e.coordination && e.coordination.kind !== 'side_gap').length;
  const teamGaps = results.filter(e => e.coordination?.kind === 'side_gap').length;
  const ownReturns=results.filter(e=>e.returnSetup?.receivingPair==='player_pair');
  const deepReturns=ownReturns.filter(e=>e.returnSetup?.quality==='deep').length;
  const opening=activeStroke&&step===1?upcoming?.returnSetup:undefined;
  const reply=activeStroke&&step===2?upcoming?.returnSetup?.transition:undefined;
  const practiceHints: Record<string, string> = {
    unforced_error: 'Try control drills or arrive fresher to reduce errors.',
    smash: 'Experiment with power training or a partner who covers overheads.',
    vibora: 'Experiment with overhead skills or a complementary partner.',
    glass_return: 'Experiment with agility and footwork training.',
    lob: 'Try tactical IQ training or a control-focused partner.',
    bandeja: 'Try technical training or a control-focused racket.',
    chiquita: 'Try tactical IQ and a partner who controls the net.',
    serve: 'Try court technique training.',
    volley: 'Try court technique or a more stable net partner.',
  };
  return (
    <section className="flex flex-col gap-3 px-3 py-3 text-[#F5EFE6]" data-testid="practice-match">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 ref={titleRef} tabIndex={-1} className="text-base font-bold">{cupReceipt ? cupName(cupReceipt.tier)+' - '+cupRoundName(cupReceipt.tier,cupReceipt.round) : receipt ? (receipt.competitionName ?? 'Local league') : (fixturePreview ?? 'Club practice')}</h2>
          {match.plan && <p className="text-xs text-[var(--padel-muted)]">Plan: {match.plan.replaceAll('_', ' ')}{!onTactic && match.tacticalShift && ' · Then ' + match.tacticalShift.replaceAll('_', ' ')}</p>}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <details className="match-rules">
            <summary aria-label="Match rules" title="Match rules" className="padel-control">
              <Info size={17} aria-hidden="true"/>
            </summary>
            <p>Short set to 4, golden point, tiebreak at 4-4. Key points skips playback of ordinary points and counts them in the score. {fixturePreview && onTactic ? 'The fixture is saved. Your result is recorded after the decision.' : receipt || cupReceipt ? 'Result saved before playback.' : 'No career rewards.'}</p>
          </details>
          <button type="button" onClick={onClose} className={buttonStyle}>Formation</button>
        </div>
      </div>
      <div className="match-scoreboard">
        <div className="match-score match-score-home"><div className="text-xs">Your pair</div>
          <div className="text-2xl font-bold font-mono-nums">{score.gamesPlayer} <span className="text-base">{score.pointDisplayPlayer}</span></div></div>
        <div className="match-score match-score-away"><div className="text-xs">{match.opponentName}</div>
          <div className="text-2xl font-bold font-mono-nums">{score.gamesOpponent} <span className="text-base">{score.pointDisplayOpponent}</span></div></div>
      </div>
      {awaitingTactic && <div className="padel-panel border rounded-xl p-3" data-testid="tactical-changeover">
        <h3 className="font-bold">Choose the next plan</h3>
        <p className="text-xs text-[var(--padel-muted)]">The first two games are recorded. Your call changes the chances in the rest of the set.</p>
        <div className="flex flex-wrap gap-1 mt-2">
          <button type="button" className={buttonStyle} disabled={savingTactic} onClick={() => void chooseTactic('balanced')}>Balanced · mixed shots</button>
          <button type="button" className={buttonStyle} disabled={savingTactic} onClick={() => void chooseTactic('net_pressure')}>Press the net · power</button>
          <button type="button" className={buttonStyle} disabled={savingTactic} onClick={() => void chooseTactic('patient_defense')}>Defend deep · retrieval</button>
        </div>
      </div>}
      <div className="rounded-2xl overflow-hidden border border-[#7AB8EC]/25 bg-[#141826]">
        <RallyCourt stroke={activeStroke} nextStroke={upcoming?.rally?.strokes[step + 1]} point={shown} step={step} moving={playing} speed={speed} reducedMotion={reducedMotion}
          tier={cupReceipt ? cupReceipt.tier === 'elite' ? 'champion' : 'regional' : receipt?.competitionTier}
          kitStage={kitStage} playerSide={match.playerSide} leftName={leftName} rightName={rightName} rivalNames={rivalNames} result={event}/>
        <div className="p-3 min-h-[82px]" aria-live={playing ? 'off' : 'polite'}>
          <div className="text-xs text-[#B5ABA0]">Point {shown}/{match.events.length} {score.isTieBreak ? ' - Tiebreak' : ''}{activeStroke ? ' | Shot ' + (step + 1) + '/' + upcoming?.rally?.strokes.length : ''}</div>
          <div className="mt-1 h-1.5 rounded-full bg-[#344942]" role="progressbar" aria-label="Match playback" aria-valuemin={0} aria-valuemax={match.events.length} aria-valuenow={shown}><div className="h-full rounded-full bg-[#62BF94]" style={{width:(100*shown/Math.max(1,match.events.length))+'%'}}/></div>
          <p className="font-semibold text-sm mt-1">{activeStroke ? (activeStroke.pair === 'player_pair' ? 'Your pair' : 'Rivals') + ': ' + activeStroke.shot.replaceAll('_', ' ') : event?.commentary ?? 'Ready to serve.'}</p>
          {opening&&<p data-testid="return-setup-live" className="text-xs text-[#C6BCB0]">{opening.quality==='deep'?'Deep return: receiving pair has more room.':'Short return: serving pair has an opening.'}</p>}
          {reply&&<p data-testid="opening-response-live" className="text-xs text-[#C6BCB0]">{reply.response==='lob'?'A defensive lob resets the exchange.':'The serving pair steps in for a volley.'}</p>}
          {!activeStroke && event?.coordination && <p className="text-xs text-[#62BF94]">{event.coordination.summary}</p>}
          {!activeStroke && event?.perkActivation && <p className="text-xs text-[#E8A449]">{event.perkActivation.perkId.replace('perk_', '').replaceAll('_', ' ')}: chance boosted{event.perkActivation.synergyId==='recovery_reset'?' + Recovery & Reset':''}</p>}
        </div>
      </div>
      {!done && <div className="flex flex-wrap gap-1.5" role="group" aria-label="Playback controls">
        <button type="button" disabled={awaitingTactic} className={buttonStyle} onClick={() => setPlaying(v => !v)}>{playing ? 'Pause' : 'Play'}</button>
        <button type="button" disabled={awaitingTactic} className={buttonStyle} onClick={() => { setPlaying(false); setHolding(false); setStep(0); setShown(n => advancePlaybackPoint(n, match.events.length, highlights)); }}>{highlightMode ? 'Next highlight' : 'Next point'}</button>
        <select aria-label="Playback speed" className={buttonStyle + ' min-w-[60px]'} value={speed}
          onChange={event => setSpeed(Number(event.currentTarget.value))}>
          <option value={1}>1x</option>
          <option value={2}>2x</option>
          <option value={4}>4x</option>
        </select>
        <button type="button" className={buttonStyle} disabled={savingTactic} onClick={() => void chooseTactic(match.plan ?? 'balanced', true)}>See result</button>
      </div>}
      {(!onTactic || done) && <div className="flex items-center gap-1" role="group" aria-label="Playback mode"><button type="button" aria-pressed={!highlightMode} onClick={() => restart(false)} className={buttonStyle + (!highlightMode ? ' border-[#E8A449]' : '')}>Full set</button><button type="button" aria-pressed={highlightMode} onClick={() => restart(true)} className={buttonStyle + (highlightMode ? ' border-[#E8A449]' : '')}>Key points</button><span className="text-xs text-[#B5ABA0] ml-auto">{highlightMode ? (highlights?.length ?? 0) + ' highlights' : 'Every point'}</span></div>}
      {done ? <div className="rounded-xl bg-[#1C1929] p-3">
        <h3 ref={resultRef} tabIndex={-1} className="font-bold text-lg">{match.winner === 'player_pair' ? 'Set won!' : 'Set lost'}</h3>
        <p className="text-sm">Points won: {won}/{shown}. Your unforced errors: {errors}.</p>
        <div className="grid grid-cols-3 gap-1 mt-2 text-center text-xs" data-testid="match-insights"><div className="rounded-lg bg-[#13111B] p-2"><strong className="block text-lg">{winners.length}</strong>Winners</div><div className="rounded-lg bg-[#13111B] p-2"><strong className="block text-lg">{longWon}/{longRallies.length}</strong>Long rallies</div><div className="rounded-lg bg-[#13111B] p-2"><strong className="block text-lg">{perkCount}</strong>Perks</div></div>
        <p className="text-xs text-[#B5ABA0] mt-2">Team coverage boosts: {teamCovers}. Side gaps: {teamGaps}.</p>
        {ownReturns.length>0&&<details data-testid="return-setup-review" className="mt-2 rounded-lg padel-inset border px-2.5">
          <summary className="min-h-[44px] cursor-pointer flex items-center text-xs font-bold text-[#E8A449]">Deep returns: {deepReturns}/{ownReturns.length}</summary>
          <p className="text-xs text-[#C6BCB0] pb-2">Deep returns can draw a defensive lob; short returns invite a volley. The opening affects the following point situation. Improve Control, Agility, recovery or your partner fit. This is the opening exchange model, not a full stroke simulator.</p>
        </details>}
        {leadingLoss && <div className="mt-3 rounded-lg bg-[#13111B] p-2.5"><div className="text-xs font-semibold text-[#E8A449]">Most frequent lost-point outcome: {leadingLoss[0].replaceAll('_', ' ')} ({leadingLoss[1]})</div><p className="text-xs mt-1">{practiceHints[leadingLoss[0]]}</p></div>}
        <p className="text-xs text-[#B5ABA0] mt-2">Compare another partner, train, or recover before trying again. These are experiments, not guaranteed fixes. {receipt || cupReceipt ? 'Replay never grants rewards again.' : 'No cash, XP or rating.'}</p>
        {cupReceipt && <p data-testid="cup-receipt" className="mt-2 text-sm font-bold text-[#62BF94]">{formatCashCents(cupReceipt.cashCents)} · +{cupReceipt.xp} XP · {cupReceipt.match.winner==='opponent_pair'?'Eliminated':cupReceipt.round===cupRoundCount(cupReceipt.tier)-1?'Cup champion':'Next round qualified'}</p>}
        {skillXp && Object.keys(skillXp).length>0 && <div data-testid="match-skill-experience" className="mt-3 rounded-lg bg-[#13111B] p-2.5">
          <h4 className="text-xs font-bold text-[#E8A449]">Experience from play</h4>
          <div className="mt-1 flex flex-wrap gap-1.5">{Object.entries(skillXp).map(([id,xp])=><span key={id} className="rounded-md padel-inset border px-2 py-1 text-xs text-[#F5EFE6]">{id.replaceAll('_',' ')} +{xp} XP</span>)}</div>
          <p className="text-xs text-[#B5ABA0] mt-1">Earned from evaluated point contexts and team coverage. Already saved; replay does not award it again.</p>
        </div>}
        {receipt?.contractReward && <p data-testid="contract-receipt" className="text-xs text-[#E8A449] mt-2">Season contract: {receipt.contractReward.cashCents ? formatCashCents(receipt.contractReward.cashCents) + ' earned' : 'Target not met. No penalty.'}</p>}
        {receipt && <p data-testid="career-receipt" className="mt-2 text-sm font-bold text-[#62BF94]">{formatCashCents(receipt.cashCents)} · +{receipt.xp} XP · Rating {receipt.ratingDelta > 0 ? '+' : ''}{receipt.ratingDelta}</p>}
      </div> : null}
      {done && <button type="button" className={buttonStyle + ' self-start'} onClick={() => restart(highlightMode)}>Replay same set</button>}
    </section>
  );
}

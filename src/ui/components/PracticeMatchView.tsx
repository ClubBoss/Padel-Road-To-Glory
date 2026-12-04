import { useEffect, useState } from 'react';
import type { CareerMatchReceipt } from '../../core/match/localLeague';
import { formatCashCents } from '../../core/economy/ledger';
import { initialPracticeScore, type PracticeMatch } from '../../core/match/practiceMatch';

const buttonStyle = 'min-h-[44px] rounded-xl px-3 py-2 text-xs font-bold bg-[#29243C] text-[#F5EFE6] border border-[#FFE8C8]/20';

export function PracticeMatchView({ match, reducedMotion, onClose, receipt }: {
  match: PracticeMatch; reducedMotion: boolean; onClose: () => void; receipt?: CareerMatchReceipt;
}) {
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(!reducedMotion);
  const done = shown >= match.events.length;
  useEffect(() => {
    if (!playing || done) return;
    const timer = window.setTimeout(() => setShown(n => Math.min(n + 1, match.events.length)), 700);
    return () => window.clearTimeout(timer);
  }, [playing, done, shown, match.events.length]);
  const event = match.events[shown - 1];
  const score = event?.scoreAfter ?? initialPracticeScore();
  const playerWon = event?.winningPair === 'player_pair';
  const results = match.events.slice(0, shown);
  const won = results.filter(e => e.winningPair === 'player_pair').length;
  const losses = results.filter(e => e.winningPair === 'opponent_pair');
  const errors = losses.filter(e => e.shotType === 'unforced_error').length;
  const leftName = match.playerSide === 'left' ? match.playerName : match.partnerName;
  const rightName = match.playerSide === 'right' ? match.playerName : match.partnerName;
  const lostByShot = Object.entries(losses.reduce<Record<string, number>>((counts, e) => {
    counts[e.shotType] = (counts[e.shotType] ?? 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]);
  const leadingLoss = lostByShot[0];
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
        <div><h2 className="text-base font-bold">{receipt ? 'Local league' : 'Club practice'}</h2>
          <p className="text-xs text-[#B5ABA0]">Short set to 4, golden point, tiebreak at 4-4. {receipt ? 'Result saved before playback.' : 'No career rewards.'}</p></div>
        <button type="button" onClick={onClose} className={buttonStyle}>Formation</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-[#1C302B] p-2"><div className="text-xs">Your pair</div>
          <div className="text-3xl font-bold">{score.gamesPlayer} <span className="text-base">{score.pointDisplayPlayer}</span></div></div>
        <div className="rounded-xl bg-[#36222B] p-2"><div className="text-xs">{match.opponentName}</div>
          <div className="text-3xl font-bold">{score.gamesOpponent} <span className="text-base">{score.pointDisplayOpponent}</span></div></div>
      </div>
      <div className="rounded-2xl overflow-hidden border border-[#7AB8EC]/25 bg-[#141826]">
        <svg viewBox="0 0 300 330" className="w-full block max-h-[340px]" role="img" aria-label="Doubles court point outcome illustration">
          <rect x="18" y="12" width="264" height="306" rx="12" fill="#28384A"/>
          <rect x="34" y="26" width="232" height="278" fill="#286797" stroke="#9AD4EC" strokeWidth="4"/>
          <path d="M34 92H266M34 238H266M150 92V238" stroke="#DCEAF4" strokeWidth="2" fill="none"/>
          <path d="M28 165H272" stroke="#101C2C" strokeWidth="8"/><path d="M28 162H272" stroke="#E4ECEE" strokeWidth="3"/>
          {[{x:98,y:68,name:'Rival A',color:'#E37A74'},{x:202,y:68,name:'Rival B',color:'#E37A74'},
            {x:98,y:261,name:leftName,color:'#62BF94'},{x:202,y:261,name:rightName,color:'#62BF94'}].map(a => (
            <g key={a.name + a.x} transform={'translate(' + a.x + ' ' + a.y + ')'}>
              <ellipse cy="13" rx="17" ry="5" fill="#122333" opacity=".6"/>
              <rect x="-9" y="-4" width="18" height="20" rx="3" fill={a.color} stroke="#142231" strokeWidth="2"/>
              <circle cy="-10" r="7" fill="#F2C59F" stroke="#142231" strokeWidth="2"/>
              <ellipse cx="14" cy="2" rx="5" ry="8" fill="#E8A449" stroke="#142231"/>
              <text y="29" fill="#FFFFFF" fontSize="9" textAnchor="middle">{a.name.slice(0, 16)}</text>
            </g>))}
          {event && <g><rect x="104" y={playerWon ? 199 : 112} width="92" height="28" rx="12" fill={playerWon ? '#245B46' : '#773F4B'}/>
            <text x="150" y={playerWon ? 217 : 130} textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="bold">+1 POINT</text></g>}
        </svg>
        <div className="p-3 min-h-[82px]" aria-live={playing ? 'off' : 'polite'}>
          <div className="text-xs text-[#B5ABA0]">Point {shown}/{match.events.length} {score.isTieBreak ? ' - Tiebreak' : ''}</div>
          <p className="font-semibold text-sm mt-1">{event?.commentary ?? 'Ready to serve.'}</p>
          {event?.perkActivation && <p className="text-xs text-[#E8A449]">{event.perkActivation.perkId.replace('perk_', '').replaceAll('_', ' ')}: chance boosted</p>}
        </div>
      </div>
      {done ? <div className="rounded-xl bg-[#1C1929] p-3">
        <h3 className="font-bold text-lg">{match.winner === 'player_pair' ? 'Set won!' : 'Set lost'}</h3>
        <p className="text-sm">Points won: {won}/{shown}. Your unforced errors: {errors}.</p>
        {leadingLoss && <div className="mt-3 rounded-lg bg-[#13111B] p-2.5"><div className="text-xs font-semibold text-[#E8A449]">Most frequent lost-point outcome: {leadingLoss[0].replaceAll('_', ' ')} ({leadingLoss[1]})</div><p className="text-xs mt-1">{practiceHints[leadingLoss[0]]}</p></div>}
        <p className="text-xs text-[#B5ABA0] mt-2">Compare another partner, train, or recover before trying again. These are experiments, not guaranteed fixes. {receipt ? 'Replay never grants rewards again.' : 'No cash, XP or rating.'}</p>
        {receipt && <p data-testid="career-receipt" className="mt-2 text-sm font-bold text-[#62BF94]">{formatCashCents(receipt.cashCents)} · +{receipt.xp} XP · Rating {receipt.ratingDelta > 0 ? '+' : ''}{receipt.ratingDelta}</p>}
      </div> : null}
      <div className="flex flex-wrap gap-2">
        {done ? <button type="button" className={buttonStyle} onClick={() => { setShown(0); setPlaying(!reducedMotion); }}>Replay same set</button>
          : <><button type="button" className={buttonStyle} onClick={() => setPlaying(v => !v)}>{playing ? 'Pause' : 'Play'}</button>
          <button type="button" className={buttonStyle} onClick={() => { setPlaying(false); setShown(n => Math.min(n + 1, match.events.length)); }}>Next point</button>
          <button type="button" className={buttonStyle} onClick={() => { setPlaying(false); setShown(match.events.length); }}>See result</button></>}
      </div>
    </section>
  );
}

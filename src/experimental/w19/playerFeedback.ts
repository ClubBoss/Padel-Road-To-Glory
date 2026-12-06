import type { PracticeMatch } from '../../core/match/practiceMatch';
import type { RivalProfile } from '../../core/match/rivalProfiles';

export function defeatEvidence(match: PracticeMatch, rival: RivalProfile) {
  const lost = match.events.filter(point => point.winningPair === 'opponent_pair');
  const errors = lost.filter(point => point.shotType === 'unforced_error').length;
  const overheads = lost.filter(point => point.shotType === 'smash' || point.shotType === 'vibora').length;
  const longLosses = lost.filter(point => point.rallyLength >= 6).length;
  const margin = match.finalScore.gamesOpponent - match.finalScore.gamesPlayer;
  const focus = errors >= 2 && errors >= overheads ? 'control'
    : overheads >= 2 ? 'agility'
    : longLosses >= 3 && rival.styleKind === 'glass_retrievers' ? 'power'
    : 'control';
  return {
    close: match.finalScore.gamesPlayer >= 3 && margin <= 1,
    decisive: margin >= 3,
    won: match.events.length - lost.length,
    total: match.events.length,
    errors, overheads, longLosses, focus,
    usedPlan: match.tacticalShift ?? match.plan ?? 'balanced',
  } as const;
}

export function russianCount(n: number, one: string, few: string, many: string) {
  const last = n % 10;
  return n % 100 >= 11 && n % 100 <= 14 ? many : last === 1 ? one : last >= 2 && last <= 4 ? few : many;
}

export function careerRivalStyle(profile: RivalProfile, russian: boolean) {
  const labels = {
    glass_retrievers: ['Glass defense', 'Защита у стекла'],
    net_crushers: ['Net pressure', 'Давление у сетки'],
    all_round: ['Balanced pair', 'Универсальная пара'],
  } as const;
  return labels[profile.styleKind][russian ? 1 : 0];
}

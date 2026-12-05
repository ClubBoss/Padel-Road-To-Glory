import type { ReactNode } from 'react';

export type RewardTone = 'routine' | 'milestone' | 'setback';

const colors: Record<RewardTone, { bg: string; accent: string; text: string }> = {
  routine: { bg: '#182d31', accent: '#81b9a7', text: '#d6ebd8' },
  milestone: { bg: '#342b24', accent: '#e1b66e', text: '#ffe7b1' },
  setback: { bg: '#29282e', accent: '#b5978c', text: '#e2cfc5' },
};

// Pure presentation contract. Caller owns actual earned values, visibility, timing,
// mute, replay idempotence, and state changes. No timers, audio, storage or rewards.
export function MasterclassRewardFeedback({ tone, children, testId, reducedMotion = false }: {
  tone: RewardTone; children: ReactNode; testId?: string; reducedMotion?: boolean;
}) {
  const c = colors[tone];
  return <div data-testid={testId} data-reward-tone={tone}
    className={'mt-3 flex items-start gap-3 rounded-md px-3 py-3 ' + (!reducedMotion && tone === 'milestone' ? 'masterclass-reward' : '')}
    style={{ background: c.bg, borderLeft: '3px solid ' + c.accent, color: c.text }}>
    <svg aria-hidden="true" className="h-8 w-8 shrink-0" viewBox="0 0 32 32" shapeRendering="crispEdges">
      <path d="M3 5h26v23H3z" fill="#16232b"/>
      <path d="M3 5h26v2H3zM3 26h26v2H3z" fill={c.accent}/>
      {tone === 'milestone' ? <g fill={c.accent}>
        <path d="M10 8h12v4h4v6h-5v4h-4v3h5v2H10v-2h5v-3h-4v-4H6v-6h4zm-2 6v2h2v-2zm14 0v2h2v-2z"/>
        <path d="M12 10h3v8h-3z" fill="#fff0bb"/>
      </g> : tone === 'routine' ? <path d="M14 9h4v6h6v4h-6v6h-4v-6H8v-4h6z" fill={c.accent}/> :
        <path d="M8 20h4v-4h4v-4h8v8h-3v-5h-4v4h-4v4H8z" fill={c.accent}/>}
    </svg>
    <div className="min-w-0 flex-1 break-words text-sm font-bold font-mono-nums">{children}</div>
  </div>;
}

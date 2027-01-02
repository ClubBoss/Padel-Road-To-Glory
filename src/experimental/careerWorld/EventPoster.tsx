/**
 * One poster for an event's next step: the real pair large on its own court, the way through the rounds, then whatever the
 * screen offers under it. Presentation only: plain values in, no career, rating or event rules.
 */
import type { ReactNode } from 'react';
import { Check, Lock } from 'lucide-react';
import { completePortraitsEnabled } from '../waveX2/completePortraits';
import { unifiedAlphaVisualWorldEnabled } from '../visualWorld/visualWorldAssets';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';
import './eventPoster.css';

export type PosterStep = Readonly<{ label: string; /** The full name, for a screen reader. */ name: string; state: 'won' | 'now' | 'later' }>;

function PosterPair({ pair }: { pair: string }) {
  const flags = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
  const art = resolveX3PairArt(pair, completePortraitsEnabled(), flags?.get('grand') === '1', flags?.get('floors') === '1', unifiedAlphaVisualWorldEnabled());
  return <span className="ep-pair" role="img" aria-label={pair} data-art={art.kind}>
    {art.kind === 'busts' ? <><img src={art.a} alt="" decoding="async" /><img src={art.b} alt="" decoding="async" /></>
      : <b className="ep-crest">{art.initials}</b>}
  </span>;
}

export function EventPoster({ backdrop, kicker, title, steps, stepsLabel, pair, note, voice, locked, compact, children }: {
  backdrop: string; kicker: string; title: string; steps?: readonly PosterStep[]; stepsLabel?: string;
  pair: string; note: string; voice?: ReactNode; locked?: boolean;
  /** A shorter poster where the screen has more below it. */ compact?: boolean;
  /** Progress and actions, under the art. */ children: ReactNode;
}) {
  return <div className="ep" data-compact={compact || undefined}>
    <header className="ep-art" style={{ backgroundImage: `url("${backdrop}")` }}>
      <div className="ep-head">
        <p className="ep-kicker">{kicker}</p>
        <h2>{title}</h2>
        {steps && <ol className="ep-steps" data-testid="alpha-round-progress" aria-label={stepsLabel}>
          {steps.map(step => <li key={step.name} data-state={step.state} aria-current={step.state === 'now' ? 'step' : undefined} aria-label={`${step.name}, ${step.state === 'won' ? 'won' : step.state === 'now' ? 'next' : 'later'}`}>
            {step.state === 'won' && <Check size={12} strokeWidth={3} aria-hidden="true" />}{step.label}</li>)}
        </ol>}
      </div>
      <PosterPair pair={pair} />
      {locked && <span className="ep-lock" aria-hidden="true"><Lock size={20} strokeWidth={2.6} /></span>}
      <div className="ep-plate"><strong>{pair}</strong><small>{note}</small></div>
    </header>
    <div className="ep-body">{voice}{children}</div>
  </div>;
}

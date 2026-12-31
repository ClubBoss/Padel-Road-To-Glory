import type { CSSProperties } from 'react';
import { pairFace } from './pairFace';
import { rivalIdentity, type PairSpeech } from './rivalPresentation';
import './rivalPresentation.css';

export function rivalAccent(name: string): CSSProperties | undefined {
  const accent = rivalIdentity(name)?.accent;
  return accent ? { '--rival-accent': accent } as CSSProperties : undefined;
}

export function RivalVoice({ name, speech, gesture, testId, anonymous, reply }: {
  name: string;
  speech: PairSpeech;
  gesture?: 'nod' | 'lift';
  testId: string;
  anonymous?: boolean;
  reply?: Readonly<{name:string;text:string}>;
}) {
  const [side, line] = speech;
  const speaker = name.split(' & ')[side] ?? name;
  const face = gesture && !anonymous ? pairFace(name, side === 1) : undefined;
  return <p className="rival-voice" data-testid={testId} data-gesture={gesture} style={anonymous?undefined:rivalAccent(name)}>
    {face && <img src={face} width={22} height={22} alt="" decoding="async" />}
    <span><strong>{speaker}</strong> <q>{line}</q>{reply && <span className="rival-partner-reply" data-testid="wx-partner-reply"> · <strong>{reply.name}</strong> <q>{reply.text}</q></span>}</span>
  </p>;
}

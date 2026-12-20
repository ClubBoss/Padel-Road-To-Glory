import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createArchiveCareer } from '../v10g/sportFirst';
import { AthleteDisplayName } from './AthleteDisplayNameEditor';
import { WaveX2Home } from './WaveX2Home';

it('labels the harmless alias as profile-only, preserves direct Play and falls back to Alex', () => {
  const state=createArchiveCareer(1000,'sport-stable');
  const editor=renderToStaticMarkup(<AthleteDisplayName fallback={state.athlete.athleteName} value={undefined} save={async()=>false} t={(_en,ru)=>ru} />);
  expect(editor).toContain('Имя в профиле');
  expect(editor).toContain('wx-athlete-display-name-edit');
  expect(editor).toContain('>Alex</strong>');
  expect(editor).not.toContain('wx-athlete-display-name-input');
  const noop=()=>{};
  const home=(displayName?:string)=>renderToStaticMarkup(<WaveX2Home state={state} clubhouse playtest ru={false} t={en=>en}
    disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
    onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} displayName={displayName}/>);
  expect(home()).toContain('data-testid="clubhouse-resident">Alex');
  expect(home('<Mia>')).toContain('data-testid="clubhouse-resident">&lt;Mia&gt;');
  expect(home('<Mia>')).toContain('data-testid="wx-home-play"');
  expect(state.athlete.athleteName).toBe('Alex');
});

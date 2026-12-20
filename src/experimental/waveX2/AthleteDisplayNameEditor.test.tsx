import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createArchiveCareer } from '../v10g/sportFirst';
import { AthleteDisplayName } from './AthleteDisplayNameEditor';
import { type AthleteKitColor } from './athleteDisplayName';
import { WaveX2Home } from './WaveX2Home';

it('labels the harmless alias as profile-only, preserves direct Play and falls back to Alex', () => {
  const state=createArchiveCareer(1000,'sport-stable');
  const editor=renderToStaticMarkup(<AthleteDisplayName fallback={state.athlete.athleteName} value={undefined} save={async()=>false} t={(_en,ru)=>ru} />);
  expect(editor).toContain('Имя в профиле');
  expect(editor).toContain('wx-athlete-display-name-edit');
  expect(editor).toContain('>Alex</strong>');
  expect(editor).not.toContain('wx-athlete-display-name-input');
  const noop=()=>{};
  const home=(displayName?:string,athleteKitColor?:AthleteKitColor)=>renderToStaticMarkup(<WaveX2Home state={state} clubhouse playtest ru={false} t={en=>en}
    disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
    onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} displayName={displayName} athleteKitColor={athleteKitColor}/>);
  expect(home()).toContain('data-testid="clubhouse-resident">Alex');
  expect(home('<Mia>')).toContain('data-testid="clubhouse-resident">&lt;Mia&gt;');
  expect(home('<Mia>')).toContain('data-testid="wx-home-play"');
  expect(home('Elmar','tide')).toMatch(/class="x2-room-athlete" data-athlete-kit-color="tide"/);
  expect(home('Elmar','sunset')).toContain('data-athlete-kit-color="sunset"');
  const withKit=renderToStaticMarkup(<AthleteDisplayName fallback="Alex" value="Elmar" save={async()=>false} t={en=>en}
    kit={{value:'sunset',save:async()=>false}} />);
  expect(withKit).toContain('Kit accent');
  expect(withKit).toMatch(/data-testid="wx-athlete-kit-sunset" aria-pressed="true"/);
  expect(withKit).toMatch(/data-testid="wx-athlete-kit-original" aria-pressed="false"/);
  expect(state.athlete.athleteName).toBe('Alex');
});

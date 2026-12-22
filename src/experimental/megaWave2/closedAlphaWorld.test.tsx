import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LivingStoryJournal } from '../livingStory/LivingStory';
import { createArchiveCareer } from '../v10g/sportFirst';
import { LivingCareerLadder } from '../waveX2/LivingCareerHeader';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { WaveX2Home } from '../waveX2/WaveX2Home';
import { RoomTrophyShelf } from './ClosedAlphaWorld';

const fresh = () => createArchiveCareer(1797000000000, 'sport-stable');
const t = (en: string) => en;
const noop = () => {};

describe('Closed Alpha club visuals', () => {
  it('illustrates only reached clubs, preserves the current step and leaves locked clubs locked', () => {
    const state = {...fresh(), cleared:1, titles:1};
    const render = (clubMap: boolean) => renderToStaticMarkup(<LivingCareerLadder state={state} t={t} ru={false} clubMap={clubMap} chronicle />);
    const visual = render(true);
    expect(visual).toContain('data-club-biome="municipal" data-stage-state="won"');
    expect(visual).toContain('data-club-biome="regional_clay" data-stage-state="now" aria-current="step"');
    expect(visual).toContain('data-club-biome="coastal" data-stage-state="locked"');
    expect(visual).toContain('matchday-regional-clay-circuit.webp');
    expect(visual).not.toContain('matchday-coastal-masters.webp');
    expect(render(false)).not.toContain('mw2-club-map');
  });

  it('adds one real title-progress cue to the active club without changing locked rows', () => {
    const state = {...fresh(), localWins:1};
    const render = () => renderToStaticMarkup(<LivingCareerLadder state={state} t={t} ru={false} clubMap chronicle />);
    expect(render()).not.toContain('wx-map-current-club-goal');
    try {
      vi.stubGlobal('window', {location:{pathname:'/playtest', hostname:'127.0.0.1', search:'?closedAlpha1=1&world7=1&career8=1'}});
      const html = render();
      expect(html.match(/wx-map-current-club-goal/g)).toHaveLength(1);
      expect(html).toContain('Club wins for title: 1/2');
      expect(html).toContain('data-stage-state="locked"');
    } finally { vi.unstubAllGlobals(); }
  });

  it('displays only real completed title crests on Home, with no empty showcase', () => {
    const render = (cleared: number) => renderToStaticMarkup(<RoomTrophyShelf state={{...fresh(), cleared, titles:cleared}} ru={false} t={t} />);
    expect(render(0)).toBe('');
    expect(render(1)).toContain('mw2-shelf-club-0');
    expect(render(1)).not.toContain('mw2-shelf-club-1');
    expect(render(1)).not.toContain('mw2-shelf-cup-');
  });

  it('decorates the disclosed opening chapter without changing the real Matchday CTA', () => {
    const state = fresh();
    const render = (expanded: boolean, currentOrdinaryRival: string) => renderToStaticMarkup(
      <LivingStoryJournal state={state} ru={false} expanded={expanded} restoredCanon careerNotes initialChapter={0}
        currentOrdinaryRival={currentOrdinaryRival} onToggle={noop} onOpenNext={noop} />);
    const valid = render(true, 'Mia & Leo');
    expect(valid).toContain('data-testid="mw2-journal-venue"');
    expect(valid).toContain('municipal-club-original-study.svg');
    expect(valid).toContain('Open setup vs Mia &amp; Leo');
    expect(valid).not.toContain('matchday-regional-clay-circuit.webp');
    expect(render(true, 'Inez & Dani')).not.toContain('living-story-open-matchday');
    expect(render(false, 'Mia & Leo')).not.toContain('mw2-journal-venue');
  });
});

it('opens the local unified trophy cabinet only for genuinely earned trophies using the existing case', () => {
  const location = localCareerUrl({profile:'full',unifiedAlpha:true});
  vi.stubGlobal('window', {location});
  try {
    const ru = true;
    const local = (en:string,russian:string)=>ru?russian:en;
    const render = (cleared:number)=>renderToStaticMarkup(<RoomTrophyShelf state={{...fresh(),cleared,titles:cleared}} t={local} ru={ru} />);
    expect(render(0)).toBe('');
    const html=render(1);
    expect(html).toContain('data-testid="mw2-trophy-cabinet-open"');
    expect(html).toContain('data-testid="mw2-trophy-cabinet"');
    expect(html).toContain('data-testid="vw-trophy-club-0"');
    expect(html).toContain('trophy-club-0.webp');
    expect(html).not.toContain('data-testid="vw-trophy-club-1"');
    expect(html).not.toContain('data-testid="vw-trophy-cup-');
    expect(html).toContain('Закрыть трофеи');
  } finally {vi.unstubAllGlobals();}
});

it('anchors the interactive trophy cabinet outside the cropped artwork while preserving direct Play',()=>{
  const location=localCareerUrl({profile:'full',unifiedAlpha:true});
  vi.stubGlobal('window',{location});
  try {
    const state={...fresh(),cleared:1,titles:1};
    const html=renderToStaticMarkup(<WaveX2Home state={state} clubhouse playtest living experience premium2 t={t} ru={false}
      disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop}
      onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} incremental={{tier:0,tiers:8,panel:null}}/>);
    expect(html.match(/data-testid="mw2-trophy-cabinet-open"/g)).toHaveLength(1);
    expect(html).toMatch(/<\/div><\/div><div class="mw2-room-trophy-shelf is-interactive"/);
    expect(html.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
  } finally {vi.unstubAllGlobals();}
});

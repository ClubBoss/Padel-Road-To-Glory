import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { createArchiveCareer } from '../v10g/sportFirst';
import { careerVariant } from '../v8c/variant';
import { ARCHIVE_MODELS } from './archive';
import { ArchiveLocker } from './ArchivePanels';
import { MasterclassResourceStrip } from '../w19/visual/MasterclassHud';

describe('B+ career presentation', () => {
  it('isolates the consolidation route and preserves both previous namespaces', () => {
    const v=careerVariant('?sportfirst=bplus-sport-career-consolidation');
    const old=careerVariant('?sportfirst=bplus-sport-refinement');
    const stable=careerVariant('?sportfirst=bplus-sport-stable');
    expect(v.archiveCareer).toBe(true);
    expect(v.archiveMode).toBe('sport-stable');
    expect(v.archiveRefinement).toBe(true);
    expect(new Set([v.key,old.key,stable.key]).size).toBe(3);
    expect(old.archiveCareer).toBe(false);
    expect(v.languageHref(false)).toContain('sportfirst=bplus-sport-career-consolidation');
    expect(v.languageHref(true)).toContain('sportfirst=bplus-sport-career-consolidation');
  });
  it('renders a complete 84-model presentation-only fixture without exposing a catalogue in Gear', () => {
    const fresh=createArchiveCareer(1796700000800,'sport-stable');
    // View-only stress fixture, never persisted or claimed to be an earned career.
    const state={...fresh,cleared:4,archive:{...fresh.archive!,owned:ARCHIVE_MODELS.map(m=>m.id)}};
    const props={state,active:true,t:(en:string)=>en,action:async()=>{},experience:true};
    const gear=renderToStaticMarkup(<ArchiveLocker {...props} careerView="gear"/>);
    const collection=renderToStaticMarkup(<ArchiveLocker {...props} careerView="collection"/>);
    expect(gear).not.toContain('archive-series-progress');
    expect(gear).not.toContain('Collection');
    expect(collection).toContain('84 / 84');
    expect(collection).toContain('archive-six-piece-series');
    expect(collection).toContain('Legendary · 6/6');
    expect(collection).toContain('Epic · 6/6');
    expect(collection).toContain('Rare · 6/6');
    expect(collection).toContain('Common · 6/6');
    if(process.env.PADEL_COMPLETE_VIEW==='1'){
      const out='docs/evidence/bplus-player-experience/career-browser';
      mkdirSync(out,{recursive:true});
      writeFileSync(out+'/complete-en.html',collection);
      writeFileSync(out+'/complete-ru.html',renderToStaticMarkup(<ArchiveLocker {...props} t={(_en,ru)=>ru} careerView="collection"/>));
    }
  });
  it.each(['$2,108.20','$2,816.87','$8,363.40'])('keeps the exact currency string: %s',cash=>{
    const html=renderToStaticMarkup(<MasterclassResourceStrip cashLabel="Cash" cash={cash} xpLabel="XP" xp={65} pp={35} careerConsolidation visual/>);
    expect(html).toContain(cash);
    expect(html).toContain('data-career-resources="true"');
  });
});

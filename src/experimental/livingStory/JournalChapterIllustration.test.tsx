import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it,vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { JournalChapterIllustration } from './JournalChapterIllustration';
import { LivingStoryJournal } from './LivingStory';

const start=()=>createArchiveCareer(1797000000000,'sport-stable');
const show=(state:ReturnType<typeof start>,chapter:number,ru=false)=>renderToStaticMarkup(<JournalChapterIllustration state={state} chapter={chapter} ru={ru}/>);
it('only illustrates earned chapters and confers no trophies or later spoilers on the fresh page',()=>{
  const fresh=start();
  expect(show(fresh,1)).toBe('');
  const page=show(fresh,0);
  expect(page).toContain('municipal-club-original-study.svg');
  expect(page).toContain('Coach Elena');
  expect(page).toContain('world-atlas.webp');
  expect(page).not.toContain('max-art/elena.webp'); // different Elena on Coastal roster
  expect(page).not.toContain('journal-chapter-earned-trophy');
  expect(page).not.toContain('nora.webp');
});
it('illustrates only the selected chapter, not later people or trophies, including localized Crown after the actual unlock predicate',()=>{
  const full={...start(),wins:12,cleared:4,arenaMedals:['glass','overhead','precision'] as const};
  const state={...full,arenaMedals:[...full.arenaMedals]};
  const clue=show(state,2);
  expect(clue).toContain('portrait-sofia.webp');
  expect(clue).not.toContain('portrait-lucas.webp');
  expect(clue).toContain('trophy-club-0.webp');
  expect(clue).not.toContain('trophy-club-3.webp');
  const crown=show(state,5,true);
  expect(crown).toContain('Марко');
  expect(crown).toContain('Хелена');
  expect(crown).toContain('trophy-club-3.webp');
  expect(crown).not.toContain('journal-chapter-medal-glass');
  expect(show({...state,arenaMedals:['glass']},6)).toBe('');
  expect(show(state,6)).toContain('journal-chapter-medal-precision');
});
it('uses the existing journal continuation without duplicating action or changing closed/legacy rendering',()=>{
  const state=start(), props={state,ru:false,expanded:true,restoredCanon:true,careerNotes:true,initialChapter:0,currentOrdinaryRival:'Mia & Leo',onToggle:()=>{},onOpenNext:()=>{}};
  expect(renderToStaticMarkup(<LivingStoryJournal {...props}/>)).not.toContain('journal-chapter-postcard');
  vi.stubGlobal('window',{location:localCareerUrl({profile:'full',unifiedAlpha:true})});
  try {
    const html=renderToStaticMarkup(<LivingStoryJournal {...props}/>);
    expect(html).toContain('journal-chapter-postcard');
    expect(html.match(/living-story-open-matchday/g)).toHaveLength(1);
    expect(html).toContain('Open setup vs Mia &amp; Leo');
    expect(renderToStaticMarkup(<LivingStoryJournal {...props} expanded={false}/>)).not.toContain('journal-chapter-postcard');
    expect(renderToStaticMarkup(<LivingStoryJournal {...props} currentOrdinaryRival="Inez & Dani"/>)).not.toContain('living-story-open-matchday');
  } finally {vi.unstubAllGlobals();}
});

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld } from '../v10d/career';
import { DELTA_ARENA_EVENTS, deltaChapterCount, type DeltaState } from '../w19/deltaEngine';
import { livingStory } from '../livingStory/storyModel';
import { ChapterVoice, ClubBoard } from './ClubBoard';
import { chapterVoice, clubBoard, clubMentor } from './boardModel';
import { TitleMomentCard, WorldBook } from './LivingWorld';
import { X3PairArt } from '../waveX3/X3PairArt';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';

const tEn = (en: string) => en;
const tRu = (_en: string, ru: string) => ru;
const base = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 0, localWins: 0 });
const at = (wins: number, cleared: number, medals = false): DeltaState =>
  ({ ...base, wins, cleared, arenaMedals: medals ? [...DELTA_ARENA_EVENTS] : [] } as DeltaState);
const stages = [at(0, 0), at(1, 0), at(3, 1), at(5, 2), at(7, 3), at(9, 4), at(12, 4, true)];
const ids = (s: DeltaState) => clubBoard(s, false).pins.map(p => p.id);

describe('clubhouse board', () => {
  it('follows the Journal chapter count exactly, one stage at a time', () => {
    expect(stages.map(deltaChapterCount)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(ids(stages[0]!)).toEqual(['name', 'photo']);
    expect(ids(stages[1]!)).toEqual(['name', 'photo', 'nora']);
    expect(ids(stages[2]!)).toEqual(['name', 'photo', 'nora', 'invite', 'sofia']);
    expect(ids(stages[3]!)).toEqual(['name', 'photo', 'nora', 'invite', 'sofia', 'notes', 'lucas']);
    expect(ids(stages[4]!)).toContain('letter');
    expect(ids(stages[5]!)).toContain('result');
    expect(ids(stages[6]!)).toContain('mateo');
    for (const s of stages) {
      const count = deltaChapterCount(s);
      expect(clubBoard(s, false).pins.every(p => p.chapter < count)).toBe(true);
    }
  });

  it('gives the earned Nora speaker the same approved face and identity as the ordinary pair', () => {
    vi.stubGlobal('window', { location: { search: '?experience=1&complete=1&grand=1&floors=1' } });
    try {
      const before=clubBoard(stages[0]!, false);
      expect(before.pins.some(p => p.id === 'nora')).toBe(false);
      expect(before.pins.find(p => p.id === 'photo')?.faces).toEqual([]);
      const nora=clubBoard(stages[1]!, false).pins.find(p => p.id === 'nora')!;
      const ru=clubBoard(stages[1]!, true).pins.find(p => p.id === 'nora')!;
      const opponent=resolveX3PairArt('Nora & Sam', true, true, true);
      expect(opponent).toMatchObject({ kind: 'busts', nameA: 'Nora', nameB: 'Sam', a: '/assets/max-art/nora.webp' });
      expect(nora.faces).toEqual([{ name: 'Nora', src: '/assets/max-art/nora.webp' }]);
      expect(ru.faces).toEqual([{ name: 'Нора', src: '/assets/max-art/nora.webp' }]);
      const match=renderToStaticMarkup(<X3PairArt name="Nora & Sam" variant="faceoff" />);
      expect(match).toMatch(/src="\/assets\/max-art\/nora\.webp" alt="Nora"[\s\S]*src="\/assets\/max-art\/sam\.webp" alt="Sam"/);
      const closed=renderToStaticMarkup(<ClubBoard state={stages[1]!} ru={false} t={tEn} />);
      expect(closed).not.toContain('nora.webp');
      const later=clubBoard(stages[5]!, false);
      expect(later.pins.find(p => p.id === 'result')?.faces.map(f=>f.name)).toEqual(['Marco', 'Helena']);
      expect(resolveX3PairArt('Nora & Marco', true, true, true).kind).toBe('crest');
      vi.stubGlobal('window', { location: { search: '?experience=1' } });
      expect(clubBoard(stages[1]!, false).pins.find(p => p.id === 'nora')?.faces).toEqual([{ name: 'Nora' }]);
      expect(resolveX3PairArt('Nora & Sam', false, true, true).kind).toBe('crest');
    } finally { vi.unstubAllGlobals(); }
  });

  it('changes the old photo and the invitation as the story is earned', () => {
    const photo = (s: DeltaState) => clubBoard(s, false).pins.find(p => p.id === 'photo')!;
    expect(photo(stages[0]!).faces).toEqual([]);
    expect(photo(stages[1]!).faces.map(f => f.name)).toEqual(['Elena', 'Marco']);
    expect(photo(stages[4]!).blank).toBe('never-played');
    expect(photo(stages[6]!).blank).toBe('page');
    const invite = (s: DeltaState) => clubBoard(s, false).pins.find(p => p.id === 'invite')!;
    expect(invite(stages[2]!).signed).toEqual({ marco: true, elena: false });
    expect(invite(stages[4]!).signed).toEqual({ marco: true, elena: false });
    expect(invite(stages[5]!).signed).toEqual({ marco: true, elena: true });
  });

  it('marks only the newest chapter and names the next milestone with Journal wording', () => {
    expect(clubBoard(stages[0]!, false).pins.some(p => p.latest)).toBe(false);
    const regional = clubBoard(stages[3]!, false);
    expect(regional.pins.filter(p => p.latest).map(p => p.id)).toEqual(['notes', 'lucas']);
    const full = livingStory(stages[6]!, false);
    for (let i = 0; i < 6; i++) expect(clubBoard(stages[i]!, false).next).toBe(full[i + 1]!.milestone);
    expect(clubBoard(stages[6]!, false).next).toBeUndefined();
    const fullRu = livingStory(stages[6]!, true);
    expect(clubBoard(stages[2]!, true).next).toBe(fullRu[3]!.milestone);
  });

  it('quotes only lines that appear in the earned chapter text', () => {
    const quotes = (ru: boolean) => clubBoard(stages[6]!, ru).pins.flatMap(p => [...p.line.matchAll(/[“«]([^”»]+)[”»]/g)].map(m => m[1]!));
    const text = (ru: boolean) => livingStory(stages[6]!, ru, true).map(c => c.text).join(' ').replace(/,? — (говорит|says) [^,—]+,? —? ?/g, ' ');
    for (const ru of [false, true]) {
      const all = text(ru).replace(/\s+/g, ' ');
      for (const q of quotes(ru)) {
        const words = q.replace(/[.,;:!?]/g, '').split(/\s+/).filter(w => w.length > 3);
        for (const w of words) expect(all, `${q} / ${w}`).toContain(w);
      }
    }
  });

  it('shows a neutral optional board control without mounting even earned pins or plot', () => {
    for (const ru of [false, true]) {
      const html = renderToStaticMarkup(<ClubBoard state={stages[4]!} ru={ru} t={ru ? tRu : tEn} onOpenChapter={() => {}} />);
      expect(html).toMatch(/aria-expanded="false"[^>]*data-testid="lw-board-open"/);
      expect(html).toContain(`<span>${ru ? 'Посмотреть доску' : 'Explore board'}</span></button>`);
      expect(html).not.toContain('data-testid="lw-pin-');
      expect(html).not.toContain('lw-board-detail');
      expect(html).not.toContain('never played');
      expect(html).not.toContain('несостоявшийся финал');
    }
  });
});

describe('title moment voice', () => {
  const won = (s: DeltaState): DeltaState => ({ ...s, last: {
    champion: true, advanced: true,
    match: { opponentName: 'Inez & Dani', winner: 'player_pair', finalScore: { gamesPlayer: 6, gamesOpponent: 4 }, seed: `${s.athlete.createdAtMs}:delta:${s.matchSeq}` },
  } } as unknown as DeltaState);

  it('gives each title chapter its own canon voice', () => {
    expect(chapterVoice(stages[2]!, 2, false)?.id).toBe('sofia');
    expect(chapterVoice(stages[3]!, 3, false)?.id).toBe('lucas');
    expect(chapterVoice(stages[4]!, 4, false)?.id).toBe('letter');
    expect(chapterVoice(stages[5]!, 5, false)?.id).toBe('result');
    expect(chapterVoice(stages[2]!, 3, false)).toBeUndefined();
    expect(chapterVoice(stages[2]!, undefined, false)).toBeUndefined();
  });

  it('offers the earned voice without mounting dialogue on arrival', () => {
    const html = renderToStaticMarkup(<TitleMomentCard state={won({ ...stages[2]!, wins: 3 })} ru={false} t={tEn} onOpenChapter={() => {}} />);
    expect(html).toMatch(/aria-expanded="false"[^>]*data-testid="lw-moment-voice-open"/);
    expect(html).toMatch(/data-testid="lw-moment-voice-open"[^>]*><span>Read story note<\/span><\/button>/);
    expect(html).not.toContain('borrowed lunchboxes');
    expect(html).not.toContain('>Sofia<');
    expect(renderToStaticMarkup(<ChapterVoice state={stages[0]!} chapter={2} ru={false} />)).toBe('');
  });
});

describe('road to champion', () => {
  it('hands keyboard focus to the reached club header while keeping direct pointer scroll', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('./LivingWorld.tsx', import.meta.url), 'utf8');
    const jump = source.slice(source.indexOf('  function jumpToClub('), source.indexOf('  useEffect(', source.indexOf('  function jumpToClub(')));
    expect(source).toContain('data-testid={`lw-road-${club.index}`} onClick={event => jumpToClub(club.index, event.detail === 0)}');
    expect(source).toContain('onClick={event => jumpToClub(club.index, event.detail === 0, true)}');
    expect(jump).toMatch(/setOpenClub\(index\);[\s\S]*if \(fromTitle\) setProfile\(undefined\)/);
    expect(jump).toMatch(/if \(keyboard \|\| fromTitle\) stop\?\.querySelector<HTMLButtonElement>\('button.lw-club-head'\)\?\.focus[\s\S]*stop\?\.scrollIntoView/);
  });

  it('shows four school stops: earned emblems, a single you-are-here, a blurred next club', () => {
    const html = renderToStaticMarkup(<WorldBook state={stages[3]!} ru={false} t={tEn} />);
    expect(html).toContain('data-testid="lw-road"');
    expect(html.match(/data-testid="lw-road-\d"/g)).toHaveLength(4);
    expect(html.match(/lw-road-you/g)).toHaveLength(1);
    expect(html).toMatch(/aria-label="[^"]+ · Tide: title won"[^>]*data-testid="lw-road-0"/);
    expect(html).toMatch(/aria-label="[^"]+ · Kiln: you are here"[^>]*data-testid="lw-road-2"/);
    expect(html).toMatch(/data-status="locked" data-school="bedrock" data-teaser="true"/);
    expect(html).toMatch(/role="img" aria-label="[^"]+ · Bedrock: ahead" data-testid="lw-road-3"/);
    const start = renderToStaticMarkup(<WorldBook state={stages[0]!} ru t={tRu} />);
    expect(start).toContain('вы здесь');
    expect(start).toMatch(/data-status="locked" data-school="slipstream" data-teaser="true"/);
    expect(start).not.toMatch(/data-school="kiln" data-teaser/);
    const legend = renderToStaticMarkup(<WorldBook state={stages[6]!} ru={false} t={tEn} />);
    expect(legend).not.toContain('lw-road-you');
    expect(legend.match(/: title won"/g)).toHaveLength(4);
  });

  it('distinguishes Crown, qualification, valid entry, saved set and durable earned medals on the road', () => {
    const view = (state: DeltaState, ru = false) => renderToStaticMarkup(<WorldBook state={state} ru={ru} t={ru ? tRu : tEn} />);
    const early = view({...stages[3]!, arenaMedals:['glass'], arenaMastery:['glass']});
    expect(early).toMatch(/data-status="locked" data-arena="true"/);
    expect(early).not.toMatch(/lw-road-cup" data-on|data-testid="lw-road-arena"[\s\S]*lw-road-you/);
    const crown = view(stages[5]!);
    expect(crown).toMatch(/data-status="locked" data-arena="true"/);
    expect(crown).toContain('aria-label="Arena cups locked: 0/2 Arena wins. 0 of 3 won."');
    expect(crown).toContain('data-testid="lw-arena-qualification">0/2');
    expect(crown).not.toContain('lw-road-you');
    expect(crown).not.toMatch(/lw-road-cup" data-on/);
    expect(view({...stages[5]!, localWins:1}, true)).toContain('Кубки Арены закрыты: побед на Арене 1/2. Взято 0 из 3.');
    const ready = {...stages[5]!, localWins:2};
    const one = view({...ready, arenaMedals:['glass'], arenaMastery:['glass', 'precision']}, true);
    expect(one).toMatch(/data-status="current" data-arena="true"/);
    expect(one).toContain('aria-label="Вход в кубки Арены доступен. Взято 1 из 3."');
    expect(one.match(/class="lw-road-cup" data-on="true"/g)).toHaveLength(1);
    expect(one.match(/data-mastered="true"/g)).toHaveLength(1);
    const saved = view({...ready, draft:{rivalName:'Helena & Marco'} as NonNullable<DeltaState['draft']>, arenaMedals:['glass']});
    expect(saved).toMatch(/data-status="locked" data-arena="true"/);
    expect(saved).toContain('aria-label="Arena cup entry unavailable while a set is saved. 1 of 3 won."');
    expect(saved).not.toContain('lw-road-you');
    const malformed = view({...ready, localWins:NaN});
    expect(malformed).toContain('aria-label="Arena cup entry unavailable. 0 of 3 won."');
    expect(malformed).not.toContain('NaN/2');
    const legend = view(stages[6]!);
    expect(legend).toMatch(/data-status="won" data-arena="true"/);
    expect(legend).toContain('aria-label="Arena cups: 3 of 3 won"');

  });
});

describe('school mentors', () => {
  it('pairs each club school with the approved mentor and its own philosophy', () => {
    expect([0, 1, 2, 3].map(i => clubMentor(i, false)!.face.name)).toEqual(['Elena', 'Sofia', 'Lucas', 'Marco']);
    expect([0, 1, 2, 3].map(i => clubMentor(i, true)!.school)).toEqual(['Прилив', 'Поток', 'Горн', 'Опора']);
    expect(clubMentor(1, false)!.creed).toMatch(/^Agility/);
    expect(clubMentor(3, false)!.face.src).toBe('/assets/grand-art/marco.webp');
    expect(clubMentor(4, false)).toBeUndefined();
  });

  it('meets you only at clubs your career has reached', () => {
    const html = renderToStaticMarkup(<WorldBook state={stages[3]!} ru={false} t={tEn} />);
    expect(html).toContain('data-testid="lw-mentor-2"');
    expect(html).toContain('Kiln school mentor');
    expect(html).not.toContain('lw-mentor-3');
    const ru = renderToStaticMarkup(<WorldBook state={stages[0]!} ru t={tRu} />);
    expect(ru).toContain('Наставник школы Прилив');
    expect(ru).not.toContain('lw-mentor-1');
  });
});

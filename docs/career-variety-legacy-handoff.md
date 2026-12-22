# Career Variety & Athlete Legacy: career path and milestones

Baseline / rollback: `ed24a07d70631cce0ba03e8ae5b1e6525766b4de` (tree `18fa242f82f5c23ec9590774e16f8efb97b98f2b`).
Branch: `local/career-variety-legacy-ed24a07d`. Donor: the commit that adds this file (`git log -1`). Economy pilot `ca374023` is untouched.

## Outcome
The Home trophy shelf now presents the career as a path. It reuses the existing Legacy phases (`careerPhase`, `PHASE_COPY`);
there is no new progression track or objective board.
- **Four stages**: Early career, Rising on the circuit, Crown champion, Legendary career. Each shows as done, current or ahead,
  with one line on what the existing phase rule needs next. That is the first title, then the Crown n/4, then all Arena medals plus every development point.
- **Earned career milestones beyond win counters**, read from persisted records:
  - first set won, club titles (with the club trophy art), clean sweeps per club;
  - at each club, the rivalry you lead most clearly, and any long rivalry you finally cracked;
  - partnerships beyond a new duo (with the partner portrait);
  - the Crown, Arena medals and mastery (with medal art), title defences, Styles and Mastery tours, elite tours;
  - home moves, the first Rare, Epic or Legendary gear, athlete rank, and Legendary.
- **Return experience**: "Welcome back" now leads with *New milestone: …* when one was earned since the last session.
  This uses an optional id list in the existing presentation-only localStorage snapshot. Older snapshots show no line.

Each stage of a long career now reads differently. On the synthetic 0/30/80/250/1000-set careers in the test, the milestone sets
are all distinct and the next-stage line changes. Nothing grants, unlocks, prices or schedules anything.

## Files
- New: `waveX2/careerMilestones.ts` (`careerMilestones`, `careerPath`), `waveX2/CareerPath.tsx`, `waveX2/careerPath.css`, `waveX2/careerMilestones.test.tsx`.
- Shared Home files (SigmaDot notified before editing):
  - `TrophyShelf.tsx`: mounts `<CareerPath>`, 2 lines.
  - `returnSummary.ts`: optional `milestones`, the milestone line, `milestoneTitles`.
  - `HomeLifeSection.tsx`: passes the titles map to `beginReturnSession`.

## Evidence (actual)
- Real 16-set save, 127.0.0.1:5891, 375 px, no horizontal overflow (docW 375):
  - EN: "Next stage: the Crown, 1/4 club titles" and "Career milestones · 6 earned". The six are: First set won · 4 won so far / Municipal Club champion /
    Clean sweep at Municipal Club / Broke through against Inez & Dani · 1 won in 13 sets / Mateo and you: Trusted Duo · 16 sets together, 4 won /
    Rank: Club regular.
  - RU: «Следующий этап: Корона, титулов 1/4», «Вехи карьеры · получено: 6», «Пробились против Inez & Dani · побед: 1 из 13…».
- Tests: `careerMilestones.test.tsx` has 4 tests:
  - distinct milestones and next stage across 5 career lengths;
  - led and cracked rivalries;
  - the return line, which is absent for older snapshots;
  - EN/RU shelf render.
- Checks: `tsc` clean; static lint 0 issues (939 src + 72 tests); vitest on waveX2, incrementalV02 and clubhouseTalk gave 116 files, 679 passed and 8 skipped;
  `vite build` OK, then `dist` removed.

## Limits
- Milestones are ordered as a career is told, not as a timeline: the records keep totals, not dates.
- Partner names in RU milestones use Russian names, but the existing partner return line still uses English first names (pre-existing).
- I did not add new sporting challenges, eligibility, chemistry or economy rules (these need a separate GO). Club-specific challenge identity already lives in the
  Living World circuit table, the school mentors and the clubhouse talk; this wave connects them through the path rather than duplicating them.
- No save, settlement, reward or schema change; no Atlas/HQ writes; no push.

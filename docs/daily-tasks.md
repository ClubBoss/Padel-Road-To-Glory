# Daily and weekly tasks, 30 Dec 2026

Elmar asked for daily tasks that bring a player back, plus a week's layer. Code: `careerWorld/daily.ts` (rules), `careerWorld/TaskViews.tsx` (the room's button, the sheet, the result lines). Nothing is paid for a task yet: prizes and a login streak are later decisions.

## Rules
- Open after 7 sets or with the first title. Three new tasks a day: one that adds up over sets (**build**), one feat inside a single set (**feat**), one that asks for another choice (**choice**).
- Almost all move on a lost set. An unfinished task stays; up to six wait. After an absence yesterday's three wait as well, nothing older. No streak can be broken.
- One task a day can be changed for another of the same kind.
- Week (Monday to Sunday): marks at 4, 8 and 12 finished tasks, and one larger week task.
- Every kind counts how often it was finished in the career; the sheet shows a rank at 1, 5, 15, 30, 60 and 100.
- A new career gets small targets (its first sets are one or two games long): see the three stages in `DAILY` (before 30 sets; second half of the clubs; 30 sets or more).

## Saving
`inc.world.daily`, optional. Older builds keep it untouched. It is written only when a set settles, a home drill finishes or a task is changed; until then the screen shows the same deal computed from the career (a pure function of the career, the day and what the career had). `validDaily` is strict, and an invalid world block is replaced by a fresh one, so every change here needs `daily.test.tsx` (many days, and a real career checked after every set).

## Pace seen
Two played careers of 160 Auto sets (3 and 5 sets a day): a task took 1 to 6 sets, median 2 to 4; the week task was finished in the first full week. Not tried by a person yet.

## Not built
Prizes, login streak, push notifications, tasks in the old (non Career World) profiles.

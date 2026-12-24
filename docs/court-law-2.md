# Court law 2: an Arena cup on court (Career World TEST)

Arena cups and sets during a tour used to be Quick only. In Career World TEST both can now also be played on court.
Quick stays, with the same entry, rivals and rewards. The prepared set carries `lateLiveV1: 1`; a set prepared for the
court is never also settled by Quick. Records without the mark replay as before.

## Why a new law
Under law 1 nobody missed at Arena levels. With Defend in the Overhead Cup one point lasted 64–72 s on average, and in
10 of 20 sets a point passed the 240 s recording limit, so the match could not be finished.

Law 2 = law 1 with two changes: every player gives up 6 kernel units of Agility and Control (`ARENA_PACE`), and the cup is
played to three games. Cash is that of a full cup, because the rewards must equal Quick.

## Measured (automatic play, careers of 61–115 sets)
| | law 1 | law 2 |
|---|---|---|
| Seconds per point, 18 cases of cup, tier and plan | 16–72 | 12–20 |
| Sets with a point over the limit | 11 of 180 | 0 of 180, 0 of 252 in a second run |
| Points per set | 22–45 | 23–32 |

Wins of 14 on court, Standard / Net / Defend: usual Glass 9/13/12, Overhead 6/5/2, Precision 11/10/9;
Elite Glass 11/11/6, Overhead 4/7/7, Precision 11/7/5. No plan is best everywhere and none is a certain loss.
In Quick the same careers win 0–2 of 14 Elite cups, so Elite tours are now realistic, on court only.
The cup objective is counted from the replay of the set (`liveCupObjective`), not from a drawn point.

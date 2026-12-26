# Mobile Padel & Short-Match Career Market Review

Date: 2026-12-26  
Branch: `antigravity/market-review` (base `b2d93ec6`)  
Scope: Read-only market research ahead of the closed phone playtest. No code, prices, odds, currencies, or saves were changed.

## Sources & Methodology

- **How data was collected:** Real player reviews were fetched directly from the public Apple App Store Customer Reviews RSS/JSON feed (`itunes.apple.com/<country>/rss/customerreviews/id=<appId>/sortBy=mostRecent/json`) across `us`, `gb`, `es`, `se`, `it`, `fr`, `de`, `nl`, `pt`, `mx`, `ar`, `ae`, `ca`, and `au`, plus the App Store Search API (`itunes.apple.com/search`) to inventory mobile padel games.
- **Total dataset:** **813 unique player reviews across 13 mobile sports games** (6 padel games with written reviews + 7 comparable racket/career games).
- **Mobile padel games found on the App Store (23 total across US/GB/ES/SE):**
  - *With written reviews fetched:* [Red Bull Padel: Court Legends](https://apps.apple.com/us/app/red-bull-padel-court-legends/id6747110230) (4.73★, 186 US ratings, 47 unique reviews fetched), [Virtual Padel Club](https://apps.apple.com/es/app/virtual-padel-club/id6798859732) (4.27★, 135 ES ratings, 57 reviews), [Heroes of Padel](https://apps.apple.com/us/app/heroes-of-padel/id1069637003) (2.63★, 24 US ratings, 57 reviews), [Padel Clash](https://apps.apple.com/us/app/padel-clash/id1505073546) (4.5★, 4 US ratings, 2 reviews), [Padel Pro Clash Game match 2](https://apps.apple.com/us/app/padel-pro-clash-game-match-2/id6753206095) (2.67★, 3 US ratings, 6 reviews), [Super Padel](https://apps.apple.com/us/app/super-padel/id6827090688) (3.0★, 2 US ratings, 2 reviews).
  - *No written reviews returned / 0 ratings:* Padel Wall (`id6847896500`), Padel Master: 3D Padel Game (`id6803638894`), Padel Smash (`id6814851998`), PadelPalz (`id6847127892`), Paddle Up (`id6815696529`), Padel Arena (`id6816880296`), Padel Simulator 3D (`id6827098939`), padelmiks (`id6823645017`), Padel Game (`id6744637760`), Por Tres Padel (`id6841986607`), Padelitics (`id6831653750`), Padel Kings (`id6838395205`), Por Cuatro: Arcade Padel (`id6824460050`), Padel Trix (`id6835619804`), Padel Pro (`id1633022723`), Padel Game 3D: Multiplayer (`id6821427321`), Padelbang (`id6831054817`).
- **Comparable racket & short-match career games fetched (7):**
  - [Tennis Clash](https://apps.apple.com/us/app/tennis-clash-sports-stars-game/id1346179411) (4.65★, 479,851 US ratings, 100 unique reviews fetched)
  - [Mini Tennis: Perfect Smash](https://apps.apple.com/us/app/mini-tennis-perfect-smash/id1615962417) (4.66★, 8,756 US ratings, 92 unique reviews)
  - [Retro Bowl](https://apps.apple.com/us/app/retro-bowl/id1478902583) (4.81★, 944,309 US ratings, 50 unique reviews)
  - [Golf Clash](https://apps.apple.com/us/app/golf-clash/id1089225191) (4.52★, 2,147,350 US ratings, 100 unique reviews)
  - [Tennis Manager 2026 - TOP SEED](https://apps.apple.com/us/app/tennis-manager-2026-top-seed/id1176048946) (4.57★, 863 US ratings, 100 unique reviews)
  - [Ping Pong Fury](https://apps.apple.com/us/app/ping-pong-fury-table-tennis/id1484641433) (4.72★, 38,420 US ratings, 50 unique reviews)
  - [Tennis World Open 2026](https://apps.apple.com/us/app/tennis-world-open-2026-sport/id1466062521) (4.62★, 17,602 US ratings, 150 unique reviews)
- **Sources I could NOT open (honest gaps):**
  - **Reddit** returned `HTTP Error 403: Blocked` on direct JSON fetches for `r/padel`, `r/TennisClash`, `r/GolfClash`, and `r/PingPongFury`. No Reddit quotes are used in this report.
  - **New Star Soccer** (`id498973162`) returned 0 RSS entries across `gb/us/ie/au/ca/nz`. No NSS quotes are included.
  - **Google Play** reviews and other Android-only padel games (*Padel Tens*, *Padel Battle*, *Padel Game 3D*) were not scraped; they are noted from search discovery only and excluded from review counts.

> Counts below are **unique reviews (separate player accounts)** matched inside the 813-review dataset via keyword clustering across English, Spanish, Italian, French, Portuguese, and German reviews. Quotes are verbatim excerpts.

---

## 1. Ten Patterns (Strongest First)

### Pattern 1 — Save loss, crashes, freezes & broken entry gates (116 unique reviews)
- **Games:** *Top Seed* (22), *Ping Pong Fury* (18), *Golf Clash* (16), *Tennis World Open* (15), *Virtual Padel Club* (13 matched; separately 14 won't-open/crash after update and 3 save-loss), *Mini Tennis* (12), *Tennis Clash* (9), *Red Bull Padel: Court Legends* (8 matched; across all 47 reviews, 11 mention age-gate lockouts and 3 mention tutorial-stuck), *Heroes of Padel* (1), *Padel Clash* (1), *Padel Pro Clash Game match 2* (1).
- **What players say:**
  - *Padel Pro Clash Game match 2*, `NvHz_11` (4★ ES, 2026-02-04, [App Store ES](https://apps.apple.com/es/app/id6753206095?see-all=reviews)): `"yo juego ahora me meto mañana, y pierdo todo lo que he conseguido"`
  - *Virtual Padel Club*, `.niiiii` (1★ ES, 2026-10-02, [App Store ES](https://apps.apple.com/es/app/id6798859732?see-all=reviews)): `"Cada vez que cierro el juego, se quitan los progresos"`
  - *Virtual Padel Club*, `jimcrak` (5★ FR, 2026-11-16, [App Store FR](https://apps.apple.com/fr/app/id6798859732?see-all=reviews)): `"sans faire exprès j’ai supprimé l’appli de mon téléphone , impossible de retrouver mon compte"`
  - *Golf Clash*, `JyeJye88` (1★ AU, 2025-12-02, [App Store AU](https://apps.apple.com/au/app/id1089225191?see-all=reviews)): `"Reset app, same outcome. Deleted app, re-installed. Now my $30 I spent isn’t registered and I have to start all over again."`
  - *Red Bull Padel: Court Legends*, `Blas de Lezo1` (2★ ES, 2026-07-23, [App Store ES](https://apps.apple.com/es/app/id6747110230?see-all=reviews)): `"Nada más entrar es como que sigo en el tutorial la flecha del tutorial me indica que solo puedo Jugar liga amistosa y ya está."`
- **Conclusion:** Losing a career after closing the browser/app or getting stuck in a forced tutorial step destroys trust immediately — faster than any balance issue.

### Pattern 2 — Pay-to-win walls & gear-gap resentment (73 unique reviews)
- **Games:** *Golf Clash* (18), *Mini Tennis* (17), *Tennis Clash* (16), *Top Seed* (9), *Ping Pong Fury* (9), others (4).
- **What players say:**
  - *Mini Tennis*, `Parkloe` (3★ AU, 2024-02-13, [App Store AU](https://apps.apple.com/au/app/id1615962417?see-all=reviews)): `"Until you level up and start playing the higher levels it just becomes a ‘pay to win game’ you will loose every game unless you spend $30 on better gear."`
  - *Tennis Clash*, `chasekoda` (2★ US, 2026-11-13, [App Store US](https://apps.apple.com/us/app/id1346179411?see-all=reviews)): `"once you start leveling up you will constantly face people who have much higher stats than you that make it impossible to enjoy the game."`
  - *Tennis Clash*, `Tyrus_takemethere` (2★ US, 2026-12-04, [App Store US](https://apps.apple.com/us/app/id1346179411?see-all=reviews)): `"I just want to enjoy good competition and receive good items because I WON"`
  - *Golf Clash*, `This game dumbb` (1★ CA, 2026-10-10, [App Store CA](https://apps.apple.com/ca/app/id1089225191?see-all=reviews)): `"It’s fun at first when everyone new and not paying to win. But as soon as you start moving up everyone spend real money to get upgraded balls and clubs…"`
- **Conclusion:** Keeping our career 100% free with zero paid competitive gear is a massive market differentiator — players actively abandon top-grossing competitors over this exact moment.

### Pattern 3 — Clunky, insensitive, or unresponsive touch controls (72 unique reviews)
- **Games:** *Heroes of Padel* (23), *Tennis World Open* (22), *Mini Tennis* (7), *Red Bull Padel: Court Legends* (5), *Ping Pong Fury* (5), others (10).
- **What players say:**
  - *Red Bull Padel: Court Legends*, `Mxnv93` (2★ US, 2026-05-29, [App Store US](https://apps.apple.com/us/app/id6747110230?see-all=reviews)): `"swing timing and moving your players around feels clunky and sluggish"`
  - *Heroes of Padel*, `Rodoxx!!` (2★ AR, 2026-02-07, [App Store AR](https://apps.apple.com/ar/app/id1069637003?see-all=reviews)): `"el stick se mueve muy sensible y es muy brusco y los golpes son muy raros tambien"`
  - *Heroes of Padel*, `Tanque14` (1★ IT, 2024-12-07, [App Store IT](https://apps.apple.com/it/app/id1069637003?see-all=reviews)): `"risulta impossibile capire come colpire la pallina ed i movimenti spesso non sono precisi."`
  - *Padel Pro Clash Game match 2*, `pibipimba` (1★ ES, 2026-05-11, [App Store ES](https://apps.apple.com/es/app/id6753206095?see-all=reviews)): `"Los movimientos van lentos, el personaje tarda en reaccionar y la jugabilidad se siente rara y poco fluida."`
  - *Tennis World Open*, `I REALLY HATE LUDO KING` (5★ GB, [App Store GB](https://apps.apple.com/gb/app/id1466062521?see-all=reviews)): `"When you swipe to aim, it has not recognise that you have swiped, which causes my player to miss the shot."`
  - *Contrast (praise)* — *Tennis Clash*, `Dylan J smuge` (4★ US, 2026-12-16, [App Store US](https://apps.apple.com/us/app/id1346179411?see-all=reviews)): `"The controls work great and the sound and visuals are very nice."`
- **Conclusion:** In racket games on phones, control feel is the #1 padel-specific failure mode (*Heroes of Padel* sits at 2.63★ largely because of it). Responsive movement and legible aim beat extra shot complexity.

### Pattern 4 — Sudden difficulty walls & "rigged" feel (68 unique reviews)
- **Games:** *Mini Tennis* (24), *Golf Clash* (13), *Top Seed* (12), *Tennis Clash* (11), *Ping Pong Fury* (5), others (3).
- **What players say:**
  - *Mini Tennis*, `Vipey22` (2★ AU, 2023-04-22, [App Store AU](https://apps.apple.com/au/app/id1615962417?see-all=reviews)): `"After you win few matches all your opponents are almost double your level. Almost impossible to win."`
  - *Tennis Clash*, `Dionysus23` (1★ US, 2026-11-12, [App Store US](https://apps.apple.com/us/app/id1346179411?see-all=reviews)): `"It was fun for what it’s worth, but far too rigged and artificially designed to manufacture friction, frustration, and you pulling out your wallet."`
  - *Top Seed*, `Morg Thom` (4★ GB, 2018-08-10, [App Store GB](https://apps.apple.com/gb/app/id1176048946?see-all=reviews)): `"when I get towards the 50/55 rated which is about rank 500 it gets very hard and repetitive. The training gets too expensive so do the staff from level 3 onwards."`
  - *Mini Tennis*, `mateitsjake` (2★ AU, 2025-02-18, [App Store AU](https://apps.apple.com/au/app/id1615962417?see-all=reviews)): `"Why tf do I lose on unforced errors so much? Full stamina, perfectly timed shots, and I lose all my matches solely on them."`
- **Conclusion:** Even in a single-player free game, unexplained losing streaks or a sudden mid-career wall make players assume the game is unfair.

### Pattern 5 — Reading the ball, lob physics & court obstruction (62 unique reviews)
- **Games:** *Tennis World Open* (16), *Mini Tennis* (14), *Ping Pong Fury* (8), *Golf Clash* (7), *Red Bull Padel: Court Legends* (6), others (11).
- **What players say (padel-specific lob pain in 5 separate Red Bull Padel reviews):**
  - *Red Bull Padel: Court Legends*, `Jaaviiloppez` (3★ ES, 2026-05-28, [App Store ES](https://apps.apple.com/es/app/id6747110230?see-all=reviews)): `"lo que es penoso que uno de los golpes mas importantes en el padel como es el globo este nerfeado a niveles impresionantes. Cualquier jugador en la red llega a un globo que acaba en final de la pista"`
  - *Red Bull Padel: Court Legends*, `David Montero` (4★ ES, 2026-06-08, [App Store ES](https://apps.apple.com/es/app/id6747110230?see-all=reviews)): `"La verja superior tapa parte de la pista y no deja mover los jugadores por la pista... Por otro lado, la forma de lanzar los globos es mejorable."`
  - *Red Bull Padel: Court Legends*, `Poleylor` (4★ ES, 2026-06-28, [App Store ES](https://apps.apple.com/es/app/id6747110230?see-all=reviews)): `"el movimiento para hacer los globos es bastante mejorable"`
  - *Mini Tennis*, `Joey1111117543` (4★ AU, 2024-08-27, [App Store AU](https://apps.apple.com/au/app/id1615962417?see-all=reviews)): `"Also the lob system isn’t consistent. Would love to see that fixed also"`
  - *Top Seed*, `ChrisR36` (5★ GB, 2019-01-15, [App Store GB](https://apps.apple.com/gb/app/id1176048946?see-all=reviews)): `"the 2d representation of the match is that it’s way too fast to take in what’s going on, even on the slower setting, it makes my eyes hurt."`
- **Conclusion:** Padel players specifically judge a game by whether **lobs beat the net** and whether the glass/fence never obscures ball reading.

### Pattern 6 — AI feel: dumb partner, "on rails" agency, or unfair/disguised bots (57 unique reviews)
- **Games:** *Mini Tennis* (23), *Ping Pong Fury* (14), *Golf Clash* (5), *Tennis World Open* (5), *Top Seed* (4), plus *Heroes of Padel* and *Red Bull Padel*.
- **What players say:**
  - *Heroes of Padel*, `DylanNEG` (1★ GB, 2025-11-24, [App Store GB](https://apps.apple.com/gb/app/id1069637003?see-all=reviews)): `"The AI on my team runs to dumb positions constantly even after upgrading them and the opposite AI will either return shots that they shouldn't or it will just completely ignore the ball and let you win the point. This makes the points you do get feel totally unrewarding and the points you don't get feel like it had nothing to do with you"`
  - *Red Bull Padel: Court Legends*, `Jfrankz7` (2★ ES, 2026-08-27, [App Store ES](https://apps.apple.com/es/app/id6747110230?see-all=reviews)): `"When you actually get to play the game everything feels on rails. I don’t feel like I earned my wins. It’s just not fun."`
  - *Mini Tennis*, `hsvjdjdvbkddj` (2★ AU, 2025-03-13, [App Store AU](https://apps.apple.com/au/app/id1615962417?see-all=reviews)): `"Computer player starts moving toward where you’re going to hit the ball before you hit the ball."`
  - *Ping Pong Fury*, `Gmash94` (3★ GB, 2021-08-29, [App Store GB](https://apps.apple.com/gb/app/id1484641433?see-all=reviews)): `"These bots are silly good and really difficult to beat from elite 1 upwards."`
- **Conclusion:** In 2v2 padel, **partner competence** and **felt player agency** (neither "on rails" nor losing because your partner wandered off) define whether wins feel earned.

### Pattern 7 — Cases, chests, packs & disappointing duplicates (53 unique reviews)
- **Games:** *Mini Tennis* (15), *Ping Pong Fury* (9), *Tennis Clash* (8), *Tennis World Open* (7), *Golf Clash* (6), others (8).
- **What players say:**
  - *Ping Pong Fury*, `TheStandingHippo` (5★ GB, 2023-08-21, [App Store GB](https://apps.apple.com/gb/app/id1484641433?see-all=reviews)): `"when we max out an item, can we make it that the item doesn’t appear in pods anymore or you get coins for the duplicate or something?"`
  - *Ping Pong Fury*, `Yiudontkkowme` (3★ GB, 2022-04-20, [App Store GB](https://apps.apple.com/gb/app/id1484641433?see-all=reviews)): `"Opened several pods and barely get anything useful."`
  - *Tennis Clash*, `calebbed` (1★ US, 2026-12-13, [App Store US](https://apps.apple.com/us/app/id1346179411?see-all=reviews)): `"the mini games you can play to win upgrade cards and coins are rigged to make you spend money."`
  - *Golf Clash*, `Just-Dogg` (3★ AU, 2026-07-17, [App Store AU](https://apps.apple.com/au/app/id1089225191?see-all=reviews)): `"The sheer amount of time to upgrade is rediculous"`
- **Conclusion:** Players love opening earned rewards, and immediately resent pods/cases that feel stingy, slow, or waste maxed-out duplicates.

### Pattern 8 — Repetition, "too easy" stretches & late-game economy bloat (46 unique reviews)
- **Games:** *Tennis World Open* (16), *Mini Tennis* (10), *Ping Pong Fury* (9), *Top Seed* (4), *Heroes of Padel* (2), *Golf Clash* (2), *Virtual Padel Club* (2 economy-cost complaints: `baltaaa.` in Spanish, `DylanDC9` in French), *Red Bull Padel* (1), *Tennis Clash* (1).
- **What players say:**
  - *Tennis World Open*, `ossie26` (3★ GB, [App Store GB](https://apps.apple.com/gb/app/id1466062521?see-all=reviews)): `"completed all grand slams without losing a game or set so it becomes very repetitive."`
  - *Ping Pong Fury*, `mans a scammer` (3★ GB, 2021-03-27, [App Store GB](https://apps.apple.com/gb/app/id1484641433?see-all=reviews)): `"They’re easy and predictable and it becomes boring."`
  - *Virtual Padel Club*, `baltaaa.` (2★ AR, 2026-11-09, [App Store AR](https://apps.apple.com/ar/app/id6798859732?see-all=reviews)): `"Como puede mi club generar 600k por semana y tener que reparar las canchas me sale 31 millones."`
  - *Virtual Padel Club*, `DylanDC9` (4★ FR, 2026-12-09, [App Store FR](https://apps.apple.com/fr/app/id6798859732?see-all=reviews)): `"Un terrain de Padel a 35 millions c’est exagérer."`
- **Conclusion:** Careers lose players at both ends: **zero challenge** ("never lost a set") and **runaway late-career costs**.

### Pattern 9 — Energy/wait timers & forced ads cutting short sessions (29 timer + 36 ad reviews)
- **Games:** *Energy timers:* *Red Bull Padel* (6 separate players mentioning energy/wait limits), *Tennis Clash* (5), *Tennis World Open* (5), *Top Seed* (3), *Ping Pong Fury* (3), others (7). *Ads:* *Tennis Clash* (12), *Tennis World Open* (6), *Mini Tennis* (4), *Ping Pong Fury* (4), *Heroes of Padel* (3), others (7).
- **What players say:**
  - *Red Bull Padel: Court Legends*, `Moli6164` (1★ ES, 2026-12-08, [App Store ES](https://apps.apple.com/es/app/id6747110230?see-all=reviews)): `"si al jugas 4 o 5 partidos tengo que esperar pues ya no tiene gracia y se quitan las ganas de jugar."`
  - *Red Bull Padel: Court Legends*, `cmsc1989` (1★ ES, 2026-08-04, [App Store ES](https://apps.apple.com/es/app/id6747110230?see-all=reviews)): `"Te da muy poca energía por lo que en 5-10mins se acabó el poder jugar…"`
  - *Red Bull Padel: Court Legends*, `CarlesGb` (1★ ES, 2026-05-29, [App Store ES](https://apps.apple.com/es/app/id6747110230?see-all=reviews)): `"solo quieren que juegues un partido de menos de un minuto cada 6 horas"`
  - *Top Seed*, `Supercellgamers2013` (1★ US, 2023-06-18, [App Store US](https://apps.apple.com/us/app/id1176048946?see-all=reviews)): `"Get rid of the energy mechanic. Forget pay to win, this is pay to play."`
  - *Heroes of Padel*, `DylanNEG` (1★ GB, 2025-11-24, [App Store GB](https://apps.apple.com/gb/app/id1069637003?see-all=reviews)): `"had to turn wifi and data off so I didn't get constantly harassed with spam ads."`
- **Conclusion:** Players are deeply hostile to artificial wait timers and forced video ads — especially in padel games where sessions are already scarce.

### Pattern 10 — What makes players LOVE & return tomorrow (plus missing basics: practice area, left-handedness, phone heat) (314 positive + 11 accessibility/device reviews)
- **What players praise (love & retention hooks):**
  - *Retro Bowl*, `Jqeirfijortegoujgterou` (5★ AU, 2026-10-27, [App Store AU](https://apps.apple.com/au/app/id1478902583?see-all=reviews)): `"I love no adds, reasons why, it has no adds... it’s so easy to play, without defense... No money gaining, just playing."`
  - *Retro Bowl*, `RolandJHMather` (5★ AU, 2026-10-01, [App Store AU](https://apps.apple.com/au/app/id1478902583?see-all=reviews)): `"Why is something so simple so enjoyable and re-playable?! I have no idea but 25 multi year campaigns... and I’m still hooked."`
  - *Retro Bowl*, `Ai unfair` (5★ AU, 2026-06-03, [App Store AU](https://apps.apple.com/au/app/id1478902583?see-all=reviews)): `"One cool detail is the hall of fame. I played for about 2 weeks straight and my quarterback retired :( so I decided to put him into the hall of fame"`
  - *Virtual Padel Club*, `Pedro J04` (5★ ES, 2026-11-02, [App Store ES](https://apps.apple.com/es/app/id6798859732?see-all=reviews)): `"apenas tiene anuncios (únicamente voluntarios)... además no tienes que estar todo el día encima de él como otros juegos, puedes ir echándole un vistazo de vez en cuando y listo"`
  - *Virtual Padel Club*, `jorgehgeorge` (5★ ES, 2026-12-22, [App Store ES](https://apps.apple.com/es/app/id6798859732?see-all=reviews)): `"Sin pagos, ni publicidad. Consigues dinero mientras no juegas"`
- **Missing basics players call out:**
  - *Heroes of Padel*, `SlimDog one` (1★ IT, 2019-12-13, [App Store IT](https://apps.apple.com/it/app/id1069637003?see-all=reviews)): `"non c’è neanche una area allenamento per fare esperienza"` (no practice area to learn)
  - *Heroes of Padel*, `manubotte` (3★ AR, 2022-09-29, [App Store AR](https://apps.apple.com/ar/app/id1069637003?see-all=reviews)): `"soy zurda y me gustaría poder elegir la mano"`
  - *Red Bull Padel: Court Legends*, `antoniomx48` (4★ ES, 2026-05-28, [App Store ES](https://apps.apple.com/es/app/id6747110230?see-all=reviews)): `"Se calienta mucho el móvil, y gasta toda la batería"` (1 of 6 separate players mentioning heat/battery on iOS)
- **Conclusion:** Players stay for weeks when matches are short, ad-free, respect offline time, and build **personal career memory** (records, trophies, Hall of Fame) — not dailies or energy traps.

---

## 2. Do We Already Handle Each Pattern?

| # | Pattern | Status in Career World | Exact file / doc | Gap / Risk to watch |
|---|---|---|---|---|
| 1 | Save loss, crashes, entry gates | **PARTIAL (GAP on backup)** | `docs/release-build.md`, `docs/diminishing-returns-audit.md` | Save lives in one browser only; clearing site data or Add-to-Home-Screen loses the career. No export/import save file or account yet. |
| 2 | Pay-to-win walls | **HANDLED** | `docs/CURRENT_STATE.md` (B+ economy, D32 v2), `docs/kit-law-1.md` | Complete free career; zero paid cases or payment SDKs. |
| 3 | Clunky touch controls | **MOSTLY HANDLED (hint mismatch)** | `docs/depth-law-1.md` (`joystick.ts` thumb rules), `docs/comfort.md` (`controlMode.ts`), `src/experimental/careerWorld/firstTouch.tsx` | **Gap:** `firstTouch.tsx` line 44 still reads `"Up: hard. Down: high lob"`, contradicting `aimGuide.tsx` (diagonals) and `docs/diminishing-returns-audit.md` (straight up loses points). Comfort of 60 px leash still unverified on real phones. |
| 4 | Difficulty walls & "rigged" feel | **PARTIAL (Club 2 wall)** | `docs/court-law-1.md`, `docs/career-world-handoff.md` (`closestSet.test.tsx`, `coach.ts`), `docs/whole-court-1.md` | **Gap:** `docs/career-world-handoff.md` explicitly records that **Camila & Diego (Club 2 champion)** is harder than Clubs 3 and 4 on Standard (31% Auto, 16/60 Standard vs 27/60 Defence). |
| 5 | Ball reading, lobs & wall obstruction | **MOSTLY HANDLED** | `docs/aim-and-elements.md` (`aimForecast.ts`), `docs/place-law-1.md`, `docs/court-spectacle.md` | Honest green/red landing zone forecast + lob beats net-camping rivals (`place-law-1.md`). Needs real-phone thumb occlusion check. |
| 6 | AI partner & agency | **HANDLED (needs human feel check)** | `docs/kit-law-1.md` (`MATE_STEP`), `docs/comfort.md` (`controlMode.ts`: Auto/Assisted/Manual), `docs/court-law-1.md` | Partner tracks dressed Alex (-60 to +40 rating), keeps the plan when you play by hand. Manual mode exists. Still needs human playtest to prove wins feel earned. |
| 7 | Cases, chests & duplicates | **HANDLED** | `src/experimental/careerWorld/sealedCases.ts`, `docs/career-world-handoff.md` (`CaseHero`, rarity plates, Cash duplicate compensation) | Earned PP cases stay closed until opened; duplicates pay Cash. Note: verify testers understand PP (`3/12 PP`) vs earned cases. |
| 8 | Repetition, too easy / late grind | **PARTIAL** | `src/experimental/careerWorld/rivalStars.ts`, `docs/depth-law-1.md`, `docs/career-world-handoff.md` (life/sponsors/voices) | Rival stars and post-Crown Tour growth exist, **but** `docs/career-world-handoff.md` flags long late-career deed gaps (up to 43–56 sets) and expensive next home (~1.7× Cash at set 300). |
| 9 | Energy timers & forced ads | **HANDLED** | `docs/CURRENT_STATE.md` | Zero match energy caps, zero forced ads. Matches are repeatable at will; home drill queue is optional and free. |
| 10 | First 10 min, practice, left-hand, heat, return hook | **PARTIAL (GAP on practice drill)** | `src/experimental/careerWorld/opening.ts`, `src/experimental/careerWorld/morning.tsx`, `docs/comfort.md` (left-hand aim, calm motion, bigger text), `docs/diminishing-returns-audit.md` (`CourtSharpness`) | Left-hand aim (`aimOnLeft`), dynamic sharpness, morning partner greeting, clock-of-phone lighting, and `+$217, 8 h` bank preview exist. **Gap:** no 30-second free rally/lob practice court reachable on demand from Pause/Match; no one-tap save backup. |

---

## 3. Five Best Changes Before / Right After the Closed Test

All five use zero new currencies and zero paid features.

1. **One-tap Save Backup & Restore file (JSON export/import)**
   - *What the player will see:* Two simple buttons in Settings (`Save career file` / `Restore career file`) with one sentence warning that browser saves live on this device.
   - *Why it should work:* Directly removes the #1 trust-killer across our market data (Pattern 1: 4 separate padel reviewers lost progress on reload/reinstall) and the explicit risk in `docs/release-build.md`.
   - *Effort:* **Medium**
   - *How to check with 8 testers:* Have 2 testers export their career after Set 3, clear site data (or open an incognito/home-screen window), restore the file, and verify their exact coins, gear, and match count return intact.

2. **Align `firstTouch.tsx` aim legend with diagonal corners & the green/red forecast**
   - *What the player will see:* Replace `"Up: hard. Down: high lob"` in `src/experimental/careerWorld/firstTouch.tsx` with a short diagonal cue matching `aimGuide.tsx` (e.g., `"Drag to a corner: drive. Down: lob"`), pointing attention to the green open-space area.
   - *Why it should work:* Prevents teaching newcomers the straight-up drag that our own measurements (`docs/diminishing-returns-audit.md`) proved loses points, and directly addresses touch-aim clarity (Patterns 3 & 5).
   - *Effort:* **Small**
   - *How to check with 8 testers:* Watch their first 3 matches silently; check whether ≥6 of 8 hold diagonal aims rather than straight-up drags and understand why the zone turns red vs green.

3. **Smooth or clearly telegraph the Club 2 champion wall (Camila & Diego)**
   - *What the player will see:* After 2 losses to Camila & Diego on Standard, the coach line explicitly contrasts the pair's scouted style with the unplayed plan (e.g., Defence) — and optionally soften Club 2 under a new court-law mark (Owner approval needed for any rule change).
   - *Why it should work:* Eliminates the premature "brick wall" spike where Club 2 currently punishes Standard harder than Clubs 3 and 4 (Pattern 4; documented in `docs/career-world-handoff.md`).
   - *Effort:* **Small** (early coach nudge) / **Medium** (balance law mark)
   - *How to check with 8 testers:* Track how many testers hit a 3+ losing streak at Club 2, whether they switch plan without prompting, and whether anyone expresses "this feels rigged."

4. **Add a 30-second, zero-stakes "Practice Rally" court button (from Match / Pause)**
   - *What the player will see:* One quiet button (`Practice`) that opens a free rally drill with no score, no rewards, and instant exit — letting players test Manual movement, diagonal drives, and lobs against the glass before a title set.
   - *Why it should work:* Directly answers *Heroes of Padel*'s missing-practice-area complaint and *Red Bull Padel*'s lob frustration (Patterns 3, 5, 10) without changing progression or economy.
   - *Effort:* **Medium**
   - *How to check with 8 testers:* Count how many testers open Practice before or after their first loss, and ask if lobs and glass rebounds felt clearer afterward.

5. **Close-of-session "Tomorrow's goal" & Career Record snapshot on Result/Home**
   - *What the player will see:* When a player returns to Home after finishing a set (or collects their bank), pair the existing empty-bank preview (`+$217, 8 h`) and `morning.tsx` partner line with one compact career milestone progress line (next title/cup or rival star, plus Hall-of-Fame-style best set/streak).
   - *Why it should work:* Copies the exact retention hook praised in *Retro Bowl* (multi-season legacy & records) and *Virtual Padel Club* (calm offline income without babysitting) — Pattern 10 — using only data we already save.
   - *Effort:* **Small**
   - *How to check with 8 testers:* At the end of Day 1, ask what they plan to do next session; check unprompted Day-2 return count out of 8.

---

## 4. Eight Questions for Our 8 Closed-Test Players

| # | Question to ask testers | Answer that would change our plan |
|---|---|---|
| 1 | *"In your first match, did you try touching the court — and did you understand what dragging left vs right does?"* | If ≥4 of 8 miss the right thumb aim or drag straight up and complain it misses, rework the first-touch overlay and aim sensitivity before launch. |
| 2 | *"When you tried a lob over the rivals at the net, did it behave how a real padel lob should?"* | If testers report lobs feel weak, short, or hard to trigger (echoing *Red Bull Padel*), tune lob height/throw threshold in a new court-law mark. |
| 3 | *"Did your partner feel helpful, too strong, or frustrating — and did you feel like you earned your wins?"* | If players feel carried or "on rails" (like *Red Bull Padel*'s negative reviews), dial back Auto/Assisted takeover or highlight the player's own winning shot more clearly. |
| 4 | *"Was there a match or club where you suddenly hit a wall and felt stuck? What did you try?"* | If ≥3 of 8 stall specifically at Club 2 (Camila & Diego) without noticing plan switching, prioritize softening Club 2 and surfacing the counter-plan tip sooner. |
| 5 | *"Did opening cases and wearing gear feel exciting, or did duplicates/PP costs feel confusing?"* | If testers misunderstand `3/12 PP`, ignore closed cases, or call duplicates useless, simplify the case progress bar and make duplicate Cash payouts louder. |
| 6 | *"Did you notice yourself doing the same thing over and over? When did energy or interest dip?"* | If boredom hits before Club 4 (not just late career), prioritize varied match situations/drills before polishing post-Crown rewards. |
| 7 | *"Did your phone get warm, drain fast, or drop frames during a full set?"* | If ≥2 of 8 report heat/lag (a top *Red Bull Padel* iOS complaint), lower default particle/spectator load and trigger `CourtSharpness` more aggressively. |
| 8 | *"Without being reminded, what made you come back (or not come back) the next day?"* | If <3 of 8 return voluntarily on Day 2, rethink the session-end hook (bank preview, rival cliffhanger, story beat) before adding more mid/late-game systems. |

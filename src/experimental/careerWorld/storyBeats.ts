import type { Pair } from './lessons';

/**
 * The story, one line at a time. Chapters 1 to 7 hold every word of the approved “Unfinished Final”; the lines marked `added`
 * bring in the town that lives by padel, the raffle racket and the lost pair (owner, 25 Dec 2026). storyBeats.test.ts joins the
 * approved lines back together and compares them. New lines are written in English first, so both languages show the English one.
 */
export type Who = 'rosa' | 'maestro' | 'elena' | 'nora' | 'mia' | 'leo' | 'sofia' | 'lucas' | 'marco' | 'helena' | 'mateo' | 'sam' | 'girl';
/** An object the line is about: the noticeboard with the photo, its blank score, the invitation as far as it is
 * signed, the page with the player's own titles, the score that was filled in at last, or a newcomer's first card.
 * `duck0` to `duck3`: the raffle racket with more and more of its sticker lifted. */
export type Prop = 'duck0' | 'duck1' | 'duck2' | 'duck3' | 'paper' | 'pair' | 'closed' | 'ticket' | 'weight' | 'board' | 'score' | 'invitation' | 'signed' | 'page' | 'filled' | 'newcomer';
export type Beat = Readonly<{ who: readonly Who[]; prop?: Prop; /** Told in another place than its chapter. */ place?: 'bakery'; /** Not part of the approved chapter text. */ added?: true; text: Pair }>;
const add = (who: readonly Who[], text: string, more: Partial<Pick<Beat, 'prop' | 'place'>> = {}): Beat => ({ who, ...more, added: true, text: [text, text] });
export const NAMES: Readonly<Record<Who, Pair>> = { rosa: ['Rosa', 'Роза'], maestro: ['The Maestro', 'Маэстро'], elena: ['Elena', 'Елена'], nora: ['Nora', 'Нора'], mia: ['Mia', 'Миа'], leo: ['Leo', 'Лео'], sofia: ['Sofia', 'София'], lucas: ['Lucas', 'Лукас'], marco: ['Marco', 'Марко'], helena: ['Helena', 'Хелена'], mateo: ['Mateo', 'Матео'], sam: ['Sam', 'Сэм'], girl: ['Newcomer', 'Новенькая'] };
/** Which club each chapter stands in, and who greets the player on its card. */
export const CHAPTER_CLUB = [0, 0, 1, 2, 3, 3, 3, 0, 1, 2, 0, 0] as const;
export const CHAPTER_FACE: readonly Who[] = ['elena', 'nora', 'sofia', 'lucas', 'marco', 'elena', 'mateo', 'nora', 'maestro', 'sofia', 'elena', 'rosa'];

export const BEATS: readonly (readonly Beat[])[] = [
  [
    add(['rosa'], 'In this town the bakery opens after the morning match, and the news starts with the score.', { place: 'bakery' }),
    add(['rosa'], 'You came for bread. “Congratulations,” says Rosa. “You have won the raffle.”', { place: 'bakery' }),
    add([], 'The prize is a padel racket. It is pink. There is a duck on it.', { prop: 'duck0', place: 'bakery' }),
    add(['elena'], 'Elena looks at the duck a little too long. “It has a sweet spot,” she says. “Somewhere. I’ll lend you one of ours.”', { prop: 'duck0' }),
    { who: ['elena'], prop: 'board', text: ['You want your own name on the board. Elena pins it beside an old doubles photo with a blank final score.', 'Ты хочешь увидеть своё имя на доске клуба. Елена прикрепляет его рядом со старым фото пары, где пустует клетка финального счёта.'] },
    { who: ['elena'], prop: 'score', text: ['“Not a printing error,” she says. “Let’s get you through a set first.”', '«Не опечатка, — говорит она. — Сначала сыграем сет».'] },
  ],
  [
    add([], 'You are on the front page. The weather is on page seven.', { prop: 'paper' }),
    { who: ['mia', 'leo'], text: ['Your first win earns you a place at the club. Mia and Leo congratulate you, then argue about whose turn it is to sweep.', 'Первая победа даёт тебе место в клубе. Миа и Лео поздравляют тебя и спорят, чья очередь подметать корт.'] },
    { who: ['nora'], prop: 'board', text: ['Nora notices the photo. “Elena used to play with Marco. Ask why there’s only one signature.”', 'Нора замечает фото: «Елена играла с Марко. Спроси, почему подпись только одна».'] },
    { who: ['nora'], text: ['Inez and Dani still hold the club title.', 'Титул клуба всё ещё у Инес и Дани.'] },
    add(['rosa'], 'Rosa keeps the end piece of the bread for you. “For winners,” she says. “An old rule of the house.”', { place: 'bakery' }),
  ],
  [
    { who: ['sofia'], text: ['The club title opens the regional circuit. Sofia offers a trial set: “I return everything except borrowed lunchboxes.”', 'Титул клуба открывает региональный этап. София предлагает пробный сет: «Возвращаю всё, кроме одолженных контейнеров с обедом».'] },
    { who: [], prop: 'invitation', text: ['An archivist recognizes the photo: Marco signed the invitation to the final. Elena didn’t.', 'Архивариус узнаёт снимок: Марко подписал приглашение на финал. Елена — нет.'] },
    add(['sofia'], 'At home a corner of the duck has come loose. “A painted wave,” says Sofia. “That is the old Tide mark. Ask Elena.”', { prop: 'duck1' }),
    add(['elena'], 'Elena says she has to sweep the court. The court was swept this morning.'),
  ],
  [
    { who: ['lucas'], text: ['At the Coastal Masters, Lucas finds the old match notes. Elena hid a sore wrist; Marco called for attacks. Neither asked.', 'У Прибрежных мастеров Лукас находит старые записи. Елена скрывала боль в запястье. Марко звал в атаку. Никто не спросил другого.'] },
    { who: ['elena'], text: ['“A whole notebook of tactics,” Elena says, “and not one sensible conversation.”', '«Целая тетрадь тактики, — говорит Елена, — и ни одного нормального разговора».'] },
    { who: ['lucas'], text: ['The other Elena on the Coastal Masters roster is her namesake.', 'Другая Елена в составе Прибрежных мастеров — её тёзка.'] },
    add(['nora', 'sam'], 'Everybody knows the legend: the best pair in the world vanished on the morning of the final. Nora says a curse. Sam says dolphins.'),
    add(['lucas'], 'In the oldest notebook Lucas finds four marks and three words: “They never came.” Two of the marks are on your racket.', { prop: 'duck2' }),
  ],
  [
    { who: ['marco', 'helena'], prop: 'invitation', text: ['Marco, now paired with Helena, sends a note. He withdrew because Elena couldn’t play safely.', 'Марко, теперь в паре с Хеленой, присылает записку. Он снялся, когда Елена не могла играть без риска.'] },
    { who: ['elena'], prop: 'score', text: ['That blank score was a final they never played, not a loss. “Play your final, not ours,” says Elena.', 'Пустой счёт — несостоявшийся финал, а не поражение. «Сыграй свой финал, не наш», — говорит Елена.'] },
    add(['marco'], '“Ours was not the first empty square,” Marco writes below. “There is an older one at the Arena. Nobody can explain it.”'),
  ],
  [
    { who: ['marco', 'helena'], text: ['You won the Arena title.', 'Ты завоевал титул Арены.'] },
    { who: ['elena', 'marco'], prop: 'signed', text: ['Marco and Helena congratulate your pair. At the board, Elena and Marco both sign the old invitation.', 'Марко и Хелена поздравляют вашу пару, а у доски Елена и Марко вместе подписывают старое приглашение.'] },
    { who: ['elena'], text: ['Your result goes on the new board. Three Arena cups await.', 'Твой результат — на новой доске. Впереди три кубка Арены.'] },
    add([], 'At the Arena hangs a photo of the lost pair. One of the shadows is bent almost to the floor. “Damaged,” says the guide.', { prop: 'pair' }),
  ],
  [
    { who: ['elena'], text: ['All three cups are yours. Elena replaces the photo with a blank page for future matches.', 'Все три кубка твои. Елена меняет фото на чистую страницу для будущих матчей.'] },
    { who: ['mateo', 'sofia'], text: ['Mateo suggests a smash contest; Sofia says the winner buys tea.', 'Матео предлагает конкурс смэшей, София говорит: «Победитель покупает чай».'] },
    { who: ['sofia'], text: ['The next tour is yours to choose.', 'Какой тур сыграть дальше, решаешь ты.'] },
    add([], 'That evening the duck comes off in your hand. All four marks. The racket of the lost pair has been on your wall from the start.', { prop: 'duck3' }),
  ],
  // Book two: the lost pair. Rewritten on 25 Dec 2026 with the raffle racket; lines kept from the first version still have both languages.
  [
    add([], 'You stick the duck back on, a little crooked. Somebody takes a photo. By Friday the whole world has seen it.', { prop: 'duck3' }),
    add(['nora', 'sam'], 'Your first World League win, and there are rubber ducks in the stands. “I only came for the padel,” says Nora. She is holding two.'),
    add(['elena'], 'Elena does not laugh. “Could you turn it to the wall?” she asks. “At least on Sundays.”'),
    add(['elena'], '“You know whose racket it is.” — “I know whose it was,” says Elena, and that is all she says.'),
  ],
  [
    add(['maestro'], 'The Open Cup is yours, but the cameras are looking the other way. A man in a white shirt says he is the lost champion.'),
    add(['maestro'], 'He has brought his life story. Both volumes.'),
    add(['maestro'], 'You show him the racket. “Ah, the duck,” he says. “A printing error.”', { prop: 'duck3' }),
    add(['rosa'], 'Behind you Rosa drops a tray of rolls. In all these years she has never dropped a tray.'),
  ],
  [
    { who: ['sofia'], prop: 'page', text: ['The Regional Cup is home. Sofia fills it with tea before anyone can stop her.', 'Региональный кубок дома. София наливает в него чай раньше, чем её успевают остановить.'] },
    add(['maestro', 'lucas'], 'The Maestro retells the lost final point by point. “Beautiful,” says Lucas. “It was never played.”'),
    { who: ['marco', 'elena'], text: ['“How is the wrist?” asks Marco. That question took him years. “Good for one set,” says Elena.', '«Как запястье?» — спрашивает Марко. На этот вопрос ушли годы. «На один сет хватит», — отвечает Елена.'] },
    { who: ['helena'], text: ['Helena has already booked the court. “Somebody had to.”', 'Хелена уже забронировала корт: «Кто-то же должен был».'] },
    add([], 'In the morning the bakery is closed. That has not happened in thirty years.', { prop: 'closed', place: 'bakery' }),
  ],
  [
    { who: ['nora', 'sam'], text: ['The National Cup stands by the net, but everyone is watching the court. Elena and Marco are a pair again, against Nora and Sam.', 'Национальный кубок стоит у сетки, но все смотрят на корт. Елена и Марко снова в паре — против Норы и Сэма.'] },
    { who: ['elena'], prop: 'filled', text: ['4:6. Elena writes it into the empty square herself. “We lost,” she says. “At last.”', '4:6. Елена сама вписывает счёт в пустую клетку. «Проиграли, — говорит она. — Наконец-то».'] },
    add(['rosa'], 'Rosa is standing behind the glass with flour on her sleeves. “I painted the wave,” she says. “Duck painted the rest.”', { prop: 'duck3' }),
    add(['rosa'], '“Duck was my partner. He ducked, I hit over him. It was not a complicated plan.”', { prop: 'pair' }),
    add(['rosa'], '“On the morning of the final his daughter was born. We could play, or we could catch the train.”'),
    add(['rosa'], '“Everybody asked who stopped us. Nobody asked if we were happy.”'),
    add(['rosa'], '“Do you regret it?” — “Every Sunday,” says Rosa. “Then she comes in for bread.”'),
    add(['elena'], 'Elena takes the end piece, as she does every Sunday. “Dad’s favourite,” she says.', { place: 'bakery' }),
  ],
  [
    add(['rosa'], 'World champions. Rosa takes a pencil to the oldest empty square of all and writes 3:2.', { prop: 'weight' }),
    add(['rosa', 'elena'], '“But you never played it.” — “Three point two kilos,” says Rosa. “We won.”'),
    add(['rosa'], '“How many tickets were in that raffle?” — “One. You looked at the court every morning. Never at the bread.”', { prop: 'ticket' }),
    { who: ['elena'], prop: 'page', text: ['There is no higher board, so Elena hangs your page where it all began.', 'Доски выше не бывает, и Елена вешает твою страницу там, где всё началось.'] },
    { who: ['girl'], text: ['A girl from the junior group stands at the door with a borrowed racket and can’t decide to come in.', 'У двери стоит девочка из детской группы с чужой ракеткой и не решается войти.'] },
    { who: [], prop: 'newcomer', text: ['You pin up her name and point at the empty square. “Not a printing error. Let’s get you through a set first.”', 'Ты прикрепляешь её имя и показываешь на пустую клетку: «Не опечатка. Сначала сыграем сет».'] },
    add(['girl'], 'Then you take the duck off your wall. “It has a sweet spot,” you tell her. “Somewhere.”', { prop: 'duck3' }),
  ],
];
export const BOOK_TWO_TITLES: readonly Pair[] = [['Ducks in the stands', 'Ducks in the stands'], ['The lost champion', 'The lost champion'], ['Closed today', 'Closed today'], ['Two tickets home', 'Two tickets home'], ['Room on the board', 'Место на доске']];

/** Three short scenes for each of seven people. When each opens is decided in storyline.ts, and every line fits that fact. */
export const PEOPLE_BEATS: Readonly<Record<'rosa' | 'mateo' | 'nora' | 'elena' | 'sofia' | 'lucas' | 'marco', readonly (readonly Beat[])[]>> = {
  mateo: [
    [{ who: ['mateo'], text: ['Mateo counts his smashes aloud. The misses he counts in a whisper.', 'Матео считает свои смэши вслух. Промахи — шёпотом.'] },
      { who: ['mateo'], text: ['“Ten sets together,” he says, “and you still stand where I land.”', '«Десять сетов вместе, — говорит он, — а ты всё ещё стоишь там, куда я приземляюсь».'] }],
    [{ who: ['mateo'], text: ['Mateo is at the court before you. For the first time. “Couldn’t sleep,” he says, and warms up twice.', 'Матео на корте раньше тебя. Впервые. «Не спалось», — говорит он и разминается дважды.'] },
      { who: ['mateo'], text: ['“I used to hit so they would notice me. Now I hit so you have room at the net.”', '«Раньше я бил, чтобы заметили меня. Теперь — чтобы у сетки было место тебе».'] }],
    [{ who: ['mateo'], text: ['Mateo gives you a ball with two signatures. Both of them are his.', 'Матео дарит тебе мяч с двумя подписями. Обе — его.'] },
      { who: ['mateo'], text: ['“The second one is temporary. I was keeping your place.”', '«Вторая временная. Я держал тебе место».'] }],
  ],
  nora: [
    [{ who: ['nora'], text: ['Nora shakes your hand at the net. “Sam says it was luck. Sam says that every time.”', 'Нора жмёт тебе руку у сетки: «Сэм говорит, это везение. Он каждый раз так говорит».'] },
      { who: ['sam'], text: ['“And every time it is,” says Sam.', '«И каждый раз это везение», — кивает Сэм.'] }],
    [{ who: ['nora'], text: ['Nora hangs a sheet with the score of your meetings by the board. Her column is drawn wider.', 'Нора вешает у доски листок со счётом ваших встреч. Свой столбик она рисует шире.'] },
      { who: ['nora', 'sam'], text: ['“It looks fairer that way,” she says. Sam brings a thicker pen.', '«Так выглядит честнее», — говорит она. Сэм приносит фломастер потолще.'] }],
    [{ who: ['nora'], text: ['Nora brings two beginners to the court. “This is who we lose to. Watch closely.”', 'Нора приводит к корту двух новичков: «Вот кому мы проигрываем. Смотрите внимательно».'] },
      { who: ['sam'], text: ['“Fifteen times,” adds Sam. “I still say luck.”', '«Пятнадцать раз, — добавляет Сэм. — И всё равно везение».'] }],
  ],
  elena: [
    [{ who: ['elena'], text: ['Elena draws the court with her left hand. “The right one is resting,” she says. “It has been for a while.”', 'Елена рисует корт левой рукой. «Правая отдыхает, — говорит она. — Уже давно».'] },
      { who: ['elena'], text: ['“If something hurts, say so. I used to say ‘fine’.”', '«Если что-то болит, говори. Я тогда отвечала: „Нормально“».'] }],
    [{ who: ['elena'], text: ['An old racket has been standing by the court since morning. Nobody asks whose it is.', 'С утра у корта стоит старая ракетка. Никто не спрашивает чья.'] },
      { who: ['elena'], text: ['“Mine,” says Elena. “Leave it there. I may need it.”', '«Моя, — говорит Елена. — Пусть стоит. Вдруг пригодится».'] }],
    [{ who: ['elena'], text: ['“There is no seventh lesson,” says Elena. “From here on you tell me.”', '«Седьмого урока нет, — говорит Елена. — Дальше рассказываешь ты».'] },
      { who: ['elena'], text: ['She adds your name to the list of mentors. In pencil. “So it doesn’t go to your head.”', 'Она вписывает твоё имя в список наставников. Карандашом: «Чтобы не зазнаваться».'] }],
  ],
  sofia: [
    [{ who: ['sofia'], text: ['Sofia returns the ball, the towel and somebody’s bottle. There is no lunchbox among them.', 'София возвращает мяч, полотенце и чью-то бутылку. Контейнера с обедом среди них нет.'] },
      { who: ['sofia'], text: ['“I remember,” she says. “It is safe. It is at my place.”', '«Я помню, — говорит она. — Он в безопасности. У меня дома».'] }],
    [{ who: ['sofia'], text: ['Sofia covers your corner without a word, and just as quietly expects you to cover hers.', 'София молча закрывает твой угол и так же молча ждёт, что ты закроешь её.'] },
      { who: ['sofia'], prop: 'board', text: ['“This is what they were missing,” she says, and nods at the old photo.', '«Вот этого им и не хватало», — говорит она и кивает на старое фото.'] }],
    [{ who: ['sofia'], text: ['A lunchbox is waiting on the bench. Washed. Inside is a note: “Thanks for fifty sets.”', 'На скамейке ждёт контейнер для обеда. Вымытый. Внутри записка: «Спасибо за пятьдесят сетов».'] },
      { who: ['sofia'], text: ['“I return everything,” says Sofia. “Just not at once.”', '«Я возвращаю всё, — говорит София. — Просто не сразу».'] }],
  ],
  lucas: [
    [{ who: ['lucas'], text: ['After the set Lucas fills half a page. Two lines are about the rivals. The rest is about you.', 'После сета Лукас исписывает полстраницы. Две строки про соперников, остальное про тебя.'] },
      { who: ['lucas'], text: ['“It is not criticism,” he says. “It is just small handwriting.”', '«Это не критика, — говорит он. — Просто мелкий почерк».'] }],
    [{ who: ['lucas'], text: ['Lucas shows you a drawing: two circles and a line between them. There are no rivals on it.', 'Лукас показывает схему: два круга и линия между ними. Соперников на ней нет.'] },
      { who: ['lucas'], text: ['“I used to draw where to hit. Now I draw where you are.”', '«Раньше я рисовал, куда бить. Теперь — где ты».'] }],
    [{ who: ['lucas'], text: ['Fifty sets. One page is left in the notebook, and Lucas leaves it empty.', 'Пятьдесят сетов. В тетради остался один лист, и Лукас его не заполняет.'] },
      { who: ['lucas'], text: ['“We remember this one ourselves,” he says, and closes it.', '«Это мы и так помним», — говорит он и закрывает тетрадь.'] }],
  ],
  marco: [
    [{ who: ['marco'], text: ['“I called for attacks that whole season,” says Marco. “Loudly. I thought it helped.”', '«Весь тот сезон я звал в атаку, — говорит Марко. — Громко. Думал, это помогает».'] },
      { who: ['helena'], text: ['“Now he whispers,” says Helena. “It is worse.”', '«Теперь он шепчет, — говорит Хелена. — Это хуже».'] }],
    [{ who: ['marco'], text: ['Marco keeps a tile from the old court. “I stood on it when I decided not to play.”', 'Марко хранит плитку со старого корта: «На ней я стоял, когда решил не выходить».'] },
      { who: ['marco'], text: ['“The decision was right. Saying nothing was not.”', '«Решение было верным. Промолчать — нет».'] }],
    [{ who: ['marco'], text: ['“I taught you to hold your ground,” says Marco. “You taught me to finish a sentence.”', '«Я учил тебя стоять на своём, — говорит Марко. — А ты меня — договаривать».'] },
      { who: ['helena'], text: ['“Write down the date,” says Helena.', '«Запишите дату», — говорит Хелена.'] }],
  ],
  // Rosa's lines keep her secret: they come by sets played and may be read before or after chapter 11.
  rosa: [
    [add(['rosa'], 'Rosa bakes three loaves: Winner, Loser and Golden Point. They all taste the same.', { place: 'bakery' }),
      add(['rosa'], '“Take the Loser,” she says. “It is bigger.”', { place: 'bakery' })],
    [add(['rosa'], 'Rosa has a callus on her hand, in a strange place for a baker.', { place: 'bakery' }),
      add(['rosa'], '“From the rolling pin,” she says. She holds the rolling pin like a racket.', { place: 'bakery' })],
    [add(['rosa'], 'Two aprons hang behind the counter. Rosa only ever takes one of them.', { place: 'bakery' }),
      add(['rosa'], '“The other one is not for sale,” she says. “And not for washing.”', { place: 'bakery' })],
  ],
};

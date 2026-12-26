/** One evening of a story: what they come with, how it ends after the player's win and after a defeat. */
export type Evening = readonly [come: string, won: string, lost: string];
export const EVENINGS = 5;
/** English only for now. Keep a line under 100 characters: it stands on the first screen of Match and of the result. */
export const GUEST_STORIES: Readonly<Record<string, readonly Evening[]>> = {
  g0: [ // Mia & Leo
    ['“We told everyone we played you first,” says Leo. “Now they want proof.”', '“Good,” says Leo. “Losing to you is our best story.”', '“Now we need a new story,” says Mia. She has started it already.'],
    ['Mia and Leo are getting married. This set decides who dances first.', 'Leo dances first. He asks for a rematch, in dancing.', 'You dance first. The wedding is in June.'],
    ['Leo has lost his ring somewhere by the glass. You may play while they look.', 'The ring was in your bag. Nobody can explain it.', 'The ring was in Leo’s pocket. He says it was a test.'],
    ['The wedding is on Saturday. Mia wants one set before it, in the dress.', 'There is sand on the dress. “Perfect,” says Mia.', '“You should see the shoes,” says Mia. She won in them.'],
    ['Their first set as a married couple. “Please be serious,” says Leo.', 'They give you the last piece of cake. It is two weeks old.', 'They won, and you still get the last piece of cake. It is two weeks old.'],
  ],
  g1: [ // Lina & Hugo
    ['Lina and Hugo teach children now. The children want to see a real match.', '“Again,” says a girl in the front row. “But slower.”', 'Twelve children cheer. None of them for you.'],
    ['The class has a question: who is better, you or Hugo?', '“Them,” says the class. Hugo counts the votes twice.', '“Hugo,” says the class. Hugo swears that nobody was paid.'],
    ['The class is saving for new nets. People have paid to see this set.', 'The nets are paid for. One of them has your name on it.', 'The nets are paid for. All of them have Hugo’s name on them.'],
    ['The children drew you. Hugo says you should see it before the set, not after.', 'In the drawing you have three arms. “It explains a lot,” says Lina.', 'In the drawing you lose. “Children know things,” says Lina.'],
    ['Their best pupil plays her first tournament tomorrow. She asked to see you play once more.', 'She wins her first match. She says she did it like you.', 'She wins her first match. She says she did it like Hugo.'],
  ],
  g2: [ // Marcos & Elena
    ['Marcos and Elena. Not your Elena, the other one. She is tired of the question.', '“Say hello to Elena,” says Elena, “from Elena.”', '“From now on,” says Elena, “she is the other Elena.”'],
    ['A parcel for your Elena went to this Elena. She brings it herself, with rackets.', 'It was a kettle. She keeps it until the next set.', 'It was a kettle. She gives it back with a smile.'],
    ['Both Elenas were invited to one gala. There was one chair.', '“I gave her the chair,” says Elena. “She looked tired.”', '“I kept the chair,” says Elena. “It is a good chair.”'],
    ['Marcos called the wrong Elena and talked for an hour. He needs to hit something.', '“She gives good advice,” Marcos admits. “I should have listened.”', '“She told me how to beat you,” Marcos admits.'],
    ['The two Elenas have met at last. They sit side by side and want to see who wins.', 'Both Elenas clap. Yours claps a little longer.', 'Both Elenas clap. Yours looks at your feet and says nothing.'],
  ],
  g3: [ // Helena & Marco
    ['Helena has planned this set for three weeks. Marco learned about it this morning.', 'Helena crosses out a line on her list. She presses hard.', 'Helena ticks a line on her list. There are many ticks.'],
    ['Helena finds the Arena too loud. She brought a chair, a thermos and her own silence.', 'She pours you tea. It is the good tea.', 'She pours you tea. The good tea is for next time.'],
    ['Marco forgot his racket. Helena packed three. She had planned for it.', '“I did not plan for you,” says Helena. She writes it down.', '“I planned for that too,” says Helena.'],
    ['Marco booked this one himself, for yesterday. Helena booked it again, for today.', '“He tries,” says Helena. She is smiling.', '“He tries,” says Helena. “And sometimes it works.”'],
    ['One line is left on Helena’s list: “A good set, for no reason.”', 'She does not cross it out. “Once more,” she says. “For no reason.”', 'She ticks it, folds the list and puts it into your bag.'],
  ],
  g4: [ // Nora & Sam
    ['Nora has written down every set you ever played. In pencil, because it may change.', 'Nora rubs something out and writes it again, smaller.', 'Nora goes over the score in pen.'],
    ['Sam has watched forty videos about the smash. Nora asks you to test him.', '“Thirty-nine of them were wrong,” says Sam.', '“It was number forty,” says Sam. “I told you.”'],
    ['Nora has found a page with no score on it. “We must have stopped for rain,” she says.', '“That settles it,” says Nora, and turns the page quickly.', '“That settles it,” says Nora. She has waited a long time.'],
    ['The notebook is full. Its last line is for this set.', 'Nora writes your names first. Her writing has never been so neat.', 'The last line is theirs. Sam has already bought a frame.'],
    ['A new notebook, the first page. Nora wants it to start well.', '“It is only page one,” says Nora.', 'Page one is theirs. Nora buys a second notebook, just in case.'],
  ],
  g5: [ // Rafa & Bea
    ['Rafa and Bea bought an old van to see the world. It got as far as you.', 'The van does not start. They stay for dinner.', 'The van starts at once. They call it a sign.'],
    ['“Sea, sun and no padel for a week,” says the postcard. “We are coming back.”', '“Better already,” says Bea.', '“Much better,” says Bea. She means the score.'],
    ['The van needs an engine. The loser pays for one wheel of it.', 'Bea pays for the wheel. Rafa asks if you know anything about engines.', 'You pay for the wheel, and help them push.'],
    ['Bea puts a pin in the map wherever they have won. There is a hole where you live.', '“It is a small hole,” says Bea. She moves the map to the kitchen.', 'Bea puts in the last pin. The map falls off the wall.'],
    ['The van is sold. The young pair who bought it want to know whom to play first.', '“Not these two,” Rafa tells them. “Practise first.”', '“These two,” Rafa tells them. “They are very polite.”'],
  ],
  g6: [ // Nadia & Victor
    ['Nadia and Victor are building a house. All the walls are glass, of course.', '“The wall was fine,” says Victor. “We were not.”', '“The wall was fine,” says Victor. He pats it.'],
    ['The neighbours complain that they see everything. Nadia invites them to see this.', 'The neighbours bring you a pie.', 'The neighbours ask about season tickets.'],
    ['Victor cannot find his front door. It is glass as well.', 'You find the door, with your shoulder.', 'Victor finds the door before you do. He is very proud.'],
    ['A bird has moved in on the roof. Nadia promises not to lob while it sleeps.', 'The bird slept through all of it.', 'She lobbed. The bird has forgiven her.'],
    ['The house is ready. Shoes off, rackets on.', 'You get the guest room. It has the only curtain.', '“You may look in from outside,” says Nadia. Then she opens the door.'],
  ],
  g8: [ // Inez & Dani
    ['Inez and Dani held the first title you ever won. They would like to hold it for a minute.', 'Dani holds it for a minute. You count.', 'They hold it for an hour. Nobody dares to count.'],
    ['Their club wants a photo of all its champions. Dani will not stand at the back.', 'You stand in front. Dani stands on a chair.', 'Dani stands in front. He brought the chair anyway.'],
    ['Inez hits harder than last year. Her club has changed the glass twice.', '“See you on Monday,” says the man who brings the glass.', '“It was cracked before,” says Inez.'],
    ['A girl of fourteen beats everybody at their club. Inez has some questions about defeat.', '“Do not tell her about today,” says Inez.', '“So this is how she feels,” says Inez. “I see why she smiles.”'],
    ['They are giving their place to the girl of fourteen. First, one last set with you.', '“A good one to leave on,” says Dani. They are back on Monday.', '“That is how you leave,” says Dani. They are back on Monday.'],
  ],
  g9: [ // Camila & Diego
    ['Camila and Diego play chess between points. It is your move.', '“Check,” says Camila, to nobody in particular.', '“Mate,” says Diego. He has planned it since Tuesday.'],
    ['Diego has a new tactic. It is written on his hand.', 'It was a warm evening. The tactic is now a blue hand.', 'The hand says “wait”. He waited.'],
    ['Camila knows how this set will end. The answer is in a sealed envelope.', 'The envelope says “They win.” She is still not pleased.', 'The envelope says “They try their best.”'],
    ['They have not spoken since last night’s chess. They will play in silence.', '“Your ball,” says Diego at last. It was hers.', 'Not one word and not one mistake. It was quite frightening.'],
    ['One board, one court, one evening. The loser puts the pieces away.', 'Diego puts the pieces away. One pawn is missing. It is in your pocket.', 'You put the pieces away. Camila counts them.'],
  ],
  g10: [ // Valeria & Tomas
    ['Valeria and Tomas talk about padel on the radio now. They need something to talk about.', 'They talk about you for an hour. Some of it is true.', 'They talk about themselves for an hour. “All true,” says Tomas.'],
    ['“You could not beat them today,” said a caller. Tomas has written down the number.', 'Tomas calls back. “You were right,” he says.', 'Tomas calls back. Nobody picks up.'],
    ['They want to comment on this set while they play it.', '“And that is out,” says Valeria. It is, and it was hers.', '“And that is the set,” says Valeria, one point early.'],
    ['The radio needs a jingle. Tomas will sing until somebody wins.', 'You win quickly. The crowd is grateful.', 'He sings through the winning point. It is now the jingle.'],
    ['The last show of the season goes out live from this court.', '“Good night from the losing side,” says Valeria. It is their best show.', '“Good night from the winners,” says Tomas. Twice.'],
  ],
};

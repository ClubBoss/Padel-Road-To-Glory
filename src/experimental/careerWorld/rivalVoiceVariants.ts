import type { PairSpeech } from './rivalPresentation';

type Variants = Readonly<{ R: readonly PairSpeech[]; W: PairSpeech; L: PairSpeech; C: PairSpeech }>;

/** Short authored pair voices. R: confirmed rematch; W/L: result; C: tight
 * result irrespective of winner. These add no history or sporting facts. */
export const RIVAL_VARIANTS: Readonly<Record<string,Variants>> = {
  'Mia & Leo': {R:[[0,"Hey, good to see you."],[1,"Right, back to zero."],[0,"Shall we get started?"],[1,"One more set? I'm in."],[0,"Hello again! Ready?"]],W:[0,"Nice one! I'll give you that."],L:[1,"Thanks for the set. Again sometime?"],C:[0,"Oh, that was close!"]},
  'Nora & Sam': {R:[[0,"Sam, which ball are we using?"],[1,"Yes, Nora. I've got them."],[0,"Sam, shall we serve?"],[1,"Ready, Nora. No checklist."],[0,"Wait, Sam. Say hello first."]],W:[1,"Well played! Nora, they took that one."],L:[0,"Sam! Handshakes before the water."],C:[1,"Nora, let's take that breather."]},
  'Inez & Dani': {R:[[0,"The court's ready, Dani."],[1,"Right. Less talk, first ball."],[0,"Dani, we'll talk at the net."],[1,"Another set. Good."],[0,"Shake hands first, Dani."]],W:[0,"Fair and square. Good work."],L:[1,"Good set. Inez, no speech."],C:[1,"Not much between us today."]},
  'Lina & Hugo': {R:[[1,"I'm ready, Lina. Promise."],[0,"Hugo, save a little energy."],[1,"Another set? Gladly."],[0,"Come on, Hugo. Our turn."],[1,"I'll meet you at the net."]],W:[1,"No argument from me. That was yours."],L:[0,"Nicely played. Hugo, handshakes."],C:[1,"A breather would be nice."]},
  'Rafa & Bea': {R:[[1,"Rafa, behave yourself."],[0,"Bea! One more."],[1,"Not a victory grin, Rafa."],[0,"Hi again. Big smile, Bea?"],[1,"Ready, Rafa. Save the jokes."]],W:[0,"Okay, okay. That smile is yours."],L:[1,"All right, Rafa. One smile allowed."],C:[0,"That one nearly wiped the grin off."]},
  'Camila & Diego': {R:[[0,"Diego, say hello again."],[1,"Let's not keep you waiting."],[0,"Ready, Diego? Eyes up."],[1,"Back for another. Good."],[0,"Come, Diego. The set awaits."]],W:[1,"You earned the handshake. Well played."],L:[0,"Thank you. Both of you."],C:[1,"That took some doing."]},
  'Marcos & Elena': {R:[[1,"Marcos. Score first, words later."],[0,"See? I barely said a word."],[1,"Hello. Marcos, let's play."],[0,"Another set. I'll keep it brief."],[1,"Save the analysis, Marcos."]],W:[0,"Can't argue with the score."],L:[1,"Nicely played. Marcos, stop there."],C:[0,"I have a lot to say. I'll wait."]},
  'Nadia & Victor': {R:[[0,"Victor, they're here again!"],[1,"Hello again. Ready."],[0,"One more, Victor. Smile."],[1,"Ready. That counts as a smile."],[0,"Victor, I'll do the hello."]],W:[1,"That was well earned. Congratulations."],L:[0,"Good set! Victor, smile for them."],C:[1,"That was a very fine margin."]},
  'Valeria & Tomas': {R:[[0,"Another score to write, Tomas."],[1,"No forecasts from me."],[0,"We'll let the court decide."],[1,"Fresh score. No headlines."],[0,"Tomas, first serve, not a speech."]],W:[0,"The score says it. Well played."],L:[1,"Good set. We'll leave it at that."],C:[0,"Very little in that score."]},
  'Bruno & Alba': {R:[[0,"Alba! One more set?"],[1,"Bruno, stand still a second."],[0,"Ready! Are we ready, Alba?"],[1,"All right. First ball."],[0,"Another set? Brilliant."]],W:[0,"What a result for you! Nice one."],L:[1,"Good set. Bruno, shake their hands."],C:[0,"Wow. That was a tight one."]},
  'Santi & Clara': {R:[[0,"Clara, ready for the first?"],[1,"No rush. First ball."],[0,"Fresh start, Clara."],[1,"Here we go again, Santi."],[0,"Let's focus on this one."]],W:[1,"Well earned. We'll take that lesson."],L:[0,"Good set. Respect to both of you."],C:[1,"A fine margin, Santi."]},
  'Helena & Marco': {R:[[0,"Marco? Ready? Good."],[1,"Everything here, Helena."],[0,"Just checking. Yes, ready."],[1,"Rackets first. Words later."],[0,"Right, Marco. Another set."]],W:[0,"That's one for your notebook."],L:[1,"Good set. Pack the rackets, Helena."],C:[0,"I'll need a fresh page for that."]},
  'Gala & Ivo': {R:[[0,"Ivo, they're ready again!"],[1,"Great! Straight to the net."],[0,"One more? Let's go, Ivo."],[1,"Glad you're here again."],[0,"Come on, Ivo. Our turn!"]],W:[0,"That's yours! Nicely done."],L:[1,"Fun set. High fives all round?"],C:[1,"Phew! That was a close one."]},
  'Eva & Pablo': {R:[[0,"Take your time, Pablo."],[1,"Whenever you're ready."],[0,"Hello again. No hurry."],[1,"Another set sounds good."],[0,"Pablo, let's welcome them."]],W:[1,"A pleasure. You earned the set."],L:[0,"Thank you for the game. Water?"],C:[0,"Take a moment. That was close."]},
  'Lara & Teo': {R:[[1,"Lara, another one. Ready?"],[0,"You and me, Teo. Let's go."],[1,"Back for more! Nice."],[0,"Right, straight to the court."],[1,"Ready, Lara? Fist bump."]],W:[0,"Yours today. I'll take the handshake."],L:[1,"Good set. Fist bump?"],C:[0,"Wow. That could've gone either way."]},
  'Irene & Omar': {R:[[1,"One second, Irene. Quick stretch."],[0,"Omar, ready when you are."],[1,"One more set. One last stretch."],[0,"Good to see you again. Omar?"],[1,"I'm here, Irene. Racket ready."]],W:[1,"Well played. You've earned my respect."],L:[0,"Good set. Omar, handshakes first."],C:[1,"Irene, a stretch and a breath."]},
};

export function rivalVariants(name: string): Variants | undefined {
  return Object.hasOwn(RIVAL_VARIANTS,name) ? RIVAL_VARIANTS[name] : undefined;
}

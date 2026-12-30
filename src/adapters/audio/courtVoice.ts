/** Optional English speech on the device. No speech queue survives a pause or mute. */
export class CourtVoice {
  private active?: SpeechSynthesisUtterance;
  private volume = 1;

  configure(volume: number) {
    this.volume = volume;
    if (volume === 0) this.stop();
  }

  play(text: string, partner: boolean): void {
    const speech = window.speechSynthesis;
    if (!this.volume || !speech || document.hidden || typeof SpeechSynthesisUtterance === 'undefined') return;
    if (!partner) this.stop();
    if (speech.speaking || speech.pending) return;
    const voices = speech.getVoices().filter(voice => voice.localService && /^en\b/i.test(voice.lang));
    const official = voices.find(voice => voice.default) ?? voices[0];
    const voice = (partner && voices.find(candidate => candidate !== official)) || official;
    const utterance = new SpeechSynthesisUtterance(text);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? 'en';
    utterance.volume = this.volume * (partner ? .55 : .65);
    utterance.rate = partner ? 1.14 : 1.08;
    utterance.pitch = partner ? 1.14 : .94;
    this.active = utterance;
    const clear = () => { if (this.active === utterance) this.active = undefined; };
    utterance.onend = utterance.onerror = clear;
    speech.speak(utterance);
  }

  stop(): void {
    if (!this.active) return;
    this.active = undefined;
    window.speechSynthesis?.cancel();
  }
}

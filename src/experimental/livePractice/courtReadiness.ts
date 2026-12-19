import { pauseForCourtSettings } from './pausedPointClosure';

/** A foreground interruption during art loading belongs to the ordinary pause
 * flow once the court is ready. It must not consume/reinitialize the set. */
export class CourtReadiness {
  private interruptedLoading: boolean;

  constructor(private readonly enabled: boolean, initiallyHidden: boolean, earlySettingsOpened = false) {
    this.interruptedLoading = enabled && (initiallyHidden || earlySettingsOpened);
  }

  interrupt(phase: string): void {
    if (this.enabled && phase === 'loading') this.interruptedLoading = true;
  }

  /** A player can enter Settings before the ordinary set's art is decoded.
   * This is an interruption too, even if Settings closes before load resolves. */
  settingsOpened(phase: string, canPauseBetween: boolean, holdOrdinaryLoading: boolean): boolean {
    if (holdOrdinaryLoading) this.interrupt(phase);
    return pauseForCourtSettings(phase, canPauseBetween);
  }

  holdLoadedCourt(phase: string, hidden: boolean): boolean {
    const hold = this.enabled && phase === 'ready' && (this.interruptedLoading || hidden);
    this.interruptedLoading = false;
    return hold;
  }
}

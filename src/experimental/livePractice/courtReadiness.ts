/** A foreground interruption during art loading belongs to the ordinary pause
 * flow once the court is ready. It must not consume/reinitialize the set. */
export class CourtReadiness {
  private interruptedLoading: boolean;

  constructor(private readonly enabled: boolean, initiallyHidden: boolean) {
    this.interruptedLoading = enabled && initiallyHidden;
  }

  interrupt(phase: string): void {
    if (this.enabled && phase === 'loading') this.interruptedLoading = true;
  }

  holdLoadedCourt(phase: string, hidden: boolean): boolean {
    const hold = this.enabled && phase === 'ready' && (this.interruptedLoading || hidden);
    this.interruptedLoading = false;
    return hold;
  }
}

import { hemisphereAim, type Aim, type Direction, type RacketInput } from './simulation';

/** Career World only: marks a drag that points to a corner. Drawing only, never part of the sampled input. */
export type CornerTest = (direction: Direction) => boolean;
export const HELD_FAMILY_V2 = 'held-family-v2' as const;

/** Interpret a *pointer* only. The kernel records the normalised command, not this gesture.
 * Returning inside the dead zone has the same meaning as the shallow edge of this hold.
 * Never manufacture a drive from a neutral touch or carry over the previous depth. */
export function heldAimV2(raw: Direction, previous: Aim | null): Aim | null {
  const x = Math.round(raw.x * 256) / 256;
  const y = Math.round(raw.z * 256) / 256;
  if (!x && !y && !previous) return null;
  // A first vertical drag just outside the dead zone already expresses its
  // family. Only an existing selection needs protection from jitter.
  const initial = y > Math.abs(x) ? { x, y } : null;
  return hemisphereAim({ x, y }, previous ?? initial);
}

const DEAD_ZONE = 8;
const MAX_THROW = 48;
function movementDirection(x: number, z: number, length: number): Direction {
  const power = Math.min(1, Math.max(0, (length - DEAD_ZONE) / (MAX_THROW - DEAD_ZONE)));
  const scale = power / Math.max(1, length);
  return { x: x * scale, z: z * scale };
}
// Hysteresis: the optional lab cancel never turns a shallow initial aim into a cancel.
const CANCEL_ARM_ZONE = 18;
const CANCEL_RETURN_ZONE = 6;

/** Pointer ownership is scoped to the court. The simulation samples intent at its own clock. */
export class CourtJoystick {
  private intent: Direction | null = null;
  private selected: Aim | null = null;
  private sampledHold = false;
  private sampledManual = false;
  private sampledGesture = false;
  private pendingMovement: Direction | null = null;
  private pendingSwing: Direction | null | undefined;
  private swingAfterRelease = false;
  private releasePending = false;
  private pointer: { id: number; began: number; x: number; y: number; dragged: boolean; cancelArmed?: boolean } | null = null;
  private readonly listeners = new AbortController();

  constructor(private readonly court: HTMLElement, private readonly stick: HTMLElement, private readonly enabled: () => boolean,
    private readonly zone: (fractionX: number) => boolean = () => true,
    private readonly racket = false, private readonly preparation = false,
    private readonly aimVersion?: typeof HELD_FAMILY_V2, private readonly cancelToNeutral = false,
    private readonly onCancel?: () => void, private readonly onAcceptedPress?: (previouslyEngaged:boolean) => void, private readonly onInterruptedPress?: () => void, private readonly preserveShortMovement = false) {
    const options = { signal: this.listeners.signal };
    court.addEventListener('pointerdown', this.down, options);
    court.addEventListener('pointermove', this.move, options);
    court.addEventListener('pointerup', this.end, options);
    court.addEventListener('pointercancel', this.end, options);
    court.addEventListener('lostpointercapture', this.end, options);
  }

  private down = (event: PointerEvent) => {
    if (this.pointer || !this.enabled() || event.button !== 0) return;
    if ((event.target as Element | null)?.closest?.('button, a')) return;
    const bounds = this.court.getBoundingClientRect();
    if (!this.zone((event.clientX - bounds.left) / Math.max(1, bounds.width))) return;
    const previouslyEngaged=this.engaged();
    this.court.setPointerCapture(event.pointerId);
    this.pointer = { id: event.pointerId, began: event.timeStamp, x: event.clientX, y: event.clientY, dragged: false };
    this.sampledGesture = false;
    this.pendingMovement = null; // A fresh movement replaces, never stacks, an older unsampled correction.
    const rect = this.court.getBoundingClientRect();
    this.stick.style.left = `${Math.max(36, Math.min(rect.width - 36, event.clientX - rect.left))}px`;
    this.stick.style.top = `${Math.max(36, Math.min(rect.height - 36, event.clientY - rect.top))}px`;
    if (this.stick.dataset) this.stick.dataset.engaged = 'true';
    this.stick.hidden = false;
    // Notify the presentation scheduler at the accepted input event, even
    // when the entire gesture ends before the next simulation frame.
    this.onAcceptedPress?.(previouslyEngaged);
  };

  private move = (event: PointerEvent) => {
    const pointer = this.pointer;
    if (!pointer || pointer.id !== event.pointerId || event.timeStamp < pointer.began) return;
    const x = event.clientX - pointer.x;
    const z = event.clientY - pointer.y;
    const length = Math.hypot(x, z);
    if (this.cancelToNeutral && this.preparation && this.aimVersion === HELD_FAMILY_V2) {
      if (pointer.cancelArmed && length <= CANCEL_RETURN_ZONE) {
        // Use the existing sampled release with no swing. A previously queued
        // tap belongs to another gesture and must still be delivered once.
        this.releaseKeepingQueuedSwing();
        this.onCancel?.();
        return;
      }
      if (length >= CANCEL_ARM_ZONE) pointer.cancelArmed = true;
    }
    pointer.dragged ||= length >= DEAD_ZONE;
    if (!pointer.dragged) return;
    // An intentional drag owns movement until release. Returning to center commands braking.
    this.intent = movementDirection(x, z, length);
    if (this.aimVersion === HELD_FAMILY_V2) {
      this.selected = heldAimV2(this.intent, this.selected);
      // Local gesture feedback only; never consume or confirm a kernel sample.
      if (this.selected) {
        this.stick.style.setProperty('--aim-mark', this.selected.y > 0 ? '1' : '-1');
        if (this.stick.dataset) this.stick.dataset.aimDir = this.selected.y > 0 ? 'lob' : 'pressure';
        if (this.corner && this.stick.dataset) {
          if (this.corner(this.intent)) this.stick.dataset.aimCorner = 'true'; else delete this.stick.dataset.aimCorner;
        }
      }
    }
    this.stick.style.setProperty('--stick-x', `${this.intent.x * 23}px`);
    this.stick.style.setProperty('--stick-y', `${this.intent.z * 23}px`);
  };

  private end = (event: PointerEvent) => {
    if (this.pointer?.id !== event.pointerId || event.timeStamp < this.pointer.began) return;
    if (event.type === 'lostpointercapture' && this.court.hasPointerCapture(event.pointerId)) return;
    const pointer = this.pointer;
    const direction = this.intent;
    // A new gesture may finish before the kernel samples the old pointer-up.
    // It must not be mistaken for the tap of the old, possibly consumed hold.
    const followsOldHold = Boolean(this.aimVersion && this.releasePending);
    // A deliberate correction may fit entirely between slowed simulation ticks.
    // Preserve at most one recorded movement sample, not a synthetic hold or tap.
    let shortMovement: Direction | null = null;
    if (this.preserveShortMovement && !this.racket && event.type === 'pointerup' && !this.sampledGesture && pointer.dragged) {
      // The browser need not dispatch one final pointermove. Use the release
      // position of this known drag, never the possibly opposite stale vector.
      const x = event.clientX - pointer.x, z = event.clientY - pointer.y;
      const length = Math.hypot(x, z);
      if (length > DEAD_ZONE) shortMovement = movementDirection(x, z, length);
    }
    this.releaseKeepingQueuedSwing();
    this.pendingMovement = shortMovement;
    if(event.type!=='pointerup')this.onInterruptedPress?.();
    // Only a normal pointer-up commits a shot. Lost capture and cancellation never do.
    if (this.racket && event.type === 'pointerup') {
      // A fast touch can release outside the dead zone without an intervening
      // move event. It wasn't a tap, and an unseen drag never committed aim.
      const unseenDrag = this.aimVersion === HELD_FAMILY_V2 &&
        Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) >= DEAD_ZONE;
      if (!pointer.dragged && !unseenDrag && (!this.preparation || event.timeStamp - pointer.began < 150)) {
        this.pendingSwing = null;
        this.swingAfterRelease = followsOldHold;
      }
      else if (!this.preparation && direction && Math.hypot(direction.x, direction.z) > 0) this.pendingSwing = direction;
    }
  };

  private releaseKeepingQueuedSwing(): void {
    const queued = this.pendingSwing;
    const queuedAfterRelease = this.swingAfterRelease;
    this.release();
    if (this.aimVersion) {
      this.pendingSwing = queued;
      this.swingAfterRelease = queuedAfterRelease;
    }
  }

  // A tap followed by a new press in one tick belongs to the old gesture.
  // Sample one released tick (including that tap), then admit the new hold.
  private separating(): boolean {
    return this.releasePending || this.pendingSwing !== undefined;
  }

  sampleRacket(): RacketInput {
    if (this.aimVersion && this.releasePending && this.swingAfterRelease) {
      this.releasePending = false;
      this.sampledHold = false;
      this.swingAfterRelease = false;
      return { held: false };
    }
    const held = this.pointer !== null && !(this.aimVersion && this.separating());
    if (this.aimVersion) {
      this.releasePending = false;
      this.sampledHold = held;
    }
    const swing = this.pendingSwing;
    this.pendingSwing = undefined;
    return { held, ...(swing === undefined ? {} : { swing: swing && { x: swing.x, y: swing.z } }) };
  }

  /** Set once by the Career World court; undefined everywhere else. */
  corner?: CornerTest;
  /** Career World only: a generous reading of the drawn aim. What it returns is what is sampled and recorded. */
  shape?: (drawn: Direction, side: -1 | 1) => { aim: Direction; side: -1 | 1 };
  private side: -1 | 1 = 1;
  private shaped(drawn: Direction): Direction {
    if (!this.shape) return drawn;
    const read = this.shape(drawn, this.side);
    this.side = read.side;
    return read.aim;
  }

  /** Wave VI.A: a pressed pointer, a drag not yet sampled or a committed gesture not yet sampled. Read-only. */
  engaged(): boolean {
    return this.pointer !== null || this.intent !== null || this.pendingSwing !== undefined || this.pendingMovement !== null;
  }

  sample(): Direction | null {
    if (this.aimVersion === HELD_FAMILY_V2) {
      return this.separating() || !this.selected ? null : this.shaped({ x: this.selected.x, z: this.selected.y });
    }
    const intent = this.releasePending ? null : this.intent ?? this.pendingMovement;
    if (!this.releasePending) {
      this.pendingMovement = null;
      if (intent !== null && this.pointer) this.sampledGesture = true;
    }
    this.releasePending = false;
    this.sampledManual = intent !== null;
    return intent;
  }

  release(): void {
    const pointer = this.pointer;
    this.pointer = null;
    this.pendingSwing = undefined;
    this.pendingMovement = null;
    this.sampledGesture = false;
    this.swingAfterRelease = false;
    this.intent = null;
    this.selected = null;
    this.releasePending ||= this.sampledManual || this.sampledHold;
    if (pointer && this.court.hasPointerCapture(pointer.id)) this.court.releasePointerCapture(pointer.id);
    this.stick.hidden = true;
    if (this.stick.dataset) {
      delete this.stick.dataset.engaged;
      delete this.stick.dataset.aimDir;
      delete this.stick.dataset.aimCorner;
    }
    this.stick.style.removeProperty('--stick-x');
    this.stick.style.removeProperty('--stick-y');
    if (this.aimVersion === HELD_FAMILY_V2) this.stick.style.removeProperty('--aim-mark');
  }

  destroy(): void {
    this.release();
    this.listeners.abort();
  }
}

import { shiftLine, type CourtShift } from './attributeReadout';

/** Before → after on the reference shot, one line per quality that visibly changes; losses are marked as losses. */
export function CourtShiftList({ shifts, testId }: { shifts: readonly CourtShift[]; testId: string }) {
  return shifts.length ? <span className="cn-court-shifts" data-testid={testId}>{shifts.map(s =>
    <b key={s.axis} className="cn-court-shift x2-num" data-better={s.better}>{shiftLine(s)}</b>)}</span> : null;
}

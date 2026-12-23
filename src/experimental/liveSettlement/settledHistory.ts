import { verifyLiveRecord, type LiveMatchRecord, type LiveOutcome } from './record';
import { sawAthleteGlassReturn, sawLostRearGlassReturn } from './rearGlassSetback';

export type SettledHistory = {ok:false} | {ok:true; outcome:LiveOutcome; athleteGlass:boolean; lostRearGlass:boolean};

/** Only the settled-result decoder consumes this projection. A fresh full replay
 * runs on every call. Point events need not be copied across a worker boundary. */
export function settledHistory(record:LiveMatchRecord):SettledHistory {
  const replay=verifyLiveRecord(record);
  return replay.ok ? {ok:true,outcome:replay.outcome,athleteGlass:sawAthleteGlassReturn(replay.points),
    lostRearGlass:sawLostRearGlassReturn(replay.points)} : {ok:false};
}

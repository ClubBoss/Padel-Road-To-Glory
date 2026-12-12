// V.A P0 step 0: analytic chain earned -> build -> kernel coefficients (no simulation). Marginal value of one earned point.
import { physicalAxisV1 } from '../../src/experimental/livePractice/physicalV1';
const ax = (v: number) => (Math.max(-2.5, Math.min(12.5, v)) - 5) / 5;
const rows = [4, 8, 12, 16, 20, 24, 30].map(e => {
  const b = physicalAxisV1(e), db = physicalAxisV1(e + 1) - b, da = ax(b);
  return { earned: e, build: +b.toFixed(3), dBuildPerPoint: +db.toFixed(3), kernelAxis: +da.toFixed(3), dKernelAxisPerPoint: +(db / 5).toFixed(4),
    speedMult: +(1 + 0.08 * da).toFixed(4), dSpeedPctPerPoint: +(0.08 * db / 5 * 100 / (1 + 0.08 * da)).toFixed(3), scatterMult: +(1 - 0.22 * da).toFixed(4), dScatterPctPerPoint: +(-0.22 * db / 5 * 100).toFixed(3) };
});
console.log(JSON.stringify(rows, null, 1));

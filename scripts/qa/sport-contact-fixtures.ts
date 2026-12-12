import { writeFileSync } from 'node:fs';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { sportingSetupFromCareer } from '../../src/experimental/livePractice/sportingSetup';
import { LiveMatchRecorder } from '../../src/experimental/liveSettlement/record';

const state = createArchiveCareer(1_800_000_000_000, 'sport-stable');
const recorder = new LiveMatchRecorder(sportingSetupFromCareer(state, 'balanced')!);
const fixtures = [];
for (let attempt = 0; attempt <= 6; attempt += 1) {
  const point = recorder.newPoint();
  while (!point.result && point.tick < 6000) point.step(null);
  if (!point.result) throw new Error('Fixed Auto fixture did not finish');
  if ([1, 3, 5, 6].includes(attempt)) {
    const contact = point.events.find(event => event.kind === 'stroke' && event.actor === 'alex' && event.action === 'smash');
    if (!contact) throw new Error('Fixed Auto fixture lost its Alex smash');
    fixtures.push({ attempt, contact, trace: point.replayData(), result: point.result });
  }
  recorder.complete(point);
}
writeFileSync(process.argv[2]!, JSON.stringify(fixtures));

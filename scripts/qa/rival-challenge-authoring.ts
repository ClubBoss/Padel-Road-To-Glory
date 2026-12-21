// Developer draft validator only. Never imported into career or match execution.
import { readFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { validateGameCatalog } from '../../src/content/validation/validateCatalog';
import { d23RivalPolicyForOrdinaryLive } from '../../src/experimental/livePractice/d23RivalAdapter';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import { parseScenarioManifest } from './archived-live-receive';

type ArchiveEntry = ReturnType<typeof parseScenarioManifest>[number];
type Context = ArchiveEntry['scenarios'][number];
const reviewContext = {
  'deuce-receive': 'Compare the receiving sides on the same serve and first bounce.',
  'post-glass': 'Reproduce the recorded return after glass; do not infer a tactical advantage.',
} satisfies Record<Context, string>;
const fields = ['id', 'rivalName', 'context', 'question', 'ordinaryFallback'] as const;
const maxChallenges = 12;
const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const plainText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= 180 &&
  !/[\u0000-\u001f\u007f]/u.test(v);
const knownContext = (v: unknown): v is Context => typeof v === 'string' && Object.hasOwn(reviewContext, v);

export function listAuthorableRivals() {
  const validation = validateGameCatalog();
  if (!validation.valid) throw new Error('Existing game catalog failed validation: ' + validation.errors.join('; '));
  const names = new Set<string>();
  return FRONTIERS.flatMap(frontier => frontier.ordinaryRivals.map(rival => {
    if (names.has(rival.name)) throw new Error('Duplicate ordinary rival in the existing catalog: ' + rival.name);
    names.add(rival.name);
    // True here only reads reusable profile data for a catalog ordinary rival. It grants no career admission.
    const policy = d23RivalPolicyForOrdinaryLive({ rivalName: rival.name, frontierIndex: frontier.index, champion: false }, true);
    if (!policy) throw new Error('Existing ordinary rival is missing a valid D23 profile: ' + rival.name);
    return { name: rival.name, club: frontier.id, style: rival.style, profileSeats: policy.far };
  }));
}

export function buildRivalAuthoringReview(source: unknown, archiveManifest?: unknown) {
  if (!object(source) || source.version !== 1 || !Object.hasOwn(source, 'version') || !Object.hasOwn(source, 'challenges') ||
      Object.keys(source).length !== 2 || !Array.isArray(source.challenges) ||
      source.challenges.length < 1 || source.challenges.length > maxChallenges)
    throw new Error('Expected version 1 draft with 1–12 challenges and no runtime fields');
  const roster = new Map(listAuthorableRivals().map(r => [r.name, r]));
  const evidence = archiveManifest === undefined ? [] : parseScenarioManifest(archiveManifest);
  for (const entry of evidence) {
    if (!roster.has(entry.rivalName)) throw new Error('H68 evidence must reference an existing ordinary rival');
  }
  const ids = new Set<string>();
  const pairContexts = new Set<string>();
  const cards = source.challenges.map((raw, index) => {
    const label = 'Challenge ' + (index + 1);
    if (!object(raw) || Object.keys(raw).length !== fields.length || fields.some(k => !Object.hasOwn(raw, k)))
      throw new Error(label + ': use only id, rivalName, context, question and ordinaryFallback fields');
    const { id, rivalName, context, question, ordinaryFallback } = raw;
    if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{1,39}$/.test(id)) throw new Error(label + ': invalid draft id');
    const rival = typeof rivalName === 'string' ? roster.get(rivalName) : undefined;
    if (!rival) throw new Error(label + ': use an exact existing ordinary rival; no new names or champions');
    if (!knownContext(context)) throw new Error(label + ': context must be deuce-receive or post-glass');
    if (!plainText(question) || !plainText(ordinaryFallback))
      throw new Error(label + ': question and ordinary fallback must be short, visible text');
    const key = JSON.stringify([rivalName, context]);
    if (ids.has(id) || pairContexts.has(key)) throw new Error(label + ': duplicate id or rival/context');
    ids.add(id);
    pairContexts.add(key);
    const matchIds = evidence.filter(e => e.rivalName === rival.name && e.scenarios.includes(context)).map(e => e.matchId);
    return {
      id, rivalName: rival.name, club: rival.club, style: rival.style, profileSeats: rival.profileSeats,
      context, question: question.trim(), ordinaryFallback: ordinaryFallback.trim(), reviewCheck: reviewContext[context],
      evidence: { status: matchIds.length ? 'linked-not-verified' as const : 'not-linked' as const, matchIds },
    };
  });
  return { scope: 'draft-only' as const, cards };
}

function readSmallJson(file: string): unknown {
  const stat = statSync(file);
  if (!stat.isFile() || stat.size > 32_000) throw new Error('Expected a regular JSON file up to 32 KB');
  return JSON.parse(readFileSync(file, 'utf8'));
}

function main(args: string[]) {
  if (args.length === 1 && args[0] === '--catalog') {
    console.log(JSON.stringify({ scope: 'draft-only', rivals: listAuthorableRivals(), contexts: Object.keys(reviewContext) }, null, 2));
    return;
  }
  const [check, draftFile, link, manifestFile] = args;
  if (check !== '--check' || !draftFile || (args.length !== 2 && (args.length !== 4 || link !== '--link-h68' || !manifestFile)))
    throw new Error('Usage: rival-challenge-authoring.ts --catalog | --check <draft.json> [--link-h68 <manifest.json>]');
  console.log(JSON.stringify(buildRivalAuthoringReview(readSmallJson(draftFile), manifestFile ? readSmallJson(manifestFile) : undefined), null, 2));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; }
}

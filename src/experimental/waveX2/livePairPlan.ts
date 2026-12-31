import { careerWorldPage } from '../careerWorld/flag';
import { LAW_STYLES } from '../livePractice/courtLaw';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { getRivalProfile } from '../../core/match/rivalProfiles';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import type { PrimaryAxes } from '../../core/types';
import { ordinaryKitBonus } from './gearCompare';
import { archiveBonus } from '../bplus/archive';
import { kitItems } from '../bplus/kitPoints';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { styleForRival } from '../livePractice/sportingSetup';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion, deltaFrontier, deltaRival, effectiveAxes, type DeltaState } from '../w19/deltaEngine';
import type { MatchSelection } from './waveX2Model';

type Side = 'left' | 'right';
const comparativeAxes = ['power', 'agility', 'control'] as const;
type Strength = typeof comparativeAxes[number];

function leadingInput(values: Readonly<PrimaryAxes>): Strength | undefined {
  if (!comparativeAxes.every(axis => Number.isFinite(values[axis]))) return;
  return comparativeAxes.find(axis => comparativeAxes.every(other => other === axis || values[axis] > values[other]));
}

/** UI-only read. Fresh context mirrors the input projection of the Live preparation;
 * no prepare, outcome simulation, or save operation is performed on render.
 * Earth is a mandatory progression axis but not comparable to these three
 * directly projected actor inputs; this preview makes no Endurance claim. */
export function livePairPlan(state: DeltaState, rpg: RpgState, selection: MatchSelection, visibleRival: string, side?: Side) {
  const draft = state.draft;
  const champion = draft?.champion ?? selection.champion;
  if (state.archive?.mode !== 'sport-stable' || !state.development || state.athlete.economy.ledgerVersion !== 2 ||
      state.cleared < 0 || state.cleared >= FRONTIERS.length || state.tour?.active ||
      draft?.arenaEvent || selection.arenaEvent || (champion && !canPlayChampion(state)) ||
      (draft && (!draft.selected || draft.seq !== state.matchSeq + 1 || draft.frontierIndex !== state.cleared))) return;
  if (!draft && selection.ordinaryName !== undefined &&
      (champion || !state.world?.functional || !deltaFrontier(state).ordinaryRivals.some(r => r.name === selection.ordinaryName))) return;
  const club = deltaFrontier(state);
  if (draft && (champion ? draft.rivalName !== club.champion.name : !club.ordinaryRivals.some(r => draft.rivalName === r.name))) return;
  const rival = draft ? { name: draft.rivalName, axes: draft.rivalAxes }
    : deltaRival(state, champion, 'club', undefined, false, selection.ordinaryName);
  if (rival.name !== visibleRival) return;
  const partnerId = draft?.partnerId ?? (!champion && state.trialPartner ? state.trialPartner : state.athlete.selectedPartnerId);
  if (!Object.hasOwn(PARTNERS_CATALOG, partnerId)) return;
  const partner = PARTNERS_CATALOG[partnerId]!;
  const base = draft?.athleteAxes ?? effectiveAxes(state);
  const developed = {
    power: permanentRank(rpg, 'power'),
    agility: permanentRank(rpg, 'agility'),
    control: permanentRank(rpg, 'control'),
  };
  const hero = leadingInput({
    power: base.power + developed.power,
    agility: base.agility + developed.agility,
    control: base.control + developed.control,
  });
  // Only fresh ordinary Live uses this shoulder-to-shoulder preview. A saved
  // draft must not label current inventory or development as its frozen build.
  const build = !draft && !champion ? {
    worn: (state.archive.rarityPoolV1===4||(state.archive.rarityPoolV1===5||(state.archive.rarityPoolV1===6||state.archive.rarityPoolV1===7))) || state.archive.rarityOverlapV1===1 && !state.trialPartner && !selection.elite && !state.sportResearch && rpg.athleteDevelopmentV1===3
      ? ordinaryKitBonus(state.archive,state.archive.equipped) : archiveBonus(state.archive.equipped), developed,
    ...((state.archive.rarityPoolV1===5||(state.archive.rarityPoolV1===6||state.archive.rarityPoolV1===7))?{gearEndurance:integerPoolEndurancePoints(kitItems(state.archive))}:{}),
    oneSet: state.cleared > 0 && !state.training && state.preparedAxis && comparativeAxes.includes(state.preparedAxis)
      ? state.preparedAxis : undefined,
  } : undefined;
  const other = leadingInput(getPartnerGrowth(state.athlete, partnerId).effectiveAxes);
  const receivingSide = draft ? draft.courtSideV1 : side;
  return {
    partnerName: partner.name,
    rivalName: rival.name,
    rivalStyle: ((draft ? Boolean(draft.courtLawV1) : careerWorldPage()) ? LAW_STYLES[rival.name] : undefined) ?? styleForRival(getRivalProfile(rival.name, rival.axes).styleKind),
    build,
    ...(hero && other ? { strengths: { hero, partner: other } } : {}),
    ...(receivingSide === 'left' || receivingSide === 'right' ? { receivingSide } : {}),
  };
}

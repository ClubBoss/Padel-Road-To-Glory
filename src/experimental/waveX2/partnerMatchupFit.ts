import type { PrimaryAxes } from '../../core/types';
import { d23RivalProfilePair } from '../livePractice/d23RivalAdapter';
import type { T } from './waveX2Model';

const AXES = ['power', 'agility', 'control'] as const;
type Strength = typeof AXES[number];

function leadingAxis(axes: Readonly<PrimaryAxes>): Strength | undefined {
  if (!AXES.every(a => Number.isFinite(axes[a]))) return;
  return AXES.find(axis => AXES.every(other => other === axis || axes[axis] > axes[other]));
}

/** Pure factual doubles pairing read connecting a partner's leading strength to a named rival pair's D23 profile. */
export function partnerMatchupFit(
  partnerName: string,
  partnerAxes: Readonly<PrimaryAxes>,
  rivalName: string | undefined,
  t: T,
): string | undefined {
  if (!rivalName) return;
  const pair = d23RivalProfilePair(rivalName);
  if (!pair || (pair[0] === 'all_rounder' && pair[1] === 'all_rounder')) return;
  const lead = leadingAxis(partnerAxes);
  if (!lead) return;
  const first = partnerName.split(' ')[0] ?? partnerName;
  const hasLobOrGlass = pair.includes('lob_specialist') || pair.includes('defensive_retriever');
  const hasNetOrPower = pair.includes('net_attacker') || pair.includes('power_finisher');

  if (hasLobOrGlass && !hasNetOrPower) {
    if (lead === 'power') return t(
      `${first}’s attacking pace helps punish short lobs when ${rivalName} lift off the glass.`,
      `Темп ${first} помогает наказывать короткие свечи, когда ${rivalName} поднимают мяч от стекла.`,
    );
    if (lead === 'agility') return t(
      `${first}’s court coverage tracks deep lobs and back-glass resets against ${rivalName}.`,
      `Охват корта ${first} помогает догонять глубокие свечи и возвраты от стекла против ${rivalName}.`,
    );
    return t(
      `${first}’s placement keeps balls low to limit ${rivalName}’s lob windows.`,
      `Точность ${first} держит мяч низко и сокращает окна для свечей ${rivalName}.`,
    );
  }
  if (hasNetOrPower) {
    if (lead === 'control') return t(
      `${first}’s placement keeps returns low against ${rivalName}’s net pressure and overheads.`,
      `Точность ${first} держит приём низко против давления у сетки и смэшей ${rivalName}.`,
    );
    if (lead === 'agility') return t(
      `${first}’s court coverage extends defense against ${rivalName}’s front-corner volleys.`,
      `Охват корта ${first} усиливает защиту от коротких ударов с лёта ${rivalName}.`,
    );
    return t(
      `${first}’s attacking pace answers ${rivalName}’s net pressure whenever space opens.`,
      `Темп ${first} позволяет отвечать на давление у сетки ${rivalName}, когда открывается коридор.`,
    );
  }
  if (lead === 'power') return t(
    `${first}’s attacking pace breaks up long deep-corner exchanges against ${rivalName}.`,
    `Темп ${first} помогает ломать затяжные розыгрыши по глубоким углам против ${rivalName}.`,
  );
  if (lead === 'agility') return t(
    `${first}’s court coverage defends wide deep angles against ${rivalName}.`,
    `Охват корта ${first} страхует широкие глубокие углы против ${rivalName}.`,
  );
  return t(
    `${first}’s placement holds steady in patient deep-corner rallies against ${rivalName}.`,
    `Точность ${first} помогает держать ритм в терпеливых розыгрышах против ${rivalName}.`,
  );
}

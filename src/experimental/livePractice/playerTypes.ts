import type { PlayerType } from './playerFormula';
import type { Style } from './simulation';

/** The type of each named pair, from the description its card already carries. A pair without a row plays the type of its plan. */
const PAIRS: Readonly<Record<string, PlayerType>> = {
  'Mia & Leo': 'allround', 'Nora & Sam': 'wall', 'Inez & Dani': 'hammer', 'Lina & Hugo': 'hands', 'Rafa & Bea': 'wall', 'Camila & Diego': 'hands',
  'Marcos & Elena': 'allround', 'Nadia & Victor': 'wall', 'Valeria & Tomas': 'wall', 'Bruno & Alba': 'hammer', 'Santi & Clara': 'maestro', 'Helena & Marco': 'allround',
  'Yara & Noa': 'wall', 'Jules & Ren': 'hammer', 'Aya & Emil': 'maestro',
  'Gala & Ivo': 'hands', 'Eva & Pablo': 'allround', 'Lara & Teo': 'hammer', 'Irene & Omar': 'wall',
};
const OF_STYLE: Readonly<Record<Style, PlayerType>> = { attacking: 'hammer', balanced: 'allround', defensive: 'wall' };
export const typeOfPair = (name: string, style: Style = 'balanced'): PlayerType => Object.hasOwn(PAIRS, name) ? PAIRS[name]! : OF_STYLE[style];
export const PARTNER_TYPE: Readonly<Record<string, PlayerType>> = { partner_mateo: 'hammer', partner_sofia: 'wall', partner_lucas: 'maestro' };

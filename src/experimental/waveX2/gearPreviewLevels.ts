import type {ArchiveCase,ArchiveProgress,ModelId} from '../bplus/archive';
import {rarityPoolModel} from '../bplus/rarityPool';
import {manualMergeProgress} from '../bplus/manualMerge';
import type {FrozenArtPiece} from './gearLevelArtTest';

/** Read only real claimed levels in the currently worn slots. A selected
 * unavailable/hidden model is previewed at I, never a potential upgrade. */
export function gearPreviewLevels(archive:ArchiveProgress,visibleCases:readonly ArchiveCase[],selected:ModelId,ownedSelected:boolean):readonly FrozenArtPiece[]{
 const model=rarityPoolModel(selected);
 if(!model)return [];
 const kit={...archive.equipped,[model.slot]:selected};
 return Object.values(kit).flatMap(id=>id?[{id,level:archive.owned.includes(id)&&(id!==selected||ownedSelected)?manualMergeProgress(archive,id,visibleCases).level:1}]:[]);
}

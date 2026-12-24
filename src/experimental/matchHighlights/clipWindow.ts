export const MAX_CLIP_TICKS = 12 * 60;
export const firstClipTick = (end:number) => Math.max(1, end - MAX_CLIP_TICKS + 1);

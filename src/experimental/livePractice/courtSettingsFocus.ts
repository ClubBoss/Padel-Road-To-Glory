/** Only take over tabbing at a modal boundary; ordinary field/tab order is native. */
export function wrapCourtSettingsFocus<T>(controls: readonly T[], current: T | null, backwards: boolean): T | undefined {
  const first = controls[0];
  const last = controls.at(-1);
  if (current === null || !controls.includes(current)) return backwards ? last : first;
  if (backwards && current === first) return last;
  if (!backwards && current === last) return first;
  return undefined;
}

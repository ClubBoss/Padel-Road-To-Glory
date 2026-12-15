/** Carry only explicitly enabled, supported presentation flags across the existing Cup round trip. */
export function cupPresentationCarry(search: string, experience: boolean, outcomes: boolean): string {
  const query = new URLSearchParams(search);
  return (experience && query.get('cupRoad5') === '1' ? '&cupRoad5=1' : '')
    + (outcomes && query.get('living5') === '1' ? '&living5=1' : '');
}

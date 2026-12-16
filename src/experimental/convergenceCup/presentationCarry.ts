/** Carry only explicitly enabled, supported presentation flags across the existing Cup round trip. */
export function cupPresentationCarry(search: string, experience: boolean, outcomes: boolean): string {
  const query = new URLSearchParams(search);
  const living = outcomes && query.get('living5') === '1';
  return (experience && query.get('cupRoad5') === '1' ? '&cupRoad5=1' : '')
    + (living ? '&living5=1' : '')
    + (living && query.get('careerNotes4') === '1' ? '&careerNotes4=1' : '');
}

/** Only the enhanced Cup return link expresses this one navigation intent. */
export function cupReturnToCareer(search: string, experience: boolean): boolean {
  const query = new URLSearchParams(search);
  return experience && query.get('cupRoad5') === '1' && query.get('cupReturn') === '1';
}

export function cupReturnCarry(search: string, experience: boolean): string {
  return experience && new URLSearchParams(search).get('cupRoad5') === '1' ? '&cupReturn=1' : '';
}

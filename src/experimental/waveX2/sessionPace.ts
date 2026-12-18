/** Session tempo is not part of sporting setup, the save, or tape. */
export function sessionPaceEnabled(pathname: string, query: URLSearchParams) {
  return /^\/playtest\/?$/.test(pathname) && query.getAll('sessionPace1').length === 1 &&
    query.get('sessionPace1') === '1' && !['liveChangeover1','cup','arena','proof','offline','localoffline','savekey','entry']
      .some(key => query.has(key));
}

export function openingPace<T extends object>({enabled,current,prepared,fresh,ordinary}: {
  enabled:boolean; current:T; prepared?:T; fresh:boolean; ordinary:boolean;
}): 1 | 3 {
  return enabled && fresh && ordinary && prepared === current ? 3 : 1;
}

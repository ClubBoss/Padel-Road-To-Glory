/**
 * The world list is personal, as in the real tour: partners who earned their points together stand side by side on the
 * same place, and the next pair follows after both of them (1, 1, 3, 3, 5, 5). The verified pair order and points are the
 * only source; nothing is recalculated here.
 */
export const personalPlace = (pairPlace: number): number => 2 * pairPlace - 1;
export type RankedPerson = Readonly<{ key: string; name: string; place: number; points: number; pair: string; side: 0 | 1; you?: true; partner?: true }>;
export function rankedPeople(rows: readonly { id: string; name: string; points: number }[], you: Readonly<{ id: string; name: string; partner: string }>, from = 0, to = rows.length): readonly RankedPerson[] {
  return rows.slice(from, to).flatMap((row, i) => {
    const place = personalPlace(from + i + 1), own = row.id === you.id, names = own ? [you.name, you.partner] : row.name.split(' & ');
    return names.slice(0, 2).map((name, side): RankedPerson => ({ key: `${row.id}-${side}`, name, place, points: row.points, pair: row.name, side: side as 0 | 1, ...(own ? side ? { partner: true as const } : { you: true as const } : {}) }));
  });
}

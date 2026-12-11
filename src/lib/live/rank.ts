/** Orders live search matches so a name that equals or starts with the query comes first. */
export function rankByName<T>(items: T[], query: string, name: (item: T) => string): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  const score = (item: T) => {
    const value = name(item).toLowerCase();
    if (value === needle) return 0;
    if (value.startsWith(needle)) return 1;
    if (value.split(/[\s\-–·.]+/).some(word => word.startsWith(needle))) return 2;
    return value.includes(needle) ? 3 : 4;
  };
  return items.map((item, index) => ({ item, index, s: score(item) })).sort((a, b) => a.s - b.s || a.index - b.index).map(x => x.item);
}

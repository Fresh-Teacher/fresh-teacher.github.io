import { createSearchRanker, normalizeSearch } from '../search-ranking';
import { decodeSearchEntry, type SearchIndex } from './catalog-shared';

export function searchGameIndex({ categories, games }: SearchIndex, query: string, limit = 60, category = '') {
  const rank = createSearchRanker(query);
  const matches: Array<{ index: number; title: string; score: number }> = [];
  for (let index = 0; index < games.length; index++) {
    const entry = games[index];
    if (!entry) continue;
    const name = categories[entry[1]] ?? '';
    if (category && normalizeSearch(name) !== normalizeSearch(category)) continue;
    const score = rank(entry[0], name);
    if (score !== null) matches.push({ index, title: entry[0], score });
  }
  matches.sort((a, b) => a.score - b.score || a.title.localeCompare(b.title) || a.index - b.index);
  return { total: matches.length, items: matches.slice(0, Math.max(1, Math.min(games.length, limit))).flatMap(match => {
    const entry = games[match.index];
    return entry ? [decodeSearchEntry(entry, categories)] : [];
  }) };
}
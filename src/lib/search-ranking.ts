/** Shared title matching: punctuation, word order, prefixes and conservative typos. */
export function normalizeSearch(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
}

function closeWord(a: string, b: string) {
  const limit = a.length >= 9 ? 2 : a.length >= 5 ? 1 : 0;
  if (!limit || /\d/.test(a) || Math.abs(a.length - b.length) > limit) return false;
  // A neighboring-key swap is one common typing mistake, not two unrelated edits.
  if (a.length === b.length) {
    const differences = [...a].flatMap((letter, index) => letter === b[index] ? [] : [index]);
    const [first, second] = differences;
    if (differences.length === 2 && first !== undefined && second === first + 1
      && a[first] === b[second] && a[second] === b[first]) return true;
  }
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min((current[j - 1] ?? 0) + 1, (previous[j] ?? 0) + 1,
        (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    if (Math.min(...current) > limit) return false;
    previous = current;
  }
  return (previous[b.length] ?? Infinity) <= limit;
}

/** Lower scores rank first; every query word must match, never an unrelated OR fallback. */
export function createSearchRanker(query: string) {
  const normalized = normalizeSearch(query);
  const terms = normalized.split(' ').filter(Boolean).slice(0, 12);
  const compact = terms.join('');
  return (title: string, context = ''): number | null => {
    if (!terms.length) return null;
    const name = normalizeSearch(title);
    const extra = normalizeSearch(context);
    const joined = name.replace(/ /g, '');
    if (name === normalized || joined === compact) return 0;
    if (name.startsWith(normalized) || (compact.length >= 3 && joined.startsWith(compact))) return 1;
    const words = `${name} ${extra}`.split(' ').filter(Boolean);
    let fuzzy = 0;
    for (const term of terms) {
      if (words.some(word => word === term || (term.length >= 2 && word.startsWith(term)))) continue;
      if (words.some(word => closeWord(term, word)) || (terms.length === 1 && closeWord(term, joined))) {
        fuzzy += 1;
      } else return null;
    }
    return (name.includes(normalized) ? 2 : terms.every(term => name.split(' ').some(word => word.startsWith(term))) ? 3 : 5) + fuzzy * 10;
  };
}
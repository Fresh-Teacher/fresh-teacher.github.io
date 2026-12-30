export type DirectoryStation = {
  stationuuid: string; name: string; countrycode: string; state?: string;
  url: string; url_resolved?: string; favicon?: string; homepage?: string;
  language?: string; tags?: string; lastcheckok: number; votes?: number;
};
export type StationRow = [string, string, string, string, string, string, string, string, string, string];

export function streamKey(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:') return '';
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch { return ''; }
}

function genre(tags: string) {
  if (/religio|christian|gospel|faith|islam|quran|catholic|bible|spiritual/i.test(tags)) return 'Faith';
  if (/sport/i.test(tags)) return 'Sports';
  if (/news|talk|information|politic/i.test(tags)) return 'News & Talk';
  return 'Music';
}

export function buildRadioSnapshot(records: DirectoryStation[], countries: { code: string }[], presets: string[][]) {
  const countryCodes = new Set(countries.map(country => country.code));
  const seen = new Set(presets.map(row => `UG:${streamKey(row[5] ?? '')}`));
  const ids = new Set<string>();
  const rows: StationRow[] = [];
  const excluded = { failedHealthCheck: 0, nonHttpsOrInvalidStream: 0, missingCountryOrIdentity: 0, duplicate: 0 };
  for (const station of [...records].sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0) || a.stationuuid.localeCompare(b.stationuuid))) {
    if (station.lastcheckok !== 1) { excluded.failedHealthCheck++; continue; }
    const stream = (station.url_resolved || station.url).trim();
    const key = streamKey(stream);
    if (!key) { excluded.nonHttpsOrInvalidStream++; continue; }
    const code = station.countrycode.trim().toUpperCase();
    if (!countryCodes.has(code) || !station.stationuuid || !station.name.trim()) { excluded.missingCountryOrIdentity++; continue; }
    if (seen.has(`${code}:${key}`) || ids.has(station.stationuuid)) { excluded.duplicate++; continue; }
    seen.add(`${code}:${key}`); ids.add(station.stationuuid);
    const tags = station.tags ?? '';
    rows.push([`rb-${station.stationuuid}`, station.name.trim(), code, station.state ?? '', genre(tags), stream,
      streamKey(station.favicon ?? '') ? station.favicon ?? '' : '', station.homepage ?? '', station.language ?? '', tags]);
  }
  return { rows, excluded };
}
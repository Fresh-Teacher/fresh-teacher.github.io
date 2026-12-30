import { readFile, writeFile } from 'node:fs/promises';
import { liveTvCountryCounts } from '../src/lib/freshflix/live-tv';
import { buildCatalogSummary, getVjCatalog, getNonTranslatedCatalog, listTranslatedMovies, listNonTranslatedMovies, localMovieId } from '../src/lib/freshflix/luganda-movies';
import radioMetadata from '../src/lib/music/radio-catalog-metadata.json';

// Production builds regenerate this summary; run bun run counts:entertainment for a manual refresh.
// Only this tiny summary enters the Entertainment page, not the full catalogs.
const read = async (path: string) => JSON.parse(await readFile(path, 'utf8'));
const [music, djerycom, freshteacher, games, videos] = await Promise.all([
  read('public/data/music-catalog/browse.json'),
  read('public/data/music-catalog/djerycom/index.json'),
  read('public/data/music-catalog/freshteacher/index.json'),
  read('public/fresh-games/data/catalog/manifest.json'),
  read('src/data/freshflix/educational-videos.json'),
]);
const counts = {
  flix: getVjCatalog('all', 0, 1).total + getNonTranslatedCatalog(null, 0, 1).total,
  radio: radioMetadata.totalStations,
  tv: [...liveTvCountryCounts.values()].reduce((sum, count) => sum + count, 0),
  tube: videos.length,
  music: music.totalTracks + djerycom.totalTracks + freshteacher.totalTracks,
  games: games.total,
};
await writeFile('src/data/entertainment-counts.json', JSON.stringify(counts, null, 2) + '\n');
await writeFile('src/data/freshflix/visible-movie-ids.json', JSON.stringify([...new Set([...listTranslatedMovies(), ...listNonTranslatedMovies()].map(localMovieId))]) + '\n');
await writeFile('src/data/freshflix/catalog-summary.json', JSON.stringify(buildCatalogSummary(), null, 2) + '\n');
console.log(counts);
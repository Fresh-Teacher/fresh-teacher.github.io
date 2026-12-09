import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

type Movie = {
  title: string;
  year: number;
  genreIds?: number[];
};

type GenreCache = Record<string, number[]>;

const ROOT = process.cwd();
const CATALOG = path.join(ROOT, "src/data/freshflix/luganda-movies.json");
const CACHE = "/tmp/freshflix-genre-cache.json";
const CONCURRENCY = 10;

const BY_VJ_SUFFIX = /\s+by\s+(?:vj\s+)?(?:ice\s*p|junior|emmy|kevo|muba|jingo|kevin|mark|lance|ulio)\b.*$/i;
const PART_SUFFIX = /\s+part\s*(\d+)\s*$/i;
const cleanTitle = (title: string) => title.replace(BY_VJ_SUFFIX, "").replace(PART_SUFFIX, "").trim();
const keyFor = (title: string, year: number) => `${cleanTitle(title)}\u0000${year}`;

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

async function atomicWrite(file: string, value: unknown) {
  const temporary = `${file}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(temporary, file);
}

async function tmdb(pathname: string, params: Record<string, string>) {
  const key = process.env["TMDB_API_KEY"];
  if (!key) throw new Error("TMDB_API_KEY is required");
  const url = new URL(`https://api.themoviedb.org/3${pathname}`);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const headers: Record<string, string> = { accept: "application/json" };
  if (key.length > 40) headers["Authorization"] = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
      if (response.status === 429 || response.status >= 500) {
        const retryAfter = Number(response.headers.get("retry-after"));
        await new Promise((resolve) => setTimeout(resolve, Number.isFinite(retryAfter) ? retryAfter * 1000 : 500 * 2 ** attempt));
        continue;
      }
      if (!response.ok) throw new Error(`Movie data request failed (${response.status})`);
      return await response.json() as { results?: { genre_ids?: number[] }[] };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
    }
  }
  throw lastError ?? new Error("Movie data request failed");
}

async function findGenres(title: string, year: number) {
  const query = cleanTitle(title);
  if (!query) return [];
  let response = await tmdb("/search/movie", { query, year: String(year), include_adult: "false" });
  let hits = response.results ?? [];
  if (hits.length === 0) {
    response = await tmdb("/search/movie", { query, include_adult: "false" });
    hits = (response.results ?? []).filter((hit) => {
      const releaseYear = Number.parseInt(((hit as { release_date?: string }).release_date ?? "").slice(0, 4), 10);
      return !Number.isFinite(releaseYear) || Math.abs(releaseYear - year) <= 2;
    });
  }
  const best = hits[0];
  return [...new Set(best?.genre_ids ?? [])].sort((a, b) => a - b);
}

const movies = await readJson<Movie[]>(CATALOG, []);
if (movies.length === 0) throw new Error("The local movie catalog is empty");
const cache = await readJson<GenreCache>(CACHE, {});
const jobs = new Map<string, { title: string; year: number }>();
for (const movie of movies) {
  const key = keyFor(movie.title, movie.year);
  if (!cache[key] && !jobs.has(key)) jobs.set(key, { title: movie.title, year: movie.year });
}

let cursor = 0;
let completed = 0;
let writes = 0;
const entries = [...jobs.entries()];
async function worker() {
  while (cursor < entries.length) {
    const current = cursor++;
    const job = entries[current];
    if (!job) return;
    const [key, movie] = job;
    cache[key] = await findGenres(movie.title, movie.year);
    completed += 1;
    writes += 1;
    if (writes >= 25 || completed === entries.length) {
      writes = 0;
      await atomicWrite(CACHE, cache);
      console.log(`Indexed ${completed}/${entries.length} remaining titles`);
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

let unmatched = 0;
const indexed = movies.map((movie) => {
  const genreIds = cache[keyFor(movie.title, movie.year)] ?? [];
  if (genreIds.length === 0) unmatched += 1;
  return { ...movie, genreIds };
});
const serialized = JSON.stringify(indexed, null, 2).replace(
  /"genreIds": \[\n((?:\s*\d+,?\n?)+)\s*\]/g,
  (_match, values: string) => `"genreIds": [${(values.match(/\d+/g) ?? []).join(", ")}]`,
);
const temporaryCatalog = `${CATALOG}.${process.pid}.tmp`;
await writeFile(temporaryCatalog, `${serialized}\n`, "utf8");
await rename(temporaryCatalog, CATALOG);
console.log(`Genre index complete: ${movies.length} releases, ${entries.length} new lookups, ${unmatched} releases without a metadata match.`);

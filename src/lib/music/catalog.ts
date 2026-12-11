import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { queryOptions } from '@tanstack/react-query';
import { notFound, type NotFoundError } from '@tanstack/react-router';
import { adaptArtist, normalize, LIVE_RADIO_ARTIST_ID, type RawArtist, type ArtistSummary, type BrowseData, type SongResult } from './types';
import type { ExtraCatalog, ExtraSearch } from './catalog-extra';

const fetchCatalog = createIsomorphicFn()
 .server((path: string) => {
  const request = getRequest();
  const headers = new Headers({ accept: 'application/json' });
  // Preview access is session-protected. Only forward access credentials to
  // this request's own origin, never to an artwork/audio host or a redirect.
  for (const name of ['cookie', 'authorization']) {
   const value = request.headers.get(name);
   if (value) headers.set(name, value);
  }
  return fetch(new URL(path, request.url), { headers, redirect: 'manual' });
 })
 .client((path: string) => fetch(path));
/**
 * A record that simply is not there is not a server failure. The preview answers
 * a JSON request for an absent file with 406, while static hosting answers 404.
 */
export function catalogResponseError(response: Response): Error | NotFoundError | undefined {
 if (response.status >= 400 && response.status < 500) return notFound();
 if (!response.ok) return new Error('The music collection could not be loaded.');
 return undefined;
}
export async function readCatalog<T>(path: string): Promise<T> {
 if (!/^[a-zA-Z0-9/-]+\.json$/.test(path)) throw notFound();
 const response = await fetchCatalog(`/data/music-catalog/${path}`);
 const error = catalogResponseError(response);
 if (error) throw error;
 return response.json() as Promise<T>;
}
const cache = { staleTime: 300_000, gcTime: 60_000 };
const EMPTY_EXTRA: ExtraCatalog = { totalTracks: 0, artists: [], collections: [] };
const EMPTY_EXTRA_SEARCH: ExtraSearch = { songs: [] };

/** The second provider is optional: an absent or broken file must not take the main catalog down. */
async function optionalCatalog<T>(path: string, fallback: T): Promise<T> {
  try { return await readCatalog<T>(path); } catch { return fallback; }
}
/** Added providers, each in its own folder; merged so pages see one extra catalog. */
export const EXTRA_PROVIDERS = ['djerycom', 'freshteacher'] as const;
export const extraCatalog = async (): Promise<ExtraCatalog> => {
  const parts = await Promise.all(EXTRA_PROVIDERS.map(p => optionalCatalog<ExtraCatalog>(`${p}/index.json`, EMPTY_EXTRA)));
  return { totalTracks: parts.reduce((n, p) => n + p.totalTracks, 0), artists: parts.flatMap(p => p.artists), collections: parts.flatMap(p => p.collections) };
};
const extraSearch = async (): Promise<ExtraSearch> => {
  const parts = await Promise.all(EXTRA_PROVIDERS.map(p => optionalCatalog<ExtraSearch>(`${p}/search.json`, EMPTY_EXTRA_SEARCH)));
  return { songs: parts.flatMap(p => p.songs) };
};
function artistLetter(artist: ArtistSummary) { return normalize(artist.name).charAt(0).toUpperCase().replace(/[^A-Z]/, '#') || '#'; }
export const browseOptions = () => queryOptions({queryKey:['browse'],queryFn:async()=>{
 const [browse, extra] = await Promise.all([readCatalog<BrowseData>('browse.json'), extraCatalog()]);
 const alphabet = {...browse.alphabet};
 for (const artist of extra.artists) { const letter = artistLetter(artist); alphabet[letter] = (alphabet[letter] ?? 0) + 1; }
 return {...browse, totalArtists: browse.totalArtists + extra.artists.length, totalTracks: browse.totalTracks + extra.totalTracks, alphabet};
},...cache});
export const artistOptions = (id:string, stationId?: string) => queryOptions({queryKey: stationId && id === LIVE_RADIO_ARTIST_ID ? ['artist', id, stationId] : ['artist',id],queryFn:async()=>{
 if(!/^[a-z0-9-]+$/.test(id)) throw notFound();
 // Stations are bundled in memory, so they never appear as an artist file.
 if (id === LIVE_RADIO_ARTIST_ID) return (await import('./live-radio-artist')).liveRadioArtist(stationId);
 return adaptArtist(id,await readCatalog<RawArtist>(`artists/${id}.json`));
},...cache});
export const directoryOptions = (letter:string,page:number) => queryOptions({queryKey:['directory',letter,page],queryFn:async()=>{
 if(!['All','#',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].includes(letter) || !Number.isInteger(page) || page<1) throw notFound();
  const [browse,extra]=await Promise.all([readCatalog<BrowseData>('browse.json'),extraCatalog()]);
  const originalTotal=letter==='All'?browse.totalArtists:(browse.alphabet[letter] ?? 0);
  const added=letter==='All'?extra.artists:extra.artists.filter(artist=>artistLetter(artist)===letter);
  const total=originalTotal+added.length;
 const pageSize=letter==='All'?100:48;
 if(page>Math.ceil(total/pageSize)) throw notFound();
  const offset=(page-1)*pageSize;
  const items:ArtistSummary[]=[];
  if(offset<originalTotal) {
   const data=await readCatalog<{items:ArtistSummary[]}>(letter==='All'?`directory/${page}.json`:`alphabet/${letter==='#'?'other':letter}-${page}.json`);
   items.push(...data.items);
  }
  items.push(...added.slice(Math.max(0,offset-originalTotal),Math.max(0,offset+pageSize-originalTotal)));
  return {items,total,pageSize};
},...cache});
interface SearchShard { key:string; pages:number; count:number }
export const searchOptions = (q:string,page:number) => queryOptions({ queryKey:['search',q,page], queryFn:async()=>{
 const text=normalize(q); if(text.length<2) return {artists:[] as ArtistSummary[],songs:[] as SongResult[],more:false};
  const [manifest,extra,index]=await Promise.all([readCatalog<Record<string,SearchShard>>('search-manifest.json'),extraSearch(),extraCatalog()]);
 const token=text.split(' ')[0] ?? '';
 const a=manifest[`a-${token.slice(0,2)}`], s=token.length>=3?manifest[`s-${token.slice(0,3)}`]:undefined;
  const load = async <T extends {name?:string;title?:string}>(shard:SearchShard|undefined,added:T[]):Promise<{items:T[];more:boolean}> => {
  const items:T[]=[];
  let matches=0;
  const offset=(page-1)*200;
   for(let shardPage=1;shard && shardPage<=shard.pages;shardPage++) {
   const rows=await readCatalog<T[]>(`search/${shard.key}-${shardPage}.json`);
   for(const row of rows) {
    if(!normalize(row.name ?? row.title ?? '').includes(text)) continue;
    if(matches++<offset) continue;
    if(items.length===200) return {items,more:true};
    items.push(row);
   }
  }
   for(const row of added) {
    if(!normalize(row.name ?? row.title ?? '').includes(text)) continue;
    if(matches++<offset) continue;
    if(items.length===200) return {items,more:true};
    items.push(row);
   }
  return {items,more:false};
 };
  const [artists,songs]=await Promise.all([load<ArtistSummary>(a,index.artists),load<SongResult>(s,extra.songs)]);
 return {artists:artists.items,songs:songs.items,more:artists.more || songs.more};
 },...cache });
const siteOrigin = createIsomorphicFn()
  .server(() => { try { return new URL(getRequest().url).origin; } catch { return ''; } })
  .client(() => { try { return window.location.origin; } catch { return ''; } });

/** Joins an origin and a path; falls back to the path alone when the origin is unknown. */
export function withOrigin(origin: string, path: string) {
  const base = origin.replace(/\/+$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${suffix}` : suffix;
}

/** Canonical and social tags need absolute URLs; crawlers ignore relative ones. */
export function absoluteUrl(path?: string) {
  if (!path) return undefined;
  if (/^https?:\/\//.test(path)) return path;
  return withOrigin(siteOrigin(), path);
}

/** Cover art usable in a share preview: real https artwork, never a placeholder. */
export function shareImage(cover?: string) {
  return cover && cover.startsWith('https://') && !cover.includes('no_cover') ? cover : undefined;
}
/** Radio lives under /radio inside Fresh Teacher's Platform, so canonical links carry that prefix. */
export function radioPath(path?: string) {
  if (!path || /^https?:\/\//.test(path) || path === '/radio' || path.startsWith('/radio/')) return path;
  if (path === '/') return '/radio';
  return path.startsWith('/') ? `/radio${path}` : `/radio/${path}`;
}
export function musicHead(title:string,description:string,image?:string,path?:string,type='website') {
 const url = absoluteUrl(radioPath(path));
 return {
  meta:[
   {title:`${title} — Fresh Radio`},
   {name:'description',content:description},
   {property:'og:title',content:`${title} — Fresh Radio`},
   {property:'og:description',content:description},
   {property:'og:type',content:type},
   {name:'twitter:card',content:'summary_large_image'},
   ...(url?[{property:'og:url',content:url}]:[]),
   ...(image?.startsWith('https://')?[{property:'og:image',content:image},{name:'twitter:image',content:image}]:[]),
  ],
  links:url?[{rel:'canonical',href:url}]:[],
 };
}

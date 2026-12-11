export interface MusicTrack { id: string; title: string; artist: string; artistId: string; audioUrl: string; cover: string; kind?: 'radio'; station?: { frequency: string; location: string; language: string; website: string; region?: string; genre?: string; country?: string; countryCode?: string; tags?: string; status?: 'live' | 'scheduled' } }
export interface ArtistSummary { id: string; name: string; sourceSlug: string; trackCount: number; data: string; imageUrl: string }
export interface RawArtist { artist: { name: string; slug: string; image_url?: string; verified?: boolean }; tracks: Array<{ song_id?: string; title?: string; cover?: string; audio_url?: string }> }
export interface ArtistData { id: string; name: string; image: string; tracks: MusicTrack[] }
export interface BrowseData { totalArtists: number; totalTracks: number; artists: ArtistSummary[]; tracks: MusicTrack[]; alphabet: Record<string, number> }
export interface SongResult { id: string; title: string; artist: string; artistId: string }
export const LIVE_RADIO_ARTIST_ID = 'live-radio';
export function normalize(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
export function adaptArtist(id: string, data: RawArtist): ArtistData {
 return { id, name: data.artist.name, image: data.artist.image_url ?? '', tracks: data.tracks.map((t,i) => ({ id: `${t.song_id ?? i}-${i}`, title: t.title || 'Untitled', artist: data.artist.name, artistId:id, audioUrl:t.audio_url ?? '', cover:t.cover || data.artist.image_url || '' })) };
}
export const PAGE_SIZE = 25;
export function pageNumber(value: unknown) { const n=Number(value); return Number.isFinite(n) ? Math.max(1,Math.floor(n)) : 1; }
export function songInArtist(artist: ArtistData, id: string) { return artist.tracks.find(t=>t.id===id); }

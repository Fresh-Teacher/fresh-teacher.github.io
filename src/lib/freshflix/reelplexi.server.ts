import type { MediaCardData, MediaDetail } from './movie-catalog';
import { isReelplexiMovie, REELPLEXI_ID_BASE, reelplexiCardId, type ReelplexiPlayback } from './reelplexi';
import type { Database } from '@/integrations/supabase/types';
type Title = Database['public']['Tables']['reelplexi_titles']['Row'];
const fields = 'id,provider_id,kind,title,year,minutes,language,genres,description,poster_url,vj,tmdb_id,visible,synced_at' as const;
function card(row: Title): MediaCardData {
  const vj = row.vj && !/^non.?translated$/i.test(row.vj) ? row.vj : null;
  const poster = /^https:\/\//.test(row.poster_url) ? row.poster_url : null;
  return { id: reelplexiCardId(row.id), kind: row.kind === 'tv' ? 'tv' : 'movie', title: row.title,
    year: String(row.year ?? ''), poster, backdrop: poster, rating: 0, overview: row.description,
    badge: vj ? 'translated' : 'non-translated', cardVj: vj, ...(vj ? { lugandaVj: vj } : {}) };
}
/** Public projections only; no provider request, credential, write, or unbounded scan. */
export async function reelplexiShelf(query?: string): Promise<MediaCardData[]> {
  try {
    const { supabasePublic } = await import('@/integrations/supabase/client.server');
    let request = supabasePublic.from('reelplexi_titles').select(fields).eq('visible', true).eq('kind', 'movie');
    if (query !== undefined) {
      const text = query.trim().slice(0, 80).replace(/[\\%_]/g, '\\$&');
      if (text.length < 2) return [];
      request = request.ilike('title', `%${text}%`);
    }
    const { data, error } = await request.order('year', { ascending: false, nullsFirst: false }).order('id', { ascending: false }).limit(24);
    if (error) return [];
    return (data ?? []).map(card);
  } catch { return []; } // Cloud failure must not remove the original archive.
}
export async function reelplexiDetail(id: number): Promise<MediaDetail | null> {
  if (!isReelplexiMovie(id)) return null;
  const { supabasePublic } = await import('@/integrations/supabase/client.server');
  const { data: row, error } = await supabasePublic.from('reelplexi_titles').select(fields)
    .eq('id', -id - REELPLEXI_ID_BASE).eq('visible', true).eq('kind', 'movie').maybeSingle();
  if (error || !row) return null;
  // Only a genuine shared TMDB identifier groups different VJs, never title guessing.
  const siblings = row.tmdb_id ? await supabasePublic.from('reelplexi_titles').select('id,vj,provider_id')
    .eq('tmdb_id', row.tmdb_id).eq('kind', 'movie').eq('visible', true).order('id').limit(30) : { data: [row] };
  return { ...card(row), genres: row.genres, runtime: row.minutes ? `${row.minutes} min` : '', tagline: '',
    trailerKey: null, cast: [], similar: [], reelplexi: { providerId: row.provider_id,
      versions: (siblings.data ?? [row]).map(s => ({ id: reelplexiCardId(s.id), vj: s.vj, providerId: s.provider_id })) } };
}
export async function reelplexiPlayback(id: number, _mode: 'stream' | 'embed'): Promise<ReelplexiPlayback> {
  // Fail closed until the provider's actual signing contract and connection are available.
  // Do not invent HMAC headers or issue unsigned requests with the owner's live key.
  const detail = await reelplexiDetail(id);
  return detail ? { status: 'pending', message: 'Reelplexi playback is being connected. Please try again later.' }
    : { status: 'unavailable', message: 'This movie is unavailable.' };
}

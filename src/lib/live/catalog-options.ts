import { queryOptions } from '@tanstack/react-query';
import { loadRadioCatalog, ugandaStations } from '@/lib/music/live-stations';
import { loadTvCatalog, liveTvChannels, getLiveTvChannel, type LiveTvSearch } from '@/lib/freshflix/live-tv';

// Immutable public snapshots: load only on directory/search requests, not hover.
export const radioCatalogOptions = (international = true) => queryOptions({
  queryKey: ['international-radio', international], queryFn: international ? loadRadioCatalog : async () => ugandaStations,
  staleTime: Infinity, gcTime: 60_000,
});
export const tvCatalogOptions = (international = true) => queryOptions({
  queryKey: ['international-tv', international], queryFn: international ? loadTvCatalog : async () => liveTvChannels,
  staleTime: Infinity, gcTime: 60_000,
});
export function needsInternationalTv(search: LiveTvSearch) {
  if (search.channel) return !getLiveTvChannel(search.channel) || getLiveTvChannel(search.channel)?.countryCode !== 'UG';
  return Boolean(search.continent || (search.country && search.country !== 'UG'));
}
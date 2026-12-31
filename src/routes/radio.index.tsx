import { PageAd } from '@/components/page-ad';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { radioCatalogOptions } from '@/lib/live/catalog-options';
import { CatalogError, MissingMusic } from '@/components/music/CatalogUI';
import { Globe, Play, Search } from 'lucide-react';
import { FeaturedStations } from '@/components/shared/FeaturedStations';
import { useDeferredValue, useMemo } from 'react';
import { continents, isContinent } from '@/lib/live/continents';
import { Button } from '@/components/ui/button';
import { FilterSelect } from '@/components/shared/FilterSelect';
import { ProgressiveRadioDirectory } from '@/components/music/ProgressiveRadioDirectory';
import { countryStationCounts, filterStations, heroStations, liveStations, radioCatalogMetadata, radioCountries, stationGenres, stationRegions } from '@/lib/music/live-stations';

export const Route = createFileRoute('/radio/')({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { q?: string; region?: string; genre?: string; country?: string; continent?: string } => ({
    ...(isContinent(search['continent']) ? { continent: search['continent'] } : {}),
    ...(typeof search['q'] === 'string' && search['q'] ? { q: search['q'] } : {}),
    ...(typeof search['region'] === 'string' && search['region'] ? { region: search['region'] } : {}),
    ...(typeof search['genre'] === 'string' && search['genre'] ? { genre: search['genre'] } : {}),
    ...(typeof search['country'] === 'string' && radioCountries.some(country => country.name === search['country']) ? { country: search['country'] } : {}),
  }),
  loaderDeps: ({ search }) => ({ international: search.country !== 'Uganda' }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(radioCatalogOptions(deps.international)),
  errorComponent: CatalogError,
  notFoundComponent: MissingMusic,
  head: () => ({ meta: [
    { title: 'Worldwide Live Radio Stations | Fresh Radio' },
    { name: 'description', content: `Explore ${radioCatalogMetadata.totalStations.toLocaleString('en')} live radio stations across ${radioCatalogMetadata.countriesWithStations} countries and territories, including Uganda’s favorites.` },
    { property: 'og:title', content: 'Worldwide Live Radio Stations | Fresh Radio' },
    { property: 'og:description', content: 'Listen to international radio by country, station name, language and genre, alongside your favorite Ugandan stations.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
    ...(heroStations[0]?.cover ? [{ property: 'og:image', content: heroStations[0].cover }, { name: 'twitter:image', content: heroStations[0].cover }] : []),
  ] }),
  component: LiveRadioPage,
});

function LiveRadioPage() {
  const { q = '', region = '', genre = '', country = '', continent = '' } = Route.useSearch();
  const { data: catalog } = useSuspenseQuery(radioCatalogOptions(country !== 'Uganda'));
  const navigate = Route.useNavigate();
  const set = (patch: { q?: string; region?: string; genre?: string; country?: string; continent?: string }) => {
    const next = { q, region, genre, country, continent, ...patch };
    void navigate({ to: '.', replace: true, search: { ...(next.q ? { q: next.q } : {}), ...(next.region ? { region: next.region } : {}), ...(next.genre ? { genre: next.genre } : {}), ...(next.country ? { country: next.country } : {}), ...(next.continent ? { continent: next.continent } : {}) } });
  };
  // Typing stays responsive: the 48,000-station filter runs on the deferred text.
  const deferredQ = useDeferredValue(q);
  const stations = useMemo(() => filterStations(deferredQ, region, genre, country, continent, catalog), [deferredQ, region, genre, country, continent, catalog]);
  return <>
    {!q && !region && !genre && !continent && (!country || country === 'Uganda') && <FeaturedStations label="Fresh Radio" stations={heroStations.map(station => ({
      id: station.id, title: station.title, logo: station.cover, location: station.station?.location ?? 'Uganda',
      detail: [station.station?.frequency, station.station?.language, station.station?.genre].filter(Boolean).join(' · '),
      scheduled: station.station?.status === 'scheduled',
      action: <Link to="/radio/station/$stationId" params={{ stationId: station.id }} preload={false} className="freshflix-featured-watch"><Play size={18} fill="currentColor" aria-hidden="true" />Listen live</Link>,
    }))} />}
    <div className="live-radio-page">
    <header className="home-intro live-radio-intro"><div><p className="home-eyebrow"><Globe className="size-4" />Fresh Radio · Worldwide</p><h1>Live radios</h1></div></header>
    <div className="live-radio-search"><Search className="size-4" aria-hidden="true" /><input aria-label="Search radio stations" placeholder="Search stations, countries or languages" value={q} onChange={event => set({ q: event.target.value })} type="search" /></div>
    <div className="filter-select-row">
      <FilterSelect label="Continent" allLabel="All continents" options={continents} value={continent} onPick={v => set({ continent: v, country: '', region: '' })} />
      <FilterSelect label="Country" allLabel="All countries" pinned={['Uganda', 'Kenya', 'Tanzania', 'Nigeria', 'South Africa', 'United Kingdom', 'United States']} options={radioCountries.map(c => c.name).filter(name => (countryStationCounts.get(name) ?? 0) > 0)} optionLabel={name => `${name} (${countryStationCounts.get(name) ?? 0})`} value={country} onPick={v => set({ country: v, region: '', continent: '' })} />
      {country === 'Uganda' && <FilterSelect label="Region" allLabel="All regions" options={stationRegions} value={region} onPick={v => set({ region: v })} />}
      <FilterSelect label="Genre" allLabel="All genres" options={stationGenres} value={genre} onPick={v => set({ genre: v })} />
    </div>
    <div className="live-radio-chips mt-4" aria-label="Popular countries">
      {['', 'Uganda', 'Kenya', 'Tanzania', 'Nigeria', 'South Africa', 'United Kingdom', 'United States', 'India'].map(name => <Button key={name || 'all'} variant="outline" aria-pressed={country === name} onClick={() => set({ country: name, region: '', continent: '' })}>{name || 'Worldwide'}</Button>)}
    </div>
    {stations.length > 0 && <PageAd />}
    <div className="mt-4"><ProgressiveRadioDirectory key={JSON.stringify([deferredQ, region, genre, country, continent])} stations={stations} /></div>
    {!stations.length && <div role="status" className="py-12 text-center text-muted-foreground"><p>{country && !countryStationCounts.get(country) ? `No stations available for ${country} in this snapshot.` : 'No stations match these filters.'}</p><Button variant="ghost" className="mt-3" onClick={() => set({ q: '', country: '', region: '', genre: '', continent: '' })}>Reset filters</Button></div>}
  </div></>;
}

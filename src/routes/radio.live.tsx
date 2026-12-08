import { createFileRoute } from '@tanstack/react-router';
import { Radio, Search } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FilterSelect } from '@/components/shared/FilterSelect';
import { StationCards } from '@/components/music/LiveStations';
import { filterStations, liveStations, stationGenres, stationRegions } from '@/lib/music/live-stations';

const PAGE = 24;

export const Route = createFileRoute('/radio/live')({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { q?: string; region?: string; genre?: string } => ({
    ...(typeof search['q'] === 'string' && search['q'] ? { q: search['q'] } : {}),
    ...(typeof search['region'] === 'string' && search['region'] ? { region: search['region'] } : {}),
    ...(typeof search['genre'] === 'string' && search['genre'] ? { genre: search['genre'] } : {}),
  }),
  head: () => ({ meta: [
    { title: 'Live Ugandan Radio Stations | Fresh Radio' },
    { name: 'description', content: `Listen live to ${liveStations.length}+ Ugandan radio stations — Galaxy FM, Radio Simba, Capital FM, Crooze FM and more.` },
    { property: 'og:title', content: 'Live Ugandan Radio Stations | Fresh Radio' },
    { property: 'og:description', content: 'Tune in to Ugandan radio from Kampala, Eastern, Northern and Western Uganda.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: LiveRadioPage,
});

function LiveRadioPage() {
  const { q = '', region = '', genre = '' } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [limit, setLimit] = useState(PAGE);
  const set = (patch: { q?: string; region?: string; genre?: string }) => {
    setLimit(PAGE);
    const next = { q, region, genre, ...patch };
    void navigate({ to: '.', replace: true, search: { ...(next.q ? { q: next.q } : {}), ...(next.region ? { region: next.region } : {}), ...(next.genre ? { genre: next.genre } : {}) } });
  };
  const stations = filterStations(q, region, genre);
  return <div className="live-radio-page">
    <header className="home-intro"><div><p className="home-eyebrow"><Radio className="size-4" />Fresh Radio</p><h1>Live radios</h1></div><span className="text-sm text-muted-foreground">{stations.length} of {liveStations.length} stations</span></header>
    <div className="live-radio-search"><Search className="size-4" aria-hidden="true" /><input aria-label="Search radio stations" placeholder="Search name, frequency or region" value={q} onChange={event => set({ q: event.target.value })} type="search" /></div>
    <div className="filter-select-row">
      <FilterSelect label="Region" allLabel="All regions" options={stationRegions} value={region} onPick={v => set({ region: v })} />
      <FilterSelect label="Genre" allLabel="All genres" options={stationGenres} value={genre} onPick={v => set({ genre: v })} />
    </div>
    <div className="mt-4"><StationCards stations={stations.slice(0, limit)} /></div>
    {stations.length > limit && <div className="live-radio-more"><Button variant="outline" onClick={() => setLimit(limit + PAGE)}>Show more stations ({stations.length - limit} left)</Button></div>}
    {!stations.length && <p role="status" className="py-12 text-center text-muted-foreground">No stations found.</p>}
  </div>;
}

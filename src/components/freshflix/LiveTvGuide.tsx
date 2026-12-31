import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { continents } from '@/lib/live/continents';
import { Play, RadioTower, RotateCcw, Search } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/freshflix/ui/button';
import { FilterSelect } from '@/components/shared/FilterSelect';
import { LiveTvArtwork, LiveTvChannelCard } from './LiveTvCard';
import { defaultLiveTvChannel, filterLiveTvChannels, getLiveTvChannel, liveTvChannels, liveTvCategories, liveTvRegions, liveTvCountries, liveTvCountryCounts, liveTvChannelsInCountry, type LiveTvSearch, type LiveTvChannel } from '@/lib/freshflix/live-tv';
import { closePageDock } from '@/lib/freshflix/video-dock';
import { FeaturedStations } from '@/components/shared/FeaturedStations';
import { heroLiveTvChannels } from '@/lib/freshflix/live-tv';

const LiveTvPlayer = lazy(() => import('./LiveTvPlayer'));
const POPULAR = ['UG', 'KE', 'TZ', 'NG', 'ZA', 'QA', 'GB', 'US', 'FR', 'IN'];
const countryOptions = liveTvCountries.filter(entry => (liveTvCountryCounts.get(entry.code) ?? 0) > 0);
const popularCountries = POPULAR.flatMap(code => countryOptions.filter(entry => entry.code === code));

export function LiveTvGuide({ search, onSearchChange, catalog = liveTvChannels }: { search: LiveTvSearch; onSearchChange: (search: LiveTvSearch) => void; catalog?: LiveTvChannel[] }) {
  const selectedChannel = getLiveTvChannel(search.channel, catalog);
  const selected = selectedChannel ?? defaultLiveTvChannel;
  const [watching, setWatching] = useState(false);
  const [failed, setFailed] = useState(false);
  const fail = () => { closePageDock(window.location.pathname); setFailed(true); };
  const [attempt, setAttempt] = useState(0);
  const query = search.q ?? '';
  const region = search.region ?? '';
  const category = search.category ?? '';
  const continent = search.continent ?? '';
  const country = search.country ?? (continent ? 'all' : 'UG');
  const deferredQuery = useDeferredValue(query);
  const channels = useMemo(() => filterLiveTvChannels(deferredQuery, region, category, country, continent, catalog), [deferredQuery, region, category, country, continent, catalog]);
  const [limit, setLimit] = useState(24);
  useEffect(() => { setLimit(24); }, [query, region, category, country, continent, search.channel]);
  const otherChannels = useMemo(() => liveTvChannelsInCountry(selected.countryCode, catalog).filter(channel => channel.id !== selected.id), [selected.countryCode, selected.id, catalog]);
  const directory = selectedChannel ? otherChannels : channels;

  useEffect(() => {
    setWatching(Boolean(selectedChannel));
    setFailed(false);
    setAttempt(0);
  }, [search.channel, selected.id, selectedChannel]);
  const update = (patch: LiveTvSearch) => onSearchChange({ ...search, ...patch });
  const selectChannel = (id: string) => {
    update({ channel: id });
    document.getElementById('live-tv-player')?.scrollIntoView?.({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  };
  const retry = () => { setFailed(false); setWatching(true); setAttempt(value => value + 1); };

  return (
    <>
      {!selectedChannel && <FeaturedStations label="Fresh TV" stations={heroLiveTvChannels.filter(channel => channel.countryCode === 'UG').map(channel => ({
        id: channel.id, title: channel.name, logo: channel.logo, location: channel.city || channel.region,
        detail: `${channel.language} · ${channel.category}`, scheduled: channel.schedule === 'scheduled',
        action: <button type="button" className="freshflix-featured-watch" onClick={() => onSearchChange({ ...search, channel: channel.id })}><Play size={18} fill="currentColor" aria-hidden="true" />Watch live</button>,
      }))} />}
    <div className="live-tv-page">
      <header className="live-tv-heading">
        <div>
          <p><RadioTower aria-hidden="true" />Fresh TV live television</p>
          <h1>Fresh TV, worldwide</h1>
        </div>
      </header>

      {selectedChannel && <section className="live-tv-watch" aria-labelledby="live-tv-selected-title">
        <div className="live-tv-stage" id="live-tv-player">
          {!watching ? (
            <div className="live-tv-poster">
              <LiveTvArtwork channel={selected} eager />
              <div className="live-tv-poster-copy">
                <p>{selected.schedule === 'scheduled' ? 'Scheduled broadcast' : 'Live broadcast'}</p>
                <h2>{selected.name}</h2>
                <span>{[selected.city || selected.country, selected.language].filter(Boolean).join(' · ')}</span>
                <Button className="live-tv-watch-button" onClick={() => { setFailed(false); setWatching(true); }}><Play fill="currentColor" aria-hidden="true" />Watch live</Button>
              </div>
            </div>
          ) : failed ? (
            <div className="live-tv-error" role="alert">
              <RadioTower aria-hidden="true" />
              <h2>{selected.name} isn’t playing right now</h2>
              <p>The broadcaster may be off air or the stream may have changed. Try reconnecting, or choose another channel.</p>
              <Button className="live-tv-watch-button" onClick={retry}><RotateCcw aria-hidden="true" />Try again</Button>
            </div>
          ) : (
            <Suspense fallback={<div className="live-tv-loading" role="status">Loading the live player…</div>}>
              <LiveTvPlayer key={`${selected.id}-${attempt}`} channel={selected} onError={fail} onChannelChange={id => update({ channel: id })} />
            </Suspense>
          )}
        </div>
        <div className="live-tv-selected">
          <div>
            <p><span aria-hidden="true" />{selected.schedule === 'scheduled' ? 'Scheduled live stream' : 'Continuous live stream'}</p>
            <h2 id="live-tv-selected-title">{selected.name}</h2>
            <span>{[selected.region, selected.country, selected.city, selected.language].filter(Boolean).join(' · ')}</span>
          </div>
        </div>
      </section>}

      {selectedChannel ? (
        <section className="live-tv-directory" aria-labelledby="live-tv-directory-title">
          <div className="live-tv-directory-heading">
            <div><p>Keep watching</p><h2 id="live-tv-directory-title">Other TV channels</h2></div>
            <Link to="/tv" preload={false} className="live-tv-all-link">View all channels</Link>
          </div>
          <div className="live-tv-grid">{otherChannels.slice(0, limit).map(channel => <LiveTvChannelCard key={channel.id} channel={channel} selected={false} onSelect={selectChannel} />)}</div>
        </section>
      ) : (
        <section className="live-tv-directory" aria-labelledby="live-tv-directory-title">
          <div className="live-tv-directory-heading">
            <div><p>Find your station</p><h2 id="live-tv-directory-title">All TV channels</h2></div>
          </div>
          <label className="live-tv-search">
            <Search aria-hidden="true" />
            <input type="search" aria-label="Search TV channels" placeholder="Search channel, city or language" value={query} onChange={event => update({ q: event.target.value })} />
          </label>
          <div className="filter-select-row">
            <FilterSelect label="Continent" allLabel="All continents" options={continents} value={continent} onPick={value => update({ continent: value, country: 'all', region: '' })} />
            <label className="filter-select"><span className="filter-select-label">Country</span><span className="filter-select-control">
              <select aria-label="Country" value={country} onChange={event => update({ country: event.target.value, region: '', continent: '' })}>
                <option value="all">All countries</option>
                {/* Popular countries first, so the list opens at the top even with Uganda selected. */}
                <optgroup label="Popular">{popularCountries.map(entry => <option key={`top-${entry.code}`} value={entry.code}>{entry.name} ({liveTvCountryCounts.get(entry.code) ?? 0})</option>)}</optgroup>
                <optgroup label="All countries">{countryOptions.filter(entry => !POPULAR.includes(entry.code)).map(entry => <option key={entry.code} value={entry.code}>{entry.name} ({liveTvCountryCounts.get(entry.code) ?? 0})</option>)}</optgroup>
              </select>
            </span></label>
            {country === 'UG' && <FilterSelect label="Region" allLabel="All regions" options={liveTvRegions} value={region} onPick={value => update({ region: value })} />}
            <FilterSelect label="Category" allLabel="All categories" options={liveTvCategories} value={category} onPick={value => update({ category: value })} />
          </div>
          {channels.length ? <div className="live-tv-grid">{channels.slice(0, limit).map(channel => <LiveTvChannelCard key={channel.id} channel={channel} selected={selected.id === channel.id} onSelect={selectChannel} />)}</div> : <div className="live-tv-empty" role="status"><p>No channels match your search.</p><Button variant="outline" onClick={() => onSearchChange({ country: 'all' })}><RotateCcw aria-hidden="true" />Reset filters</Button></div>}
        </section>
      )}
      {directory.length > limit && <div className="live-tv-load-more"><Button variant="outline" onClick={() => setLimit(value => value + 24)}>Show more channels</Button></div>}
    </div></>
  );
}

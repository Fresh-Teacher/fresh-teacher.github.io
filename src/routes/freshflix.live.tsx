import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { tvCatalogOptions, needsInternationalTv } from '@/lib/live/catalog-options';
import { CatalogError, MissingMusic } from '@/components/music/CatalogUI';
import { LiveTvGuide } from '@/components/freshflix/LiveTvGuide';
import { freshflixHead } from '@/lib/freshflix/page-meta';
import { liveTvCountryCounts, validateLiveTvSearch, type LiveTvSearch } from '@/lib/freshflix/live-tv';

export const Route = createFileRoute('/freshflix/live')({
  staticData: { sitemap: true },
  validateSearch: validateLiveTvSearch,
  loaderDeps: ({ search }) => ({ international: needsInternationalTv(search) }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(tvCatalogOptions(deps.international)),
  errorComponent: CatalogError,
  notFoundComponent: MissingMusic,
  head: () => freshflixHead({
    path: '/freshflix/live',
    title: 'Worldwide Live TV Channels — Fresh TV',
    description: `Browse ${[...liveTvCountryCounts.values()].reduce((sum, count) => sum + count, 0).toLocaleString('en-US')} public television streams worldwide by country and category, including Bukedde TV and TV West on Fresh TV.`,
  }),
  component: LiveTvPage,
});

function LiveTvPage() {
  const search = Route.useSearch();
  const { data: catalog } = useSuspenseQuery(tvCatalogOptions(needsInternationalTv(search)));
  const navigate = Route.useNavigate();
  const onSearchChange = (next: LiveTvSearch) => {
    // Opening a channel is a new history entry so Back returns to the previous view; filter typing replaces.
    void navigate({ to: '/freshflix/live', replace: next.channel === search.channel, search: {
      ...(next.q ? { q: next.q } : {}),
      ...(next.region ? { region: next.region } : {}),
      ...(next.category ? { category: next.category } : {}),
      ...(next.channel ? { channel: next.channel } : {}),
      ...(next.country ? { country: next.country } : {}),
      ...(next.continent ? { continent: next.continent } : {}),
    } });
  };
  return <LiveTvGuide search={search} onSearchChange={onSearchChange} catalog={catalog} />;
}

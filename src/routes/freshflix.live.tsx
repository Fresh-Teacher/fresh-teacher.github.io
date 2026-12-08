import { createFileRoute } from '@tanstack/react-router';
import { LiveTvGuide } from '@/components/freshflix/LiveTvGuide';
import { freshflixHead } from '@/lib/freshflix/page-meta';
import { liveTvChannels, validateLiveTvSearch, type LiveTvSearch } from '@/lib/freshflix/live-tv';

export const Route = createFileRoute('/freshflix/live')({
  staticData: { sitemap: true },
  validateSearch: validateLiveTvSearch,
  head: () => freshflixHead({
    path: '/freshflix/live',
    title: 'Live Ugandan TV Channels — Fresh TV',
    description: `Watch ${liveTvChannels.length} public Ugandan television streams, including Bukedde TV, TV West, Tooro TV and Wan Luo TV, live on Fresh TV.`,
  }),
  component: LiveTvPage,
});

function LiveTvPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const onSearchChange = (next: LiveTvSearch) => {
    void navigate({ to: '/freshflix/live', replace: true, search: {
      ...(next.q ? { q: next.q } : {}),
      ...(next.region ? { region: next.region } : {}),
      ...(next.category ? { category: next.category } : {}),
      ...(next.channel ? { channel: next.channel } : {}),
    } });
  };
  return <LiveTvGuide search={search} onSearchChange={onSearchChange} />;
}

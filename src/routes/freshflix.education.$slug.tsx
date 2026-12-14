import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowLeft, Search } from 'lucide-react';
import { educationCard, educationGroups, findEducationGroup, filterEducationVideos, type EducationFilters as Filters } from '@/lib/freshflix/educational-videos';
import { EducationFilters } from '@/components/freshflix/EducationFilters';
import { LandscapeCard } from '@/components/freshflix/LandscapeCard';
import { Button } from '@/components/freshflix/ui/button';
import { Input } from '@/components/ui/input';
import { freshflixHead } from '@/lib/freshflix/page-meta';
const collectionQuery = (slug: string) => queryOptions({ queryKey: ['education', slug], queryFn: () => {
  const group = findEducationGroup(slug);
  if (!group) throw notFound();
  return group;
}, staleTime: Infinity });
export const Route = createFileRoute('/freshflix/education/$slug')({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { q: string; page: number } & Filters => ({ q: typeof s['q'] === 'string' ? s['q'] : '', page: Math.max(1, Math.floor(Number(s['page']) || 1)), ...Object.fromEntries(['level', 'classKey', 'subject', 'topic'].filter(key => typeof s[key] === 'string' && s[key]).map(key => [key, s[key]])) }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(collectionQuery(params.slug)),
  head: ({ loaderData, params }) => freshflixHead({ path: `/freshflix/education/${params.slug}`, title: `${loaderData?.title ?? 'Educational Videos'} — Fresh TV`, description: `Watch ${loaderData?.title.toLowerCase() ?? 'educational videos'} and classroom lessons on Fresh TV.`, image: loaderData?.videos[0] ? `https://i.ytimg.com/vi/${loaderData.videos[0].id}/mqdefault.jpg` : null }),
  component: EducationCollection,
  notFoundComponent: () => <div className="px-4 py-28 text-center"><h1 className="font-display text-3xl">Collection not found</h1><Link to="/freshflix">Fresh TV</Link></div>,
});
function EducationCollection() {
  const { slug } = Route.useParams();
  const search = Route.useSearch();
  const { q, page } = search;
  const navigate = Route.useNavigate();
  const { data: group } = useSuspenseQuery(collectionQuery(slug));
  const videos = filterEducationVideos(group.videos, search);
  return <div className="px-4 pb-20 pt-24 sm:px-10">
    <Link to="/freshflix" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />Back to Home</Link>
    <header className="mt-4"><h1 className="break-words font-display text-3xl text-foreground sm:text-5xl">{group.title}</h1><p className="mt-2 text-sm text-muted-foreground">{videos.length} videos</p></header>
    <nav aria-label="Educational video categories" className="no-scrollbar mt-5 flex gap-5 overflow-x-auto pb-3">
      {educationGroups.map(g => <Link key={g.slug} to="/freshflix/education/$slug" params={{ slug: g.slug }} search={{ q: '', page: 1 }} className={`shrink-0 text-sm ${g.slug === slug ? 'font-semibold text-primary' : 'text-muted-foreground'}`}>{g.title}</Link>)}
    </nav>
    <EducationFilters videos={group.videos} filters={search} onChange={filters => { void navigate({ search: { ...filters, q, page: 1 }, replace: true, resetScroll: false }); }} />
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <div className="relative w-full max-w-lg"><Search aria-hidden="true" className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search educational videos" value={q} placeholder="Search videos" className="pl-9" onChange={e => { void navigate({ search: { ...search, q: e.target.value, page: 1 }, replace: true, resetScroll: false }); }} /></div>
      {(q || search.level || search.classKey || search.subject || search.topic) && <Button variant="ghost" onClick={() => { void navigate({ search: { q: '', page: 1 }, replace: true, resetScroll: false }); }}>Clear filters</Button>}
    </div>
    <section aria-label={group.title} className="mt-8 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
      {videos.slice(0, page * 24).map(video => <LandscapeCard key={video.id} m={educationCard(video)} grid />)}
    </section>
    {videos.length === 0 && <p className="mt-8 text-muted-foreground">No videos found.</p>}
    {videos.length > page * 24 && <div className="mt-8 flex justify-center"><Button variant="secondary" onClick={() => { void navigate({ search: { ...search, page: page + 1 }, replace: true, resetScroll: false }); }}>More videos</Button></div>}
  </div>;
}

import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { classLabel, educationGroups, findEducationVideo, filterEducationVideos } from '@/lib/freshflix/educational-videos';
import { EducationPlayer } from '@/components/freshflix/EducationPlayer';
import { EducationShelf } from '@/components/freshflix/EducationShelf';
import { freshflixHead } from '@/lib/freshflix/page-meta';
const lessonQuery = (id: string) => queryOptions({ queryKey: ['lesson', id], queryFn: () => {
  const video = findEducationVideo(id);
  if (!video) throw notFound();
  return video;
}, staleTime: Infinity });
export const Route = createFileRoute('/freshflix/lesson/$id')({
  staticData: { sitemap: false },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(lessonQuery(params.id)),
  head: ({ loaderData, params }) => freshflixHead({ path: `/freshflix/lesson/${params.id}`, title: `${loaderData?.title ?? 'Educational Lesson'} — Fresh TV`, description: loaderData ? `Watch ${loaderData.title} on Fresh TV. ${loaderData.description}` : 'Watch classroom video lessons on Fresh TV.', type: 'video.other', image: loaderData ? `https://i.ytimg.com/vi/${loaderData.id}/mqdefault.jpg` : null }),
  component: LessonPage,
  notFoundComponent: () => <div className="px-4 py-28 text-center"><h1 className="font-display text-3xl">Lesson not found</h1><Link to="/freshflix">Fresh TV</Link></div>,
});
function LessonPage() {
  const { id } = Route.useParams();
  const { data: video } = useSuspenseQuery(lessonQuery(id));
  const groups = educationGroups.filter(g => g.slug !== 'all' && g.videos.some(v => v.id === id));
  const topics = video.curriculum.filter(t => t.topic);
  const firstTopic = topics[0];
  const related = firstTopic ? filterEducationVideos(educationGroups[0]?.videos ?? [], firstTopic).filter(v => v.id !== id) : [];
  return <div className="pb-20 pt-16">
    <div className="mx-auto max-w-6xl sm:px-10 sm:pt-6"><EducationPlayer key={id} video={video} /></div>
    <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-10">
      <Link to="/freshflix" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" />Back to Home</Link>
      <p className="mt-4 text-xs font-semibold uppercase text-primary">Educational Video</p>
      <h1 className="mt-2 break-words font-display text-3xl leading-tight text-foreground sm:text-5xl">{video.title}</h1>
      <p className="mt-4 text-muted-foreground">{video.description}</p>
      {topics.length > 0 && <nav aria-label="Lesson curriculum" className="mt-5 space-y-3">{topics.map((tag, index) => <div key={`${tag.classKey}-${tag.subject}-${tag.topic}-${index}`} className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm">
        <Link to="/freshflix/education/$slug" params={{ slug: tag.level }} search={{ q: '', page: 1 }} className="text-primary">{tag.level[0]?.toUpperCase()}{tag.level.slice(1)}</Link>
        {tag.classKey && <><span aria-hidden="true" className="text-muted-foreground">/</span><Link to="/freshflix/education/$slug" params={{ slug: tag.classKey }} search={{ q: '', page: 1 }} className="text-primary">{classLabel(tag.classKey)}</Link></>}
        {tag.subject && <><span aria-hidden="true" className="text-muted-foreground">/</span><Link to="/freshflix/education/$slug" params={{ slug: 'all' }} search={{ q: '', page: 1, level: tag.level, classKey: tag.classKey, subject: tag.subject }} className="text-primary">{tag.subject}</Link></>}
        <span aria-hidden="true" className="text-muted-foreground">/</span><Link to="/freshflix/education/$slug" params={{ slug: 'all' }} search={{ q: '', page: 1, ...tag }} className="break-words text-primary">{tag.topic}</Link>
      </div>)}</nav>}
      <nav aria-label="Lesson categories" className="mt-4 flex flex-wrap gap-x-5 gap-y-3">{groups.map(g => <Link key={g.slug} to="/freshflix/education/$slug" params={{ slug: g.slug }} search={{ q: '', page: 1 }} className="text-sm text-primary">{g.title}</Link>)}</nav>
      <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground"><ExternalLink className="h-4 w-4" />Watch on YouTube</a>
    </section>
    {firstTopic && related.length > 0 && <EducationShelf group={{ slug: 'all', title: `${firstTopic.topic} Videos`, videos: related }} />}
    {groups.slice(0, 3).map(g => <EducationShelf key={g.slug} group={{ ...g, videos: g.videos.filter(v => v.id !== id) }} />)}
  </div>;
}

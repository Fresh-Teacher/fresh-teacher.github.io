import { createFileRoute, Link } from '@tanstack/react-router';
import { classLabel, educationGroups } from '@/lib/freshflix/educational-videos';
import { EducationShelf } from '@/components/freshflix/EducationShelf';
import { freshflixHead } from '@/lib/freshflix/page-meta';
import { Play } from 'lucide-react';
import { FeaturedStations } from '@/components/shared/FeaturedStations';

const featuredLessons = [...new Map(educationGroups.slice(1, 4).flatMap(group => group.videos.slice(0, 2)).map(video => [video.id, video])).values()];
export const Route = createFileRoute('/tube/')({ staticData: { sitemap: true }, head: () => freshflixHead({ path: '/tube', title: 'FreshTube — Educational Videos', description: 'Browse educational videos by class, subject and topic on FreshTube.', image: featuredLessons[0] ? `https://i.ytimg.com/vi/${featuredLessons[0].id}/mqdefault.jpg` : null }), component: TubeHome });
function TubeHome() {
  const slides = featuredLessons.map(video => {
    const tag = video.curriculum[0];
    return {
      id: video.id, title: video.title, logo: `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`,
      imageAlt: `${video.title} lesson thumbnail`, eyebrow: 'FreshTube · Featured lesson',
      metadata: tag ? [tag.classKey && classLabel(tag.classKey), tag.subject, tag.topic].filter(Boolean).join(' · ') : 'Educational video',
      location: '', scheduled: false, detail: video.description,
      action: <Link to="/tube/lesson/$id" params={{ id: video.id }} preload={false} className="freshflix-featured-watch"><Play size={18} fill="currentColor" />Watch lesson</Link>,
    };
  });
  return <div className="pb-20">
    <FeaturedStations stations={slides} label="FreshTube" backdrop itemLabel="lesson" />
    <header className="px-4 py-6 sm:px-10"><h2 className="text-3xl font-bold">Explore FreshTube</h2><p className="mt-2 text-muted-foreground">Educational videos by class, subject and topic</p><nav aria-label="Educational collections" className="mt-5 flex flex-wrap gap-4">{educationGroups.slice(0, 4).map(group => <Link key={group.slug} to="/tube/education/$slug" params={{ slug: group.slug }} search={{ q: '', page: 1 }} className="text-primary">{group.title}</Link>)}</nav></header>
    {educationGroups.slice(1, 4).map(group => <EducationShelf key={group.slug} group={group} />)}
  </div>;
}

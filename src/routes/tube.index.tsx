import { createFileRoute, Link } from '@tanstack/react-router';
import { educationGroups } from '@/lib/freshflix/educational-videos';
import { EducationShelf } from '@/components/freshflix/EducationShelf';
import { freshflixHead } from '@/lib/freshflix/page-meta';
export const Route = createFileRoute('/tube/')({ staticData: { sitemap: true }, head: () => freshflixHead({ path: '/tube', title: 'FreshTube — Educational Videos', description: 'Browse educational videos by class, subject and topic on FreshTube.' }), component: TubeHome });
function TubeHome() { return <div className="pb-20"><header className="px-4 py-6 sm:px-10"><h1 className="text-3xl font-bold">FreshTube</h1><p className="mt-2 text-muted-foreground">Educational videos by class, subject and topic</p><nav aria-label="Educational collections" className="mt-5 flex flex-wrap gap-4">{educationGroups.slice(0, 4).map(group => <Link key={group.slug} to="/tube/education/$slug" params={{ slug: group.slug }} search={{ q: '', page: 1 }} className="text-primary">{group.title}</Link>)}</nav></header>{educationGroups.slice(1, 4).map(group => <EducationShelf key={group.slug} group={group} />)}</div>; }

import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BriefcaseBusiness, Menu, Search } from 'lucide-react';
import { WoodenTopBar } from '@/components/navigation/wooden-top-bar';
import { ThemeToggle } from '@/components/navigation/theme-toggle';
import { SearchShortcut, useSearchShortcut } from '@/components/navigation/search-shortcut';
import { SearchDialog } from '@/components/navigation/search-dialog';
import { SiteFooter as SharedFooter } from '@/components/site-footer';
import { BrandSlogan } from '@/components/shared/brand-slogan';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { jobsOptions } from '@/lib/jobs/catalog';

const links = [
  { to: '/jobs', label: 'Fresh Jobs home' },
  { to: '/jobs/browse', label: 'Find Jobs' },
  { to: '/jobs/companies', label: 'Companies' },
  { to: '/jobs/alerts', label: 'Job Alerts' },
] as const;

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const path = useLocation({ select: location => location.pathname });
  const navigate = useNavigate();
  const client = useQueryClient();
  const openSearch = useCallback(() => { setMenuOpen(false); setSearchOpen(true); }, []);
  useSearchShortcut(openSearch);
  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [path]);
  const search = useCallback(async (q: string) => {
    const result = await client.fetchQuery(jobsOptions(client, { q }));
    return { total: result.total, items: result.items.slice(0, 5).map(row => ({
      id: String(row[0]), title: row[1], detail: `${row[2]} · ${row[3] || 'Uganda'}`,
      icon: <BriefcaseBusiness aria-hidden="true" />,
      select: () => { void navigate({ to: '/jobs/$id', params: { id: String(row[0]) } }); },
    })) };
  }, [client, navigate]);
  return <>
    <a className="sr-only" href="#jobs-main">Skip to jobs</a>
    <WoodenTopBar menu={<Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetTrigger asChild><Button variant="source" size="source" className="library-icon-control" aria-label="Open Jobs menu"><Menu /></Button></SheetTrigger>
      <SheetContent side="left" aria-describedby={undefined} className="overflow-y-auto bg-background text-foreground">
        <SheetTitle>Fresh Jobs</SheetTitle>
        <nav className="jobs-shared-menu" aria-label="Jobs">{links.map(link => <SheetClose asChild key={link.to}><Link to={link.to} aria-current={path === link.to ? 'page' : undefined}>{link.label}</Link></SheetClose>)}</nav>
      </SheetContent>
    </Sheet>} brand={<Link to="/jobs" className="library-brand" aria-label="Fresh Jobs home"><span>FRESH TEACHER'S JOBS</span><BrandSlogan className="library-brand-caption" /></Link>}
      actions={<><Button ref={trigger} variant="source" size="source" className="library-icon-control library-search-control" aria-label="Search Jobs" aria-keyshortcuts="Control+K Meta+K /" aria-haspopup="dialog" aria-expanded={searchOpen} onClick={openSearch}><Search /><SearchShortcut /></Button><ThemeToggle section="jobs" /></>} />
    <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} triggerRef={trigger} title="Search Jobs" inputLabel="Quick search Jobs" placeholder="Job title, company or location…" resultLabel="Jobs" historyKey="fresh-jobs-recent-searches" popular={['Accountant', 'Teacher', 'Driver', 'Kampala', 'NGO']} search={search} emptyHint="Try another job title, company or location." onViewAll={q => { void navigate({ to: '/jobs/browse', search: q ? { q } : {} }); }} />
  </>;
}
export function SiteFooter() {
  return <SharedFooter owner="Fresh Jobs. Archived listings: check the source for current availability." quickLinks={links} />;
}
export function LoadingJobs() { return <div className="container loading-state" role="status"><span className="loading-dot" /> Loading the job archive…</div>; }

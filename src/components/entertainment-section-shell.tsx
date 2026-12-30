import { useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Menu, Search, Tv, GraduationCap } from 'lucide-react';
import { WoodenTopBar } from '@/components/navigation/wooden-top-bar';
import { SearchShortcut, useSearchShortcut } from '@/components/navigation/search-shortcut';
import { SearchDialog, type SearchDialogProps } from '@/components/navigation/search-dialog';
import { RadioQuickSearch } from '@/components/music/RadioQuickSearch';
import { ThemeToggle, BackToTop } from '@/components/music/ShellControls';
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { SiteFooter } from '@/components/site-footer';
import { sectionFooterLinks } from '@/components/section-information';
import { BrandSlogan } from '@/components/shared/brand-slogan';
import { tvCatalogOptions } from '@/lib/live/catalog-options';
import { searchLiveTvChannels } from '@/lib/freshflix/live-tv';
import { educationalVideos, filterEducationVideos, educationGroups } from '@/lib/freshflix/educational-videos';
import { useIsolateFromLibraryStyles } from '@/lib/isolate-library-styles';
import { isMenuCloseSwipe, type TouchPosition } from '@/lib/menu-swipe';

export type IndependentSection = 'radio' | 'tv' | 'tube';
const brands = { radio: 'Fresh Radio', tv: 'Fresh TV', tube: 'FreshTube' };

function VideoQuickSearch({ section, ...props }: Pick<SearchDialogProps, 'open' | 'onOpenChange' | 'triggerRef'> & { section: 'tv' | 'tube' }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const search = useCallback(async (q: string) => {
    if (section === 'tv') {
      const catalog = await client.ensureQueryData(tvCatalogOptions());
      const matches = searchLiveTvChannels(q, 60, catalog);
      return { total: matches.length, more: matches.length === 60, items: matches.slice(0, 5).map(channel => ({
        id: channel.id, title: channel.name, detail: `Live TV · ${channel.country}`, icon: <Tv aria-hidden="true" />,
        select: () => { void navigate({ to: '/tv', search: { channel: channel.id } }); },
      })) };
    }
    const matches = filterEducationVideos(educationalVideos, { q });
    return { total: matches.length, items: matches.slice(0, 5).map(video => ({
      id: video.id, title: video.title, detail: 'Educational video', icon: <GraduationCap aria-hidden="true" />,
      select: () => { void navigate({ to: '/tube/lesson/$id', params: { id: video.id } }); },
    })) };
  }, [section, client, navigate]);
  return <SearchDialog {...props} title={`Search ${brands[section]}`} inputLabel={`Quick search ${brands[section]}`}
    placeholder={section === 'tv' ? 'Channel, country or category…' : 'Lesson, subject or topic…'} resultLabel={section === 'tv' ? 'Channels' : 'Videos'}
    historyKey={`${section === 'tv' ? 'fresh-tv' : 'freshtube'}-recent-searches`} popular={section === 'tv' ? ['Bukedde', 'BBC', 'News'] : ['Mathematics', 'English', 'Science']}
    emptyHint={section === 'tv' ? 'Try another channel or country.' : 'Try another lesson or subject.'} search={search}
    onViewAll={q => { if (section === 'tv') void navigate({ to: '/tv', search: { q, country: 'all' } });
      else void navigate({ to: '/tube/education/$slug', params: { slug: 'all' }, search: { q, page: 1 } }); }} />;
}

export function EntertainmentSectionShell({ section, children }: { section: IndependentSection; children: ReactNode }) {
  useIsolateFromLibraryStyles();
  const path = useLocation({ select: l => l.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuTouch = useRef<TouchPosition | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useSearchShortcut(() => { setMenuOpen(false); setSearchOpen(true); });
  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [path]);
  const name = brands[section];
  const home = section === 'radio' ? '/radio' : section === 'tv' ? '/tv' : '/tube';
  return <>
    <WoodenTopBar menu={<Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon" className="library-icon-control" aria-label="Open navigation menu"><Menu /></Button></SheetTrigger>
      <SheetContent side="left" aria-describedby={undefined} className="overflow-y-auto bg-background text-foreground"
        onTouchStart={event => {
          const touch = event.touches[0];
          menuTouch.current = section === 'tv' && event.touches.length === 1 && touch
            ? { clientX: touch.clientX, clientY: touch.clientY } : null;
        }}
        onTouchMove={event => { if (event.touches.length !== 1) menuTouch.current = null; }}
        onTouchCancel={() => { menuTouch.current = null; }}
        onTouchEnd={event => {
          const start = menuTouch.current;
          menuTouch.current = null;
          const end = event.changedTouches[0];
          if (start && end && isMenuCloseSwipe(start, end)) setMenuOpen(false);
        }}>
        <SheetTitle>{name}</SheetTitle>
        <nav aria-label={`${name} navigation`} className="mt-6 flex flex-col gap-4">
          <SheetClose asChild><Link to={home}>{name} home</Link></SheetClose>
          {section === 'radio' && <SheetClose asChild><Link to="/radio" search={{ country: 'Uganda' }}>Ugandan stations</Link></SheetClose>}
          {section === 'tv' && <SheetClose asChild><Link to="/tv" search={{ country: 'UG' }}>Ugandan channels</Link></SheetClose>}
          {section === 'tube' && educationGroups.slice(0, 4).map(group => <SheetClose asChild key={group.slug}><Link to="/tube/education/$slug" params={{ slug: group.slug }} search={{ q: '', page: 1 }}>{group.title}</Link></SheetClose>)}
          <Button variant="outline" onClick={() => { setMenuOpen(false); setSearchOpen(true); }}>Search {name}</Button>
          <SheetClose asChild><Link to={section === 'radio' ? '/radio/about' : section === 'tv' ? '/tv/about' : '/tube/about'}>About {name}</Link></SheetClose>
        </nav>
      </SheetContent>
    </Sheet>} brand={<Link to={home} aria-label={`${name} home`} className="library-brand"><span>{name.toUpperCase()}</span><BrandSlogan className="library-brand-caption" /></Link>}
      actions={<><Button ref={trigger} variant="ghost" size="icon" className="library-icon-control library-search-control" aria-label={`Search ${name}`} onClick={() => setSearchOpen(true)}><Search /><SearchShortcut /></Button><ThemeToggle section={section} /></>} />
    {section === 'radio' ? <RadioQuickSearch open={searchOpen} onOpenChange={setSearchOpen} triggerRef={trigger} /> : <VideoQuickSearch section={section} open={searchOpen} onOpenChange={setSearchOpen} triggerRef={trigger} />}
    <main className={section === 'radio' ? 'app-main' : 'independent-video-main'}>{children}</main>
    <SiteFooter owner={`${name}. All rights reserved.`} {...sectionFooterLinks(section)} />
    <BackToTop />
  </>;
}

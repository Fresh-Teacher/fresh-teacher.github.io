import { PageAd } from '@/components/page-ad';
import { Link, useNavigate, useLocation } from '@tanstack/react-router';
import { Compass, Users, Home, Menu, Search, Trophy, Music2, Mic2, Heart, Flame, Radio, AudioLines, Sparkles, GraduationCap, MicVocal, CassetteTape } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetClose } from '@/components/ui/sheet';
import { ThemeToggle, BackToTop } from './ShellControls';
import { SearchForm } from './CatalogUI';
import { MusicQuickSearch } from './MusicQuickSearch';
import { LiveBrand } from '@/components/shared/live-brand';
import { BrandSlogan } from '@/components/shared/brand-slogan';
import { SiteFooter } from '@/components/site-footer';
import { WoodenTopBar } from '@/components/navigation/wooden-top-bar';
import { SearchShortcut, useSearchShortcut } from '@/components/navigation/search-shortcut';

function BrandText(){return <LiveBrand name="FRESH MUSIC" />;}

export function AppShell({children}:{children:ReactNode}) {
  const navigate=useNavigate();const path=useLocation({select:l=>l.pathname.replace(/^\/music(?=\/|$)/,'')||'/'});
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  useSearchShortcut(() => { setMenuOpen(false); setSearchOpen(true); });
  const search=(q:string)=>{setSearchOpen(false);setMenuOpen(false);void navigate({to:'/music/search',search:{q,page:1}});};
  useEffect(()=>{setSearchOpen(false);setMenuOpen(false);},[path]);
  return <><WoodenTopBar menu={
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon" className="library-icon-control" aria-label="Open navigation menu" title="Open navigation menu"><Menu /></Button></SheetTrigger>
      <SheetContent side="left" className="side-navigation" aria-describedby={undefined}>
        <SheetTitle className="side-brand-title"><SheetClose asChild><Link to="/music" className="brand side-brand" aria-label="Fresh Music home"><span className="brand-text"><BrandText/><BrandSlogan className="brand-tagline" /></span></Link></SheetClose></SheetTitle>
        <div className="side-search"><SearchForm value="" onSearch={search}/></div>
        <nav aria-label="Side navigation" className="side-links">
          <h3 className="side-section-title">Explore music</h3>
          <SheetClose asChild><Button asChild variant="ghost" className={path==='/'?'side-link active':'side-link'}><Link to="/music" aria-current={path==='/'?'page':undefined}><Home />Home</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild variant="ghost" className={path.startsWith('/artist')?'side-link active':'side-link'}><Link to="/music/artists" search={{letter:'All',q:'',page:1}} aria-current={path.startsWith('/artist')?'page':undefined}><Users />Artists</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild variant="ghost" className={path==='/search'?'side-link active':'side-link'}><Link to="/music/search" search={{q:'',page:1}} aria-current={path==='/search'?'page':undefined}><Search />Search</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild variant="ghost" className={path==='/top-100'?'side-link active':'side-link'}><Link to="/music/top-100" search={{page:1}} aria-current={path==='/top-100'?'page':undefined}><Trophy />Top 100</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild variant="ghost" className="side-link"><Link to="/music" hash="explore"><Compass />Discover</Link></Button></SheetClose>
          <h3 className="side-section-title side-section-divider">Genres & collections</h3>
          {[
            {id:'lugaflow',title:'Lugaflow essentials',icon:Mic2},
            {id:'gospel',title:'Gospel & inspiration',icon:Heart},
            {id:'dancehall',title:'Dancehall selection',icon:Flame},
            {id:'voices',title:'Beautiful voices',icon:AudioLines},
            {id:'classics',title:'Ugandan classics',icon:Radio},
            {id:'next',title:'More artists to know',icon:Sparkles},
            {id:'kadongo-kamu',title:'Kadongo Kamu',icon:Music2},
            {id:'eastern',title:'Eastern',icon:Compass},
            {id:'northern',title:'Northern',icon:Compass},
            {id:'western',title:'Western',icon:Compass},
            {id:'dj-gospel',title:'Gospel',icon:Heart},
            {id:'christmas',title:'Christmas',icon:Sparkles},
            {id:'mixes',title:'Mixes',icon:Radio},
          ].map(({id,title,icon:Icon})=><SheetClose asChild key={id}><Button asChild variant="ghost" className={path===`/mix/${id}`?'side-link active':'side-link'}><Link to="/music/mix/$mixId" params={{mixId:id}} search={{page:1}} aria-current={path===`/mix/${id}`?'page':undefined}><Icon />{title}</Link></Button></SheetClose>)}
          <h3 className="side-section-title side-section-divider">Fresh Teacher’s Music</h3>
          {[
            {id:'school-music',title:'School Music',icon:GraduationCap},
            {id:'binyanyanyanya',title:'Binyanyanyanya',icon:MicVocal},
            {id:'other-mixes',title:'Fresh Teacher Mixes',icon:CassetteTape},
          ].map(({id,title,icon:Icon})=><SheetClose asChild key={id}><Button asChild variant="ghost" className={path===`/mix/${id}`?'side-link active':'side-link'}><Link to="/music/mix/$mixId" params={{mixId:id}} search={{page:1}} aria-current={path===`/mix/${id}`?'page':undefined}><Icon />{title}</Link></Button></SheetClose>)}
        </nav>
        <footer className="side-footer"><p>Tuliku, Kwetuli</p><nav aria-label="Side menu information"><SheetClose asChild><Link to="/music/about">About</Link></SheetClose><SheetClose asChild><Link to="/music/privacy">Privacy</Link></SheetClose><SheetClose asChild><Link to="/music/terms">Terms</Link></SheetClose><SheetClose asChild><Link to="/music/copyright">Copyright</Link></SheetClose></nav></footer>
      </SheetContent>
    </Sheet>
    } brand={<Link to="/music" aria-label="Fresh Music home" className="library-brand"><span>FRESH MUSIC</span><BrandSlogan className="library-brand-caption" /></Link>} actions={<>
    <Button ref={searchTrigger} variant="ghost" size="icon" className="library-icon-control library-search-control" aria-label="Open search" aria-keyshortcuts="Control+K Meta+K /" aria-haspopup="dialog" aria-expanded={searchOpen} title="Search (Ctrl K / ⌘ K)" onClick={()=>setSearchOpen(true)}><Search/><SearchShortcut /></Button>
    <ThemeToggle section="music" />
  </>} />
  <MusicQuickSearch open={searchOpen} onOpenChange={setSearchOpen} triggerRef={searchTrigger} />
  <main className="app-main">{children}{path !== "/" && path !== "/live" && <PageAd placement={path.startsWith("/song/") ? "document" : "catalog"} />}<SiteFooter owner="Fresh Music. All rights reserved." quickLinks={[{ to: '/music', label: 'Home' }, { to: '/music/about', label: 'About Us' }, { to: '/music/disclaimer', label: 'Disclaimer' }, { to: '/music/artists', label: 'Artists' }]} legalLinks={[{ to: '/music/terms', label: 'Terms of Service' }, { to: '/music/privacy', label: 'Privacy Policy' }, { to: '/music/copyright', label: 'DMCA / Copyright' }]} /></main><BackToTop /></>;
}
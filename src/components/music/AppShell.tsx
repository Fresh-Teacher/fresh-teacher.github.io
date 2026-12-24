import { PageAd } from '@/components/page-ad';
import { Link, useNavigate, useLocation } from '@tanstack/react-router';
import { Compass, Users, Home, Menu, Search, X, Trophy, Music2, Mic2, Heart, Flame, Radio, AudioLines, Sparkles, GraduationCap, MicVocal, CassetteTape } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetClose } from '@/components/ui/sheet';
import { ThemeToggle, BackToTop } from './ShellControls';
import { SearchForm } from './CatalogUI';
import { LiveBrand } from '@/components/shared/live-brand';
import { BrandSlogan } from '@/components/shared/brand-slogan';
import { SiteFooter } from '@/components/site-footer';
import { WoodenTopBar } from '@/components/navigation/wooden-top-bar';
import { SearchShortcut, useSearchShortcut } from '@/components/navigation/search-shortcut';

function BrandText(){return <LiveBrand name="FRESH RADIO" />;}

export function AppShell({children}:{children:ReactNode}) {
  const navigate=useNavigate();const path=useLocation({select:l=>l.pathname.replace(/^\/radio(?=\/|$)/,'')||'/'});
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useSearchShortcut(() => { setMenuOpen(false); setSearchOpen(true); searchRef.current?.querySelector('input')?.focus(); });
  const searchRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const search=(q:string)=>{setSearchOpen(false);setMenuOpen(false);void navigate({to:'/radio/search',search:{q,page:1}});};
  useEffect(()=>{setSearchOpen(false);setMenuOpen(false);},[path]);
  useEffect(()=>{
    if(searchOpen) searchRef.current?.querySelector('input')?.focus();
    else if(wasOpen.current) searchRef.current?.querySelector<HTMLButtonElement>('.search-toggle')?.focus();
    wasOpen.current=searchOpen;
  },[searchOpen]);
  return <><WoodenTopBar menu={
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon" className="library-icon-control" aria-label="Open navigation menu" title="Open navigation menu"><Menu /></Button></SheetTrigger>
      <SheetContent side="left" className="side-navigation" aria-describedby={undefined}>
        <SheetTitle className="side-brand-title"><SheetClose asChild><Link to="/radio" className="brand side-brand" aria-label="Fresh Radio home"><span className="brand-text"><BrandText/><BrandSlogan className="brand-tagline" /></span></Link></SheetClose></SheetTitle>
        <div className="side-search"><SearchForm value="" onSearch={search}/></div>
        <nav aria-label="Side navigation" className="side-links">
          <h3 className="side-section-title">Explore music</h3>
          <SheetClose asChild><Button asChild variant="ghost" className={path==='/'?'side-link active':'side-link'}><Link to="/radio" aria-current={path==='/'?'page':undefined}><Home />Home</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild variant="ghost" className={path==='/live'?'side-link active':'side-link'}><Link to="/radio/live" aria-current={path==='/live'?'page':undefined}><Radio />Live radios</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild variant="ghost" className={path.startsWith('/artist')?'side-link active':'side-link'}><Link to="/radio/artists" search={{letter:'All',q:'',page:1}} aria-current={path.startsWith('/artist')?'page':undefined}><Users />Artists</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild variant="ghost" className={path==='/search'?'side-link active':'side-link'}><Link to="/radio/search" search={{q:'',page:1}} aria-current={path==='/search'?'page':undefined}><Search />Search</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild variant="ghost" className={path==='/top-100'?'side-link active':'side-link'}><Link to="/radio/top-100" search={{page:1}} aria-current={path==='/top-100'?'page':undefined}><Trophy />Top 100</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild variant="ghost" className="side-link"><Link to="/radio" hash="explore"><Compass />Discover</Link></Button></SheetClose>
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
          ].map(({id,title,icon:Icon})=><SheetClose asChild key={id}><Button asChild variant="ghost" className={path===`/mix/${id}`?'side-link active':'side-link'}><Link to="/radio/mix/$mixId" params={{mixId:id}} search={{page:1}} aria-current={path===`/mix/${id}`?'page':undefined}><Icon />{title}</Link></Button></SheetClose>)}
          <h3 className="side-section-title side-section-divider">Fresh Teacher’s Radio</h3>
          {[
            {id:'school-music',title:'School Music',icon:GraduationCap},
            {id:'binyanyanyanya',title:'Binyanyanyanya',icon:MicVocal},
            {id:'other-mixes',title:'Fresh Teacher Mixes',icon:CassetteTape},
          ].map(({id,title,icon:Icon})=><SheetClose asChild key={id}><Button asChild variant="ghost" className={path===`/mix/${id}`?'side-link active':'side-link'}><Link to="/radio/mix/$mixId" params={{mixId:id}} search={{page:1}} aria-current={path===`/mix/${id}`?'page':undefined}><Icon />{title}</Link></Button></SheetClose>)}
        </nav>
        <footer className="side-footer"><p>Tuliku, Kwetuli</p><nav aria-label="Side menu information"><SheetClose asChild><Link to="/radio/about">About</Link></SheetClose><SheetClose asChild><Link to="/radio/privacy">Privacy</Link></SheetClose><SheetClose asChild><Link to="/radio/terms">Terms</Link></SheetClose><SheetClose asChild><Link to="/radio/copyright">Copyright</Link></SheetClose></nav></footer>
      </SheetContent>
    </Sheet>
    } brand={<Link to="/radio" aria-label="Fresh Radio home" className="library-brand"><span>FRESH RADIO</span><BrandSlogan className="library-brand-caption" /></Link>} actions={<>
    <div className={searchOpen?'header-search wooden-radio-search is-open':'header-search wooden-radio-search'} ref={searchRef} onKeyDown={e=>{if(e.key==='Escape') setSearchOpen(false);}}>
      <Button variant="ghost" size="icon" className="search-toggle library-icon-control library-search-control" aria-label="Open search" aria-keyshortcuts="Control+K Meta+K /" title="Search (Ctrl K / ⌘ K)" onClick={()=>setSearchOpen(true)}><Search/><SearchShortcut /></Button>
      {searchOpen && <SearchForm key={path} value="" onSearch={search}/>}
      {searchOpen && <Button variant="ghost" size="icon" className="search-close shrink-0" aria-label="Close search" title="Close search" onClick={()=>setSearchOpen(false)}><X/></Button>}
    </div>
    <ThemeToggle />
  </>} />
  <main className="app-main">{children}{path !== "/" && path !== "/live" && <PageAd placement={path.startsWith("/song/") ? "document" : "catalog"} />}<SiteFooter owner="Fresh Radio. All rights reserved." quickLinks={[{ to: '/radio', label: 'Home' }, { to: '/radio/about', label: 'About Us' }, { to: '/radio/live', label: 'Live radios' }]} legalLinks={[{ to: '/radio/terms', label: 'Terms of Use' }, { to: '/radio/privacy', label: 'Privacy Policy' }, { to: '/radio/copyright', label: 'Copyright' }]} /></main><BackToTop /></>;
}

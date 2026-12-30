import { AdBanner } from '@/components/ad-banner';
import { useEffect, useLayoutEffect, useRef, useState, type SyntheticEvent, type TouchEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { homepageShelves, homepageClassNames } from '@/data/homepage-shelves';
import repairCSS from '@/styles/import-repairs.css?raw';
import capturedCssUrl from '@/styles/captured.css?url';
import { useRouteStylesheets } from '@/lib/route-stylesheets';
import { bookshopClassDestination } from '@/lib/bookshop/class-shelves';

export function LibraryHomepage({ bookshop = false }: { bookshop?: boolean }) {
  useRouteStylesheets(bookshop ? [] : [capturedCssUrl]);
  const sessionKey = bookshop ? 'bookshop-door-open' : 'library-door-open';
  const [doorOpen, setDoorOpen] = useState(false);
  const [doorSettled, setDoorSettled] = useState(false);
  const opened = useRef(false);
  // Match SSR on the first render, then restore before the browser paints client navigation.
  useLayoutEffect(() => {
    try {
      if (sessionStorage.getItem(sessionKey) === '1') {
        opened.current = true;
        setDoorOpen(true);
        setDoorSettled(true);
      }
    } catch { /* Storage may be unavailable. */ }
    document.documentElement.dataset['freshReady'] = 'true';
  }, [sessionKey]);
  useEffect(() => {
    if (!doorOpen || doorSettled) return;
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2000;
    const timer = window.setTimeout(() => setDoorSettled(true), delay);
    return () => window.clearTimeout(timer);
  }, [doorOpen, doorSettled]);
  const openDoor = (event: SyntheticEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (opened.current) return;
    opened.current = true;
    setDoorOpen(true);
    try { sessionStorage.setItem(sessionKey, '1'); } catch { /* Storage unavailable. */ }
    const audio = document.getElementById('audiocracker');
    if (audio instanceof HTMLAudioElement) {
      audio.removeAttribute('data-early-played');
      void audio.play().catch(() => {});
    }
  };
  const absorbTouch = (event: TouchEvent<HTMLElement>) => event.stopPropagation();
  const doorState = `${doorOpen ? ' door-open' : ''}${doorSettled ? ' door-settled' : ''}`;
  const doorProps = {
    variant: 'source' as const, size: 'source' as const,
    'aria-label': bookshop ? 'Open Bookshop' : 'Open library', tabIndex: doorOpen ? -1 : 0,
    'aria-hidden': doorSettled,
    onClick: openDoor, onTouchStart: absorbTouch, onTouchMove: absorbTouch, onTouchEnd: openDoor,
  };
  return <><div className="library-homepage" data-testid={bookshop ? 'bookshop-class-shelves' : 'library-class-shelves'}>
    <style>{repairCSS}</style>
    <Button {...doorProps} className={`leftcurtain${doorState}`}>
      <img src="https://pub-7b75faf17883423fb426cb533f205a42.r2.dev/media/05202c7a-1caf-4280-9631-fe59ca4f1e68/7c2eea45ca9862de.webp" alt="" width={648} height={2256} fetchPriority="high" decoding="async" />
    </Button>
    <Button {...doorProps} className={`rightcurtain${doorState}`}>
      <img src="https://pub-7b75faf17883423fb426cb533f205a42.r2.dev/media/44ecd231-8c10-412a-8c5c-30cdc919adcf/d52f1d3e4b7ea8ab.webp" alt="" width={648} height={2256} fetchPriority="high" decoding="async" />
    </Button>
    <Button {...doorProps} className={`rope${doorState}`}>
      <b className="door-instruction">Tap on the door to enter</b>
      <img className="door-arrow" src="https://pub-7b75faf17883423fb426cb533f205a42.r2.dev/media/25714b73-7540-4491-a16a-bf60a923c976/243d7d09dd033233.webp" alt="" width={70} decoding="async" />
    </Button>
    <div className="container">
      <p className="homepage-instruction">Choose one class from the shelf to continue.</p>
      <div className="page-wrapper" inert={!doorOpen} suppressHydrationWarning>
        {[homepageShelves, homepageShelves.flat().reduce<typeof homepageShelves>((rows, book, index) => {
          if (index % 6 === 0) rows.push([book]);
          else rows[rows.length - 1]?.push(book);
          return rows;
        }, [])].map((shelves, layoutIndex) => <div className={`shelf-layout ${layoutIndex === 0 ? 'shelf-layout-compact' : 'shelf-layout-wide'}`} key={layoutIndex}>
        {shelves.map((shelf, shelfIndex) => <span className="shelf-row" key={shelfIndex}>
          <div className="bookshelf">
            <div className="covers">
              {shelf.map(([href, src]) => <div className="thumb book-1" key={href}>
                {bookshop ? <Link {...bookshopClassDestination(href ?? '')} preload={false} aria-label={`Shop ${homepageClassNames[href ?? '']} books`}>
                  <img src={src} alt={homepageClassNames[href ?? '']} width="1654" height="2339" decoding="async" />
                </Link> : <Link to="/$" params={{ _splat: (href ?? '').replace(/^\//, '') }} preload={false} aria-label={`Open ${homepageClassNames[href ?? '']} resources`}>
                  <img src={src} alt={homepageClassNames[href ?? '']} width="1654" height="2339" decoding="async" />
                </Link>}
              </div>)}
            </div>
            <img className="shelf-img" src="https://pub-7b75faf17883423fb426cb533f205a42.r2.dev/media/ffe78770-4c83-4be7-8699-bd44f1e62547/7897d91f-shelf_glass.webp" alt="" width="1000" height="96" decoding="async" />
          </div>
        </span>)}
        </div>)}
      </div>
      {doorOpen && <AdBanner placement="catalog" identity={bookshop ? 'bookshop-home' : 'library-home'} />}
    </div>
  </div>
  <section className="library-intro" aria-labelledby="library-intro-title">
    <h1 id="library-intro-title">{bookshop ? 'Fresh Teacher’s Bookshop' : "Fresh Teacher's Platform"}</h1>
    {bookshop ? <><p>Find school books, novels and stationery from independent Ugandan bookshops. Choose a class from the shelves, compare listed prices and contact a seller to confirm availability and delivery.</p>
    <nav aria-label="Explore the Bookshop"><Link to="/bookshop/shop" search={{ page: 1 }}>All books and stationery</Link><Link to="/bookshop/sellers">Sellers</Link><Link to="/bookshop/help">Help</Link></nav></> : <><p>Explore free lesson notes, past papers, schemes of work and holiday packages for Ugandan nursery, primary and secondary schools, from Baby Class to Senior Six. Choose a class from the shelves to find teaching and revision resources.</p>
    <nav aria-label="Explore Fresh Teacher sections">
      <Link to="/radio">Fresh Radio</Link>
      <Link to="/freshflix">Fresh TV</Link>
      <Link to="/games">Fresh Games</Link>
    </nav></>}
  </section></>;
}

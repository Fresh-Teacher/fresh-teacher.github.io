import { useEffect, useLayoutEffect, useRef, useState, type SyntheticEvent, type TouchEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { AdBanner } from '@/components/ad-banner';
import { homepageShelves, homepageClassNames } from '@/data/homepage-shelves';
import repairCSS from '../styles/import-repairs.css?raw';
import capturedCssUrl from '../styles/captured.css?url';
import { jsonLd, LOGO_URL, pageMeta, SITE_NAME, SITE_URL } from '@/lib/site';

// Read by search engines and screen readers; the door animation stays the visible first screen.
const visuallyHidden = { position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 } as const;

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => {
    const page = pageMeta({
      path: '/',
      title: "Fresh Teacher's Platform – Lesson Notes, Past Papers & Schemes of Work",
      description: "Free lesson notes, past papers and schemes of work for Ugandan nursery, primary and secondary schools, from Baby Class to Senior Six.",
    });
    return {
      meta: [...page.meta,
        { property: 'og:image', content: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/05202c7a-1caf-4280-9631-fe59ca4f1e68/7c2eea45ca9862de.webp' },
        { name: 'twitter:image', content: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/05202c7a-1caf-4280-9631-fe59ca4f1e68/7c2eea45ca9862de.webp' },
      ],
      links: [...page.links, { rel: "stylesheet", href: capturedCssUrl }],
      scripts: [jsonLd({
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: SITE_NAME, inLanguage: 'en',
            publisher: { '@id': `${SITE_URL}/#organization` },
            potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/search?query={search_term_string}` }, 'query-input': 'required name=search_term_string' } },
          { '@type': 'EducationalOrganization', '@id': `${SITE_URL}/#organization`, name: SITE_NAME, alternateName: 'Fresh Teacher', url: `${SITE_URL}/`,
            logo: { '@type': 'ImageObject', url: LOGO_URL, width: 512, height: 512 }, areaServed: { '@type': 'Country', name: 'Uganda' } },
        ],
      })],
    };
  },
  component: Index,
});

export function Index() {
  const [doorOpen, setDoorOpen] = useState(false);
  const [doorSettled, setDoorSettled] = useState(false);
  const opened = useRef(false);
  const audio = useRef<HTMLAudioElement>(null);
  // Match SSR on the first render, then restore before the browser paints client navigation.
  useLayoutEffect(() => {
    try {
      if (sessionStorage.getItem('library-door-open') === '1') {
        opened.current = true;
        setDoorOpen(true);
        setDoorSettled(true);
      }
    } catch { /* Storage may be unavailable. */ }
    document.documentElement.dataset['freshReady'] = 'true';
  }, []);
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
    try { sessionStorage.setItem('library-door-open', '1'); } catch { /* Storage unavailable. */ }
    audio.current?.removeAttribute('data-early-played');
    void audio.current?.play().catch(() => {});
  };
  const absorbTouch = (event: TouchEvent<HTMLElement>) => event.stopPropagation();
  const doorState = `${doorOpen ? ' door-open' : ''}${doorSettled ? ' door-settled' : ''}`;
  const doorProps = {
    variant: 'source' as const, size: 'source' as const,
    'aria-label': 'Open library', tabIndex: doorOpen ? -1 : 0,
    'aria-hidden': doorSettled,
    onClick: openDoor, onTouchStart: absorbTouch, onTouchMove: absorbTouch, onTouchEnd: openDoor,
  };
  return <div className="library-homepage">
    <style>{repairCSS}</style>
    <h1 style={visuallyHidden}>Fresh Teacher's Platform – Uganda Lesson Notes, Past Papers &amp; Schemes of Work</h1>
    <Button {...doorProps} className={`leftcurtain${doorState}`}>
      <img src="https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/05202c7a-1caf-4280-9631-fe59ca4f1e68/7c2eea45ca9862de.webp" alt="" fetchPriority="high" decoding="async" />
    </Button>
    <Button {...doorProps} className={`rightcurtain${doorState}`}>
      <img src="https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/44ecd231-8c10-412a-8c5c-30cdc919adcf/d52f1d3e4b7ea8ab.webp" alt="" fetchPriority="high" decoding="async" />
    </Button>
    <Button {...doorProps} className={`rope${doorState}`}>
      <b className="door-instruction">Tap on the door to enter</b>
      <img className="door-arrow" src="https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/25714b73-7540-4491-a16a-bf60a923c976/243d7d09dd033233.webp" alt="" width="70" fetchPriority="high" decoding="async" />
    </Button>
    <div className="container">
      <p className="homepage-instruction">Choose one class from the shelf to continue.</p>
      <div className="page-wrapper" inert={!doorOpen} suppressHydrationWarning>
        {homepageShelves.map((shelf, shelfIndex) => <span className="shelf-row" key={shelfIndex}>
          <div className="bookshelf">
            <div className="covers">
              {shelf.map(([href, src]) => <div className="thumb book-1" key={href}>
                <a href={href} aria-label={`Open ${homepageClassNames[href ?? '']} resources`}>
                  <img src={src} alt={homepageClassNames[href ?? '']} width="1654" height="2339" loading="lazy" decoding="async" />
                </a>
              </div>)}
            </div>
            <img className="shelf-img" src="https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/d6b9cd8e-7c3a-4252-bba6-23116b3f56e3/36bc42cbc31e7907.webp" alt="" width="1000" height="96" decoding="async" />
          </div>
        </span>)}
      </div>
      <AdBanner placement="catalog" identity="library-home-after-shelves" active={doorSettled} />
      <audio ref={audio} id="audiocracker" src="https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e1d1cbfa-6e74-41bd-ae2a-a1dfcccd56f8/door.mp3" preload="auto" suppressHydrationWarning />
    </div>
  </div>;
}

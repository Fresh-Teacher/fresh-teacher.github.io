import { createFileRoute } from '@tanstack/react-router';
import { LibraryHomepage } from '@/components/library-homepage';
import { homepageShelves } from '@/data/homepage-shelves';
import capturedCssUrl from '../styles/captured.css?url';
import { jsonLd, LOGO_URL, pageMeta, SITE_NAME, SITE_URL } from '@/lib/site';

export const Route = createFileRoute("/library")({
  staticData: { sitemap: true },
  head: () => {
    const page = pageMeta({
      path: '/library',
      title: "Fresh Teacher's Platform – Lesson Notes, Past Papers & Schemes of Work",
      description: "Free lesson notes, past papers and schemes of work for Ugandan nursery, primary and secondary schools, from Baby Class to Senior Six.",
      image: homepageShelves[0]?.[0]?.[1],
    });
    return {
      meta: page.meta,
      links: [...page.links, { rel: "stylesheet", href: capturedCssUrl }],
      scripts: [jsonLd({
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', '@id': `${SITE_URL}/library#website`, url: `${SITE_URL}/library`, name: SITE_NAME, inLanguage: 'en',
            publisher: { '@id': `${SITE_URL}/#organization` },
            potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/search?query={search_term_string}` }, 'query-input': 'required name=search_term_string' } },
          { '@type': 'EducationalOrganization', '@id': `${SITE_URL}/#organization`, name: SITE_NAME, alternateName: 'Fresh Teacher', url: `${SITE_URL}/`,
            logo: { '@type': 'ImageObject', url: LOGO_URL, width: 512, height: 512 }, areaServed: { '@type': 'Country', name: 'Uganda' } },
        ],
      })],
    };
  },
  component: LibraryHomepage,
});


import { createFileRoute, Link } from '@tanstack/react-router';
import { LegalPage, legalHead } from '@/components/freshflix/LegalPage';
import { InformationBody, informationSections } from '@/components/legal-content';

export const Route = createFileRoute('/freshflix/disclaimer')({
  staticData: { sitemap: true },
  head: () => legalHead('/freshflix/disclaimer', 'Disclaimer', 'Detailed FreshFlix information about movies, third-party providers, responsible viewing and privacy.'),
  component: () => <LegalPage title="Disclaimer"><InformationBody sections={informationSections('FreshFlix', 'movies, translated films, series, trailers and movie artwork', 'FreshFlix helps you discover movies, including translated films narrated by independent VJs and releases with original audio. Browse the available catalogs, inspect movie details and use playback or download actions where supplied by the provider.', 'Film details and artwork may come from services such as TMDB, and videos depend on independent hosts. A listing does not guarantee a playable release, a particular rendition or availability in your location. VJ narration may differ from the original dialogue. Review age suitability before watching.', 'disclaimer')} privacy={false} /><p>For rights-holder concerns, read our <Link to="/freshflix/dmca">DMCA / Copyright policy</Link>.</p></LegalPage>,
});

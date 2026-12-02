import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/freshflix/LegalPage";
import { LEGAL_EMAIL } from "@/lib/freshflix/legal";

export const Route = createFileRoute("/freshflix/disclaimer")({
  staticData: { sitemap: true },
  head: () => legalHead("/freshflix/disclaimer", "Disclaimer", "Important information about the movies, metadata and third-party content on FRESHFLIX."),
  component: Disclaimer,
});

function Disclaimer() {
  return (
    <LegalPage title="Disclaimer">
      <p>FRESHFLIX is provided for entertainment purposes only. By using the site you accept this disclaimer.</p>
      <h2>Third-party content</h2>
      <p>Movie titles, descriptions, ratings, posters and trailers come from third-party services such as TMDB and video platforms. We do not own this content and cannot guarantee that it is complete, accurate or always available.</p>
      <h2>Translations</h2>
      <p>Translated films are narrated by independent VJs. Their commentary and wording are their own and may differ from the original dialogue.</p>
      <h2>Availability</h2>
      <p>Movies, streams and trailers may be removed, changed or temporarily unavailable at any time without notice.</p>
      <h2>Viewer discretion</h2>
      <p>Some movies contain mature themes, violence or language. Please check ratings and choose content suitable for your audience.</p>
      <h2>Copyright concerns</h2>
      <p>If you believe something on FRESHFLIX infringes your rights, follow our <Link to="/freshflix/dmca">DMCA policy</Link> or email <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>.</p>
    </LegalPage>
  );
}

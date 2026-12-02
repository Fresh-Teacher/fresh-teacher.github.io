import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/freshflix/LegalPage";
import { LEGAL_EMAIL } from "@/lib/freshflix/legal";

export const Route = createFileRoute("/freshflix/about")({
  staticData: { sitemap: true },
  head: () => legalHead("/freshflix/about", "About FRESHFLIX", "FRESHFLIX is a place to discover and watch translated and non-translated movies."),
  component: About,
});

function About() {
  return (
    <LegalPage title="About FRESHFLIX">
      <p>FRESHFLIX is an entertainment space for discovering and watching movies, with a special focus on translated films narrated by popular VJs.</p>
      <h2>What you'll find</h2>
      <ul>
        <li>Translated movies grouped by VJ and by genre.</li>
        <li>Non-translated releases for viewers who prefer the original audio.</li>
        <li>Trending, popular and top-rated shelves, plus trailers for upcoming titles.</li>
        <li>Search and a personal watchlist to keep track of what you want to watch next.</li>
      </ul>
      <h2>Where the information comes from</h2>
      <p>Movie details, posters and artwork are provided by third-party services such as TMDB. FRESHFLIX does not claim ownership of any film, trailer or artwork shown on the site.</p>
      <h2>Get in touch</h2>
      <p>Questions, suggestions or a movie you'd like to see? Email <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>. Copyright owners can read our <Link to="/freshflix/dmca">DMCA policy</Link>.</p>
    </LegalPage>
  );
}

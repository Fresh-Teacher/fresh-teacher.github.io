import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/freshflix/LegalPage";
import { LEGAL_EMAIL } from "@/lib/freshflix/legal";

export const Route = createFileRoute("/freshflix/terms")({
  staticData: { sitemap: true },
  head: () => legalHead("/freshflix/terms", "Terms of Service", "The rules for using FRESHFLIX to browse movies, series and trailers."),
  component: Terms,
});

function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <p>By using FRESHFLIX you agree to these terms. If you do not agree, please do not use the site.</p>
      <h2>The service</h2>
      <p>FRESHFLIX lets you browse movies and series, watch trailers and embedded videos, and keep a personal list saved in your own browser. Movie information and images come from third-party services such as TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      <h2>Acceptable use</h2>
      <ul>
        <li>Use the site for personal, non-commercial viewing only.</li>
        <li>Do not copy, scrape, resell or redistribute content from the site.</li>
        <li>Do not try to disrupt the site or get around its security.</li>
      </ul>
      <h2>Third-party content</h2>
      <p>Some videos and images are provided by other websites. We are not responsible for their content or availability. Copyright concerns can be reported through our <Link to="/freshflix/dmca">DMCA &amp; Copyright Policy</Link>.</p>
      <h2>No warranty</h2>
      <p>The site is provided "as is". We do not promise it will always be available or error-free, and we are not liable for any loss arising from its use, to the extent the law allows.</p>
      <h2>Changes</h2>
      <p>We may update these terms. The date at the top shows the latest version.</p>
      <h2>Contact</h2>
      <p>Questions? Email <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>.</p>
    </LegalPage>
  );
}

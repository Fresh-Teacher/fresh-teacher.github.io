import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/freshflix/LegalPage";
import { LEGAL_EMAIL } from "@/lib/freshflix/legal";

export const Route = createFileRoute("/freshflix/dmca")({
  staticData: { sitemap: true },
  head: () => legalHead("/freshflix/dmca", "DMCA & Copyright Policy", "How copyright owners can report content on FRESHFLIX and request its removal."),
  component: Dmca,
});

function Dmca() {
  return (
    <LegalPage title="DMCA & Copyright Policy">
      <p>FRESHFLIX respects the rights of copyright owners. Movie information, posters and artwork are provided by third-party services such as TMDB, and some videos are embedded from third-party platforms. We do not claim ownership of any film, trailer or artwork shown on this site.</p>
      <h2>Reporting infringing content</h2>
      <p>If you believe content on FRESHFLIX infringes your copyright, email <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a> with:</p>
      <ul>
        <li>Your name, address, phone number and email.</li>
        <li>A description of the copyrighted work.</li>
        <li>The exact FRESHFLIX page link(s) where the content appears.</li>
        <li>A statement that you believe in good faith the use is not authorised by the owner, its agent or the law.</li>
        <li>A statement that the information is accurate and, under penalty of perjury, that you are the owner or authorised to act for them.</li>
        <li>Your physical or electronic signature.</li>
      </ul>
      <h2>What happens next</h2>
      <p>We review every complete notice and remove or disable access to the reported content promptly. Repeat infringers will have content removed.</p>
      <h2>Counter-notice</h2>
      <p>If you believe content was removed by mistake, send a counter-notice to the same email with your contact details, the removed content's link and a statement explaining why the removal was a mistake.</p>
      <h2>Contact</h2>
      <p>For any other question, email <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>.</p>
    </LegalPage>
  );
}

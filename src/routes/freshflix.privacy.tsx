import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/freshflix/LegalPage";
import { LEGAL_EMAIL } from "@/lib/freshflix/legal";

export const Route = createFileRoute("/freshflix/privacy")({
  staticData: { sitemap: true },
  head: () => legalHead("/freshflix/privacy", "Privacy Policy", "What information FRESHFLIX and its partners collect, including ads and visit statistics."),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>FRESHFLIX does not require an account and does not ask for your name or email to browse the site.</p>
      <h2>Stored in your browser</h2>
      <p>Your saved list ("My List") and your light/dark theme choice are stored only in your own browser. They are not sent to us. Clearing your browser data removes them.</p>
      <h2>Advertising</h2>
      <p>We show ads from Google AdSense. Google and its partners may use cookies and similar technology to show ads based on your visits to this and other websites. You can manage personalised ads at <a href="https://adssettings.google.com" target="_blank" rel="noreferrer">Google Ad Settings</a>. See <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noreferrer">how Google uses data in ads</a>.</p>
      <h2>Movie data and videos</h2>
      <p>Posters and artwork load from TMDB, and trailers and some videos are played from YouTube and other video hosts. When they load, those services receive your browser's standard request information (such as your IP address) and may set their own cookies under their own privacy policies.</p>
      <h2>Visit statistics</h2>
      <p>We use Lovable's analytics to understand how the site is used. It uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify you. Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">Lovable's privacy policy</a> explains how it handles it.</p>
      <p>It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked. Detailed data is kept for 90 days and daily summaries for a year.</p>
      <p>We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.</p>
      <h2>Hosting</h2>
      <p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
      <h2>Contact</h2>
      <p>Privacy questions? Email <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>.</p>
    </LegalPage>
  );
}

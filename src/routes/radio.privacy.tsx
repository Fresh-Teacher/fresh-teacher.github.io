import { createFileRoute } from '@tanstack/react-router';
import { musicHead } from '@/lib/music/catalog';
import { PUBLIC_CONTACT_EMAIL } from '@/lib/music/site';
import { InfoPage, InfoSection } from '@/components/music/InfoPage';

export const Route = createFileRoute('/radio/privacy')({ staticData: { sitemap: false },
  head: () => musicHead('Privacy Policy', 'Learn what information Fresh Radio uses for music playback, device preferences and third-party media delivery.', undefined, '/privacy'),
  component: PrivacyPage,
});

function PrivacyPage() {
  return <InfoPage eyebrow="Your information" title="Privacy Policy" introduction="This policy explains the information used when you browse and listen on Fresh Radio. Last updated 5 December 2026.">
    <InfoSection title="Information you provide">
      <p>Fresh Radio does not currently require an account or ask for a profile. If you email us, we receive the information you choose to include, such as your email address and the contents of your message.</p>
    </InfoSection>
    <InfoSection title="Device preferences">
      <p>Your light or dark theme preference is stored on your device so the site can remember your choice. This preference is not a listening history and is not used to identify you.</p>
    </InfoSection>
    <InfoSection title="Music and artwork delivery">
      <p>When you load artwork or play audio, your browser connects to the services hosting those files. Those services and the website host may receive standard technical information, including your IP address, browser details and the requested file, to deliver media and maintain security.</p>
    </InfoSection>
    <InfoSection title="Advertising and future changes">
      <p>Display advertising is not currently built into Fresh Radio. If advertising, analytics, accounts or other data-using features are introduced, this policy should be updated before those features launch.</p>
    </InfoSection>
    <InfoSection title="Your choices and questions">
      <p>You can clear the saved theme preference through your browser’s site-data settings. You can also avoid loading a track by not pressing its play control.</p>
      <p>For privacy questions, email <a className="info-link" href={`mailto:${PUBLIC_CONTACT_EMAIL}`}>{PUBLIC_CONTACT_EMAIL}</a>.</p>
    </InfoSection>
  </InfoPage>;
}

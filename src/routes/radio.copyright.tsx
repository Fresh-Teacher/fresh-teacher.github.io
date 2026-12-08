import { createFileRoute } from '@tanstack/react-router';
import { musicHead } from '@/lib/music/catalog';
import { PUBLIC_CONTACT_EMAIL } from '@/lib/music/site';
import { InfoPage, InfoSection } from '@/components/music/InfoPage';

export const Route = createFileRoute('/radio/copyright')({ staticData: { sitemap: false },
  head: () => musicHead('Copyright and Content Requests', 'How rights holders and authorised representatives can request a review of music or artwork on Fresh Radio.', undefined, '/copyright'),
  component: CopyrightPage,
});

function CopyrightPage() {
  return <InfoPage eyebrow="Rights and ownership" title="Copyright and content requests" introduction="Fresh Radio provides a way for rights holders and their authorised representatives to request a review of music, artwork or other catalog material.">
    <InfoSection title="Request a review">
      <p>Email <a className="info-link" href={`mailto:${PUBLIC_CONTACT_EMAIL}?subject=Fresh Radio%20copyright%20review`}>{PUBLIC_CONTACT_EMAIL}</a> with “Fresh Radio copyright review” as the subject. Please send the request from an address you can use for follow-up.</p>
    </InfoSection>
    <InfoSection title="What to include">
      <ul>
        <li>Your name, contact details and relationship to the rights holder.</li>
        <li>The Fresh Radio page address for each song, image or other item concerned.</li>
        <li>A description of the work and the right you believe you hold or represent.</li>
        <li>Any supporting information that helps identify the work and your authority to make the request.</li>
        <li>A statement that your request is accurate and made in good faith.</li>
      </ul>
    </InfoSection>
    <InfoSection title="Review process">
      <p>Requests need enough detail to identify the material and the claimed right. We may ask follow-up questions before making a change. Submitting a request does not itself prove ownership or guarantee a particular outcome.</p>
    </InfoSection>
    <InfoSection title="Corrections and artist information">
      <p>The same contact address can be used to report an incorrect song title, artist attribution or artwork match. Include the page address and the correction you are requesting.</p>
    </InfoSection>
  </InfoPage>;
}

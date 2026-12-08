import { createFileRoute, Link } from '@tanstack/react-router';
import { musicHead } from '@/lib/music/catalog';
import { InfoPage, InfoSection } from '@/components/music/InfoPage';

export const Route = createFileRoute('/radio/terms')({ staticData: { sitemap: false },
  head: () => musicHead('Terms of Use', 'Read the terms for browsing, listening, sharing and using the Fresh Radio music collection.', undefined, '/terms'),
  component: TermsPage,
});

function TermsPage() {
  return <InfoPage eyebrow="Using Fresh Radio" title="Terms of Use" introduction="These terms set out the basic rules for using the Fresh Radio website. Last updated 5 December 2026.">
    <InfoSection title="Personal listening">
      <p>You may browse the collection, stream available audio and share links to song and artist pages for personal, non-commercial use. Do not interfere with the website, attempt to bypass security, or use automated tools in a way that disrupts the service.</p>
    </InfoSection>
    <InfoSection title="Music and artwork">
      <p>Song recordings, artwork and related materials may belong to artists, labels or other rights holders. Access through Fresh Radio does not transfer ownership or grant permission to republish, sell or redistribute those materials.</p>
    </InfoSection>
    <InfoSection title="Availability">
      <p>Tracks and artwork may be hosted by external media services. Availability can change, and some files may fail to load or be removed. Fresh Radio does not promise uninterrupted access to every catalog item.</p>
    </InfoSection>
    <InfoSection title="Copyright requests">
      <p>Rights holders and authorised representatives can ask for content to be reviewed. See the <Link to="/radio/copyright" className="info-link">Copyright and content requests</Link> page for the information to include.</p>
    </InfoSection>
    <InfoSection title="Changes to these terms">
      <p>These terms may be updated as the service changes. The date at the top of this page shows when they were last revised.</p>
    </InfoSection>
  </InfoPage>;
}

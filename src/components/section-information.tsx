import { Link } from '@tanstack/react-router';
import { pageMeta } from '@/lib/site';
import styles from '@/styles/site-footer.css?raw';
import { InformationBody, informationSections } from '@/components/legal-content';

export const sectionDetails = {
  library: { name: "Fresh Teacher's Library", home: '/', content: 'teaching documents, lesson notes, schemes of work and examination resources', introduction: "Fresh Teacher's Library helps educators and learners discover teaching and study resources for nursery, primary and secondary education in Uganda.", availability: 'Resources are supplementary materials from different sources. Check their accuracy, curriculum relevance, class level and permitted use before teaching from them; files may be changed or removed by their providers.' },
  radio: { name: 'Fresh Radio', home: '/radio', content: 'live radio stations', introduction: 'Discover live radio stations from Uganda and around the world. Browse by country, language or genre and listen to available broadcasts.', availability: 'Live streams are supplied by broadcasters. A station may be offline, change its stream address or restrict listening in some locations.' },
  tv: { name: 'Fresh TV', home: '/tv', content: 'television channels and broadcasts', introduction: 'Explore live television channels from Uganda and around the world. Search for a channel or browse the directory to find a broadcast.', availability: 'Live channels depend on their broadcasters. A listing does not guarantee that a broadcast is currently online or available in your location.' },
  tube: { name: 'FreshTube', home: '/tube', content: 'educational videos and lesson materials', introduction: 'Find educational videos organised into learning collections. Browse lessons by subject or topic and open a video to support teaching or independent study.', availability: 'Lessons are supplementary learning resources. Check their suitability for your learners and curriculum; external videos may become unavailable.' },
  music: { name: 'Fresh Music', home: '/music', content: 'songs, recordings and artist artwork', introduction: 'Discover songs and musicians, browse artist collections and listen to available tracks.', availability: 'Recordings and artwork depend on the supplied music catalogs and media hosts. Tracks may change, become unavailable or be removed.' },
  games: { name: 'Fresh Games', home: '/games', content: 'games, game artwork and descriptions', introduction: 'Explore browser games across puzzle, arcade, action, sports and other categories. Open a game page and choose Play when you are ready.', availability: 'Games run through their original providers. Compatibility, age suitability and availability vary, and some games need more memory or mobile data than others.' },
} as const;
export type InformationSection = keyof typeof sectionDetails;
export type InformationKind = 'about' | 'disclaimer' | 'terms' | 'privacy' | 'copyright';
const titles = { about: 'About Us', disclaimer: 'Disclaimer', terms: 'Terms of Service', privacy: 'Privacy Policy', copyright: 'DMCA / Copyright' } as const;

export function sectionFooterLinks(section: InformationSection) {
  const { home } = sectionDetails[section];
  return {
    quickLinks: [{ to: `${home}/about`, label: titles.about }, { to: `${home}/disclaimer`, label: titles.disclaimer }],
    legalLinks: [{ to: `${home}/terms`, label: titles.terms }, { to: `${home}/privacy`, label: titles.privacy }, { to: `${home}/copyright`, label: titles.copyright }],
  };
}
export function sectionInformationHead(section: InformationSection, kind: InformationKind) {
  const { name, home, content } = sectionDetails[section];
  return pageMeta({ path: `${home}/${kind}`, title: `${titles[kind]} — ${name}`, description: `${titles[kind]} for ${name}: information about using ${content}.` });
}

export function SectionInformationPage({ section, kind }: { section: InformationSection; kind: InformationKind }) {
  const { name, home, content, introduction, availability } = sectionDetails[section];
  return <article className="info-page" style={{ textAlign: 'left' }}>
    <style>{styles}</style>
    <Link to={home} className="info-page__back">← Back to {name}</Link>
    <h1>{titles[kind]} — {name}</h1>
    {kind !== 'copyright' && <InformationBody sections={informationSections(name, content, introduction, availability, kind)} privacy={kind === 'privacy'} />}
    {kind === 'copyright' && <>
      <p>{name} respects the rights of owners of {content}. Catalog listings do not establish ownership or give visitors a licence to republish material.</p>
      <h2>Request a review</h2><p>If you are a rights holder or authorised representative, send a copyright notice identifying the content you want reviewed.</p>
      <ul><li>Your name and contact details.</li><li>The copyrighted work and your authority to represent its owner.</li><li>The exact {name} page address and the item concerned.</li><li>A good-faith statement that the disputed use is not authorised by the rights holder, its agent or the law.</li><li>A statement that the information is accurate and, under penalty of perjury, that you are the owner or authorised representative.</li><li>Your physical or electronic signature.</li></ul>
      <h2>Corrections and disputed removal</h2><p>For an incorrect attribution or disputed removal, include the affected page, your contact details and supporting information. A request needs enough detail to identify the content and assess the claim.</p>
    </>}
    <h2>Contact {name}</h2><p>Email <a href="mailto:freshteacheruganda256@gmail.com">freshteacheruganda256@gmail.com</a> with the section name and relevant page address.</p>
  </article>;
}

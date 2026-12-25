import { ArrowLeft, ArrowRight, BookOpenText, Calculator, CalendarRange, ClipboardCheck, FileText, FlaskConical, FolderOpen, Globe, HeartHandshake, Languages, Monitor, NotebookPen, Package, Palette, type LucideIcon } from 'lucide-react';
import type { ClassHubData } from '@/lib/class-hubs';
import resourceCounts from '@/data/class-resource-counts.json';

const counts: Readonly<Record<string, number>> = resourceCounts.counts;
const resourceCount = (href: string) => counts[href.replace(/^\/+/, '').split(/[?#]/)[0] ?? ''];

function ResourceCount({ href }: { href: string }) {
  const count = resourceCount(href);
  return count === undefined ? null : <span className="class-sections__count">{count.toLocaleString('en-US')} {count === 1 ? 'resource' : 'resources'}</span>;
}

const SMALL_WORDS = new Set(['of', 'and', 'the']);
const titleCase = (text: string) => text.toLowerCase().split(/\s+/).map((word, index) => index > 0 && SMALL_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

/** Address-safe name for a section: "SCHEMES OF WORK" becomes "schemes-of-work". */
export const classSectionKey = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** "ICT Lesson Notes" under LESSON NOTES reads as just "ICT"; the section heading already names the resource type. */
export function subjectName(itemLabel: string, menuLabel: string) {
  const suffix = menuLabel.trim().toLowerCase();
  const label = itemLabel.trim();
  return label.toLowerCase().endsWith(suffix) && label.length > suffix.length ? label.slice(0, -suffix.length).trim() : label;
}

const SUBJECT_ICONS: Readonly<Record<string, LucideIcon>> = {
  ict: Monitor,
  mtc: Calculator,
  mathematics: Calculator,
  re: HeartHandshake,
  science: FlaskConical,
  sst: Globe,
  english: BookOpenText,
  kiswahili: Languages,
  art: Palette,
  packages: Package,
};

/** One icon and one colour per section, so a group is recognisable before its heading is read. */
const SECTIONS: Readonly<Record<string, { icon: LucideIcon; tone: string }>> = {
  'lesson-notes': { icon: NotebookPen, tone: 'blue' },
  'past-papers': { icon: FileText, tone: 'amber' },
  'schemes-of-work': { icon: CalendarRange, tone: 'green' },
  'more-items': { icon: FolderOpen, tone: 'violet' },
  examinations: { icon: ClipboardCheck, tone: 'rose' },
  'holiday-packages': { icon: Package, tone: 'teal' },
};
const FALLBACK_SECTION = { icon: FileText, tone: 'blue' } as const;

const SECTION_ORDER: readonly string[] = [
  'lesson-notes',
  'past-papers',
  'examinations',
  'schemes-of-work',
  'holiday-packages',
  'more-items',
];

const sectionRank = (key: string) => {
  const index = SECTION_ORDER.indexOf(key);
  return index === -1 ? SECTION_ORDER.length : index;
};

export function ClassHubSections({ data }: { data: ClassHubData }) {
  const sections = data.menus
    .map(menu => {
      const key = classSectionKey(menu.label);
      const meta = SECTIONS[key] ?? FALLBACK_SECTION;

      if (menu.href) {
        return {
          kind: 'pick' as const,
          key,
          label: titleCase(menu.label),
          href: menu.href,
          featured: Boolean(menu.featured),
          ...meta,
        };
      }

      return {
        kind: 'group' as const,
        key,
        label: menu.label === 'MORE ITEMS' ? 'More' : titleCase(menu.label),
        menuLabel: menu.label,
        links: menu.items.flatMap(item => 'href' in item ? [item] : []),
        ...meta,
      };
    })
    .sort((a, b) => sectionRank(a.key) - sectionRank(b.key));

  const className = titleCase(data.heading.replace(/\s+CLASS$/i, ''));

  return <div className="class-sections">
    <a className="class-sections__back" href="/"><ArrowLeft size={16} aria-hidden="true" /> Library</a>
    <h1>{className}</h1>

    {sections.length > 1 && <nav className="class-sections__jump" aria-label="Jump to a section">
      {sections.map(({ key, label, tone, icon: Icon }) => <a key={key} href={`#${key}`} data-tone={tone}>
        <Icon size={18} aria-hidden="true" /><span>{label}</span>
      </a>)}
    </nav>}

    {sections.map(section => {
      const SectionIcon = section.icon;
      return <section key={section.key} id={section.key} className="class-sections__section" data-tone={section.tone} aria-labelledby={`${section.key}-heading`}>
        <h2 id={`${section.key}-heading`}><span className="class-sections__icon" aria-hidden="true"><SectionIcon size={22} /></span>{section.label}</h2>
        {section.kind === 'pick' ? (
          <div className="class-sections__picks">
            <a className="class-sections__pick" data-tone={section.tone} href={section.href} aria-label={section.label}>
              <span className="class-sections__icon" aria-hidden="true"><SectionIcon size={26} /></span>
              <span className="class-sections__pick-text"><span className="class-sections__pick-name">{section.label}</span><ResourceCount href={section.href} /></span>
              {section.featured && <span className="class-sections__new">New</span>}
              <ArrowRight className="class-sections__arrow" size={20} aria-hidden="true" />
            </a>
          </div>
        ) : (
          <ul className="class-sections__grid">
            {section.links.map(link => {
              const subject = subjectName(link.label, section.menuLabel);
              const Icon = SUBJECT_ICONS[subject.toLowerCase()] ?? SectionIcon;
              return <li key={link.href}>
                <a className="class-sections__card" href={link.href} aria-label={link.label}>
                  <span className="class-sections__icon" aria-hidden="true"><Icon size={28} /></span>
                  <span className="class-sections__name">{link.label}</span>
                  <ResourceCount href={link.href} />
                </a>
              </li>;
            })}
          </ul>
        )}
      </section>;
    })}
  </div>;
}

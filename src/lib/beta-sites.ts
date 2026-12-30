// Source sites of the Beta collection; one definition shared by the menu generator and the Beta listing filter.
export type BetaSite = { id: string; label: string; hosts: readonly string[] };
export const BETA_SITES: readonly BetaSite[] = [
  { id: 'asbat', label: 'Asbat', hosts: ['asbatdigitallibrary.org'] },
  { id: 'sharebility', label: 'Sharebility', hosts: ['sharebility.net', 'sharebility.b-cdn.net'] },
  { id: 'mukalele', label: 'Mukalele', hosts: ['mukalele.net'] },
  { id: 'google', label: 'Google Drive', hosts: ['drive.google.com', 'docs.google.com', 'drive.usercontent.google.com'] },
  { id: 'youtube', label: 'YouTube Lessons', hosts: ['youtube.com', 'youtu.be'] },
  { id: 'exoticnotes', label: 'ExoticNotes', hosts: ['exoticnotes.com'] },
  { id: 'tutorview', label: 'TutorView', hosts: ['tutorview.net', 'api.tutorview.net'] },
  { id: 'teacher-ac', label: 'Teacher.ac', hosts: ['teacher.ac'] },
];
export const OTHER_BETA_SITE: BetaSite = { id: 'other-sites', label: 'Other Sites', hosts: [] };

export function betaSiteOf(url: string): BetaSite {
  let host = '';
  try { host = new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return OTHER_BETA_SITE; }
  return BETA_SITES.find(site => site.hosts.includes(host)) ?? OTHER_BETA_SITE;
}

export function findBetaSite(id: string) {
  return id === OTHER_BETA_SITE.id ? OTHER_BETA_SITE : BETA_SITES.find(site => site.id === id);
}

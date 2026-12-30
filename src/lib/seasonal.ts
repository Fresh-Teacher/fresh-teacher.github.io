import { isChristmasSeason } from './christmas';

export type Celebration = 'christmas' | 'eid-al-fitr' | 'eid-al-adha';

/** Calendar estimates, not a claim about Uganda's local moon-sighting announcements. */
export function getCelebration(date: Date): Celebration | null {
  if (!Number.isFinite(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    month: 'numeric', day: 'numeric',
  }).formatToParts(date);
  const month = Number(parts.find(part => part.type === 'month')?.value);
  const day = Number(parts.find(part => part.type === 'day')?.value);
  if (month === 10 && day >= 1 && day <= 3) return 'eid-al-fitr';
  if (month === 12 && day >= 10 && day <= 12) return 'eid-al-adha';
  return isChristmasSeason(date) ? 'christmas' : null;
}
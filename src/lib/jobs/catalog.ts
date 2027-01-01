import { queryOptions, type QueryClient } from '@tanstack/react-query';
import { z } from 'zod';

// TanStack parses unquoted numeric URL values as numbers; filters use string IDs.
const stringFilter = z.union([z.string(), z.number()]).optional().transform(value => value === undefined ? undefined : String(value));
export const jobSearchSchema = z.object({
  q: z.string().optional(), category: stringFilter, location: z.string().optional(),
  year: stringFilter, page: z.number().optional(), sort: z.string().optional(), source: z.string().optional(),
});

export type JobRow = [id: number, title: string, organization: string, location: string, date: string, categories: number[], closingDate?: string | null, source?: string];
export interface Job {
  id: number; title: string; organization: string | null; duty_station: string | null;
  published_at_utc: string | null; modified_at_utc: string | null; categories: string[]; url: string | null; excerpt: string;
  application_method?: string | null; application_url?: string | null; application_email?: string | null;
  application_phone?: string | null;
  closing_date: string | null; open_status: string;
  closing_date_check_result?: string; closing_date_evidence?: string[];
  datePosted?: string[]; validThrough?: string[];
  closing_date_source_url?: string; closing_date_checked_at_utc?: string;
  source?: string; source_id?: string; description_text?: string;
  employment_type?: string | null; industry?: string | null; qualifications?: string | null;
  education_requirements?: unknown; experience_requirements?: unknown; direct_apply?: boolean;
  work_hours?: string | null; salary?: string | null; number_of_jobs_raw?: string | null;
  posting_date_raw?: string | null; deadline_raw?: string | null;
  deadline_candidates?: { date: string; text: string; context: string }[];
  links?: { text: string; url: string }[]; images?: string[]; tables?: string[][][];
}
export interface Manifest {
  total: number; years: { year: string; count: number }[];
  categories: { id: number; name: string; count: number }[];
  locations: { name: string; count: number }[]; firstDate: string; lastDate: string;
  sources: { id: string; name: string; count: number }[];
}
export interface Filters { q?: string | undefined; category?: string | undefined; location?: string | undefined; year?: string | undefined; page?: number | undefined; sort?: string | undefined; source?: string | undefined }
async function readJSON<T>(path: string): Promise<T> {
  const response = await fetch(`/data/jobs/${path}`);
  if (!response.ok) throw new Error('The job archive could not be loaded. Please try again.');
  return response.json() as Promise<T>;
}
export const manifestOptions = queryOptions({ queryKey: ['job-manifest'], queryFn: () => readJSON<Manifest>('manifest.json'), staleTime: Infinity });
export const yearOptions = (year: string) => queryOptions({ queryKey: ['job-year', year], queryFn: () => readJSON<JobRow[]>(`lists/${year}.json`), staleTime: Infinity });
export function matchesJob(row: JobRow, filters: Filters): boolean {
  if (filters.source && row[7] !== filters.source) return false;
  if (filters.year && (row[4].slice(0, 4) || 'undated') !== filters.year) return false;
  if (filters.category && !row[5].includes(Number(filters.category))) return false;
  if (filters.location && !row[3].toLowerCase().includes(filters.location.toLowerCase())) return false;
  const words = (filters.q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
  const text = `${row[1]} ${row[2]} ${row[3]}`.toLowerCase();
  return words.every(word => text.includes(word));
}
export function paginateJobs(rows: JobRow[], page: number, sort: string) {
  const ordered = [...rows].sort((a,b) => {
    if (!a[4] !== !b[4]) return a[4] ? -1 : 1;
    return sort === 'oldest' ? a[4].localeCompare(b[4]) || a[0]-b[0] : b[4].localeCompare(a[4]) || b[0]-a[0];
  });
  const pages = Math.max(1, Math.ceil(rows.length / 15));
  const safePage = Math.max(1, Math.min(pages, Math.floor(page) || 1));
  return { items: ordered.slice((safePage-1)*15,safePage*15), total: rows.length, page: safePage, pages };
}
export const jobsOptions = (client: QueryClient, filters: Filters) => queryOptions({
  queryKey: ['jobs', filters], staleTime: Infinity,
  queryFn: async () => {
    const manifest = await client.ensureQueryData(manifestOptions);
    const filtered = !!(filters.q?.trim() || filters.category || filters.location || filters.year || filters.source);
    const page = Math.max(1, Math.min(Math.ceil(manifest.total / 15), Math.floor(filters.page || 1) || 1));
    const years = manifest.years.filter(y => !filters.year || y.year === filters.year);
    if (filters.sort === 'oldest') years.sort((a,b) => a.year === 'undated' ? 1 : b.year === 'undated' ? -1 : a.year.localeCompare(b.year));
    let rows: JobRow[] = [];
    const batchSize = filtered ? 3 : 1;
    for (let i=0;i<years.length;i+=batchSize) {
      const group = years.slice(i,i+batchSize);
      const shards = await Promise.all(group.map(y => client.ensureQueryData(yearOptions(y.year))));
      rows = rows.concat(...shards);
      if (!filtered && rows.length >= page*15) break;
    }
    const results = paginateJobs(rows.filter(row => matchesJob(row, filters)), page, filters.sort || 'newest');
    return !filtered ? { ...results, total: manifest.total, pages: Math.ceil(manifest.total/15) } : results;
  },
});
export const jobOptions = (id: string) => queryOptions({
  queryKey: ['job',id], staleTime: Infinity,
  queryFn: async () => {
    if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 1000000) return null;
    const response = await fetch(`/data/jobs/details/${Math.floor(Number(id)/500)}.json`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('This job could not be loaded. Please try again.');
    const records = await response.json() as Record<string,Job>;
    return records[id] ?? null;
  },
});
export function shortCategory(name: string) {
  return name.replace(/ Jobs in Uganda$/,'').replace('NGO - Non-Government Organisations','NGO & Non-profit').replace('Information Technology (IT) and Data','IT & Data');
}
export function formatDate(date: string | null) {
  if (!date || !Number.isFinite(new Date(date).getTime())) return 'Not verified';
  return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date));
}
export function verifiedDeadline(job: Job) {
  return ['verified', 'parsed', 'structured'].includes(job.closing_date_check_result || '') && job.closing_date ? formatDate(job.closing_date) : 'Not verified';
}
export function postingDate(date: string | null) { return date ? `Posted ${formatDate(date)}` : 'Posting date unknown'; }
export function sourceName(source?: string) { return source === 'brightermonday' ? 'BrighterMonday' : source === 'whatsapp' ? 'WhatsApp' : source === 'ugjobnet' ? 'Ugjobnet' : 'The Ugandan Jobline'; }
export function applicationPhones(value?: string | null) {
  return [...new Set((value || '').split(/[,;/]/).map(phone => phone.replace(/[\s()-]/g, '')).filter(phone => /^\+?\d{7,15}$/.test(phone)))];
}
export function deadlineResultLabel(result?: string) {
  switch (result) {
    case 'structured': return 'Source-reported valid-through date — not independently verified';
    case 'advertised': return 'Date supplied in the WhatsApp advert — may be an interview date, not independently verified';
    case 'verified': return 'Verified from the source';
    case 'parsed': return 'Extracted from source text — not independently verified';
    case 'conflicting_dates': return 'Conflicting dates — no deadline selected';
    case 'unparsed_deadline': return 'Deadline text found, but no reliable date extracted';
    case 'rolling': return 'Rolling applications — no fixed deadline';
    case 'fetch_failed': return 'Source page check failed';
    case 'no_deadline_found': return 'No deadline found';
    default: return 'No verified deadline extracted';
  }
}
export function initials(name: string) { return name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase() || 'FJ'; }
export function safeURL(url?: string | null) {
  if (!url) return undefined;
  try { const u = new URL(url); return ['https:','http:'].includes(u.protocol) ? u.href : undefined; } catch { return undefined; }
}

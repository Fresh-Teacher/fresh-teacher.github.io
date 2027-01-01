import { describe, expect, it } from 'vitest';
import { applicationPhones, postingDate, sourceName, matchesJob, paginateJobs, safeURL, deadlineResultLabel, formatDate, verifiedDeadline, jobSearchSchema, type Job, type JobRow } from '@/lib/jobs/catalog';
const rows:JobRow[]=[
 [1,'Finance Officer','Example NGO','Kampala, Uganda','2026-01-10',[2]],
 [2,'Graduate Engineer','Example Company','Gulu, Uganda','2025-06-01',[3]],
 [3,'Senior Finance Officer','Example NGO','Jinja, Uganda','2012-06-05',[2]],
];
describe('Fresh Jobs archive browsing',()=>{
 it('accepts numeric year and category values in shared URLs while leaving empty filters optional',()=>{
  expect(jobSearchSchema.parse({year:2026,category:2,page:3})).toEqual({year:'2026',category:'2',page:3});
  expect(jobSearchSchema.parse({})).toEqual({});
 });
 it('searches across title, employer and location with all query words',()=>{
  expect(rows.filter(r=>matchesJob(r,{q:'finance NGO Kampala'})).map(r=>r[0])).toEqual([1]);
  expect(rows.filter(r=>matchesJob(r,{q:'missing'}))).toHaveLength(0);
 });
 it('combines category, year, and location filters',()=>{
  expect(rows.filter(r=>matchesJob(r,{category:'2',year:'2026',location:'kampala'})).map(r=>r[0])).toEqual([1]);
  expect(rows.filter(r=>matchesJob(r,{category:'3',year:'2026'}))).toHaveLength(0);
 });
 it('filters both sources without mixing IDs and combines source with keywords',()=>{
  const sourced:JobRow[]=[[1,'Finance Officer','Employer','Kampala','2026-01-10',[],null,'jobline'],[500000,'Finance Officer','Employer','Kampala','2026-01-10',[],null,'ugjobnet']];
  expect(sourced.filter(r=>matchesJob(r,{source:'ugjobnet',q:'finance'})).map(r=>r[0])).toEqual([500000]);
  expect(sourced.filter(r=>matchesJob(r,{source:'jobline'})).map(r=>r[0])).toEqual([1]);
  expect(sourced.filter(r=>matchesJob(r,{}))).toHaveLength(2);
 });
 it('preserves original posting chronology including old archive entries',()=>{
  expect(paginateJobs(rows,1,'oldest').items.map(r=>r[0])).toEqual([3,2,1]);
  expect(paginateJobs(rows,1,'newest').items.map(r=>r[0])).toEqual([1,2,3]);
 });
 it('paginates without dropping or repeating jobs and clamps invalid pages',()=>{
  const many=Array.from({length:31},(_,i):JobRow=>[i+1,'Job','Company','Uganda','2026-01-01',[]]);
  const result=[1,2,3].flatMap(p=>paginateJobs(many,p,'newest').items);
  expect(result).toHaveLength(31);expect(new Set(result.map(r=>r[0])).size).toBe(31);
  expect(paginateJobs(many,999,'newest').page).toBe(3);
  expect(paginateJobs(many,-1,'newest').page).toBe(1);
 });
 it('allows real web application links but rejects unsafe schemes',()=>{
  expect(safeURL('https://example.org/apply')).toBe('https://example.org/apply');
  expect(safeURL('javascript:alert(1)')).toBeUndefined();
 });
 it('displays only verified closing dates and keeps conflicting dates unknown',()=>{
  const job:Job={id:1,title:'Job',organization:null,duty_station:null,published_at_utc:'2026-12-30',modified_at_utc:'2026-12-31',categories:[],url:'https://example.org',excerpt:'Summary',closing_date:'2027-01-07',open_status:'open',closing_date_check_result:'verified'};
  expect(verifiedDeadline(job)).toBe('7 Jan 2027');
  expect(sourceName('brightermonday')).toBe('BrighterMonday');
  expect(verifiedDeadline({...job,closing_date_check_result:'structured'})).toBe('7 Jan 2027');
  expect(deadlineResultLabel('structured')).toContain('not independently verified');
  expect(verifiedDeadline({...job,closing_date_check_result:'parsed'})).toBe('7 Jan 2027');
  expect(deadlineResultLabel('parsed')).toContain('not independently verified');
  expect(deadlineResultLabel('conflicting_dates')).toContain('no deadline selected');
  expect(verifiedDeadline({...job,closing_date_check_result:'conflicting_dates'})).toBe('Not verified');
  expect(verifiedDeadline({...job,closing_date:null})).toBe('Not verified');
 });
 it('does not crash on missing or invalid dates',()=>{
  expect(formatDate('')).toBe('Not verified');
  expect(formatDate('invalid')).toBe('Not verified');
 });
});

describe('WhatsApp advert support',()=>{
 const undated:JobRow=[900004,'Chef with experience','Jare House','Matugga','',[],null,'whatsapp'];
 const dated:JobRow=[900856,'Teachers','School','Uganda','2027-01-01',[],null,'whatsapp'];
 it('keeps undated adverts searchable and separate from known years',()=>{
  expect(matchesJob(undated,{source:'whatsapp',year:'undated',q:'chef'})).toBe(true);
  expect(matchesJob(undated,{year:'2026'})).toBe(false);
  expect(matchesJob(dated,{source:'whatsapp',year:'2027'})).toBe(true);
  expect(matchesJob(dated,{source:'jobline'})).toBe(false);
  expect(postingDate(null)).toBe('Posting date unknown');
  expect(sourceName('whatsapp')).toBe('WhatsApp');
 });
 it('places unknown posting dates last in both sort orders',()=>{
  expect(paginateJobs([undated,dated,...rows],1,'newest').items.at(-1)?.[0]).toBe(900004);
  expect(paginateJobs([undated,dated,...rows],1,'oldest').items.at(-1)?.[0]).toBe(900004);
 });
 it('makes only valid individual supplied numbers callable',()=>{
  expect(applicationPhones('+256759830951, +256752047225 / +256759830951')).toEqual(['+256759830951','+256752047225']);
  expect(applicationPhones('javascript:alert(1), not supplied')).toEqual([]);
 });
 it('never promotes an advert date to a verified deadline',()=>{
  const job:Job={id:900001,title:'Job',organization:null,duty_station:null,published_at_utc:null,modified_at_utc:null,categories:[],url:null,excerpt:'Summary',closing_date:'2027-01-07',open_status:'open',closing_date_check_result:'advertised',source:'whatsapp'};
  expect(verifiedDeadline(job)).toBe('Not verified');
  expect(deadlineResultLabel('advertised')).toContain('may be an interview date');
 });
});

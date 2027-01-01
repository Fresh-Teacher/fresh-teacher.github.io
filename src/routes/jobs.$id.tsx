import { ClientOnly, createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Suspense } from 'react';
import { ArrowLeft, ArrowUpRight, Building2, CalendarDays, CircleAlert, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { LoadingJobs } from '@/components/jobs/site-shell';
import { applicationPhones, deadlineResultLabel, formatDate, initials, jobOptions, postingDate, safeURL, sourceName, verifiedDeadline } from '@/lib/jobs/catalog';
export const Route=createFileRoute('/jobs/$id')({staticData: { sitemap: false },
 head:()=>({meta:[{title:'Job details — Fresh Jobs'},{name:'description',content:'Explore an original job listing from the Fresh Jobs archive. View the employer, posting date, full available details, and application information.'},{property:'og:title',content:'Job details — Fresh Jobs'},{property:'og:description',content:'Original job listings from The Ugandan Jobline, Ugjobnet, WhatsApp and BrighterMonday, with preserved source details.'},{property:'og:type',content:'article'},{name:'twitter:card',content:'summary_large_image'}]}),
 component:JobPage,
});
function requirementText(value: unknown): string {
 if(typeof value==='string')return value;
 if(Array.isArray(value))return value.map(requirementText).join(', ');
 if(value&&typeof value==='object'){
  const record=value as Record<string,unknown>;
  if(typeof record['monthsOfExperience']==='number')return `${record['monthsOfExperience']} months of experience`;
  if(typeof record['name']==='string')return record['name'];
  if(typeof record['@id']==='string')return decodeURIComponent(record['@id'].split('/').at(-1)||'Not specified');
 }
 return 'Not specified';
}
function JobPage(){return <ClientOnly fallback={<LoadingJobs/>}><Suspense fallback={<LoadingJobs/>}><JobDetail/></Suspense></ClientOnly>;}
function JobDetail(){
 const {id}=Route.useParams();
 const {data:job}=useSuspenseQuery(jobOptions(id));
 if(!job)return <div className="container detail-not-found"><h1>Job not found</h1><p>This listing isn’t in the archive. Explore the other opportunities.</p><Link to="/jobs/browse">Back to all jobs <ArrowLeft size={16}/></Link></div>;
 const applyURL=safeURL(job.application_url);
 const sourceURL=safeURL(job.url);
 const source=sourceName(job.source);
 const whatsapp=job.source==='whatsapp';
 const phones=applicationPhones(job.application_phone);
 const links=(job.links||[]).flatMap(link=>{const url=safeURL(link.url);return url?[{url,text:link.text||url}]:[];});
 const images=(job.images||[]).flatMap(url=>{const safe=safeURL(url);return safe?[safe]:[];});
 return <div className="container detail-page">
  <Link to="/jobs/browse" className="back-link"><ArrowLeft size={16}/> Back to all jobs</Link>
  <div className="detail-grid"><article className="detail-article">
   <span className="section-kicker">FRESH JOBS · {source.toUpperCase()}</span>
   <div className="detail-employer"><div className="employer-mark tone-0">{initials(job.organization||'')}</div><span>{job.organization||'Employer not specified'}</span></div>
   <h1>{job.title}</h1>
   <div className="detail-meta"><span><MapPin size={16}/>{job.duty_station||'Location not specified'}</span><span><CalendarDays size={16}/> {postingDate(job.published_at_utc)}</span></div>
   <div className="detail-categories">{job.categories.map(c=><Link key={c} to="/jobs/browse" search={{q:c.replace(' Jobs in Uganda','')}}>{c}</Link>)}</div>
   <div className="detail-body">
    <h2>{job.description_text?'Full job description':'About this opportunity'}</h2>
    <p>{job.description_text||job.excerpt.replace(/\s*\[…\]\s*$/,'…')}</p>
    {!job.description_text&&<div className="excerpt-notice"><CircleAlert size={18}/><p>{whatsapp?'This is a summary of a WhatsApp advert, not a full job description. Adverts have not been checked for authenticity. Do not pay to apply; confirm the instructions with the employer.':'This archive contains the original listing summary, not the complete description. Visit the source for full requirements and application instructions.'}</p></div>}
    {sourceURL&&<a href={sourceURL} target="_blank" rel="noreferrer" className="text-link">Read the complete source listing <ExternalLink size={16}/></a>}
    {!!(job.employment_type||job.industry||job.qualifications||job.education_requirements||job.experience_requirements)&&<section aria-label="Requirements as listed"><h2>Requirements as listed</h2>
     {job.employment_type&&<p>Employment type: {job.employment_type.replaceAll('_',' ')}.</p>}
     {job.industry&&<p>Industry: {job.industry}.</p>}
     {job.qualifications&&<p>Qualifications: {job.qualifications}.</p>}
     {!!job.education_requirements&&<p>Education requirements: {requirementText(job.education_requirements)}.</p>}
     {!!job.experience_requirements&&<p>Experience requirements: {requirementText(job.experience_requirements)}.</p>}
    </section>}
    <h2>Application information</h2>
    <p>{whatsapp?'Use the application contacts or links supplied in the advert. Confirm the vacancy directly with the employer before sending personal documents.':'Check the original instructions and employer availability before applying. Source links are preserved below where available.'}</p>
    {job.application_method&&<p>Application method as listed: {job.application_method.replaceAll('+', ' / ')}.</p>}
    {whatsapp&&!sourceURL&&<p>No original web listing was supplied with this advert.</p>}
    {whatsapp&&job.closing_date&&<p>Advert date (deadline/interview): {formatDate(job.closing_date)}. Some supplied dates are interview dates rather than application deadlines; confirm with the employer.</p>}
    {!!links.length&&<section aria-label="Source links"><h3>Links from the original listing</h3><ul>{links.map((link,i)=><li key={i}><a href={link.url} target="_blank" rel="noreferrer">{link.text} <ExternalLink size={12}/></a></li>)}</ul></section>}
    {!!images.length&&<section aria-label="Source images"><h3>Original image links</h3><ul>{images.map((url,i)=><li key={i}><a href={url} target="_blank" rel="noreferrer">View source image {i+1} <ExternalLink size={12}/></a></li>)}</ul></section>}
    {!!job.tables?.length&&<section aria-label="Source tables"><h3>Tables from the original listing</h3>{job.tables.map((table,i)=><div className="source-table" key={i}><table aria-label={`Source table ${i+1}`}><tbody>{table.map((row,r)=><tr key={r}>{row.map((cell,c)=><td key={c}>{cell}</td>)}</tr>)}</tbody></table></div>)}</section>}
    <section aria-label="Source dates and deadline check"><h2>Source dates and deadline check</h2>
     <p>Deadline check: {deadlineResultLabel(job.closing_date_check_result)}.</p>
     {job.deadline_raw&&<p>Original deadline text: {job.deadline_raw}</p>}
     {!!job.deadline_candidates?.length&&<><h3>Deadline evidence from source text</h3><ul>{job.deadline_candidates.map((value,i)=><li key={i}>{value.date} — {value.text}{value.context!==value.text?` (${value.context})`:''}</li>)}</ul></>}
     {!!job.datePosted?.length&&<><h3>Source-reported posting date</h3><ul>{job.datePosted.map(value=><li key={value}>{value}</li>)}</ul><p>This source date is separate from the original archive posting date; neither confirms when applications opened.</p></>}
     {!!job.validThrough?.length&&<><h3>Source-reported valid-through date</h3><ul>{job.validThrough.map(value=><li key={value}>{value}</li>)}</ul></>}
     {job.posting_date_raw&&<p>Original posting text: {job.posting_date_raw}</p>}
     {!!job.closing_date_evidence?.length&&<><h3>Deadline evidence</h3><ul>{job.closing_date_evidence.map((value,i)=><li key={i}>{value}</li>)}</ul></>}
     {job.closing_date_checked_at_utc&&<p>Source checked: {formatDate(job.closing_date_checked_at_utc)}.</p>}
     <p>Source dates do not confirm current employer availability. Conflicting deadlines are not selected or guessed.</p>
    </section>
    <p className="preserved-note">Original posting and modification dates are preserved. Last source update: {formatDate(job.modified_at_utc)}.{job.source_id&&<> Source ID: {job.source_id}.</>}</p>
   </div>
  </article><aside className="detail-aside"><div className="application-card"><h2>At a glance</h2>
   <div><Building2 size={18}/><span>SOURCE<strong>{source}</strong></span></div>
   <div><Building2 size={18}/><span>EMPLOYER<strong>{job.organization||'Not specified'}</strong></span></div>
   <div><MapPin size={18}/><span>LOCATION<strong>{job.duty_station||'Not specified'}</strong></span></div>
   <div><CalendarDays size={18}/><span>POSTED<strong>{job.published_at_utc?formatDate(job.published_at_utc):'Posting date unknown'}</strong></span></div>
   <div><CircleAlert size={18}/><span>{whatsapp?'ADVERT DATE (DEADLINE/INTERVIEW)':'APPLICATION DEADLINE'}<strong>{whatsapp?(job.closing_date?formatDate(job.closing_date):'Not supplied'):verifiedDeadline(job)}</strong></span></div>
   {job.work_hours&&<div><CalendarDays size={18}/><span>WORK HOURS<strong>{job.work_hours}</strong></span></div>}
   {job.salary&&<div><Building2 size={18}/><span>SALARY AS LISTED<strong>{job.salary}</strong></span></div>}
   {job.number_of_jobs_raw&&<div><Building2 size={18}/><span>NUMBER OF JOBS<strong>{job.number_of_jobs_raw}</strong></span></div>}
   {applyURL&&<a className="primary-link" href={applyURL} target="_blank" rel="noreferrer">Visit application page <ArrowUpRight size={17}/></a>}
   {job.application_email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(job.application_email)&&<a className="email-link" href={`mailto:${job.application_email}`}><Mail size={16}/>{job.application_email}</a>}
   {phones.map(phone=><a key={phone} className="email-link" href={`tel:${phone}`}><Phone size={16}/>Call {phone}</a>)}
   {job.application_phone&&!phones.length&&<p>Phone as supplied: {job.application_phone}</p>}
   {sourceURL&&<a className="source-button" href={sourceURL} target="_blank" rel="noreferrer">View original listing <ExternalLink size={15}/></a>}
   <p className="deadline-note">{whatsapp&&<>Advert dates are unverified and may be interview dates. Do not pay to apply. </>}This is an archived listing. A recent posting date does not confirm that applications are still open.</p>
  </div><div className="detail-source"><h3>Part of a bigger picture.</h3><p>Explore original listings from The Ugandan Jobline, Ugjobnet, WhatsApp and BrighterMonday, with preserved source dates.</p><Link to="/jobs/browse" search={{source:job.source}}>Explore this source <ArrowUpRight size={16}/></Link></div></aside></div>
 </div>;
}

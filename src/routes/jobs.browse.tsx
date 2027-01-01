import { ClientOnly, createFileRoute } from '@tanstack/react-router';
import { Suspense } from 'react';
import { jobSearchSchema } from '@/lib/jobs/catalog';
import { JobBoard } from '@/components/jobs/job-board';
import { LoadingJobs } from '@/components/jobs/site-shell';
export const Route=createFileRoute('/jobs/browse')({staticData: { sitemap: false },validateSearch:jobSearchSchema,head:()=>({meta:[{title:'Find Jobs in Uganda — Fresh Jobs'},{name:'description',content:'Search the Fresh Jobs archive by keyword, category, location and year.'},{property:'og:title',content:'Find Jobs in Uganda — Fresh Jobs'},{property:'og:description',content:'Explore original job listings across Uganda.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:()=> <ClientOnly fallback={<LoadingJobs/>}><Suspense fallback={<LoadingJobs/>}><JobBoard/></Suspense></ClientOnly>});

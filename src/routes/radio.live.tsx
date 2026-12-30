import { createFileRoute, redirect } from '@tanstack/react-router';
export const Route = createFileRoute('/radio/live')({ staticData: { sitemap: false }, beforeLoad: ({ location }) => { throw redirect({ href: `/radio${location.searchStr}`, statusCode: 301 }); } });

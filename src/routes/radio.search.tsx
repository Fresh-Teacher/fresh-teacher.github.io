import { createFileRoute, redirect } from '@tanstack/react-router';
export const Route = createFileRoute('/radio/search')({ staticData: { sitemap: false }, beforeLoad: ({ location }) => { throw redirect({ href: `/radio${location.searchStr}`, statusCode: 301 }); } });

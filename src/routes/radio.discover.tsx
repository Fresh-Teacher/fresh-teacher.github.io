import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/radio/discover')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/music/discover${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/radio/top-100')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/music/top-100${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/radio/top10')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/music/top10${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

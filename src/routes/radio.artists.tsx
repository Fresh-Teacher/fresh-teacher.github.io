import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/radio/artists')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/music/artists${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

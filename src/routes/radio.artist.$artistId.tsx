import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/radio/artist/$artistId')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/music/artist/${encodeURIComponent(params.artistId)}${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

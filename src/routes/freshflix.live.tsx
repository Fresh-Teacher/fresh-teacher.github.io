import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/freshflix/live')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/tv/${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

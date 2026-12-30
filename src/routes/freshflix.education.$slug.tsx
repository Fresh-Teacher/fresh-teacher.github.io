import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/freshflix/education/$slug')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/tube/education/${encodeURIComponent(params.slug)}${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

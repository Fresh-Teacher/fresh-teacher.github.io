import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/freshflix/lesson/$id')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/tube/lesson/${encodeURIComponent(params.id)}${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

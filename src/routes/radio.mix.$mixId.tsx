import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/radio/mix/$mixId')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/music/mix/${encodeURIComponent(params.mixId)}${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

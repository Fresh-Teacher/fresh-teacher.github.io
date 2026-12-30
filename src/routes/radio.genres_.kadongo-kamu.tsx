import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/radio/genres_/kadongo-kamu')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `/music/genres/kadongo-kamu${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

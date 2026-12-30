import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/radio/song/$artistId/$songId')({
  staticData: { sitemap: false },
  beforeLoad: ({ params, location }) => { throw redirect({ href: `${params.artistId === "live-radio" ? `/radio/station/${encodeURIComponent(params.songId)}` : `/music/song/${encodeURIComponent(params.artistId)}/${encodeURIComponent(params.songId)}`}${location.searchStr}${location.hash ? "#" + location.hash : ""}`, statusCode: 301 }); },
});

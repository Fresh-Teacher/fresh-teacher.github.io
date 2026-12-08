import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/radio/eddykenzo")({
  beforeLoad: () => { throw redirect({ to: '/radio/search', search: { q: 'Eddy Kenzo', page: 1 } }); },
  head: () => ({
    meta: [
      { title: "Eddy Kenzo Songs — Fresh Radio" },
      { name: "description", content: "Listen to 152 Eddy Kenzo songs, collaborations, remixes and live performances on Fresh Radio." },
      { property: "og:title", content: "Eddy Kenzo Songs — Fresh Radio" },
      { property: "og:description", content: "Listen to 152 Eddy Kenzo songs, collaborations, remixes and live performances on Fresh Radio." },
      { property: "og:type", content: "music.artist" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  staticData: { sitemap: false, importedDocument: { html: { className: "i5sUPG_variable", lang: "en" }, body: { className: "min-h-dvh" } } },
});

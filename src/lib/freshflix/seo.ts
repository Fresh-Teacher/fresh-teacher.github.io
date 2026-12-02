import { absoluteUrl } from "@/lib/site";
import type { MediaDetail } from "./tmdb.functions";
import { selectedStreamIndex, translatorNames, vjSlug } from "./luganda-shared";

export { selectedStreamIndex, translatorNames, vjSlug };

export function movieSeo(d: MediaDetail) {
  const vjs = d.streamsTranslated === false ? [] : translatorNames(d.streams ?? []);
  const title = vjs.length ? `${d.title} (Luganda by ${vjs.join(" & ")}) — FRESHFLIX` : `${d.title} — FRESHFLIX`;
  const description = vjs.length
    ? `Watch ${d.title} translated into Luganda by ${vjs.join(" and ")} on FRESHFLIX. Explore the movie, trailer and cast.`
    : d.overview.slice(0, 155) || `Explore ${d.title}, cast and trailer on FRESHFLIX.`;
  const url = `/freshflix/movie/${d.id}`;
  return {
    title, description, url,
    schema: {
      "@context": "https://schema.org", "@type": "Movie",
      name: d.title, url: absoluteUrl(url), description: d.overview,
      ...(d.backdrop ? { image: d.backdrop } : {}),
      ...(vjs.length ? { inLanguage: "lg", translator: vjs.map((name) => ({ "@type": "Person", name })) } : {}),
      actor: d.cast.map((c) => ({ "@type": "Person", name: c.name })),
      genre: d.genres,
    },
  };
}

export function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
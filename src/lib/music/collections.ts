import catalogue from "@/data/music/artists.json";

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  audioUrl: string;
  format: string;
}

export interface ArtistCollection {
  artist: { name: string; slug: string; country: string };
  tracks: MusicTrack[];
}

const files = import.meta.glob<ArtistCollection>(["../../data/music/*.json", "!../../data/music/baked-artwork.json"], { eager: true, import: "default" });

/** Song collections keyed by catalogue id (e.g. "eddy-kenzo"), in catalogue order. */
export const collections: ArtistCollection[] = catalogue
  .map((artist) => files[`../../data/music/${artist.id}.json`])
  .filter((c): c is ArtistCollection => Boolean(c && Array.isArray(c.tracks)));

export const collectionById = new Map(collections.map((c) => [c.artist.slug === "eddykenzo" ? "eddy-kenzo" : c.artist.slug, c]));

export const allTracks: MusicTrack[] = collections.flatMap((c) => c.tracks);

export function artistIdForTrack(track: MusicTrack) {
  return catalogue.find((a) => a.name.toLowerCase() === track.artist.toLowerCase())?.id ?? "eddy-kenzo";
}

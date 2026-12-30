/** Client-side movie metadata detection. No movie bytes leave the browser during inspection. */
export type KnownVj = { id: string; name: string; aliases?: string; status?: string };
export type MovieDetection = {
  fileName: string;
  title: string;
  titleSource: "embedded metadata" | "filename";
  year?: number | undefined;
  kind?: "Movie" | "Series" | undefined;
  genre?: string | undefined;
  language?: string | undefined;
  rating?: string | undefined;
  vjId?: string | undefined;
  vjName?: string | undefined;
  synopsis?: string | undefined;
  minutes?: number | undefined;
  duration?: number | undefined;
  width?: number | undefined;
  height?: number | undefined;
  resolution?: string | undefined;
  sources: string[];
  notes: string[];
};

const genres = [
  "Action",
  "Drama",
  "Comedy",
  "Romance",
  "Thriller",
  "Adventure",
  "Mystery",
  "Horror",
  "Family",
  "Sci-Fi",
  "Documentary",
  "Animation",
  "Crime",
  "Fantasy",
];
const languages: Record<string, string> = {
  luganda: "Luganda",
  english: "English",
  swahili: "Swahili",
  hindi: "Hindi",
  arabic: "Arabic",
  french: "French",
  spanish: "Spanish",
  korean: "Korean",
  tamil: "Tamil",
  telugu: "Telugu",
  kinyarwanda: "Kinyarwanda",
};
const cutoff =
  /\b(?:1080p|720p|480p|360p|2160p|4k|8k|uhd|hdr|hdr10|dv|bluray|blu ray|brrip|bdrip|webrip|web dl|webdl|hdtv|x264|x265|h264|h265|hevc|av1|aac|ac3|eac3|ddp5 1|mp4|webm|proper|repack|extended|remastered|dual audio|dubbed|subbed|camrip|cam|yify|yts|rarbg)\b/gi;
const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[._\-–—()[\]{}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const escapeRx = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const titleCase = (value: string) =>
  value
    .split(/\s+/)
    .map((word, i) =>
      /^[A-Z0-9]{2,5}$/.test(word) && word !== "THE"
        ? word
        : i === 0 ||
            !new Set([
              "a",
              "an",
              "and",
              "at",
              "for",
              "in",
              "of",
              "on",
              "or",
              "the",
              "to",
              "with",
            ]).has(word.toLowerCase())
          ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          : word.toLowerCase(),
    )
    .join(" ");

function matchVj(normalized: string, roster: KnownVj[]) {
  for (const vj of roster
    .filter((v) => v.status !== "inactive")
    .sort((a, b) => b.name.length - a.name.length)) {
    const names = [vj.name, ...(vj.aliases || "").split(/[,;/|]/)].map(normalize).filter(Boolean);
    for (const candidate of names) {
      const bare = candidate.replace(/^vj\s*/i, "").trim();
      if (!bare) continue;
      const parts = bare.split(/\s+/).map(escapeRx).join("\\s*");
      const pattern = new RegExp(`(?:^|\\s)(?:vj\\s*${parts}|${parts}\\s+vj)(?=\\s|$)`, "i");
      if (pattern.test(normalized)) return { vjId: vj.id, vjName: vj.name, pattern };
      if (/^vj\b/i.test(candidate) && candidate.toLowerCase() === normalized.toLowerCase())
        return { vjId: vj.id, vjName: vj.name, pattern };
    }
  }
  return undefined;
}

export function fromFilename(filename: string, roster: KnownVj[]) {
  const base = filename.replace(/\.(mp4|m4v|mov|webm)$/i, "");
  let normalized = normalize(base);
  const vj = matchVj(normalized, roster);
  if (vj) normalized = normalized.replace(vj.pattern, " ").replace(/\s+/g, " ").trim();
  const raw = base.replace(/[._]/g, " ");
  const yearMatch = raw.match(/(?:^|\D)((?:19|20)\d{2})(?=\D|$)/);
  const year = yearMatch ? Number(yearMatch[1]) : undefined;
  const kind: "Movie" | "Series" =
    /\b(?:s\d{1,2}\s*e\d{1,3}|season\s*\d+|episode\s*\d+|series)\b/i.test(normalized)
      ? "Series"
      : "Movie";
  const lang = Object.keys(languages).find((k) => new RegExp(`\\b${k}\\b`, "i").test(normalized));
  const genre = genres.find((g) =>
    new RegExp(`(?:\\[|\\(|genre\\s*[:=-]\\s*)${escapeRx(g)}(?:\\]|\\)|\\b)`, "i").test(raw),
  );
  const ratingToken = raw.match(/(?:^|[\s[(])(PG[- ]?13|13\+|16\+|18\+|PG|G)(?=$|[\s)\]])/i)?.[1];
  const rating = ratingToken
    ? /^PG[- ]?13$/i.test(ratingToken)
      ? "13+"
      : ratingToken.toUpperCase()
    : undefined;
  let title = normalized
    .replace(/\bPG\s*13\b/gi, " ")
    .replace(cutoff, " ")
    .replace(/\b(?:19|20)\d{2}\b/g, " ")
    .replace(/\b(?:s\d{1,2}\s*e\d{1,3}|season\s*\d+|episode\s*\d+)\b/gi, " ");
  if (lang) title = title.replace(new RegExp(`\\b${lang}\\b`, "ig"), " ");
  if (genre) title = title.replace(new RegExp(`\\b${escapeRx(genre)}\\b`, "ig"), " ");
  title = title
    .replace(/\b(?:VJ|dubbed|translated|audio|movie|film|full|series|part\s*\d+)\b/gi, " ")
    .replace(/(?:^|\s)(?:13\+|16\+|18\+|PG13|PG)(?=\s|$)/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return {
    title: titleCase(title || normalize(base)),
    year,
    kind,
    genre,
    language: lang ? languages[lang] : undefined,
    rating,
    vj,
  };
}

// Common MP4/M4V iTunes metadata atoms: ©nam (title), ©gen, ©day, ©des, ©cmt and ©ART.
// Scan only small head/tail slices; video payloads are never uploaded for detection.
async function mp4Tags(file: File): Promise<Record<string, string>> {
  if (!/\.(mp4|m4v)$/i.test(file.name) && file.type !== "video/mp4") return {};
  const scanBytes = 4 * 1024 * 1024;
  const ranges: [number, number][] = [[0, Math.min(scanBytes, file.size)]];
  if (file.size > scanBytes) ranges.push([Math.max(scanBytes, file.size - scanBytes), file.size]);
  const tags: Record<string, string> = {};
  const types: Record<string, string> = {
    a96e616d: "title",
    a967656e: "genre",
    a9646179: "year",
    a9646573: "description",
    a9636d74: "comment",
    a9415254: "artist",
    "64657363": "description",
    "6c646573": "description",
  };
  const decoder = new TextDecoder("utf-8", { fatal: false });
  for (const [start, end] of ranges) {
    const bytes = new Uint8Array(await file.slice(start, end).arrayBuffer());
    for (let i = 4; i < bytes.length - 32; i++) {
      if (bytes[i] !== 0xa9 && bytes[i] !== 0x64 && bytes[i] !== 0x6c) continue;
      const code = [...bytes.subarray(i, i + 4)]
        .map((n) => n.toString(16).padStart(2, "0"))
        .join("");
      const key = types[code];
      if (!key || tags[key]) continue;
      const itemSize = new DataView(bytes.buffer, i - 4, 4).getUint32(0);
      if (itemSize < 24 || itemSize > 12000 || i - 4 + itemSize > bytes.length) continue;
      const dataStart = i + 4;
      const dataSize = new DataView(bytes.buffer, dataStart, 4).getUint32(0);
      if (
        dataSize < 16 ||
        dataSize > itemSize - 8 ||
        bytes[dataStart + 4] !== 100 ||
        bytes[dataStart + 5] !== 97 ||
        bytes[dataStart + 6] !== 116 ||
        bytes[dataStart + 7] !== 97
      )
        continue;
      const encoding = bytes[dataStart + 11];
      if (encoding !== 1 && encoding !== 0) continue;
      const text = decoder
        .decode(bytes.subarray(dataStart + 16, dataStart + dataSize))
        .replace(/\0/g, "")
        .trim();
      if (text && text.length < 2500 && /[^\s]/.test(text)) tags[key] = text;
    }
  }
  return tags;
}

function videoDimensions(
  file: File,
): Promise<{
  duration?: number | undefined;
  width?: number | undefined;
  height?: number | undefined;
}> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    let settled = false;
    const finish = (result: {
      duration?: number | undefined;
      width?: number | undefined;
      height?: number | undefined;
    }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const timer = setTimeout(() => finish({}), 8000);
    video.preload = "metadata";
    video.onloadedmetadata = () =>
      finish({
        duration: Number.isFinite(video.duration) ? video.duration : undefined,
        width: video.videoWidth || undefined,
        height: video.videoHeight || undefined,
      });
    video.onerror = () => finish({});
    video.src = url;
  });
}

export async function detectMovie(file: File, roster: KnownVj[]): Promise<MovieDetection> {
  const filename = fromFilename(file.name, roster);
  const [tags, technical] = await Promise.all([
    mp4Tags(file).catch(() => ({}) as Record<string, string>),
    videoDimensions(file).catch(() => ({})),
  ]);
  const embeddedTitle = tags["title"] ? fromFilename(`${tags["title"]}.mp4`, roster) : undefined;
  const embeddedVj = matchVj(
    normalize([tags["artist"], tags["comment"], tags["title"]].filter(Boolean).join(" ")),
    roster,
  );
  const inferredLanguage = Object.keys(languages).find((k) =>
    new RegExp(`\\b${k}\\b`, "i").test([tags["artist"], tags["comment"]].filter(Boolean).join(" ")),
  );
  const embeddedGenre = genres.find((g) => g.toLowerCase() === tags["genre"]?.toLowerCase().trim());
  const embeddedYear = tags["year"]?.match(/(?:19|20)\d{2}/)?.[0];
  const width = "width" in technical ? technical.width : undefined;
  const height = "height" in technical ? technical.height : undefined;
  const duration = "duration" in technical ? technical.duration : undefined;
  const heightShort = Math.min(width || 0, height || 0);
  const resolution =
    heightShort >= 2000
      ? "4K"
      : heightShort >= 1000
        ? "1080p"
        : heightShort >= 680
          ? "720p"
          : heightShort >= 450
            ? "480p"
            : heightShort > 0
              ? `${heightShort}p`
              : undefined;
  const sources = ["Filename"];
  if (Object.keys(tags).length) sources.push("Embedded MP4 tags");
  if (duration || width) sources.push("Video properties");
  const notes: string[] = [];
  if (!tags["title"]) notes.push("Title inferred from file name—check spelling before publishing.");
  if (!technical || !duration)
    notes.push("Could not read playback duration from this file. You can enter it manually.");
  if (!filename.genre && !embeddedGenre)
    notes.push("Genre is not encoded in this video. Choose the correct genre below.");
  if (!filename.rating)
    notes.push("Age rating needs your review. We never guess a film's age classification.");
  if (!filename.vj && !embeddedVj)
    notes.push(
      "No matching VJ found in the file name or embedded artist/comment tags. Choose a VJ manually.",
    );
  return {
    fileName: file.name,
    title: embeddedTitle?.title || filename.title,
    titleSource: embeddedTitle?.title ? "embedded metadata" : "filename",
    year: embeddedYear ? Number(embeddedYear) : filename.year,
    kind: filename.kind,
    genre: embeddedGenre || filename.genre,
    language: inferredLanguage ? languages[inferredLanguage] : filename.language,
    rating: filename.rating,
    vjId: filename.vj?.vjId || embeddedVj?.vjId,
    vjName: filename.vj?.vjName || embeddedVj?.vjName,
    synopsis: tags["description"] || undefined,
    minutes: duration && duration > 0 ? Math.max(1, Math.round(duration / 60)) : undefined,
    duration,
    width,
    height,
    resolution,
    sources,
    notes,
  };
}

export function applyDetection<
  T extends {
    title: string;
    kind: string;
    genre: string;
    synopsis: string;
    year: number;
    minutes: number;
    rating: string;
    language: string;
    vjId: string;
  },
>(movie: T, result: MovieDetection): T {
  return {
    ...movie,
    title: result.title || movie.title,
    kind: result.kind || movie.kind,
    genre: result.genre || movie.genre,
    synopsis: result.synopsis || movie.synopsis,
    year: result.year || movie.year,
    minutes: result.minutes || movie.minutes,
    rating: result.rating || movie.rating,
    language: result.language || movie.language,
    vjId: result.vjId || movie.vjId,
  };
}

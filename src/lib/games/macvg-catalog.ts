import type { Game } from "./games";
import { canEmbedGame } from "./game-embed";
import { slugifyCatalogValue } from "./catalog-shared";

export type MacVGEntry = {
  id: number;
  name: string;
  category: string;
  link: string;
  thumb?: string;
  about?: string;
  controls?: string[];
  build?: string;
  genre?: string;
};

const categories: Record<string, string> = {
  action: "Action", strategy: "Puzzle", casual: "Arcade", driving: "Racing",
};

function clean(value: string | undefined) {
  return (value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export function normalizeMacVGEntry(entry: MacVGEntry): Game | null {
  const title = clean(entry.name);
  const slug = slugifyCatalogValue(title);
  const embedUrl = entry.link?.trim();
  if (!title || !slug || !canEmbedGame({ provider: "MacVG", embedUrl: embedUrl ?? null })) return null;
  let thumbnail: string | null = null;
  if (entry.thumb) {
    try {
      const url = new URL(entry.thumb, embedUrl);
      if (url.protocol === "https:" && url.hostname === "macvg-games.github.io" && !url.username && !url.password) thumbnail = url.href;
    } catch { /* Missing artwork uses the existing card fallback. */ }
  }
  return {
    slug, title, category: categories[entry.category] ?? "Arcade", thumbnail,
    provider: "MacVG", embedUrl: embedUrl!,
    description: clean(entry.about),
    instructions: (entry.controls ?? []).map(clean).filter(Boolean).join("; ") || "Use the controls shown inside the game.",
    devices: "Desktop browser; phone and touch support are not verified. Some games require a keyboard and mouse.",
    orientation: "Landscape",
    tags: [clean(entry.genre), clean(entry.build), "MacVG"].filter(Boolean),
  };
}
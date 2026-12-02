import { freshflixHead } from "@/lib/freshflix/page-meta";
import type { ReactNode } from "react";
import { LEGAL_UPDATED } from "@/lib/freshflix/legal";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 pb-20 pt-28 text-foreground sm:px-10">
      <h1 className="font-display text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: {LEGAL_UPDATED}</p>
      <div className="mt-8 space-y-4 text-sm leading-relaxed text-muted-foreground [&_a]:text-primary [&_a]:underline [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc">
        {children}
      </div>
    </article>
  );
}

export function legalHead(path: string, title: string, description: string) {
  const full = `${title} — FRESHFLIX`;
  return freshflixHead({ path, title: full, description });
}

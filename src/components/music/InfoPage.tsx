import type { ReactNode } from 'react';

export function InfoPage({ eyebrow, title, introduction, children }: {
  eyebrow: string;
  title: string;
  introduction: string;
  children: ReactNode;
}) {
  return <article className="info-page">
    <header className="info-hero">
      <p className="section-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{introduction}</p>
    </header>
    <div className="info-content">{children}</div>
  </article>;
}

export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2>{title}</h2>{children}</section>;
}

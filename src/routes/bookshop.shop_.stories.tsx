import { bookshopHead } from '@/lib/bookshop/seo';
import { BookCatalog } from "../components/bookshop/book-catalog";
import { bookPageQuery, catalogueSearch } from "../lib/bookshop/imported-catalogue";
import type { CSSProperties } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { readerCovers, readerEnquiry } from "../lib/bookshop/reader-covers";
import capturedCSS from "../styles/bookshop/pages/shop.stories.css?raw";

export const Route = createFileRoute("/bookshop/shop_/stories")({
  // Public JSON shards are loaded directly by the browser, including first visits.
  ssr: false,
  validateSearch: catalogueSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => { void context.queryClient.prefetchQuery(bookPageQuery("stories", deps)); },
  errorComponent: () => <main><h1>Unable to load the shop</h1><p>Please refresh to try again.</p></main>,
  notFoundComponent: () => <main><h1>Shop not found</h1><Link to="/bookshop/shop">Browse all books</Link></main>,
  head: () => bookshopHead({ path: "/bookshop/shop/stories", title: "Stories and novels | Fresh Teacher’s Bookshop, Kampala" }),
  staticData: { sitemap: true, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main"><ImportedSectionStoriesAndNovels />
        <div className="in mx-auto max-w-[1320px] px-(--in)">
        <section id="fresh-readers" className="py-[40px]" aria-labelledby="reader-heading">
          <h2 id="reader-heading">Fresh Readers</h2>
          <p>Explore all 25 book covers. Ask us to confirm the price and availability of your chosen edition.</p>
          <div data-testid="reader-gallery" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: "24px" }}>
            {readerCovers.map(book => <article key={book.slug} id={`reader-${book.slug}`} style={{ minWidth: 0, scrollMarginTop: "180px" }}>
              <Link to="/bookshop/readers/$readerId" params={{ readerId: book.slug }} title={book.title} aria-label={`View ${book.title}`}>
                <img src={book.url} alt={`${book.title} book cover`} width={book.width} height={book.height} loading="lazy" style={{ width: "100%", height: "auto", aspectRatio: "8 / 11", objectFit: "contain", background: "var(--n)", borderRadius: "8px" }} />
              </Link>
              <h3 style={{ fontSize: "18px", margin: "12px 0 8px" }}>{book.title}</h3>
              <a href={readerEnquiry(book.title)} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>Ask about this book →</a>
            </article>)}
          </div>
        </section>
          <BookCatalog department="stories" search={search} onSearch={(next, inPlace) => void navigate({ to: ".", search: next, replace: inPlace, resetScroll: false })} />
          <div style={{ height: "clamp(48px, 7vw, 96px)" }} />
        </div>
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}


function ImportedSectionStoriesAndNovels() {
  return (
    <section className="lh bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-(--c) overflow-clip py-[clamp(28px,4.4vw,60px)] relative" style={{ "--c": "#FFB8D2", "--t": "#0B1F4B" } as CSSProperties}>
      <div className="in mx-auto max-w-[1320px] px-(--in)">
        <h1 className="text-[clamp(34px,5.4vw,60px)]">Stories and novels</h1>
        <p className="text-[18px]">Readers, novels and plays in many languages</p>
      </div>
      <i className="items-end gap-[7px]" aria-hidden="true">
        <u className="bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-current h-(--h) w-[30px]" style={{ "--h": "60px", "--o": "0.9", "--d": "0ms" } as CSSProperties} />
        <u className="bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-current h-(--h) w-[30px]" style={{ "--h": "96px", "--o": "0.5", "--d": "60ms" } as CSSProperties} />
        <u className="bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-current h-(--h) w-[30px]" style={{ "--h": "78px", "--o": "0.75", "--d": "120ms" } as CSSProperties} />
        <u className="bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-current h-(--h) w-[30px]" style={{ "--h": "128px", "--o": "0.35", "--d": "180ms" } as CSSProperties} />
        <u className="bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-current h-(--h) w-[30px]" style={{ "--h": "88px", "--o": "0.9", "--d": "240ms" } as CSSProperties} />
        <u className="bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-current h-(--h) w-[30px]" style={{ "--h": "112px", "--o": "0.5", "--d": "300ms" } as CSSProperties} />
        <u className="bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-current h-(--h) w-[30px]" style={{ "--h": "70px", "--o": "0.75", "--d": "360ms" } as CSSProperties} />
      </i>
    </section>
  );
}

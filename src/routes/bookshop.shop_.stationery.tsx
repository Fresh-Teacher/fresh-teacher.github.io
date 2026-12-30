import { bookshopHead } from '@/lib/bookshop/seo';
import { BookCatalog } from "../components/bookshop/book-catalog";
import { bookPageQuery, catalogueSearch } from "../lib/bookshop/imported-catalogue";
import type { CSSProperties } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/shop.stationery.css?raw";

export const Route = createFileRoute("/bookshop/shop_/stationery")({
  // Public JSON shards are loaded directly by the browser, including first visits.
  ssr: false,
  validateSearch: catalogueSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => { void context.queryClient.prefetchQuery(bookPageQuery("stationery", deps)); },
  errorComponent: () => <main><h1>Unable to load the shop</h1><p>Please refresh to try again.</p></main>,
  notFoundComponent: () => <main><h1>Shop not found</h1><Link to="/bookshop/shop">Browse all books</Link></main>,
  head: () => bookshopHead({ path: "/bookshop/shop/stationery", title: "Stationery and more | Fresh Teacher’s Bookshop, Kampala" }),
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
      <main id="main"><ImportedSectionStationeryAndMore />
        <div className="in mx-auto max-w-[1320px] px-(--in)">
          <BookCatalog department="stationery" search={search} onSearch={(next, inPlace) => void navigate({ to: ".", search: next, replace: inPlace, resetScroll: false })} />
          <div style={{ height: "clamp(48px, 7vw, 96px)" }} />
        </div>
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}


function ImportedSectionStationeryAndMore() {
  return (
    <section className="lh bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-(--c) overflow-clip py-[clamp(28px,4.4vw,60px)] relative" style={{ "--c": "#FF7A3D", "--t": "#0B1F4B" } as CSSProperties}>
      <div className="in mx-auto max-w-[1320px] px-(--in)">
        <h1 className="text-[clamp(34px,5.4vw,60px)]">Stationery and more</h1>
        <p className="text-[18px]">Pens, paper, art, games and office supplies</p>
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

import { bookshopHead } from '@/lib/bookshop/seo';
import { sellers } from "../lib/bookshop/sellers";
import { createFileRoute } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/about.css?raw";

export const Route = createFileRoute("/bookshop/about")({
  head: () => bookshopHead({ path: "/bookshop/about", title: "About Fresh Teacher’s Bookshop, Kampala" }),
  staticData: { sitemap: true, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {

  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main">
        <section style={{ background: "var(--y)", paddingBlock: "clamp(40px, 7vw, 110px)" }}>
          <div className="in mx-auto max-w-[1320px]">
            <h1 style={{ maxWidth: "16ch", fontSize: "clamp(38px, 6.6vw, 80px)" }}>Many bookshops, one place to look.</h1>
            <p style={{ fontSize: "clamp(18px, 1.8vw, 22px)", maxWidth: "52ch", margin: "22px 0px 0px" }}>Fresh Teacher’s Bookshop lists books and supplies from independent bookshops in Uganda. We don’t own the stock. You compare offers here, then buy directly from the seller.</p>
          </div>
        </section>
        <section className="in sec mx-auto max-w-[1320px]" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))", gap: "34px" }}>
          <div>
            <b style={{ fontSize: "clamp(52px, 7vw, 92px)", fontWeight: "800", lineHeight: "1", letterSpacing: "-0.04em", color: "var(--v)" }}>29,450</b>
            <p style={{ fontSize: "19px", margin: "8px 0px 0px" }}>items listed</p>
          </div>
          <div>
            <b style={{ fontSize: "clamp(52px, 7vw, 92px)", fontWeight: "800", lineHeight: "1", letterSpacing: "-0.04em", color: "var(--v)" }}>{sellers.length}</b>
            <p style={{ fontSize: "19px", margin: "8px 0px 0px" }}>independent sellers</p>
          </div>
          <div>
            <b style={{ fontSize: "clamp(52px, 7vw, 92px)", fontWeight: "800", lineHeight: "1", letterSpacing: "-0.04em", color: "var(--v)" }}>1 tap</b>
            <p style={{ fontSize: "19px", margin: "8px 0px 0px" }}>to contact a seller</p>
          </div>
        </section>
        <section className="in mx-auto max-w-[1320px]" style={{ paddingBottom: "clamp(48px, 7vw, 96px)" }}>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <a className="btn" href="/bookshop/shop">Browse all items</a>
          </div>
        </section>
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}

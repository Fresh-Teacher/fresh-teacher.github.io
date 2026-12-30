import { bookshopHead } from '@/lib/bookshop/seo';
import type { CSSProperties } from "react";
import { createFileRoute } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/shipping-returns.css?raw";

export const Route = createFileRoute("/bookshop/shipping-returns")({
  head: () => bookshopHead({ path: "/bookshop/shipping-returns", title: "Shipping & Returns | Fresh Teacher’s Bookshop, Kampala" }),
  staticData: { sitemap: true, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {

  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main">
        <ImportedSectionShippingReturns />
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}

function ImportedSectionShippingReturns() {
  return (
    <section className="in doc mx-auto max-w-[760px]" style={{ paddingBlock: "clamp(28px, 5vw, 64px) clamp(48px, 7vw, 96px)" } as CSSProperties}>
      <h1 className="text-[clamp(34px,5.4vw,60px)]">Shipping &amp; Returns</h1>
      <p>Fresh Teacher’s Bookshop lists items from independent bookshops. The seller named on the item delivers it and handles any return or refund.</p>
      <h2>Delivery</h2>
      <p>Each seller sets its own delivery areas, cost and timing. Ask the seller for the full cost before you pay.</p>
      <h2>Returns and refunds</h2>
      <p>Ask for the seller’s return policy before you buy, and keep your receipt. If an item is wrong or damaged, contact the seller straight away and send a photo.</p>
      <p>Nothing here takes away the rights the law gives you.</p>
      <h2>Contact a seller</h2>
      <p>Phone numbers and addresses are on the <a href="/bookshop/sellers">sellers page</a>. If a listing looks wrong, tell us at freshteacheruganda256@gmail.com.</p>
    </section>
  );
}

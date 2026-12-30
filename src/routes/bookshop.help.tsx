import { bookshopHead } from '@/lib/bookshop/seo';
import type { CSSProperties } from "react";
import { createFileRoute } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/help.css?raw";

export const Route = createFileRoute("/bookshop/help")({
  head: () => bookshopHead({ path: "/bookshop/help", title: "Help and delivery | Fresh Teacher’s Bookshop, Kampala" }),
  staticData: { sitemap: true, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {

  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main">
        <ImportedSectionWeAreWithYou />
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}

function ImportedSectionWeAreWithYou() {
  return (
    <section className="in mx-auto max-w-[1320px]" style={{ paddingBlock: "clamp(28px, 5vw, 64px) clamp(48px, 7vw, 96px)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))", gap: "clamp(28px, 5vw, 80px)" } as CSSProperties}>
      <div>
        <h1 className="text-[clamp(34px,5.4vw,60px)]">We are with you all the way.</h1>
        <p style={{ fontSize: "19px", maxWidth: "38ch" }}>Stuck finding a title or a seller? Message us and a person answers.</p>
        <p>
          <a className="btn wa" href="https://wa.me/256750687790">WhatsApp 0750 687 790</a>
        </p>
        <p>
          <a className="btn l" href="tel:+256786812837">Call 0786 812 837</a>
        </p>
        <p>Every seller’s address and phone number is on the <a href="/bookshop/sellers">sellers page</a>.</p>
        <p>
          <a href="/bookshop/shipping-returns">Full shipping and returns policy</a>
        </p>
      </div>
      <div>
        <details>
          <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">How do I order?</summary>
          <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">Open an item and look for “Sold by”. WhatsApp or call that seller, agree the price and delivery, then pay the seller directly.</p>
        </details>
        <details>
          <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">What if I cannot find an item?</summary>
          <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">Send the name on WhatsApp 0750 687 790 and we will help you find a seller who has it.</p>
        </details>
        <details>
          <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">Why do some books show a drawn jacket?</summary>
          <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">The seller has not given a photo for that item. Ask the seller to send you one.</p>
        </details>
        <details>
          <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">Do you have revision guides and past papers?</summary>
          <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">Yes, several sellers list them for PLE, UCE and UACE. Search by level and subject.</p>
        </details>
        <details>
          <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">Do you supply schools and offices?</summary>
          <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">Many sellers do. Send your list to one or more of them for a quotation.</p>
        </details>
      </div>
    </section>
  );
}

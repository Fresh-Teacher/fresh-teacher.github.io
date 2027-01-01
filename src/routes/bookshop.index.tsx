import { BookshopClassShelves } from '@/components/bookshop/class-shelves';
import { bookshopHead } from '@/lib/bookshop/seo';
import type { CSSProperties } from "react";
import { useState } from "react";
import { useEffect } from "react";
import { useRef } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/index.css?raw";
import flightCSS from "../styles/bookshop/imported-flight.css?raw";
import { readerCovers } from "../lib/bookshop/reader-covers";
import { textbookAtlas } from "../lib/bookshop/textbook-covers";
import { canRunBookFlight } from "../lib/bookshop/book-flight";
import catalogueManifest from "../../public/bookshop/catalogue-data/manifest.json";

export const Route = createFileRoute("/bookshop/")({
  head: () => bookshopHead({ path: "/bookshop", title: "Fresh Teacher’s Bookshop, Kampala | School books, novels and stationery online" }),
  staticData: { sitemap: true, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {

  const coversRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const band = coversRef.current;
    const topRow = band?.querySelector<HTMLElement>("#d0");
    const bottomRow = band?.querySelector<HTMLElement>("#d1");
    if (!band || !topRow || !bottomRow) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      if (reducedMotion.matches) {
        topRow.style.transform = "none";
        bottomRow.style.transform = "none";
        return;
      }
      const rect = band.getBoundingClientRect();
      const distance = window.innerHeight - rect.top;
      // Original site's opposing, scroll-linked cover movement.
      if (distance > -200 && rect.bottom > -200) {
        topRow.style.transform = `translateX(${-distance * 0.55}px)`;
        bottomRow.style.transform = `translateX(${distance * 0.55}px)`;
      }
    };
    const onScroll = () => {
      if (!reducedMotion.matches && !frame) frame = window.requestAnimationFrame(update);
    };
    // Transformed rows can keep native lazy loading from seeing incoming covers.
    // Load both rows as the band approaches, not on the initial page view.
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      band.querySelectorAll<HTMLImageElement>("img").forEach(image => { image.loading = "eager"; });
      observer.disconnect();
    }, { rootMargin: "600px" });
    observer.observe(band);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", update);
    reducedMotion.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", update);
      reducedMotion.removeEventListener("change", update);
    };
  }, []);
  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main">
        <BookshopClassShelves />
        <BookshopTextbookAnimation />
        <ImportedSectionWalkTheShelves />
        <div ref={coversRef} data-testid="book-cover-band" className="dr bg-(--r) gap-[18px] overflow-clip py-[34px]" aria-label="Fresh Readers book covers">
          <div className="gap-[18px] w-max will-change-transform" id="d0">
            {readerCovers.map(book => <ReaderCoverLink key={book.slug} book={book} />)}
          </div>
          <div className="gap-[18px] ml-[-1000px] w-max will-change-transform" id="d1">
            {[...readerCovers].reverse().map(book => <ReaderCoverLink key={book.slug} book={book} />)}
          </div>
        </div>
        <ImportedSectionFromNewTaxiPark />
        <section className="sec in mx-auto max-w-[1320px]">
          <div className="hd2 items-end flex-wrap gap-y-[10px] gap-x-[24px] justify-between">
            <h2>Before you ask</h2>
            <a className="font-semibold min-h-[44px]" href="/bookshop/help">All help</a>
          </div>
          <details>
            <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">Do you deliver?</summary>
            <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">Each bookshop arranges its own delivery. Ask the seller about the cost and time before you pay.</p>
          </details>
          <details>
            <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">What if I cannot find an item?</summary>
            <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">Send us the name on WhatsApp 0750 687 790 and we will help you find a seller who has it.</p>
          </details>
          <details>
            <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">Do you have revision guides and past papers?</summary>
            <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">Yes, several sellers list them for PLE, UCE and UACE. Search by level and subject.</p>
          </details>
          <details>
            <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">Do you sell novels and African literature?</summary>
            <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">Yes, by African and international authors, along with readers in many Ugandan languages.</p>
          </details>
          <details>
            <summary className="cursor-pointer font-semibold gap-[16px] justify-between list-none py-[18px] px-0">Can I collect from the seller?</summary>
            <p className="mt-0 mr-0 mb-[20px] ml-0 max-w-[68ch]">Often, yes. The seller’s address is on each item. Call first to confirm the book is there.</p>
          </details>
        </section>
      </main>
      <div className="sr overflow-hidden w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}

function ReaderCoverLink({ book }: { book: (typeof readerCovers)[number] }) {
  return <Link className="reader-cover-link" to="/bookshop/readers/$readerId" params={{ readerId: book.slug }} title={book.title} aria-label={`View ${book.title}`} preload={false}>
    <img src={book.url} alt={`${book.title} book cover`} loading="lazy" width="160" height="220" style={{ objectFit: "contain" }} />
    <span className="reader-cover-title">{book.title}</span>
  </Link>;
}

function BookshopTextbookAnimation() {
  const navigate = useNavigate();
  const [active, setActive] = useState(false);
  const flightRef = useRef<HTMLElement | null>(null);
  const controller = useRef<{ start(): void; setPaused(value: boolean): void; dispose(): void } | null>(null);
  useEffect(() => {
    const section = flightRef.current;
    if (!section) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
    const allowed = canRunBookFlight({ reducedMotion: motion.matches, saveData: device.connection?.saveData ?? false, effectiveType: device.connection?.effectiveType ?? "", deviceMemory: device.deviceMemory ?? null });
    if (!allowed) return;
    let cancelled = false;
    const disable = () => {
      cancelled = true;
      controller.current?.dispose(); controller.current = null;
      setActive(false);
    };
    motion.addEventListener("change", disable);
    const lost = () => { if (!cancelled) disable(); };
    const canvas = section.querySelector("canvas");
    canvas?.addEventListener("webglcontextlost", lost);
    void (async () => {
      try {
        const flightPath = "/bookshop/animations/winners-flight.js";
        const wallPath = "/bookshop/animations/winners-wall.js";
        const [renderer, wall] = await Promise.all([import(/* @vite-ignore */ flightPath), import(/* @vite-ignore */ wallPath)]);
        if (cancelled) return;
        const scene = await renderer.flight(section, wall.default, textbookAtlas.url, (bookId: string) => {
          void navigate({ to: "/bookshop/product-page/$bookId", params: { bookId } });
        });
        if (cancelled) { scene.dispose(); return; }
        controller.current = scene;
        // The renderer tracks this section's position, not the top of the page.
        setActive(true);
      } catch { /* Texture or WebGL unavailable: keep the compact static caption. */ }
    })();
    return () => {
      cancelled = true;
      motion.removeEventListener("change", disable);
      canvas?.removeEventListener("webglcontextlost", lost);
      controller.current?.dispose(); controller.current = null;
    };
  }, [navigate]);
  useEffect(() => { if (active) controller.current?.start(); }, [active]);
  return (
    <>
      <style>{flightCSS}</style>
      <section ref={flightRef} id="fl3" data-testid="textbook-animation" className={active ? "fl3 go3" : "fl3"} aria-label="The shop in one book">
        <div className="flight-fallback sec in mx-auto max-w-[1320px] text-center">
          <h2>Fresh Textbooks</h2>
          <p>Scroll to see Fresh Magic 🪄✨️</p>
        </div>
        <div className="fp">
          <div className="fc fc1" id="fc1"><div className="in mx-auto max-w-[1320px] text-center">
            <h2>Fresh Textbooks</h2>
            <p>Scroll to see Fresh Magic 🪄✨️</p>
          </div></div>
          <canvas aria-hidden="true" />
          <div className="fc fc2"><h2>and the whole shop flies out</h2></div>
          <div className="fc fc3" aria-hidden="true" />
          <span className="ft" hidden />
        </div>
      </section>
    </>
  );
}

function ImportedSectionWalkTheShelves() {
  return (
    <section className="sec in mx-auto max-w-[1320px]">
      <div className="hd2 items-end flex-wrap gap-y-[10px] gap-x-[24px] justify-between">
        <h2>Walk the shelves</h2>
      </div>
      <div className="dg gap-[clamp(10px,1.3vw,18px)] grid-cols-12">
        <Link className="flex-col overflow-hidden" style={{ "--c": "#FFC629", "--t": "#0B1F4B" } as CSSProperties} to="/bookshop/shop/nursery" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">Nursery</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">Baby, Middle and Top Class. {catalogueManifest.collections["department/nursery"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
        <Link className="flex-col overflow-hidden" style={{ "--c": "#5148E0", "--t": "#fff" } as CSSProperties} to="/bookshop/shop/primary" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">Primary</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">P1 to P7 and PLE revision. {catalogueManifest.collections["department/primary"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
        <Link className="flex-col overflow-hidden" style={{ "--c": "#E3173E", "--t": "#fff" } as CSSProperties} to="/bookshop/shop/secondary" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">O' Level</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">S1 to S4 and UCE. {catalogueManifest.collections["department/secondary"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
        <Link className="flex-col overflow-hidden" style={{ "--c": "#0B1F4B", "--t": "#fff" } as CSSProperties} to="/bookshop/shop/alevel" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">A' Level</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">S5, S6 and UACE. {catalogueManifest.collections["department/alevel"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
        <Link className="flex-col overflow-hidden" style={{ "--c": "#087A5B", "--t": "#fff" } as CSSProperties} to="/bookshop/shop/university" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">University and law</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">Medicine, nursing, law and more. {catalogueManifest.collections["department/university"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
        <Link className="flex-col overflow-hidden" style={{ "--c": "#FFB8D2", "--t": "#0B1F4B" } as CSSProperties} to="/bookshop/shop/stories" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">Stories and novels</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">Readers, novels and plays in many languages. {catalogueManifest.collections["department/stories"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
        <Link className="flex-col overflow-hidden" style={{ "--c": "#0E7FA8", "--t": "#fff" } as CSSProperties} to="/bookshop/shop/reference" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">Dictionaries and atlases</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">Dictionaries, atlases, maps and globes. {catalogueManifest.collections["department/reference"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
        <Link className="flex-col overflow-hidden" style={{ "--c": "#FF7A3D", "--t": "#0B1F4B" } as CSSProperties} to="/bookshop/shop/stationery" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">Stationery and more</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">Pens, paper, art, games and office supplies. {catalogueManifest.collections["department/stationery"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
        <Link className="flex-col overflow-hidden" style={{ "--c": "#7A2E8E", "--t": "#fff" } as CSSProperties} to="/bookshop/shop/faith" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">Bibles and faith</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">Bibles, Quran and hymn books. {catalogueManifest.collections["department/faith"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
        <Link className="flex-col overflow-hidden" style={{ "--c": "#DCD8FF", "--t": "#0B1F4B" } as CSSProperties} to="/bookshop/shop/more" search={{ page: 1 }}>
          <b className="font-extrabold tracking-[-0.02em] leading-[1.1] max-w-[12ch] relative z-1">More finds</b>
          <span className="mt-auto z-1 [@media(max-width:760px)]:pr-[20px]">Everything else on the shelves. {catalogueManifest.collections["department/more"].toLocaleString("en-UG")} items</span>
          <i className="items-end gap-[5px]" aria-hidden="true">
            <u />
          </i>
        </Link>
      </div>
    </section>
  );
}

function ImportedSectionFromNewTaxiPark() {
  return (
    <section className="mp sec bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-(--n)">
      <div className="in items-center gap-[clamp(20px,5vw,70px)] mx-auto max-w-[1320px]">
        <div>
          <h2>From the seller to your doorstep.</h2>
          <p style={{ maxWidth: "42ch" }}>Further away? Ask the seller for a delivery quote before you pay.</p>
          <a className="btn w" href="/bookshop/sellers">Find a seller</a>
        </div>
        <svg className="h-auto overflow-visible w-full" viewBox="0 0 660 480" role="img" aria-label="Routes from Kampala to Mbale, Gulu, Masaka and Fortportal">
          <g>
            <path className="rt fill-none" d="M253.30370370370363,97.52380952380953 Q367.847619047619 43.7316402116402 448.02962962962965,166.24761904761905" />
            <circle r="8" fill="#FFB8D2">
              <animateMotion {...({ dur: "3.4s", repeatCount: "indefinite", path: "M253.30370370370363,97.52380952380953 Q367.847619047619 43.7316402116402 448.02962962962965,166.24761904761905" } as any)} />
            </circle>
            <circle cx="448.02962962962965" cy="166.24761904761905" r="9" fill="#fff" />
            <text className="fill-white" x="462.02962962962965" y="172.24761904761905">Mbale</text>
          </g>
          <g>
            <path className="rt fill-none" d="M253.30370370370363,97.52380952380953 Q482.0603174603175 119.63703703703695 561.0074074074075,397.1428571428571" />
            <circle r="8" fill="#FFB8D2">
              <animateMotion {...({ dur: "4s", repeatCount: "indefinite", path: "M253.30370370370363,97.52380952380953 Q482.0603174603175 119.63703703703695 561.0074074074075,397.1428571428571" } as any)} />
            </circle>
            <circle cx="561.0074074074075" cy="397.1428571428571" r="9" fill="#fff" />
            <text className="fill-white" x="451.0074074074075" y="433.1428571428571">Gulu</text>
          </g>
          <g>
            <path className="rt fill-none" d="M253.30370370370363,97.52380952380953 Q219.5322751322751 85.20761904761906 137.5703703703703,193.90476190476193" />
            <circle r="8" fill="#FFB8D2">
              <animateMotion {...({ dur: "4.6s", repeatCount: "indefinite", path: "M253.30370370370363,97.52380952380953 Q219.5322751322751 85.20761904761906 137.5703703703703,193.90476190476193" } as any)} />
            </circle>
            <circle cx="137.5703703703703" cy="193.90476190476193" r="9" fill="#fff" />
            <text className="fill-white" x="61.57037037037031" y="199.90476190476193">Masaka</text>
          </g>
          <g>
            <path className="rt fill-none" d="M253.30370370370363,97.52380952380953 Q218.4391534391534 103.917671957672 105.4222222222222,253.82857142857145" />
            <circle r="8" fill="#FFB8D2">
              <animateMotion {...({ dur: "5.199999999999999s", repeatCount: "indefinite", path: "M253.30370370370363,97.52380952380953 Q218.4391534391534 103.917671957672 105.4222222222222,253.82857142857145" } as any)} />
            </circle>
            <circle cx="105.4222222222222" cy="253.82857142857145" r="9" fill="#fff" />
            <text className="fill-white" x="57.4222222222222" y="287.8285714285714">Fortportal</text>
          </g>
          <circle cx="253.30370370370363" cy="97.52380952380953" r="17" fill="#E3173E" stroke="#fff" strokeWidth="5" />
          <text className="fill-white" style={{ fontSize: "28px" }} x="209.30370370370363" y="67.52380952380953">Kampala</text>
        </svg>
      </div>
    </section>
  );
}

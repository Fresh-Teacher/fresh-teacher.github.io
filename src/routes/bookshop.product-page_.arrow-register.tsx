import { bookshopHead } from '@/lib/bookshop/seo';
import type { CSSProperties } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/product-page.arrow-register.css?raw";

export const Route = createFileRoute("/bookshop/product-page_/arrow-register")({
  beforeLoad: () => {
    throw redirect({ to: "/bookshop/product-page/$bookId", params: { bookId: "winners-arrow-register" }, statusCode: 301 });
  },
  head: () => bookshopHead({ path: "/bookshop/product-page/arrow-register", title: "Arrow Register | Fresh Teacher’s Bookshop, Kampala" }),
  staticData: { sitemap: false, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {

  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main">
        <ImportedArticleArrowRegister />
        <div className="stk [@media(max-width:860px)]:items-center [@media(max-width:860px)]:bg-none [@media(max-width:860px)]:[background-position:0%_0%] [@media(max-width:860px)]:[background-size:auto_auto] [@media(max-width:860px)]:[background-repeat:repeat] [@media(max-width:860px)]:[background-origin:padding-box] [@media(max-width:860px)]:[background-clip:border-box] [@media(max-width:860px)]:[background-attachment:scroll] [@media(max-width:860px)]:bg-white [@media(max-width:860px)]:[box-shadow:rgba(11,31,75,0.35)_0px_-10px_30px_-12px] [@media(max-width:860px)]:gap-[14px] [@media(max-width:860px)]:top-auto [@media(max-width:860px)]:right-0 [@media(max-width:860px)]:bottom-0 [@media(max-width:860px)]:left-0 [@media(max-width:860px)]:justify-between [@media(max-width:860px)]:pt-[10px] [@media(max-width:860px)]:pr-[16px] [@media(max-width:860px)]:pb-[calc(10px_+_env(safe-area-inset-bottom))] [@media(max-width:860px)]:pl-[16px] [@media(max-width:860px)]:fixed [@media(max-width:860px)]:invisible [@media(max-width:860px)]:z-24" id="stk">
          <b className="[@media(max-width:860px)]:text-[21px]" data-p="4000">UGX 4,000</b>
          <button className="btn r" type="button">Add to bag</button>
        </div>
        <ImportedSectionBesideItOnThe />
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}

function ImportedArticleArrowRegister() {
  return (
    <article className="pp min-h-[min(74vh,720px)]">
      <div className="stg bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-(--c) place-items-center relative [perspective:1400px]" style={{ "--c": "color-mix(in srgb,#FF7A3D 34%,#fff)" } as CSSProperties} id="stg">
        <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-transparent justify-center overflow-visible [view-transition-name:jacket]">
          <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/16dd70ad6950adc9.avif" srcSet="/bookshop/site-assets/16dd70ad6950adc9.avif 1x, /bookshop/site-assets/3ec65f7d19048f33.avif 2x" alt="Arrow Register" fetchPriority="high" decoding="async" />
        </span>
      </div>
      <div className="inf self-center max-w-[680px]">
        <p className="crumb text-[15px]"><a href="/bookshop">Home</a> / <a href="/bookshop/shop/stationery">Stationery and more</a></p>
        <h1 className="text-[clamp(28px,3.6vw,46px)]">Arrow Register</h1>
        <span className="pr text-[clamp(30px,3.4vw,42px)] font-extrabold mt-[18px] mr-0 mb-[6px] ml-0 whitespace-nowrap" id="pr" data-p="4000">UGX 4,000</span>
        <p>Hard cover Arrow register by Ken Products. Choose 2, 3 or 4 quire.</p>
        <label className="op font-semibold mt-[14px]" id="bb-customSelect-mvK1x-label">Size<select className="bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white mt-[6px] min-h-[50px] py-0 px-[14px] w-[min(320px,100%)]" defaultValue="2 Quire"><option value="2 Quire">2 Quire</option><option value="3 Quire">3 Quire</option><option value="4 Quire">4 Quire</option></select></label>
        <div className="buy flex-wrap gap-[12px] my-[22px] mx-0">
          <div className="n items-center">
            <button className="h-[52px] w-[50px]" type="button" aria-label="One less">−</button>
            <input className="bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-transparent text-center w-[44px] [appearance:textfield] [@media(max-width:860px)]:h-[52px]" id="qty" type="number" inputMode="numeric" min="1" max="999" defaultValue="1" aria-label="How many" />
            <button className="h-[52px] w-[50px]" type="button" aria-label="One more">+</button>
          </div>
          <button className="btn r" id="ab" type="button">Add to bag</button>
          <a className="btn wa" href="https://wa.me/256750687790?text=Hello%20Fresh%20Teacher%E2%80%99s%20Bookshop%2C%20I%20am%20looking%20at%20Arrow%20Register%20(UGX%204%2C000).%20https%3A%2F%2Fwww.winnersbookshop.com%2Fproduct-page%2Farrow-register">Ask about it</a>
        </div>
        <p>Delivery UGX 5,000, free from UGX 250,000. Or collect from Golden Years House, Shop 692, Ground Floor, Kanyanya, Kitara.</p>
        <dl className="gap-y-[9px] gap-x-[26px] grid-cols-[max-content_1fr] mt-[26px] mr-0 mb-0 ml-0 pt-[18px]">
          <dt>Publisher or brand</dt>
          <dd className="font-semibold m-0">Ken Products</dd>
          <dt>Shelf</dt>
          <dd className="font-semibold m-0">Stationery and more</dd>
        </dl>
      </div>
    </article>
  );
}

function ImportedSectionBesideItOnThe() {
  return (
    <section className="in sec mx-auto max-w-[1320px] py-[clamp(48px,7vw,96px)] px-(--in)" style={{ overflow: "clip" }}>
      <div className="hd2 items-end flex-wrap gap-y-[10px] gap-x-[24px] justify-between" style={{ marginBottom: "0px" }}>
        <h2>Beside it on the shelf</h2>
        <a className="font-semibold min-h-[44px]" href="/bookshop/shop/stationery">See them all</a>
      </div>
      <div className="rail gap-[26px] grid-flow-col mx-[calc(var(--in)*-1)] overflow-x-auto pt-[18px] pr-(--in) pb-[24px] pl-(--in) [grid-auto-columns:minmax(168px,210px)] [scroll-snap-type:x_mandatory] [scrollbar-width:thin]" tabIndex={0} aria-label="Similar items">
        <article className="card flex-col" data-s="desk-organizer-a986">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/desk-organizer-a986">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/9932a510aeb67826.avif" srcSet="/bookshop/site-assets/9932a510aeb67826.avif 1x, /bookshop/site-assets/330a27e2bc844ba0.avif 2x" alt="Desk Organizer A986" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Desk Organizer A986</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="35000">UGX 35,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add Desk Organizer A986 to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="kw-trio-paper-punch">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/kw-trio-paper-punch">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/ade658c397e4f4e6.avif" srcSet="/bookshop/site-assets/ade658c397e4f4e6.avif 1x, /bookshop/site-assets/1483658719267363.avif 2x" alt="KW-triO Paper Punch" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">KW-triO Paper Punch</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="58000">UGX 58,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add KW-triO Paper Punch to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="casio-fx-991es-plus">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/casio-fx-991es-plus">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/acdbd64c8ec2e7a0.avif" srcSet="/bookshop/site-assets/acdbd64c8ec2e7a0.avif 1x, /bookshop/site-assets/b6ec7c408b6919b0.avif 2x" alt="Casio FX-991ES Plus" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Casio FX-991ES Plus</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="90000">UGX 90,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add Casio FX-991ES Plus to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="picfare-ruled-paper-ream">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/picfare-ruled-paper-ream">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/701b42d8f6e87bba.avif" srcSet="/bookshop/site-assets/701b42d8f6e87bba.avif 1x, /bookshop/site-assets/6eb274bb672d3204.avif 2x" alt="Picfare Ruled Paper (Ream)" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Picfare Ruled Paper (Ream)</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="25000">UGX 25,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add Picfare Ruled Paper (Ream) to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="deli-effortless-punch-0143">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/deli-effortless-punch-0143">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/7021a9049d7a0833.avif" srcSet="/bookshop/site-assets/7021a9049d7a0833.avif 1x, /bookshop/site-assets/faf397d7e29e373d.avif 2x" alt="Deli Effortless Punch 0143" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Deli Effortless Punch 0143</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="35000">UGX 35,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add Deli Effortless Punch 0143 to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="doms-poster-colours-12-shades">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/doms-poster-colours-12-shades">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/8e54dbf64ea66b2a.avif" srcSet="/bookshop/site-assets/8e54dbf64ea66b2a.avif 1x, /bookshop/site-assets/65cbb40f4d7fc7fa.avif 2x" alt="Doms Poster Colours (12 Shades)" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Doms Poster Colours (12 Shades)</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="25000">UGX 25,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add Doms Poster Colours (12 Shades) to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="2025-a4-diaries">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/2025-a4-diaries">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/f4966e17235d09e3.avif" srcSet="/bookshop/site-assets/f4966e17235d09e3.avif 1x, /bookshop/site-assets/ce7f4f04eb79dac1.avif 2x" alt="A4 Diary 2027" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">A4 Diary 2027</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="25000">UGX 25,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add A4 Diary 2027 to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="doms-poster-colors">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/doms-poster-colors">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/1579e61c11cff198.avif" srcSet="/bookshop/site-assets/1579e61c11cff198.avif 1x, /bookshop/site-assets/48ff28831495317a.avif 2x" alt="Doms Poster Colours (6 Shades)" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Doms Poster Colours (6 Shades)</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="15000">UGX 15,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add Doms Poster Colours (6 Shades) to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="2025-pocket-diaries">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/2025-pocket-diaries">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/e93f0842077080cb.avif" srcSet="/bookshop/site-assets/e93f0842077080cb.avif 1x, /bookshop/site-assets/e046b5921ac5a985.avif 2x" alt="Pocket Diary 2027" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Pocket Diary 2027</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="5000">UGX 5,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add Pocket Diary 2027 to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="picfare-school-register">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/picfare-school-register">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/9fa19270c29cc9c7.avif" srcSet="/bookshop/site-assets/9fa19270c29cc9c7.avif 1x, /bookshop/site-assets/4338a538b8c0f19c.avif 2x" alt="Picfare School Register" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Picfare School Register</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="5000">UGX 5,000</span>
            <a className="add min-h-[44px]" href="/bookshop/product-page/picfare-school-register">Choose</a>
          </div>
        </article>
        <article className="card flex-col" data-s="fruit-scented-markers-10-pack">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/fruit-scented-markers-10-pack">
            <span className="cv ph items-center bg-none [background-position:0%_0%] [background-size:auto_auto] [background-repeat:repeat] [background-origin:padding-box] [background-clip:border-box] [background-attachment:scroll] bg-white justify-center overflow-visible">
              <img className="shadow-none max-h-full max-w-full" src="/bookshop/site-assets/57b3a6abbcd7ba3e.avif" srcSet="/bookshop/site-assets/57b3a6abbcd7ba3e.avif 1x, /bookshop/site-assets/05bd212e49f56aac.avif 2x" alt="Fruit Scented Markers (10 Pack)" loading="lazy" decoding="async" />
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Fruit Scented Markers (10 Pack)</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="4000">UGX 4,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add Fruit Scented Markers (10 Pack) to bag">Add</button>
          </div>
        </article>
        <article className="card flex-col" data-s="birthday-card-niece">
          <a className="cl [perspective:900px]" href="/bookshop/product-page/birthday-card-niece">
            <span className="cv jk tag [box-shadow:rgba(0,0,0,0.533)_10px_0px_12px_-9px_inset,rgba(11,31,75,0.5)_0px_14px_22px_-10px] flex-col overflow-hidden pt-[24%] pr-[10%] pb-[10%] pl-[10%] text-left [container-type:inline-size]" style={{ "--k": "#FFC629", "--t": "#0B1F4B", "--a": "#E3173E" } as CSSProperties} role="img" aria-label="Birthday Card (Niece), drawn jacket">
              <span className="jt font-extrabold tracking-[-0.02em] leading-[1.08] wrap-anywhere relative z-1 [hyphens:auto]">Birthday Card (Niece)</span>
              <span className="jb font-medium leading-[1.2] mt-auto relative z-1">Hallmark</span>
            </span>
            <h3 className="line-clamp-3 text-[16px] font-medium overflow-hidden">Birthday Card (Niece)</h3>
          </a>
          <div className="cb items-center flex-wrap gap-[8px] justify-between mt-auto">
            <span className="pr text-[17px] font-extrabold whitespace-nowrap" data-p="20000">UGX 20,000</span>
            <button className="add min-h-[44px]" type="button" aria-label="Add Birthday Card (Niece) to bag">Add</button>
          </div>
        </article>
      </div>
    </section>
  );
}

import { bookshopHead } from '@/lib/bookshop/seo';
import { createFileRoute, Link } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/shop.css?raw";
import { SellerContacts } from "../components/bookshop/marketplace";
import { sellers } from "../lib/bookshop/sellers";
import sellerCounts from "../../public/bookshop/catalogue-data/sellers.json";

const title = "Bookshops and sellers in Uganda | Fresh Teacher’s Bookshop";
export const Route = createFileRoute("/bookshop/sellers")({
  head: () => bookshopHead({ path: "/bookshop/sellers", title: title }),
  staticData: { sitemap: true, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: SellersPage,
});

function SellersPage() {
  const counts: Record<string, number> = sellerCounts;
  return <>
    <style>{capturedCSS}</style>
    <main id="main">
      <section className="mk-top"><div className="in mx-auto max-w-[1320px] px-(--in)">
        <h1 className="text-[clamp(34px,5.4vw,60px)]">Meet the sellers</h1>
        <p className="text-[18px]">{sellers.length} independent bookshops. Contact them directly. The details below come from their own websites.</p>
      </div></section>
      <div className="in mx-auto max-w-[1320px] px-(--in)"><div className="mk-sellers">
        {sellers.map(seller => <article className="mk-card" key={seller.id}>
          <h2 className="text-[22px]">{seller.name}</h2>
          <p>{seller.address ?? "Online shop. No shop address published."}</p>
          <Link to="/bookshop/seller/$sellerId" params={{ sellerId: seller.id }} search={{ page: 1 }}>See all {(counts[seller.id] ?? 0).toLocaleString("en-US")} items</Link>
          <SellerContacts seller={seller} />
        </article>)}
      </div></div>
    </main>
  </>;
}

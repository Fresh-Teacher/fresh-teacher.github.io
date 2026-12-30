import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/shop.css?raw";
import { BuyingTips, SellerContacts } from "../components/bookshop/marketplace";
import { BookCatalog } from "../components/bookshop/book-catalog";
import { bookPageQuery, catalogueSearch } from "../lib/bookshop/imported-catalogue";
import { findSeller } from "../lib/bookshop/sellers";
import { bookshopHead, sellerSchema } from '@/lib/bookshop/seo';

export const Route = createFileRoute("/bookshop/seller/$sellerId")({
  // Public JSON shards are loaded directly by the browser, including first visits.
  ssr: false,
  validateSearch: catalogueSearch.pick({ page: true, sort: true, layout: true }),
  loaderDeps: ({ search }) => ({ page: search.page, sort: search.sort }),
  loader: async ({ context, params, deps }) => {
    const seller = findSeller(params.sellerId);
    if (!seller) throw notFound();
    await context.queryClient.ensureQueryData(bookPageQuery("all", { ...deps, seller: seller.id }));
    return { name: seller.name, schema: sellerSchema(seller) };
  },
  pendingComponent: () => <main aria-busy="true"><p role="status">Loading items…</p></main>,
  errorComponent: () => <main><h1>Unable to load this seller</h1><p>Please refresh to try again.</p></main>,
  notFoundComponent: () => <main><h1>Seller not found</h1><Link to="/bookshop/sellers">See all sellers</Link></main>,
  head: ({ loaderData, params }) => {
    const title = `${loaderData?.name ?? "Seller"} | Fresh Teacher’s Bookshop`;
    const description = `Books, prices and contact details for ${loaderData?.name ?? "this seller"}.`;
    const head = bookshopHead({ path: `/bookshop/seller/${encodeURIComponent(params.sellerId)}`, title, description,
      data: loaderData ? [loaderData.schema] : [] });
    return { ...head, meta: [...head.meta, ...(!loaderData ? [{ name: 'robots', content: 'noindex' }] : [])] };
  },
  staticData: { sitemap: false, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: SellerPage,
});

function SellerPage() {
  const { sellerId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const seller = findSeller(sellerId);
  if (!seller) return null;
  return <>
    <style>{capturedCSS}</style>
    <main id="main">
      <section className="mk-top"><div className="in mx-auto max-w-[1320px] px-(--in)">
        <h1 className="text-[clamp(34px,5.4vw,60px)]">{seller.name}</h1>
        <p className="text-[18px]">{seller.address ?? "Online shop. No shop address published."}</p>
        <div style={{ marginTop: 18 }}><SellerContacts seller={seller} /></div>
      </div></section>
      <div className="in mx-auto max-w-[1320px] px-(--in)">
        <BuyingTips />
        <BookCatalog department="all" seller={sellerId} search={search} onSearch={(next, inPlace) => void navigate({ to: ".", search: { page: next.page, sort: next.sort, layout: next.layout }, replace: inPlace, resetScroll: false })} />
      </div>
    </main>
  </>;
}

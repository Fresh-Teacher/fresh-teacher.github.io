import { ProductDetail } from "../components/bookshop/product-detail";
import { bookshopHead, productSchema } from '@/lib/bookshop/seo';
import { useSuspenseQuery } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { bookDetailQuery, productSearch } from "../lib/bookshop/imported-catalogue";
import { createFileRoute, Link } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/product-page.arrow-register.css?raw";

export const Route = createFileRoute("/bookshop/product-page/$bookId")({
  // Public JSON shards are loaded directly by the browser, including first visits.
  ssr: false,
  pendingComponent: () => <main aria-busy="true"><p role="status">Loading books…</p></main>,
  validateSearch: productSearch,
  loader: async ({ context, params }) => {
    const book = await context.queryClient.ensureQueryData(bookDetailQuery(params.bookId));
    if (!book) throw notFound();
    return { title: book.title, description: book.description.slice(0, 160), thumbnail: book.thumbnail,
      schema: productSchema(book, `/bookshop/product-page/${encodeURIComponent(params.bookId)}`) };
  },
  errorComponent: () => <main><h1>Unable to load this book</h1><p>Please refresh to try again.</p></main>,
  notFoundComponent: () => <main><h1>Book not found</h1><Link to="/bookshop/shop">Browse all books</Link></main>,
  head: ({ loaderData, params }) => {
    const head = bookshopHead({ path: `/bookshop/product-page/${encodeURIComponent(params.bookId)}`,
      title: `${loaderData?.title ?? "Book"} | Fresh Teacher’s Bookshop, Kampala`,
      ...(loaderData ? { description: loaderData.description, image: loaderData.thumbnail, data: [loaderData.schema] } : {}) });
    return { ...head, meta: [...head.meta, ...(!loaderData ? [{ name: 'robots', content: 'noindex' }] : [])] };
  },
  staticData: { sitemap: false, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {
  const { bookId } = Route.useParams();
  const { data: book } = useSuspenseQuery(bookDetailQuery(bookId));
  const { seller, from } = Route.useSearch();

  if (!book) return <main><h1>Book not found</h1></main>;
  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main">
        <ProductDetail key={`${book.id}-${seller ?? ""}`} book={book} seller={seller} from={from} />
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}

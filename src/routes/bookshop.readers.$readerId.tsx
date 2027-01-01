import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { readerCovers, readerEnquiry } from "@/lib/bookshop/reader-covers";
import { bookshopHead } from "@/lib/bookshop/seo";

export const Route = createFileRoute("/bookshop/readers/$readerId")({
  staticData: { sitemap: false },
  loader: ({ params }) => {
    const book = readerCovers.find(item => item.slug === params.readerId);
    if (!book) throw notFound();
    return book;
  },
  head: ({ loaderData, params }) => bookshopHead({
    path: `/bookshop/readers/${encodeURIComponent(params.readerId)}`,
    title: `${loaderData?.title ?? "Reader"} | Fresh Teacher’s Shop`,
    description: loaderData ? `View the uploaded ${loaderData.title} book cover and enquire about this edition’s price and availability.` : "Explore Fresh Readers in the Shop.",
    ...(loaderData ? { image: loaderData.url } : {}),
  }),
  errorComponent: () => <main><h1>Unable to load this reader</h1><p>Please refresh to try again.</p></main>,
  notFoundComponent: () => <main><h1>Reader not found</h1><Link to="/bookshop">Back to Shop</Link></main>,
  component: ReaderDetails,
});

function ReaderDetails() {
  const book = Route.useLoaderData();
  return <main className="in mx-auto max-w-[900px] px-(--in) py-8">
    <Link to="/bookshop">← Back to Shop</Link>
    <img src={book.url} alt={`${book.title} book cover`} width={book.width} height={book.height} fetchPriority="high" style={{ display: "block", width: "100%", maxWidth: "360px", height: "auto", maxHeight: "65svh", objectFit: "contain", margin: "24px auto" }} />
    <h1>{book.title}</h1>
    <p>Fresh Readers · Uploaded edition</p>
    <p>Ask us to confirm this edition’s price and availability before ordering.</p>
    <a href={readerEnquiry(book.title)} target="_blank" rel="noopener noreferrer" className="btn">Ask about this book →</a>
  </main>;
}
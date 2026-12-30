import { createFileRoute } from '@tanstack/react-router';
import { BookshopClassShelves } from '@/components/bookshop/class-shelves';
import { bookshopHead } from '@/lib/bookshop/seo';

export const Route = createFileRoute("/bookshop/")({
  head: () => bookshopHead({ path: '/bookshop', title: 'Fresh Teacher’s Bookshop, Kampala | School books, novels and stationery online' }),
  staticData: { sitemap: true },
  component: BookshopHome,
});

function BookshopHome() {
  return <main id="main"><BookshopClassShelves /></main>;
}

import { jsonLd } from '@/lib/site';
import { exportedPagePath } from '@/lib/seo-pages';
import { bookOffers, type Seller } from './sellers';
import type { BookDetail } from './catalogue-shards';

export const BOOKSHOP_NAME = 'Fresh Teacher’s Bookshop';
// Use only an explicitly configured public address; a remix has no primary URL yet.
export function bookshopUrl(path: string) {
  const clean = exportedPagePath(path.replace(/\/$/, '') || '/');
  const origin = import.meta.env['VITE_PUBLIC_SITE_URL'];
  return origin ? new URL(clean, origin).href : clean;
}
export const bookshopDescriptions: Record<string, string> = {
  "/bookshop": "Find school textbooks, novels and stationery from independent Ugandan bookshops. Browse by education level and contact sellers directly to confirm prices.",
  "/bookshop/about": "Learn how Fresh Teacher’s Bookshop helps readers, parents and teachers find books from independent sellers in Uganda.",
  "/bookshop/blog": "Read guides to Kampala bookshops, choosing school books and buying stationery and school supplies in Uganda.",
  "/bookshop/help": "Get help browsing books, choosing a seller and confirming prices, availability and delivery with independent Ugandan bookshops.",
  "/bookshop/shipping-returns": "Learn how to arrange delivery and discuss returns directly with the independent seller of your Bookshop purchase.",
  "/bookshop/privacy-policy": "Read how Fresh Teacher’s Bookshop handles information when you browse its catalog and contact independent book sellers.",
  "/bookshop/terms-conditions": "Read the terms for browsing Fresh Teacher’s Bookshop and arranging purchases directly with independent sellers.",
  "/bookshop/shop": "Browse school books, novels and stationery from Ugandan sellers. Search by title, subject or author, filter by seller and compare listed prices.",
  "/bookshop/sellers": "Find phone numbers, WhatsApp links and published addresses for independent Ugandan bookshops, and browse each seller’s books.",
  "/bookshop/product-page/arrow-register": "Find the Arrow Register listing, see seller details and contact the bookshop to confirm its current price and availability.",
  "/bookshop/shop/nursery": "Browse nursery books for early learning, reading and classroom activities. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/shop/primary": "Browse primary school books for primary-level subjects and classroom learning. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/shop/secondary": "Browse o’ level books for secondary subjects and exam preparation. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/shop/alevel": "Browse a’ level books for advanced secondary subjects and exam preparation. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/shop/university": "Browse university and law books for higher education, legal studies and reference reading. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/shop/stories": "Browse stories and novels for children’s readers, fiction and leisure reading. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/shop/reference": "Browse dictionaries and atlases for language learning, geography and reference study. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/shop/stationery": "Browse school stationery for classroom supplies and everyday learning essentials. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/shop/faith": "Browse bibles and faith books for religious reading and study. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/shop/more": "Browse more bookshop finds for additional books and learning materials. Compare listings from Ugandan bookshops and contact the seller to confirm availability.",
  "/bookshop/post/discover-the-role-of-academic-bookstores-in-kampala": "Explore how academic bookstores in Kampala support students, teachers and learning with textbooks, study materials and guidance.",
  "/bookshop/post/discover-the-top-bookshops-kampala-has-to-offer": "Explore Kampala’s bookshops and find practical advice on choosing local shops for academic books, novels and leisure reading.",
  "/bookshop/post/discover-top-academic-bookshops-in-kampala": "Find guidance on choosing academic bookshops in Kampala for textbooks, reference materials and study resources.",
  "/bookshop/post/discovering-the-best-local-bookshops-in-kampala": "Discover local bookshops in Kampala and tips for finding books, helpful staff and a shop that fits your reading needs.",
  "/bookshop/post/find-quality-school-stationery-in-uganda-school-stationery-shopping-tips": "Learn how to choose quality school stationery in Uganda, prepare a supplies list and make informed shopping decisions.",
  "/bookshop/post/guide-to-buying-school-supplies-in-uganda": "Plan your school-supplies shopping in Uganda with practical advice on books, stationery and classroom essentials.",
  "/bookshop/post/top-bookshops-in-kampala-your-guide-to-local-literary-treasures": "Explore local literary treasures in Kampala with a guide to bookshops, reading choices and supporting local booksellers.",
  "/bookshop/post/top-tips-for-school-stationery-purchasing-tips-in-uganda": "Get practical school-stationery purchasing tips for Uganda, from planning what you need to choosing suitable supplies.",
  "/bookshop/post/why-academic-bookshops-in-kampala-stand-out": "Learn what distinguishes academic bookshops in Kampala and how they help readers find textbooks and study materials.",
  "/bookshop/post/winners-bookshop-is-now-online-and-here-to-stay": "Discover Fresh Teacher’s Bookshop online and learn how to browse its books and stationery from wherever you are."
};

export function bookshopHead({ path, title, description, article = false, image, data = [] }: {
  path: string; title: string; description?: string; article?: boolean; image?: string; data?: object[];
}) {
  const url = bookshopUrl(path);
  const summary = description || bookshopDescriptions[path] || `Browse ${title.split(' | ')[0]} on ${BOOKSHOP_NAME}.`;
  const name = title.split(' | ')[0] ?? title;
  const trail = [{ name: BOOKSHOP_NAME, path: '/bookshop' },
    ...(path.startsWith('/bookshop/post/') ? [{ name: 'Blog', path: '/bookshop/blog' }] :
      path.startsWith('/bookshop/shop/') || path.startsWith('/bookshop/product-page/') ? [{ name: 'Shop', path: '/bookshop/shop' }] :
      path.startsWith('/bookshop/seller/') ? [{ name: 'Sellers', path: '/bookshop/sellers' }] : []),
    ...(path === '/bookshop' ? [] : [{ name, path }])];
  const type = article ? 'BlogPosting' : path.includes('/shop') || path.endsWith('/sellers') || path.endsWith('/blog') ? 'CollectionPage' : 'WebPage';
  return {
    meta: [{ title }, { name: 'description', content: summary },
      { property: 'og:title', content: title }, { property: 'og:description', content: summary },
      { property: 'og:type', content: article ? 'article' : 'website' }, { property: 'og:url', content: url },
      { property: 'og:site_name', content: BOOKSHOP_NAME }, { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title }, { name: 'twitter:description', content: summary },
      ...(image?.startsWith('https://') ? [{ property: 'og:image', content: image }, { property: 'og:image:alt', content: name }, { name: 'twitter:image', content: image }] : [])],
    links: [{ rel: 'canonical', href: url }],
    scripts: [jsonLd({ '@context': 'https://schema.org', '@type': type, name, description: summary, url,
      ...(article ? { headline: name } : {}) }),
      jsonLd({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map((crumb, index) => ({
        '@type': 'ListItem', position: index + 1, name: crumb.name, item: bookshopUrl(crumb.path),
      })) }), ...data.map(jsonLd)],
  };
}

export function sellerSchema(seller: Seller) {
  return { '@context': 'https://schema.org', '@type': 'BookStore', name: seller.name, url: seller.website,
    sameAs: seller.website, ...(seller.address ? { address: seller.address } : {}),
    ...(seller.phones[0] ? { telephone: seller.phones[0] } : {}), ...(seller.email ? { email: seller.email } : {}) };
}

export function productSchema(book: BookDetail, path: string) {
  return { '@context': 'https://schema.org', '@type': 'Product', name: book.title, description: book.description,
    url: bookshopUrl(path), ...(book.thumbnail.startsWith('https://') ? { image: book.thumbnail } : {}),
    // Other sellers require a price enquiry; never invent prices or availability.
    offers: bookOffers(book).filter(offer => offer.price !== null && offer.price > 0 && /^[A-Z]{3}$/.test(book.currency)).map(offer => ({
      '@type': 'Offer', price: offer.price, priceCurrency: book.currency, url: offer.url,
      seller: { '@type': 'BookStore', name: offer.seller.name, url: offer.seller.website },
    })),
  };
}

export function isBookshopAdContent(path: string) {
  // The Bookshop home page stays ad-free; every other Bookshop content page keeps its slot.
  return /^\/bookshop\/(?:shop|product-page|seller|sellers|blog|post)(?:\/|$)/.test(path);
}

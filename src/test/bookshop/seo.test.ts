import { describe, expect, it } from 'vitest';
import { bookshopDescriptions, bookshopHead, isBookshopAdContent, productSchema, sellerSchema } from '@/lib/bookshop/seo';
import { isAdPage } from '@/lib/adsense';
import { sellers } from '@/lib/bookshop/sellers';
import type { BookDetail } from '@/lib/bookshop/catalogue-shards';

describe('Bookshop search metadata', () => {
  it('gives every fixed page a distinct description and matching canonical/share address', () => {
    const descriptions = Object.values(bookshopDescriptions);
    expect(new Set(descriptions).size).toBe(descriptions.length);
    for (const [path, description] of Object.entries(bookshopDescriptions)) {
      const head = bookshopHead({ path, title: 'Bookshop page' });
      expect(head.meta).toContainEqual({ name: 'description', content: description });
      expect(head.meta).toContainEqual({ property: 'og:url', content: head.links[0]?.href });
      expect(head.links).toHaveLength(1);
    }
  });
  it('marks blog posts as articles with Bookshop and Blog breadcrumbs', () => {
    const head = bookshopHead({ path: '/bookshop/post/guide-to-buying-school-supplies-in-uganda', title: 'School supplies', article: true });
    expect(head.meta).toContainEqual({ property: 'og:type', content: 'article' });
    const schemas = head.scripts.map(script => JSON.parse(script.children));
    expect(schemas[0]['@type']).toBe('BlogPosting');
    expect(schemas[1].itemListElement.map((item: { name: string }) => item.name)).toEqual(['Fresh Teacher’s Bookshop', 'Blog', 'School supplies']);
  });
  it('uses only published seller details without inventing an online-shop address', () => {
    const seller = sellers.find(item => item.id === 'dantty');
    expect(seller).toBeDefined();
    if (!seller) throw new Error('Expected Dantty seller');
    expect(sellerSchema(seller)).not.toHaveProperty('address');
    expect(sellerSchema(seller)).toHaveProperty('url', seller.website);
  });
  it('includes only the known first-seller price and never invents availability', () => {
    const book: BookDetail = { id: 'test', slug: 'test', title: 'School book', thumbnail: '', price: 12000,
      priceStatus: 'priced', currency: 'UGX', stockStatus: 'unknown', classIds: [], departments: [], subject: '', legacy: false,
      author: '', description: 'A school book', images: [], options: [], sources: [
        { seller: 'winners', sourceUrl: 'https://www.winnersbookshop.com/book' },
        { seller: 'cemo', sourceUrl: 'https://cemo.ug/book' },
      ] };
    const schema = productSchema(book, '/bookshop/product-page/test');
    expect(schema.offers).toHaveLength(1);
    expect(schema.offers[0]).toMatchObject({ price: 12000, priceCurrency: 'UGX', seller: { name: 'Winners Bookshop' } });
    expect(schema.offers[0]).not.toHaveProperty('availability');
    expect(productSchema({ ...book, price: null }, '/bookshop/product-page/test').offers).toEqual([]);
  });
});

describe('Bookshop ad eligibility', () => {
  it.each(['/bookshop/shop/primary', '/bookshop/product-page/book', '/bookshop/seller/winners', '/bookshop/blog', '/bookshop/post/guide'])('allows content placements on %s', path => {
    expect(isBookshopAdContent(path)).toBe(true);
    expect(isAdPage(path)).toBe(true);
  });
  it('keeps the Bookshop home page free of page adverts while other Bookshop pages keep theirs', () => {
    expect(isBookshopAdContent('/bookshop')).toBe(false);
    expect(isBookshopAdContent('/bookshop/')).toBe(false);
    expect(isBookshopAdContent('/bookshop/shop')).toBe(true);
  });
  it.each(['/bookshop/privacy-policy', '/bookshop/terms-conditions', '/bookshop/about'])('keeps legal and about pages ad-free: %s', path => {
    expect(isBookshopAdContent(path)).toBe(false);
    expect(isAdPage(path)).toBe(false);
  });
  it.each(['/bookshop/help', '/bookshop/shipping-returns'])('does not add slots to utility pages: %s', path => {
    expect(isBookshopAdContent(path)).toBe(false);
  });
});
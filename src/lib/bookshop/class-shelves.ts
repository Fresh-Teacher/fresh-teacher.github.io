import { homepageClassNames, homepageShelves } from '@/data/homepage-shelves';

export function bookshopClassDestination(href: string) {
  const key = href.replace(/^\//, '').replace(/\.html$/, '');
  if (['baby', 'middle', 'top'].includes(key)) {
    return { to: '/bookshop/shop/nursery' as const, search: { class: key.charAt(0).toUpperCase() + key.slice(1), page: 1 } };
  }
  if (/^p[1-7]$/.test(key)) return { to: '/bookshop/shop/primary' as const, search: { class: key.toUpperCase(), page: 1 } };
  if (/^s[1-4]$/.test(key)) return { to: '/bookshop/shop/secondary' as const, search: { class: key.toUpperCase(), page: 1 } };
  if (/^s[56]$/.test(key)) return { to: '/bookshop/shop/alevel' as const, search: { class: key.toUpperCase(), page: 1 } };
  return { to: '/bookshop/shop/university' as const, search: { page: 1 } };
}

export const bookshopCompactShelves = homepageShelves.map(row => row.flatMap(([href, src]) => {
  if (!href || !src) return [];
  return [{ href, src, name: homepageClassNames[href] ?? 'Tertiary', ...bookshopClassDestination(href) }];
}));
export const bookshopWideShelves = bookshopCompactShelves.flat().reduce<typeof bookshopCompactShelves>((rows, book, index) => {
  if (index % 6 === 0) rows.push([book]);
  else rows[rows.length - 1]?.push(book);
  return rows;
}, []);
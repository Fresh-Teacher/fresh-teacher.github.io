import { describe, expect, it } from 'vitest';
import { bookshopClassDestination, bookshopCompactShelves, bookshopWideShelves } from '@/lib/bookshop/class-shelves';

describe('Bookshop class shelves', () => {
  it('opens Nursery covers in their matching shop class', () => {
    for (const name of ['Baby', 'Middle', 'Top']) expect(bookshopClassDestination(`/${name.toLowerCase()}.html`)).toEqual({ to: '/bookshop/shop/nursery', search: { class: name, page: 1 } });
  });
  it('opens Primary covers in their matching shop class', () => {
    for (let n = 1; n <= 7; n++) expect(bookshopClassDestination(`/p${n}.html`)).toEqual({ to: '/bookshop/shop/primary', search: { class: `P${n}`, page: 1 } });
  });
  it('opens O Level covers in their matching shop class', () => {
    for (let n = 1; n <= 4; n++) expect(bookshopClassDestination(`/s${n}.html`)).toEqual({ to: '/bookshop/shop/secondary', search: { class: `S${n}`, page: 1 } });
  });
  it('keeps Senior Five and Senior Six as separate A Level choices', () => {
    for (const n of [5, 6]) expect(bookshopClassDestination(`/s${n}.html`)).toEqual({ to: '/bookshop/shop/alevel', search: { class: `S${n}`, page: 1 } });
  });
  it('sends Tertiary to University and law', () => {
    expect(bookshopClassDestination('/more/tertiary')).toEqual({ to: '/bookshop/shop/university', search: { page: 1 } });
  });
  it('keeps all 17 classes in the same order on phones and wider screens', () => {
    expect(bookshopCompactShelves.map(row => row.length)).toEqual([3, 3, 4, 4, 3]);
    expect(bookshopWideShelves.map(row => row.length)).toEqual([6, 6, 5]);
    expect(bookshopWideShelves.flat().map(book => book.href)).toEqual(bookshopCompactShelves.flat().map(book => book.href));
  });
});
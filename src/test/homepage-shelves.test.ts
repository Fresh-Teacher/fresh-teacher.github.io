import { expect, it } from 'vitest';
import { homepageShelves } from '@/data/homepage-shelves';

it('groups the phone shelves 3-3-4-4-3 in class order, ending with tertiary', () => {
  expect(homepageShelves.map(shelf => shelf.length)).toEqual([3, 3, 4, 4, 3]);
  expect(homepageShelves.flat().map(([href]) => href)).toEqual([
    '/baby.html', '/middle.html', '/top.html',
    '/p1.html', '/p2.html', '/p3.html',
    '/p4.html', '/p5.html', '/p6.html', '/p7.html',
    '/s1.html', '/s2.html', '/s3.html', '/s4.html',
    '/s5.html', '/s6.html', '/more/tertiary',
  ]);
});
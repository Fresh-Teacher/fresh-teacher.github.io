import { expect, it } from 'vitest';
import { artworkFallback, resolveArtwork } from '@/lib/music/artwork';

it('uses the music migration filename in the images bucket', () => {
  const source = 'https://cdn.howwe.ug/_arts_/_180_/howwe_e787e1278849a445336d8d1bb2e1c850_1545227565.jpg';
  const stored = 'https://pub-7b75faf17883423fb426cb533f205a42.r2.dev/music/artwork/bb5458b51c494ef61a96a992.webp';
  expect(resolveArtwork(source)).toBe(stored);
  expect(artworkFallback(source, stored)).toBe(source);
});

it('keeps artwork with no baked file at its original address', () => {
  const source = 'https://cdn.howwe.ug/_arts_/_180_/howwe_1589750416.webp';
  expect(resolveArtwork(source)).toBe(source);
  expect(resolveArtwork('https://image.tmdb.org/t/p/w342/poster.jpg')).toBe('https://image.tmdb.org/t/p/w342/poster.jpg');
});
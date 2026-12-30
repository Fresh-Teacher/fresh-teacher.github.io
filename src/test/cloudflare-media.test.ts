import { describe, expect, it } from 'vitest';
import { cloudflareAssetUrl, cloudflareImageUrl, cloudflareSongUrl, withCloudflareImages } from '@/lib/cloudflare-media';
import { movieImageSources } from '@/lib/freshflix/movie-images';

const images = 'https://pub-7b75faf17883423fb426cb533f205a42.r2.dev';

describe('Cloudflare songs and pictures', () => {
  it('uses the alternate uploaded filename for the Google Drive graphic', () => {
    expect(cloudflareAssetUrl('https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/51e37768-6508-42bd-83a7-40a29d3bfa7e/google-drive.webp'))
      .toBe(`${images}/media/google-drive.webp`);
  });
  it('uses the confirmed R2 copy of the library door picture', () => {
    expect(cloudflareAssetUrl('https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/05202c7a-1caf-4280-9631-fe59ca4f1e68/7c2eea45ca9862de.webp'))
      .toBe(`${images}/media/05202c7a-1caf-4280-9631-fe59ca4f1e68/7c2eea45ca9862de.webp`);
  });
  it('does not redirect unuploaded audio or movie artwork to nonexistent copies', () => {
    const base = 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/';
    for (const path of ['e1d1cbfa-6e74-41bd-ae2a-a1dfcccd56f8/door.mp3', 'movies/poster.webp', 'series/poster.webp', '../private.webp']) {
      expect(cloudflareAssetUrl(base + path)).toBe(base + path);
    }
  });
  it('matches the uploaded song key', () => {
    expect(cloudflareSongUrl('https://www.howwe.ug/_fxs_/_upls_/_sngs_/nakupenda-1000voices-howwe-1545227742.mp3'))
      .toBe('https://pub-c4490965054a47848aebc93781fbb89f.r2.dev/tracks/386abca5f6acd531a3dd.mp3');
  });
  it('leaves live streams and other hosts on their own address', () => {
    expect(cloudflareSongUrl('https://stream.zeno.fm/ahtmyttw5mftv')).toBeNull();
    expect(cloudflareSongUrl('http://www.howwe.ug/song.mp3')).toBeNull();
    expect(cloudflareSongUrl('not an address')).toBeNull();
  });
  it('maps lesson thumbnails and saved posters by their own names', () => {
    expect(cloudflareImageUrl('https://i.ytimg.com/vi/ulabwRwzA_8/mqdefault.jpg')).toBe(`${images}/lessons/thumbnails/ulabwRwzA_8.jpg`);
    expect(cloudflareImageUrl('https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/ab/c.webp')).toBe(`${images}/media/ab/c.webp`);
    expect(cloudflareImageUrl('https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/../secret.webp')).toBeNull();
    expect(cloudflareImageUrl('https://image.tmdb.org/t/p/w342/poster.jpg')).toBeNull();
  });
  it('always keeps the original picture as the next choice', () => {
    const logo = 'https://example.org/logo.png';
    const [stored, original, ...rest] = withCloudflareImages([logo], 'radio');
    expect(stored).toMatch(new RegExp(`^${images}/radio/stations/[0-9a-f]{20}\\.png$`));
    expect(original).toBe(logo);
    expect(rest).toEqual([]);
    expect(withCloudflareImages([logo])).toEqual([logo]);
  });
  it('tries the stored lesson thumbnail before YouTube', () => {
    const image = 'https://i.ytimg.com/vi/ulabwRwzA_8/mqdefault.jpg';
    expect(movieImageSources({ kind: 'movie', title: 'Lesson', year: '', poster: image, backdrop: image }, true))
      .toEqual([`${images}/lessons/thumbnails/ulabwRwzA_8.jpg`, image]);
  });
});

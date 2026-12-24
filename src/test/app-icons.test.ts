import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appIdentities } from '@/lib/pwa-identity';
import { cloudflareAssetUrl } from '@/lib/cloudflare-media';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const manifest = JSON.parse(read('public/manifest.webmanifest'));

// Every CDN icon URL the app ships must still be backed by a pointer file in this repo.
const pointerUrls = () =>
  readdirSync(resolve(process.cwd(), 'public/icons'))
    .filter(file => file.endsWith('.asset.json'))
    .map(file => JSON.parse(read(`public/icons/${file}`)).url as string);

describe('Installable app icons', () => {
  it('ships 192 any, 512 any and 512 maskable icons', () => {
    const entries = manifest.icons.map((icon: { sizes: string; purpose: string }) => `${icon.sizes} ${icon.purpose}`);
    expect(entries).toContain('192x192 any');
    expect(entries).toContain('512x512 any');
    expect(entries).toContain('512x512 maskable');
  });

  it('points every manifest and shortcut icon at a file this site serves or an asset pointer that exists here', () => {
    const known = new Set(pointerUrls().flatMap(url => [url, cloudflareAssetUrl(url)]));
    const srcs: string[] = [
      ...manifest.icons.map((icon: { src: string }) => icon.src),
      ...manifest.shortcuts.flatMap((shortcut: { icons: { src: string }[] }) => shortcut.icons.map((icon: { src: string }) => icon.src)),
    ];
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) {
      const backed = src.startsWith('/') ? existsSync(resolve(process.cwd(), `public${src}`)) : known.has(src);
      expect(backed, `nothing backs ${src}`).toBe(true);
    }
  });

  it('is one Fresh App for the whole site, with the laptop icon and shortcuts into Fresh TV and Radio', () => {
    expect(manifest.name).toBe('Fresh App');
    expect(manifest.scope).toBe('/');
    expect(manifest.start_url).toBe('/');
    const laptop = JSON.parse(read('public/icons/icon-192.png.asset.json')).url;
    expect(manifest.icons.map((icon: { src: string }) => icon.src)).toContain(cloudflareAssetUrl(laptop));
    const urls = manifest.shortcuts.map((shortcut: { url: string }) => shortcut.url);
    expect(urls).toEqual(expect.arrayContaining(['/freshflix', '/radio']));
    // A second manifest would install a section-only app that drops users into the browser when they leave it.
    expect(existsSync(resolve(process.cwd(), 'public/freshflix/manifest.webmanifest'))).toBe(false);
    expect(appIdentities.freshflix).toBe(appIdentities.library);
    expect(appIdentities.freshflix.manifest).toBe('/manifest.webmanifest');
  });


});

describe.skip('Search-result favicon (files now served from GitHub)', () => {
  const bytes = (path: string) => readFileSync(resolve(process.cwd(), path));

  it('ships /favicon.ico with 16, 32 and 48 px layers', () => {
    const ico = bytes('public/favicon.ico');
    const count = ico.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_, i) => ico[6 + i * 16] || 256);
    expect(sizes).toEqual(expect.arrayContaining([16, 32, 48]));
  });

  it.each([48, 96])('ships a %ipx square PNG (Google wants multiples of 48)', size => {
    const png = bytes(`public/favicon-${size}x${size}.png`);
    expect(png.readUInt32BE(16)).toBe(size);
    expect(png.readUInt32BE(20)).toBe(size);
  });
});

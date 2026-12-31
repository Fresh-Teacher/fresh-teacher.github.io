import { describe, expect, it, vi } from 'vitest';
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Build-only Node utility; never imported by app routes.
import { materialize, rewriteMedia } from '../../scripts/build_standalone.mjs';

describe('standalone deployment media', () => {
  const path = '/__l5e/assets-v1/123/cover.webp';
  const mapping = new Map([[path, '/local-media/123/cover.webp']]);
  it('uses local files for relative and absolute media references', () => {
    expect(rewriteMedia(`url("${path}") https://example.com${path}`, mapping))
      .toBe('url("/local-media/123/cover.webp") /local-media/123/cover.webp');
  });
  it('refuses missing media instead of shipping broken images', () => {
    expect(() => rewriteMedia('/__l5e/assets-v1/123/missing.png', mapping)).toThrow('no project pointer');
  });
  it('keeps teaching document links unchanged', () => {
    const url = 'https://github.com/Fresh-Teacher/Notes/raw/main/notes.pdf';
    expect(rewriteMedia(url, mapping)).toBe(url);
  });
  it('preserves third-party station artwork using its own asset hosting', () => {
    const url = 'https://webtv.smashradiott.com/__l5e/assets-v1/a6ab6eca-c330-4710-8e62-8dc07b29e91c/smash-logo.png';
    expect(rewriteMedia(url, mapping)).toBe(url);
  });
  it('downloads physical media and rewrites deployable references while ignoring test fixtures', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'standalone-test-'));
    vi.stubGlobal('fetch', vi.fn(async () => new Response('image', { headers: { 'content-type': 'image/webp' } })));
    try {
      await mkdir(join(directory, 'src/test'), { recursive: true });
      await mkdir(join(directory, 'public'));
      await writeFile(join(directory, 'src/cover.asset.json'), JSON.stringify({
        url: path, asset_id: '123', original_filename: 'cover.webp', size: 5, content_type: 'image/webp',
      }));
      await writeFile(join(directory, 'public/manifest.webmanifest'), JSON.stringify({ src: path }));
      await writeFile(join(directory, 'src/test/fixture.ts'), '"/__l5e/assets-v1/123/missing.png"');
      expect(await materialize(directory, 'https://example.com')).toBe(1);
      expect(await readFile(join(directory, 'public/local-media/123/cover.webp'), 'utf8')).toBe('image');
      expect(JSON.parse(await readFile(join(directory, 'src/cover.asset.json'), 'utf8')).url).toBe('/local-media/123/cover.webp');
      expect(JSON.parse(await readFile(join(directory, 'public/manifest.webmanifest'), 'utf8')).src).toBe('/local-media/123/cover.webp');
    } finally {
      vi.unstubAllGlobals();
      await rm(directory, { recursive: true, force: true });
    }
  });
  it('rejects corrupt downloads before rewriting source', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'standalone-corrupt-'));
    vi.stubGlobal('fetch', vi.fn(async () => new Response('bad', { headers: { 'content-type': 'image/webp' } })));
    try {
      await mkdir(join(directory, 'src'));
      await mkdir(join(directory, 'public'));
      await writeFile(join(directory, 'src/cover.asset.json'), JSON.stringify({
        url: path, asset_id: '123', original_filename: 'cover.webp', size: 5, content_type: 'image/webp',
      }));
      await expect(materialize(directory, 'https://example.com')).rejects.toThrow('Media size differs');
      expect(JSON.parse(await readFile(join(directory, 'src/cover.asset.json'), 'utf8')).url).toBe(path);
    } finally {
      vi.unstubAllGlobals();
      await rm(directory, { recursive: true, force: true });
    }
  });
  it('copies the explicit Readers artwork catalog without rewriting unrelated providers', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'standalone-readers-'));
    const url = 'https://compass-and-collection.lovable.app/__l5e/assets-v1/123/readers-the-bfg.jpg';
    vi.stubGlobal('fetch', vi.fn(async () => new Response('image', { headers: { 'content-type': 'image/jpeg' } })));
    try {
      await mkdir(join(directory, 'src/lib/bookshop'), { recursive: true });
      await mkdir(join(directory, 'public'));
      await writeFile(join(directory, 'src/remote.asset.json'), JSON.stringify({ url: 'https://example.com/cover.jpg' }));
      await writeFile(join(directory, 'src/lib/bookshop/reader-covers.ts'), `export const covers = [{ url: "${url}" }];`);
      await materialize(directory, 'https://unused.example.com');
      expect(await readFile(join(directory, 'public/local-media/bookshop-readers/readers-the-bfg.jpg'), 'utf8')).toBe('image');
      expect(await readFile(join(directory, 'src/lib/bookshop/reader-covers.ts'), 'utf8')).toContain('"/local-media/bookshop-readers/readers-the-bfg.jpg"');
      expect(rewriteMedia('https://other.example.com/__l5e/assets-v1/123/cover.jpg', new Map())).toContain('https://other.example.com');
    } finally {
      vi.unstubAllGlobals();
      await rm(directory, { recursive: true, force: true });
    }
  });
  it('preserves Assets repository URLs without downloading or recreating local media', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'standalone-remote-'));
    const url = 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/123/cover.webp';
    const fetcher = vi.fn().mockRejectedValue(new Error('Must not download remote media'));
    vi.stubGlobal('fetch', fetcher);
    try {
      await mkdir(join(directory, 'src'));
      await mkdir(join(directory, 'public'));
      await writeFile(join(directory, 'src/cover.asset.json'), JSON.stringify({
        url, asset_id: '123', original_filename: 'cover.webp', size: 5, content_type: 'image/webp',
      }));
      await writeFile(join(directory, 'public/manifest.webmanifest'), JSON.stringify({ src: url }));
      expect(await materialize(directory, 'https://example.com')).toBe(1);
      expect(JSON.parse(await readFile(join(directory, 'src/cover.asset.json'), 'utf8')).url).toBe(url);
      expect(JSON.parse(await readFile(join(directory, 'public/manifest.webmanifest'), 'utf8')).src).toBe(url);
      expect(await stat(join(directory, 'public/local-media')).catch(() => null)).toBeNull();
      expect(fetcher).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
      await rm(directory, { recursive: true, force: true });
    }
  });
});
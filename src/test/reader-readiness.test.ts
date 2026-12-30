import { afterEach, expect, it, vi } from 'vitest';
import { readerIsReady } from '@/lib/reader-readiness';
import { hideViewerLoading, hideViewerLoadingWhenReady, isViewerLoading, showViewerLoading } from '@/lib/viewer-loading';

afterEach(() => { hideViewerLoading(); document.body.innerHTML = ''; vi.useRealTimers(); });

it('does not mistake the initial empty WebGL canvas for a rendered PDF', () => {
  document.body.innerHTML = '<div class="flipbook-preloader" style="display:block"></div><div class="flipbook-bookLayer"><canvas width="800" height="600"></canvas></div>';
  expect(readerIsReady(document)).toBe(false);
  const preloader = document.querySelector<HTMLElement>('.flipbook-preloader');
  if (!preloader) throw new Error('Missing preloader');
  preloader.style.display = 'none';
  expect(readerIsReady(document)).toBe(true);
});

it('recognises a completed vertical page but never calls a failed preview ready', () => {
  document.body.innerHTML = '<div data-rendered="true"><canvas></canvas></div>';
  expect(readerIsReady(document)).toBe(true);
  document.body.innerHTML = '<div id="reader-status">Preview unavailable</div>';
  expect(readerIsReady(document)).toBe(false);
});

it('retains one indicator while the native preloader is visible', () => {
  vi.useFakeTimers();
  showViewerLoading();
  expect(isViewerLoading()).toBe(true);
  const native = document.createElement('div');
  native.className = 'flipbook-preloader';
  vi.spyOn(native, 'getClientRects').mockReturnValue([{ width: 360 }] as unknown as DOMRectList);
  document.body.append(native);
  hideViewerLoadingWhenReady();
  expect(isViewerLoading()).toBe(true);
});

it('retains feedback until the PDF is actually rendered', () => {
  vi.useFakeTimers();
  showViewerLoading();
  hideViewerLoadingWhenReady();
  vi.advanceTimersByTime(100);
  expect(isViewerLoading()).toBe(true);
  const native = document.createElement('div');
  native.className = 'flipbook-preloader';
  vi.spyOn(native, 'getClientRects').mockReturnValue([{ width: 360 }] as unknown as DOMRectList);
  document.body.append(native);
  expect(isViewerLoading()).toBe(true);
  native.style.display = 'none';
  const layer = document.createElement('div'); layer.className = 'flipbook-bookLayer'; layer.append(document.createElement('canvas')); document.body.append(layer);
  vi.advanceTimersByTime(250);
  expect(isViewerLoading()).toBe(false);
});

it('shows slow-file options only after 20 seconds and keeps loading', () => {
  vi.useFakeTimers(); showViewerLoading();
  vi.advanceTimersByTime(19999);
  expect(document.body.textContent).not.toContain('Taking longer');
  vi.advanceTimersByTime(1);
  expect(document.body.textContent).toContain('Taking longer than usual — this file may be large.');
  vi.advanceTimersByTime(60000);
  expect(isViewerLoading()).toBe(true);
});

it('Back and Close dismiss pending startup', () => {
  showViewerLoading(); window.dispatchEvent(new PopStateEvent('popstate'));
  expect(isViewerLoading()).toBe(false);
  showViewerLoading(); document.querySelector<HTMLButtonElement>('.viewer-loading-overlay button')?.click();
  expect(isViewerLoading()).toBe(false);
});
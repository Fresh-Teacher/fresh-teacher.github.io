import { afterEach, expect, it, vi } from 'vitest';
import { VIEWER_WAIT_LIMIT_MS, closeOpenViewer, dismissViewerFailure, isViewerLoading, resetViewerOnNavigation, showViewerLoading, watchViewer } from '@/lib/viewer-loading';

afterEach(() => { closeOpenViewer(); dismissViewerFailure(); document.body.innerHTML = ''; document.body.className = ''; document.documentElement.className = ''; vi.useRealTimers(); });

function stuckReader() {
  const button = document.createElement('button');
  button.dataset['viewerReady'] = 'true';
  const preloader = document.createElement('div');
  preloader.className = 'flipbook-preloader';
  vi.spyOn(preloader, 'getClientRects').mockReturnValue([{ width: 360 }] as unknown as DOMRectList);
  const lightbox = document.createElement('div');
  lightbox.className = 'flipbook-overlay';
  document.body.append(button, preloader, lightbox);
  document.body.classList.add('flipbook-overflow-hidden');
  return button;
}

it('replaces a reader stuck past the wait limit with a failure notice and restores scrolling', () => {
  vi.useFakeTimers();
  const button = stuckReader();
  watchViewer(button, 'https://example.com/broken.pdf');
  vi.advanceTimersByTime(VIEWER_WAIT_LIMIT_MS + 10);
  expect(document.querySelector('.flipbook-overlay, .flipbook-preloader')).toBeNull();
  expect(document.body.classList.contains('flipbook-overflow-hidden')).toBe(false);
  expect(document.querySelector('.viewer-failed')?.textContent).toContain('This document could not be opened.');
  expect(document.querySelector<HTMLAnchorElement>('.viewer-failed a')?.href).toBe('https://example.com/broken.pdf');
  expect(button.dataset['viewerReady']).toBeUndefined();
});

it('does not leave the tap spinner up forever when the engine never opens', () => {
  vi.useFakeTimers();
  const button = document.createElement('button');
  document.body.append(button);
  showViewerLoading(button);
  vi.advanceTimersByTime(VIEWER_WAIT_LIMIT_MS + 10);
  expect(isViewerLoading()).toBe(false);
  expect(document.querySelector('.viewer-failed')).not.toBeNull();
});

it('tears down the reader and spinner when the visitor navigates away', () => {
  const button = stuckReader();
  showViewerLoading(button);
  resetViewerOnNavigation();
  expect(isViewerLoading()).toBe(false);
  expect(document.querySelector('.flipbook-overlay, .viewer-loading-overlay')).toBeNull();
  expect(document.body.classList.contains('flipbook-overflow-hidden')).toBe(false);
  showViewerLoading();
  expect(isViewerLoading()).toBe(true);
});

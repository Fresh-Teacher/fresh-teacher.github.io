import { readerIsReady } from './reader-readiness';

const logo = { url: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/9e5c96b0-dec0-4875-bb52-c501228167ec/app-logo-loader.webp' };

// Tap feedback only while the engine starts; the original flipbook owns PDF loading,
// but every wait is bounded so a broken file can never trap the page behind a spinner.
export const VIEWER_WAIT_LIMIT_MS = 20_000;

let overlay: HTMLDivElement | undefined;
let poll: number | undefined;
let safety: number | undefined;
let watch: number | undefined;
let watchLimit: number | undefined;
let active: { element: HTMLElement; url?: string } | undefined;
let notice: HTMLDivElement | undefined;

export function isViewerLoading() { return Boolean(overlay); }

export function showViewerLoading(element?: HTMLElement) {
  if (overlay || typeof document === 'undefined') return;
  dismissViewerFailure();
  if (element) active = { element };
  overlay = document.createElement('div');
  overlay.className = 'viewer-loading-overlay';
  overlay.innerHTML = `<div class="logo-loader" role="status" aria-label="Opening document…"><span class="logo-loader-ring" aria-hidden="true"></span><img class="logo-loader-image" src="${logo.url}" alt="" aria-hidden="true"></div>`;
  document.body.appendChild(overlay);
  safety = window.setTimeout(() => { if (active) failViewer(); else hideViewerLoading(); }, VIEWER_WAIT_LIMIT_MS);
}

export function hideViewerLoading() {
  if (poll) window.clearInterval(poll);
  if (safety) window.clearTimeout(safety);
  poll = safety = undefined;
  overlay?.remove();
  overlay = undefined;
}

function visible(el: Element | null) {
  if (!el) return false;
  const style = getComputedStyle(el as HTMLElement);
  return style.display !== 'none' && style.visibility !== 'hidden' && (el as HTMLElement).getClientRects().length > 0;
}

// Hand off to the plugin's native preloader, not a second PDF rendering timer.
export function hideViewerLoadingWhenReady() {
  if (!overlay) return;
  if (poll) window.clearInterval(poll);
  const handoff = () => {
    const nativeLoading = [...document.querySelectorAll('.flipbook-preloader')].some(visible);
    const opened = [...document.querySelectorAll('.flipbook-overlay')].some(visible);
    if (nativeLoading || opened) hideViewerLoading();
  };
  handoff();
  if (!overlay) return;
  poll = window.setInterval(() => {
    handoff();
  }, 16);
}

function stopWatch() {
  if (watch) window.clearInterval(watch);
  if (watchLimit) window.clearTimeout(watchLimit);
  watch = watchLimit = undefined;
}

// After the lightbox opens, fail it if pages never render within the limit.
export function watchViewer(element: HTMLElement, url: string) {
  active = { element, url };
  stopWatch();
  const started = Date.now();
  watch = window.setInterval(() => {
    const opened = [...document.querySelectorAll('.flipbook-overlay')].some(visible);
    const nativeLoading = [...document.querySelectorAll('.flipbook-preloader')].some(visible);
    if (readerIsReady(document) && !nativeLoading) { stopWatch(); return; }
    // The reader closed itself (user tapped close) before rendering.
    if (!opened && !nativeLoading && !overlay && Date.now() - started > 1000) { stopWatch(); return; }
  }, 250);
  watchLimit = window.setTimeout(() => {
    stopWatch();
    if (!readerIsReady(document) || [...document.querySelectorAll('.flipbook-preloader')].some(visible)) failViewer();
  }, VIEWER_WAIT_LIMIT_MS);
}

// Remove every reader layer, restore scrolling and let the card open from scratch.
export function closeOpenViewer() {
  if (typeof document === 'undefined') return;
  hideViewerLoading();
  stopWatch();
  const element = active?.element;
  if (element) {
    const jq = (window as unknown as { jQuery?: (n: HTMLElement) => { off: () => void } }).jQuery;
    try { jq?.(element).off(); } catch { /* plugin not loaded */ }
    delete element.dataset['viewerReady'];
    element.dispatchEvent(new CustomEvent('library:viewer-failed', { bubbles: true }));
  }
  document.querySelectorAll('.viewer-loading-overlay, .flipbook-overlay, .flipbook-preloader').forEach(el => el.remove());
  document.body.classList.remove('flipbook-overflow-hidden');
  document.documentElement.classList.remove('flipbook-overflow-hidden');
  active = undefined;
}

export function dismissViewerFailure() {
  notice?.remove();
  notice = undefined;
}

export function failViewer() {
  const failed = active;
  closeOpenViewer();
  dismissViewerFailure();
  notice = document.createElement('div');
  notice.className = 'viewer-failed';
  notice.setAttribute('role', 'alertdialog');
  notice.setAttribute('aria-label', 'Document unavailable');
  const card = document.createElement('div');
  card.className = 'viewer-failed-card';
  const title = document.createElement('p');
  title.className = 'viewer-failed-title';
  title.textContent = 'This document could not be opened.';
  const text = document.createElement('p');
  text.textContent = 'The file may be missing or your connection is slow.';
  card.append(title, text);
  if (failed?.url) {
    const link = document.createElement('a');
    link.href = failed.url; link.target = '_blank'; link.rel = 'noopener';
    link.textContent = 'Open the original file';
    card.append(link);
  }
  const actions = document.createElement('div');
  actions.className = 'viewer-failed-actions';
  const retry = document.createElement('button');
  retry.type = 'button'; retry.textContent = 'Try again';
  retry.onclick = () => { dismissViewerFailure(); if (failed?.element.isConnected) failed.element.click(); };
  const close = document.createElement('button');
  close.type = 'button'; close.textContent = 'Dismiss';
  close.onclick = dismissViewerFailure;
  actions.append(retry, close);
  card.append(actions);
  notice.append(card);
  document.body.append(notice);
}

// Leaving a page must never carry a reader or spinner into the next one.
export function resetViewerOnNavigation() {
  if (active || overlay || document.querySelector('.flipbook-overlay, .viewer-loading-overlay')) closeOpenViewer();
  dismissViewerFailure();
}

const logo = { url: 'https://pub-7b75faf17883423fb426cb533f205a42.r2.dev/media/9e5c96b0-dec0-4875-bb52-c501228167ec/app-logo-loader.webp' };

import { readerIsReady } from './reader-readiness';

let overlay: HTMLDivElement | undefined;
let poll: number | undefined;
let safety: number | undefined;
let cancelled = false;
let cancelEngine: (() => void) | undefined;
let source = '';
let originPath = '';
let failed = false;
let watching = false;

export function viewerWasCancelled() { return cancelled; }
export function setViewerCancellation(cancel: () => void) {
  cancelEngine = cancel;
  if (cancelled) cancel();
}
export function configureViewerLoading(url: string) { source = url; }
export function cancelViewerLoading() {
  cancelled = true;
  const cancel = cancelEngine;
  cancelEngine = undefined;
  cancel?.();
  hideViewerLoading();
}
function navigation() { if (location.pathname + location.search !== originPath) cancelViewerLoading(); }
function back() { cancelViewerLoading(); }
function key(event: KeyboardEvent) { if (event.key === 'Escape') cancelViewerLoading(); }
function notice(error: boolean) {
  if (!overlay) return;
  if (!error && failed) return;
  if (error) { failed = true; overlay.querySelector('.logo-loader')?.remove(); }
  const label = overlay.querySelector('p');
  if (label) { label.className = 'viewer-loading-notice'; label.textContent = error ? "Couldn't open this document." : 'Taking longer than usual — this file may be large.'; label.setAttribute('role', error ? 'alert' : 'status'); label.removeAttribute('aria-hidden'); }
  if (!overlay.querySelector('a')) {
    const link = document.createElement('a'); link.textContent = 'Open original'; link.href = source; link.target = '_blank'; link.rel = 'noopener noreferrer'; overlay.append(link);
  }
}
export function failViewerLoading() { notice(true); }

export function isViewerLoading() { return Boolean(overlay); }

export function showViewerLoading() {
  if (overlay || typeof document === 'undefined') return;
  cancelled = failed = watching = false;
  cancelEngine = undefined;
  originPath = location.pathname + location.search;
  document.documentElement.classList.add('viewer-opening');
  overlay = document.createElement('div');
  overlay.className = 'viewer-loading-overlay';
  overlay.innerHTML = `<div class="logo-loader" role="status" aria-label="Opening document…"><span class="logo-loader-ring" aria-hidden="true"></span><img class="logo-loader-image" src="${logo.url}" alt="" aria-hidden="true"></div><p class="pdf-loading-text" aria-hidden="true">PDF Loading</p>`;
  document.body.appendChild(overlay);
  const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Close'; close.onclick = event => { event.preventDefault(); event.stopImmediatePropagation(); cancelViewerLoading(); }; overlay.append(close);
  window.addEventListener('popstate', back);
  window.addEventListener('pagehide', back);
  window.addEventListener('keydown', key);
  safety = window.setTimeout(() => notice(false), 20_000);
  poll = window.setInterval(() => { navigation(); if (overlay && watching && !failed && readerIsReady(document)) hideViewerLoading(true); }, 250);
}

export function hideViewerLoading(keepCancellation = false) {
  if (poll && !keepCancellation) window.clearInterval(poll);
  if (safety) window.clearTimeout(safety);
  if (!keepCancellation) poll = undefined;
  safety = undefined;
  overlay?.remove();
  overlay = undefined;
  document.documentElement.classList.remove('viewer-opening');
  if (!keepCancellation) {
    window.removeEventListener('popstate', back);
    window.removeEventListener('pagehide', back);
    window.removeEventListener('keydown', key);
  }
}

// Hand off to the plugin's native preloader, not a second PDF rendering timer.
export function hideViewerLoadingWhenReady() {
  watching = true;
  if (!failed && readerIsReady(document)) hideViewerLoading(true);
}

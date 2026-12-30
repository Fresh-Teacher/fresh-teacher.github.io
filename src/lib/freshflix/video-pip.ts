import { useSyncExternalStore } from 'react';
import type { MediaPlayerInstance } from '@vidstack/react';

type DocumentPipWindow = Window & { documentPictureInPicture?: { requestWindow: (options: { width: number; height: number }) => Promise<Window> } };
let host: HTMLElement | null = null;
let player: MediaPlayerInstance | null = null;
let pip: Window | null = null;
let anchor: Comment | null = null;
let pending = false;
let generation = 0;
const listeners = new Set<() => void>();
const emit = () => { for (const listener of listeners) listener(); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useExternalVideoWindow = () => useSyncExternalStore(subscribe, () => Boolean(pip), () => false);
export const supportsDocumentPip = () => typeof window !== 'undefined' && Boolean((window as DocumentPipWindow).documentPictureInPicture);

// Return React's DOM to its original parent before React removes or replaces it.
function restoreHost() {
  if (anchor?.parentNode && host) anchor.parentNode.insertBefore(host, anchor);
  anchor?.remove();
  anchor = null;
  pip = null;
  emit();
}
export function exitExternalVideoWindow() {
  generation++;
  pending = false;
  const external = pip;
  restoreHost();
  external?.close();
}
export function stopVideoPresentation() {
  // Exit before destruction: provider cleanup alone can leave an orphaned OS window.
  player?.pause();
  if (player?.state.pictureInPicture) void player.exitPictureInPicture().catch(() => {});
  if (typeof document !== 'undefined' && document.pictureInPictureElement) {
    void document.exitPictureInPicture().catch(() => {});
  }
  exitExternalVideoWindow();
}
export function registerVideoHost(element: HTMLElement) {
  host = element;
  return () => { if (host !== element) return; stopVideoPresentation(); host = null; };
}
export function registerPresentationPlayer(instance: MediaPlayerInstance) {
  player = instance;
  return () => {
    if (player !== instance) return;
    // A source change should not close a document PiP window containing the same host.
    if (instance.state.pictureInPicture) void instance.exitPictureInPicture().catch(() => {});
    player = null;
  };
}
export async function toggleExternalVideoWindow() {
  if (pip) { exitExternalVideoWindow(); return; }
  const api = (window as DocumentPipWindow).documentPictureInPicture;
  const element = host;
  if (!api || !element || pending) return;
  pending = true;
  const request = ++generation;
  try {
    const external = await api.requestWindow({ width: 380, height: 270 });
    if (request !== generation || host !== element || !element.isConnected) { external.close(); return; }
    if (player?.state.pictureInPicture) await player.exitPictureInPicture();
    const paused = player?.paused ?? true;
    // Keep exactly one media/provider tree. Never copy a video or capture its stream.
    for (const style of document.querySelectorAll('style, link[rel="stylesheet"]')) {
      const copy = style.cloneNode(true);
      if (copy instanceof HTMLLinkElement && style instanceof HTMLLinkElement) copy.href = style.href;
      external.document.head.append(copy);
    }
    external.document.title = 'FreshFlix — Picture in Picture';
    anchor = document.createComment('persistent-video-home');
    element.before(anchor);
    pip = external;
    external.document.body.append(element);
    external.addEventListener('pagehide', () => { if (pip === external) restoreHost(); }, { once: true });
    emit();
    // Adoption can pause a native video; restore the user's actual playback state.
    if (!paused) void player?.play().catch(() => {});
  } finally {
    if (request === generation) pending = false;
  }
}

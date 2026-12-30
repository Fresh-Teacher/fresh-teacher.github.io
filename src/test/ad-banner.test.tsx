import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ enabled: true, callbacks: [] as (() => void)[], resize: [] as (() => void)[] }));
vi.mock('@/lib/adsense', () => ({
  adsenseEnabled: true,
  ensureAdsenseScript: () => document.getElementById('ft-adsense'),
}));
vi.mock('@/lib/manual-ads', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/manual-ads')>(),
  shouldRequestManualAd: () => state.enabled,
}));
import { AdBanner } from '@/components/ad-banner';

beforeEach(() => {
  state.enabled = true; state.callbacks = []; state.resize = [];
  const script = document.createElement('script'); script.id = 'ft-adsense'; document.head.append(script);
  window.adsbygoogle = { push: vi.fn() };
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) { state.callbacks.push(() => callback([{ isIntersecting: true }])); }
    observe() {} disconnect() {}
  });
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { state.resize.push(callback); }
    observe() {} disconnect() {}
  });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 320 } as DOMRect);
});
afterEach(() => { cleanup(); document.getElementById('ft-adsense')?.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('shared visible ad requests', () => {
  it('requests an eager document ad immediately and only once', () => {
    render(<AdBanner placement="document" identity="document-actions" eager />);
    expect(window.adsbygoogle?.push).toHaveBeenCalledOnce();
    expect(state.callbacks).toHaveLength(0);
    act(() => { state.resize[0]?.(); document.getElementById('ft-adsense')?.dispatchEvent(new Event('load')); });
    expect(window.adsbygoogle?.push).toHaveBeenCalledOnce();
  });
  it('keeps the bottom document ad scroll-triggered', () => {
    render(<AdBanner placement="document" identity="document-bottom" />);
    expect(window.adsbygoogle?.push).not.toHaveBeenCalled();
    act(() => state.callbacks[0]?.());
    expect(window.adsbygoogle?.push).toHaveBeenCalledOnce();
  });
  it('waits for width before requesting an eager ad', () => {
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue({ width: 0 } as DOMRect);
    render(<AdBanner placement="document" identity="document-actions" eager />);
    expect(window.adsbygoogle?.push).not.toHaveBeenCalled();
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue({ width: 320 } as DOMRect);
    act(() => state.resize[0]?.());
    expect(window.adsbygoogle?.push).toHaveBeenCalledOnce();
  });
  it('does not request eager ads in previews', () => {
    state.enabled = false;
    render(<AdBanner placement="document" identity="preview-actions" eager />);
    expect(window.adsbygoogle?.push).not.toHaveBeenCalled();
  });
  it('queues only near the viewport, once despite observer and script callbacks', () => {
    render(<AdBanner placement="catalog" identity="radio" />);
    expect(window.adsbygoogle?.push).not.toHaveBeenCalled();
    act(() => { state.callbacks[0]?.(); state.callbacks[0]?.(); state.resize[0]?.(); document.getElementById('ft-adsense')?.dispatchEvent(new Event('load')); });
    expect(window.adsbygoogle?.push).toHaveBeenCalledOnce();
  });
  it('uses a new physical ad and request after navigation', () => {
    const view = render(<AdBanner placement="catalog" identity="page-one" />);
    const original = view.container.querySelector('ins');
    act(() => state.callbacks[0]?.());
    view.rerender(<AdBanner placement="catalog" identity="page-two" />);
    expect(view.container.querySelector('ins')).not.toBe(original);
    act(() => state.callbacks[1]?.());
    expect(window.adsbygoogle?.push).toHaveBeenCalledTimes(2);
  });
  it('recovers a visible container that originally had no width', () => {
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue({ width: 0 } as DOMRect);
    render(<AdBanner placement="document" identity="movie" />);
    act(() => state.callbacks[0]?.());
    expect(window.adsbygoogle?.push).not.toHaveBeenCalled();
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue({ width: 320 } as DOMRect);
    act(() => state.resize[0]?.());
    expect(window.adsbygoogle?.push).toHaveBeenCalledOnce();
  });
  it('does not queue previews', () => {
    state.enabled = false;
    render(<AdBanner placement="catalog" identity="preview" />);
    expect(state.callbacks).toHaveLength(0);
    expect(window.adsbygoogle?.push).not.toHaveBeenCalled();
  });
});

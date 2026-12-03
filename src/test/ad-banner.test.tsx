import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdBanner } from '@/components/ad-banner';

let intersect: IntersectionObserverCallback | undefined;
let push = vi.fn();

beforeEach(() => {
  vi.stubGlobal('location', { hostname: 'fresh-teacher.github.io', pathname: '/p7.html' });
  vi.stubEnv('VITE_ENABLE_ADSENSE', 'true');
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: IntersectionObserverCallback) { intersect = callback; }
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 360, top: 0, bottom: 90 } as DOMRect);
  push = vi.fn();
  window.adsbygoogle = { push };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  document.getElementById('ft-adsense')?.remove();
  document.getElementById('freshflix-adsense')?.remove();
  delete window.adsbygoogle;
  intersect = undefined;
});

function visible() {
  intersect?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
}

describe('manual unit lifecycle', () => {
  it('requests a visible unit exactly once when reusing the FreshFlix script', () => {
    const script = document.createElement('script');
    script.id = 'freshflix-adsense';
    document.head.appendChild(script);
    render(<AdBanner placement="catalog" identity="p7-page1" />);
    visible();
    script.dispatchEvent(new Event('load'));
    visible();
    expect(push).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll('#ft-adsense, #freshflix-adsense')).toHaveLength(1);
  });
  it('does not request the homepage unit behind the closed door', () => {
    const view = render(<AdBanner placement="catalog" identity="home" active={false} />);
    visible();
    expect(push).not.toHaveBeenCalled();
    expect(document.getElementById('ft-adsense')).toBeNull();
    view.rerender(<AdBanner placement="catalog" identity="home" active />);
    visible();
    expect(push).toHaveBeenCalledTimes(1);
  });
  it('skips hidden reader units even when the observer reports visibility', () => {
    render(<div inert><AdBanner placement="document" identity="reader" /></div>);
    visible();
    expect(push).not.toHaveBeenCalled();
  });
  it('retries a rejected push when the script becomes ready', () => {
    push.mockImplementationOnce(() => { throw new Error('Not ready'); });
    render(<AdBanner placement="document" identity="reader-retry" />);
    visible();
    document.getElementById('ft-adsense')?.dispatchEvent(new Event('load'));
    visible();
    expect(push).toHaveBeenCalledTimes(2);
  });
});
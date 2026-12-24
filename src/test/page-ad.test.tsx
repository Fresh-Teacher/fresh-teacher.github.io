import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
const location = vi.hoisted(() => ({ pathname: '/radio/live', searchStr: '?country=Uganda' }));
vi.mock('@tanstack/react-router', () => ({ useLocation: ({ select }: { select: (value: typeof location) => string }) => select(location) }));
vi.mock('@/components/ad-banner', () => ({ AdBanner: ({ identity }: { identity: string }) => <div data-testid="slot" data-identity={identity} /> }));
import { PageAd } from '@/components/page-ad';
afterEach(cleanup);
describe('navigation ad identity', () => {
  it('keeps a slot stable during filter typing rather than refreshing ads', () => {
    location.pathname = '/radio/live'; location.searchStr = '?country=Uganda';
    const view = render(<PageAd />);
    const slot = view.getByTestId('slot');
    expect(slot).toHaveAttribute('data-identity', '/radio/live:1:catalog');
    location.searchStr = '?country=Uganda&q=CBS';
    view.rerender(<PageAd />);
    expect(slot).toHaveAttribute('data-identity', '/radio/live:1:catalog');
  });
  it('changes identity for a different page or content address', () => {
    location.pathname = '/radio/artists'; location.searchStr = '?page=1';
    const view = render(<PageAd />);
    location.searchStr = '?page=2'; view.rerender(<PageAd />);
    expect(view.getByTestId('slot')).toHaveAttribute('data-identity', '/radio/artists:2:catalog');
    location.pathname = '/radio/song/live-radio/cbs-emmanduso'; location.searchStr = '';
    view.rerender(<PageAd placement="document" />);
    expect(view.getByTestId('slot')).toHaveAttribute('data-identity', '/radio/song/live-radio/cbs-emmanduso:1:document');
  });
  it('never adds an ad-only placement to legal pages', () => {
    location.pathname = '/radio/privacy'; location.searchStr = '';
    const view = render(<PageAd />);
    expect(view.queryByTestId('slot')).toBeNull();
  });
});

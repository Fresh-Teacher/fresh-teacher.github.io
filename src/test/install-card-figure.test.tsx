import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { InstallCard, LibraryShare } from '@/components/navigation/install-card';
import { cloudflareAssetUrl } from '@/lib/cloudflare-media';

// jsdom ships neither PointerEvent nor the pointer-capture helpers Radix calls.
const globals = globalThis as Record<string, unknown>;
if (!('PointerEvent' in globals)) globals['PointerEvent'] = globals['MouseEvent'];
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.setPointerCapture ??= () => {};
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

const routerMock = vi.hoisted(() => ({ navigate: vi.fn(), history: { back: vi.fn() } }));
const location = vi.hoisted(() => ({ pathname: '/' }));

vi.mock('@tanstack/react-router', () => ({
  useRouter: () => routerMock,
  useRouterState: ({ select }: { select: (state: { status: string }) => unknown }) => select({ status: 'idle' }),
  Link: ({ to, children, ...props }: { to: string; children?: unknown } & Record<string, unknown>) => <a href={to} {...props}>{children as never}</a>,
  useLocation: ({ select }: { select: (value: typeof location) => string }) => select(location),
}));

const pointer = JSON.parse(readFileSync(resolve(process.cwd(), 'src/assets/install-card-mascot.webp.asset.json'), 'utf8')) as {
  url: string; content_type: string; size: number;
};

const openCard = () => {
  // The app bar has no install entry point, so the card is opened the way the app itself opens it.
  render(<InstallCard open onClose={vi.fn()} />);
};

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); location.pathname = '/'; window.history.replaceState({}, '', '/'); localStorage.clear(); });

describe('Install card mascot picture', () => {
  it('shows the mascot inside the install card', () => {
    openCard();
    const figure = screen.getByRole('img', { name: 'Fresh App mascot holding a phone' });
    expect(figure).toBeInTheDocument();
    expect(figure.getAttribute('src')).toBe(cloudflareAssetUrl(pointer.url));
  });

  it('ships the mascot as a lightweight external WebP pointer', () => {
    expect(pointer.content_type).toBe('image/webp');
    expect(pointer.size).toBeGreaterThan(0);
    expect(pointer.size).toBeLessThan(40_000);
    expect(pointer.url).toMatch(/^https:\/\/raw\.githubusercontent\.com\/Fresh-Teacher\/Assets\/main\/public\/local-media\//);
  });
});

describe('Install card library sharing', () => {
  it('stays closed after a swipe and opens on the next completed tap', () => {
    render(<LibraryShare />);
    const trigger = screen.getByRole('button', { name: 'Share the Fresh Teacher’s Library' });
    fireEvent.pointerDown(trigger, { button: 0, pointerType: 'touch' });
    fireEvent.pointerCancel(trigger, { pointerType: 'touch' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    fireEvent.pointerDown(trigger, { button: 0, pointerType: 'touch' });
    fireEvent.pointerUp(trigger, { button: 0, pointerType: 'touch' });
    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });
  const openMenu = async () => {
    render(<LibraryShare />);
    const trigger = screen.getByRole('button', { name: 'Share the Fresh Teacher’s Library' });
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, bubbles: true, cancelable: true });
    fireEvent.click(trigger, { button: 0, ctrlKey: false, bubbles: true, cancelable: true });
    return screen.findByRole('menu');
  };
  const intro = 'Hello, visit Fresh Teacher’s Library to access thousands of free educational materials like Lesson Notes, Schemes of Work, Past Papers, Holiday Packages and many other educational materials.\n\nFollow this link to visit it now:';

  it('opens the same share options as the document page', async () => {
    await openMenu();
    for (const name of ['Share link', 'WhatsApp', 'Gmail / Email', 'Facebook', 'X', 'Telegram']) expect(screen.getByRole('menuitem', { name })).toBeInTheDocument();
  });

  it('shares the library invitation with the homepage link on WhatsApp', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    window.history.replaceState({}, '', '/doc/example');
    await openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'WhatsApp' }));
    const shared = new URL(String(open.mock.calls[0]?.[0]));
    expect(shared.searchParams.get('text')).toBe(`${intro}\n${window.location.origin}/`);
  });
});

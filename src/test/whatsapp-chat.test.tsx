import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// The chat picks its number from the route, so the test drives the route directly.
const location = vi.hoisted(() => ({ pathname: '/' }));

vi.mock('@tanstack/react-router', () => ({
  useLocation: ({ select }: { select: (value: typeof location) => string }) => select(location),
  useRouterState: ({ select }: { select: (state: { status: string }) => unknown }) => select({ status: 'idle' }),
  Link: ({ to, children, ...props }: { to: string; children?: unknown } & Record<string, unknown>) => <a href={to} {...props}>{children as never}</a>,
}));

import { WhatsAppChat } from '@/components/whatsapp-chat';

afterEach(() => { cleanup(); location.pathname = '/'; });

const sendHref = () => String(screen.getByRole('button', { name: 'Send message on WhatsApp' }).getAttribute('href'));
const typeMessage = () => fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Hello' } });

describe('WhatsApp chat contact number', () => {
  it('sends library messages to +256750687790', () => {
    location.pathname = '/';
    render(<WhatsAppChat />);
    typeMessage();
    expect(sendHref()).toContain('phone=+256750687790');
  });

  it('sends FreshFlix messages to +256786812837', () => {
    location.pathname = '/freshflix';
    render(<WhatsAppChat />);
    typeMessage();
    expect(sendHref()).toContain('phone=+256786812837');
  });

  it('keeps the FreshFlix number on movie pages', () => {
    location.pathname = '/freshflix/movie/123';
    render(<WhatsAppChat />);
    typeMessage();
    expect(sendHref()).toContain('phone=+256786812837');
  });

  it('re-points the number when the section changes without a remount', () => {
    location.pathname = '/';
    const view = render(<WhatsAppChat />);
    typeMessage();
    expect(sendHref()).toContain('phone=+256750687790');
    location.pathname = '/freshflix';
    view.rerender(<WhatsAppChat />);
    expect(sendHref()).toContain('phone=+256786812837');
  });
});

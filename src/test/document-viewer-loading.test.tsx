import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DocumentViewer } from '@/components/document-viewer';

afterEach(() => { cleanup(); vi.useRealTimers(); });
const item = { title: 'Large PDF', pdfUrl: 'https://example.com/large.pdf', description: '', price: '' };
it('keeps a slow PDF loading after 20 seconds and lets the user close it', async () => {
  vi.useFakeTimers(); render(<DocumentViewer item={item} />);
  await act(async () => { vi.advanceTimersByTime(19999); });
  expect(screen.queryByText(/Taking longer/)).toBeNull();
  await act(async () => { vi.advanceTimersByTime(1); });
  expect(screen.getByText('Taking longer than usual — this file may be large.')).toBeVisible();
  expect(screen.getByRole('status', { name: 'Loading document…' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));
  expect(screen.getByText('Document preview closed.')).toBeVisible();
  expect(document.querySelector('iframe')).toBeNull();
});
it('stops spinning on an error sent by its own reader, not an unrelated frame', async () => {
  vi.useFakeTimers(); render(<DocumentViewer item={item} />);
  const frame = document.querySelector('iframe');
  if (!frame) throw new Error('Reader missing');
  await act(async () => { window.dispatchEvent(new MessageEvent('message', { source: frame.contentWindow, data: { type: 'sharebility:error' } })); });
  expect(screen.getByRole('alert')).toHaveTextContent("Couldn't open this document.");
  expect(screen.queryByRole('status', { name: 'Loading document…' })).toBeNull();
});
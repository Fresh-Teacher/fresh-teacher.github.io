import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DocumentDownload } from '@/components/document-actions';
import { downloadAvailable, downloadFile } from '@/lib/file-download';

vi.mock('@/lib/file-download', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/file-download')>(), downloadFile: vi.fn() }));
const item = { title: 'Lesson', pdfUrl: 'https://fresh-teacher.github.io/lesson.pdf', description: '', price: '' };
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it('processes once, reports handoff rather than completion, and resets after four seconds', async () => {
  vi.useFakeTimers();
  let finish!: (value: boolean) => void;
  vi.mocked(downloadFile).mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  render(<DocumentDownload item={item} />);
  const button = screen.getByRole('button', { name: 'Download Lesson' });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(button).toBeDisabled();
  expect(button).toHaveTextContent('Processing…');
  expect(downloadFile).toHaveBeenCalledTimes(1);
  expect(downloadFile).toHaveBeenCalledWith(item.pdfUrl, true, 'Lesson', true);
  await act(async () => finish(true));
  expect(button).toHaveTextContent('Download started');
  expect(button).not.toBeDisabled();
  act(() => vi.advanceTimersByTime(4000));
  expect(button).toHaveTextContent(/^Download$/);
});

it.each(['missing', 'exception'])('keeps a retryable failure and original link for %s', async reason => {
  if (reason === 'missing') vi.mocked(downloadFile).mockResolvedValue(false);
  else vi.mocked(downloadFile).mockRejectedValue(new Error('handoff failed'));
  render(<DocumentDownload item={item} />);
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Download Lesson' })));
  expect(screen.getByRole('button', { name: 'Download Lesson' })).toHaveTextContent('Download failed');
  expect(screen.getByRole('link', { name: 'Open original file' })).toHaveAttribute('href', item.pdfUrl);
});

it.each([404, 410, 500, 502])('rejects a confirmed unavailable file (%s) using HEAD only', async status => {
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status }));
  vi.stubGlobal('fetch', fetch);
  expect(await downloadAvailable(item.pdfUrl)).toBe(false);
  expect(fetch).toHaveBeenCalledWith(item.pdfUrl, expect.objectContaining({ method: 'HEAD', signal: expect.any(AbortSignal) }));
});
it.each([200, 401, 403, 405, 429])('leaves handoff available for allowed or inconclusive status %s', async status => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })));
  expect(await downloadAvailable(item.pdfUrl)).toBe(true);
});
it('rejects an HTML error page instead of claiming a document handoff', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { headers: { 'content-type': 'text/html' } })));
  expect(await downloadAvailable(item.pdfUrl)).toBe(false);
});
it('lets blocked CORS and timeout checks fall back to the browser', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  expect(await downloadAvailable(item.pdfUrl)).toBe(true);
});

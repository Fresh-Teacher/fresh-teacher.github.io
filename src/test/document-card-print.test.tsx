import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DocumentCardPrint } from '@/components/document-actions';
import { forgetDocumentFormats, rememberDocumentFormat } from '@/lib/document-delivery-format';
import type { ResourceRecord } from '@/lib/resources';

const mocks = vi.hoisted(() => ({ print: vi.fn() }));
vi.mock('@/lib/document-print', () => ({ printDocument: mocks.print }));
const item: ResourceRecord = { title: 'Lesson', pdfUrl: 'https://fresh-teacher.github.io/lesson.pdf', description: '', price: '' };
afterEach(() => { cleanup(); forgetDocumentFormats(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it('shows Print for PDFs and unknown links without requesting any files', () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const view = render(<DocumentCardPrint item={item} />);
  expect(screen.getByRole('button', { name: 'Print Lesson' })).toBeTruthy();
  view.rerender(<DocumentCardPrint item={{ ...item, pdfUrl: 'https://fresh-teacher.github.io/view?key=lesson' }} />);
  expect(screen.getByRole('button', { name: 'Print Lesson' })).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
  expect(mocks.print).not.toHaveBeenCalled();
});

it('hides Print for known office files, archives and video links', () => {
  const view = render(<DocumentCardPrint item={item} />);
  for (const url of ['https://fresh-teacher.github.io/lesson.docx', 'https://fresh-teacher.github.io/lesson.pptx', 'https://fresh-teacher.github.io/lesson.xlsx', 'https://fresh-teacher.github.io/lesson.zip', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ']) {
    view.rerender(<DocumentCardPrint item={{ ...item, pdfUrl: url }} />);
    expect(screen.queryByRole('button', { name: 'Print Lesson' })).toBeNull();
  }
});

it('uses previously verified formats for extensionless links', () => {
  const source = 'https://fresh-teacher.github.io/view?key=lesson';
  rememberDocumentFormat(source, new Headers({ 'content-type': 'application/msword' }));
  const view = render(<DocumentCardPrint item={{ ...item, pdfUrl: source }} />);
  expect(screen.queryByRole('button', { name: 'Print Lesson' })).toBeNull();
  rememberDocumentFormat(source, new Headers({ 'content-type': 'application/pdf' }));
  view.rerender(<DocumentCardPrint item={{ ...item, pdfUrl: source }} />);
  expect(screen.getByRole('button', { name: 'Print Lesson' })).toBeTruthy();
});

it('calls the existing print flow only after a tap and offers its fallback', async () => {
  mocks.print.mockResolvedValue({ url: item.pdfUrl, dialogRequested: false });
  render(<DocumentCardPrint item={item} />);
  fireEvent.click(screen.getByRole('button', { name: 'Print Lesson' }));
  await waitFor(() => expect(mocks.print).toHaveBeenCalledWith(item));
  expect(await screen.findByRole('link', { name: 'open PDF to print' })).toHaveAttribute('href', item.pdfUrl);
});
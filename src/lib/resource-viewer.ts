import { toast } from 'sonner';
import { openPrintPdf, printPdf } from './document-print';
import type { ResourceRecord } from './resources';
import { convertedPdfUrl } from './converted-documents';
import { testDocumentDownloadUrl, testDocumentPreviewUrl } from './test-document-proxy';
import media from '@/data/resource-media.json';
import { downloadLink } from './download-file';
import { cancelViewerLoading, configureViewerLoading, failViewerLoading, hideViewerLoadingWhenReady, setViewerCancellation, viewerWasCancelled } from './viewer-loading';
import { resolveDocumentUrl } from './cloudflare-documents';

let currentDownload: { url: string; name: string } | undefined;
let downloadListener = false;

function installDownloadHandler() {
  if (downloadListener) return;
  downloadListener = true;
  const handle = (event: Event) => {
    const target = event.target as Element | null;
    const print = target?.closest?.('[data-name="btnPrint"]');
    if ((!print && !target?.closest?.('[data-name="btnDownloadPdf"]')) || !currentDownload) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    if (event.type !== 'click' && event.type !== 'touchend') return;
    const { url, name } = currentDownload;
    if (print) {
      void printPdf(url, name).then(result => {
        toast.info('If no print dialog appears, open the PDF and use its Print option.', { action: { label: 'Open PDF', onClick: () => openPrintPdf(result.url) } });
      }).catch(() => toast.error('Printing is unavailable. Open the PDF in a compatible viewer to print it.'));
    } else downloadLink(testDocumentDownloadUrl(url, name), name);
  };
  for (const type of ['touchend', 'click']) document.addEventListener(type, handle, true);
}

function pdfFileName(item: ResourceRecord, url: string) {
  let base = item.title?.trim() || url.substring(url.lastIndexOf('/') + 1).split('?')[0] || 'document';
  try { base = decodeURIComponent(base); } catch { /* keep source name */ }
  base = base.replace(/\.(pdf|docx?|pptx?|xlsx?)$/i, '').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'document';
  return `${base}.pdf`;
}

let loading: Promise<void> | undefined;

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); reject(new Error('The file viewer could not load.')); };
    document.body.appendChild(script);
  });
}

export async function openResourceViewer(element: HTMLElement, item: ResourceRecord, allowPageExport = false) {
  configureViewerLoading(item.pdfUrl);
  try { await openViewer(element, item, allowPageExport); hideViewerLoadingWhenReady(); }
  catch { if (!viewerWasCancelled()) failViewerLoading(); }
}

// Warm the viewer engine ahead of a tap so View opens without waiting on script downloads.
export function preloadResourceViewer() {
  if (!loading) {
    loading = loadScript('/resource-source/js/jquery.js')
      .then(() => loadScript('/resource-source/js/flipbook.min.js'))
      .then(() => loadScript('/reader-lifecycle.js'))
      .catch(error => { loading = undefined; throw error; });
  }
  return loading;
}

async function openViewer(element: HTMLElement, item: ResourceRecord, _allowPageExport: boolean) {
  await preloadResourceViewer();
  if (viewerWasCancelled() || !element.isConnected) return;
  const jquery = (window as unknown as { jQuery?: (node: HTMLElement) => { flipBook: (options: Record<string, unknown>) => unknown; trigger: (event: string) => void; off?: (events: string) => void } }).jQuery;
  if (!jquery) throw new Error('The file viewer is unavailable.');
  const button = jquery(element);
  const pdfUrl = convertedPdfUrl(item.pdfUrl) ?? await resolveDocumentUrl(item.pdfUrl);
  if (viewerWasCancelled() || !element.isConnected) return;
  currentDownload = { url: pdfUrl, name: pdfFileName(item, pdfUrl) };
  installDownloadHandler();
  if (!element.dataset['viewerReady']) {
    const engine = button.flipBook({
      pdfUrl: testDocumentPreviewUrl(pdfUrl), lightBox: true, layout: 3, lightboxBackground: getComputedStyle(document.documentElement).getPropertyValue('--muted').trim(),
      currentPage: { vAlign: 'bottom', hAlign: 'left', title: 'Go to page' },
      btnFirst: { enabled: true, title: 'First page', hideOnMobile: true }, btnLast: { enabled: true, title: 'Last page', hideOnMobile: true },
      btnSearch: { enabled: true, title: 'Search document' }, btnSelect: { enabled: false },
      btnShare: { enabled: false }, btnPrint: { enabled: true, title: 'Print PDF' }, btnDownloadPages: { enabled: false },
      btnDownloadPdf: { enabled: true, title: 'Download PDF', icon: 'fa-download', icon2: 'file_download', hideOnMobile: false, url: pdfUrl, forceDownload: false },
      printMenu: false,
      btnBookmark: { enabled: false },
      btnColor: 'rgb(255,120,60)', sideBtnColor: 'rgb(255,120,60)', sideBtnSize: 60,
      sideBtnBackground: 'rgba(0,0,0,.7)', sideBtnRadius: 60,
      btnSound: { enabled: true, hideOnMobile: false, vAlign: 'top', hAlign: 'left' }, btnAutoplay: { enabled: true, title: 'Autoplay', hideOnMobile: false, vAlign: 'top', hAlign: 'left' },
      assets: {
        preloader: media['images/preloader.jpg'], overlay: media['images/overlay.png'],
        flipMp3: media['mp3/turnPage.mp3'], spinner: media['images/spinner.gif'],
      },
    }) as { cancelDocument?: () => void; dispose?: () => void; lightboxEnd?: () => void; disposed?: boolean; lightbox?: { overlay?: { remove: () => void } }; wrapper?: { remove: () => void } } | undefined;
    if (engine?.lightboxEnd) {
      const end = engine.lightboxEnd.bind(engine);
      engine.lightboxEnd = () => { if (engine.disposed) return; end(); cancelViewerLoading(); };
    }
    const failure = (event: Event) => { if ((event as CustomEvent).detail === engine) failViewerLoading(); };
    window.addEventListener('reader:error', failure);
    setViewerCancellation(() => {
      window.removeEventListener('reader:error', failure);
      button.off?.('tap click');
      if (engine) { engine.disposed = true; engine.cancelDocument?.(); engine.dispose?.(); engine.lightbox?.overlay?.remove(); engine.wrapper?.remove(); }
      document.body.classList.remove('flipbook-overflow-hidden'); document.documentElement.classList.remove('flipbook-overflow-hidden');
      delete element.dataset['viewerReady'];
    });
    element.dataset['viewerReady'] = 'true';
    button.trigger('click');
  }
}
import { responseDocumentExtension } from '@/lib/document-delivery-format';
import { readerIsReady, readerReadyScript } from '@/lib/reader-readiness';
import { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Maximize, Minimize, RotateCcw, Rows3 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { documentViewer } from '@/lib/document-viewer';
import { downloadFile } from '@/lib/file-download';
import { flipbookOptions, type ReadingMode } from '@/lib/flipbook-options';
import { resourceTitle, type ResourceRecord } from '@/lib/resources';
import { LogoLoader, useLoadingIndicator } from './logo-loader';
import media from '@/data/resource-media.json';
import { DocumentDownload } from './document-actions';
import { dispositionFilename } from '@/lib/test-document-proxy';
import { documentExtension } from '@/lib/document-formats';
import { cloudflareDocumentUrl, resolveDocumentUrl } from '@/lib/cloudflare-documents';

export function DocumentViewer({ item }: { item: ResourceRecord }) {
  const [delivery, setDelivery] = useState<{ source: string; url: string } | null>(null);
  const deliveryUrl = delivery?.source === item.pdfUrl ? delivery.url : item.pdfUrl;
  // The reader waits for the storage check so a document never starts loading twice.
  const settled = delivery?.source === item.pdfUrl || !cloudflareDocumentUrl(item.pdfUrl);
  const initialViewer = documentViewer(item.pdfUrl, deliveryUrl);
  const [resolved, setResolved] = useState<{ url: string; viewer: ReturnType<typeof documentViewer> } | null>(null);
  const viewer = resolved?.url === deliveryUrl ? resolved.viewer : initialViewer;
  useEffect(() => {
    let active = true;
    void resolveDocumentUrl(item.pdfUrl, undefined, 4000).then(url => { if (active) setDelivery({ source: item.pdfUrl, url }); });
    return () => { active = false; };
  }, [item.pdfUrl]);
  const librarySource = initialViewer.kind === 'library' ? initialViewer.src : '';
  useEffect(() => {
    if (!librarySource) return;
    const controller = new AbortController();
    void fetch(librarySource, { method: 'HEAD', signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Library source unavailable');
      const filename = dispositionFilename(response.headers.get('content-disposition')) ?? '';
      const extension = responseDocumentExtension(response.headers) || documentExtension(`https://library.invalid/${encodeURIComponent(filename)}`);
      const next = response.headers.get('content-type')?.split(';')[0] === 'application/pdf'
        ? { kind: 'pdf' as const, src: librarySource }
        : { kind: 'download' as const, format: extension.toUpperCase() || 'Original' };
      setResolved({ url: deliveryUrl, viewer: next });
    }).catch(() => { if (!controller.signal.aborted) setResolved({ url: deliveryUrl, viewer: { kind: 'download', format: 'Original' } }); });
    return () => controller.abort();
  }, [item.pdfUrl, deliveryUrl, librarySource]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<ReadingMode>('book');
  const [revision, setRevision] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [closed, setClosed] = useState(false);
  const [slow, setSlow] = useState(false);
  const [failures, setFailures] = useState<Partial<Record<ReadingMode, boolean>>>({});
  // Lazy dual caching: a mode's viewer mounts on first use, then stays alive (hidden) so switching is instant.
  const [mounted, setMounted] = useState<ReadingMode[]>(['book']);
  const [ready, setReady] = useState<Partial<Record<ReadingMode, boolean>>>({});
  const reader = useRef<HTMLDivElement>(null);
  const frames = useRef<Partial<Record<ReadingMode, HTMLIFrameElement | null>>>({});
  const ownsSource = (source: MessageEventSource | null) => Object.values(frames.current).some(f => f && f.contentWindow === source);
  const selectMode = (next: ReadingMode) => { setMode(next); setMounted(list => list.includes(next) ? list : [...list, next]); };
  useEffect(() => { setMounted([mode]); setReady({}); setFailures({}); setClosed(false); }, [revision, item.pdfUrl]); // eslint-disable-line react-hooks/exhaustive-deps
  const frameLoading = useLoadingIndicator(!ready[mode] && !failures[mode] && !closed);
  // A slow or large PDF is not an error and must never be marked ready by a timer.
  useEffect(() => {
    setSlow(false);
    if (ready[mode] || failures[mode] || closed) return;
    const timer = window.setTimeout(() => setSlow(true), 20000);
    return () => window.clearTimeout(timer);
  }, [mode, ready, failures, closed, revision]);
  useEffect(() => {
    if (ready[mode] || failures[mode] || closed) return;
    const current = mode;
    let interval = 0;
    const done = () => { setReady(value => ({ ...value, [current]: true })); window.clearInterval(interval); };
    const check = () => {
      try {
        const f = frames.current[current];
        const doc = f?.contentDocument;
        const win = f?.contentWindow as (Window & { __readerReady?: boolean }) | null;
        if (doc?.querySelector('[data-reader-error]') || /unavailable/i.test(doc?.getElementById('reader-status')?.textContent ?? '')) {
          setFailures(value => ({ ...value, [current]: true })); return;
        }
        if (win?.__readerReady || (doc && readerIsReady(doc))) done();
      } catch { /* Third-party Office previews are signalled by iframe onLoad. */ }
    };
    const onReady = (event: MessageEvent) => {
      if (event.source !== frames.current[current]?.contentWindow) return;
      const type = (event.data as { type?: unknown })?.type;
      if (type === 'sharebility:error') setFailures(value => ({ ...value, [current]: true }));
      else if (type === 'sharebility:ready') done();
    };
    window.addEventListener('message', onReady);
    check();
    // Ready message is the primary signal; a slow, self-cancelling poll is only a fallback.
    interval = window.setInterval(check, 250);
    return () => { window.removeEventListener('message', onReady); window.clearInterval(interval); };
  }, [mode, revision, item.pdfUrl, ready, failures, closed]);
  const downloadSource = viewer.kind === 'pdf' ? viewer.src : '';
  useEffect(() => {
    const change = () => setExpanded(document.fullscreenElement === reader.current);
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);
  useEffect(() => {
    if (viewer.kind !== 'text') return;
    const controller = new AbortController();
    void fetch(viewer.src, { signal: controller.signal }).then(response => { if (!response.ok) throw new Error(); return response.text(); }).then(setText).catch(() => { if (!controller.signal.aborted) setError('Preview unavailable. Please open or download the original file.'); });
    return () => controller.abort();
  }, [item.pdfUrl]);
  useEffect(() => {
    if (!downloadSource) return;
    const receive = (event: MessageEvent) => {
      if (!ownsSource(event.source)) return;
      const data = event.data as { type?: unknown; url?: unknown };
      if (data?.type !== 'sharebility:download' || data.url !== downloadSource) return;
      void downloadFile(item.pdfUrl, true, resourceTitle(item)).then(saved => {
        if (saved) toast.success('Download started');
        else {
          window.open(item.pdfUrl, '_blank', 'noopener,noreferrer');
          toast.error('The file could not be saved directly, so it opened in a new tab.');
        }
      });
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [downloadSource, item.pdfUrl]);
  const title = `Viewer for ${resourceTitle(item)}`;
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (reader.current?.requestFullscreen) await reader.current.requestFullscreen();
      else setExpanded(value => !value);
    } catch { setExpanded(value => !value); }
  };
  if (!settled) return <div className="document-reader"><div className="document-reader-frame"><div className="document-reader-loading"><LogoLoader label="Loading document…" /></div></div></div>;
  if (viewer.kind === 'library') return <p role="status">Checking the library file… <a href={item.pdfUrl} target="_blank" rel="noopener noreferrer">Open original file</a></p>;
  if (viewer.kind === 'video') return <section aria-label="Video lesson"><iframe className="document-viewer" title={title} src={viewer.src} loading="lazy" style={{ width: '100%', aspectRatio: '16 / 9', height: 'auto' }} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen /><p>If playback is unavailable here, <a href={viewer.watchUrl} target="_blank" rel="noopener noreferrer">watch on YouTube</a>.</p></section>;
  if (viewer.kind === 'pdf' || viewer.kind === 'office' || viewer.kind === 'google') {
    if (closed) return <section aria-label="Document preview closed"><p>Document preview closed.</p><Button variant="source" size="source" onClick={() => setRevision(value => value + 1)}>Reopen preview</Button><a href={item.pdfUrl} target="_blank" rel="noopener noreferrer">Open original</a></section>;
    const pdfSrc = viewer.kind === 'pdf' ? viewer.src : item.pdfUrl;
    const options = JSON.stringify({ ...flipbookOptions(pdfSrc), assets: { preloader: media['images/preloader.jpg'], overlay: media['images/overlay.png'], flipMp3: media['mp3/turnPage.mp3'], spinner: media['images/spinner.gif'] } }).replace(/</g, '\\u003c');
    const escapedUrl = pdfSrc.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const verticalHtml = `<!doctype html><html class="vertical-reader"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/viewer-frame.css"></head><body data-pdf-url="${escapedUrl}"><div id="reader-status" role="status">Loading document…</div><main id="reader" aria-label="Document pages"></main><script>document.body.dataset.pdfUrl=new URL(document.body.dataset.pdfUrl,parent.location.href).href;</script><script src="/resource-source/js/pdf.min.js"></script><script src="/reader-vertical.js"></script>${readerReadyScript}</body></html>`;
    const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/resource-source/css/flipbook.style.css"><link rel="stylesheet" href="/resource-source/css/font-awesome.css"><link rel="stylesheet" href="/viewer-frame.css"><style>.flipbook-preloader{visibility:hidden!important}</style></head><body><div id="reader"></div><script src="/resource-source/js/jquery.js"></script><script src="/resource-source/js/flipbook.min.js"></script><script src="/reader-lifecycle.js"></script><script>var downloadUrl=${JSON.stringify(pdfSrc).replace(/</g, '\\u003c')};var readerOptions=${options};readerOptions.pdfUrl=new URL(readerOptions.pdfUrl,parent.location.href).href;var readerEngine=jQuery('#reader').flipBook(readerOptions);window.addEventListener('pagehide',function(){readerEngine.disposed=true;if(readerEngine.cancelDocument)readerEngine.cancelDocument()}); function labelControls(){document.querySelectorAll('.flipbook-right-arrow,.flipbook-left-arrow').forEach(function(el){el.title=el.classList.contains('flipbook-right-arrow')?'Next page':'Previous page'});var input=document.querySelector('.flipbook-currentPageInput');if(input)input.setAttribute('aria-label','Go to page');document.querySelectorAll('[title]:not([data-accessible])').forEach(function(el){el.dataset.accessible='true';el.setAttribute('aria-label',el.title);if(el.matches('[title]')){el.setAttribute('role','button');el.tabIndex=0;el.addEventListener('keydown',function(event){if(event.key==='Enter'||event.key===' '){event.preventDefault();el.click();}})}})}function bindDownload(){var button=document.querySelector('span[data-name="btnDownloadPdf"]');if(!button||button.dataset.downloadBound)return;button.dataset.downloadBound='true';jQuery(button).off('touchend click').on('touchend click',function(event){event.preventDefault();event.stopPropagation();parent.postMessage({type:'sharebility:download',url:downloadUrl},'*')})}labelControls();bindDownload();new MutationObserver(function(){labelControls();bindDownload()}).observe(document.getElementById('reader'),{childList:true,subtree:true});</script>${readerReadyScript}</body></html>`;
    return <div ref={reader} className={`document-reader${expanded ? ' document-reader-expanded' : ''}`}>
      <div className="document-reader-toolbar" role="toolbar" aria-label="Document viewer controls">
        {viewer.kind === 'pdf' && <div className="document-reader-modes" role="group" aria-label="Reading mode">
          <Button variant="source" size="source" className="document-reader-control" title="Flipbook mode" aria-label="Flipbook mode" aria-pressed={mode === 'book'} onClick={() => selectMode('book')}><BookOpen size={18} /><span>Flipbook</span></Button>
          <Button variant="source" size="source" className="document-reader-control" title="Vertical scroll mode" aria-label="Vertical scroll mode" aria-pressed={mode === 'vertical'} onClick={() => selectMode('vertical')}><Rows3 size={18} /><span>Vertical</span></Button>
        </div>}
        <div className="document-reader-tools">
          <Button variant="source" size="source" className="document-reader-control" title="Reload preview" aria-label="Reload preview" onClick={() => setRevision(value => value + 1)}><RotateCcw size={18} /></Button>
          <Button asChild variant="source" size="source" className="document-reader-control" title="Open viewer in new tab"><a aria-label="Open viewer in new tab" href={viewer.src} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} /></a></Button>
          <Button variant="source" size="source" className="document-reader-control" title={expanded ? 'Exit fullscreen' : 'Fullscreen'} aria-label={expanded ? 'Exit fullscreen' : 'Fullscreen'} onClick={() => void fullscreen()}>{expanded ? <Minimize size={18} /> : <Maximize size={18} />}</Button>
        </div>
      </div>
      <div className="document-reader-frame">
        {viewer.kind !== 'pdf'
          ? <iframe ref={el => { frames.current.book = el; }} key={`office-${revision}`} className="document-viewer" title={title} src={viewer.src} allow="fullscreen" onLoad={() => setReady(value => ({ ...value, book: true }))} />
          : mounted.map(m => <iframe key={`${m}-${revision}`} ref={el => { frames.current[m] = el; }} className="document-viewer" title={title} hidden={m !== mode} aria-hidden={m !== mode} style={m !== mode ? { display: 'none' } : undefined} srcDoc={m === 'vertical' ? verticalHtml : html} allow="fullscreen" />)}
        {(frameLoading || failures[mode]) && <div className="document-reader-loading">
          {!failures[mode] && <LogoLoader label="Loading document…" />}
          <p className={slow || failures[mode] ? 'viewer-loading-notice' : 'pdf-loading-text'} role={failures[mode] ? 'alert' : 'status'}>{failures[mode] ? "Couldn't open this document." : slow ? 'Taking longer than usual — this file may be large.' : viewer.kind === 'pdf' ? 'PDF Loading' : 'Document Loading'}</p>
          {(slow || failures[mode]) && <a href={item.pdfUrl} target="_blank" rel="noopener noreferrer">Open original</a>}
          <Button variant="source" size="source" onClick={() => setClosed(true)}>Close preview</Button>
        </div>}
      </div>
      {viewer.kind !== 'pdf' && <p className="document-viewer-note">Preview unavailable? <a href={viewer.src} target="_blank" rel="noopener noreferrer">Open the viewer in a new tab</a> or <a href={item.pdfUrl} target="_blank" rel="noopener noreferrer">open the original file</a>.{viewer.kind === 'google' && ' Google may require sign-in or the owner’s permission; downloads may require confirmation.'}</p>}
    </div>;
  }
  if (viewer.kind === 'download') return <section aria-label="Original file access">
    <h2>{viewer.format} file</h2>
    <p>{resourceTitle(item)}</p>
    <p role="status">This provider does not support a reliable online preview for this file. Download the original and open it in PowerPoint, Word, Excel, LibreOffice, or a compatible app.</p>
    <div className="dg-card-actions"><DocumentDownload item={item} /><Button asChild variant="source" size="source"><a href={item.pdfUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} />Open original {viewer.format} file</a></Button></div>
  </section>;
  if (viewer.kind === 'image') return <div className="document-image-viewer"><img src={viewer.src} alt={resourceTitle(item)} /></div>;
  if (viewer.kind === 'text') return <pre className="document-text-viewer">{error || text || 'Loading document…'}</pre>;
  return <p role="status">This file format cannot be previewed here. <a href={item.pdfUrl} target="_blank" rel="noopener noreferrer">Open the original file</a> or download it.</p>;
}
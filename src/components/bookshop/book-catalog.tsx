import { AdBanner } from '@/components/ad-banner';
import { showCatalogAd } from '@/lib/manual-ads';
import { Fragment, Suspense, useEffect, useRef, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, BookOpen, ChevronDown, ChevronLeft, ChevronRight, LayoutGrid, List, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { ShareMenuItems } from "@/components/document-actions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useImageSources } from "@/hooks/use-image-sources";
import { bookPrice } from "@/lib/bookshop/catalogue-shards";
import type { BookSummary } from "@/lib/bookshop/catalogue-shards";
import { bookPageQuery, jacketStyle } from "@/lib/bookshop/imported-catalogue";
import type { CatalogueSearch, Department } from "@/lib/bookshop/imported-catalogue";
import { findSeller, sellers } from "@/lib/bookshop/sellers";
import cardStyles from "@/styles/document-gallery.css?raw";

/** The Library's document card styles, shared so both sections keep one card design. */
export const LibraryCardStyles = () => <style>{cardStyles}</style>;
export const bookKey = (book: BookSummary) => book.legacy ? book.slug : book.id;

/** The cover photo, or a coloured jacket with the title when there is none or it fails to load. */
export function BookCover({ book, eager = false, priority = false }: { book: BookSummary; eager?: boolean; priority?: boolean }) {
  const { src, onError, imgRef } = useImageSources(book.thumbnail ? [book.thumbnail] : []);
  const jacket = jacketStyle(book.id);
  const [loaded, setLoaded] = useState<string | null>(null);
  return src
    ? <>{loaded !== src && <span className="dg-thumb-placeholder" aria-hidden="true"><BookOpen size={40} strokeWidth={1.2} /></span>}
      <img ref={node => { imgRef(node); if (node?.complete && node.naturalWidth > 0) setLoaded(src); }} src={src} onLoad={() => setLoaded(src)} onError={onError} alt={`${book.title} cover`} width={360} height={480} loading={eager ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" /></>
    : <span className="bk-jacket" style={{ background: jacket.background, color: jacket.text }}>{book.title}</span>;
}

export function BookShare({ title, bookId, seller }: { title: string; bookId: string; seller?: string | undefined }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = () => `${window.location.origin}/bookshop/product-page/${bookId}${seller ? `?seller=${seller}` : ""}`;
  const introduction = `Hello, I found this on Fresh Teacher’s Bookshop.\n\n${title}\n\nFollow this link to see it:`;
  const message = () => `${introduction}\n${link()}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(message()); setCopied(true); toast.success("Link copied"); }
    catch { toast.error("Could not copy the link"); }
  };
  return <DropdownMenu open={open} onOpenChange={next => { setOpen(next); setCopied(false); }} modal={false}>
    <DropdownMenuTrigger asChild><Button variant="source" size="source" className="dg-action dg-share" aria-label={`Share ${title}`}><Share2 size={16} /> Share</Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" collisionPadding={12} sideOffset={8} aria-label={`Share ${title}`} className="dg-share-popup dg-share-slideInUp">
      <div className="dg-share-head"><span>Share</span><button type="button" className="dg-share-close" aria-label="Close share menu" onClick={() => setOpen(false)}><X size={20} /></button></div>
      <ShareMenuItems copied={copied} copy={copy} subject={title} introduction={introduction} message={message} link={link} />
    </DropdownMenuContent>
  </DropdownMenu>;
}

export function BookCards({ items, layout = "grid", seller, from }: { items: BookSummary[]; layout?: "grid" | "list"; seller?: string | undefined; from?: string | undefined }) {
  const search = { ...(seller ? { seller } : {}), ...(from ? { from } : {}) };
  return <div className={`dg-cards dg-${layout}`} data-testid="catalog-grid">
    {items.map((book, index) => <Fragment key={book.id}><article className="dg-card">
      <Link to="/bookshop/product-page/$bookId" params={{ bookId: bookKey(book) }} search={search} className="dg-thumb-link" tabIndex={-1} aria-hidden="true"><span className="dg-thumb bk-thumb"><BookCover key={book.thumbnail} book={book} eager={!seller && index < 4} /></span></Link>
      <div className="dg-card-body">
        <h3 className="dg-card-title"><Link to="/bookshop/product-page/$bookId" params={{ bookId: bookKey(book) }} search={search}>{book.title}</Link></h3>
        <p className="dg-card-meta"><span className="bk-price">{bookPrice(book)}</span></p>
        <div className="dg-card-actions">
          <Button asChild variant="source" size="source" className="dg-action dg-view"><Link to="/bookshop/product-page/$bookId" params={{ bookId: bookKey(book) }} search={search} aria-label={`View ${book.title}`}><BookOpen size={16} /> View</Link></Button>
          <BookShare title={book.title} bookId={bookKey(book)} seller={seller} />
        </div>
      </div>
    </article>{showCatalogAd(index, items.length) && <AdBanner placement="catalog" identity={`bookshop:${from ?? "related"}:${seller ?? "all"}:${book.id}`} />}</Fragment>)}
  </div>;
}

function Choice({ label, name, value, choices, onChange }: { label: string; name: string; value: string; choices: [string, string][]; onChange: (value: string) => void }) {
  return <DropdownMenu modal={false}>
    <DropdownMenuTrigger asChild><Button variant="source" size="source" className="dg-chip dg-sort-trigger" aria-label={name}>{label} <ChevronDown size={16} aria-hidden="true" /></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="dg-sort-submenu" collisionPadding={8}>
      <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
        {choices.map(([id, text]) => <DropdownMenuRadioItem key={id} className="dg-sort-option" value={id}>{text}</DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>;
}

const sorts: [string, string][] = [["shop", "Our order"], ["low", "Lowest price"], ["high", "Highest price"], ["az", "Title A–Z"]];
type OnSearch = (next: CatalogueSearch, inPlace: boolean) => void;

/** A listing laid out like the Library's documents page. `seller` fixes the list to one shop. */
export function BookCatalog({ department, search, seller, onSearch }: { department: Department; search: CatalogueSearch; seller?: string; onSearch: OnSearch }) {
  const top = useRef<HTMLDivElement>(null);
  const layout = search.layout === "list" ? "list" : "grid";
  const filter = seller ? { ...search, seller } : search;
  const sort = sorts.find(([id]) => id === search.sort);
  const go = (page: number) => { onSearch({ ...search, page }, false); top.current?.scrollIntoView({ block: "start" }); };
  return <div className="dg bk-catalog" ref={top}>
    <LibraryCardStyles />
    <div className="dg-toolbar">
      <div className="dg-toolbar-row">
        <p className="dg-count" aria-live="polite"><Suspense fallback="Loading items…"><Total department={department} filter={filter} /></Suspense></p>
        <div className="dg-layout-toggle" role="group" aria-label="Choose layout">{(["list", "grid"] as const).map(mode => <Button variant="source" size="source" key={mode} className={layout === mode ? "dg-active" : ""} aria-pressed={layout === mode} aria-label={`${mode === "list" ? "List" : "Grid"} view`} onClick={() => onSearch({ ...search, layout: mode === "list" ? "list" : undefined }, true)}>{mode === "list" ? <List size={20} /> : <LayoutGrid size={20} />}</Button>)}</div>
      </div>
      <div className="dg-filters">
        {search.q && <Button variant="source" size="source" className="dg-chip" onClick={() => onSearch({ ...search, q: undefined, page: 1 }, false)}>Clear search <X size={16} aria-hidden="true" /></Button>}
        <Choice name="Sort by" label={sort ? sort[1] : "Sort by"} value={sort?.[0] ?? "shop"} choices={sorts} onChange={value => onSearch({ ...search, sort: value === "shop" ? undefined : value, page: 1 }, false)} />
        {!seller && <Choice name="Seller" label={findSeller(search.seller)?.name ?? "All sellers"} value={search.seller ?? "all"} choices={[["all", "All sellers"], ...sellers.map((item): [string, string] => [item.id, item.name])]} onChange={value => onSearch({ ...search, seller: value === "all" ? undefined : value, page: 1 }, false)} />}
      </div>
    </div>
    <Suspense fallback={<Loading layout={layout} />}><Results department={department} filter={filter} layout={layout} go={go} clear={() => onSearch({ page: 1 }, false)} /></Suspense>
  </div>;
}

function Total({ department, filter }: { department: Department; filter: CatalogueSearch }) {
  const { data } = useSuspenseQuery(bookPageQuery(department, filter));
  return <>{data.total.toLocaleString("en-US")} items{filter.q ? ` for “${filter.q}”` : ""}</>;
}

function Results({ department, filter, layout, go, clear }: { department: Department; filter: CatalogueSearch; layout: "grid" | "list"; go: (page: number) => void; clear: () => void }) {
  const { data: { items, page, totalPages } } = useSuspenseQuery(bookPageQuery(department, filter));
  const from = useLocation({ select: location => location.href });
  const [jump, setJump] = useState(String(page));
  useEffect(() => setJump(String(page)), [page]);
  if (items.length === 0) return <div className="dg-empty" role="status"><p>No items match these filters.</p><Button variant="source" size="source" className="dg-chip" onClick={clear}>Clear filters</Button></div>;
  const numbers = Array.from(new Set([1, page - 1, page, page + 1, totalPages])).filter(value => value > 0 && value <= totalPages).sort((a, b) => a - b);
  return <>
    <BookCards items={items} layout={layout} seller={filter.seller} from={from} />
    <nav className="dg-pagination" aria-label="Pages">
      <Button variant="source" size="source" className="dg-icon" aria-label="Previous page" disabled={page === 1} onClick={() => go(page - 1)}><ChevronLeft /></Button>
      {numbers.map((value, index) => <Fragment key={value}>{index > 0 && value - (numbers[index - 1] ?? 0) > 1 && <span>…</span>}<Button variant="source" size="source" className={`dg-icon ${value === page ? "dg-selected" : ""}`} aria-label={`Page ${value}`} aria-current={value === page ? "page" : undefined} onClick={() => go(value)}>{value}</Button></Fragment>)}
      <Button variant="source" size="source" className="dg-icon" aria-label="Next page" disabled={page === totalPages} onClick={() => go(page + 1)}><ChevronRight /></Button>
      <form onSubmit={event => { event.preventDefault(); go(Math.max(1, Math.min(totalPages, Math.floor(Number(jump)) || 1))); }}><label>Go to page <input type="number" min="1" max={totalPages} value={jump} onChange={event => setJump(event.target.value)} aria-label="Go to page" /></label><Button variant="source" size="source" className="dg-icon" type="submit" aria-label="Jump to page"><ArrowRight /></Button></form>
      <span>Page {page} of {totalPages}</span>
    </nav>
  </>;
}

function Loading({ layout }: { layout: "grid" | "list" }) {
  return <div className={`dg-cards dg-${layout}`} data-testid="catalog-loading" aria-hidden="true">
    {Array.from({ length: 8 }, (_, index) => <div className="dg-card" key={index}><span className="dg-thumb" /><div className="dg-card-body"><span className="bk-loading" /><span className="bk-loading" style={{ width: "60%" }} /></div></div>)}
  </div>;
}

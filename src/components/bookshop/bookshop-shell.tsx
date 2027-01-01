import { PageAd } from '@/components/page-ad';
import { isBookshopAdContent } from '@/lib/bookshop/seo';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Menu, Search } from 'lucide-react';
import { WoodenTopBar } from '@/components/navigation/wooden-top-bar';
import { ThemeToggle } from '@/components/navigation/theme-toggle';
import { SearchShortcut, useSearchShortcut } from '@/components/navigation/search-shortcut';
import { SearchDialog, type SearchDialogProps } from '@/components/navigation/search-dialog';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { SiteFooter } from '@/components/site-footer';
import { BrandSlogan } from '@/components/shared/brand-slogan';
import { createCatalogueReader } from '@/lib/bookshop/catalogue-reader';
import { bookPrice } from '@/lib/bookshop/catalogue-shards';
import { bookPageQuery, departmentNames } from '@/lib/bookshop/imported-catalogue';
import { bookKey } from './book-catalog';

const shopLinks = [['/bookshop', 'Bookshop home'], ['/bookshop/shop', 'All books and stationery'], ['/bookshop/sellers', 'Sellers']] as const;
const helpLinks = [['/bookshop/help', 'Help'], ['/bookshop/shipping-returns', 'Shipping and returns'], ['/bookshop/blog', 'Blog'], ['/bookshop/about', 'About the Bookshop']] as const;
const quickLinks = [{ to: '/bookshop/about', label: 'About Us' }, { to: '/bookshop/sellers', label: 'Sellers' }, { to: '/bookshop/help', label: 'Help' }, { to: '/bookshop/shipping-returns', label: 'Shipping and Returns' }, { to: '/bookshop/blog', label: 'Blog' }];
const legalLinks = [{ to: '/bookshop/terms-conditions', label: 'Terms and Conditions' }, { to: '/bookshop/privacy-policy', label: 'Privacy Policy' }];
const popular = ['Mathematics', 'English', 'Science', 'Dictionary', 'Atlas'];

function BookshopQuickSearch(props: Pick<SearchDialogProps, 'open' | 'onOpenChange' | 'triggerRef'>) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const preload = useCallback(() => createCatalogueReader(client).warmSearch(), [client]);
  const search = useCallback(async (q: string) => {
    const { items, total } = await client.fetchQuery(bookPageQuery('all', { q, page: 1 }));
    return { total, items: items.slice(0, 5).map(book => ({
      id: book.id, title: book.title, detail: `${bookPrice(book)} · ${departmentNames[book.departments[0] ?? ''] ?? 'Bookshop'}`,
      icon: <BookOpen aria-hidden="true" />,
      select: () => { void navigate({ to: '/bookshop/product-page/$bookId', params: { bookId: bookKey(book) } }); },
    })) };
  }, [client, navigate]);
  return <SearchDialog {...props} title="Search the Bookshop" inputLabel="Quick search the Bookshop" placeholder="Book, author or subject…"
    resultLabel="Books and stationery" historyKey="fresh-bookshop-recent-searches" popular={popular} preload={preload} search={search}
    emptyHint="Try another title, author or subject."
    onViewAll={q => { void navigate({ to: '/bookshop/shop', search: { ...(q ? { q } : {}), page: 1 } }); }} />;
}

/** The app's shared top bar and footer, with the Bookshop's own name, menu, search and links. */
export function BookshopShell({ children }: { children: ReactNode }) {
  const path = useLocation({ select: location => location.pathname.replace(/\/$/, '') });
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const openSearch = useCallback(() => { setMenuOpen(false); setSearchOpen(true); }, []);
  useSearchShortcut(openSearch);
  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [path]);
  const menuLink = ([to, label]: readonly [string, string]) => <SheetClose asChild key={to}><Link to={to} aria-current={path === to ? 'page' : undefined}>{label}</Link></SheetClose>;
  return <>
    <a className="sr-only" href="#main">Skip to the shop</a>
    <WoodenTopBar menu={<Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetTrigger asChild><Button variant="source" size="source" className="library-icon-control" aria-label="Open Bookshop menu"><Menu /></Button></SheetTrigger>
      <SheetContent side="left" aria-describedby={undefined} className="overflow-y-auto bg-background text-foreground">
        <SheetTitle className="bk-menu-title">Fresh Teacher’s Bookshop</SheetTitle>
        <nav aria-label="Bookshop" className="bk-menu">
          {shopLinks.map(menuLink)}
          <h3>Departments</h3>
          {Object.entries(departmentNames).map(([id, name]) => menuLink([`/bookshop/shop/${id}`, name]))}
          <h3>Help and information</h3>
          {helpLinks.map(menuLink)}
        </nav>
      </SheetContent>
    </Sheet>} brand={<Link to="/bookshop" aria-label="Fresh Teacher’s Bookshop home" className="library-brand"><span>FRESH TEACHER'S BOOKSHOP</span><BrandSlogan className="library-brand-caption" /></Link>}
      actions={<><Button ref={trigger} variant="source" size="source" className="library-icon-control library-search-control" aria-label="Search the Bookshop" aria-keyshortcuts="Control+K Meta+K /" aria-haspopup="dialog" aria-expanded={searchOpen} onClick={openSearch}><Search /><SearchShortcut /></Button><ThemeToggle section="bookshop" /></>} />
    <BookshopQuickSearch open={searchOpen} onOpenChange={setSearchOpen} triggerRef={trigger} />
    {children}
    {isBookshopAdContent(path) && <div className="bk-page-ad"><PageAd placement={path.startsWith('/bookshop/product-page/') || path.startsWith('/bookshop/post/') ? 'document' : 'catalog'} /></div>}
    <SiteFooter owner="Fresh Teacher’s Bookshop. Items are sold by independent bookshops." quickLinks={quickLinks} legalLinks={legalLinks} />
  </>;
}

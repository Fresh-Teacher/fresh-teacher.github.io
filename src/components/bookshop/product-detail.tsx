import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Globe, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/document-actions";
import { BookCards, BookCover, bookKey, BookShare, LibraryCardStyles } from "./book-catalog";
import { BuyingTips } from "./marketplace";
import { bookPrice } from "@/lib/bookshop/catalogue-shards";
import type { BookDetail } from "@/lib/bookshop/catalogue-shards";
import { departmentNames, returnPath, sellerShelfQuery } from "@/lib/bookshop/imported-catalogue";
import { displayPhone, findSeller, sellerWhatsApp, splitOffers } from "@/lib/bookshop/sellers";

const stockText: Record<string, string> = {
  IN_STOCK: "In stock when last checked", PARTIALLY_OUT_OF_STOCK: "Some options were out of stock when last checked",
  OUT_OF_STOCK: "Out of stock when last checked",
};

/** One item, laid out like the Library's document page: picture, title and actions, facts, then other choices. */
export function ProductDetail({ book, seller: sellerId, from }: { book: BookDetail; seller: string | undefined; from: string | undefined }) {
  const [quantity, setQuantity] = useState(1);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const { chosen, others } = splitOffers(book, sellerId);
  const seller = chosen?.seller;
  const { data: more = [] } = useQuery({ ...sellerShelfQuery(book, seller?.id ?? ""), enabled: Boolean(seller) });

  const options = book.options.map(option => ({ name: option.name, choices: option.choices ?? option.terms ?? [] })).filter(option => option.choices.length > 0);
  const chosenOptions = options.map(option => `${option.name}: ${picked[option.name] ?? option.choices[0] ?? ""}`).join(", ");
  const enquiry = { title: chosenOptions ? `${book.title} (${chosenOptions})` : book.title, quantity, url: chosen?.url ?? "" };
  const whatsapp = seller && sellerWhatsApp(seller, enquiry);
  const phone = seller?.phones[0];
  const department = book.departments[0] ?? "more";
  const maker = department === "stationery" ? "Brand" : "Author";
  // The catalog knows only the first seller's price and stock.
  const known = seller?.id === book.sources[0]?.seller;
  const back = returnPath(from);

  const offers = [
    ...others.map(offer => ({ id: bookKey(book), seller: offer.seller, title: book.title, author: book.author, price: offer.price })),
    ...(book.similar ?? []).flatMap(item => { const found = findSeller(item.seller); return found ? [{ ...item, seller: found }] : []; }),
  ].sort((a, b) => (a.price ?? Infinity) === (b.price ?? Infinity) ? 0 : (a.price ?? Infinity) - (b.price ?? Infinity));
  const otherSellers = new Set(offers.map(offer => offer.seller.id)).size;

  return <div className="document-detail">
    <LibraryCardStyles />
    <a className="document-back" href={back}><ArrowLeft size={18} />{back.startsWith("/bookshop/seller/") ? "Back to the seller" : "Back to the shop"}</a>
    <div className="bk-cover"><BookCover key={book.thumbnail} book={book} eager priority /></div>
    <section className="document-overview bk-overview">
      <h1>{book.title}</h1>
      <p className="bk-amount">{bookPrice({ price: chosen?.price ?? null, currency: book.currency })}</p>
      {seller && <p>Sold by <Link className="bk-link" to="/bookshop/seller/$sellerId" params={{ sellerId: seller.id }} search={{ page: 1 }}>{seller.name}</Link>
        {otherSellers > 0 && <><br /><a className="bk-link" href="#other-sellers">Also from {otherSellers} other {otherSellers === 1 ? "seller" : "sellers"} ↓</a></>}</p>}
      <div className="bk-choices">
        {options.map(option => <label key={option.name}>{option.name}<select value={picked[option.name] ?? option.choices[0]} onChange={event => setPicked({ ...picked, [option.name]: event.target.value })}>{option.choices.map(choice => <option key={choice}>{choice}</option>)}</select></label>)}
        <label>Quantity<input type="number" inputMode="numeric" min="1" max="99" value={quantity} onChange={event => setQuantity(Math.max(1, Math.min(99, Math.floor(Number(event.target.value)) || 1)))} /></label>
      </div>
      <div className="dg-card-actions">
        {whatsapp && <a className="dg-action dg-download" href={whatsapp} target="_blank" rel="noopener noreferrer"><WhatsAppIcon />WhatsApp seller</a>}
        {phone && <a className={`dg-action${whatsapp ? "" : " dg-download"}`} href={`tel:${phone}`}><Phone size={18} />Call seller</a>}
        {chosen && <a className="dg-action" href={chosen.url} target="_blank" rel="noopener noreferrer"><Globe size={18} />Seller’s website</a>}
        <BookShare title={book.title} bookId={bookKey(book)} seller={seller?.id} />
      </div>
    </section>

    <section className="document-information" aria-labelledby="about-item">
      <h2 className="document-information-title" id="about-item">About this item</h2>
      <dl className="document-facts">
        {book.author && <div><dt>{maker}:</dt><dd>{book.author}</dd></div>}
        {book.classIds.length > 0 && <div><dt>Class:</dt><dd>{book.classIds.join(", ").toUpperCase()}</dd></div>}
        {book.subject && <div><dt>Subject:</dt><dd>{book.subject}</dd></div>}
        <div><dt>Department:</dt><dd>{departmentNames[department] ?? "More finds"}</dd></div>
        <div><dt>Availability:</dt><dd>{(known && stockText[book.stockStatus]) || "Ask the seller"}</dd></div>
        {seller && <>
          <div><dt>Location:</dt><dd>{seller.address ?? seller.area}</dd></div>
          <div><dt>Phone:</dt><dd>{seller.phones.map((number, index) => <span key={number}>{index > 0 && ", "}<a className="bk-link" href={`tel:${number}`}>{displayPhone(number)}</a></span>)}</dd></div>
        </>}
      </dl>
      {book.description && <p className="whitespace-pre-line">{book.description}</p>}
    </section>

    {offers.length > 0 && <section className="document-information bk-section" id="other-sellers" aria-labelledby="other-sellers-title">
      <h2 id="other-sellers-title">Compare other sellers</h2>
      <p>The same title from other independent bookshops. Check the author and edition before you choose.</p>
      <ul className="bk-offers">{offers.map(offer => <li key={`${offer.id}-${offer.seller.id}`}>
        <span><b>{offer.seller.name}</b><small>{offer.seller.area}{offer.author && ` · ${offer.author}`}</small></span>
        <b>{bookPrice({ price: offer.price, currency: book.currency })}</b>
        <Link className="dg-action dg-view" to="/bookshop/product-page/$bookId" params={{ bookId: offer.id }} search={{ seller: offer.seller.id, ...(from ? { from } : {}) }} aria-label={`View offer from ${offer.seller.name}`}>View offer</Link>
      </li>)}</ul>
    </section>}

    <BuyingTips />

    {seller && more.length > 0 && <section className="document-related bk-section" aria-labelledby="more-title">
      <div className="bk-heading"><h2 id="more-title">More from {seller.name}</h2><Link className="bk-link" to="/bookshop/seller/$sellerId" params={{ sellerId: seller.id }} search={{ page: 1 }}>See all items</Link></div>
      <BookCards items={more} seller={seller.id} from={from} />
    </section>}
  </div>;
}

import { displayPhone, sellerWhatsApp } from "@/lib/bookshop/sellers";
import type { Seller } from "@/lib/bookshop/sellers";

export function SellerContacts({ seller }: { seller: Seller }) {
  const whatsapp = sellerWhatsApp(seller);
  return <div className="mk-contacts">
    {whatsapp && <a className="btn wa" href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp seller</a>}
    {seller.phones.map(phone => <a key={phone} className="btn l" href={`tel:${phone}`}>Call {displayPhone(phone)}</a>)}
    <a className="btn l" href={seller.website} target="_blank" rel="noopener noreferrer">Visit website</a>
    {seller.email && <a className="btn l" href={`mailto:${seller.email}`}>Email</a>}
  </div>;
}

export function BuyingTips() {
  return <aside className="mk-tips" aria-label="Buying safely">
    <b>Buying safely</b>
    <ul>
      <li>Confirm the price, edition and delivery cost with the seller first.</li>
      <li>Avoid paying in advance, even for delivery.</li>
      <li>Check the item before you pay, and keep your receipt.</li>
    </ul>
  </aside>;
}

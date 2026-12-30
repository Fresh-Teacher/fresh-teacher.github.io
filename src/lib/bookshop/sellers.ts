import type { BookDetail } from "./catalogue-shards";

// Public business details copied from each seller's own website on 29 December 2026.
// A field is left out when the seller does not publish it; never fill one in by guessing.
export interface Seller {
  id: string; name: string; area: string; address?: string; website: string;
  phones: string[]; whatsapp?: string; email?: string;
}
export const sellers: Seller[] = [
  { id: "winners", name: "Winners Bookshop", area: "New Taxi Park", address: "Shop 692, Ground Floor, Freeman Hyper Supermarket, New Taxi Park, Kampala", website: "https://www.winnersbookshop.com", phones: ["+256772575379"], whatsapp: "256701575379" },
  { id: "cemo", name: "CEMO Online Book Store", area: "Kalerwe", address: "Suite LO6, Bakule Building, Plot 1375 Gayaza-Kampala Road, Kalerwe, Kampala", website: "https://cemo.ug", phones: ["+256393246028"], whatsapp: "256775488016", email: "info@cemo.ug" },
  { id: "ugandabookshop", name: "Uganda Bookshop", area: "Colville Street", address: "Plot 4 Colville Street, opposite Christ the King Church, Kampala", website: "https://ugandabookshop.com", phones: ["+256709144505", "+256779550877"], whatsapp: "256779550877", email: "hello@ugandabookshop.com" },
  { id: "godsmercy", name: "God’s Mercy Bookshop", area: "New Taxi Park", address: "Shop 674, New Taxi Park building, Namirembe Road, Kampala", website: "https://godsmercybookshop.com", phones: ["+256703564756"], whatsapp: "256774549913" },
  { id: "nicebookcentre", name: "Nice Book Centre", area: "Naalya", address: "Naalya Kyaliwajala Road, Kampala", website: "https://nicebookcentre.com", phones: ["+256766529739", "+256708208550"], email: "info@nicebookcentre.com" },
  { id: "booksfirst", name: "BooksFirst Uganda", area: "Haruna Mall", address: "Haruna Mall, Level 2, Room 075, Kampala", website: "https://booksfirstuganda.africa", phones: ["+256785550546"], whatsapp: "256785550546", email: "sales@booksfirstuganda.africa" },
  { id: "dantty", name: "Dantty", area: "Online shop", website: "https://dantty.com", phones: ["+256742013805", "+256776178608"], email: "info@dantty.com" },
  { id: "tubaze", name: "Tubaze African Books", area: "Kyaliwajjala", address: "Plot 819, Kyaliwajjala – Namugongo, Kampala", website: "https://www.tubazeafricanbooks.com", phones: ["+256752570573"], whatsapp: "256752570573", email: "tubazeafricanbooks@gmail.com" },
  { id: "foldedpages", name: "Folded Pages", area: "Online shop", website: "https://foldedpages.co", phones: ["+256760657028", "+256743913208"], whatsapp: "256760657028", email: "orders@foldedpages.co" },
  { id: "daneen", name: "Daneen Bookshop", area: "Ben Kiwanuka Street", address: "Mukwano Arcade, Ben Kiwanuka Street, Kampala", website: "https://daneenbookshop.com", phones: ["+256785855065", "+256750600346"], whatsapp: "256785855065", email: "info@daneenstationers.com" },
  { id: "pakwa", name: "Pakwa Book Store", area: "Kabalagala", address: "Unit F08, Kings Gate Mall, 1179-1181 Gaba Road, Kabalagala, Kampala", website: "https://pakwa.world", phones: ["+256760001238"], whatsapp: "256760001238", email: "pakwabookstore@pakwa.world" },
];
const byId = new Map(sellers.map(seller => [seller.id, seller]));
export const findSeller = (id: string | undefined) => id === undefined ? undefined : byId.get(id);
export const displayPhone = (phone: string) => phone.replace(/^\+256(\d{3})(\d{3})(\d{3})$/, "0$1 $2 $3");

/** WhatsApp link to the seller itself, never to Fresh Teacher; undefined when the seller publishes no WhatsApp number. */
export function sellerWhatsApp(seller: Seller, book?: { title: string; quantity: number; url: string }) {
  if (!seller.whatsapp) return undefined;
  const text = book
    ? `Hello ${seller.name}, I found “${book.title}” on Fresh Teacher’s Bookshop. Please confirm the price and availability for ${book.quantity} ${book.quantity === 1 ? "copy" : "copies"}. ${book.url}`
    : `Hello ${seller.name}, I found you on Fresh Teacher’s Bookshop.`;
  return `https://wa.me/${seller.whatsapp}?text=${encodeURIComponent(text)}`;
}

export interface Offer { seller: Seller; url: string; price: number | null }
/** One offer per seller. The catalog holds only the first seller's price; the others must be asked. */
export function bookOffers(book: Pick<BookDetail, "sources" | "price">): Offer[] {
  const offers: Offer[] = [];
  book.sources.forEach((source, index) => {
    const seller = findSeller(source.seller);
    if (!seller || offers.some(offer => offer.seller.id === seller.id)) return;
    offers.push({ seller, url: source.sourceUrl, price: index === 0 ? book.price : null });
  });
  return offers;
}
/** The offer the visitor picked first, then the other sellers of the same listing. */
export function splitOffers(book: Pick<BookDetail, "sources" | "price">, seller?: string) {
  const offers = bookOffers(book);
  const chosen = offers.find(offer => offer.seller.id === seller) ?? offers[0];
  return { chosen, others: offers.filter(offer => offer !== chosen) };
}

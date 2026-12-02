export const WHATSAPP_CONTACT_NUMBER =
  import.meta.env['VITE_WHATSAPP_NUMBER']?.trim() || '+256786812837';

export function mediaRequestUrl(kind: 'movie' | 'trailer', title: string, number = WHATSAPP_CONTACT_NUMBER) {
  const text = `Hello, the ${kind} called ${title} is missing on Freshflix. Please add it.`;
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

export function trailerSearchUrl(title: string, year: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${year} official trailer`.trim())}`;
}

export function movieRequestLinks(title: string, year: string) {
  const movie = year ? `${title} (${year})` : title;
  const message = `Hello, the movie called ${movie} is not yet available on Freshflix. Please add it.`;
  return {
    message,
    email: `mailto:freshteacheruganda256@gmail.com?subject=${encodeURIComponent(`Freshflix movie request: ${movie}`)}&body=${encodeURIComponent(message)}`,
    whatsapp: `https://wa.me/256786812837?text=${encodeURIComponent(message)}`,
    phone: 'tel:+256750687790',
  };
}
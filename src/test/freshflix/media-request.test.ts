import { describe, expect, it } from 'vitest';
import { mediaRequestUrl, movieRequestLinks, trailerSearchUrl, WHATSAPP_CONTACT_NUMBER } from '@/lib/freshflix/config';

describe('Missing media requests', () => {
  it('searches YouTube for the selected title and release year', () => {
    const url = new URL(trailerSearchUrl('A & B: Part 2', '2026'));
    expect(url.origin).toBe('https://www.youtube.com');
    expect(url.pathname).toBe('/results');
    expect(url.searchParams.get('search_query')).toBe('A & B: Part 2 2026 official trailer');
  });
  it('prefills movie request email for the provided address', () => {
    const url = new URL(movieRequestLinks('A & B: Part 2', '2026').email);
    expect(url.protocol).toBe('mailto:');
    expect(url.pathname).toBe('freshteacheruganda256@gmail.com');
    expect(url.searchParams.get('subject')).toBe('Freshflix movie request: A & B: Part 2 (2026)');
    expect(url.searchParams.get('body')).toBe('Hello, the movie called A & B: Part 2 (2026) is not yet available on Freshflix. Please add it.');
  });
  it('prefills movie request WhatsApp for the provided number', () => {
    const url = new URL(movieRequestLinks('Sample Film', '2026').whatsapp);
    expect(url.origin).toBe('https://wa.me');
    expect(url.pathname).toBe('/256786812837');
    expect(url.searchParams.get('text')).toBe('Hello, the movie called Sample Film (2026) is not yet available on Freshflix. Please add it.');
  });
  it('calls the provided phone number', () => {
    expect(movieRequestLinks('Sample Film', '2026').phone).toBe('tel:+256750687790');
  });
  it('does not insert empty parentheses for unknown release years', () => {
    expect(new URL(movieRequestLinks('Sample Film', '').email).searchParams.get('subject')).toBe('Freshflix movie request: Sample Film');
  });
  it('uses the provided WhatsApp contact by default', () => {
    expect(WHATSAPP_CONTACT_NUMBER).toBe('+256786812837');
    expect(new URL(mediaRequestUrl('movie', 'Sample Film')).pathname).toBe('/256786812837');
  });
  it('preserves the selected movie title in the message', () => {
    const url = new URL(mediaRequestUrl('movie', 'A & B: Part 2'));
    expect(url.searchParams.get('text')).toBe('Hello, the movie called A & B: Part 2 is missing on Freshflix. Please add it.');
  });
  it('preserves the selected trailer title in the message', () => {
    const url = new URL(mediaRequestUrl('trailer', 'Dr. Dolittle 2'));
    expect(url.searchParams.get('text')).toBe('Hello, the trailer called Dr. Dolittle 2 is missing on Freshflix. Please add it.');
  });
  it('supports a configurable contact number', () => {
    expect(new URL(mediaRequestUrl('movie', 'Title', '+256 700 123 456')).pathname).toBe('/256700123456');
  });
});
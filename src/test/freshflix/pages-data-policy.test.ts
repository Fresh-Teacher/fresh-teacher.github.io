import { describe, expect, it } from 'vitest';
import { allowedMovieDataRequest } from '@/lib/freshflix/pages-data-policy';

describe('public Pages catalog boundary', () => {
  it('permits public movie details and search', () => {
    expect(allowedMovieDataRequest('/movie/550', new URLSearchParams('append_to_response=videos,credits,similar'))).toBe(true);
    expect(allowedMovieDataRequest('/search/movie', new URLSearchParams('query=Inception&include_adult=false'))).toBe(true);
  });
  it('rejects account endpoints and path traversal', () => {
    expect(allowedMovieDataRequest('/account/1', new URLSearchParams())).toBe(false);
    expect(allowedMovieDataRequest('/movie/550/../../account', new URLSearchParams())).toBe(false);
  });
  it('rejects credentials and arbitrary query parameters', () => {
    expect(allowedMovieDataRequest('/movie/550', new URLSearchParams('api_key=private'))).toBe(false);
  });
  it('rejects pages beyond the catalog limit', () => {
    expect(allowedMovieDataRequest('/discover/movie', new URLSearchParams('page=500'))).toBe(true);
    expect(allowedMovieDataRequest('/discover/movie', new URLSearchParams('page=501'))).toBe(false);
  });
});
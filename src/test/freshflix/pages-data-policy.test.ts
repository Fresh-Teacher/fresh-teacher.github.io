import { describe, expect, it } from 'vitest';
import { allowedMovieDataOrigin, allowedMovieDataRequest } from '@/lib/freshflix/pages-data-policy';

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
  it('allows the standalone custom domains to read public movie data', () => {
    const backend = 'https://backend.example/api/public/movie-data';
    expect(allowedMovieDataOrigin('https://freshteachers.technology', backend)).toBe(true);
    expect(allowedMovieDataOrigin('https://www.freshteachers.technology', backend)).toBe(true);
    expect(allowedMovieDataOrigin('https://fresh-teacher.github.io', backend)).toBe(true);
    expect(allowedMovieDataOrigin(new URL(backend).origin, backend)).toBe(true);
    expect(allowedMovieDataOrigin(null, backend)).toBe(true);
  });
  it('rejects an unrelated website origin', () => {
    expect(allowedMovieDataOrigin('https://unrelated.example', 'https://backend.example/api/public/movie-data')).toBe(false);
  });
});

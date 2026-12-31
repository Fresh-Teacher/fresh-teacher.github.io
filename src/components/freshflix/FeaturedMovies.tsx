import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pause, Play, Star } from "lucide-react";
import type { MediaCardData } from "@/lib/freshflix/movie-catalog";
import { releaseSearch } from "@/lib/freshflix/media-browsing";
import { badgeOf } from "@/lib/freshflix/luganda-shared";
import { useMovieImage } from "@/hooks/freshflix/use-movie-image";

function FeaturedSlide({ movie }: { movie: MediaCardData }) {
  const { src, imgRef, onLoad, onError } = useMovieImage(movie, true);
  const trailer = badgeOf(movie) === "trailer";
  const action = <><Play size={18} fill="currentColor" aria-hidden="true" />{trailer ? "Watch trailer" : "Watch"}</>;
  return <>
    {src && <img key={src} ref={imgRef} src={src} alt="" width={1920} height={1080} fetchPriority="high" onLoad={onLoad} onError={onError} className="freshflix-featured-image" />}
    <div className="freshflix-featured-shade" />
    <div className="freshflix-featured-copy">
      <p className="freshflix-featured-eyebrow">{trailer ? "Featured trailer" : badgeOf(movie) === "translated" ? "Luganda Translated" : "Featured movie"}</p>
      <h1>{movie.title}</h1>
      <p className="freshflix-featured-meta"><Star size={17} fill="currentColor" aria-hidden="true" /><span>{movie.rating > 0 ? movie.rating.toFixed(1) : "Featured"}{movie.year ? ` · ${movie.year}` : ""}</span></p>
      {movie.overview && <p className="freshflix-featured-overview">{movie.overview}</p>}
      {movie.kind === "tv" ? <Link to="/freshflix/tv/$id" params={{ id: String(movie.id) }} preload={false} className="freshflix-featured-watch">{action}</Link>
        : <Link to="/freshflix/movie/$id" params={{ id: String(movie.id) }} search={releaseSearch(movie)} preload={false} className="freshflix-featured-watch">{action}</Link>}
    </div>
  </>;
}

export function FeaturedMovies({ movies }: { movies: MediaCardData[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!preference.matches);
    const changed = () => { if (preference.matches) setPlaying(false); };
    preference.addEventListener("change", changed);
    return () => preference.removeEventListener("change", changed);
  }, []);
  useEffect(() => {
    if (!playing || movies.length < 2) return;
    const timer = window.setInterval(() => setIndex(current => (current + 1) % movies.length), 7000);
    return () => window.clearInterval(timer);
  }, [playing, movies.length]);
  const movie = movies[index % movies.length];
  if (!movie) return null;
  const select = (next: number) => { setPlaying(false); setIndex((next + movies.length) % movies.length); };
  return <section className="freshflix-featured" aria-label="Featured movies" aria-roledescription="carousel"
    style={{ touchAction: "pan-y pinch-zoom" }}
    onPointerDown={event => {
      swiped.current = false;
      if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("button, a")) return;
      gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }}
    onPointerUp={event => {
      const start = gesture.current;
      gesture.current = null;
      if (!start || start.id !== event.pointerId || movies.length < 2) return;
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      swiped.current = true;
      select(index + (dx < 0 ? 1 : -1));
    }}
    onPointerCancel={() => { gesture.current = null; }}
    onClickCapture={event => { if (swiped.current) { event.preventDefault(); event.stopPropagation(); swiped.current = false; } }}
    onDragStart={event => event.preventDefault()}>
    <FeaturedSlide key={`${movie.kind}-${movie.id}`} movie={movie} />
    {movies.length > 1 && <div className="freshflix-featured-controls">
      <div className="freshflix-featured-dots" aria-label="Choose a featured movie">
        {movies.map((item, position) => <button key={`${item.kind}-${item.id}`} type="button" aria-label={`Show ${item.title}`} aria-current={position === index % movies.length ? "true" : undefined} onClick={() => select(position)} />)}
      </div>
      <div className="freshflix-featured-arrows">
        <button type="button" aria-label={playing ? "Pause featured movies" : "Play featured movies"} onClick={() => setPlaying(current => !current)}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <button type="button" aria-label="Previous featured movie" onClick={() => select(index - 1)}><ChevronLeft size={20} /></button>
        <button type="button" aria-label="Next featured movie" onClick={() => select(index + 1)}><ChevronRight size={20} /></button>
      </div>
    </div>}
  </section>;
}
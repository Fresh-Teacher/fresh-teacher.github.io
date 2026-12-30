import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';

export const FEATURED_INTERVAL = 5000;
export function nextFeaturedSlide(current: number, count: number) {
  return count > 0 ? (current + 1) % count : 0;
}

export function useFeaturedCarousel(count: number) {
  const [viewport, api] = useEmblaCarousel({ loop: true, align: 'start' });
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [interaction, setInteraction] = useState(0);
  const waiting = hovered || focused || dragging || paused || hidden || reducedMotion;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motionChanged = () => setReducedMotion(media.matches);
    const visibilityChanged = () => setHidden(document.hidden);
    motionChanged();
    visibilityChanged();
    media.addEventListener('change', motionChanged);
    document.addEventListener('visibilitychange', visibilityChanged);
    return () => {
      media.removeEventListener('change', motionChanged);
      document.removeEventListener('visibilitychange', visibilityChanged);
    };
  }, []);

  useEffect(() => {
    if (!api) return;
    const select = () => setActive(api.selectedScrollSnap());
    const down = () => setDragging(true);
    const up = () => {
      setDragging(false);
      setInteraction(value => value + 1);
    };
    select();
    api.on('select', select).on('reInit', select).on('pointerDown', down).on('pointerUp', up);
    return () => {
      api.off('select', select).off('reInit', select).off('pointerDown', down).off('pointerUp', up);
    };
  }, [api]);

  useEffect(() => {
    if (!api || count < 2 || waiting) return;
    const timer = window.setTimeout(() => api.scrollTo(nextFeaturedSlide(api.selectedScrollSnap(), count)), FEATURED_INTERVAL);
    return () => window.clearTimeout(timer);
  }, [api, active, count, waiting, interaction]);

  const move = useCallback((index: number) => {
    if (!api || count === 0) return;
    api.scrollTo((index + count) % count, reducedMotion);
    setInteraction(value => value + 1);
  }, [api, count, reducedMotion]);

  return { viewport, active, move, setHovered, setFocused, paused, setPaused, reducedMotion, waiting };
}
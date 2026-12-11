import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight, Pause, Play, RadioTower } from 'lucide-react';
import { heroLiveTvChannels } from '@/lib/freshflix/live-tv';
import { LiveTvArtwork } from './LiveTvCard';

export function LiveTvCarousel() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    const onDrag = () => setPlaying(false);
    onSelect();
    emblaApi.on('select', onSelect).on('reInit', onSelect).on('pointerDown', onDrag);
    return () => { emblaApi.off('select', onSelect).off('reInit', onSelect).off('pointerDown', onDrag); };
  }, [emblaApi]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPlaying(!preference.matches);
    const onChange = () => { if (preference.matches) setPlaying(false); };
    preference.addEventListener('change', onChange);
    return () => preference.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!emblaApi || !playing || hovered || focused) return;
    const timer = window.setInterval(() => emblaApi.scrollNext(), 7000);
    return () => window.clearInterval(timer);
  }, [emblaApi, playing, hovered, focused]);

  const choose = (index: number) => { setPlaying(false); emblaApi?.scrollTo(index); };
  return (
    <section className="live-tv-hero" aria-label="Featured TV channels" aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)} onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}>
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {heroLiveTvChannels.map((channel, index) => {
            const Title = index === selectedIndex ? 'h1' : 'p';
            const local = channel.countryCode === 'UG';
            return (
              <div key={channel.id} className="live-tv-hero-slide" role="group" aria-roledescription="slide"
                aria-label={`${index + 1} of ${heroLiveTvChannels.length}: ${channel.name}`} aria-hidden={index !== selectedIndex} inert={index !== selectedIndex}>
                <div className="live-tv-hero-brand"><LiveTvArtwork channel={channel} eager={index === 0} /></div>
                <div className="live-tv-hero-copy">
                  <p className="live-tv-hero-eyebrow"><RadioTower aria-hidden="true" />{local ? 'Ugandan Live TV' : 'International Live TV'}</p>
                  <Title className="live-tv-hero-title">{channel.name}</Title>
                  <p className="live-tv-hero-location">{local ? `${channel.region} Uganda · ${channel.city}` : channel.country}</p>
                  <p className="live-tv-hero-language">{channel.language} · {channel.category}</p>
                  <p className="live-tv-hero-description">{local ? `Local stories, familiar voices. Watch ${channel.name} from ${channel.region.toLowerCase()} Uganda.` : `Watch ${channel.name} live from ${channel.country}.`}</p>
                  <Link to="/freshflix/live" search={{ channel: channel.id }} preload={false} className="btn-primary"
                    tabIndex={index === selectedIndex ? 0 : -1} aria-label={`Watch ${channel.name} live`}>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />Watch live
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="live-tv-hero-controls">
        <div className="live-tv-hero-dots" aria-label="Choose a featured channel">
          {heroLiveTvChannels.map((channel, index) => (
            <button key={channel.id} type="button" aria-label={`Go to ${channel.name}`} aria-current={index === selectedIndex ? 'true' : undefined} onClick={() => choose(index)}><span /></button>
          ))}
        </div>
        <div className="live-tv-hero-buttons">
          <button type="button" aria-label="Previous featured channel" onClick={() => { setPlaying(false); emblaApi?.scrollPrev(); }}><ChevronLeft /></button>
          <button type="button" aria-label={playing ? 'Pause channel carousel' : 'Play channel carousel'} onClick={() => setPlaying(value => !value)}>{playing ? <Pause /> : <Play />}</button>
          <button type="button" aria-label="Next featured channel" onClick={() => { setPlaying(false); emblaApi?.scrollNext(); }}><ChevronRight /></button>
        </div>
      </div>
    </section>
  );
}
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MoviePlaybackMenus } from '@/components/freshflix/MoviePlaybackMenus';

const media = vi.hoisted(() => ({ speed: vi.fn(), quality: vi.fn(), adaptive: true }));
vi.mock('@vidstack/react', () => {
  const Wrapper = ({ children }: { children: ReactNode }) => <div>{children}</div>;
  return {
    Menu: { Root: Wrapper, Button: Wrapper, Portal: Wrapper, Items: Wrapper },
    RadioGroup: { Root: Wrapper, Item: ({ children, onSelect }: { children: ReactNode; onSelect: (event: Event) => void }) =>
      <button onClick={event => onSelect(event.nativeEvent)}>{children}</button> },
    usePlaybackRateOptions: ({ rates }: { rates: number[] }) => Object.assign(rates.map(rate => ({
      label: rate === 1 ? 'Normal (1×)' : `${rate}×`, value: String(rate), rate,
      select: () => media.speed(rate),
    })), { disabled: false, selectedValue: '1' }),
    useVideoQualityOptions: () => Object.assign(media.adaptive ? [{ label: '720p', value: '720', select: () => media.quality(720) },
      { label: 'Auto', value: 'auto', select: () => media.quality('auto') }] : [], { disabled: !media.adaptive, selectedValue: 'auto' }),
  };
});
beforeEach(() => { vi.clearAllMocks(); media.adaptive = true; });
it('changes playback speed to 1.5 and back to normal', () => {
  render(<MoviePlaybackMenus />);
  fireEvent.click(screen.getByRole('button', { name: '1.5×' }));
  expect(media.speed).toHaveBeenLastCalledWith(1.5);
  fireEvent.click(screen.getByRole('button', { name: 'Normal (1×)' }));
  expect(media.speed).toHaveBeenLastCalledWith(1);
});
it('selects a provider rendition and restores automatic quality', () => {
  render(<MoviePlaybackMenus />);
  fireEvent.click(screen.getByRole('button', { name: '720p' }));
  expect(media.quality).toHaveBeenLastCalledWith(720);
  fireEvent.click(screen.getByRole('button', { name: 'Auto' }));
  expect(media.quality).toHaveBeenLastCalledWith('auto');
});
it('cannot send a quality change for fixed-resolution movies', () => {
  media.adaptive = false;
  render(<MoviePlaybackMenus />);
  expect(screen.queryByRole('button', { name: '720p' })).toBeNull();
  expect(media.quality).not.toHaveBeenCalled();
});
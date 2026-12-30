import { Menu, RadioGroup, usePlaybackRateOptions, useVideoQualityOptions, type PlaybackRateOption, type VideoQualityOption } from '@vidstack/react';
import { Check, Gauge, Monitor } from 'lucide-react';
import { Button } from './ui/button';

export const moviePlaybackRates = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function PlaybackMenu({ label, icon, options, value, disabled = false }: {
  label: string;
  icon: React.ReactNode;
  options: (PlaybackRateOption | VideoQualityOption)[];
  value: string | undefined;
  disabled?: boolean;
}) {
  return <Menu.Root className="vds-menu">
    <Menu.Button asChild disabled={disabled}>
      <Button variant="ghost" size="icon" className="vds-button" aria-label={label} title={label}>{icon}</Button>
    </Menu.Button>
    <Menu.Portal disabled="fullscreen" className="dark" data-view-type="video">
      <Menu.Items className="vds-menu-items" placement="bottom end" aria-label={label}>
        <RadioGroup.Root className="vds-radio-group" aria-label={label} value={value ?? ''}>
          {options.map(option => <RadioGroup.Item key={option.value} className="vds-radio" value={option.value}
            onSelect={event => option.select(event)}>
            <Check className="vds-icon" aria-hidden="true" /><span className="vds-radio-label">{option.label}</span>
          </RadioGroup.Item>)}
        </RadioGroup.Root>
      </Menu.Items>
    </Menu.Portal>
  </Menu.Root>;
}

export function MoviePlaybackMenus() {
  const speeds = usePlaybackRateOptions({ rates: moviePlaybackRates, normalLabel: 'Normal (1×)' });
  const qualities = useVideoQualityOptions({ auto: 'Auto', sort: 'descending' });
  return <>
    <PlaybackMenu label="Playback speed" icon={<Gauge />} options={speeds} value={speeds.selectedValue} disabled={speeds.disabled} />
    {!qualities.disabled && <PlaybackMenu label="Video quality" icon={<Monitor />} options={qualities} value={qualities.selectedValue} />}
  </>;
}
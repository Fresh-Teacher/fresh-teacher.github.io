import { SeekButton, Tooltip } from '@vidstack/react';
import { RotateCcw, RotateCw } from 'lucide-react';

export function MovieSeekButton({ seconds }: { seconds: -10 | 10 }) {
  const label = seconds < 0 ? 'Rewind 10 seconds' : 'Forward 10 seconds';
  const Arrow = seconds < 0 ? RotateCcw : RotateCw;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <SeekButton seconds={seconds} className="vds-button vds-seek-button freshflix-movie-seek" aria-label={label}>
          <span className="freshflix-seek-icon" aria-hidden="true"><Arrow /><span>10</span></span>
        </SeekButton>
      </Tooltip.Trigger>
      <Tooltip.Content className="vds-tooltip-content" placement="top">{label}</Tooltip.Content>
    </Tooltip.Root>
  );
}
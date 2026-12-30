import { useEffect, useState } from 'react';
import { Snowflake } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCelebration } from '@/lib/seasonal';
import { setSeasonalEnabled, useSeasonalEnabled } from '@/lib/seasonal-preference';

export function SnowflakeToggle() {
  const enabled = useSeasonalEnabled();
  const [inSeason, setInSeason] = useState(false);
  useEffect(() => {
    const update = () => setInSeason(getCelebration(new Date()) !== null);
    update();
    const timer = window.setInterval(update, 60_000);
    window.addEventListener('focus', update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
    };
  }, []);
  if (!inSeason) return null;
  const label = enabled ? 'Turn off seasonal animation' : 'Turn on seasonal animation';
  return <Button variant="source" size="source" className="library-icon-control library-snowflake-control"
    aria-label={label} title={label} aria-pressed={enabled} onClick={() => setSeasonalEnabled(!enabled)}>
    <Snowflake aria-hidden="true" />
    {!enabled && <span className="snowflake-off-mark" aria-hidden="true" />}
  </Button>;
}
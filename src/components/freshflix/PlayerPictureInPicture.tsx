import { useEffect, useState } from 'react';
import { PIPButton, useMediaPlayer, useMediaState } from '@vidstack/react';
import { PictureInPicture, PictureInPicture2 } from 'lucide-react';
import { Button } from './ui/button';
import { registerPresentationPlayer, supportsDocumentPip, toggleExternalVideoWindow, useExternalVideoWindow } from '@/lib/freshflix/video-pip';

/** Always mounted alongside the provider, not inside a replaceable control layout. */
export function VideoPresentationBridge() {
  const player = useMediaPlayer();
  useEffect(() => {
    if (!player) return;
    return registerPresentationPlayer(player);
  }, [player]);
  return null;
}
export function PlayerPictureInPicture({ mini = false }: { mini?: boolean }) {
  const [documentPip, setDocumentPip] = useState(false);
  const [error, setError] = useState(false);
  const external = useExternalVideoWindow();
  const native = useMediaState('pictureInPicture');
  const supported = useMediaState('canPictureInPicture');
  useEffect(() => { setDocumentPip(supportsDocumentPip()); }, []);
  if (!documentPip && !supported) return null;
  const active = external || native;
  const label = active ? 'Exit Picture in Picture' : 'Picture in Picture';
  const icon = active ? <PictureInPicture2 /> : <PictureInPicture />;
  const className = mini ? 'mini-video-control' : 'vds-button';
  return <>
    {documentPip ? <Button variant="ghost" size="icon" className={className} aria-label={label} title={label}
      onClick={() => { setError(false); void toggleExternalVideoWindow().catch(() => setError(true)); }}>{icon}</Button>
      : <PIPButton className={className} aria-label={label} title={label}>{icon}</PIPButton>}
    {error && <span className="video-pip-error" role="status">Picture in Picture could not open. Try again.</span>}
  </>;
}

import { useEffect, useRef } from 'react';
import { isChristmasSeason } from '@/lib/christmas';
import { useSeasonalEnabled } from '@/lib/seasonal-preference';
import christmasSongUrl from '@/assets/xmasong.mp3?url';

const DOOR_CREAK_URL = 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e1d1cbfa-6e74-41bd-ae2a-a1dfcccd56f8/door.mp3';

/** Mounted once outside the changing pages; media loads only when the door is tapped. */
export function LibraryDoorAudio() {
  const enabled = useSeasonalEnabled();
  const audioRef = useRef<HTMLAudioElement>(null);
  const source = enabled && isChristmasSeason(new Date()) ? christmasSongUrl : DOOR_CREAK_URL;
  useEffect(() => {
    const audio = audioRef.current;
    // Changing the switch stops the old sound, without starting unsolicited audio.
    return () => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    };
  }, [source]);
  return <audio ref={audioRef} id="audiocracker" src={source} preload="none" suppressHydrationWarning />;
}
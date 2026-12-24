import { isChristmasSeason } from '@/lib/christmas';
import christmasSongUrl from '@/assets/xmasong.mp3?url';

const DOOR_CREAK_URL = 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e1d1cbfa-6e74-41bd-ae2a-a1dfcccd56f8/door.mp3';

/** Mounted once outside the changing pages; media loads only when the door is tapped. */
export function LibraryDoorAudio() {
  return <audio id="audiocracker" src={isChristmasSeason(new Date()) ? christmasSongUrl : DOOR_CREAK_URL} preload="none" suppressHydrationWarning />;
}
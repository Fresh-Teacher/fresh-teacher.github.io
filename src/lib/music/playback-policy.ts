import type { MusicTrack } from './types';

export function playbackFeatures(track: MusicTrack | undefined) {
  const live = track?.kind === 'radio';
  return { live, seek: !live, download: !live, queue: !live, shuffle: !live, repeat: !live, speed: !live, skip: !live };
}
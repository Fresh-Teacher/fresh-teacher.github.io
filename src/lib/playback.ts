export const PAUSE_VIDEO_EVENT = 'fresh:pause-video';

/** Ask Vidstack to cancel pending play requests, then pause any other native video. */
export function pauseAllVideos() {
  window.dispatchEvent(new Event(PAUSE_VIDEO_EVENT));
  document.querySelectorAll('video').forEach(video => video.pause());
}

import { useCallback, useState } from 'react';

/** Shows the first address that loads; `src` is null once every one has failed. */
export function useImageSources(sources: string[]) {
  const key = sources.join('\n');
  const [failed, setFailed] = useState({ key, count: 0 });
  const count = failed.key === key ? failed.count : 0;
  const src = sources[count] ?? null;
  const onError = useCallback(() => setFailed(previous => ({ key, count: (previous.key === key ? previous.count : 0) + 1 })), [key]);
  // An image that failed before the page became interactive never reports its error.
  const imgRef = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.currentSrc && image.naturalWidth === 0 && image.getAttribute('src') === src) onError();
  }, [src, onError]);
  return { src, onError, imgRef };
}

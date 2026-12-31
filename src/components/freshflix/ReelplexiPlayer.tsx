import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { getReelplexiPlayback } from '@/lib/freshflix/reelplexi.functions';
import { nextReelplexiStage, type RecoveryStage, type ReelplexiPlayback } from '@/lib/freshflix/reelplexi';
import { Button } from './ui/button';
import { VideoLoader } from './VideoLoader';
import { closePageDock } from '@/lib/freshflix/video-dock';
const MoviePlayer = lazy(() => import('./MoviePlayer'));
export type ReelplexiResolver = (mode: 'stream' | 'embed') => Promise<ReelplexiPlayback>;
/** Kept separate so archived movies never enter provider-specific recovery. */
export function ReelplexiPlaybackPanel({ title, resolve }: { title: string; resolve: ReelplexiResolver }) {
  const [stage, setStage] = useState<RecoveryStage>('initial');
  const [link, setLink] = useState<{ url: string; mode: 'stream' | 'embed' } | null>(null);
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const stageRef = useRef(stage);
  const generation = useRef(0);
  const recovering = useRef(false);
  stageRef.current = stage;
  const fail = () => {
    if (recovering.current) return;
    closePageDock(window.location.pathname);
    const next = nextReelplexiStage(stageRef.current);
    stageRef.current = next;
    recovering.current = next !== 'failed';
    setLink(null);
    setStage(next);
  };
  useEffect(() => {
    if (!['initial', 'refresh', 'embed'].includes(stage)) return;
    const token = ++generation.current;
    recovering.current = true;
    void resolve(stage === 'embed' ? 'embed' : 'stream').then(result => {
      if (generation.current !== token) return;
      if (result.status !== 'ready') {
        recovering.current = false;
        if (result.status === 'pending') {
          setMessage(result.message);
          setStage('pending');
        } else fail();
        return;
      }
      setLink({ url: result.url, mode: result.mode });
      // Keep the refreshed stage until it fails, so another error advances to embed.
      if (stage === 'initial') setStage('direct');
      recovering.current = false;
    }).catch(() => {
      if (generation.current !== token) return;
      recovering.current = false;
      fail();
    });
    return () => { generation.current++; };
  }, [stage, attempt, resolve]);
  const retry = () => { generation.current++; recovering.current = false; setLink(null); setMessage(''); setStage('initial'); setAttempt(a => a + 1); };
  return <div>
    <div className="relative aspect-video overflow-hidden bg-muted sm:rounded-lg">
      {link ? link.mode === 'embed' ? <iframe key={link.url} src={link.url} title={`${title} hosted player`}
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin" onError={fail} className="absolute inset-0 h-full w-full border-0" />
        : <Suspense fallback={<VideoLoader />}><MoviePlayer key={`${link.url}-${attempt}`} src={link.url} title={title} onError={fail} /></Suspense>
        : stage === 'pending' || stage === 'failed' ? <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
          <p role={stage === 'failed' ? 'alert' : 'status'}>{message || 'Playback failed. Please try again.'}</p>
          <Button variant="secondary" onClick={retry}>Retry Playback</Button>
        </div> : <VideoLoader />}
    </div>
    <p className="mt-2 px-4 text-xs text-muted-foreground sm:px-0">{stage === 'refresh' && !link ? 'Refreshing the video link…' : stage === 'embed' && !link ? 'Opening the alternative player…' : stage === 'pending' ? 'Streaming and downloads will be available after the Reelplexi connection is verified.' : ''}</p>
  </div>;
}
export function ReelplexiPlayer({ id, title }: { id: number; title: string }) {
  const getPlayback = useServerFn(getReelplexiPlayback);
  const { mutateAsync } = useMutation({ mutationFn: (mode: 'stream' | 'embed') => getPlayback({ data: { id, mode } }), retry: false });
  const resolve = useRef<ReelplexiResolver>((mode) => mutateAsync(mode));
  // mutateAsync reads the latest options; this stable resolver prevents repeated requests on rendering.
  resolve.current = (mode) => mutateAsync(mode);
  const [stableResolve] = useState<ReelplexiResolver>(() => (mode: 'stream' | 'embed') => resolve.current(mode));
  return <ReelplexiPlaybackPanel key={id} title={title} resolve={stableResolve} />;
}

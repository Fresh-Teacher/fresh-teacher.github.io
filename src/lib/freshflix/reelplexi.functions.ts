import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
export const getReelplexiPlayback = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ id: z.number().safe(), mode: z.enum(['stream', 'embed']) }))
  .handler(async ({ data }) => {
    const { setResponseHeader } = await import('@tanstack/react-start/server');
    setResponseHeader('Cache-Control', 'no-store');
    const { reelplexiPlayback } = await import('./reelplexi.server');
    return reelplexiPlayback(data.id, data.mode);
  });

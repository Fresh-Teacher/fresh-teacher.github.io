/** Cloud IDs are deliberately separate from bundled and legacy Studio IDs. */
export const REELPLEXI_ID_BASE = 30_000_000_000;
export const reelplexiCardId = (id: number) => -(REELPLEXI_ID_BASE + id);
export const isReelplexiMovie = (id: number) => Number.isSafeInteger(id) && id < -REELPLEXI_ID_BASE;
export type ReelplexiVersion = { id: number; vj: string; providerId: string };
export type ReelplexiPlayback =
  | { status: 'ready'; url: string; mode: 'stream' | 'embed' }
  | { status: 'pending' | 'unavailable'; message: string };
export type RecoveryStage = 'initial' | 'direct' | 'refresh' | 'embed' | 'failed' | 'pending';
/** One refreshed direct link, then one hosted-player attempt; never loop. */
export function nextReelplexiStage(stage: RecoveryStage): RecoveryStage {
  if (stage === 'initial' || stage === 'direct') return 'refresh';
  if (stage === 'refresh') return 'embed';
  return 'failed';
}

import verified from '@/data/cloudflare-verified.json';

/** Only individually checked, non-empty stored objects may lose their source fallback. */
export function isVerifiedCloudflareUrl(url: string) {
  return (verified as readonly string[]).includes(url);
}
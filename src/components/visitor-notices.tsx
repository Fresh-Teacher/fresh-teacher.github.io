import { InstallPrompt } from '@/components/install-prompt';
import type { AppIdentity } from '@/lib/pwa-identity';

export function VisitorNotices({ app = 'library' }: { app?: AppIdentity }) {
  return <InstallPrompt key={app} app={app} />;
}

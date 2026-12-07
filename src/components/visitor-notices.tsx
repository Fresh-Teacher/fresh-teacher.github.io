import { InstallPrompt } from '@/components/install-prompt';
import { FloatingInstallButton } from '@/components/floating-install-button';
import type { AppIdentity } from '@/lib/pwa-identity';

export function VisitorNotices({ app = 'library' }: { app?: AppIdentity }) {
  return <><InstallPrompt key={app} app={app} /><FloatingInstallButton app={app} /></>;
}

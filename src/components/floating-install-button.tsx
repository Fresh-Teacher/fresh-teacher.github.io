import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { InstallDialog } from '@/components/install-dialog';
import { useAppInstallation } from '@/hooks/use-app-installation';
import { isInstalled } from '@/lib/app-installation';
import { appIdentities, type AppIdentity } from '@/lib/pwa-identity';
import '@/styles/install-ui.css';

/** Floating install bubble above WhatsApp; disappears when the app runs installed. */
export function FloatingInstallButton({ app }: { app: AppIdentity }) {
  const { installed } = useAppInstallation();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { setReady(!isInstalled()); }, []);
  if (!ready || installed) return null;
  const label = `Install ${appIdentities[app].name}`;
  return <>
    <button type="button" className="install-ui install-fab" data-app={app} aria-label={label} title={label} aria-haspopup="dialog" onClick={() => setOpen(true)}><Download aria-hidden /></button>
    <InstallDialog app={app} open={open} onOpenChange={setOpen} />
  </>;
}

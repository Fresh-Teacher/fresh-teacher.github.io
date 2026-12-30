import { cloudflareAssetUrl } from '@/lib/cloudflare-media';
import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import appIcon from '@/assets/icon-192.png.asset.json';
import '@/styles/install-ui.css';
import { InstallDialog } from '@/components/install-dialog';
import { isInstalled, offerInstall, readPreference, rememberInstalled, requestInstall, type BeforeInstallPromptEvent } from '@/lib/app-installation';
import { useAppInstallation } from '@/hooks/use-app-installation';
import { appIdentities, type AppIdentity } from '@/lib/pwa-identity';

export const INSTALL_DELAY_MS = 30000;
export const INSTALL_SNOOZE_MS = 7 * 86400000;

export function InstallPrompt({ app = 'library' }: { app?: AppIdentity }) {
  const identity = appIdentities[app];
  const blockKey = `${identity.prefix}-install-blocked`;
  const snoozeKey = `${identity.prefix}-install-snooze-until`;
  const [open, setOpen] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [guide, setGuide] = useState(false);
  const { available, installed } = useAppInstallation();

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      // A fresh browser offer proves a previous installation is no longer present.
      try { localStorage.removeItem(`${identity.prefix}-app-installed`); } catch { /* storage unavailable */ }
      offerInstall(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => { rememberInstalled(app); offerInstall(null); setOpen(false); };
    const engage = () => setEngaged(true);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('pointerdown', engage, { once: true });
    window.addEventListener('keydown', engage, { once: true });
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('pointerdown', engage);
      window.removeEventListener('keydown', engage);
      offerInstall(null);
    };
  }, [app, identity.prefix]);

  useEffect(() => {
    if (!available || !engaged || installed || isInstalled() || readPreference(blockKey)) return;
    if (Date.now() < Number(readPreference(snoozeKey) || 0)) return;
    const timer = window.setTimeout(() => setOpen(true), INSTALL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [available, engaged, installed, blockKey, snoozeKey]);

  const close = () => {
    try { localStorage.setItem(snoozeKey, String(Date.now() + INSTALL_SNOOZE_MS)); } catch { /* storage unavailable */ }
    setOpen(false);
  };
  const install = async () => {
    setBusy(true);
    await requestInstall(app);
    setBusy(false);
    close();
  };

  if (!open || !available || installed) return null;
  return <>
    <aside className="install-ui install-banner" data-app={app} aria-label={`Install the ${identity.name}`}>
      <img src={cloudflareAssetUrl(appIcon.url)} width={48} height={48} alt="" />
      <div className="install-banner-copy"><strong>{identity.name}</strong><span>{identity.description}</span><button type="button" onClick={() => setGuide(true)}>Why install?</button></div>
      <button type="button" className="install-ui-primary" disabled={busy} onClick={() => void install()}><Download size={18} aria-hidden />Install</button>
      <button type="button" className="install-ui-ghost" aria-label="Remind me later" onClick={close}><X size={20} /></button>
    </aside>
    <InstallDialog app={app} open={guide} onOpenChange={setGuide} />
  </>;
}

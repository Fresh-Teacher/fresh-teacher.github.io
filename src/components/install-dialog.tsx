import { useEffect, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import installCardMascot from '@/assets/install-card-mascot.webp.asset.json';
import appIcon from '@/assets/icon-192.png.asset.json';
import { isAppleMobile, requestInstall } from '@/lib/app-installation';
import { useAppInstallation } from '@/hooks/use-app-installation';
import { appIdentities, type AppIdentity } from '@/lib/pwa-identity';
import '@/styles/install-ui.css';

const COPY: Record<AppIdentity, { title: string; text: string; benefits: string[] }> = {
  library: {
    title: 'Get the Fresh App',
    text: 'Take Fresh Teacher’s Library with you — one tap to notes, schemes of work and past papers.',
    benefits: ['Opens straight from your home screen', 'Full-screen, no browser bars', 'Free — no app store needed'],
  },
  freshflix: {
    title: 'Get Fresh TV',
    text: 'Keep translated movies one tap away, right from your home screen.',
    benefits: ['Launch movies in one tap', 'Full-screen cinema view', 'Free — no app store needed'],
  },
};

export function InstallDialog({ app, open, onOpenChange }: { app: AppIdentity; open: boolean; onOpenChange: (open: boolean) => void }) {
  const identity = appIdentities[app];
  const copy = COPY[app];
  const { available } = useAppInstallation();
  const [apple, setApple] = useState(false);
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false);
  useEffect(() => { setApple(isAppleMobile()); }, []);

  const install = async () => {
    setBusy(true);
    const outcome = await requestInstall(app);
    setBusy(false);
    if (outcome === 'accepted') onOpenChange(false);
    setExpired(outcome === 'unavailable');
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="install-ui install-dialog" data-app={app}>
      <div className="install-dialog-hero">
        {app === 'library'
          ? <img src={installCardMascot.url} alt="" width={480} height={683} className="install-dialog-mascot" />
          : <img src={identity.icon || appIcon.url} alt="" width={96} height={96} className="install-dialog-icon" />}
      </div>
      <DialogTitle className="install-dialog-title">{copy.title}</DialogTitle>
      <DialogDescription className="install-dialog-text">{copy.text}</DialogDescription>
      <ul className="install-dialog-benefits">{copy.benefits.map((b) => <li key={b}>{b}</li>)}</ul>
      {available && !expired
        ? <button type="button" className="install-ui-primary" disabled={busy} onClick={() => void install()}><Download size={18} aria-hidden />{busy ? 'Opening…' : `Install ${identity.name}`}</button>
        : <div className="install-dialog-steps">
          {expired && <p role="status">The install offer has expired. Use your browser’s menu instead.</p>}
          {apple ? <ol>
            <li>Open this page in Safari.</li>
            <li>Tap <Share2 size={16} aria-hidden /> <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</li>
            <li>Tap <strong>Add</strong>.</li>
          </ol> : <p>Open your browser’s menu and choose <strong>Install app</strong> or <strong>Add to Home Screen</strong>. On a computer, look for the install icon in the address bar.</p>}
        </div>}
    </DialogContent>
  </Dialog>;
}

export function InstallAppButton({ app, className, children, label = 'Install app', onOpen }: { app: AppIdentity; className?: string; children?: React.ReactNode; label?: string; onOpen?: () => void }) {
  const [open, setOpen] = useState(false);
  return <>
    <Button type="button" variant="source" size="source" className={className} aria-label={children ? undefined : label} title={label} aria-haspopup="dialog" onClick={() => { onOpen?.(); setOpen(true); }}>{children ?? <Download aria-hidden />}</Button>
    <InstallDialog app={app} open={open} onOpenChange={setOpen} />
  </>;
}

export function FloatingLibraryInstallButton() {
  const { installed } = useAppInstallation();
  if (installed) return null;
  // Arrow and tray are separate shapes so only the arrow moves (see .install-arrow in install-ui.css).
  return <InstallAppButton app="library" className="library-floating-install" label="Install the Fresh App">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path className="install-arrow" d="M12 3v12m-5-5 5 5 5-5" />
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    </svg>
    <span className="sr-only">Install the Fresh App</span>
  </InstallAppButton>;
}

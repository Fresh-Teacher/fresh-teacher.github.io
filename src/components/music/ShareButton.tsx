import { Share2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function ShareButton({ title, label = 'Share' }: { title: string; label?: string }) {
  const [status, setStatus] = useState('');

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title, url: window.location.href });
        setStatus('Share sheet opened');
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setStatus('Link copied');
      }
    } catch (error) {
      setStatus(error instanceof DOMException && error.name === 'AbortError' ? 'Sharing cancelled' : 'Could not share. Copy the address from your browser.');
    }
  };

  return (
    <div className="share-control">
      <Button variant="outline" onClick={() => { void share(); }} aria-label={label} title={label}>
        <Share2 />{label}
      </Button>
      <p className="share-status" role="status" aria-live="polite">{status}</p>
    </div>
  );
}

import { useEffect, useState } from 'react';
const logo = { url: 'https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/9e5c96b0-dec0-4875-bb52-c501228167ec/app-logo-loader.webp' };

// Delay feedback only, never the operation or its completed content.
export function useLoadingIndicator(loading: boolean) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!loading) { setVisible(false); return; }
    const timer = window.setTimeout(() => setVisible(true), 150);
    return () => window.clearTimeout(timer);
  }, [loading]);
  return loading && visible;
}

export function LogoLoader({ label = 'Loading…', imageSrc = logo.url }: { label?: string; imageSrc?: string }) {
  return <div className="logo-loader" role="status" aria-label={label}>
    <span className="logo-loader-ring" aria-hidden="true" />
    <img className="logo-loader-image" src={imageSrc} alt="" aria-hidden="true" />
  </div>;
}

/** The app slogan, shown under the brand name in the top bar of every section (Library, Radio, Fresh TV). */
export const BRAND_SLOGAN = 'For Fresh Teachers & Fresh Kids';

/** Slogan line rendered beneath a section's brand name. Pass the section's own caption class for its styling. */
export function BrandSlogan({ className = '' }: { className?: string }) {
  return <span className={className}>{BRAND_SLOGAN}</span>;
}

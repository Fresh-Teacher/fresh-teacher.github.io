import { createFileRoute, Outlet } from '@tanstack/react-router';
import { EntertainmentSectionShell } from '@/components/entertainment-section-shell';
export const Route = createFileRoute('/radio')({ staticData: { sitemap: false }, component: RadioLayout });
function RadioLayout() { return <EntertainmentSectionShell section="radio"><Outlet /></EntertainmentSectionShell>; }

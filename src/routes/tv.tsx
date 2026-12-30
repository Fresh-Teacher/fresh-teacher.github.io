import { createFileRoute, Outlet } from '@tanstack/react-router';
import { EntertainmentSectionShell } from '@/components/entertainment-section-shell';
export const Route = createFileRoute('/tv')({ staticData: { sitemap: false }, component: TvLayout });
function TvLayout() { return <EntertainmentSectionShell section="tv"><Outlet /></EntertainmentSectionShell>; }

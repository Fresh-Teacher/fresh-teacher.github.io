import { createFileRoute, Outlet } from '@tanstack/react-router';
import { EntertainmentSectionShell } from '@/components/entertainment-section-shell';
export const Route = createFileRoute('/tube')({ staticData: { sitemap: false }, component: TubeLayout });
function TubeLayout() { return <EntertainmentSectionShell section="tube"><Outlet /></EntertainmentSectionShell>; }

import { createFileRoute } from '@tanstack/react-router';
import { serveSongFile } from '@/lib/music/song-file';

export const Route = createFileRoute('/api/public/song-file/$name')({
  staticData: { sitemap: false },
  server: { handlers: { GET: serveSongFile, HEAD: serveSongFile } },
});
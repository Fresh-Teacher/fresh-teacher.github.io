import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Music2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Content as DialogSurface, Overlay as DialogBackdrop } from '@radix-ui/react-dialog';
import { Dialog, DialogPortal, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import type { MusicTrack } from '@/lib/music/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  queue: MusicTrack[];
  currentIndex: number;
  onPlay: (track: MusicTrack) => void;
  onMove: (from: number, to: number) => void;
}

/** Full queue editor: drag a row by its handle, or use the up and down buttons. */
export function QueueDialog({ open, onOpenChange, queue, currentIndex, onPlay, onMove }: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);

  const rowAt = (y: number) => {
    const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-queue-row]') ?? []);
    for (let i = 0; i < rows.length; i++) {
      const box = rows[i]?.getBoundingClientRect();
      if (box && y < box.top + box.height / 2) return i;
    }
    return Math.max(0, rows.length - 1);
  };
  const autoScroll = (y: number) => {
    const list = listRef.current;
    if (!list) return;
    const box = list.getBoundingClientRect();
    if (y < box.top + 40) list.scrollTop -= 12;
    else if (y > box.bottom - 40) list.scrollTop += 12;
  };
  const start = (i: number) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ from: i, over: i });
  };
  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    autoScroll(event.clientY);
    const over = rowAt(event.clientY);
    if (over !== drag.over) setDrag({ ...drag, over });
  };
  const end = () => {
    if (drag && drag.from !== drag.over) onMove(drag.from, drag.over);
    setDrag(null);
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogPortal>
      <div className="music-player-scope">
      <DialogBackdrop className="queue-backdrop" />
      <DialogSurface className="queue-dialog">
        <header className="queue-dialog-header">
          <div className="min-w-0">
            <DialogTitle className="text-lg font-bold">Play queue</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">{queue.length} {queue.length === 1 ? 'song' : 'songs'}</DialogDescription>
          </div>
          <Button variant="ghost" size="icon" aria-label="Close queue" title="Close queue" onClick={() => onOpenChange(false)}><X /></Button>
        </header>
        <p className="queue-dialog-hint"><GripVertical className="size-4 shrink-0" aria-hidden="true" />Reorder songs: drag the handle, or tap <ArrowUp className="size-3.5 shrink-0" aria-label="up" /> to move a song up and <ArrowDown className="size-3.5 shrink-0" aria-label="down" /> to move it down.</p>
        <ol ref={listRef} className="queue-dialog-list">{queue.map((song, i) => {
          const dragging = drag?.from === i;
          const target = drag && drag.over === i && drag.from !== i ? (drag.from < i ? 'is-drop-below' : 'is-drop-above') : '';
          return <li key={`${song.artistId}-${song.id}-${i}`} data-queue-row className={`queue-dialog-row ${dragging ? 'is-dragging' : ''} ${target}`}>
            <button type="button" className="queue-drag-handle" aria-label={`Drag ${song.title} to reorder`} title="Drag to reorder" onPointerDown={start(i)} onPointerMove={move} onPointerUp={end} onPointerCancel={() => setDrag(null)}><GripVertical /></button>
            <Button variant="ghost" className={`queue-dialog-song ${i === currentIndex ? 'text-primary' : ''}`} aria-label={`Play queued ${song.title}`} onClick={() => onPlay(song)}>
              <span className="w-5 shrink-0 text-xs text-muted-foreground">{i + 1}</span>
              <span className="min-w-0"><span className="block truncate text-sm font-medium">{song.title}</span><span className="block truncate text-xs text-muted-foreground">{i === currentIndex ? 'Now playing · ' : ''}{song.artist}</span></span>
              {i === currentIndex && <Music2 className="ml-auto shrink-0" />}
            </Button>
            <Button variant="ghost" size="icon" className="queue-move" aria-label={`Move ${song.title} up`} title="Move up" disabled={i === 0} onClick={() => onMove(i, i - 1)}><ArrowUp /></Button>
            <Button variant="ghost" size="icon" className="queue-move" aria-label={`Move ${song.title} down`} title="Move down" disabled={i === queue.length - 1} onClick={() => onMove(i, i + 1)}><ArrowDown /></Button>
          </li>;
        })}</ol>
      </DialogSurface>
      </div>
    </DialogPortal>
  </Dialog>;
}

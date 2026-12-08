import { Gesture } from '@vidstack/react';

// Replace layout defaults so the screen reveals controls, never toggles playback.
export function PlayerGestures({ seek = false }: { seek?: boolean }) {
  return (
    <>
      <Gesture className="freshflix-screen-gesture" event="pointerup" action="toggle:controls" />
      {seek && <>
        <Gesture className="freshflix-screen-gesture freshflix-seek-left" event="dblpointerup" action="seek:-10" />
        <Gesture className="freshflix-screen-gesture freshflix-seek-right" event="dblpointerup" action="seek:10" />
      </>}
    </>
  );
}
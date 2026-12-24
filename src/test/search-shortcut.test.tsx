import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useSearchShortcut } from '@/components/navigation/search-shortcut';

afterEach(cleanup);
function Search({ open }: { open: () => void }) { useSearchShortcut(open); return <input aria-label="Typing" />; }

it.each([{ key: 'k', ctrlKey: true }, { key: 'k', metaKey: true }, { key: '/' }])('opens the mounted search with %j and removes its listener on leaving', key => {
  const open = vi.fn();
  const view = render(<Search open={open} />);
  fireEvent.keyDown(window, key);
  expect(open).toHaveBeenCalledTimes(1);
  view.unmount();
  fireEvent.keyDown(window, key);
  expect(open).toHaveBeenCalledTimes(1);
});

it('does not intercept typing, modified shortcuts or held keys', () => {
  const open = vi.fn();
  const view = render(<Search open={open} />);
  fireEvent.keyDown(view.getByLabelText('Typing'), { key: 'k', ctrlKey: true });
  fireEvent.keyDown(view.getByLabelText('Typing'), { key: '/' });
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true, altKey: true });
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true, repeat: true });
  expect(open).not.toHaveBeenCalled();
});
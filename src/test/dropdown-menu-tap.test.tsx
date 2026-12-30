import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
afterEach(cleanup);

const mount = () => {
  render(<DropdownMenu modal={false}><DropdownMenuTrigger>Sort by</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem>Newest</DropdownMenuItem></DropdownMenuContent></DropdownMenu>);
  return screen.getByText('Sort by');
};

it('stays closed when a swipe starts on the menu button', () => {
  const button = mount();
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false, pointerType: 'touch' });
  fireEvent.pointerCancel(button, { pointerType: 'touch' });
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

it('opens on the first completed tap after a cancelled scrolling gesture', () => {
  const button = mount();
  fireEvent.pointerDown(button, { button: 0, pointerType: 'touch' });
  fireEvent.pointerCancel(button, { pointerType: 'touch' });
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  fireEvent.pointerDown(button, { button: 0, pointerType: 'touch' });
  fireEvent.pointerUp(button, { button: 0, pointerType: 'touch' });
  fireEvent.click(button);
  expect(screen.getByRole('menu')).toBeInTheDocument();
});

it('opens on a tap and closes on the next tap', () => {
  const button = mount();
  for (const expected of [1, 0]) {
    fireEvent.pointerDown(button, { button: 0, ctrlKey: false, pointerType: 'touch' });
    fireEvent.click(button);
    expect(screen.queryAllByRole('menu')).toHaveLength(expected);
  }
});

it('opens with the keyboard', () => {
  fireEvent.keyDown(mount(), { key: 'Enter' });
  expect(screen.getByRole('menu')).toBeInTheDocument();
});

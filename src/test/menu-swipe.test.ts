import { expect, it } from 'vitest';
import { isMenuCloseSwipe } from '@/lib/menu-swipe';

const start = { clientX: 220, clientY: 250 };

it('closes the menu after a horizontal left swipe', () => {
  expect(isMenuCloseSwipe(start, { clientX: 50, clientY: 260 })).toBe(true);
});

it('does not treat a tap as a swipe', () => {
  expect(isMenuCloseSwipe(start, { clientX: 218, clientY: 252 })).toBe(false);
});

it('does not close during vertical scrolling', () => {
  expect(isMenuCloseSwipe(start, { clientX: 140, clientY: 100 })).toBe(false);
});

it('does not close after a right swipe', () => {
  expect(isMenuCloseSwipe(start, { clientX: 320, clientY: 250 })).toBe(false);
});
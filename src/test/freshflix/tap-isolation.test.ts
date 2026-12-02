import { afterEach, describe, expect, it } from 'vitest';
import { installEarlyTapQueue, earlyTapQueueScript } from '@/lib/early-tap-queue';

describe.each(['typed', 'inline'])('FreshFlix tap isolation (%s)', (implementation) => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-app');
    window.history.replaceState({}, '', '/');
  });
  it.each(['/freshflix', '/freshflix/movie/-123', '/freshflix/tv/123'])('does not cancel unhydrated taps at %s', (path) => {
    if (implementation === 'typed') installEarlyTapQueue();
    else new Function('window', 'document', earlyTapQueueScript)(window, document);
    window.history.replaceState({}, '', path);
    document.body.innerHTML = '<button>Play Movie</button>';
    const button = document.querySelector('button');
    if (!button) throw new Error('Missing playback button');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    button.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
  it('also bypasses FreshFlix while its app marker is present during navigation', () => {
    document.documentElement.setAttribute('data-app', 'freshflix');
    document.body.innerHTML = '<button>Play Movie</button>';
    const button = document.querySelector('button');
    if (!button) throw new Error('Missing playback button');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    button.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});
import { describe, expect, it } from 'vitest';
import { dataSaverLevelCap } from '@/lib/freshflix/data-saver';

describe('TV data saver', () => {
  const levels = [{ height: 1080 }, { height: 240 }, { height: 360 }, { height: 720 }];
  it('caps playback at the best stream of 360p or lower', () => expect(dataSaverLevelCap(levels, true)).toBe(2));
  it('leaves quality uncapped when off', () => expect(dataSaverLevelCap(levels, false)).toBe(-1));
  it('falls back to the smallest stream when all are larger', () => expect(dataSaverLevelCap([{ height: 1080 }, { height: 720 }], true)).toBe(1));
});

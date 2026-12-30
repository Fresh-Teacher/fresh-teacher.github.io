import { describe, expect, it } from 'vitest';
import { buildTvSnapshot, type TvDirectoryStream } from '../../../scripts/tv-catalog';

const channels = [{ id: 'Example.us', name: 'Example', country: 'US', categories: ['news', 'general'] }];
const countries = [{ code: 'US' }, { code: 'UG' }];
const stream = (url: string): TvDirectoryStream => ({ channel: 'Example.us', title: 'Example', url });
const build = (streams: TvDirectoryStream[]) => buildTvSnapshot(channels, streams, countries, [], [], [], []);

describe('uncapped static TV snapshot', () => {
  it('retains all 150 eligible streams in one country rather than imposing a quota', () => {
    const { rows } = build(Array.from({ length: 150 }, (_, i) => stream(`https://example.org/${i}.m3u8`)));
    expect(rows).toHaveLength(150);
    expect(rows.every(row => row[5] === 'US')).toBe(true);
    expect(rows[0]?.[7]).toEqual(['news', 'general']);
  });
  it('excludes streams that cannot be passed directly to the HTTPS HLS player', () => {
    const { rows, excluded } = build([stream('http://example.org/a.m3u8'), stream('https://example.org/a.mp4'), { ...stream('https://example.org/a.m3u8'), referrer: 'https://example.org' }, { ...stream('https://example.org/b.m3u8'), user_agent: 'custom' }, stream('https://example.org/c.m3u8?token=abc')]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.[2]).toBe('https://example.org/c.m3u8?token=abc');
    expect(excluded.incompatibleStream).toBe(4);
  });
  it('deduplicates within a country while preserving shared streams across countries and Uganda presets', () => {
    const url = 'https://example.org/live.m3u8';
    const { rows, excluded } = buildTvSnapshot([...channels, { ...channels[0], id: 'Example.ug', name: 'Example Uganda', country: 'UG', categories: ['general'] }], [stream(url), stream(url), { ...stream(url), channel: 'Example.ug' }], countries, [], [], [], []);
    expect(rows).toHaveLength(2);
    expect(excluded.duplicate).toBe(1);
    const withPreset = buildTvSnapshot([{ id: 'Example.ug', name: 'Example', country: 'UG', categories: [] }], [{ ...stream(url), channel: 'Example.ug' }], countries, [], [], [], [{ streamUrl: url }]);
    expect(withPreset.rows).toHaveLength(0);
    expect(withPreset.excluded.duplicate).toBe(1);
  });
  it('does not invent countries for streams without matching channel metadata', () => {
    const { rows, excluded } = build([{ ...stream('https://example.org/live.m3u8'), channel: null }]);
    expect(rows).toHaveLength(0);
    expect(excluded.missingCountry).toBe(1);
  });
});